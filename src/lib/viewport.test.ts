// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VIEWPORT_SCRIPT, watchViewport } from "@/lib/viewport";

const root = document.documentElement;
const read = (name: string) => root.style.getPropertyValue(name);

/** What the browser would report (jsdom has no layout): the layout width, and the visual viewport at `zoom`. */
let screen = { width: 0, height: 0, zoom: 1 };
function setScreen(width: number, height: number, zoom = 1) {
  screen = { width, height, zoom };
  Object.defineProperty(root, "clientWidth", { configurable: true, value: width });
  Object.defineProperty(root, "clientHeight", { configurable: true, value: height });
  // iPhones report the zoomed view here; the page must not be measured by it.
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width / zoom });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: height / zoom });
}
const visualViewport = Object.defineProperties(new EventTarget(), {
  width: { get: () => screen.width / screen.zoom },
  height: { get: () => screen.height / screen.zoom },
  scale: { get: () => screen.zoom },
});
function resize(width: number, height: number) {
  setScreen(width, height);
  window.dispatchEvent(new Event("resize"));
}
function pinch(zoom: number) {
  setScreen(screen.width, screen.height, zoom);
  window.dispatchEvent(new Event("resize"));
  visualViewport.dispatchEvent(new Event("resize"));
}

// Each test installs its own watcher: take the previous one's listeners off again.
let listeners: [EventTarget, string, EventListenerOrEventListenerObject][] = [];
const originals = [window, document, visualViewport].map((target) => [target as EventTarget, target.addEventListener] as const);

beforeEach(() => {
  for (const [target, add] of originals) {
    target.addEventListener = ((type: string, fn: EventListenerOrEventListenerObject) => {
      listeners.push([target, type, fn]);
      add.call(target, type, fn);
    }) as typeof target.addEventListener;
  }
  // A phone: the keyboard rule only applies where there is an on-screen keyboard.
  Object.defineProperty(navigator, "maxTouchPoints", { configurable: true, value: 5 });
  Object.defineProperty(window, "visualViewport", { configurable: true, value: visualViewport });
  setScreen(393, 659);
});

afterEach(() => {
  for (const [target, type, fn] of listeners) target.removeEventListener(type, fn);
  listeners = [];
  for (const [target, add] of originals) target.addEventListener = add;
  delete (window as unknown as { __hcirtiViewport?: unknown }).__hcirtiViewport;
  root.removeAttribute("style");
  document.body.replaceChildren();
});

function field(type = "text"): HTMLInputElement {
  const input = document.createElement("input");
  input.type = type;
  document.body.appendChild(input);
  return input;
}

describe("watchViewport", () => {
  it("publishes the layout viewport as plain numbers on <html>", () => {
    watchViewport();
    expect(read("--vw")).toBe("393");
    expect(read("--vh")).toBe("659");
    // No notch here: the insets are numbers too, so the CSS can calculate with them.
    expect([read("--sat"), read("--sar"), read("--sab"), read("--sal")]).toEqual(["0", "0", "0", "0"]);
  });

  it("follows the window: rotation, a browser bar that hides", () => {
    watchViewport();
    resize(852, 340);
    expect([read("--vw"), read("--vh")]).toEqual(["852", "340"]);
    resize(393, 745);
    expect([read("--vw"), read("--vh")]).toEqual(["393", "745"]);
    resize(393, 659);
    expect(read("--vh")).toBe("659");
  });

  it("keeps the height while the on-screen keyboard is up (a field has the focus, same width, less height)", () => {
    watchViewport();
    field().focus();
    resize(393, 323);
    expect(read("--vh")).toBe("659");
    // The keyboard changes height (the emoji keyboard, its suggestion bar): still the height from before.
    resize(393, 290);
    expect(read("--vh")).toBe("659");
    resize(393, 659);
    expect(read("--vh")).toBe("659");
  });

  it("lets the height go once the keyboard is gone: a later, real change is taken", () => {
    watchViewport();
    const input = field();
    input.focus();
    resize(393, 323);
    input.blur();
    resize(393, 659);
    resize(393, 600);
    expect(read("--vh")).toBe("600");
  });

  it("still follows a rotation while typing", () => {
    watchViewport();
    field().focus();
    resize(852, 150);
    expect([read("--vw"), read("--vh")]).toEqual(["852", "150"]);
  });

  it("a focused button or checkbox brings up no keyboard: the height is taken", () => {
    watchViewport();
    field("checkbox").focus();
    resize(393, 500);
    expect(read("--vh")).toBe("500");
  });

  it("without a touch screen there is no on-screen keyboard: a shorter window is a shorter window", () => {
    Object.defineProperty(navigator, "maxTouchPoints", { configurable: true, value: 0 });
    watchViewport();
    field().focus();
    resize(393, 400);
    expect(read("--vh")).toBe("400");
  });

  it("ignores a pinch-zoom: the page area is taken at zoom 1, not the zoomed view innerWidth / innerHeight report", () => {
    watchViewport();
    pinch(1.1);
    expect(window.innerHeight).toBeCloseTo(599.09, 1);
    expect([read("--vw"), read("--vh")]).toEqual(["393", "659"]);
    pinch(2.37);
    expect([read("--vw"), read("--vh")]).toEqual(["393", "659"]);
  });

  it("is not fooled by a layout viewport taller than the visible page (Chrome on iPhone lays the page out under its bars)", () => {
    setScreen(393, 698);
    Object.defineProperty(root, "clientHeight", { configurable: true, value: 852 });
    watchViewport();
    expect(read("--vh")).toBe("698");
  });

  it("checks a held height again once the field is left, in case the keyboard went without a resize", () => {
    vi.useFakeTimers();
    try {
      watchViewport();
      const input = field();
      input.focus();
      setScreen(393, 600); // e.g. a browser bar came back while typing: held, like a keyboard
      window.dispatchEvent(new Event("resize"));
      expect(read("--vh")).toBe("659");
      input.blur();
      vi.advanceTimersByTime(800);
      expect(read("--vh")).toBe("600");
    } finally {
      vi.useRealTimers();
    }
  });

  it("falls back to innerHeight on browsers without a visual viewport", () => {
    Object.defineProperty(window, "visualViewport", { configurable: true, value: undefined });
    watchViewport();
    expect([read("--vw"), read("--vh")]).toEqual(["393", "659"]);
  });

  it("can be called again: it writes the numbers back (React's development remount clears <html>) and listens once", () => {
    watchViewport();
    const installed = listeners.length;
    root.removeAttribute("style");
    watchViewport();
    expect([read("--vw"), read("--vh")]).toEqual(["393", "659"]);
    expect(listeners.length).toBe(installed);
  });

  it("waits for a real size (a page opened in a hidden tab)", () => {
    setScreen(0, 0);
    watchViewport();
    expect(read("--vw")).toBe("");
    resize(360, 704);
    expect([read("--vw"), read("--vh")]).toEqual(["360", "704"]);
  });
});

describe("VIEWPORT_SCRIPT", () => {
  it("is self-contained: it runs as the inline <head> script, with nothing from the module", () => {
    setScreen(402, 681);
    new Function(VIEWPORT_SCRIPT)();
    expect([read("--vw"), read("--vh")]).toEqual(["402", "681"]);
  });
});
