import { expect, open, test } from "nsh/test";

// Real assertions on the demo shell: the brand, the nav, the runtime chip and
// the Components Preview home all come from AppShell + the page registry.
// Removing a nav item, the chip or the page render fails these tests.

test("renders the shell with Components Preview as the home page", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  const texts = app.texts();

  // The bar owns the brand now; the rail keeps the nav groups/items.
  // Preview is the first Start item.
  expect(texts).toContain("Solid Glass");
  expect(texts).toContain("NSH · Theme demo");
  expect(texts).toContain("START");
  expect(texts).toContain("Components Preview");
  expect(texts).toContain("Overview");
  expect(texts).toContain("COMPONENTS");
  expect(texts).toContain("Controls");
  expect(texts).toContain("Platform Matrix");
  expect(texts).toContain("SHOWCASE");
  expect(texts).toContain("Showcase · Store");

  // The header: runtime pin and the preview's own detail line.
  expect(texts).toContain("NSH 0.11.1");
  expect(texts).toContain("Live entries across variants, states and themes");

  // The page body: the live catalog, not the prose overview.
  expect(texts).toContain("Presses: 0");
  expect(texts).toContain("Install component");

  // The GitHub entry sits at the top-right of the bar: a real link role with a
  // localized name; pressing it opens the repository through `openUrl`.
  const bar = app.layout("id:sg-shell-bar");
  const github = app.layout("id:sg-github-link");
  expect(bar).not.toBeNull();
  expect(github).not.toBeNull();
  expect(github!.x).toBeGreaterThan(bar!.x + bar!.width / 2);
  expect(github!.x + github!.width).toBeLessThanOrEqual(bar!.x + bar!.width);
  expect(github!.y).toBeGreaterThanOrEqual(bar!.y);
  expect(github!.y + github!.height).toBeLessThanOrEqual(bar!.y + bar!.height);
  expect(app.accessibility("id:sg-github-link")?.role).toBe("link");
  expect(app.accessibility("id:sg-github-link")?.name).toBe("Open GitHub repository");
  await app.press("id:sg-github-link");
  expect(app.openedUrls()).toEqual(["https://github.com/jixoai/nsh-solid-glass"]);
});

test("the unified shell launches from the runtime environment", async () => {
  const app = await open("./App.tsx", {
    width: 1280,
    height: 900,
    platform: "macos",
    modules: { process: { default: { env: { NSH_SG_SHELL: "unified" } } } } as any,
  });
  expect(app.shows("id:unified-shell")).toBe(true);
  expect(app.shows("id:unified-sidebar")).toBe(true);
  expect(app.shows("id:unified-main")).toBe(true);
  expect(app.accessibility("id:unified-title")?.name).toBe("Components Preview");
  await app.press("label:Collapse sidebar");
  expect(app.shows("id:unified-sidebar")).toBe(false);
  expect(app.shows("id:unified-main-toggle")).toBe(true);
});

test("the demo window uses the floating Glass Shell canvas", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });

  // The app's own window opts into the Glass Shell + Floating Canvas: one chrome
  // layer, one inset card, no classic content column and no rail divider shadow.
  expect(app.shows("id:sg-shell-chrome")).toBe(true);
  expect(app.shows("id:sg-shell-canvas")).toBe(true);
  expect(app.shows("id:sg-shell-content")).toBe(false);
  expect(app.viewStyle("id:sg-shell-rail")?.boxShadow).toBeUndefined();
  expect(app.viewStyle("id:sg-shell-bar")?.boxShadow).toBeUndefined();
  expect(app.viewStyle("id:sg-shell-bar")?.backgroundColor).toBeUndefined();
});

test("navigates to another page from the rail", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Controls >> nth=0");

  const texts = app.texts();
  expect(texts).toContain("Button, link, toggle, switch, checkbox, radio, slider, progress, number, OTP");
  expect(texts).toContain("Buttons");
  expect(texts).toContain("nsh/base controls are headless: each specimen below is the same behaviour with Solid Glass applied to its parts.");
});

test("navigates to the showcase store from the rail", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Showcase · Store >> nth=0");

  const texts = app.texts();
  expect(texts).toContain("A store screen: grid, filters, cards, install status");
  expect(texts).toContain("6 个组件");
});

test("the Layout page reads the live window and shows the platform truth", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Layout >> nth=0");

  const texts = app.texts();
  // The live readout from windowSize() / safeAreaInsets() / titleBar().
  expect(texts).toContain("WINDOW");
  expect(texts).toContain("SAFE AREA T/R/B/L");
  expect(texts).toContain("TITLE BAR");
  expect(texts).toContain("SHELL RAIL");
  // The three responsive regimes are reachable and named.
  expect(texts).toContain("Drawer");
  expect(texts).toContain("Icons");
  expect(texts).toContain("Full");
  // The layout primitives and the glass-over-content demos are live.
  expect(texts).toContain("Resizable workspace");
  expect(texts).toContain("Dock workspace");
  expect(texts).toContain("Glass over scrolling content");
  expect(texts).toContain("Build log");
  expect(texts).toContain("dock · materials");
  // The platform matrix names measured and documented targets.
  expect(texts).toContain("Platform capability");
  expect(texts).toContain("macOS 14+ (AppKit)");
  expect(texts).toContain("TUI (terminal)");
  expect(texts).toContain("Measured: macOS, Windows, Web.");
});

test("the Layout Shell rail readout follows the shell's collapse toggle", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Layout >> nth=0");

  // Wide window, rail pinned: the readout is the full rail.
  expect(app.shows("id:sg-readout-shell-rail >> text:full")).toBe(true);

  // Collapse the demo rail: the readout follows to the compact icon rail.
  await app.press("id:sg-shell-rail-footer >> label:Collapse sidebar");
  expect(app.shows("id:sg-readout-shell-rail >> text:compact")).toBe(true);
  expect(app.shows("id:sg-readout-shell-rail >> text:full")).toBe(false);

  // Expand again: back to full.
  await app.press("id:sg-shell-bar >> label:Expand sidebar");
  expect(app.shows("id:sg-readout-shell-rail >> text:full")).toBe(true);
});

test("the Layout window-fit readout is honest about native vs app chrome on the web", async () => {
  // Off the desktops `titleBar()` is all zeros: the readout names the app bar
  // its own height plus the top safe area, never native chrome.
  const web = await open("./App.tsx", { width: 1280, height: 900, platform: "web", modules: { process: { default: { env: { NSH_SG_PAGE: "layout" } } } } as any });
  expect(web.shows("id:sg-readout-title-bar >> text:app 44 + safe 0 = 44 pt")).toBe(true);
  expect(web.shows("id:sg-readout-title-bar >> text:native")).toBe(false);
});

test("the Layout window-fit readout is honest about native vs app chrome on macOS", async () => {
  // A desktop window with a non-zero native title bar (stubbed to 52 pt with
  // 78 pt traffic-light room) shows the native height and both control insets.
  const mac = await open("./App.tsx", {
    width: 1280,
    height: 900,
    platform: "macos",
    modules: {
      process: { default: { env: { NSH_SG_PAGE: "layout" } } },
      "nsh/desktop": { titleBar: { height: 52, left: 78, right: 0 } },
    } as any,
  });
  expect(mac.shows("id:sg-readout-title-bar >> text:native 52 pt · L 78 · R 0")).toBe(true);
  expect(mac.shows("id:sg-readout-title-bar >> text:app 44")).toBe(false);
  // The Layout page's own title bar height follows the stub too.
  expect(mac.layout("id:sg-shell-bar")?.height).toBe(52);
});

test("the Platform page states every target and the verification boundary", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Platform Matrix >> nth=0");

  const texts = app.texts();
  expect(texts).toContain("Capability matrix");
  expect(texts).toContain("Windows 10 1809+ / 11");
  expect(texts).toContain("Linux GTK 4.14+");
  expect(texts).toContain("iOS 15+ (UIKit)");
  expect(texts).toContain("Android 8+ (no blur in nsh 0.11.1)");
  expect(texts).toContain("GPUI embed");
  expect(texts).toContain("TUI (terminal)");
  expect(texts).toContain("Verification boundary");
  expect(texts.join(" ")).toContain("macOS, Windows 11 and web are measured");
  expect(texts.join(" ")).toContain("documented, not verified");
});

test("the Layout page stacks its panes at the 760 pt minimum window", async () => {
  const app = await open("./App.tsx", { width: 760, height: 560, modules: { process: { default: { env: { NSH_SG_PAGE: "layout" } } } } as any });

  // 760 is the shell's minimum window width: the Layout page reads it as
  // narrow, so the dock summary is the stacked one and the inspector hides.
  expect(app.shows("text:One tab group · terminal below")).toBe(true);
  expect(app.shows("text:Middle row(editor, readme | preview) · two docks")).toBe(false);
  expect(app.shows("label:Hide inspector")).toBe(false);
  expect(app.texts()).toContain("vertical");
});

test("the active page is marked in the rail and names the header", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });

  // Preview is the home: selected on launch, and the header names it.
  expect(app.accessibility("id:sg-shell-rail >> label:Components Preview")?.selected).toBe(true);
  expect(app.accessibility("id:sg-shell-rail >> label:Overview")?.selected).toBe(false);
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Components Preview");

  await app.press("id:sg-shell-rail >> label:Controls");

  expect(app.accessibility("id:sg-shell-rail >> label:Controls")?.selected).toBe(true);
  expect(app.accessibility("id:sg-shell-rail >> label:Components Preview")?.selected).toBe(false);
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Controls");
  expect(app.texts()).toContain("Button, link, toggle, switch, checkbox, radio, slider, progress, number, OTP");
});

test("the rail collapses to icons and the drawer opens when the window narrows", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  expect(app.shows("text:NSH · Theme demo")).toBe(true);
  // The demo shell drops the low-value status dock, leaving the page full-height.
  expect(app.shows("id:sg-shell-dock")).toBe(false);

  await app.setViewport(900, 800);

  // Compact: the rail keeps icons; labels and the rail brand subtitle go.
  expect(app.shows("text:NSH · Theme demo")).toBe(false);
  expect(app.shows("text:COMPONENTS")).toBe(false);

  await app.setViewport(420, 850);

  // Drawer: the rail leaves the layout behind a menu button. The GitHub entry
  // moves off the narrow top bar into the drawer footer.
  expect(app.shows("label:Open menu")).toBe(true);
  expect(app.shows("text:COMPONENTS")).toBe(false);
  expect(app.shows("id:sg-shell-bar >> id:sg-github-link")).toBe(false);
  await app.press("label:Open menu");
  expect(app.shows("label:Close menu")).toBe(true);
  expect(app.shows("id:sg-shell-drawer-footer >> label:Open GitHub repository")).toBe(true);
  expect(app.count("label:Open GitHub repository")).toBe(1);
  await app.press("id:sg-shell-drawer-footer >> label:Open GitHub repository");
  expect(app.openedUrls()).toEqual(["https://github.com/jixoai/nsh-solid-glass"]);
  // The bar keeps the mark-only brand at drawer width; the drawer itself has
  // no brand row (the brand moved to the top bar).
  expect(app.shows("id:sg-bar-brand >> id:sg-brand-mark")).toBe(true);
  expect(app.shows("id:sg-shell-drawer >> id:sg-brand-mark")).toBe(false);
  expect(app.shows("text:COMPONENTS")).toBe(true);
  await app.press("id:sg-shell-drawer >> label:Controls");
  expect(app.shows("label:Close menu")).toBe(false);
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Controls");
});

test("a new page starts at the top of the content scroll", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("id:sg-shell-rail >> label:Overview");
  const headline = () => app.layout("text:Solid Glass on NSH")?.y ?? -1;
  const atTop = headline();

  await app.scroll("id:sg-shell-scroll", 600);
  expect(headline()).toBeLessThan(atTop);

  await app.press("id:sg-shell-rail >> label:Controls");
  await app.press("id:sg-shell-rail >> label:Overview");
  expect(Math.abs(headline() - atTop)).toBeLessThan(2);
});

test("the brand mark is the native glass tile when no logo is given", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  expect(app.shows("id:sg-bar-brand >> id:sg-brand-mark")).toBe(true);
  expect(app.shows("text:S")).toBe(false);
});

test("the Controls page toggles, checks, radios, steps and completes a code", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("id:sg-shell-rail >> label:Controls");

  // Switch rows own their value.
  expect(app.accessibility("label:Wi-Fi")?.checked).toBe("true");
  await app.press("label:Wi-Fi");
  expect(app.accessibility("label:Wi-Fi")?.checked).toBe("false");
  await app.press("label:Wi-Fi");
  expect(app.accessibility("label:Wi-Fi")?.checked).toBe("true");

  // A radio row is one centered target and the set moves with it.
  expect(app.accessibility("label:Professional")?.checked).toBe("true");
  await app.press("label:Personal");
  expect(app.accessibility("label:Personal")?.checked).toBe("true");
  expect(app.accessibility("label:Professional")?.checked).toBe("false");

  // The number stepper keeps one frame and changes the value in it.
  const before = Number(app.accessibility("label:Quantity")?.value ?? "0");
  await app.press("label:Increase Quantity");
  expect(Number(app.accessibility("label:Quantity")?.value ?? "0")).toBe(before + 1);
  await app.press("label:Decrease Quantity");
  expect(Number(app.accessibility("label:Quantity")?.value ?? "0")).toBe(before);

  // Six cells in two groups; the readout follows the code and the cells do
  // not shift when the readout changes length.
  expect(app.texts()).toContain("0 of 6");
  const emptyCodeX = app.layout("id:controls-otp")?.x ?? -1;
  await app.type("id:controls-otp", "123456");
  expect(app.texts()).toContain("Complete");
  expect(Math.abs((app.layout("id:controls-otp")?.x ?? -1) - emptyCodeX)).toBeLessThanOrEqual(1);
  await app.press("label:Clear code");
  expect(app.texts()).toContain("0 of 6");
  expect(Math.abs((app.layout("id:controls-otp")?.x ?? -1) - emptyCodeX)).toBeLessThanOrEqual(1);
});

test("a route change swaps the page at once and the old page defocuses over it", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900, clock: {} });
  await app.clock?.pause();
  await app.press("id:sg-shell-rail >> label:Controls");

  // The new page is already the live one (title and text) while the clone of
  // the old page is still on screen for its paired BlurOut.
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Controls");
  expect(app.shows("id:sg-page-outgoing")).toBe(true);
  expect(app.texts()).toContain("nsh/base controls are headless: each specimen below is the same behaviour with Solid Glass applied to its parts.");
  expect(app.texts()).toContain("Presses: 0");

  await app.clock?.runFor(400);

  expect(app.shows("id:sg-page-outgoing")).toBe(false);
  expect(app.texts()).toContain("nsh/base controls are headless: each specimen below is the same behaviour with Solid Glass applied to its parts.");
  expect(app.texts()).not.toContain("Presses: 0");
});

test("the outgoing clone stays anchored at the leaving page's scroll offset", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900, clock: {} });
  await app.press("id:sg-shell-rail >> label:Overview");
  await app.clock?.pause();
  const topY = app.layout("id:sg-shell-scroll >> text:Solid Glass on NSH")?.y ?? -1;
  await app.scroll("id:sg-shell-scroll", 120);
  const scrolledY = app.layout("id:sg-shell-scroll >> text:Solid Glass on NSH")?.y ?? -1;
  expect(scrolledY).toBeLessThan(topY - 60);

  // The outer Scroll resets to its top on the next tick; the clone keeps the
  // leaving page's scroll offset so it does not snap while it defocuses out.
  await app.press("id:sg-shell-rail >> label:Controls");
  const clone = app.layout("id:sg-page-outgoing");
  expect(clone).not.toBeNull();
  expect(Math.abs((clone?.y ?? 0) - scrolledY)).toBeLessThanOrEqual(2);

  // The live page is authoritative (the shell title and the Controls copy are
  // already there); the scroll reset runs on the next tick, so the new page
  // starts at its own top.
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Controls");
  expect(app.texts()).toContain("nsh/base controls are headless: each specimen below is the same behaviour with Solid Glass applied to its parts.");
  await app.clock?.runFor(400);
  expect(app.shows("id:sg-page-outgoing")).toBe(false);
});

test("reduced motion places the new page without a BlurIn or a clone", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900, reducedMotion: true });
  await app.press("id:sg-shell-rail >> label:Controls");

  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Controls");
  expect(app.shows("id:sg-page-outgoing")).toBe(false);
  expect(app.texts()).toContain("nsh/base controls are headless: each specimen below is the same behaviour with Solid Glass applied to its parts.");
});

test("opens in the device language: Simplified Chinese", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900, locale: "zh-CN" });
  const texts = app.texts();

  expect(texts).toContain("Solid Glass");
  expect(texts).toContain("NSH · 主题演示");
  expect(texts).toContain("开始");
  expect(texts).toContain("概览");
  expect(texts).toContain("组件");
  expect(texts).toContain("控件");
  expect(texts).toContain("平台矩阵");
  expect(texts).toContain("示例 · 应用中心");
  expect(texts).toContain("组件预览");
  expect(texts).toContain("跨变体、状态与主题的实时条目");
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("组件预览");
  expect(app.accessibility("id:sg-github-link")?.name).toBe("打开 GitHub 仓库");
});

test("the language switcher changes the shell and page metadata without a reload", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Components Preview");

  expect(app.accessibility("id:sg-github-link")?.name).toBe("Open GitHub repository");

  await app.press("label:Language");
  expect(app.shows("id:sg-lang-zh-CN")).toBe(true);
  await app.press("id:sg-lang-zh-CN");

  expect(app.accessibility("id:sg-shell-title")?.name).toBe("组件预览");
  expect(app.texts()).toContain("控件");
  expect(app.texts()).toContain("跨变体、状态与主题的实时条目");
  expect(app.accessibility("id:sg-github-link")?.name).toBe("打开 GitHub 仓库");

  await app.press("label:语言");
  await app.press("id:sg-lang-en");
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Components Preview");
  expect(app.texts()).toContain("Components Preview");
  expect(app.accessibility("id:sg-github-link")?.name).toBe("Open GitHub repository");
});

test("every page renders in zh-CN without missing-key fallbacks", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900, locale: "zh-CN" });
  const labels = [
    "概览", "控件", "组件库", "AI 元素", "特效", "表单", "浮层", "导航", "集合", "编辑器", "布局",
    "文本与排版", "媒体", "渐进模糊", "动效", "平台矩阵", "组件预览", "覆盖",
    "示例 · 应用中心", "示例 · 详情", "示例 · 设置", "示例 · 下载",
  ];
  for (const label of labels) {
    await app.press(`id:sg-shell-rail >> label:${label}`);
    expect(app.accessibility("id:sg-shell-title")?.name).toBe(label);
    const joined = app.texts().join(" ");
    // nsh/i18n renders a missing key as `<locale>.<key>`; catch any fallback.
    expect(/\b(?:en|zh-CN)\.(?:pages|controls|forms|overlays|navigation|collections|editors|layout|text|media|progressive-blur|platform|preview|coverage|showcase|kit|shell|brand|groups|language|catalog)\./.test(joined)).toBe(false);
  }
});

test("deep links launch a requested page from the runtime environment", async () => {
  const app = await open("./App.tsx", {
    width: 1280,
    height: 900,
    modules: { process: { default: { env: { NSH_SG_PAGE: "controls" } } } } as any,
  });
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Controls");
  expect(app.texts()).toContain("Buttons");
  expect(app.shows("text:Presses: 0")).toBe(false);
});

test("deep links apply the launch locale and appearance alongside the requested page", async () => {
  const app = await open("./App.tsx", {
    width: 1280,
    height: 900,
    modules: {
      process: { default: { env: { NSH_SG_PAGE: "preview", NSH_SG_LOCALE: "zh-CN", NSH_SG_APPEARANCE: "light" } } },
    } as any,
  });
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("组件预览");
  const texts = app.texts();
  expect(texts).toContain("浅色");
  expect(texts).toContain("开关");
  expect(texts).toContain("跨变体、状态与主题的实时条目");
});

// The <Window> props themselves: Windows is the only platform that overrides
// the launch defaults. Observe the real `Window` component through the
// runtime's module stand-in — deleting `transparent={false}` or
// `backdrop="window"` from App.tsx fails here even when the shell surfaces
// still look the same through the wrapper's `windowBackdrop`.
type WindowCall = { id?: string; transparent?: unknown; backdrop?: unknown };

function windowCapture() {
  const seen: WindowCall[] = [];
  const capture = (props: WindowCall) => {
    seen.push({ id: props.id, transparent: props.transparent, backdrop: props.backdrop });
    return undefined;
  };
  return { seen, capture };
}

test("the demo window is framed Mica on Windows", async () => {
  // Windows desktop: the demo's own `<Window>` overrides the transparent launch
  // default with the opaque framed Mica window (`transparent={false}`,
  // `backdrop="window"`, hidden title bar). The shell gets `windowBackdrop="window"`,
  // so the floating chrome wears the 40% wash over the window's material and the
  // bar, rail and card keep their readable surfaces; nsh draws its native
  // caption buttons (titleBar().right 138), so the shell draws none itself.
  const win = await open("./App.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 0, right: 138 } } } as any,
  });
  expect(win.windowIds()).toEqual(["main"]);
  expect(win.shows("id:sg-shell-chrome")).toBe(true);
  expect(win.viewStyle("id:sg-shell-chrome")?.backgroundColor).toBeDefined();
  expect(win.shows("id:window-controls")).toBe(false);
  expect(win.shows("id:sg-shell-canvas")).toBe(true);
  expect(win.viewStyle("id:sg-shell-rail")?.backgroundColor).toBeUndefined();
  expect(win.shows("text:Components Preview")).toBe(true);
});

test("the Windows <Window> props are framed Mica", async () => {
  const { seen, capture } = windowCapture();
  await open("./App.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    modules: { "nsh/desktop": { Window: capture } } as any,
  });
  expect(seen).toEqual([{ id: "main", transparent: false, backdrop: "window" }]);
});

for (const platform of ["macos", "linux", "web", "ios", "android"] as const) {
  test(`the demo window keeps the transparent launch defaults on ${platform}`, async () => {
    // macOS/Linux/web/iOS/Android keep `transparent`/`backdrop` undefined so
    // nsh.json's transparent launch defaults apply. Every observed `<Window>`
    // call is the one main window and carries neither override.
    const { seen, capture } = windowCapture();
    await open("./App.tsx", {
      width: 1280,
      height: 900,
      platform,
      modules: { "nsh/desktop": { Window: capture } } as any,
    });
    expect(seen.length).toBeGreaterThan(0);
    for (const seenCall of seen) {
      expect(seenCall.id).toBe("main");
      expect(seenCall.transparent).toBeUndefined();
      expect(seenCall.backdrop).toBeUndefined();
    }
  });
}

test("macOS keeps nsh.json's transparent window with the hidden title bar", async () => {
  // macOS: nsh.json's transparent window with the hidden title bar applies
  // unchanged (no Windows wash; the chrome layer paints no app background).
  const mac = await open("./App.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(mac.windowIds()).toEqual(["main"]);
  expect(mac.viewStyle("id:sg-shell-chrome")?.backgroundColor).toBeUndefined();
  expect(mac.shows("id:window-controls")).toBe(false);
});

for (const platform of ["web", "ios", "linux"] as const) {
  test(`off the desktops, <Window> renders the shell inline on ${platform}`, async () => {
    // Off the desktops `<Window>` renders the shell inline as the one surface.
    const app = await open("./App.tsx", { width: 1280, height: 900, platform });
    expect(app.shows("id:sg-shell")).toBe(true);
    expect(app.shows("text:Components Preview")).toBe(true);
  });
}

test("NativeShell launches over the Windows Mica window", async () => {
  const native = await open("./App.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    modules: {
      process: { default: { env: { NSH_SG_SHELL: "native" } } },
      "nsh/desktop": { titleBar: { height: 44, left: 0, right: 138 } },
    } as any,
  });
  expect(native.shows("id:native-shell")).toBe(true);
  expect(native.viewStyle("id:native-chrome")?.backgroundColor).toBeDefined();
  expect(native.shows("id:window-controls")).toBe(false);
  const nativeBar = native.layout("id:native-toolbar");
  const nativeGithub = native.layout("id:sg-github-link");
  expect(nativeGithub).not.toBeNull();
  expect(nativeGithub!.x).toBeGreaterThan(nativeBar!.x + nativeBar!.width / 2);
  expect(native.accessibility("id:sg-github-link")?.role).toBe("link");
  await native.press("id:sg-github-link");
  expect(native.openedUrls()).toEqual(["https://github.com/jixoai/nsh-solid-glass"]);
});

test("UnifiedShell launches over the Windows Mica window", async () => {
  const unified = await open("./App.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    modules: {
      process: { default: { env: { NSH_SG_SHELL: "unified" } } },
      "nsh/desktop": { titleBar: { height: 44, left: 0, right: 138 } },
    } as any,
  });
  expect(unified.shows("id:unified-shell")).toBe(true);
  // Classic UnifiedShell (no floatingCanvas): the docked sidebar wears the wash.
  expect(unified.viewStyle("id:unified-sidebar")?.backgroundColor).toBeDefined();
  expect(unified.shows("id:window-controls")).toBe(false);
  const unifiedBar = unified.layout("id:unified-main-bar");
  const unifiedGithub = unified.layout("id:sg-github-link");
  expect(unifiedGithub).not.toBeNull();
  expect(unifiedGithub!.x).toBeGreaterThan(unifiedBar!.x + unifiedBar!.width / 2);
  expect(unified.accessibility("id:sg-github-link")?.role).toBe("link");
  await unified.press("id:sg-github-link");
  expect(unified.openedUrls()).toEqual(["https://github.com/jixoai/nsh-solid-glass"]);
});

test("the GitHub entry is reachable from the NativeShell compact toolbar", async () => {
  // Narrow widths keep the entry reachable: NativeShell's compact toolbar
  // overflow holds it.
  const nativeNarrow = await open("./App.tsx", {
    width: 420,
    height: 850,
    platform: "macos",
    modules: { process: { default: { env: { NSH_SG_SHELL: "native" } } } } as any,
  });
  expect(nativeNarrow.shows("id:native-toolbar >> label:Open GitHub repository")).toBe(false);
  await nativeNarrow.press("label:More toolbar actions");
  await nativeNarrow.wait(100);
  expect(nativeNarrow.shows("label:Open GitHub repository")).toBe(true);
  expect(nativeNarrow.count("label:Open GitHub repository")).toBe(1);
  await nativeNarrow.press("label:Open GitHub repository");
  expect(nativeNarrow.openedUrls()).toEqual(["https://github.com/jixoai/nsh-solid-glass"]);
});

test("the GitHub entry is reachable from the UnifiedShell overlay sidebar", async () => {
  // Narrow widths keep the entry reachable: UnifiedShell's expanded overlay
  // sidebar shows it in the sidebar footer instead of the top bar.
  const unifiedNarrow = await open("./App.tsx", {
    width: 320,
    height: 844,
    platform: "macos",
    modules: { process: { default: { env: { NSH_SG_SHELL: "unified" } } } } as any,
  });
  expect(unifiedNarrow.shows("label:Open GitHub repository")).toBe(false);
  await unifiedNarrow.press("label:Expand sidebar");
  await unifiedNarrow.wait(100);
  expect(unifiedNarrow.shows("id:unified-sidebar >> label:Open GitHub repository")).toBe(true);
  expect(unifiedNarrow.count("label:Open GitHub repository")).toBe(1);
  await unifiedNarrow.press("id:unified-sidebar >> label:Open GitHub repository");
  expect(unifiedNarrow.openedUrls()).toEqual(["https://github.com/jixoai/nsh-solid-glass"]);
});

test("the GitHub entry is reachable from the NativeShell phone More sheet", async () => {
  // Phone idiom: the More sheet carries the compact entry on a phone layout.
  const phone = await open("./App.tsx", {
    width: 320,
    height: 844,
    modules: { process: { default: { env: { NSH_SG_SHELL: "native", NSH_SG_MOBILE: "1" } } } } as any,
  });
  expect(phone.shows("id:native-mobile-nav")).toBe(true);
  await phone.press("label:More");
  await phone.wait(100);
  expect(phone.shows("id:native-more-panel >> label:Open GitHub repository")).toBe(true);
  expect(phone.count("label:Open GitHub repository")).toBe(1);
  await phone.press("id:native-more-panel >> label:Open GitHub repository");
  expect(phone.openedUrls()).toEqual(["https://github.com/jixoai/nsh-solid-glass"]);
});

for (const platform of ["windows", "macos"] as const) {
  test(`closing the demo window quits the app on ${platform}`, async () => {
    // The demo's explicit <Window id="main"> closes with the last window on the
    // platform quit mode; nsh.json grants `application` and sets
    // `quitMode: "lastWindowClosed"` so closing it quits on macOS too.
    const app = await open("./App.tsx", { width: 1280, height: 900, platform });
    expect(app.windowIds()).toEqual(["main"]);
    await app.window("main").pressClose();
    await app.wait(150);
    expect(app.windowIds()).toEqual([]);
    expect(app.quit()).toBe(true);
  });
}
