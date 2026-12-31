import { expect, open, test } from "nsh/test";

// The sidebar edge blur is a public behavior of both layouts: `auto` follows
// the measured nav, `always` draws both edges and `off` unmounts the work. The
// fixtures expose nav length and mode as live controls, so these tests drive
// the real layouts and read the ramp testIDs.

const APP = "./layout-sidebar-blur.fixture.tsx";
const NATIVE = "./native-shell-sidebar-blur.fixture.tsx";

// The reveal progress is the ramp root's `accessibilityValue.text` (`0.00` ..
// `1.00`): headless frames in `app.layout` are pre-transform and
// `app.viewStyle` has no `translate`, so this is the readable reveal state.
const progress = (app: Awaited<ReturnType<typeof open>>, id: string): number => Number(app.accessibility(`id:${id}`)?.value ?? Number.NaN);

// The alpha of a viewStyle colour (`#rrggbbaa`): 1 an opaque fill, below 1 a
// translucent fill composited over what is behind it.
function alphaOf(color: string | null | undefined): number {
  if (!color) return Number.NaN;
  const hex8 = /^#([0-9a-f]{6})([0-9a-f]{2})$/i.exec(color);
  if (hex8) return parseInt(hex8[2], 16) / 255;
  if (/^#[0-9a-f]{6}$/i.test(color)) return 1;
  const rgba = /^rgba?\([^)]*,\s*([0-9.]+)\)$/i.exec(color);
  return rgba ? Number(rgba[1]) : Number.NaN;
}

test("AppShell auto: no ramp when the nav fits; both stay mounted while overflow and slide by progress", async () => {
  const app = await open(APP, { width: 1280, height: 900 });

  // A fit stays unmounted (no ramp work).
  expect(app.shows("id:sg-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(false);

  await app.press("label:Long nav");

  // The nav now overflows: both stacks stay mounted; the top is translated
  // out (progress 0) and the bottom rests at the edge (progress 1).
  expect(app.shows("id:sg-sidebar-blur-top")).toBe(true);
  expect(app.shows("id:sg-sidebar-blur-bottom")).toBe(true);
  expect(progress(app, "sg-sidebar-blur-top")).toBe(0);
  expect(progress(app, "sg-sidebar-blur-bottom")).toBe(1);
  // The ramp is the documented depth, not the dock's.
  expect(app.layout("id:sg-sidebar-blur-bottom")?.height).toBe(18);

  await app.scroll("id:sg-shell-rail-nav", 120);

  // Past the ramp depth the top has slid fully in; the bottom is still out.
  expect(progress(app, "sg-sidebar-blur-top")).toBe(1);
  expect(progress(app, "sg-sidebar-blur-bottom")).toBe(1);

  await app.scroll("id:sg-shell-rail-nav", 5000);

  // At the end the bottom has slid away (progress 0); the top stays in.
  expect(progress(app, "sg-sidebar-blur-top")).toBe(1);
  expect(progress(app, "sg-sidebar-blur-bottom")).toBe(0);

  // Shrinking the nav unmounts both stacks again.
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

test("AppShell fallback, reduced motion and dark keep the same auto ramps: Linux/GTK opaque auto", async () => {
  // Linux/GTK has no backdrop blur: `nativeMode()` selects the opaque tint.
  const linux = await open(APP, { width: 1280, height: 900, platform: "linux" });
  await linux.press("label:Long nav");
  expect(linux.shows("id:sg-sidebar-blur-bottom")).toBe(true);
  await linux.scroll("id:sg-shell-rail-nav", 120);
  expect(linux.shows("id:sg-sidebar-blur-top")).toBe(true);
});

test("AppShell fallback, reduced motion and dark keep the same auto ramps: reduced motion", async () => {
  // The ramp is static, so reduced motion still draws it.
  const still = await open(APP, { width: 1280, height: 900, reducedMotion: true });
  await still.press("label:Long nav");
  expect(still.shows("id:sg-sidebar-blur-bottom")).toBe(true);
});

test("AppShell fallback, reduced motion and dark keep the same auto ramps: dark scheme", async () => {
  // Light/dark only change the tokens the fallback tint reads.
  const dark = await open(APP, { width: 1280, height: 900, colorScheme: "dark" });
  await dark.press("label:Long nav");
  expect(dark.shows("id:sg-sidebar-blur-bottom")).toBe(true);
});

test("AppShell mounts the ramps in the drawer and removes them when it closes", async () => {
  const app = await open(APP, { width: 520, height: 800, platform: "macos" });

  // Drawer closed: no rail exists, so nothing is measured or mounted.
  expect(app.shows("id:sg-shell-rail")).toBe(false);
  expect(app.shows("id:sg-shell-drawer-header")).toBe(false);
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

  expect(app.shows("id:native-sidebar-blur-top")).toBe(true);
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(true);
  expect(progress(app, "native-sidebar-blur-top")).toBe(0);
  expect(progress(app, "native-sidebar-blur-bottom")).toBe(1);

  await app.scroll("id:native-sidebar-nav", 120);
  expect(progress(app, "native-sidebar-blur-top")).toBe(1);
  expect(progress(app, "native-sidebar-blur-bottom")).toBe(1);

  await app.scroll("id:native-sidebar-nav", 5000);
  expect(progress(app, "native-sidebar-blur-top")).toBe(1);
  expect(progress(app, "native-sidebar-blur-bottom")).toBe(0);

  // A collapsed sidebar is not in the layout: no ramp and no measurement.
  await app.press("label:Collapse sidebar");
  expect(app.shows("id:native-sidebar")).toBe(false);
  expect(app.shows("id:native-sidebar-overlay-header")).toBe(false);
  expect(app.shows("id:native-sidebar-blur-top")).toBe(false);
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(false);

  await app.press("label:Expand sidebar");
  expect(app.shows("id:native-sidebar")).toBe(true);
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(true);
});

test("NativeShell off/always follows the sidebar nav: off and always", async () => {
  const app = await open(NATIVE, { width: 1280, height: 900, platform: "macos" });

  await app.press("label:Long nav");
  await app.press("label:Off blur");
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(false);

  await app.press("label:Short nav");
  await app.press("label:Always blur");
  expect(app.shows("id:native-sidebar-blur-top")).toBe(true);
  expect(app.shows("id:native-sidebar-blur-bottom")).toBe(true);
});

test("NativeShell off/always follows the sidebar nav: a narrow desktop drawer", async () => {
  // A narrow desktop keeps the sidebar behind a drawer.
  const drawer = await open(NATIVE, { width: 700, height: 800, platform: "macos" });
  expect(drawer.shows("id:native-sidebar")).toBe(false);
  expect(drawer.shows("id:native-sidebar-blur-bottom")).toBe(false);
  expect(drawer.shows("id:native-sidebar-overlay-header")).toBe(false);

  await drawer.press("label:Long nav");
  await drawer.press("label:Open menu");
  expect(drawer.shows("id:native-drawer")).toBe(true);
  expect(drawer.shows("id:native-drawer-sidebar-nav")).toBe(true);
  expect(drawer.shows("id:native-sidebar-blur-bottom")).toBe(true);
});

test("NativeShell off/always follows the sidebar nav: widening restores docked ramps", async () => {
  // Opening the drawer at a narrow width and then widening the window back to
  // a docked sidebar re-enables the ramps: the blur-off state belongs to the
  // drawer, not to a stale `drawer` signal after `mode()` leaves "drawer".
  const resize = await open(NATIVE, { width: 700, height: 800, platform: "web" });
  await resize.press("label:Long nav");
  await resize.press("label:Open menu");
  expect(resize.shows("id:native-drawer")).toBe(true);
  await resize.setViewport(1280, 900);
  await resize.waitUntil(() => resize.shows("id:native-sidebar"));
  expect(resize.shows("id:native-sidebar-blur-top")).toBe(true);
  expect(resize.shows("id:native-sidebar-blur-bottom")).toBe(true);
  // No band base overlay exists: the sidebar itself is grounded over the
  // opaque background on the in-app blur path.
  expect(resize.shows("id:native-sidebar-blur-base-top")).toBe(false);
  expect(alphaOf(resize.viewStyle("id:native-sidebar")?.backgroundColor)).toBe(1);
});

test("NativeShell off/always follows the sidebar nav: a phone has no sidebar", async () => {
  // A phone has no sidebar at all.
  const phone = await open(NATIVE, { width: 420, height: 850 });
  await phone.press("label:Long nav");
  expect(phone.shows("id:native-sidebar")).toBe(false);
  expect(phone.shows("id:native-sidebar-overlay-header")).toBe(false);
  expect(phone.shows("id:native-sidebar-blur-top")).toBe(false);
  expect(phone.shows("id:native-sidebar-blur-bottom")).toBe(false);
});

test("AppShell rail: the nav scroll spans from the panel top under the overlaid header", async () => {
  const app = await open(APP, { width: 1280, height: 900, platform: "macos" });
  await app.press("label:Long nav");

  const rail = app.layout("id:sg-shell-rail");
  const scroll = app.layout("id:sg-shell-rail-nav");
  const header = app.layout("id:sg-shell-rail-header");
  const footer = app.layout("id:sg-shell-rail-footer");
  const firstRow = app.layout("label:Item 1");
  expect(rail).not.toBeNull();
  expect(scroll).not.toBeNull();
  expect(header).not.toBeNull();
  expect(footer).not.toBeNull();
  expect(firstRow).not.toBeNull();

  // The Scroll viewport starts at the panel's top edge; the search-only
  // overlay header sits on that same top edge (the brand lives in the bar).
  expect(scroll?.y).toBe(rail?.y);
  expect(header?.y).toBe(rail?.y);
  // At offset 0 the first nav row rests below the overlay header.
  expect(firstRow?.y).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));

  // Both stacks are mounted while the nav overflows: at the top the top ramp
  // is translated out (progress 0) and the bottom rests (progress 1); the
  // bottom ramp ends above the footer and spans the rail's true width.
  expect(progress(app, "sg-sidebar-blur-top")).toBe(0);
  expect(progress(app, "sg-sidebar-blur-bottom")).toBe(1);
  const bottomRamp = app.layout("id:sg-sidebar-blur-bottom");
  expect(bottomRamp).not.toBeNull();
  expect(bottomRamp?.x).toBe(rail?.x);
  expect(bottomRamp?.width).toBe(rail?.width);
  expect((bottomRamp?.y ?? 0) + (bottomRamp?.height ?? 0)).toBeLessThanOrEqual(footer?.y ?? 0);

  // Scrolled rows move under the overlay header; the top ramp anchors at the
  // panel's top edge instead of below the overlay header.
  const offsetZero = firstRow?.y ?? 0;
  await app.scroll("id:sg-shell-rail-nav", 120);
  expect(progress(app, "sg-sidebar-blur-top")).toBe(1);
  const topRamp = app.layout("id:sg-sidebar-blur-top");
  expect(topRamp?.y).toBe(rail?.y);
  expect(topRamp?.y).toBe(scroll?.y);
  expect(topRamp?.x).toBe(rail?.x);
  expect(topRamp?.width).toBe(rail?.width);
  // The top ramp covers the overlaid header height so rows scroll behind the
  // search row as softened content instead of raw text under the overlay.
  expect((topRamp?.height ?? 0) >= (header?.height ?? 0)).toBe(true);
  const scrolledRow = app.layout("label:Item 1");
  expect(scrolledRow?.y).toBeLessThan(offsetZero);
  expect(scrolledRow?.y).toBeLessThan((header?.y ?? 0) + (header?.height ?? 0));
  expect((bottomRamp?.y ?? 0) + (bottomRamp?.height ?? 0)).toBeLessThanOrEqual(footer?.y ?? 0);
});

test("AppShell compact rail keeps the scroll top and clearance with a safe area", async () => {
  const compact = await open(APP, { width: 800, height: 900, platform: "macos" });
  await compact.press("label:Long nav");
  const rail = compact.layout("id:sg-shell-rail");
  const scroll = compact.layout("id:sg-shell-rail-nav");
  const header = compact.layout("id:sg-shell-rail-header");
  const firstRow = compact.layout("label:Item 1");
  expect(rail?.width).toBe(64);
  expect(scroll?.y).toBe(rail?.y);
  expect(header?.y).toBe(rail?.y);
  expect(firstRow?.y).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));

  // The compact rail's search overlay keeps the scroll clearance; its bottom
  // ramp spans the full width too.
  const compactRamp = compact.layout("id:sg-sidebar-blur-bottom");
  expect(compactRamp?.x).toBe(rail?.x);
  expect(compactRamp?.width).toBe(rail?.width);
});

test("AppShell compact rail keeps the scroll top and clearance with a landscape notch", async () => {
  // A landscape notch widens the compact rail; the scroll still starts at the
  // panel top and the icon rows clear the overlaid header.
  const notch = await open(APP, {
    width: 800,
    height: 390,
    platform: "ios",
    safeArea: { top: 0, left: 47, right: 47, bottom: 21 },
  });
  await notch.press("label:Long nav");
  const notchRail = notch.layout("id:sg-shell-rail");
  const notchScroll = notch.layout("id:sg-shell-rail-nav");
  const notchHeader = notch.layout("id:sg-shell-rail-header");
  const notchRow = notch.layout("label:Item 1");
  expect(notchRail?.width).toBe(64 + 47);
  expect(notchScroll?.y).toBe(notchRail?.y);
  expect(notchHeader?.y).toBe(notchRail?.y);
  expect(notchRow?.y).toBeGreaterThanOrEqual((notchHeader?.y ?? 0) + (notchHeader?.height ?? 0));
});

test("AppShell drawer uses the same overlaid header and full-height scroll", async () => {
  const app = await open(APP, { width: 520, height: 800, platform: "macos" });
  await app.press("label:Long nav");
  expect(app.shows("id:sg-shell-drawer-header")).toBe(false);

  await app.press("label:Open menu");
  const panel = app.layout("id:sg-shell-drawer");
  const scroll = app.layout("id:sg-shell-drawer-nav");
  const header = app.layout("id:sg-shell-drawer-header");
  const firstRow = app.layout("label:Item 1");
  expect(panel).not.toBeNull();
  expect(scroll?.y).toBe(panel?.y);
  expect(header?.y).toBe(panel?.y);
  expect(firstRow?.y).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));

  await app.scroll("id:sg-shell-drawer-nav", 120);
  expect(app.shows("id:sg-sidebar-blur-top")).toBe(true);
  expect(app.layout("id:sg-sidebar-blur-top")?.y).toBe(panel?.y);
  expect(app.layout("id:sg-sidebar-blur-top")?.x).toBe(panel?.x);
  expect(app.layout("id:sg-sidebar-blur-top")?.width).toBe(panel?.width);
  expect(app.layout("label:Item 1")?.y).toBeLessThan((header?.y ?? 0) + (header?.height ?? 0));

  await app.press("label:Close menu");
  expect(app.shows("id:sg-shell-drawer-header")).toBe(false);
});

test("NativeShell rail: the nav scroll spans from the panel top under the overlaid header", async () => {
  const app = await open(NATIVE, { width: 1280, height: 900, platform: "macos" });
  await app.press("label:Long nav");

  const panel = app.layout("id:native-sidebar");
  const scroll = app.layout("id:native-sidebar-nav");
  const header = app.layout("id:native-sidebar-overlay-header");
  const footer = app.layout("id:native-sidebar-footer");
  const firstRow = app.layout("label:Item 1");
  expect(panel).not.toBeNull();
  expect(scroll).not.toBeNull();
  expect(header).not.toBeNull();
  expect(footer).not.toBeNull();
  expect(firstRow).not.toBeNull();
  expect(scroll?.y).toBe(panel?.y);
  expect(header?.y).toBe(panel?.y);
  expect(firstRow?.y).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));

  const bottomRamp = app.layout("id:native-sidebar-blur-bottom");
  expect(bottomRamp?.x).toBe(panel?.x);
  expect(bottomRamp?.width).toBe(panel?.width);
  expect((bottomRamp?.y ?? 0) + (bottomRamp?.height ?? 0)).toBeLessThanOrEqual(footer?.y ?? 0);

  await app.scroll("id:native-sidebar-nav", 120);
  expect(app.shows("id:native-sidebar-blur-top")).toBe(true);
  const topRamp = app.layout("id:native-sidebar-blur-top");
  expect(topRamp?.y).toBe(panel?.y);
  expect(topRamp?.x).toBe(panel?.x);
  expect(topRamp?.width).toBe(panel?.width);
  expect((topRamp?.height ?? 0) >= (header?.height ?? 0)).toBe(true);
  expect(app.layout("label:Item 1")?.y).toBeLessThan((header?.y ?? 0) + (header?.height ?? 0));

  // Collapsing removes the overlay header with the sidebar.
  await app.press("label:Collapse sidebar");
  expect(app.shows("id:native-sidebar-overlay-header")).toBe(false);
});

test("NativeShell drawer keeps the overlaid header and full-height scroll", async () => {
  const app = await open(NATIVE, { width: 700, height: 800, platform: "macos" });
  await app.press("label:Long nav");
  expect(app.shows("id:native-drawer-sidebar-header")).toBe(false);
  await app.press("label:Open menu");

  const panel = app.layout("id:native-drawer-sidebar");
  const scroll = app.layout("id:native-drawer-sidebar-nav");
  const header = app.layout("id:native-drawer-sidebar-header");
  const firstRow = app.layout("label:Item 1");
  expect(panel).not.toBeNull();
  expect(scroll?.y).toBe(panel?.y);
  expect(header?.y).toBe(panel?.y);
  expect(firstRow?.y).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));

  await app.scroll("id:native-drawer-sidebar-nav", 120);
  expect(progress(app, "native-sidebar-blur-top")).toBe(1);
  expect(app.layout("id:native-sidebar-blur-top")?.y).toBe(panel?.y);
  expect(app.layout("id:native-sidebar-blur-top")?.x).toBe(panel?.x);
  expect(app.layout("id:native-sidebar-blur-top")?.width).toBe(panel?.width);
  expect(app.layout("label:Item 1")?.y).toBeLessThan((header?.y ?? 0) + (header?.height ?? 0));
});

type RampNode = { testID?: string | null; children?: RampNode[] };
function findRampNode(nodes: RampNode[], id: string): RampNode | null {
  for (const node of nodes) {
    if (node.testID === id) return node;
    const hit = node.children ? findRampNode(node.children, id) : null;
    if (hit) return hit;
  }
  return null;
}

/** The layer count inside a ramp root: the reveal stack wrapper holds the
 * layer Views as its children. */
function rampLayerCount(nodes: RampNode[], id: string): number {
  const root = findRampNode(nodes, id);
  const stack = root?.children?.[0];
  return stack?.children?.length ?? 0;
}

test("the dock ramp follows sidebarBlurMode and the backend: web masked stack", async () => {
  // Web draws backdrop blur: the dock ramp is the three-layer masked stack.
  const web = await open(APP, { width: 1280, height: 900, platform: "web" });
  expect(rampLayerCount(web.layoutTree() as RampNode[], "sg-shell-dock-ramp")).toBe(3);
  // The dock ramp spans the content column edge to edge (no padded ancestor).
  const content = web.layout("id:sg-shell-content");
  const dockRamp = web.layout("id:sg-shell-dock-ramp");
  expect(dockRamp?.x).toBe(content?.x);
  expect(dockRamp?.width).toBe(content?.width);

  // An explicit fallback (GPUI host) swaps it for the one opaque fallback row.
  await web.press("label:Ramp fallback");
  expect(rampLayerCount(web.layoutTree() as RampNode[], "sg-shell-dock-ramp")).toBe(1);
});

test("the dock ramp follows sidebarBlurMode and the backend: Linux/GTK fallback", async () => {
  // Linux/GTK picks the fallback automatically, also for the dock ramp.
  const linux = await open(APP, { width: 1280, height: 900, platform: "linux" });
  expect(rampLayerCount(linux.layoutTree() as RampNode[], "sg-shell-dock-ramp")).toBe(1);
});

test("the phone ramp follows sidebarBlurMode and the backend: iOS masked stack and explicit fallback", async () => {
  // NativeShell's phone bottom-bar ramp follows the same mode and spans the
  // content column's full width.
  const phone = await open(NATIVE, { width: 420, height: 850, platform: "ios" });
  expect(rampLayerCount(phone.layoutTree() as RampNode[], "native-mobile-ramp")).toBe(3);
  const phoneContent = phone.layout("id:native-content");
  const phoneRamp = phone.layout("id:native-mobile-ramp");
  expect(phoneRamp?.x).toBe(phoneContent?.x);
  expect(phoneRamp?.width).toBe(phoneContent?.width);
  await phone.press("label:Ramp fallback");
  expect(rampLayerCount(phone.layoutTree() as RampNode[], "native-mobile-ramp")).toBe(1);
});

test("the phone ramp follows sidebarBlurMode and the backend: Linux fallback", async () => {
  // A blur-less backend (Linux) gets the fallback ramp without asking.
  const phoneLinux = await open(NATIVE, { width: 420, height: 850, platform: "linux" });
  await phoneLinux.press("label:Mobile shell");
  expect(rampLayerCount(phoneLinux.layoutTree() as RampNode[], "native-mobile-ramp")).toBe(1);
});

test("the sidebar ramps sit on grounded host surfaces, never on overlay base views: web AppShell and fit", async () => {
  // Web AppShell draws the token sidebar fill + in-app BLUR.pane: the host
  // panel itself is grounded (an opaque background color under the fill
  // gradient) and no band base View exists anywhere.
  const web = await open(APP, { width: 1280, height: 900, platform: "web" });
  await web.press("label:Long nav");
  await web.waitUntil(() => web.shows("id:sg-sidebar-blur-top"));
  expect(web.shows("id:sg-sidebar-blur-base-top")).toBe(false);
  expect(web.shows("id:sg-sidebar-blur-base-bottom")).toBe(false);
  expect(alphaOf(web.viewStyle("id:sg-shell-rail")?.backgroundColor)).toBe(1);

  // A fit unmounts the stacks and still draws no base.
  await web.press("label:Short nav");
  expect(web.shows("id:sg-sidebar-blur-top")).toBe(false);
  expect(web.shows("id:sg-sidebar-blur-bottom")).toBe(false);
  expect(web.shows("id:sg-sidebar-blur-base-top")).toBe(false);
});

test("the sidebar ramps sit on grounded host surfaces, never on overlay base views: macOS native material", async () => {
  // Native macOS draws the system sidebar material: no app fill and no base.
  const mac = await open(APP, { width: 1280, height: 900, platform: "macos" });
  await mac.press("label:Long nav");
  expect(mac.shows("id:sg-sidebar-blur-base-top")).toBe(false);
  expect(mac.shows("id:sg-sidebar-blur-base-bottom")).toBe(false);
  expect(mac.viewStyle("id:sg-shell-rail")?.backgroundColor).toBeUndefined();
});

test("the sidebar ramps sit on grounded host surfaces, never on overlay base views: NativeShell web", async () => {
  // NativeShell web draws its token sidebar fill + blur: grounded host, no base.
  const nativeWeb = await open(NATIVE, { width: 1280, height: 900, platform: "web" });
  await nativeWeb.press("label:Long nav");
  await nativeWeb.waitUntil(() => nativeWeb.shows("id:native-sidebar-blur-top"));
  expect(nativeWeb.shows("id:native-sidebar-blur-base-top")).toBe(false);
  expect(alphaOf(nativeWeb.viewStyle("id:native-sidebar")?.backgroundColor)).toBe(1);
});

test("the sidebar ramps sit on grounded host surfaces, never on overlay base views: UnifiedShell web", async () => {
  // UnifiedShell web (its non-native sidebar path) is grounded the same way.
  const unifiedWeb = await open("./unified-shell-sidebar-blur.fixture.tsx", { width: 1280, height: 900, platform: "web" });
  await unifiedWeb.press("label:Long nav");
  await unifiedWeb.waitUntil(() => unifiedWeb.shows("id:unified-sidebar-blur-top"));
  expect(unifiedWeb.shows("id:unified-sidebar-blur-base-top")).toBe(false);
  expect(alphaOf(unifiedWeb.viewStyle("id:unified-sidebar")?.backgroundColor)).toBe(1);
});

test("the sidebar ramps sit on grounded host surfaces, never on overlay base views: Linux/GTK fallback", async () => {
  // A blur-less backend (Linux/GTK) paints the opaque fallback tint alone: the
  // fill is already opaque and no band base exists.
  const linux = await open(APP, { width: 1280, height: 900, platform: "linux" });
  await linux.press("label:Long nav");
  await linux.wait(40);
  expect(linux.shows("id:sg-sidebar-blur-base-top")).toBe(false);
  expect(linux.shows("id:sg-sidebar-blur-base-bottom")).toBe(false);
});

test("the sidebar ramps sit on grounded host surfaces, never on overlay base views: Linux/GTK NativeShell fallback", async () => {
  const nativeLinux = await open(NATIVE, { width: 1280, height: 900, platform: "linux" });
  await nativeLinux.press("label:Long nav");
  await nativeLinux.wait(40);
  expect(nativeLinux.shows("id:native-sidebar-blur-base-top")).toBe(false);
  expect(nativeLinux.shows("id:native-sidebar-blur-base-bottom")).toBe(false);
});

test("the sidebar ramps sit on grounded host surfaces, never on overlay base views: Android AppShell", async () => {
  // Android draws no backdrop blur at any API level in nsh 0.11.1
  // (longbridge/nsh issue 8715), so the docked sidebars take the opaque fallback:
  // the ramps switch to the one-layer opaque tint and mount no base underlay.
  const android = await open(APP, { width: 1280, height: 900, platform: "android" });
  await android.press("label:Long nav");
  expect(rampLayerCount(android.layoutTree() as RampNode[], "sg-shell-dock-ramp")).toBe(1);
  expect(android.viewStyle("id:sg-shell-rail")?.backgroundColor).toBeDefined();
  expect(android.shows("id:sg-sidebar-blur-base-top")).toBe(false);
  expect(android.shows("id:sg-sidebar-blur-base-bottom")).toBe(false);
  expect(alphaOf(android.viewStyle("id:sg-shell-rail")?.backgroundColor)).toBe(1);
});

test("the sidebar ramps sit on grounded host surfaces, never on overlay base views: Android NativeShell", async () => {
  const androidNative = await open(NATIVE, { width: 1280, height: 900, platform: "android" });
  await androidNative.press("label:Long nav");
  expect(rampLayerCount(androidNative.layoutTree() as RampNode[], "native-sidebar-blur-bottom")).toBe(1);
  expect(alphaOf(androidNative.viewStyle("id:native-sidebar")?.backgroundColor)).toBe(1);
});

test("the sidebar ramps sit on grounded host surfaces, never on overlay base views: Android UnifiedShell", async () => {
  const androidUnified = await open("./unified-shell-sidebar-blur.fixture.tsx", { width: 1280, height: 900, platform: "android" });
  await androidUnified.press("label:Long nav");
  expect(alphaOf(androidUnified.viewStyle("id:unified-sidebar")?.backgroundColor)).toBe(1);
});

test("the sidebar ramps sit on grounded host surfaces, never on overlay base views: Android API 33 fallback ignores an explicit blur", async () => {
  // Android is blur-less at every API level in nsh 0.11.1 (backdrop blur
  // leaks native heap, longbridge/nsh issue 8715): API 31+ docked sidebars take the
  // same one-layer opaque fallback ramp and opaque fill with no base, and an
  // explicit sidebarBlurMode="blur" is ignored on the blur-less host.
  const androidModules = { nsh: { platform: { name: "android", os: "android", version: "33", idiom: "phone", desktop: false, catalyst: false } } } as any;
  const android33 = await open(APP, { width: 1280, height: 900, platform: "android", modules: androidModules });
  await android33.press("label:Long nav");
  expect(rampLayerCount(android33.layoutTree() as RampNode[], "sg-shell-dock-ramp")).toBe(1);
  expect(alphaOf(android33.viewStyle("id:sg-shell-rail")?.backgroundColor)).toBe(1);
  expect(android33.shows("id:sg-sidebar-blur-base-top")).toBe(false);
  expect(android33.shows("id:sg-sidebar-blur-base-bottom")).toBe(false);
  await android33.press("label:Ramp blur");
  expect(rampLayerCount(android33.layoutTree() as RampNode[], "sg-shell-dock-ramp")).toBe(1);
  expect(android33.shows("id:sg-sidebar-blur-base-top")).toBe(false);
});
