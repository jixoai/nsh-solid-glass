import { expect, open, test } from "nsh/test";
import { groupItems, type ShellItem } from "./layout";

// The rail is built from a flat item list: groups appear in first-seen order
// and keep their items in input order, whatever interleaving the caller used.

const item = (id: string, group: string): ShellItem => ({ id, title: id, icon: "check", group });

// The alpha of a viewStyle colour (`#rrggbbaa`): 0.4 is the Mica wash, 1 an
// opaque surface, 0.84 the classic bar's own fill.
function alphaOf(color: string | null | undefined): number {
  if (!color) return Number.NaN;
  const hex8 = /^#([0-9a-f]{6})([0-9a-f]{2})$/i.exec(color);
  if (hex8) return parseInt(hex8[2], 16) / 255;
  if (/^#[0-9a-f]{6}$/i.test(color)) return 1;
  const rgba = /^rgba?\([^)]*,\s*([0-9.]+)\)$/i.exec(color);
  return rgba ? Number(rgba[1]) : Number.NaN;
}

// Approximate equality for the composited alpha (quantised to 8 bits).
function closeAlpha(color: string | null | undefined, expected: number): boolean {
  const got = alphaOf(color);
  return Number.isFinite(got) && Math.abs(got - expected) < 0.02;
}

test("groupItems keeps first-seen group order and input item order", () => {
  const items = [item("a", "Start"), item("b", "Components"), item("c", "Start"), item("d", "Reference"), item("e", "Components")];
  const groups = groupItems(items);

  expect(groups.map((group) => group.group)).toEqual(["Start", "Components", "Reference"]);
  expect(groups.map((group) => group.items.map((entry) => entry.id))).toEqual([["a", "c"], ["b", "e"], ["d"]]);
  // The helper reads the input without changing it.
  expect(items.map((entry) => entry.id)).toEqual(["a", "b", "c", "d", "e"]);
  expect(groups[0].items[1]).toBe(items[2]);
});

test("groupItems returns no groups for no items", () => {
  expect(groupItems([])).toEqual([]);
  expect(groupItems([item("solo", "Showcase")]).map((group) => group.group)).toEqual(["Showcase"]);
});

test("the layout defaults the header to the active item and navigates", async () => {
  const app = await open("./layout.fixture.tsx", { width: 1280, height: 900 });

  // No title/subtitle/brand/handlers passed: the active item names the header
  // and the default brand, status dock and rail-mode readout are drawn.
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Alpha");
  expect(app.shows("text:Alpha detail")).toBe(true);
  expect(app.shows("text:Solid Glass")).toBe(true);
  // With no logo or glyph the layout renders the icon asset in the bar's brand
  // block; the rail body never carries the brand.
  expect(app.shows("id:sg-bar-brand >> id:sg-brand-mark")).toBe(true);
  expect(app.shows("id:sg-shell-rail >> id:sg-brand-mark")).toBe(false);
  expect(app.texts()).toContain("full");

  await app.press("id:sg-shell-rail >> label:Beta");

  expect(app.accessibility("id:sg-shell-rail >> label:Beta")?.selected).toBe(true);
  expect(app.accessibility("id:sg-shell-rail >> label:Alpha")?.selected).toBe(false);
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Beta");
  expect(app.shows("text:Alpha detail")).toBe(false);
  expect(app.shows("text:Content of beta")).toBe(true);
});

test("nativeGlass={false} keeps the root and rail fallback fills on native platforms", async () => {
  // An embedding host such as GPUI reports a native OS but draws no material;
  // it passes nativeGlass={false} and gets the opaque fallback instead of a
  // transparent root over nothing.
  const mac = await open("./layout-fallback.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const root = mac.viewStyle("id:sg-shell");
  expect(root?.backgroundColor).toBeDefined();
  const rail = mac.viewStyle("id:sg-shell-rail");
  expect(rail?.backgroundColor).toBeDefined();
  const content = mac.viewStyle("id:sg-shell-content");
  expect(content?.backgroundColor).toBeDefined();
});

test("the rail keeps its own fill on the web (no system material), macOS and Windows leave the material alone", async () => {
  // The style branch itself, not just the helper: on web the rail paints the
  // token fill; on macOS and Windows the platform owns the material and the
  // app sets no background. `viewStyle` cannot read `backdropFilter`, so the
  // screenshot evidence covers that half.
  const web = await open("./layout.fixture.tsx", { width: 1280, height: 900, platform: "web" });
  const webRail = web.viewStyle("id:sg-shell-rail");
  expect(webRail).not.toBeNull();
  expect(webRail?.backgroundColor).toBeDefined();
  const webRoot = web.viewStyle("id:sg-shell");
  expect(webRoot?.backgroundColor).toBeDefined();
  const webContent = web.viewStyle("id:sg-shell-content");
  expect(webContent?.backgroundColor).toBeDefined();
});

test("the rail keeps its own fill on the web (no system material): macOS keeps the system material", async () => {
  const mac = await open("./layout.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const macRail = mac.viewStyle("id:sg-shell-rail");
  expect(macRail).not.toBeNull();
  expect(macRail?.backgroundColor).toBeUndefined();
  // The root is transparent so the native material can show what is behind
  // the window; the content column carries the app background instead.
  const macRoot = mac.viewStyle("id:sg-shell");
  expect(macRoot?.backgroundColor).toBeUndefined();
  const macContent = mac.viewStyle("id:sg-shell-content");
  expect(macContent?.backgroundColor).toBeDefined();
});

test("the rail keeps its own fill on the web (no system material): Windows keeps the system material", async () => {
  const windows = await open("./layout.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  const windowsRail = windows.viewStyle("id:sg-shell-rail");
  expect(windowsRail).not.toBeNull();
  expect(windowsRail?.backgroundColor).toBeUndefined();
});

test("the bar carries the brand in full rail mode: mark and name, never the rail", async () => {
  // The top bar owns the brand in every mode; the rail body has no brand.
  const full = await open("./layout.fixture.tsx", { width: 1280, height: 900 });
  expect(full.shows("id:sg-bar-brand >> id:sg-brand-mark")).toBe(true);
  expect(full.shows("id:sg-shell-bar >> text:Solid Glass")).toBe(true);
  expect(full.shows("id:sg-shell-rail >> id:sg-brand-mark")).toBe(false);
  expect(full.shows("id:sg-shell-rail >> text:Solid Glass")).toBe(false);
  expect(full.shows("id:sg-shell-rail")).toBe(true);
});

test("the bar carries the brand in compact rail mode: the mark only, name hidden", async () => {
  // Compact rail: the narrow bar keeps only the mark to preserve the title's room.
  const compact = await open("./layout.fixture.tsx", { width: 800, height: 900 });
  expect(compact.shows("id:sg-shell-rail")).toBe(true);
  expect(compact.shows("id:sg-bar-brand >> id:sg-brand-mark")).toBe(true);
  expect(compact.shows("id:sg-shell-bar >> text:Solid Glass")).toBe(false);
  expect(compact.shows("id:sg-shell-rail >> id:sg-brand-mark")).toBe(false);
});

test("the barrel's brand stays in the bar in drawer mode: mark only, never the drawer", async () => {
  // Drawer mode: the mark-only brand stays in the bar; opening the drawer adds
  // the nav but no brand (the drawer overlay has no brand row).
  const narrow = await open("./layout.fixture.tsx", { width: 520, height: 800 });
  expect(narrow.shows("id:sg-bar-brand")).toBe(true);
  expect(narrow.shows("id:sg-bar-brand >> id:sg-brand-mark")).toBe(true);
  // Opening the drawer keeps the bar brand and adds no brand inside the drawer.
  await narrow.press("label:Open menu");
  expect(narrow.shows("id:sg-shell-drawer")).toBe(true);
  expect(narrow.shows("id:sg-bar-brand")).toBe(true);
  expect(narrow.shows("id:sg-shell-drawer >> id:sg-brand-mark")).toBe(false);
  expect(narrow.shows("id:sg-shell-drawer >> text:Solid Glass")).toBe(false);
});

test("the built-in appearance toggle reports the new scheme", async () => {
  const app = await open("./layout-appearance.fixture.tsx", { width: 1280, height: 900 });

  expect(app.shows("text:Appearance: dark")).toBe(true);
  expect(app.shows("label:Switch to light appearance")).toBe(true);

  await app.press("label:Switch to light appearance");

  expect(app.shows("text:Appearance: light")).toBe(true);
  expect(app.shows("label:Switch to dark appearance")).toBe(true);
});

test("floatingCanvas draws one chrome layer and one inset card", async () => {
  const mac = await open("./layout-floating.fixture.tsx", { width: 1280, height: 900, platform: "macos" });

  // The opt-in replaces the classic content column with one chrome layer and
  // one floating card, and the classic testIDs stay absent.
  expect(mac.shows("id:sg-shell-chrome")).toBe(true);
  expect(mac.shows("id:sg-shell-canvas")).toBe(true);
  expect(mac.shows("id:sg-shell-content")).toBe(false);
  expect(mac.shows("id:sg-shell-scroll")).toBe(true);

  // The card is the R.floating pane, clipped, and the rail draws no fill of
  // its own over the chrome material.
  const card = mac.viewStyle("id:sg-shell-canvas");
  expect(card).not.toBeNull();
  expect(card?.cornerRadii).toEqual([18, 18, 18, 18]);
  expect(card?.backgroundColor).toBeDefined();
  expect(card?.boxShadow).toBeDefined();
  const rail = mac.viewStyle("id:sg-shell-rail");
  expect(rail?.backgroundColor).toBeUndefined();

  // The dock ramp spans the card's full width and is clipped by the card's
  // rounded corners (the card is the clip container).
  const cardLayout = mac.layout("id:sg-shell-canvas");
  const dockRamp = mac.layout("id:sg-shell-dock-ramp");
  expect(dockRamp?.x).toBe(cardLayout?.x);
  expect(dockRamp?.width).toBe(cardLayout?.width);
  expect((dockRamp?.x ?? 0) + (dockRamp?.width ?? 0)).toBe((cardLayout?.x ?? 0) + (cardLayout?.width ?? 0));

  // Desktop inset 12: the card starts past the 232 pt rail with one gap.
  expect(mac.layout("id:sg-shell-canvas")?.x).toBe(244);
  // Inner padding subtracts the card inset, preserving the classic page grid.
  const page = mac.layout("id:sg-page");
  expect(page?.x).toBe(258);
  expect(page?.width).toBe(996);
  // The page is still live and navigable inside the card. The floating canvas
  // passes its card fill as the page ground: the rendered page reads
  // ground=1 (the card layer) while the classic column reads ground=0.
  expect(mac.shows("text:Content of alpha")).toBe(true);
  expect(mac.texts("id:ground-readout").join("")).toBe("ground=1");
  await mac.press("id:sg-shell-rail >> label:Beta");
  expect(mac.shows("text:Content of beta")).toBe(true);
  expect(mac.texts("id:ground-readout").join("")).toBe("ground=1");
});

test("the default layout is unchanged: no chrome/card, one content column", async () => {
  // The default layout is unchanged: no chrome/card, one content column.
  const classic = await open("./layout.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(classic.shows("id:sg-shell-chrome")).toBe(false);
  expect(classic.shows("id:sg-shell-canvas")).toBe(false);
  expect(classic.shows("id:sg-shell-content")).toBe(true);
  expect(classic.texts("id:ground-readout").join("")).toBe("ground=0");
});

test("floating panels are absent by default", async () => {
  // Only floatingCanvas: no slots, no separators and no reserved space.
  const plain = await open("./layout-floating.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(plain.shows("id:sg-shell-panel-bottom")).toBe(false);
  expect(plain.shows("id:sg-shell-panel-right")).toBe(false);
});

test("floating panels mount on a wide desktop", async () => {
  // Wide desktop: both app-drawn panes mount inside the card.
  const wide = await open("./layout-floating-panels.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(wide.shows("id:sg-shell-panel-bottom")).toBe(true);
  expect(wide.shows("id:sg-shell-panel-right")).toBe(true);
  expect(wide.shows("text:Bottom panel")).toBe(true);
  expect(wide.shows("text:Right panel")).toBe(true);
  // The card still owns the page, which keeps its own scroll.
  expect(wide.shows("id:sg-shell-scroll")).toBe(true);
});

test("floating panels unmount below the collapse threshold", async () => {
  // Narrower than collapseBelow (1100): both unmount, the card takes the space.
  const narrow = await open("./layout-floating-panels.fixture.tsx", { width: 1000, height: 800, platform: "macos" });
  expect(narrow.shows("id:sg-shell-panel-bottom")).toBe(false);
  expect(narrow.shows("id:sg-shell-panel-right")).toBe(false);
});

test("floating panels stay out on a non-desktop host", async () => {
  // Panels are desktop-only: an iOS host is not a desktop, so they stay out.
  const ios = await open("./layout-floating-panels.fixture.tsx", { width: 1280, height: 900, platform: "ios" });
  expect(ios.shows("id:sg-shell-panel-bottom")).toBe(false);
  expect(ios.shows("id:sg-shell-panel-right")).toBe(false);
});

test("the floating card keeps the drawer and the compact 8 pt inset", async () => {
  const phone = await open("./layout-floating-panels.fixture.tsx", { width: 420, height: 850 });

  expect(phone.shows("id:sg-shell-canvas")).toBe(true);
  expect(phone.layout("id:sg-shell-canvas")?.x).toBe(8);
  expect(phone.layout("id:sg-shell-canvas")?.width).toBe(404);
  expect(phone.shows("id:sg-shell-panel-bottom")).toBe(false);
  expect(phone.shows("id:sg-shell-panel-right")).toBe(false);

  // The drawer floats over the card; navigation still works.
  await phone.press("label:Open menu");
  expect(phone.shows("id:sg-shell-drawer")).toBe(true);
  await phone.press("id:sg-shell-drawer >> label:Beta");
  expect(phone.shows("id:sg-shell-canvas")).toBe(true);
  expect(phone.shows("text:Content of beta")).toBe(true);
});

test("nativeGlass={false} paints an opaque floating chrome", async () => {
  const fallback = await open("./layout-floating-fallback.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const chrome = fallback.viewStyle("id:sg-shell-chrome");
  expect(chrome).not.toBeNull();
  expect(chrome?.backgroundColor).toBeDefined();
  const card = fallback.viewStyle("id:sg-shell-canvas");
  expect(card?.cornerRadii).toEqual([18, 18, 18, 18]);
  expect(card?.backgroundColor).toBeDefined();
});

test("the floating card clears the safe areas inside the chrome", async () => {
  const app = await open("./layout-floating.fixture.tsx", {
    width: 520,
    height: 390,
    platform: "ios",
    safeArea: { top: 0, left: 47, right: 47, bottom: 21 },
  });
  // Drawer mode, 8 pt compact inset, plus the landscape notch on both sides.
  expect(app.layout("id:sg-shell-canvas")?.x).toBe(8 + 47);
  expect(app.layout("id:sg-shell-canvas")?.width).toBe(520 - (8 + 47) * 2);
  expect(app.shows("id:sg-shell-canvas")).toBe(true);
});

test("the floating canvas follows light and dark", async () => {
  const app = await open("./layout-floating.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const darkCard = app.viewStyle("id:sg-shell-canvas");
  expect(darkCard?.cornerRadii).toEqual([18, 18, 18, 18]);

  await app.press("label:Switch to light appearance");
  await app.wait(400);

  const lightCard = app.viewStyle("id:sg-shell-canvas");
  expect(lightCard?.backgroundColor).toBeDefined();
  expect(lightCard?.backgroundColor).not.toBe(darkCard?.backgroundColor);
  expect(app.shows("id:sg-shell-canvas")).toBe(true);
});

test("defaultCollapsed starts the rail collapsed and onCollapsedChange reports toggles", async () => {
  const app = await open("./layout-collapsed.fixture.tsx", { width: 1280, height: 900 });

  // Starts collapsed: the rail is the compact icon rail and the dock readout
  // says so; the header toggle reads "Expand sidebar".
  expect(app.layout("id:sg-shell-rail")?.width).toBe(64);
  expect(app.texts()).toContain("compact");
  expect(app.shows("label:Expand sidebar")).toBe(true);
  expect(app.shows("text:Collapsed: none")).toBe(true);

  // Expanding reports collapsed=false.
  await app.press("id:sg-shell-bar >> label:Expand sidebar");
  expect(app.layout("id:sg-shell-rail")?.width).toBe(232);
  expect(app.texts()).toContain("full");
  expect(app.shows("text:Collapsed: false")).toBe(true);

  // Collapsing again reports collapsed=true.
  await app.press("id:sg-shell-rail-footer >> label:Collapse sidebar");
  expect(app.layout("id:sg-shell-rail")?.width).toBe(64);
  expect(app.shows("text:Collapsed: true")).toBe(true);
});

test("the AppShell drawer keeps the landscape side safe area clear", async () => {
  const app = await open("./layout-sidebar-blur.fixture.tsx", {
    width: 520,
    height: 390,
    platform: "ios",
    safeArea: { top: 0, left: 47, right: 47, bottom: 21 },
  });
  await app.press("label:Open menu");
  // The drawer wrapper widens by the left inset and pads its panel clear of the
  // notch: the panel starts at the inset and its nav rows sit past it.
  const drawer = app.layout("id:sg-shell-drawer");
  const row = app.layout("id:sg-shell-drawer >> label:Item 1");
  expect(drawer).not.toBeNull();
  expect(row).not.toBeNull();
  // The panel starts at the inset and keeps its 264 pt width inside the
  // widened band; its first row sits past the notch.
  expect(drawer?.x).toBe(47);
  expect(drawer?.width).toBe(264);
  expect((row?.x ?? 0)).toBeGreaterThanOrEqual(47);
});

test("a frameless Windows window draws three real caption buttons at the bar's right edge", async () => {
  // A transparent window is frameless on Windows: nsh reports titleBar() zeros
  // and draws no captions. The shell draws all three as `windowControl` views
  // (the system hit-tests and performs them) and reserves 138 pt on the right.
  const app = await open("./layout.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  const controls = app.layout("id:window-controls");
  const bar = app.layout("id:sg-shell-bar");
  expect(controls).toEqual({ x: 1142, y: 0, width: 138, height: 44, hidden: false, clipped: false });
  expect(bar).toEqual({ x: 0, y: 0, width: 1280, height: 44, hidden: false, clipped: false });
  const minimize = app.layout("id:window-minimize");
  const maximize = app.layout("id:window-maximize");
  const close = app.layout("id:window-close");
  expect(minimize?.x).toBe(1142);
  expect(maximize?.x).toBe(1188);
  expect(close?.x).toBe(1234);
  for (const button of [minimize, maximize, close]) {
    expect(button?.width).toBe(46);
    expect(button?.height).toBe(44);
  }
  expect(app.accessibility("id:window-minimize")?.label).toBe("Minimize window");
  expect(app.accessibility("id:window-maximize")?.label).toBe("Maximize window");
  expect(app.accessibility("id:window-close")?.label).toBe("Close window");
  // The close glyph is foreground at rest (not primary-foreground, which would
  // vanish on the dark bar); hovering it paints the destructive fill.
  const closeStyle = app.viewStyle("id:window-close");
  expect(closeStyle?.backgroundColor).toBeUndefined();
  await app.hover("id:window-close");
  expect(app.viewStyle("id:window-close")?.backgroundColor).toBeDefined();
  // The bar's own controls stay clear of the caption strip.
  const toggle = app.layout("id:sg-shell-bar >> label:Collapse sidebar");
  expect((toggle?.x ?? 0) + (toggle?.width ?? 0)).toBeLessThan(controls!.x);
});

// macOS, web, Linux and iOS keep their existing chrome: no app-drawn caption
// buttons at all.
for (const platform of ["macos", "web", "linux", "ios"] as const) {
  test(`caption buttons follow the platform: none on ${platform}`, async () => {
    const app = await open("./layout.fixture.tsx", { width: 1280, height: 900, platform });
    expect(app.shows("id:window-controls")).toBe(false);
  });
}

test("caption buttons follow the native room: a framed hidden-title-bar Windows window draws none", async () => {
  // A framed hidden-title-bar window (the Windows Mica path): the runtime's
  // own captions report titleBar().right 138, so nothing is drawn.
  const mica = await open("./layout.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 0, right: 138 } } } as any,
  });
  expect(mica.shows("id:window-controls")).toBe(false);
});

test("caption buttons follow the window mode: full screen draws none", async () => {
  // Full screen: no caption strip.
  const full = await open("./layout.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    modules: { "nsh/desktop": { windowState: { mode: "fullScreen", minimized: false, focused: true } } } as any,
  });
  expect(full.shows("id:window-controls")).toBe(false);
});

test("caption buttons follow the window mode: maximized shows Restore window", async () => {
  // Maximized: the middle button becomes Restore.
  const maximized = await open("./layout.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    modules: { "nsh/desktop": { windowState: { mode: "maximized", minimized: false, focused: true } } } as any,
  });
  expect(maximized.accessibility("id:window-maximize")?.label).toBe("Restore window");
  expect(maximized.accessibility("id:window-close")?.label).toBe("Close window");
});

test("windowBackdrop='window' lets Windows Mica wash the classic AppShell bar and rail", async () => {
  // Windows 11 Mica is the window's own backdrop; the classic bar, docked rail
  // and dock wear the 40% wash over it (no per-view host blur), and the
  // content column keeps its opaque readable fill.
  const mica = await open("./layout-mica.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  const bar = mica.viewStyle("id:sg-shell-bar");
  expect(bar?.backgroundColor).toBeDefined();
  expect(closeAlpha(bar?.backgroundColor, 0.4)).toBe(true);
  const rail = mica.viewStyle("id:sg-shell-rail");
  expect(rail?.backgroundColor).toBeDefined();
  expect(closeAlpha(rail?.backgroundColor, 0.4)).toBe(true);
  // The dock sits inside the opaque content column, not over the window: it
  // keeps its bar surface rather than the window wash.
  const dock = mica.viewStyle("id:sg-shell-dock");
  expect(dock?.backgroundColor).toBeDefined();
  expect(closeAlpha(dock?.backgroundColor, 0.84)).toBe(true);
  expect(closeAlpha(mica.viewStyle("id:sg-shell-content")?.backgroundColor, 1)).toBe(true);
  expect(mica.shows("text:Content of alpha")).toBe(true);
});

test("windowBackdrop='window' on Windows without the prop keeps the per-view blur path", async () => {
  // The default remains the per-view blur path: on Windows without the prop
  // the bar and rail paint their own fills (and no wash).
  const blur = await open("./layout.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  expect(closeAlpha(blur.viewStyle("id:sg-shell-bar")?.backgroundColor, 0.84)).toBe(true);
});

test("windowBackdrop='window' is ignored by macOS on the classic AppShell", async () => {
  // macOS ignores the Windows-only prop: the classic bar keeps its own fill
  // and the rail keeps its system material alone.
  const mac = await open("./layout-mica.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(closeAlpha(mac.viewStyle("id:sg-shell-bar")?.backgroundColor, 0.84)).toBe(true);
  expect(mac.viewStyle("id:sg-shell-rail")?.backgroundColor).toBeUndefined();
});

test("windowBackdrop='window' washes the floating AppShell chrome and keeps an opaque card", async () => {
  const mica = await open("./layout-floating-mica.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  const chrome = mica.viewStyle("id:sg-shell-chrome");
  expect(chrome?.backgroundColor).toBeDefined();
  expect(closeAlpha(chrome?.backgroundColor, 0.4)).toBe(true);
  expect(mica.viewStyle("id:sg-shell-bar")?.backgroundColor).toBeUndefined();
  expect(mica.viewStyle("id:sg-shell-rail")?.backgroundColor).toBeUndefined();
  expect(closeAlpha(mica.viewStyle("id:sg-shell-canvas")?.backgroundColor, 1)).toBe(true);
  expect(mica.shows("text:Content of alpha")).toBe(true);
});

test("floating AppShell on Windows without the prop keeps the chrome without an app background", async () => {
  // Default blur keeps the chrome without an app background (host blur behind).
  const blur = await open("./layout-floating.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  expect(blur.viewStyle("id:sg-shell-chrome")?.backgroundColor).toBeUndefined();
});

test("windowBackdrop='window' is ignored by macOS on the floating AppShell", async () => {
  // macOS ignores the Windows-only prop.
  const mac = await open("./layout-floating-mica.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(mac.viewStyle("id:sg-shell-chrome")?.backgroundColor).toBeUndefined();
});

test("a Mica AppShell drawer floats over the page with an opaque readable fill", async () => {
  const drawer = await open("./layout-mica.fixture.tsx", { width: 520, height: 800, platform: "windows" });
  await drawer.press("label:Open menu");
  const panel = drawer.viewStyle("id:sg-shell-drawer");
  expect(closeAlpha(panel?.backgroundColor, 1)).toBe(true);
  expect(drawer.shows("text:Content of alpha")).toBe(true);
});

test("the AppShell drawer paints the fallback fill only where no system material exists: macOS", async () => {
  // The outer band (`id:sg-shell-drawer-band`) and the inner panel
  // (`id:sg-shell-drawer`, `railPanel(inDrawer=true)`) are both checked below:
  // on native glass (macOS/Windows/iOS) the panel leaves the system material
  // alone (no app fill) and the band stays clear; the fallback platforms and
  // `nativeGlass={false}` paint the opaque readable fill on both. `viewStyle`
  // cannot read `backdropFilter` or host backdrop props, so the blur radius and
  // the macOS `withinWindow` blending are asserted only through the absence
  // of an app fill (screenshot evidence covers the blur half). The Mica
  // drawer's opaque tint is asserted in the Mica drawer test above.
  const mac = await open("./layout.fixture.tsx", { width: 520, height: 800, platform: "macos" });
  await mac.press("label:Open menu");
  const macDrawer = mac.viewStyle("id:sg-shell-drawer");
  expect(macDrawer).not.toBeNull();
  expect(macDrawer?.backgroundColor).toBeUndefined();
  expect((macDrawer?.boxShadow ?? []).some((layer) => layer.inset && layer.x === -1 && layer.y === 0 && layer.blur === 0)).toBe(true);
  expect((macDrawer?.boxShadow ?? []).some((layer) => layer.inset && layer.x === 0 && layer.y === 1 && layer.blur === 0)).toBe(true);
});

test("the AppShell drawer paints the fallback fill only where no system material exists: web", async () => {
  // web and Linux (no system material): the drawer floats over the page, so it
  // is an OPAQUE readable fill (the Mica drawer's tint, `nativeSidebarTint(true)`),
  // not the translucent `sidebar` token — page text never shows through it.
  const web = await open("./layout.fixture.tsx", { width: 520, height: 800, platform: "web" });
  await web.press("label:Open menu");
  const webDrawer = web.viewStyle("id:sg-shell-drawer");
  expect(webDrawer?.backgroundColor).toBeDefined();
  expect(alphaOf(webDrawer?.backgroundColor)).toBe(1);
});

test("the AppShell drawer paints the fallback fill only where no system material exists: Linux", async () => {
  const linux = await open("./layout.fixture.tsx", { width: 520, height: 800, platform: "linux" });
  await linux.press("label:Open menu");
  expect(linux.viewStyle("id:sg-shell-drawer")?.backgroundColor).toBeDefined();
  expect(alphaOf(linux.viewStyle("id:sg-shell-drawer")?.backgroundColor)).toBe(1);
});

test("the AppShell drawer paints the fallback fill only where no system material exists: Android", async () => {
  // Android (nativeGlass=false, headless reports API level 0): the drawer is
  // the same opaque fill, with no edge ramps or ramp base even when the nav
  // overflows.
  const android = await open("./layout-sidebar-blur.fixture.tsx", { width: 520, height: 800, platform: "android" });
  await android.press("label:Long nav");
  await android.press("label:Open menu");
  const androidDrawer = android.viewStyle("id:sg-shell-drawer");
  expect(androidDrawer?.backgroundColor).toBeDefined();
  expect(alphaOf(androidDrawer?.backgroundColor)).toBe(1);
  expect(android.shows("id:sg-sidebar-blur-top")).toBe(false);
  expect(android.shows("id:sg-sidebar-blur-bottom")).toBe(false);
  expect(android.shows("id:sg-sidebar-blur-base-top")).toBe(false);
  expect(android.shows("id:sg-sidebar-blur-base-bottom")).toBe(false);
  // The outer band carries the same opaque fill (no translucent layer over it).
  expect(android.viewStyle("id:sg-shell-drawer-band")?.backgroundColor).toBeDefined();
  expect(alphaOf(android.viewStyle("id:sg-shell-drawer-band")?.backgroundColor)).toBe(1);
});

test("the AppShell drawer paints the fallback fill only where no system material exists: Android API 33", async () => {
  // Android API 31+ is blur-less in nsh 0.11.1 too (longbridge/nsh issue 8715), so
  // the drawer floats over page content and stays opaque with no ramps
  // regardless of its API level.
  const android31 = await open("./layout-sidebar-blur.fixture.tsx", {
    width: 520,
    height: 800,
    platform: "android",
    modules: { nsh: { platform: { name: "android", os: "android", version: "33", idiom: "phone", desktop: false, catalyst: false } } } as any,
  });
  await android31.press("label:Long nav");
  await android31.press("label:Open menu");
  expect(alphaOf(android31.viewStyle("id:sg-shell-drawer")?.backgroundColor)).toBe(1);
  expect(android31.shows("id:sg-sidebar-blur-top")).toBe(false);
  expect(android31.shows("id:sg-sidebar-blur-bottom")).toBe(false);
});

test("the blur gate on Android API 33 omits blur/glass and composites opaque", async () => {
  // Android is blur-less at every API level in nsh 0.11.1 (backdrop blur
  // leaks native heap, longbridge/nsh issue 8715): every material recipe omits
  // backdropFilter/glassEffect, composites an opaque fill, and every ramp and
  // liquid tier takes the fallback — API 33 included. Web keeps its blur.
  const androidGate = await open("./blur-gate.fixture.tsx", {
    width: 400,
    height: 300,
    platform: "android",
    modules: { nsh: { platform: { name: "android", os: "android", version: "33", idiom: "phone", desktop: false, catalyst: false } } } as any,
  });
  expect(androidGate.texts("id:blur-readout").join("")).toBe(
    "avail=false;mode=fallback;pane=false;panel=false;popover=false;field=false;control=false;bar=false;floating=false;chrome=false;primary=false;hud=false;paneComposite=true;panelComposite=true;popoverComposite=true;floatingComposite=true;rampLayers=1;smallTier=fallback;smallBlur=none;smallGlass=none;liquidTier=fallback;liquidBlur=false;liquidGlass=false;liquidComposite=true",
  );
});

test("the blur gate on web keeps blur and composites as before", async () => {
  const webGate = await open("./blur-gate.fixture.tsx", { width: 400, height: 300, platform: "web" });
  expect(webGate.texts("id:blur-readout").join("")).toBe(
    "avail=true;mode=blur;pane=true;panel=true;popover=true;field=true;control=true;bar=true;floating=true;chrome=true;primary=true;hud=true;paneComposite=false;panelComposite=false;popoverComposite=false;floatingComposite=true;rampLayers=3;smallTier=web;smallBlur=blur(26px) saturate(180%);smallGlass=none;liquidTier=fallback;liquidBlur=true;liquidGlass=false;liquidComposite=false",
  );
});

test("explicit nativeGlass={false} paints the fallback drawer fill", async () => {
  // explicit nativeGlass={false} on macOS: the fallback fill is painted over the
  // page (the GPUI/embed path).
  const fallback = await open("./layout-fallback.fixture.tsx", { width: 520, height: 800, platform: "macos" });
  await fallback.press("label:Open menu");
  const fallbackDrawer = fallback.viewStyle("id:sg-shell-drawer");
  expect(fallbackDrawer?.backgroundColor).toBeDefined();
  expect(alphaOf(fallbackDrawer?.backgroundColor)).toBe(1);
});

test("iOS keeps the system material in the drawer", async () => {
  // iOS has the system material: no app fill / no token fill in the drawer.
  const ios = await open("./layout.fixture.tsx", { width: 520, height: 800, platform: "ios" });
  await ios.press("label:Open menu");
  expect(ios.viewStyle("id:sg-shell-drawer")?.backgroundColor).toBeUndefined();
});

test("floating canvas: the drawer is the same material-only native panel", async () => {
  // Floating canvas: the drawer is the same material-only native panel, and
  // keeps the fallback fill when nativeGlass={false}.
  const floatMac = await open("./layout-floating.fixture.tsx", { width: 520, height: 800, platform: "macos" });
  await floatMac.press("label:Open menu");
  expect(floatMac.viewStyle("id:sg-shell-drawer")?.backgroundColor).toBeUndefined();
});

test("floating canvas: nativeGlass={false} keeps the fallback drawer fill", async () => {
  const floatFallback = await open("./layout-floating-fallback.fixture.tsx", { width: 520, height: 800, platform: "macos" });
  await floatFallback.press("label:Open menu");
  expect(floatFallback.viewStyle("id:sg-shell-drawer")?.backgroundColor).toBeDefined();
});
