import { expect, open, test } from "nsh/test";

const FIXTURE = "./unified-shell.fixture.tsx";

function alphaOf(color: string | null | undefined): number {
  if (!color) return Number.NaN;
  const hex8 = /^#([0-9a-f]{6})([0-9a-f]{2})$/i.exec(color);
  if (hex8) return parseInt(hex8[2], 16) / 255;
  if (/^#[0-9a-f]{6}$/i.test(color)) return 1;
  const rgba = /^rgba?\([^)]*,\s*([0-9.]+)\)$/i.exec(color);
  return rgba ? Number(rgba[1]) : Number.NaN;
}

test("UnifiedShell renders a full-height sidebar + main with floating controls", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "macos" });

  expect(app.shows("id:unified-shell")).toBe(true);
  expect(app.shows("id:unified-sidebar")).toBe(true);
  expect(app.shows("id:unified-main")).toBe(true);
  expect(app.shows("id:unified-controls")).toBe(true);

  // No top-bar band: the panes fill the window and the control row is an
  // absolute floating layer over them.
  expect(app.layout("id:unified-sidebar")?.x).toBe(0);
  expect(app.layout("id:unified-sidebar")?.width).toBe(240);
  expect(app.layout("id:unified-sidebar")?.y).toBe(0);
  expect(app.layout("id:unified-sidebar")?.height).toBe(900);
  expect(app.layout("id:unified-main")?.x).toBe(240);
  expect(app.layout("id:unified-main")?.width).toBe(1040);
  expect(app.layout("id:unified-main")?.height).toBe(900);
  expect(app.layout("id:unified-controls")?.y).toBe(0);

  // Controls sit at the left over the expanded sidebar; main owns the right.
  expect(app.layout("id:unified-sidebar-bar")?.x).toBe(0);
  expect(app.layout("id:unified-sidebar-bar")?.width).toBe(240);
  expect(app.layout("id:unified-main-bar")?.x).toBe(240);
  expect(app.layout("id:unified-main-bar")?.width).toBe(1040);
  expect(app.shows("id:unified-sidebar-toggle")).toBe(true);
  expect(app.shows("id:unified-main-toggle")).toBe(false);
  expect(app.shows("id:unified-sidebar-slot")).toBe(true);
  expect(app.shows("id:unified-leading")).toBe(true);
  expect(app.accessibility("id:unified-title")?.name).toBe("Inbox");
  expect(app.texts()).toContain("Page of inbox");

  // The sidebar's nav Scroll fills the panel from the window top; the brand
  // header overlays it and content clears it at offset 0. Main still starts
  // below the floating controls.
  const sidebar = app.layout("id:unified-sidebar");
  const sideScroll = app.layout("id:unified-sidebar-scroll");
  const sideHeader = app.layout("id:unified-sidebar-header");
  const search = app.layout("id:unified-sidebar-search");
  const firstRow = app.layout("label:Inbox");
  expect(sidebar).not.toBeNull();
  expect(sideScroll).not.toBeNull();
  expect(sideHeader).not.toBeNull();
  expect(search).not.toBeNull();
  expect(firstRow).not.toBeNull();
  expect(sideScroll?.y).toBe(sidebar?.y);
  expect(sideHeader?.y).toBe(sidebar?.y);
  expect((search?.y ?? 0)).toBeGreaterThanOrEqual(sideHeader?.y ?? 0);
  expect((search?.y ?? 0) + (search?.height ?? 0)).toBeLessThanOrEqual((sideHeader?.y ?? 0) + (sideHeader?.height ?? 0));
  expect(firstRow?.y).toBeGreaterThanOrEqual((sideHeader?.y ?? 0) + (sideHeader?.height ?? 0));
  expect((app.layout("id:unified-main-scroll")?.y ?? 0)).toBeGreaterThanOrEqual(44);
});

test("the overlay sidebar header stays over a full-height scroll and scrolling passes under it", async () => {
  // Short height makes the four-item nav overflow the sidebar viewport.
  const app = await open(FIXTURE, { width: 1280, height: 260, platform: "macos" });
  const sidebar = app.layout("id:unified-sidebar");
  const scroll = app.layout("id:unified-sidebar-scroll");
  const header = app.layout("id:unified-sidebar-header");
  const firstRow = app.layout("label:Inbox");
  expect(scroll?.y).toBe(sidebar?.y);
  expect(header?.y).toBe(sidebar?.y);
  const startY = firstRow?.y ?? 0;
  expect(startY).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));

  await app.scroll("id:unified-sidebar-scroll", 80);
  const movedRow = app.layout("label:Inbox");
  expect(movedRow?.y).toBeLessThan(startY);
  expect(movedRow?.y).toBeLessThan((header?.y ?? 0) + (header?.height ?? 0));
});

test("collapsing the sidebar moves the toggle into the main pane", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "macos" });
  expect(app.texts()).toContain("0");

  await app.press("label:Collapse sidebar");
  expect(app.shows("id:unified-sidebar")).toBe(false);
  expect(app.shows("id:unified-sidebar-header")).toBe(false);
  expect(app.shows("id:unified-sidebar-bar")).toBe(false);
  expect(app.shows("id:unified-sidebar-toggle")).toBe(false);
  expect(app.shows("id:unified-main-toggle")).toBe(true);
  expect(app.layout("id:unified-main")?.x).toBe(0);
  expect(app.layout("id:unified-main")?.width).toBe(1280);
  expect(app.layout("id:unified-main-bar")?.x).toBe(0);
  expect(app.layout("id:unified-main-bar")?.width).toBe(1280);
  expect(app.texts()).toContain("1");
  expect(app.texts()).toContain("Page of inbox");

  await app.press("label:Expand sidebar");
  expect(app.shows("id:unified-sidebar")).toBe(true);
  expect(app.shows("id:unified-sidebar-header")).toBe(true);
  expect(app.shows("id:unified-sidebar-bar")).toBe(true);
  expect(app.shows("id:unified-sidebar-toggle")).toBe(true);
  expect(app.shows("id:unified-main-toggle")).toBe(false);
  expect(app.layout("id:unified-main")?.x).toBe(240);
  expect(app.texts()).toContain("2");
});

test("navigation stays inside the expanded sidebar", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "macos" });
  await app.press("id:unified-sidebar >> label:Sent");
  expect(app.accessibility("id:unified-title")?.name).toBe("Sent");
  expect(app.texts()).toContain("Page of sent");
  expect(app.shows("id:unified-sidebar")).toBe(true);
});

test("there is no compact icon rail: intermediate widths keep the full sidebar", async () => {
  const app = await open(FIXTURE, { width: 900, height: 800, platform: "macos" });
  expect(app.shows("id:unified-sidebar")).toBe(true);
  expect(app.layout("id:unified-sidebar")?.width).toBe(240);
  expect(app.layout("id:unified-main")?.x).toBe(240);
  expect(app.layout("id:unified-main")?.width).toBe(660);
  // Full row labels are visible (the icon-rail state does not exist).
  expect(app.texts()).toContain("Inbox");
  expect(app.texts()).toContain("Sent");
});

test("a narrow window starts collapsed and expands the sidebar as an overlay", async () => {
  const app = await open(FIXTURE, { width: 700, height: 800, platform: "macos" });
  expect(app.shows("id:unified-sidebar")).toBe(false);
  expect(app.layout("id:unified-main")?.x).toBe(0);
  expect(app.layout("id:unified-main")?.width).toBe(700);
  expect(app.shows("id:unified-main-toggle")).toBe(true);

  await app.press("label:Expand sidebar");
  expect(app.shows("id:unified-sidebar")).toBe(true);
  expect(app.shows("id:unified-sidebar-header")).toBe(true);
  expect(app.layout("id:unified-sidebar")?.x).toBe(0);
  expect(app.layout("id:unified-sidebar")?.width).toBe(240);
  // The overlay does not squeeze main; the sidebar fills its own column.
  expect(app.layout("id:unified-main")?.x).toBe(0);
  expect(app.layout("id:unified-main")?.width).toBe(700);
  expect(app.layout("id:unified-main-bar")?.x).toBe(240);
  expect(app.layout("id:unified-main-bar")?.width).toBe(460);

  await app.press("label:Sent");
  expect(app.texts()).toContain("Page of sent");
  expect(app.shows("id:unified-sidebar")).toBe(false);
});

test("Windows keeps the main bar at the window's right edge in both states", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "windows" });
  expect(app.layout("id:unified-sidebar")?.width).toBe(240);
  expect(app.layout("id:unified-main-bar")?.x).toBe(240);
  expect(app.layout("id:unified-main-bar")?.width).toBe(1040);
  expect(app.layout("id:unified-sidebar-toggle")?.x).toBeGreaterThanOrEqual(0);

  await app.press("label:Collapse sidebar");
  expect(app.layout("id:unified-main-bar")?.x).toBe(0);
  expect(app.layout("id:unified-main-bar")?.width).toBe(1280);
  expect(app.shows("id:unified-main-toggle")).toBe(true);
});

test("iOS phones start collapsed and respect the top safe area", async () => {
  const app = await open(FIXTURE, { width: 390, height: 844, platform: "ios", safeArea: { top: 47, bottom: 34 } });
  expect(app.shows("id:unified-sidebar")).toBe(false);
  expect(app.layout("id:unified-main")?.width).toBe(390);
  expect(app.layout("id:unified-controls")?.height).toBe(44 + 47);
  await app.press("label:Expand sidebar");
  expect(app.shows("id:unified-sidebar")).toBe(true);
  expect(app.layout("id:unified-sidebar")?.width).toBe(240);
  await app.press("label:Collapse sidebar");
  expect(app.shows("id:unified-sidebar")).toBe(false);
});

test("web fallback paints the sidebar and main surfaces", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "web" });
  expect(app.viewStyle("id:unified-shell")?.backgroundColor).toBeDefined();
  expect(app.viewStyle("id:unified-main")?.backgroundColor).toBeDefined();
  const sidebar = app.viewStyle("id:unified-sidebar");
  expect(sidebar?.backgroundColor).toBeDefined();
  // Web can draw backdrop blur, so the sidebar uses the translucent tint.
  expect(alphaOf(sidebar?.backgroundColor)).toBeLessThan(1);
  expect(alphaOf(sidebar?.backgroundColor)).toBeGreaterThan(0);
});

test("Linux/no-blur fallback paints an opaque sidebar even as an overlay", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "linux" });
  const sidebar = app.viewStyle("id:unified-sidebar");
  expect(sidebar?.backgroundColor).toBeDefined();
  expect(alphaOf(sidebar?.backgroundColor)).toBe(1);

  // The narrow overlay sidebar sits over main: its fill must stay opaque so
  // page text never shows through without a backdrop blur.
  const narrow = await open(FIXTURE, { width: 700, height: 800, platform: "linux" });
  expect(narrow.shows("id:unified-sidebar")).toBe(false);
  await narrow.press("label:Expand sidebar");
  const overlaySidebar = narrow.viewStyle("id:unified-sidebar");
  expect(overlaySidebar?.backgroundColor).toBeDefined();
  expect(alphaOf(overlaySidebar?.backgroundColor)).toBe(1);
});

test("labels and the appearance callback follow the shell contract", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "macos" });
  // The built-in appearance toggle switches the scheme and hands the new
  // value to the consumer callback.
  expect(app.accessibility("id:unified-reported-scheme")?.name).toBe("dark");
  await app.press("label:Switch to light appearance");
  expect(app.accessibility("id:unified-reported-scheme")?.name).toBe("light");
  expect(app.accessibility("label:Switch to dark appearance")).toBeDefined();
});
