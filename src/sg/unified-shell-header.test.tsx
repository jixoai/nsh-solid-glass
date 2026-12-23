// The UnifiedShell header-slot press and bar-host regression (issue #141
// resize follow-up): the unified bar frames read `sidebarWidth()` (a reactive
// `windowSize()`/`insets()` read), so with an eager style object a window
// resize re-ran the controls child effect and replaced the native `TitleBar`
// host node. With the lazy `barFrame` style accessor the host style is patched
// in place and the node stays mounted. This file runs headless; the press
// checks also run under `nsh test --target macos`. The headless-only commit
// count proves the node was not rebuilt (skipped on `--target`).

import { expect, open, test } from "nsh/test";

const FIXTURE = "./unified-shell-header.fixture.tsx";

const SLOTS = [
  ["Back", "back"],
  ["Meta", "meta"],
  ["Action", "action"],
  ["Side", "side"],
] as const;

type TestApp = Awaited<ReturnType<typeof open>>;

async function pressAll(app: TestApp, slots: readonly (readonly [string, string])[] = SLOTS) {
  for (const [label, expected] of slots) {
    await app.press(`label:${label}`);
    await app.wait(100);
    expect(app.shows(`text:Log: ${expected}`)).toBe(true);
  }
}

function workCountsOf(app: TestApp) {
  try {
    return app.workCounts();
  } catch (error) {
    if ((error as { code?: string } | null)?.code === "ERR_NSH_TEST_UNSUPPORTED") return null;
    throw error;
  }
}

test("header slot buttons fire at the wide desktop layout", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "macos" });
  await pressAll(app);
});

test("resizing the wide window patches the unified bar hosts in place (no TitleBar rebuild)", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "macos" });
  await app.wait(200);
  const before = workCountsOf(app);
  await app.setViewport(1100, 900);
  await app.wait(200);
  const after = workCountsOf(app);
  if (before && after) {
    // One layout commit only: an eager barFrame style re-ran the controls
    // effect and committed a second time, replacing the TitleBar nodes on
    // the base tree; the lazy getter commits once and only patches layout.
    expect(after.commits - before.commits).toBe(1);
  }
  expect(app.layout("id:unified-sidebar-bar")?.width).toBe(240);
  expect(app.layout("id:unified-main-bar")?.width).toBe(860);
  await pressAll(app);
  await app.press("label:Collapse sidebar");
  await app.wait(200);
  expect(app.shows("label:Expand sidebar")).toBe(true);
});

test("resizing across the narrow breakpoint keeps the unified bar slots live", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "macos" });
  await pressAll(app);

  // 1280 -> 700 crosses 760: the sidebar turns into an overlay and the main
  // bar shrinks from 1040 to 460.
  await app.setViewport(700, 800);
  await app.wait(200);
  expect(app.shows("id:unified-sidebar")).toBe(true);
  expect(app.layout("id:unified-main-bar")?.width).toBe(460);
  await pressAll(app, [
    ["Back", "back"],
    ["Action", "action"],
    ["Side", "side"],
  ]);

  // Back up across the breakpoint and press again from the wide layout.
  await app.setViewport(1280, 900);
  await app.wait(200);
  expect(app.layout("id:unified-main-bar")?.width).toBe(1040);
  await pressAll(app);

  // The sidebar toggle in the sidebar's TitleBar pane stays live at both ends.
  await app.press("label:Collapse sidebar");
  await app.wait(200);
  expect(app.shows("label:Expand sidebar")).toBe(true);
  await app.setViewport(700, 800);
  await app.wait(200);
  await pressAll(app, [
    ["Back", "back"],
    ["Action", "action"],
  ]);
  await app.press("label:Expand sidebar");
  await app.wait(200);
  expect(app.shows("label:Collapse sidebar")).toBe(true);
  await pressAll(app, [["Side", "side"]]);
});

test("sidebarWidth clamp resize keeps the sidebar slot and toggle live", async () => {
  const app = await open(FIXTURE, { width: 300, height: 800, platform: "macos" });
  await app.press("label:Expand sidebar");
  await app.wait(200);
  expect(app.shows("id:unified-sidebar")).toBe(true);
  expect(app.layout("id:unified-sidebar-bar")?.width).toBe(240);
  await app.setViewport(250, 800);
  await app.wait(200);
  expect(app.layout("id:unified-sidebar-bar")?.width).toBe(202);
  await pressAll(app, [["Side", "side"]]);
  await app.press("label:Collapse sidebar");
  await app.wait(200);
  expect(app.shows("label:Expand sidebar")).toBe(true);
});
