// The NativeShell header-slot press regression (issue #141 and its
// appearance-toggle follow-up): slot buttons (`toolbarLeading`,
// `toolbarActions`, `headerMeta`, `headerActions`) must fire their handlers,
// both before and after the built-in appearance toggle flips the scheme. The
// toggle re-colours the toolbar/sidebar bar surfaces, and before the lazy
// `barFrame` style the scheme-reactive style call recreated the native
// `TitleBar` node and dropped nested Rust-component presses (issue #141
// reactive-host-style family). This file opens the fixture without `modules`
// stand-ins so it runs unchanged headless and under `nsh test --target macos`.

import { expect, open, test } from "nsh/test";

const SLOTS = [
  ["Back", "back"],
  ["Refresh", "refresh"],
  ["Meta", "meta"],
  ["Action", "action"],
] as const;

test("header slot buttons fire on every platform (native macOS included)", async () => {
  const app = await open("./native-shell-header.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  for (const [label, expected] of SLOTS) {
    await app.press(`label:${label}`);
    await app.wait(100);
    expect(app.shows(`text:Log: ${expected}`)).toBe(true);
  }
});

test("header slot buttons keep firing after the appearance toggle", async () => {
  const app = await open("./native-shell-header.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(app.shows("label:Switch to light appearance")).toBe(true);

  const darkBar = app.viewStyle("id:native-toolbar-bar")?.backgroundColor;
  await app.press("label:Switch to light appearance");
  await app.wait(300);
  expect(app.shows("label:Switch to dark appearance")).toBe(true);
  // The bar surface still follows the scheme (the lazy style patches the host
  // in place instead of replacing the node), and the node keeps its slots.
  expect(app.viewStyle("id:native-toolbar-bar")?.backgroundColor).not.toBe(darkBar);
  expect(app.viewStyle("id:native-toolbar-bar")?.backgroundColor).toBeDefined();

  for (const [label, expected] of SLOTS) {
    await app.press(`label:${label}`);
    await app.wait(100);
    expect(app.shows(`text:Log: ${expected}`)).toBe(true);
  }

  // The collapse control in the sidebar's own TitleBar pane stays live too.
  await app.press("label:Collapse sidebar");
  await app.wait(200);
  expect(app.shows("label:Expand sidebar")).toBe(true);
  await app.press("label:Switch to dark appearance");
  await app.wait(300);
  await app.press("label:Expand sidebar");
  await app.wait(200);
  expect(app.shows("label:Collapse sidebar")).toBe(true);
});
