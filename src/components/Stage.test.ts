import { describe, expect, it } from "vitest";
import { fillHeight, fitScale } from "./Stage";

describe("fitScale", () => {
  it("fills full-screen phones whose shape is close to the 402×874 frame", () => {
    expect(fitScale(402, 874)).toBe(1);
    // iPhone 16/17 Pro standalone 402×874 → exact; iPhone 15 393×852 → cover (trims ≤ 2 %)
    expect(fitScale(393, 852)).toBeCloseTo(Math.max(393 / 402, 852 / 874));
    // Android 20:9 full screen 412×915
    expect(fitScale(412, 915)).toBeCloseTo(915 / 874);
  });

  it("keeps the whole frame visible when the shapes differ (browser bars, desktop, scrolling pages)", () => {
    expect(fitScale(393, 660)).toBeCloseTo(660 / 874);
    expect(fitScale(1440, 900)).toBeCloseTo(900 / 874);
    expect(fitScale(393, 852, true)).toBeCloseTo(Math.min(393 / 402, 852 / 874));
  });
});

describe("fillHeight", () => {
  it("fills portrait phones at full width, whatever height the browser bars leave", () => {
    expect(fillHeight(393, 698)).toBeCloseTo(698 / (393 / 402)); // iPhone Safari with bars
    expect(fillHeight(412, 915)).toBeCloseTo(915 / (412 / 402)); // tall Android
  });

  it("shows the whole frame on desktop, landscape, tablets and very short screens", () => {
    expect(fillHeight(1440, 900)).toBeNull();
    expect(fillHeight(820, 1180)).toBeNull(); // iPad portrait: too short at full width
    expect(fillHeight(375, 500)).toBeNull();
  });
});
