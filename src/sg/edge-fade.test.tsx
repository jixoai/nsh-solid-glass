// Live edge fade: with `edgeFade` true the nav viewport's wrapper wears the
// edge fade mask (`edgeFadeMaskFor`), read through the wrapper root's
// `accessibilityValue.text`: bottom only at the top, both mid-scroll, top only
// at the end; a fitting nav and `edgeFade` false draw none; `sidebarBlur="off"`
// keeps the mask (the layout keeps measuring the nav for it); an edgeFade
// off->on toggle with blur off starts from the top (the stale measured offset
// is reset on remount). One app per test.
//
// Testability boundary (nsh 0.11.1): `app.viewStyle` exposes no `maskImage`, so
// the live readout is the value the EdgeFade wrapper computes from the same
// mask. The style wiring (maskImage on the viewport wrapper and its removal on
// a fit/disabled host) is unit-tested through the pure `edgeFadeViewStyle`
// helper and pinned by the static contract gate rule (ac) plus a source read —
// a dropped `maskImage` style on the wrapper fails the gate, not the live
// readout.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 1280, height: 900, platform: "macos" as const };

const shellModules = (shell: string) => ({ process: { default: { env: { NSH_SG_INTENT_SHELL: shell } } } } as any);

// The wrapper root's `accessibilityValue.text`: the mask gradient or "none".
const mask = (app: Awaited<ReturnType<typeof open>>, id: string): string => app.accessibility(`id:${id}`)?.value ?? "<missing>";

const shells = [
  ["AppShell", "app", "sg-shell-rail-edge-fade", "sg-shell-rail-nav"],
  ["NativeShell", "native", "native-sidebar-edge-fade", "native-sidebar-nav"],
  ["UnifiedShell", "unified", "unified-sidebar-edge-fade", "unified-sidebar-scroll"],
] as const;

for (const [name, env, fadeId, scrollId] of shells) {
  test(`${name} edgeFade follows the measured nav: bottom at the top, both mid-scroll, top at the end, none on a fit`, async () => {
    const app = await open("./edge-fade.fixture.tsx", {
      ...VIEWPORT,
      modules: env === "app" ? undefined : shellModules(env),
    });
    // Short nav: fits, so no mask.
    expect(app.shows(`id:${fadeId}`)).toBe(true);
    expect(mask(app, fadeId)).toBe("none");
    await app.press("label:Long nav");
    await app.waitUntil(() => mask(app, fadeId) !== "none");
    // At the top the bottom edge fades only (18/500-ish viewport depth is
    // read from the real measurement; the mask starts opaque and ends transparent).
    const top = mask(app, fadeId);
    expect(top.startsWith("linear-gradient(to bottom, black 0%, black ")).toBe(true);
    expect(top.endsWith(", transparent 100%)")).toBe(true);
    // Mid-scroll: both edges fade.
    await app.scroll(`id:${scrollId}`, 120);
    await app.waitUntil(() => mask(app, fadeId).startsWith("linear-gradient(to bottom, transparent 0%, "));
    const mid = mask(app, fadeId);
    expect(mid.includes(", transparent 100%)")).toBe(true);
    // At the end: top edge only; the bottom is opaque at 100%.
    await app.scroll(`id:${scrollId}`, 5000);
    await app.waitUntil(() => mask(app, fadeId).endsWith("black 100%)"));
    const end = mask(app, fadeId);
    expect(end.startsWith("linear-gradient(to bottom, transparent 0%, ")).toBe(true);
    expect(end.endsWith("black 100%)")).toBe(true);
    // Stops are percentages only: no calc() or lengths.
    expect(/calc\(|\d+px|\d+pt|\d+rem/.test(mid)).toBe(false);
    // Shrinking the nav back to a fit removes the mask.
    await app.press("label:Short nav");
    await app.waitUntil(() => mask(app, fadeId) === "none");
    expect(mask(app, fadeId)).toBe("none");
  });
}

test("AppShell edgeFade off draws no mask even on an overflowing nav", async () => {
  const app = await open("./edge-fade.fixture.tsx", { ...VIEWPORT });
  await app.press("label:Edge fade off");
  await app.press("label:Long nav");
  await app.waitUntil(() => app.shows("id:edge-fade-state") && app.texts().includes("long:off:auto"));
  expect(mask(app, "sg-shell-rail-edge-fade")).toBe("none");
  await app.scroll("id:sg-shell-rail-nav", 120);
  expect(mask(app, "sg-shell-rail-edge-fade")).toBe("none");
});

test("AppShell edgeFade stays on with sidebarBlur off (measurement stays wired)", async () => {
  const app = await open("./edge-fade.fixture.tsx", { ...VIEWPORT });
  await app.press("label:Blur off");
  await app.press("label:Long nav");
  await app.waitUntil(() => mask(app, "sg-shell-rail-edge-fade") !== "none");
  // The edge ramps are gone with blur off, but the mask still follows the nav.
  expect(app.shows("id:sg-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(false);
  expect(mask(app, "sg-shell-rail-edge-fade").startsWith("linear-gradient(to bottom, black 0%, black ")).toBe(true);
  await app.scroll("id:sg-shell-rail-nav", 120);
  await app.waitUntil(() => mask(app, "sg-shell-rail-edge-fade").startsWith("linear-gradient(to bottom, transparent 0%, "));
  expect(mask(app, "sg-shell-rail-edge-fade").startsWith("linear-gradient(to bottom, transparent 0%, ")).toBe(true);
  // Blur back on remounts the measured Scroll at the top: the mask returns to
  // the top-of-list fade (bottom only) instead of keeping the stale mid-scroll
  // offset from the previous Scroll.
  await app.press("label:Blur auto");
  await app.waitUntil(() => app.shows("id:sg-sidebar-blur-top"));
  expect(mask(app, "sg-shell-rail-edge-fade").startsWith("linear-gradient(to bottom, black 0%, black ")).toBe(true);
});

test("AppShell edgeFade off->on with sidebarBlur off resets the stale offset to the top", async () => {
  const app = await open("./edge-fade.fixture.tsx", { ...VIEWPORT });
  await app.press("label:Blur off");
  await app.press("label:Edge fade off");
  await app.press("label:Long nav");
  await app.waitUntil(() => app.texts().includes("long:off:off"));
  // The unmeasured Scroll (blur off + edgeFade off) has no handlers; scrolling
  // it moves rows but records no offset.
  await app.scroll("id:sg-shell-rail-nav", 240);
  // Turning edgeFade on remounts the measured Scroll at the top: the mask must
  // be the top-of-list one (bottom fade only), not a stale mid-scroll mask with
  // a top fade.
  await app.press("label:Edge fade on");
  await app.waitUntil(() => mask(app, "sg-shell-rail-edge-fade") !== "none");
  const maskTop = mask(app, "sg-shell-rail-edge-fade");
  expect(maskTop.startsWith("linear-gradient(to bottom, black 0%, black ")).toBe(true);
  expect(maskTop.endsWith(", transparent 100%)")).toBe(true);
});

test("AppShell edgeFade draws the mask on a blur-less Linux host (maskImage is independent of blur)", async () => {
  const app = await open("./edge-fade.fixture.tsx", { width: 1280, height: 900, platform: "linux" });
  await app.press("label:Long nav");
  await app.waitUntil(() => mask(app, "sg-shell-rail-edge-fade") !== "none");
  expect(mask(app, "sg-shell-rail-edge-fade").startsWith("linear-gradient(to bottom, black 0%, black ")).toBe(true);
});
