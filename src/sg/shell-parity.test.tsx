// Shell contract parity: the shared core brings the three layouts to one
// contract without changing the premium skins. These tests drive the real
// components through fixtures that import only nsh and `src/sg`.

import { expect, open, test } from "nsh/test";

type TreeNode = { testID?: string | null; children?: TreeNode[]; frame?: { x: number; y: number; width: number; height: number } };
function findNode(nodes: TreeNode[], id: string): TreeNode | null {
  for (const node of nodes) {
    if (node.testID === id) return node;
    const hit = node.children ? findNode(node.children, id) : null;
    if (hit) return hit;
  }
  return null;
}

test("NativeShell onCollapsedChange reports pinned toggles like AppShell and UnifiedShell", async () => {
  const app = await open("./native-shell-collapsed.fixture.tsx", { width: 1280, height: 900 });
  // Starts collapsed: no sidebar, toolbar carries the 31 pt toggle.
  expect(app.shows("id:native-sidebar")).toBe(false);
  expect(app.shows("label:Expand sidebar")).toBe(true);
  expect(app.shows("text:Collapsed: none")).toBe(true);

  await app.press("label:Expand sidebar");
  expect(app.shows("id:native-sidebar")).toBe(true);
  expect(app.shows("text:Collapsed: false")).toBe(true);

  await app.press("label:Collapse sidebar");
  expect(app.shows("id:native-sidebar")).toBe(false);
  expect(app.shows("text:Collapsed: true")).toBe(true);
});

test("AppShell renders ShellItem.count in the rail beside badges", async () => {
  const app = await open("./layout-count.fixture.tsx", { width: 1280, height: 900 });
  expect(app.shows("text:12")).toBe(true);
  expect(app.shows("text:3")).toBe(true);
  expect(app.shows("text:New")).toBe(true);
  // The count is part of the active row tree, like the native sidebar's.
  expect(app.accessibility("id:sg-shell-rail >> label:Inbox")?.selected).toBe(true);
});

test("AppShell shares the unified status slot contract: shared slots", async () => {
  // Shared status slots: left replaces the default dot+title, right stays.
  const status = await open("./layout-appearance.fixture.tsx", { width: 1280, height: 900 });
  expect(status.shows("id:sg-shell-dock")).toBe(true);
  expect(status.shows("text:Appearance: dark")).toBe(true);
});

test("AppShell shares the unified status slot contract: default left slot", async () => {
  // Default left slot: a status dot and the page title.
  const fallback = await open("./layout.fixture.tsx", { width: 1280, height: 900 });
  expect(fallback.shows("id:sg-shell-dock")).toBe(true);
  expect(fallback.texts()).toContain("Alpha");
});

test("AppShell shares the unified contentMode contract: fill hides the dock", async () => {
  // contentMode="fill" is AppShell's only fill mode now; showStatusBar hides the dock.
  const fill = await open("./layout-immersive.fixture.tsx", { width: 1440, height: 900, platform: "macos" });
  expect(fill.shows("id:sg-shell-fill")).toBe(true);
  expect(fill.shows("id:sg-shell-dock")).toBe(false);
  expect(fill.shows("id:sg-shell-scroll")).toBe(false);
});

test("AppShell sidebarSearch heads the rail overlay and toolbarLeading sits between the brand and the title", async () => {
  const app = await open("./layout-slots.fixture.tsx", { width: 1280, height: 900 });
  const header = app.layout("id:sg-shell-rail-header");
  const search = app.layout("id:sg-shell-sidebar-search");
  const firstRow = app.layout("label:Inbox");
  expect(header).not.toBeNull();
  expect(search).not.toBeNull();
  expect(firstRow).not.toBeNull();
  // The search sits inside the overlaid header, and the first nav row starts
  // below the taller header clearance.
  expect((search?.y ?? 0) >= (header?.y ?? 0)).toBe(true);
  expect((search?.y ?? 0) + (search?.height ?? 0) <= (header?.y ?? 0) + (header?.height ?? 0)).toBe(true);
  expect(firstRow?.y ?? 0).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));
  expect(app.shows("text:Quick search")).toBe(true);

  // The rail overlay carries search only: the brand now lives in the top bar.
  expect(app.shows("id:sg-shell-rail-header >> id:sg-brand-mark")).toBe(false);
  expect(app.shows("id:sg-shell-bar >> id:sg-bar-brand")).toBe(true);
  // toolbarLeading renders in the bar after the brand cluster and before the title.
  const leading = app.layout("id:layout-leading");
  const title = app.layout("id:sg-shell-title");
  const brand = app.layout("id:sg-bar-brand");
  expect(leading).not.toBeNull();
  expect(title).not.toBeNull();
  expect(brand).not.toBeNull();
  expect((leading?.x ?? 0) > (brand?.x ?? 0)).toBe(true);
  expect((title?.x ?? 0) > (leading?.x ?? 0)).toBe(true);

  // showStatusBar={false} hides the dock even with statusLeft set.
  expect(app.shows("id:sg-shell-dock")).toBe(false);
  expect(app.shows("text:Ready")).toBe(false);
});

test("UnifiedShell floatingCanvas draws the chrome, canvas card, panels and status slots", async () => {
  const wide = await open("./unified-shell-floating.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(wide.shows("id:unified-chrome")).toBe(true);
  expect(wide.shows("id:unified-canvas")).toBe(true);
  // The card sits below the floating control row and is inset 12 pt from the
  // sidebar edge (240 pt) and the window edge.
  const sidebar = wide.layout("id:unified-sidebar");
  const card = wide.layout("id:unified-canvas");
  expect(sidebar).not.toBeNull();
  expect(card).not.toBeNull();
  expect(card?.x).toBe(240 + 12);
  expect(card?.y).toBe(44 + 12);
  expect(wide.viewStyle("id:unified-canvas")?.cornerRadii).toEqual([18, 18, 18, 18]);
  // Panels mount inside the card on a wide desktop.
  expect(wide.shows("id:unified-panel-bottom")).toBe(true);
  expect(wide.shows("id:unified-panel-right")).toBe(true);
  expect(wide.shows("text:Bottom panel")).toBe(true);
  expect(wide.shows("text:Right panel")).toBe(true);
  // The status row lives inside the card with both slots.
  expect(wide.shows("id:unified-status-bar")).toBe(true);
  expect(wide.shows("text:Ready")).toBe(true);
  expect(wide.shows("text:40 items")).toBe(true);
  // Navigation and page transitions keep working inside the card; the page
  // ground reaches the renderPage path (floating = the card fill, ground=1).
  expect(wide.shows("text:Page of inbox")).toBe(true);
  expect(wide.texts("id:ground-readout").join("")).toBe("ground=1");
  await wide.press("id:unified-sidebar >> label:Sent");
  expect(wide.shows("text:Page of sent")).toBe(true);
  // During the transition both the live page and the outgoing clone read the
  // same page ground (both are wrapped by PageGroundProvider in PageStack).
  expect(wide.texts("id:ground-readout").every((text) => text === "ground=1")).toBe(true);
  expect(wide.texts("id:ground-readout").length).toBeGreaterThanOrEqual(1);
});

test("UnifiedShell floatingCanvas unmounts the panels below the collapse threshold", async () => {
  // Below collapseBelow (1100) both panels unmount; the card takes the space.
  const narrow = await open("./unified-shell-floating.fixture.tsx", { width: 1000, height: 800, platform: "macos" });
  expect(narrow.shows("id:unified-canvas")).toBe(true);
  expect(narrow.shows("id:unified-panel-bottom")).toBe(false);
  expect(narrow.shows("id:unified-panel-right")).toBe(false);
});

test("UnifiedShell floatingCanvas never mounts panels on non-desktop hosts", async () => {
  // Non-desktop hosts never mount the panels.
  const ios = await open("./unified-shell-floating.fixture.tsx", { width: 1280, height: 900, platform: "ios" });
  expect(ios.shows("id:unified-panel-bottom")).toBe(false);
  expect(ios.shows("id:unified-panel-right")).toBe(false);
});

test("UnifiedShell sidebarBlur follows the measured nav and honors the unified contentMode", async () => {
  const app = await open("./unified-shell-sidebar-blur.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const progress = (id: string): number => Number(app.accessibility(`id:${id}`)?.value ?? Number.NaN);
  expect(app.shows("id:unified-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:unified-sidebar-blur-bottom")).toBe(false);
  expect(app.shows("id:unified-main-scroll")).toBe(true);
  expect(app.shows("id:unified-shell-fill")).toBe(false);
  expect(app.shows("id:unified-status-bar")).toBe(true);

  await app.press("label:Long nav");
  // Both stacks stay mounted while the nav overflows; the top is translated
  // out (progress 0), the bottom rests (progress 1).
  expect(app.shows("id:unified-sidebar-blur-top")).toBe(true);
  expect(app.shows("id:unified-sidebar-blur-bottom")).toBe(true);
  expect(progress("unified-sidebar-blur-top")).toBe(0);
  expect(progress("unified-sidebar-blur-bottom")).toBe(1);
  expect(app.layout("id:unified-sidebar-blur-bottom")?.height).toBe(18);
  // Native macOS sidebar material: no opaque ramp base.
  expect(app.shows("id:unified-sidebar-blur-base-top")).toBe(false);

  await app.scroll("id:unified-sidebar-scroll", 120);
  expect(progress("unified-sidebar-blur-top")).toBe(1);
  expect(progress("unified-sidebar-blur-bottom")).toBe(1);

  await app.scroll("id:unified-sidebar-scroll", 5000);
  expect(progress("unified-sidebar-blur-top")).toBe(1);
  expect(progress("unified-sidebar-blur-bottom")).toBe(0);

  await app.press("label:Off blur");
  expect(app.shows("id:unified-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:unified-sidebar-blur-bottom")).toBe(false);

  await app.press("label:Short nav");
  await app.press("label:Always blur");
  expect(app.shows("id:unified-sidebar-blur-top")).toBe(true);
  expect(app.shows("id:unified-sidebar-blur-bottom")).toBe(true);
  // `always` is at rest: both stacks at progress 1.
  expect(progress("unified-sidebar-blur-top")).toBe(1);
  expect(progress("unified-sidebar-blur-bottom")).toBe(1);

  // contentMode="fill" drops the outer Scroll and fills the main column while
  // the status row keeps its own height below it.
  await app.press("label:Fill content");
  expect(app.shows("id:unified-shell-fill")).toBe(true);
  expect(app.shows("id:unified-main-scroll")).toBe(false);
  const tree = app.layoutTree() as unknown as TreeNode[];
  const fill = findNode(tree, "unified-shell-fill");
  const status = findNode(tree, "unified-status-bar");
  const main = findNode(tree, "unified-main");
  expect(fill).not.toBeNull();
  expect(status).not.toBeNull();
  expect(main).not.toBeNull();
  // Main keeps the 44 pt floating-control clearance above the fill and the
  // status row owns the remaining height below it.
  const contentHeight = (main?.frame?.height ?? 0) - 44;
  expect(Math.abs((fill?.frame?.height ?? 0) + (status?.frame?.height ?? 0) - contentHeight)).toBeLessThan(1);

  await app.press("label:Padded content");
  expect(app.shows("id:unified-main-scroll")).toBe(true);
  expect(app.shows("id:unified-shell-fill")).toBe(false);
});

test("AppShell exposes the shared status slots with its skin's presentation", async () => {
  // AppShell: 34 pt glass dock with ramp; left default dot+title or custom slot.
  const glass = await open("./layout-appearance.fixture.tsx", { width: 1280, height: 900 });
  expect(glass.shows("id:sg-shell-dock")).toBe(true);
  expect(glass.shows("id:sg-shell-dock-ramp")).toBe(true);
  expect(glass.shows("text:Appearance: dark")).toBe(true);
});

test("NativeShell exposes the shared status slots with its skin's presentation", async () => {
  // NativeShell: slim status row with left/right slots.
  const native = await open("./native-shell-workspace.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(native.shows("id:native-status-bar")).toBe(true);
  expect(native.shows("text:Ready")).toBe(true);
  expect(native.shows("text:Appearance: dark")).toBe(true);
});

test("UnifiedShell exposes the shared status slots with its skin's presentation", async () => {
  // UnifiedShell: slim status row with left/right slots inside main.
  const unified = await open("./unified-shell-sidebar-blur.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(unified.shows("id:unified-status-bar")).toBe(true);
  expect(unified.shows("text:Ready")).toBe(true);
  expect(unified.shows("text:0")).toBe(true);
  await unified.press("label:Collapse sidebar");
  expect(unified.shows("text:1")).toBe(true);
});

test("showStatusBar hides the status area in NativeShell", async () => {
  // NativeShell: both slots render in a slim row; hiding removes the row and
  // returns the bottom safe area to the content.
  const native = await open("./native-shell-status.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(native.shows("id:native-status-bar")).toBe(true);
  expect(native.shows("text:Ready")).toBe(true);
  expect(native.shows("text:40 items")).toBe(true);
  await native.press("label:Hide status");
  expect(native.shows("id:native-status-bar")).toBe(false);
  expect(native.shows("text:hidden")).toBe(true);
});

test("showStatusBar hides the status area in UnifiedShell", async () => {
  // UnifiedShell: toggling showStatusBar removes and restores the slim row.
  const unifiedStatus = await open("./unified-shell-status.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(unifiedStatus.shows("id:unified-status-bar")).toBe(true);
  expect(unifiedStatus.shows("text:Ready")).toBe(true);
  expect(unifiedStatus.shows("text:40 items")).toBe(true);
  await unifiedStatus.press("label:Hide status");
  expect(unifiedStatus.shows("id:unified-status-bar")).toBe(false);
  expect(unifiedStatus.shows("text:hidden")).toBe(true);
  await unifiedStatus.press("label:Show status");
  expect(unifiedStatus.shows("id:unified-status-bar")).toBe(true);
});

test("UnifiedShell floating fixture keeps the status row inside the card", async () => {
  // UnifiedShell floating fixture: the status row sits inside the card.
  const unified = await open("./unified-shell-floating.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(unified.shows("id:unified-status-bar")).toBe(true);
  const card = unified.layout("id:unified-canvas");
  const status = unified.layout("id:unified-status-bar");
  expect(card).not.toBeNull();
  expect(status).not.toBeNull();
  expect((status?.y ?? 0) >= (card?.y ?? 0)).toBe(true);
  expect((status?.x ?? 0) >= (card?.x ?? 0)).toBe(true);
});
