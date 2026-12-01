/**
 * The screen as <Stage> needs it, published on <html> as plain numbers (CSS px):
 *
 *   --vw, --vh                    the page area: what is visible of the page at zoom 1
 *   --sat, --sar, --sab, --sal    the safe-area insets (notch, home indicator)
 *
 * `globals.css` turns them into the stage's scale and size (`.stage`), so the
 * layout is right in the very first paint, before React has loaded, and a
 * resize never re-renders anything. The stage is scaled *and* centred from
 * these same numbers; it does not use `dvh`, which on some browsers (Chrome on
 * iPhone) is taller than what is visible and pushed a centred frame down.
 *
 * The width is the layout viewport's (`documentElement.clientWidth`, what
 * `width: 100%` is); the height is the visual viewport's, brought back to
 * zoom 1 (`visualViewport.height × scale`). The stage used `window.innerWidth /
 * innerHeight` before, which differ between browsers in two ways that broke it:
 *
 *  - iPhones report the *zoomed* view there. After a pinch or a double tap the
 *    stage re-fitted itself to a view smaller than the page it is centred in,
 *    and sat off to the right and below.
 *  - They shrink while the on-screen keyboard is up (Chrome on iPhone, in-app
 *    browsers, Firefox), which shrank the whole stage to a strip above the keyboard.
 *
 * The keyboard: while a text field has the focus, a height that only got
 * smaller (same width) is the keyboard, and the height from before is kept.
 * The stage keeps its size and the browser brings the field into view.
 *
 * `watchViewport` is inlined into <head> as text (app/layout.tsx), so it must
 * stay self-contained and plain: no imports, nothing from the module scope,
 * no syntax that needs a helper. <Stage> also calls it (it is idempotent) in
 * case the inline copy did not run, and because React's development remount
 * resets the attributes of <html>.
 */
export function watchViewport(): void {
  const w = window as unknown as { __hcirtiViewport?: () => void };
  if (w.__hcirtiViewport) {
    w.__hcirtiViewport();
    return;
  }

  const root = document.documentElement;
  let width = 0;
  let height = 0;
  // Only a touch screen has an on-screen keyboard; on a desktop a shorter window is just a shorter window.
  const touch = navigator.maxTouchPoints > 0 || (!!window.matchMedia && window.matchMedia("(any-pointer: coarse)").matches);
  const NO_KEYBOARD = /^(button|checkbox|color|file|image|radio|range|reset|submit)$/;

  /** A field that brings up the on-screen keyboard has the focus. */
  function typing(): boolean {
    const el = document.activeElement as HTMLElement | null;
    if (!el) return false;
    if (el.tagName === "INPUT") return !NO_KEYBOARD.test((el as HTMLInputElement).type);
    return el.tagName === "TEXTAREA" || el.isContentEditable === true;
  }

  /** env() cannot be read from script: park the insets in custom properties and read those back, resolved. */
  function inset(side: string): number {
    const name = "--safe-" + side;
    if (!root.style.getPropertyValue(name)) root.style.setProperty(name, "env(safe-area-inset-" + side + ", 0px)");
    return parseFloat(getComputedStyle(root).getPropertyValue(name)) || 0;
  }

  function measure(): void {
    const view = window.visualViewport;
    const nextWidth = root.clientWidth;
    const nextHeight = view ? Math.round(view.height * view.scale) : window.innerHeight;
    if (!nextWidth || !nextHeight) return;
    const keyboard = touch && nextWidth === width && nextHeight < height && typing();
    width = nextWidth;
    if (!keyboard) height = nextHeight;
    root.style.setProperty("--vw", String(width));
    root.style.setProperty("--vh", String(height));
    root.style.setProperty("--sat", String(inset("top")));
    root.style.setProperty("--sar", String(inset("right")));
    root.style.setProperty("--sab", String(inset("bottom")));
    root.style.setProperty("--sal", String(inset("left")));
  }

  w.__hcirtiViewport = measure;
  measure();
  window.addEventListener("resize", measure);
  window.addEventListener("orientationchange", measure);
  // Back / forward cache, and browsers that settle their bars after the first paint.
  window.addEventListener("pageshow", measure);
  document.addEventListener("DOMContentLoaded", measure);
  // Browser bars and the keyboard move the visual viewport without always sending `resize`.
  if (window.visualViewport) window.visualViewport.addEventListener("resize", measure);
  // A height that was held for the keyboard is checked again once the field is left and the keyboard has gone.
  document.addEventListener("focusout", function () {
    window.setTimeout(measure, 700);
  });
}

/** `watchViewport` as an inline script for <head>: it runs while the HTML is parsed, before the first paint. */
export const VIEWPORT_SCRIPT = `(${watchViewport.toString()})()`;
