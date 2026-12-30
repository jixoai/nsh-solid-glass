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

  // The page column starts below the floating controls, not inside a top bar.
  expect((app.layout("id:unified-sidebar-scroll")?.y ?? 0)).toBeGreaterThanOrEqual(44);
  expect((app.layout("id:unified-main-scroll")?.y ?? 0)).toBeGreaterThanOrEqual(44);
});

test("collapsing the sidebar moves the toggle into the main pane", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "macos" });
  expect(app.texts()).toContain("0");

  await app.press("label:Collapse sidebar");
  expect(app.shows("id:unified-sidebar")).toBe(false);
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
  // Web can draw backdrop blur, so the sidebar keeps its translucent tint over
  // the opaque background ground (the fill rides as a backgroundImage layer,
  // never a translucent backgroundColor under a masked child blur).
  expect(alphaOf(sidebar?.backgroundColor)).toBe(1);
});

test("Linux/no-blur fallback paints an opaque docked sidebar", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "linux" });
  const sidebar = app.viewStyle("id:unified-sidebar");
  expect(sidebar?.backgroundColor).toBeDefined();
  expect(alphaOf(sidebar?.backgroundColor)).toBe(1);
});

test("Linux/no-blur fallback paints an opaque narrow overlay sidebar", async () => {
  // The narrow overlay sidebar sits over main: its fill must stay opaque so
  // page text never shows through without a backdrop blur.
  const narrow = await open(FIXTURE, { width: 700, height: 800, platform: "linux" });
  expect(narrow.shows("id:unified-sidebar")).toBe(false);
  await narrow.press("label:Expand sidebar");
  const overlaySidebar = narrow.viewStyle("id:unified-sidebar");
  expect(overlaySidebar?.backgroundColor).toBeDefined();
  expect(alphaOf(overlaySidebar?.backgroundColor)).toBe(1);
});

test("web narrow overlay sidebar is the opaque fill with no edge ramps even when the nav overflows", async () => {
  // Web can draw backdrop blur, but the narrow overlay sidebar floats over
  // main and is still the opaque fill, with no edge ramps or ramp base even
  // when the sidebar nav overflows.
  const webNarrow = await open("./unified-shell-sidebar-blur.fixture.tsx", { width: 700, height: 800, platform: "web" });
  await webNarrow.press("label:Long nav");
  await webNarrow.press("label:Expand sidebar");
  const webOverlay = webNarrow.viewStyle("id:unified-sidebar");
  expect(webOverlay?.backgroundColor).toBeDefined();
  expect(alphaOf(webOverlay?.backgroundColor)).toBe(1);
  expect(webNarrow.shows("id:unified-sidebar-blur-top")).toBe(false);
  expect(webNarrow.shows("id:unified-sidebar-blur-bottom")).toBe(false);
  expect(webNarrow.shows("id:unified-sidebar-blur-base-top")).toBe(false);
  expect(webNarrow.shows("id:unified-sidebar-blur-base-bottom")).toBe(false);
});

test("Android is blur-less at every API level: docked sidebar stays opaque with no base", async () => {
  // Android is blur-less at every API level in nsh 0.11.1 (backdrop blur
  // leaks native heap, longbridge/nsh issue 8715): the docked sidebar stays opaque
  // with no base even on API 33, and the narrow overlay is opaque too.
  const android = await open("./unified-shell-sidebar-blur.fixture.tsx", { width: 1280, height: 900, platform: "android" });
  await android.press("label:Long nav");
  expect(alphaOf(android.viewStyle("id:unified-sidebar")?.backgroundColor)).toBe(1);
  expect(android.shows("id:unified-sidebar-blur-base-top")).toBe(false);
});

test("Android API 33 docked sidebar stays opaque with no base", async () => {
  const android33Modules = { nsh: { platform: { name: "android", os: "android", version: "33", idiom: "phone", desktop: false, catalyst: false } } } as any;
  const android33 = await open("./unified-shell-sidebar-blur.fixture.tsx", { width: 1280, height: 900, platform: "android", modules: android33Modules });
  await android33.press("label:Long nav");
  expect(alphaOf(android33.viewStyle("id:unified-sidebar")?.backgroundColor)).toBe(1);
  expect(android33.shows("id:unified-sidebar-blur-base-top")).toBe(false);
});

test("Android API 33 narrow overlay sidebar is opaque with no ramps", async () => {
  const android33Modules = { nsh: { platform: { name: "android", os: "android", version: "33", idiom: "phone", desktop: false, catalyst: false } } } as any;
  const android33Narrow = await open("./unified-shell-sidebar-blur.fixture.tsx", { width: 700, height: 800, platform: "android", modules: android33Modules });
  await android33Narrow.press("label:Long nav");
  await android33Narrow.press("label:Expand sidebar");
  expect(alphaOf(android33Narrow.viewStyle("id:unified-sidebar")?.backgroundColor)).toBe(1);
  expect(android33Narrow.shows("id:unified-sidebar-blur-top")).toBe(false);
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

test("a frameless Windows unified bar ends in the three caption buttons", async () => {
  const app = await open(FIXTURE, { width: 1280, height: 900, platform: "windows" });
  const controls = app.layout("id:window-controls");
  expect(controls).toEqual({ x: 1142, y: 0, width: 138, height: 44, hidden: false, clipped: false });
  const bar = app.layout("id:unified-main-bar");
  expect(bar?.x).toBe(240);
  expect(bar?.width).toBe(1040);
  expect(app.layout("id:window-minimize")?.x).toBe(1142);
  expect(app.layout("id:window-close")?.x).toBe(1234);
  // The trailing header action sits left of the caption strip.
  const action = app.layout("id:unified-action");
  expect((action?.x ?? 0) + (action?.width ?? 0)).toBeLessThanOrEqual(controls!.x);
  // Collapsed, the main bar spans the window and still ends in the buttons.
  await app.press("label:Collapse sidebar");
  expect(app.layout("id:unified-main-bar")?.x).toBe(0);
  expect(app.layout("id:window-close")?.x).toBe(1234);
  expect(app.accessibility("id:window-close")?.label).toBe("Close window");
});

test("windowBackdrop='window' washes the classic UnifiedShell sidebar and keeps an opaque main", async () => {
  // Over the window's own Mica material the classic docked sidebar wears the
  // 40% wash with no per-view host blur; the main column keeps its opaque
  // readable fill.
  const mica = await open("./unified-shell-mica.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  expect(alphaOf(mica.viewStyle("id:unified-sidebar")?.backgroundColor)).toBeGreaterThan(0.3);
  expect(alphaOf(mica.viewStyle("id:unified-sidebar")?.backgroundColor)).toBeLessThan(0.5);
  expect(alphaOf(mica.viewStyle("id:unified-main")?.backgroundColor)).toBeGreaterThan(0.95);
  expect(mica.shows("text:Page of inbox")).toBe(true);
});

test("windowBackdrop='window' on Windows without the prop stays the per-view blur path", async () => {
  // The default stays the per-view blur path: on Windows without the prop the
  // docked sidebar paints no wash.
  const blur = await open(FIXTURE, { width: 1280, height: 900, platform: "windows" });
  expect(blur.viewStyle("id:unified-sidebar")?.backgroundColor).toBeUndefined();
});

test("windowBackdrop='window' is ignored by macOS on the classic UnifiedShell", async () => {
  // macOS ignores the Windows-only prop.
  const mac = await open("./unified-shell-mica.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(mac.viewStyle("id:unified-sidebar")?.backgroundColor).toBeUndefined();
});

test("a Mica UnifiedShell narrow overlay sidebar floats over main with an opaque fill", async () => {
  const overlay = await open("./unified-shell-mica.fixture.tsx", { width: 700, height: 800, platform: "windows" });
  // Below 760 pt the shell starts collapsed; expanding overlays the sidebar on main.
  expect(overlay.shows("id:unified-sidebar")).toBe(false);
  await overlay.press("label:Expand sidebar");
  expect(overlay.shows("id:unified-sidebar")).toBe(true);
  expect(alphaOf(overlay.viewStyle("id:unified-sidebar")?.backgroundColor)).toBeGreaterThan(0.95);
  expect(overlay.shows("text:Page of inbox")).toBe(true);
});

test("windowBackdrop='window' washes the floating UnifiedShell chrome and keeps an opaque card", async () => {
  // The floating chrome layer wears the 40% wash over the window's own Mica;
  // the docked sidebar draws no fill over the chrome and the main card keeps
  // its opaque readable fill.
  const mica = await open("./unified-shell-floating-mica.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  const chrome = mica.viewStyle("id:unified-chrome");
  expect(chrome?.backgroundColor).toBeDefined();
  expect(alphaOf(chrome?.backgroundColor)).toBeGreaterThan(0.3);
  expect(alphaOf(chrome?.backgroundColor)).toBeLessThan(0.5);
  expect(mica.viewStyle("id:unified-sidebar")?.backgroundColor).toBeUndefined();
  expect(mica.viewStyle("id:unified-main")?.backgroundColor).toBeUndefined();
  expect(alphaOf(mica.viewStyle("id:unified-canvas")?.backgroundColor)).toBeGreaterThan(0.95);
  expect(mica.viewStyle("id:unified-canvas")?.cornerRadii).toEqual([18, 18, 18, 18]);
  expect(mica.shows("text:Page of inbox")).toBe(true);
});

test("floating UnifiedShell on Windows without the prop keeps the chrome without an app background", async () => {
  // Default blur keeps the chrome without an app background (host blur behind).
  const blur = await open("./unified-shell-floating.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  expect(blur.shows("id:unified-chrome")).toBe(true);
  expect(blur.viewStyle("id:unified-chrome")?.backgroundColor).toBeUndefined();
});

test("windowBackdrop='window' is ignored by macOS on the floating UnifiedShell", async () => {
  // macOS ignores the Windows-only prop.
  const mac = await open("./unified-shell-floating-mica.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(mac.shows("id:unified-chrome")).toBe(true);
  expect(mac.viewStyle("id:unified-chrome")?.backgroundColor).toBeUndefined();
});
