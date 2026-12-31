import { expect, test } from "nsh/test";
import { buildRows, clampSidebarBlurHeight, edgeFadeMask, edgeFadeMaskFor, edgeFadeViewStyle, rampMounted, rampProgress, sidebarRampFor, type SidebarRampInput } from "./progressive-blur";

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

// The MagicUI band-mask recipe: layer k of N (0-based) has blur
// maxBlur / 2**(N-1-k) and the four-stop plateau mask; the last layer clips
// at the strong edge (`transparent (N-1)/N, black 100%`).

const maskOf = (rows: ReturnType<typeof buildRows>, k: number) =>
  (rows[k].style as { maskImage?: string; backdropFilter?: string }).maskImage;
const blurOf = (rows: ReturnType<typeof buildRows>, k: number) =>
  (rows[k].style as { backdropFilter?: string }).backdropFilter;

test("band masks: N=3 exact stops and blur doubling (weakest first, strongest on the edge)", () => {
  const rows = buildRows({ count: 3, maxBlur: 18, dir: "bottom", mode: "blur" });
  expect(rows.map((row) => row.id)).toEqual(["bottom:blur:3:0", "bottom:blur:3:1", "bottom:blur:3:2"]);
  expect(rows.map((row) => row.meta.blur)).toEqual([4.5, 9, 18]);
  expect(rows.map((row) => blurOf(rows, rows.indexOf(row)))).toEqual(["blur(4.5px)", "blur(9px)", "blur(18px)"]);
  expect(rows.map((row, k) => maskOf(rows, k))).toEqual([
    "linear-gradient(to bottom, transparent 0%, black 33.33%, black 66.67%, transparent 100%)",
    "linear-gradient(to bottom, transparent 33.33%, black 66.67%, black 100%, transparent 133.33%)",
    "linear-gradient(to bottom, transparent 66.67%, black 100%)",
  ]);
  // reach: how deep the mask starts from the strong edge, in percent.
  expect(rows.map((row) => row.meta.reach)).toEqual([100, 66.67, 33.33]);
});

test("band masks: N=5 and N=8 exact stops, directions read in the strong-edge axis", () => {
  const top = buildRows({ count: 5, maxBlur: 16, dir: "top", mode: "blur" });
  expect(top.map((row, k) => maskOf(top, k))).toEqual([
    "linear-gradient(to top, transparent 0%, black 20%, black 40%, transparent 60%)",
    "linear-gradient(to top, transparent 20%, black 40%, black 60%, transparent 80%)",
    "linear-gradient(to top, transparent 40%, black 60%, black 80%, transparent 100%)",
    "linear-gradient(to top, transparent 60%, black 80%, black 100%, transparent 120%)",
    "linear-gradient(to top, transparent 80%, black 100%)",
  ]);
  expect(top.map((row) => row.meta.blur)).toEqual([1, 2, 4, 8, 16]);

  const eight = buildRows({ count: 8, maxBlur: 64, dir: "left", mode: "blur" });
  expect(eight.length).toBe(8);
  expect(eight.map((row) => row.id)).toEqual(Array.from({ length: 8 }, (_, k) => `left:blur:8:${k}`));
  expect(eight.map((row) => row.meta.blur)).toEqual([0.5, 1, 2, 4, 8, 16, 32, 64]);
  expect(eight.map((row, k) => maskOf(eight, k))).toEqual([
    "linear-gradient(to left, transparent 0%, black 12.5%, black 25%, transparent 37.5%)",
    "linear-gradient(to left, transparent 12.5%, black 25%, black 37.5%, transparent 50%)",
    "linear-gradient(to left, transparent 25%, black 37.5%, black 50%, transparent 62.5%)",
    "linear-gradient(to left, transparent 37.5%, black 50%, black 62.5%, transparent 75%)",
    "linear-gradient(to left, transparent 50%, black 62.5%, black 75%, transparent 87.5%)",
    "linear-gradient(to left, transparent 62.5%, black 75%, black 87.5%, transparent 100%)",
    "linear-gradient(to left, transparent 75%, black 87.5%, black 100%, transparent 112.5%)",
    "linear-gradient(to left, transparent 87.5%, black 100%)",
  ]);
  // right reads to right; bottom reads to bottom.
  expect(maskOf(buildRows({ count: 4, maxBlur: 8, dir: "right", mode: "blur" }), 0)).toBe(
    "linear-gradient(to right, transparent 0%, black 25%, black 50%, transparent 75%)",
  );
  expect(maskOf(buildRows({ count: 4, maxBlur: 8, dir: "bottom", mode: "blur" }), 0)).toBe(
    "linear-gradient(to bottom, transparent 0%, black 25%, black 50%, transparent 75%)",
  );
});

test("band masks: off layers stay in the tree with blur(0px) and the same mask; ids are unique", () => {
  const rows = buildRows({ count: 4, maxBlur: 16, dir: "top", mode: "blur", onMask: 0b0101 });
  expect(rows.map((row) => row.meta.on)).toEqual([true, false, true, false]);
  expect(rows.map((row, k) => blurOf(rows, k))).toEqual(["blur(2px)", "blur(0px)", "blur(8px)", "blur(0px)"]);
  expect(new Set(rows.map((row) => row.id)).size).toBe(4);
  expect(rows.map((row) => row.meta.layer)).toEqual([1, 2, 3, 4]);
});

test("fallback rows stay one opaque tint with no mask and no transition", () => {
  const rows = buildRows({ count: 8, maxBlur: 64, dir: "top", mode: "fallback", tint: "#101010" });
  expect(rows.length).toBe(1);
  expect(rows[0].id).toBe("fallback:top");
  const style = rows[0].style as { backgroundImage?: string; maskImage?: string; backdropFilter?: string; transitionDuration?: unknown };
  expect(style.maskImage).toBeUndefined();
  expect(style.backdropFilter).toBeUndefined();
  expect(style.backgroundImage).toBe("linear-gradient(to bottom, #101010 0%, color-mix(in oklab, #101010 82%, transparent) 38%, transparent 100%)");
  expect(style.transitionDuration).toBeUndefined();
  expect(rows[0].meta.fallback).toBe(true);
  expect(rows[0].meta.blur).toBe(0);
});

test("rampMounted: overflows, always with content, fits/off/unmeasured unmounted", () => {
  expect(rampMounted({ mode: "auto", offsetY: 0, contentHeight: 502, viewportHeight: 500 })).toBe(true);
  expect(rampMounted({ mode: "auto", offsetY: 0, contentHeight: 501, viewportHeight: 500 })).toBe(false);
  expect(rampMounted({ mode: "auto", offsetY: 0, contentHeight: 0, viewportHeight: 500 })).toBe(false);
  expect(rampMounted({ mode: "auto", offsetY: 0, contentHeight: 0, viewportHeight: 0 })).toBe(false);
  expect(rampMounted({ mode: "always", offsetY: 0, contentHeight: 40, viewportHeight: 500 })).toBe(true);
  expect(rampMounted({ mode: "always", offsetY: 0, contentHeight: 0, viewportHeight: 0 })).toBe(false);
  expect(rampMounted({ mode: "off", offsetY: 0, contentHeight: 1000, viewportHeight: 500 })).toBe(false);
  // An explicit overflow override still decides.
  expect(rampMounted({ mode: "auto", overflow: true, offsetY: 0, contentHeight: 100, viewportHeight: 500 })).toBe(true);
  expect(rampMounted({ mode: "auto", overflow: false, offsetY: 0, contentHeight: 1000, viewportHeight: 500 })).toBe(false);
});

test("rampProgress: top 0→1 over height, bottom 1→0 near the end, clamped, fits/off/empty 0", () => {
  const base = { mode: "auto" as const, contentHeight: 1000, viewportHeight: 500, height: 18 };
  // top: 0 at the top, linear over `height`, 1 once offsetY >= height.
  expect(rampProgress({ ...base, offsetY: 0, dir: "top" })).toBe(0);
  expect(rampProgress({ ...base, offsetY: 9, dir: "top" })).toBe(0.5);
  expect(rampProgress({ ...base, offsetY: 18, dir: "top" })).toBe(1);
  expect(rampProgress({ ...base, offsetY: 400, dir: "top" })).toBe(1);
  expect(rampProgress({ ...base, offsetY: -12, dir: "top" })).toBe(0);
  // bottom: 1 while more than `height` remains below, 0 within `height` of the end.
  expect(rampProgress({ ...base, offsetY: 0, dir: "bottom" })).toBe(1);
  expect(rampProgress({ ...base, offsetY: 300, dir: "bottom" })).toBe(1); // 700 remain
  expect(rampProgress({ ...base, offsetY: 491, dir: "bottom" })).toBe(0.5); // 9 remain
  expect(rampProgress({ ...base, offsetY: 500, dir: "bottom" })).toBe(0);
  expect(rampProgress({ ...base, offsetY: 900, dir: "bottom" })).toBe(0);
  // left/right follow the same idea as top/bottom.
  expect(rampProgress({ ...base, offsetY: 9, dir: "left" })).toBe(0.5);
  expect(rampProgress({ ...base, offsetY: 500, dir: "right" })).toBe(0);
  // fits / unmeasured / empty / off / bad height: 0.
  expect(rampProgress({ mode: "auto", offsetY: 20, contentHeight: 500, viewportHeight: 500, height: 18, dir: "top" })).toBe(0);
  expect(rampProgress({ mode: "auto", offsetY: 20, contentHeight: 0, viewportHeight: 0, height: 18, dir: "top" })).toBe(0);
  expect(rampProgress({ mode: "auto", offsetY: 0, contentHeight: 1000, viewportHeight: 0, height: 18, dir: "bottom" })).toBe(0);
  expect(rampProgress({ mode: "off", offsetY: 20, contentHeight: 1000, viewportHeight: 500, height: 18, dir: "top" })).toBe(0);
  expect(rampProgress({ mode: "always", offsetY: 0, contentHeight: 40, viewportHeight: 500, height: 18, dir: "top" })).toBe(1);
  expect(rampProgress({ mode: "auto", offsetY: 20, contentHeight: 1000, viewportHeight: 500, height: 0, dir: "top" })).toBe(0);
  expect(rampProgress({ mode: "auto", offsetY: 20, contentHeight: 1000, viewportHeight: 500, height: Number.NaN, dir: "top" })).toBe(0);
  // 0.001 rounding keeps style diffs stable.
  expect(rampProgress({ ...base, offsetY: 5, dir: "top" })).toBe(0.278);
  expect(rampProgress({ ...base, offsetY: 1, dir: "top" })).toBe(0.056);
});

test("buildRows at count 8 matches the MagicUI gradient-blur reference (blur 0.5..64, 4-stop band masks)", () => {
  // /tmp/magicui-pb.tsx defaults: blurLevels [0.5, 1, 2, 4, 8, 16, 32, 64],
  // lastStart 87.5, layer k start = k * 12.5, mask (k last):
  //   linear-gradient(to position, transparent lastStart%, black 100%)
  //   else (to position, transparent start%, black start+12.5%, black start+25%, transparent start+37.5%)
  const rows = buildRows({ count: 8, maxBlur: 64, dir: "bottom", mode: "blur" });
  expect(rows.length).toBe(8);
  expect(rows.map((row) => row.meta.blur)).toEqual([0.5, 1, 2, 4, 8, 16, 32, 64]);
  expect(rows.map((row) => (row.style as { backdropFilter?: string }).backdropFilter)).toEqual([
    "blur(0.5px)", "blur(1px)", "blur(2px)", "blur(4px)", "blur(8px)", "blur(16px)", "blur(32px)", "blur(64px)",
  ]);
  const masks = rows.map((row) => (row.style as { maskImage?: string }).maskImage);
  expect(masks[0]).toBe("linear-gradient(to bottom, transparent 0%, black 12.5%, black 25%, transparent 37.5%)");
  expect(masks[3]).toBe("linear-gradient(to bottom, transparent 37.5%, black 50%, black 62.5%, transparent 75%)");
  expect(masks[6]).toBe("linear-gradient(to bottom, transparent 75%, black 87.5%, black 100%, transparent 112.5%)");
  expect(masks[7]).toBe("linear-gradient(to bottom, transparent 87.5%, black 100%)");
  // Top direction reads the same bands toward the top edge.
  const top = buildRows({ count: 8, maxBlur: 64, dir: "top", mode: "blur" });
  expect((top[7].style as { maskImage?: string }).maskImage).toBe("linear-gradient(to top, transparent 87.5%, black 100%)");
});


test("edgeFadeMask: percentage-only vertical gradient, 0 fade omits its transparent stop, 0/0 is undefined", () => {
  // Both edges fade: transparent at 0, opaque 12..82, transparent at 100.
  expect(edgeFadeMask({ top: 12, bottom: 18 })).toBe("linear-gradient(to bottom, transparent 0%, black 12%, black 82%, transparent 100%)");
  // Top only: starts opaque (black 0%) and fades the bottom edge only.
  expect(edgeFadeMask({ top: 0, bottom: 18 })).toBe("linear-gradient(to bottom, black 0%, black 82%, transparent 100%)");
  // Bottom only: fades the top edge and ends opaque, no duplicate black 100%.
  expect(edgeFadeMask({ top: 12, bottom: 0 })).toBe("linear-gradient(to bottom, transparent 0%, black 12%, black 100%)");
  // Neither edge: no mask at all.
  expect(edgeFadeMask({ top: 0, bottom: 0 })).toBeUndefined();
  // Fades meeting in the middle keep one opaque stop.
  expect(edgeFadeMask({ top: 50, bottom: 50 })).toBe("linear-gradient(to bottom, transparent 0%, black 50%, transparent 100%)");
  // A full top fade with no bottom fade does not repeat black 100%.
  expect(edgeFadeMask({ top: 100, bottom: 0 })).toBe("linear-gradient(to bottom, transparent 0%, black 100%)");
  // Fades over 100% together clamp: the bottom fade takes the remaining band
  // so the opaque band never inverts.
  expect(edgeFadeMask({ top: 80, bottom: 80 })).toBe("linear-gradient(to bottom, transparent 0%, black 80%, transparent 100%)");
});

test("edgeFadeMask clamps negative, over-100 and non-finite values to 0 (or 100)", () => {
  expect(edgeFadeMask({ top: -10, bottom: -5 })).toBeUndefined();
  expect(edgeFadeMask({ top: Number.NaN, bottom: Number.POSITIVE_INFINITY })).toBeUndefined();
  expect(edgeFadeMask({ top: -10, bottom: 18 })).toBe("linear-gradient(to bottom, black 0%, black 82%, transparent 100%)");
  expect(edgeFadeMask({ top: 12, bottom: 180 })).toBe("linear-gradient(to bottom, transparent 0%, black 12%, transparent 100%)");
  expect(edgeFadeMask({ top: 100, bottom: 0 })).toBe("linear-gradient(to bottom, transparent 0%, black 100%)");
  // Stops are percentages only: no calc(), no px/pt/rem, no raw numbers.
  for (const input of [{ top: 12, bottom: 18 }, { top: 0, bottom: 18 }, { top: 12, bottom: 0 }, { top: 33.333, bottom: 7.5 }]) {
    const mask = edgeFadeMask(input)!;
    expect(/calc\(|\d+px|\d+pt|\d+rem/.test(mask)).toBe(false);
    const body = mask.slice(mask.indexOf(",") + 1).replace(/\)$/, "");
    for (const stop of body.split(",")) {
      expect(/^\s*(?:transparent|black) \d+(?:\.\d+)?%\s*$/.test(stop)).toBe(true);
    }
  }
  // Sub-percent precision is rounded to 2 decimals and stays stable.
  expect(edgeFadeMask({ top: 33.333, bottom: 7.5 })).toBe("linear-gradient(to bottom, transparent 0%, black 33.33%, black 92.5%, transparent 100%)");
});

test("edgeFadeMaskFor: scroll-state mask over rampMounted/rampProgress semantics, no mask on a fit or unmeasured list", () => {
  const base = { contentHeight: 1000, viewportHeight: 500, height: 18 };
  // At the top: bottom fades only; 18/500 = 3.6% depth, bottom progress 1.
  expect(edgeFadeMaskFor({ ...base, offsetY: 0 })).toBe("linear-gradient(to bottom, black 0%, black 96.4%, transparent 100%)");
  // Mid-scroll: both edges fade (top progress 0.5 = 1.8%, bottom progress 1 = 3.6%).
  expect(edgeFadeMaskFor({ ...base, offsetY: 9 })).toBe("linear-gradient(to bottom, transparent 0%, black 1.8%, black 96.4%, transparent 100%)");
  // At the end: top fades only; the bottom is opaque at 100%.
  expect(edgeFadeMaskFor({ ...base, offsetY: 500 })).toBe("linear-gradient(to bottom, transparent 0%, black 3.6%, black 100%)");
  // A fitting list (within the 1 pt slack) and unmeasured lists draw no mask.
  expect(edgeFadeMaskFor({ offsetY: 0, contentHeight: 500, viewportHeight: 500, height: 18 })).toBeUndefined();
  expect(edgeFadeMaskFor({ offsetY: 0, contentHeight: 501, viewportHeight: 500, height: 18 })).toBeUndefined();
  expect(edgeFadeMaskFor({ offsetY: 0, contentHeight: 0, viewportHeight: 0, height: 18 })).toBeUndefined();
  // A non-finite offset is clamped to the top (the bottom edge fades only).
  expect(edgeFadeMaskFor({ ...base, offsetY: Number.NaN })).toBe("linear-gradient(to bottom, black 0%, black 96.4%, transparent 100%)");
  // A deep fade is capped at 50% per edge and the default height is 18 pt.
  expect(edgeFadeMaskFor({ offsetY: 0, contentHeight: 1000, viewportHeight: 20, height: 40 })).toBe("linear-gradient(to bottom, black 0%, black 50%, transparent 100%)");
  expect(edgeFadeMaskFor({ offsetY: 0, contentHeight: 1000, viewportHeight: 500 })).toBe(edgeFadeMaskFor({ ...base, offsetY: 0 }));
  // Invalid heights fall back to the clamp (non-finite -> 18, below 8 -> 8, above 48 -> 48).
  expect(edgeFadeMaskFor({ offsetY: 0, contentHeight: 1000, viewportHeight: 500, height: 2 })).toBe(edgeFadeMaskFor({ ...base, offsetY: 0, height: 8 }));
  expect(edgeFadeMaskFor({ offsetY: 0, contentHeight: 1000, viewportHeight: 500, height: 200 })).toBe(edgeFadeMaskFor({ ...base, offsetY: 0, height: 48 }));
});

test("edgeFadeViewStyle applies maskImage only when a mask exists (the wrapper style wiring)", () => {
  // The EdgeFade wrapper builds its style through this pure helper: a mask adds
  // the maskImage key on top of the base style; no mask (fit/disabled) leaves
  // the base style without any maskImage (nsh drops a previously set key when
  // its style is replaced without it).
  const base = { flex: 1, minHeight: 0 };
  const mask = edgeFadeMask({ top: 0, bottom: 5.2 });
  expect(edgeFadeViewStyle(mask, base)).toEqual({ flex: 1, minHeight: 0, maskImage: "linear-gradient(to bottom, black 0%, black 94.8%, transparent 100%)" });
  expect(edgeFadeViewStyle(undefined, base)).toEqual({ flex: 1, minHeight: 0 });
  expect("maskImage" in edgeFadeViewStyle(undefined, base)).toBe(false);
  expect(edgeFadeViewStyle(mask)).toEqual({ maskImage: mask });
  // A fit / disabled state yields no mask at all, so no maskImage key appears.
  const fitMask = edgeFadeMaskFor({ offsetY: 0, contentHeight: 500, viewportHeight: 500, height: 18 });
  expect(fitMask).toBeUndefined();
  expect("maskImage" in edgeFadeViewStyle(fitMask, base)).toBe(false);
});
