import { expect, open, test } from "nsh/test";

// The sidebar edge blur is a public behavior of both layouts: `auto` follows
// the measured nav, `always` draws both edges and `off` unmounts the work. The
// fixtures expose nav length and mode as live controls, so these tests drive
// the real layouts and read the ramp testIDs.

const APP = "./layout-sidebar-blur.fixture.tsx";
const NATIVE = "./native-shell-sidebar-blur.fixture.tsx";

test("AppShell auto: no ramp when the nav fits, bottom at the top of overflow", async () => {
  const app = await open(APP, { width: 1280, height: 900 });

  expect(app.shows("id:sg-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(false);

  await app.press("label:Long nav");

  // The nav now overflows and its scroll sits at the top: only the bottom
  // edge needs the ramp.
  expect(app.shows("id:sg-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(true);
  // The ramp is the documented depth, not the dock's.
  expect(app.layout("id:sg-sidebar-blur-bottom")?.height).toBe(18);

  await app.scroll("id:sg-shell-rail-nav", 120);

  expect(app.shows("id:sg-sidebar-blur-top")).toBe(true);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(true);

  await app.scroll("id:sg-shell-rail-nav", 5000);

  expect(app.shows("id:sg-sidebar-blur-top")).toBe(true);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(false);

  // Shrinking the nav unmounts the ramp again.
  await app.press("label:Short nav");
  expect(app.shows("id:sg-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(false);
});

test("AppShell off removes the ramps and always draws both with short content", async () => {
  const app = await open(APP, { width: 1280, height: 900 });

  await app.press("label:Long nav");
  await app.press("label:Off blur");
  expect(app.shows("id:sg-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(false);

  await app.scroll("id:sg-shell-rail-nav", 120);
  expect(app.shows("id:sg-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(false);

  await app.press("label:Short nav");
  await app.press("label:Always blur");
  expect(app.shows("id:sg-sidebar-blur-top")).toBe(true);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(true);

  await app.press("label:Auto blur");
  expect(app.shows("id:sg-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(false);
});

test("AppShell fallback, reduced motion and dark keep the same auto ramps", async () => {
  // Linux/GTK has no backdrop blur: `nativeMode()` selects the opaque tint.
  const linux = await open(APP, { width: 1280, height: 900, platform: "linux" });
  await linux.press("label:Long nav");
  expect(linux.shows("id:sg-sidebar-blur-bottom")).toBe(true);
  await linux.scroll("id:sg-shell-rail-nav", 120);
  expect(linux.shows("id:sg-sidebar-blur-top")).toBe(true);

  // The ramp is static, so reduced motion still draws it.
  const still = await open(APP, { width: 1280, height: 900, reducedMotion: true });
  await still.press("label:Long nav");
  expect(still.shows("id:sg-sidebar-blur-bottom")).toBe(true);

  // Light/dark only change the tokens the fallback tint reads.
  const dark = await open(APP, { width: 1280, height: 900, colorScheme: "dark" });
  await dark.press("label:Long nav");
  expect(dark.shows("id:sg-sidebar-blur-bottom")).toBe(true);
});

test("AppShell mounts the ramps in the drawer and removes them when it closes", async () => {
  const app = await open(APP, { width: 520, height: 800, platform: "macos" });

  // Drawer closed: no rail exists, so nothing is measured or mounted.
  expect(app.shows("id:sg-shell-rail")).toBe(false);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(false);

  await app.press("label:Long nav");
  await app.press("label:Open menu");

  expect(app.shows("id:sg-shell-drawer")).toBe(true);
  expect(app.shows("id:sg-shell-drawer-nav")).toBe(true);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(true);

  await app.press("label:Close menu");

  expect(app.shows("id:sg-shell-drawer")).toBe(false);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(false);
});

test("NativeShell auto follows the sidebar nav and stops when it is collapsed", async () => {
  const app = await open(NATIVE, { width: 1280, height: 900, platform: "macos" });

  expect(app.shows("id:native-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(false);

  await app.press("label:Long nav");

  expect(app.shows("id:native-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(true);

  await app.scroll("id:native-sidebar-nav", 120);
  expect(app.shows("id:native-sidebar-blur-top")).toBe(true);
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(true);

  await app.scroll("id:native-sidebar-nav", 5000);
  expect(app.shows("id:native-sidebar-blur-top")).toBe(true);
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(false);

  // A collapsed sidebar is not in the layout: no ramp and no measurement.
  await app.press("label:Collapse sidebar");
  expect(app.shows("id:native-sidebar")).toBe(false);
  expect(app.shows("id:native-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(false);

  await app.press("label:Expand sidebar");
  expect(app.shows("id:native-sidebar")).toBe(true);
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(true);
});

test("NativeShell off/always and the drawer/mobile modes", async () => {
  const app = await open(NATIVE, { width: 1280, height: 900, platform: "macos" });

  await app.press("label:Long nav");
  await app.press("label:Off blur");
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(false);

  await app.press("label:Short nav");
  await app.press("label:Always blur");
  expect(app.shows("id:native-sidebar-blur-top")).toBe(true);
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(true);

  // A narrow desktop keeps the sidebar behind a drawer.
  const drawer = await open(NATIVE, { width: 700, height: 800, platform: "macos" });
  expect(drawer.shows("id:native-sidebar")).toBe(false);
  expect(drawer.shows("id:native-sidebar-blur-bottom")).toBe(false);

  await drawer.press("label:Long nav");
  await drawer.press("label:Open menu");
  expect(drawer.shows("id:native-drawer")).toBe(true);
  expect(drawer.shows("id:native-drawer-sidebar-nav")).toBe(true);
  expect(drawer.shows("id:native-sidebar-blur-bottom")).toBe(true);

  // A phone has no sidebar at all.
  const phone = await open(NATIVE, { width: 420, height: 850 });
  await phone.press("label:Long nav");
  expect(phone.shows("id:native-sidebar")).toBe(false);
  expect(phone.shows("id:native-sidebar-blur-top")).toBe(false);
  expect(phone.shows("id:native-sidebar-blur-bottom")).toBe(false);
});
