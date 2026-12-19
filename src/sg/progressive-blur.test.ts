import { expect, test } from "nsh/test";
import { buildRows, clampSidebarBlurHeight, sidebarRampFor, type SidebarRampInput } from "./progressive-blur";

// The sidebar edge decision is pure: these assertions are the contract the two
// layouts mount. `overflow` is derived from the measured heights unless a
// caller passes it, so the 1 pt threshold is testable without a renderer.

const ramp = (input: Omit<SidebarRampInput, "mode" | "offsetY" | "contentHeight" | "viewportHeight"> & Partial<SidebarRampInput>) =>
  sidebarRampFor({ mode: "auto", offsetY: 0, contentHeight: 1000, viewportHeight: 500, ...input });

test("auto shows no ramp when the nav fits, including the 1 pt slack", () => {
  expect(ramp({ contentHeight: 400, viewportHeight: 500 })).toEqual({ top: false, bottom: false });
  expect(ramp({ contentHeight: 500, viewportHeight: 500 })).toEqual({ top: false, bottom: false });
  // 501 is exactly one point taller: still treated as fitting.
  expect(ramp({ contentHeight: 501, viewportHeight: 500 })).toEqual({ top: false, bottom: false });
  // One more point overflows and the bottom edge lights at the top.
  expect(ramp({ contentHeight: 502, viewportHeight: 500, offsetY: 0 })).toEqual({ top: false, bottom: true });
  // Nothing measured yet is treated as fitting, so no ramp flashes.
  expect(ramp({ contentHeight: 0, viewportHeight: 0 })).toEqual({ top: false, bottom: false });
  expect(ramp({ contentHeight: 1000, viewportHeight: 0 })).toEqual({ top: false, bottom: false });
});

test("auto lights the correct edges as the content scrolls", () => {
  // At the top only the bottom edge shows.
  expect(ramp({ offsetY: 0 })).toEqual({ top: false, bottom: true });
  // 1 pt from the top still counts as the top (hysteresis).
  expect(ramp({ offsetY: 1 })).toEqual({ top: false, bottom: true });
  expect(ramp({ offsetY: 2 })).toEqual({ top: true, bottom: true });
  // Mid-list both edges show.
  expect(ramp({ offsetY: 250 })).toEqual({ top: true, bottom: true });
  // Within 1 pt of the end only the top edge shows.
  expect(ramp({ offsetY: 498 })).toEqual({ top: true, bottom: true });
  expect(ramp({ offsetY: 499 })).toEqual({ top: true, bottom: false });
  expect(ramp({ offsetY: 500 })).toEqual({ top: true, bottom: false });
  // A negative offset is clamped to the top.
  expect(ramp({ offsetY: -12 })).toEqual({ top: false, bottom: true });
});

test("an explicit overflow overrides the height derivation", () => {
  // The heights say it overflows, but the caller reports it fits.
  expect(ramp({ overflow: false, contentHeight: 1000, offsetY: 250 })).toEqual({ top: false, bottom: false });
  // The heights fit within the 1 pt slack, but the caller reports overflow;
  // at an offset past the top the top edge lights.
  expect(ramp({ overflow: true, contentHeight: 501, viewportHeight: 500, offsetY: 2 })).toEqual({ top: true, bottom: false });
});

test("always draws both ramps with content and off draws none", () => {
  expect(sidebarRampFor({ mode: "always", offsetY: 0, contentHeight: 40, viewportHeight: 500 })).toEqual({ top: true, bottom: true });
  expect(sidebarRampFor({ mode: "always", offsetY: 900, contentHeight: 1000, viewportHeight: 500 })).toEqual({ top: true, bottom: true });
  expect(sidebarRampFor({ mode: "always", offsetY: 0, contentHeight: 0, viewportHeight: 0 })).toEqual({ top: false, bottom: false });
  expect(sidebarRampFor({ mode: "off", offsetY: 250, contentHeight: 1000, viewportHeight: 500 })).toEqual({ top: false, bottom: false });
  expect(sidebarRampFor({ mode: "off", offsetY: 0, contentHeight: 0, viewportHeight: 0 })).toEqual({ top: false, bottom: false });
});

test("the sidebar ramp height is whole points from 8 to 48, defaulting to 18", () => {
  expect(clampSidebarBlurHeight(undefined)).toBe(18);
  expect(clampSidebarBlurHeight(Number.NaN)).toBe(18);
  expect(clampSidebarBlurHeight(Number.POSITIVE_INFINITY)).toBe(18);
  expect(clampSidebarBlurHeight(-4)).toBe(8);
  expect(clampSidebarBlurHeight(7.6)).toBe(8);
  expect(clampSidebarBlurHeight(8)).toBe(8);
  expect(clampSidebarBlurHeight(18)).toBe(18);
  expect(clampSidebarBlurHeight(18.4)).toBe(18);
  expect(clampSidebarBlurHeight(48)).toBe(48);
  expect(clampSidebarBlurHeight(120)).toBe(48);
});

test("the fallback ramp paints an opaque tint and the native stack has three layers", () => {
  const fallback = buildRows({ count: 3, maxBlur: 18, dir: "bottom", mode: "fallback", tint: "#101010" });
  expect(fallback.length).toBe(1);
  expect(fallback[0].meta.fallback).toBe(true);
  expect(fallback[0].meta.blur).toBe(0);
  expect((fallback[0].style as { backgroundImage?: string }).backgroundImage).toContain("#101010");

  const native = buildRows({ count: 3, maxBlur: 18, dir: "bottom", mode: "blur" });
  expect(native.length).toBe(3);
  expect(native.map((row) => row.id)).toEqual(["bottom:blur:3:0", "bottom:blur:3:1", "bottom:blur:3:2"]);
  // Static output: the layers carry no transition, so reduced motion needs none.
  for (const row of native) expect((row.style as { transitionDuration?: unknown }).transitionDuration).toBeUndefined();
});
