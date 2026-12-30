// Lazy loading contract tests: the shared lazy resource and the Solid Glass
// loading pane, through the deterministic fixture in lazy.fixture.tsx (deferred
// success, cached second view, failure → retry, delayed reveal), plus the real
// demo app's lazy pages (home renders, navigating shows the page, deep links
// resolve). The fixture's deferred promises are driven by visible buttons, so
// the pending/ready transitions are deterministic on any engine.

import { expect, open, test } from "nsh/test";
import { cancelPageWarmup, pageReady, pages, preloadPage, warmPageGroup } from "./registry";

const VIEWPORT = { width: 900, height: 720 };

test("lazy fixture: the loading pane shows while pending and the content replaces it once resolved", async () => {
  const app = await open("./lazy.fixture.tsx", { ...VIEWPORT, platform: "macos", reducedMotion: true });

  // Pending: the Solid Glass loading pane with the kit Spinner and the label;
  // role status, polite live region, accessible name from the label.
  expect(app.shows("id:sg-page-loading")).toBe(true);
  expect(app.shows("id:sg-page-loading-spinner")).toBe(true);
  expect(app.texts()).toContain("Loading test page");
  expect(app.accessibility("id:sg-page-loading")?.role).toBe("status");
  // The spinner is decorative (the wrapper's status label already says what is
  // loading), so it is hidden from assistive technology.
  expect(app.accessibility("id:sg-page-loading-spinner")).toBeNull();
  expect(app.shows("id:lazy-page-content")).toBe(false);
  expect(app.shows("id:lazy-flaky-content")).toBe(false);
  expect(app.shows("id:lazy-slow-content")).toBe(false);

  // Resolve the deferred import through its button: the pane leaves and the
  // content mounts in the same slot.
  await app.press("Resolve page");
  await app.waitUntil(() => app.shows("id:lazy-page-content"));
  expect(app.shows("id:sg-page-loading")).toBe(false);
  expect(app.texts()).toContain("Loaded page 1");

  // A second view of the same resolved resource renders at once, with no
  // loading pane of its own.
  await app.press("Mount cached view");
  await app.waitUntil(() => app.shows("id:lazy-page-cached"));
  expect(app.shows("id:sg-page-loading-cached")).toBe(false);
  expect(app.texts()).toContain("Cached page 1");
  // The import ran once: the cached view reused the resolved component.
  expect(app.texts().some((text) => text === "Loaded page 2")).toBe(false);
});

test("lazy fixture: a failed import shows the error face with Retry, the next retry runs the import again, and the recovered content mounts", async () => {
  const app = await open("./lazy.fixture.tsx", { ...VIEWPORT, platform: "macos", reducedMotion: true });
  expect(app.shows("id:sg-page-loading-flaky")).toBe(true);
  expect(app.shows("id:lazy-flaky-content")).toBe(false);
  expect(app.shows("id:sg-page-loading-flaky-spinner")).toBe(true);

  // Fail the import: the spinner does not stay forever — the pane switches to
  // the localized error face with the Retry action.
  await app.press("Fail flaky");
  await app.wait(20);
  expect(app.shows("id:lazy-flaky-content")).toBe(false);
  expect(app.shows("id:sg-page-loading-flaky")).toBe(true);
  expect(app.shows("id:sg-page-loading-flaky-error")).toBe(true);
  expect(app.shows("id:sg-page-loading-flaky-retry")).toBe(true);
  expect(app.texts()).toContain("Could not load this page.");
  expect(app.texts()).toContain("Retry");
  expect(app.shows("id:sg-page-loading-flaky-spinner")).toBe(false);
  expect(app.accessibility("id:sg-page-loading-flaky")?.role).toBe("status");
  expect(app.accessibility("id:sg-page-loading-flaky")?.label).toBe("Could not load this page.");

  // Pressing Retry starts a fresh import attempt: the pane returns to the
  // loading face while the new attempt is in flight, then resolving it mounts
  // the recovered content.
  await app.press("id:sg-page-loading-flaky-retry");
  await app.wait(20);
  expect(app.shows("id:lazy-flaky-content")).toBe(false);
  expect(app.shows("id:sg-page-loading-flaky-spinner")).toBe(true);
  expect(app.shows("id:sg-page-loading-flaky-error")).toBe(false);
  await app.press("Recover flaky");
  await app.waitUntil(() => app.shows("id:lazy-flaky-content"));
  expect(app.shows("id:sg-page-loading-flaky")).toBe(false);
  // The recovered content reports a later attempt count (the import ran again
  // after the failure rather than reusing a stale in-flight promise).
  expect(app.texts().some((text) => text.startsWith("Recovered after") && !text.endsWith("1"))).toBe(true);
});

test("lazy fixture: a synchronous loader throw enters the error face (never rejects) and Retry recovers", async () => {
  const app = await open("./lazy.fixture.tsx", { width: 900, height: 1600, platform: "macos", reducedMotion: true });
  // The loader threw synchronously on its first call: the resource turns that
  // into the failure state, so the pane shows the error face (not a spinner and
  // no crash) and `preload()` never rejects.
  await app.waitUntil(() => app.shows("id:sg-page-loading-sync-error"));
  expect(app.shows("id:sg-page-loading-sync-spinner")).toBe(false);
  expect(app.shows("id:lazy-sync-content")).toBe(false);
  expect(app.texts()).toContain("Retry");

  // Retry starts a fresh attempt (now a deferred promise): the loading face
  // returns while it is in flight, then resolving mounts the content.
  await app.press("id:sg-page-loading-sync-retry");
  await app.wait(20);
  expect(app.shows("id:sg-page-loading-sync-error")).toBe(false);
  expect(app.shows("id:sg-page-loading-sync-spinner")).toBe(true);
  await app.press("Resolve sync");
  await app.waitUntil(() => app.shows("id:lazy-sync-content"));
  expect(app.shows("id:sg-page-loading-sync")).toBe(false);
  expect(app.texts()).toContain("Sync page");
});

test("page registry: pageReady flips after preload, warmPageGroup loads one per idle slot, cancelPageWarmup stops further slots, prototype names resolve safely", async () => {
  // Prototype names never resolve to an inherited member or throw.
  expect(await preloadPage("toString")).toBe(undefined);
  expect(await preloadPage("__proto__")).toBe(undefined);
  expect(await preloadPage("hasOwnProperty")).toBe(undefined);
  expect(pageReady("toString")).toBe(false);
  expect(pages.some((p) => p.id === "toString")).toBe(false);

  // A cancelled warm-up loads nothing.
  expect(pageReady("overview")).toBe(false);
  warmPageGroup("preview");
  cancelPageWarmup();
  await new Promise((resolve) => setTimeout(resolve, 160));
  expect(pageReady("overview")).toBe(false);

  // The Start group has two pages: warming from the home page preloads the
  // remaining one through the idle timer chain.
  warmPageGroup("preview");
  const started = Date.now();
  while (!pageReady("overview") && Date.now() - started < 2000) await new Promise((resolve) => setTimeout(resolve, 20));
  expect(pageReady("overview")).toBe(true);

  // A multi-page group loads one page per idle slot; cancelling after the
  // first slot stops the remaining pages.
  warmPageGroup("controls");
  const firstSlot = Date.now();
  while (!pageReady("kit") && Date.now() - firstSlot < 2000) await new Promise((resolve) => setTimeout(resolve, 20));
  expect(pageReady("kit")).toBe(true);
  cancelPageWarmup();
  const cancelledAt = Date.now();
  await new Promise((resolve) => setTimeout(resolve, 160));
  expect(pageReady("forms")).toBe(false);
  expect(Date.now() - cancelledAt >= 120).toBe(true);
  expect(pageReady("kit")).toBe(true);

  // Direct preload: false → true.
  expect(pageReady("text")).toBe(false);
  await preloadPage("text");
  expect(pageReady("text")).toBe(true);
});

test("lazy fixture: the loading pane is delayed by default", async () => {
  // Default (no reduced motion): the pane mounts hidden (opacity 0) while the
  // delay runs, so an instant load never flashes.
  const app = await open("./lazy.fixture.tsx", { ...VIEWPORT, platform: "macos", clock: {} });
  expect(app.shows("id:sg-page-loading-slow")).toBe(true);
  expect(app.viewStyle("id:sg-page-loading-slow")?.opacity).toBe(0);
  // After the reveal delay the pane fades in.
  await app.clock!.runFor(200);
  await app.waitUntil(() => (app.viewStyle("id:sg-page-loading-slow")?.opacity ?? 0) > 0);
  expect(app.viewStyle("id:sg-page-loading-slow")?.opacity).toBe(1);
});

test("lazy fixture: reduced motion shows the loading pane at once", async () => {
  // Reduced motion: the pane is shown at once, static.
  const still = await open("./lazy.fixture.tsx", { ...VIEWPORT, platform: "macos", reducedMotion: true, clock: {} });
  expect(still.shows("id:sg-page-loading-slow")).toBe(true);
  expect(still.viewStyle("id:sg-page-loading-slow")?.opacity).toBe(1);
});

test("lazy fixture: the loading pane uses the continuous corner, token surface and no literal transition", async () => {
  const app = await open("./lazy.fixture.tsx", { ...VIEWPORT, platform: "macos" });
  const style = app.viewStyle("id:sg-page-loading");
  // Every rounded style in the app is continuous (corners(R.card) = 14).
  expect(style?.cornerRadii).toEqual([14, 14, 14, 14]);
  expect(style?.backgroundColor).toBeDefined();
  // Static readout of the pane: the label is the given copy (no bare copy in
  // the kit; the caller passes the localized label).
  expect(app.accessibility("id:sg-page-loading")?.label).toBe("Loading test page");
});

test("demo app: the home page and a navigated page render through the lazy registry", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900, platform: "macos" });
  // The home page resolves (the lazy renderer shows the live catalog).
  await app.waitUntil(() => app.texts().includes("Presses: 0"));
  expect(app.texts()).toContain("Components Preview");

  // Navigate to a non-home page: the route swap lands and the page body is
  // the real page (the lazy pane is never left stuck).
  await app.press("id:sg-shell-rail >> label:Controls");
  await app.waitUntil(() => app.texts().includes("Buttons"));
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Controls");
  expect(app.texts()).toContain("Button, link, toggle, switch, checkbox, radio, slider, progress, number, OTP");

  // Selecting another page shows that page too.
  await app.press("id:sg-shell-rail >> label:Component Kit");
  await app.waitUntil(() => app.texts().includes("Composed card"));
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Component Kit");
});

test("demo app: a deep link opens the requested lazy page", async () => {
  const app = await open("../../App.tsx", {
    width: 1280,
    height: 900,
    platform: "macos",
    modules: { process: { default: { env: { NSH_SG_PAGE: "controls" } } } } as any,
  });
  await app.waitUntil(() => app.texts().includes("Buttons"));
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Controls");
});

test("demo app: an unknown deep link falls back to the home page", async () => {
  // An unknown page falls back to the home page.
  const unknown = await open("../../App.tsx", {
    width: 1280,
    height: 900,
    platform: "macos",
    modules: { process: { default: { env: { NSH_SG_PAGE: "no-such-page" } } } } as any,
  });
  await unknown.waitUntil(() => unknown.texts().includes("Presses: 0"));
  expect(unknown.accessibility("id:sg-shell-title")?.name).toBe("Components Preview");
});
