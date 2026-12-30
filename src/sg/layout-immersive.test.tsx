import { expect, open, test } from "nsh/test";

test("contentMode fill gives the page the whole classic content region with no dock", async () => {
  const app = await open("./layout-immersive.fixture.tsx", { width: 1440, height: 900, platform: "macos" });

  expect(app.shows("id:sg-shell-fill")).toBe(true);
  expect(app.shows("id:sg-shell-scroll")).toBe(false);
  expect(app.shows("id:sg-shell-dock")).toBe(false);
  const full = app.layout("id:sg-shell-fill");
  const surface = app.layout("id:imm-surface-canvas");
  expect(full).not.toBeNull();
  expect(surface).not.toBeNull();
  // Full rail 232 pt, bar 44 pt: the page starts at x=232/y=44 and fills the rest.
  expect(full?.x).toBe(232);
  expect(full?.y).toBe(44);
  expect(full?.width).toBe(1440 - 232);
  expect(full?.height).toBe(900 - 44);
  expect(surface?.x).toBe(232);
  expect(surface?.y).toBe(44);
  expect(surface?.width).toBe(1440 - 232);
  expect(surface?.height).toBe(900 - 44);

  // The topBar function sees the active route and updates with navigation.
  expect(app.accessibility("id:imm-topbar-active")?.name).toBe("Top alpha");
  expect(app.shows("id:sg-shell-title")).toBe(false);
  expect(app.shows("id:sg-shell-topbar")).toBe(true);
  await app.press("id:sg-shell-rail >> label:Beta");
  expect(app.accessibility("id:imm-topbar-active")?.name).toBe("Top beta");
  expect(app.texts()).toContain("Canvas of canvas · added 0");
});

test("contentMode fill fills the floating card and keeps the topBar strip", async () => {
  const app = await open("./layout-immersive-floating.fixture.tsx", { width: 1440, height: 900, platform: "macos" });

  expect(app.shows("id:sg-shell-canvas")).toBe(true);
  expect(app.shows("id:sg-shell-fill")).toBe(true);
  expect(app.shows("id:sg-shell-scroll")).toBe(false);
  expect(app.shows("id:sg-shell-dock")).toBe(false);
  const card = app.layout("id:sg-shell-canvas");
  const full = app.layout("id:sg-shell-fill");
  const surface = app.layout("id:imm-surface-canvas");
  expect(card).not.toBeNull();
  expect(full).not.toBeNull();
  expect(surface).not.toBeNull();
  expect(full?.x).toBe(card?.x);
  expect(full?.y).toBe(card?.y);
  expect(full?.width).toBe(card?.width);
  expect(full?.height).toBe(card?.height);
  expect(surface?.x).toBe(card?.x);
  expect(surface?.y).toBe(card?.y);
  expect(surface?.width).toBe(card?.width);
  expect(surface?.height).toBe(card?.height);
  expect(app.shows("id:imm-top-tabs-tab-canvas")).toBe(true);
  expect(app.shows("id:imm-top-action")).toBe(true);
  expect(app.shows("id:sg-shell-title")).toBe(false);
});

test("center placement keeps the title beside the topBar", async () => {
  const wide = await open("./layout-immersive-center.fixture.tsx", { width: 1440, height: 900, platform: "macos" });
  expect(wide.shows("id:sg-shell-title")).toBe(true);
  expect(wide.accessibility("id:sg-shell-title")?.name).toBe("Alpha");
  expect(wide.shows("id:sg-shell-topbar")).toBe(true);
  const title = wide.layout("id:sg-shell-title");
  const topbar = wide.layout("id:sg-shell-topbar");
  expect((topbar?.x ?? 0) > (title?.x ?? 0)).toBe(true);
  await wide.press("id:sg-shell-rail >> label:Beta");
  expect(wide.accessibility("id:sg-shell-title")?.name).toBe("Beta");
  expect(wide.accessibility("id:imm-topbar-active")?.name).toBe("Top beta");

  // A deliberately collapsed rail at a wide window still keeps the title.
  await wide.press("id:sg-shell-bar >> label:Collapse sidebar");
  expect(wide.shows("id:sg-shell-title")).toBe(true);
  expect(wide.shows("id:sg-shell-topbar")).toBe(true);
  const collapsedTop = wide.layout("id:sg-shell-topbar");
  const collapsedTitle = wide.layout("id:sg-shell-title");
  expect((collapsedTop?.x ?? 0) > (collapsedTitle?.x ?? 0)).toBe(true);
});

test("center placement yields on a compact desktop width", async () => {
  // Compact desktop width gives the slot the bar too (icon rail 64 pt).
  const compact = await open("./layout-immersive-center.fixture.tsx", { width: 760, height: 700, platform: "macos" });
  expect(compact.shows("id:sg-shell-title")).toBe(false);
  expect(compact.shows("id:sg-shell-topbar")).toBe(true);
  expect(compact.shows("id:imm-top-tabs-tab-canvas")).toBe(true);
  const compactFull = compact.layout("id:sg-shell-fill");
  expect(compactFull?.x).toBe(64);
  expect(compactFull?.y).toBe(44);
  expect(compactFull?.width).toBe(760 - 64);
  expect(compactFull?.height).toBe(700 - 44);
});

test("center placement yields on a narrow drawer width", async () => {
  // Drawer/narrow widths give the slot the bar: title/subtitle give way.
  const narrow = await open("./layout-immersive-center.fixture.tsx", { width: 390, height: 844, platform: "macos" });
  expect(narrow.shows("id:sg-shell-title")).toBe(false);
  expect(narrow.shows("id:sg-shell-topbar")).toBe(true);
  expect(narrow.shows("id:imm-top-tabs-tab-canvas")).toBe(true);
  expect(narrow.shows("id:sg-shell-fill")).toBe(true);
  expect(narrow.layout("id:sg-shell-fill")?.width).toBe(390);
});

test("contentMode fill keeps safe-area sides and bottom on a notched phone", async () => {
  const app = await open("./layout-immersive.fixture.tsx", {
    width: 390,
    height: 844,
    platform: "ios",
    safeArea: { top: 47, left: 0, right: 0, bottom: 34 },
  });
  const full = app.layout("id:sg-shell-fill");
  const surface = app.layout("id:imm-surface-canvas");
  expect(full).not.toBeNull();
  expect(full?.width).toBe(390);
  expect(full?.y).toBe(44 + 47);
  expect(full?.height).toBe(844 - 44 - 47);
  // The bottom safe area is reserved inside the full-bleed region.
  expect(surface?.y).toBe(44 + 47);
  expect(surface?.height).toBe(844 - 44 - 47 - 34);
});
