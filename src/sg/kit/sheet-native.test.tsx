import { expect, open, test } from "nsh/test";

// Issue #167: a sheet renders on the native `nsh/base` `Dialog` layer, and
// any panel that starts at the window's top edge (fullscreen, top, left and
// right) clears the desktop title-bar band (`titleBar().height`) as well as
// the safe area; a bottom panel sits at the bottom edge and keeps none. The
// desktop title bar is mocked through `modules` as the shell tests do; the
// inset helper itself is unit-tested in `window.test.ts`.

test("a fullscreen sheet on Windows clears the 44 pt caption band and closes from its own control", async () => {
  const app = await open("./sheet-native.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    reducedMotion: true,
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 0, right: 138 } } } as any,
  });
  await app.waitFor("id:sheet-events");

  await app.press("id:open-full");
  await app.waitFor("id:sheet-full-content");

  // The native Dialog layer fills the window; the pane fills it too.
  const dialog = app.layout("id:sheet-full");
  expect(dialog?.width).toBe(1280);
  expect(dialog?.height).toBe(900);
  expect(app.accessibility("id:sheet-full")?.role).toBe("dialog");
  expect(app.accessibility("id:sheet-full")?.label).toBe("Workspace settings");
  expect(app.accessibility("id:sheet-full")?.description).toBe("The panel fills the window.");

  // Nothing in the sheet starts inside the 44 pt caption band: the header
  // row's title, close control and body content are padded below it (the
  // body view itself spans the pane; its 20 pt padding carries the band).
  const title = app.layout("id:sheet-full >> text:Workspace settings");
  expect(title).not.toBeNull();
  expect(title?.y).toBe(64);
  const close = app.layout("label:Close workspace");
  expect(close).not.toBeNull();
  expect((close?.y ?? 0) >= 44).toBe(true);
  const content = app.layout("id:sheet-full-content");
  expect(content).not.toBeNull();
  expect((content?.y ?? 0) >= 44).toBe(true);
  // The footer clears the bottom edge: it is fully inside the pane.
  const apply = app.layout("id:full-apply");
  expect(apply).not.toBeNull();
  expect((apply?.y ?? 0) + (apply?.height ?? 0) <= 900).toBe(true);

  await app.press("label:Close workspace");
  await app.waitUntil(() => !app.shows("id:sheet-full-content"));
  expect(app.texts().join(" ")).toContain("full:false");
  expect(app.shows("id:sheet-full-content")).toBe(false);
});

test("a fullscreen sheet on macOS clears the 44 pt title bar with traffic lights on the left", async () => {
  const app = await open("./sheet-native.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "macos",
    reducedMotion: true,
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 77, right: 0 } } } as any,
  });
  await app.waitFor("id:sheet-events");

  await app.press("id:open-full");
  await app.waitFor("id:sheet-full-content");
  const title = app.layout("id:sheet-full >> text:Workspace settings");
  expect(title).not.toBeNull();
  expect((title?.y ?? 0) >= 44).toBe(true);
  const close = app.layout("label:Close workspace");
  expect((close?.y ?? 0) >= 44).toBe(true);

  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("id:sheet-full-content"));
  expect(app.texts().join(" ")).toContain("full:false");
});

test("a fullscreen sheet on a taller native title bar clears the larger band", async () => {
  const app = await open("./sheet-native.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "macos",
    reducedMotion: true,
    modules: { "nsh/desktop": { titleBar: { height: 52, left: 77, right: 0 } } } as any,
  });
  await app.waitFor("id:sheet-events");
  await app.press("id:open-full");
  await app.waitFor("id:sheet-full-content");
  const title = app.layout("id:sheet-full >> text:Workspace settings");
  // 52 pt band + the body's 20 pt padding.
  expect(title?.y).toBe(72);
});

test("a fullscreen sheet on iOS keeps the safe-area top and the footer clears the bottom", async () => {
  const app = await open("./sheet-native.fixture.tsx", {
    width: 420,
    height: 850,
    platform: "ios",
    safeArea: { top: 47, left: 0, right: 0, bottom: 34 },
    reducedMotion: true,
  });
  await app.waitFor("id:sheet-events");
  await app.press("id:open-full");
  await app.waitFor("id:sheet-full-content");

  const title = app.layout("id:sheet-full >> text:Workspace settings");
  expect(title).not.toBeNull();
  // 47 pt safe top + the body's 20 pt padding; no 44 pt desktop band off the desktops.
  expect((title?.y ?? 0) >= 67).toBe(true);
  const content = app.layout("id:sheet-full-content");
  expect((content?.y ?? 0) >= 47).toBe(true);
  const apply = app.layout("id:full-apply");
  expect(apply).not.toBeNull();
  expect((apply?.y ?? 0) + (apply?.height ?? 0) <= 850 - 34).toBe(true);
});

test("a right side sheet keeps its 360 pt edge panel on macOS, clears the title-bar band and closes from its own control", async () => {
  const app = await open("./sheet-native.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "macos",
    reducedMotion: true,
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 77, right: 0 } } } as any,
  });
  await app.waitFor("id:sheet-events");

  await app.press("id:open-right");
  await app.waitFor("text:Right body content");
  const panel = app.layout("id:sheet-right-panel");
  expect(panel?.width).toBe(360);
  expect(panel?.height).toBe(900);
  expect(panel?.x).toBe(920);
  // A right panel starts at the window's top edge, so its header (title and
  // close control) clears the 44 pt title-bar band instead of sitting in it:
  // 8 pt grabber + 20 pt body padding (below the 44 + 20 of no-grabber tests).
  const title = app.layout("id:sheet-right >> text:Details");
  expect(title).not.toBeNull();
  expect(title?.y).toBe(84);
  const close = app.layout("label:Close details");
  expect(close).not.toBeNull();
  expect((close?.y ?? 0) >= 44).toBe(true);
  expect(app.accessibility("id:sheet-right")?.role).toBe("dialog");
  expect(app.accessibility("id:sheet-right")?.label).toBe("Details");
  await app.press("label:Close details");
  await app.waitUntil(() => !app.shows("text:Right body content"));
  expect(app.texts().join(" ")).toContain("right:false");

  // Reopen and press the backdrop outside the panel: it closes through the
  // native Dialog's backdrop press.
  await app.press("id:open-right");
  await app.waitFor("text:Right body content");
  await app.press("id:sheet-right-backdrop", { position: { x: 100, y: 400 } });
  await app.waitUntil(() => !app.shows("text:Right body content"));
  expect(app.texts().join(" ")).toContain("right:false");
  expect(app.shows("text:Right body content")).toBe(false);
});

test("a right side sheet on Windows clears the 138 × 44 caption zone", async () => {
  const win = await open("./sheet-native.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    reducedMotion: true,
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 0, right: 138 } } } as any,
  });
  await win.waitFor("id:sheet-events");
  await win.press("id:open-right");
  await win.waitFor("text:Right body content");
  const winTitle = win.layout("id:sheet-right >> text:Details");
  expect(winTitle).not.toBeNull();
  // Right panel on Windows: grabber (8) + 20 pt body padding + 44 pt band
  // (no-grabber would be 64), so title and Close sit below the 44 pt caption
  // band and the Close is no longer inside the 138 × 44 caption zone.
  expect(winTitle?.y).toBe(84);
  const winClose = win.layout("label:Close details");
  expect(winClose).not.toBeNull();
  expect((winClose?.y ?? 0) >= 44).toBe(true);
  expect((winClose?.x ?? 0) + (winClose?.width ?? 0) <= 1280).toBe(true);
  const winPanel = win.layout("id:sheet-right-panel");
  expect(winPanel?.x).toBe(920);
  expect(winPanel?.width).toBe(360);
  await win.press("label:Close details");
  await win.waitUntil(() => !win.shows("text:Right body content"));
});

test("a left side sheet on macOS clears the traffic-light room", async () => {
  const mac = await open("./sheet-native.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "macos",
    reducedMotion: true,
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 77, right: 0 } } } as any,
  });
  await mac.waitFor("id:sheet-events");
  await mac.press("id:open-left");
  await mac.waitFor("text:Left body content");
  const leftPanel = mac.layout("id:sheet-left-panel");
  expect(leftPanel?.x).toBe(0);
  expect(leftPanel?.width).toBe(360);
  const leftTitle = mac.layout("id:sheet-left >> text:Navigation");
  expect(leftTitle).not.toBeNull();
  // Left panel on macOS: the icon/title/close header sits below the 44 pt
  // traffic-light band, not under the traffic lights at y=0.
  expect(leftTitle?.y).toBe(64);
  const leftClose = mac.layout("label:Close navigation");
  expect(leftClose).not.toBeNull();
  expect((leftClose?.y ?? 0) >= 44).toBe(true);
  await mac.press("label:Close navigation");
  await mac.waitUntil(() => !mac.shows("text:Left body content"));
  expect(mac.texts().join(" ")).toContain("left:false");
});

test("a top panel on Windows clears the 44 pt band; a bottom panel keeps its bottom edge and no top band", async () => {
  const win = await open("./sheet-native.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    reducedMotion: true,
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 0, right: 138 } } } as any,
  });
  await win.waitFor("id:sheet-events");
  await win.press("id:open-top");
  await win.waitFor("text:Top body content");
  const title = win.layout("id:sheet-top >> text:Top panel");
  expect(title).not.toBeNull();
  expect(title?.y).toBe(64);
  const panel = win.layout("id:sheet-top-panel");
  expect(panel?.width).toBe(1280);
  await win.press("label:Close top");
  await win.waitUntil(() => !win.shows("text:Top body content"));
  expect(win.texts().join(" ")).toContain("top:false");

  // A bottom panel sits at the bottom edge: its header keeps the 20 pt body
  // padding (no 44 pt band), and its pane ends at the window's bottom edge.
  await win.press("id:open-bottom");
  await win.waitFor("text:Bottom body content");
  const bottomPanel = win.layout("id:sheet-bottom-panel");
  expect(bottomPanel?.width).toBe(1280);
  expect((bottomPanel?.y ?? 0) + (bottomPanel?.height ?? 0)).toBe(900);
  const bottomTitle = win.layout("id:sheet-bottom >> text:Bottom panel");
  expect(bottomTitle).not.toBeNull();
  // Bottom panel's own top is (pane bottom - content height); the title sits
  // 20 pt below the pane's top edge, not 64 pt (no 44 pt desktop band).
  expect((bottomTitle?.y ?? 0) - (bottomPanel?.y ?? 0)).toBe(20);
  expect((bottomTitle?.y ?? 0) < 900 - 44).toBe(true);
  await win.press("label:Close bottom");
  await win.waitUntil(() => !win.shows("text:Bottom body content"));
  expect(win.texts().join(" ")).toContain("bottom:false");
});

test("a fullscreen sheet on the web keeps the 20 pt padding with no 44 pt desktop band", async () => {
  const app = await open("./sheet-native.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "web",
    reducedMotion: true,
  });
  await app.waitFor("id:sheet-events");
  await app.press("id:open-full");
  await app.waitFor("id:sheet-full-content");
  const title = app.layout("id:sheet-full >> text:Workspace settings");
  expect(title).not.toBeNull();
  // Web has no native title bar: `titleBar()` is 0, so no 44 pt band is added.
  expect(title?.y).toBe(20);
  const close = app.layout("label:Close workspace");
  expect(close).not.toBeNull();
  expect((close?.y ?? 0) >= 20).toBe(true);
});

test("a top panel on iOS keeps the 47 pt safe top", async () => {
  // iOS: a top panel clears the 47 pt status-bar safe area and nothing else.
  const ios = await open("./sheet-native.fixture.tsx", {
    width: 420,
    height: 850,
    platform: "ios",
    safeArea: { top: 47, left: 0, right: 0, bottom: 34 },
    reducedMotion: true,
  });
  await ios.waitFor("id:sheet-events");
  await ios.press("id:open-top");
  await ios.waitFor("text:Top body content");
  const iosTitle = ios.layout("id:sheet-top >> text:Top panel");
  expect(iosTitle).not.toBeNull();
  expect(iosTitle?.y).toBe(67);
  await ios.press("label:Close top");
  await ios.waitUntil(() => !ios.shows("text:Top body content"));
});

test("a top panel on Android keeps the 24 pt safe top", async () => {
  // Android: a top panel clears the 24 pt status bar with no desktop band.
  const android = await open("./sheet-native.fixture.tsx", {
    width: 420,
    height: 850,
    platform: "android",
    safeArea: { top: 24, left: 0, right: 0, bottom: 0 },
    reducedMotion: true,
  });
  await android.waitFor("id:sheet-events");
  await android.press("id:open-top");
  await android.waitFor("text:Top body content");
  const androidTitle = android.layout("id:sheet-top >> text:Top panel");
  expect(androidTitle).not.toBeNull();
  expect(androidTitle?.y).toBe(44);
});

test("an uncontrolled defaultOpen sheet opens and closes from its own control", async () => {
  const app = await open("./sheet-native.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "macos",
    reducedMotion: true,
  });
  await app.waitFor("id:sheet-events");
  await app.press("id:open-auto");
  await app.waitFor("text:Auto body content");
  expect(app.accessibility("id:sheet-auto")?.role).toBe("dialog");
  expect(app.accessibility("id:sheet-auto")?.label).toBe("Auto sheet");
  await app.press("label:Close auto");
  await app.waitUntil(() => !app.shows("text:Auto body content"));
  expect(app.texts().join(" ")).toContain("auto:false");
  expect(app.shows("text:Auto body content")).toBe(false);
});

test("the Sheet native layer carries no CSS popup motion on the pane and uses the popover surface", async () => {
  const app = await open("./sheet-native.fixture.tsx", { width: 1280, height: 900, platform: "macos", reducedMotion: true });
  await app.waitFor("id:sheet-events");
  await app.press("id:open-right");
  await app.waitFor("text:Right body content");
  const style = app.viewStyle("id:sheet-right-panel");
  const raw = style as Record<string, unknown> | null;
  expect(raw?.transitionDuration).toBeUndefined();
  expect(raw?.transitionProperty).toBeUndefined();
  expect(style?.backgroundColor).toBeDefined();
  expect(style?.cornerRadii?.every((radius) => radius === 14)).toBe(true);
  // The popover pane keeps its layered finish (rim, under, edge, shade, lift).
  expect((style?.boxShadow ?? []).length).toBe(5);
});
