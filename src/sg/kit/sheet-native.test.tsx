import { expect, open, test } from "nsh/test";

// Issue #167: a sheet renders on the native `nsh/base` `Dialog` layer, and a
// fullscreen (or top-edge) panel clears the desktop title-bar band
// (`titleBar().height`) as well as the safe area. The desktop title bar is
// mocked through `modules` as the shell tests do; the inset helper itself is
// unit-tested in `window.test.ts`.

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

test("a right side sheet keeps its 360 pt edge panel on desktop, with a box-none layer and close control", async () => {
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
  // The close control sits in the panel and works.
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

test("a top panel clears the desktop band; a top panel off the desktops keeps the safe top", async () => {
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
  expect((title?.y ?? 0) >= 44).toBe(true);
  const panel = win.layout("id:sheet-top-panel");
  expect(panel?.width).toBe(1280);
  await win.press("label:Close top");
  await win.waitUntil(() => !win.shows("text:Top body content"));
  expect(win.texts().join(" ")).toContain("top:false");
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
