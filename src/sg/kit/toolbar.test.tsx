// The toolbar kit's contract: the bar, its groups and separators run their
// items and keep a disabled item inert; a submenu opens from a glass row and
// reports its choice; the native wrappers render safely and follow the
// platform's menu rules.
// Covers: Toolbar, ToolbarGroup, ToolbarSeparator, MenuBar, MenuButton, Submenu.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 940, height: 720, platform: "macos" as const };

test("the toolbar runs its items, keeps a disabled item inert and lays out along its axis", async () => {
  const app = await open("./toolbar.fixture.tsx", VIEWPORT);

  expect(app.shows("id:toolbar")).toBe(true);
  expect(app.shows("id:toolbar-group")).toBe(true);
  expect(app.shows("id:toolbar-separator")).toBe(true);
  expect(app.shows("id:toolbar-vertical")).toBe(true);
  expect(app.shows("id:toolbar-vertical-group")).toBe(true);
  expect(app.shows("id:toolbar-vertical-separator")).toBe(true);

  expect(app.accessibility("label:Formatting")).not.toBeNull();
  expect(app.accessibility("label:History")).not.toBeNull();
  expect(app.accessibility("label:Undo")?.disabled).toBe(false);
  expect(app.accessibility("label:Redo")?.disabled).toBe(true);

  await app.press("label:Undo");
  expect(app.shows("text:Presses: 1")).toBe(true);

  await app.press("label:Bold");
  expect(app.shows("text:Presses: 2")).toBe(true);

  // A disabled toolbar item refuses the press; the counter does not move.
  let refused = false;
  try {
    await app.press("label:Redo");
  } catch {
    refused = true;
  }
  expect(refused).toBe(true);
  expect(app.shows("text:Presses: 2")).toBe(true);

  const undo = app.layout("label:Undo");
  const redo = app.layout("label:Redo");
  expect((undo?.x ?? 0) < (redo?.x ?? 0)).toBe(true);

  const zoomIn = app.layout("label:Zoom in");
  const zoomOut = app.layout("label:Zoom out");
  expect((zoomIn?.y ?? 0) < (zoomOut?.y ?? 0)).toBe(true);

  const separator = app.layout("id:toolbar-separator");
  expect(separator).not.toBeNull();
  expect(Math.round(separator?.width ?? 0)).toBe(1);
  const verticalSeparator = app.layout("id:toolbar-vertical-separator");
  expect(verticalSeparator).not.toBeNull();
  expect(Math.round(verticalSeparator?.height ?? 0)).toBe(1);
});

test("a submenu opens from its glass row and reports the chosen child", async () => {
  const app = await open("./toolbar.fixture.tsx", VIEWPORT);

  await app.press("label:Open actions");

  expect(app.shows("text:Rename")).toBe(true);
  expect(app.shows("text:Share")).toBe(true);
  expect(app.shows("text:Copy link")).toBe(false);

  await app.press("text:Share");
  await app.waitUntil(() => app.shows("text:Copy link"));

  expect(app.shows("text:Copy link")).toBe(true);
  expect(app.shows("text:Email")).toBe(true);

  await app.press("text:Copy link");
  await app.waitUntil(() => app.shows("text:Choice: copy-link"));

  expect(app.shows("text:Choice: copy-link")).toBe(true);
  await app.waitUntil(() => !app.shows("text:Copy link"));
  expect(app.shows("text:Copy link")).toBe(false);
});

test("the native menu button renders its trigger, opens the platform menu and reports a choice", async () => {
  const app = await open("./toolbar.fixture.tsx", VIEWPORT);

  expect(app.shows("id:toolbar-menubutton")).toBe(true);
  expect(app.shows("text:Export")).toBe(true);
  expect(app.accessibility("label:Export")).not.toBeNull();

  await app.press("label:Export");
  const menu = app.menu();

  expect(menu).not.toBeNull();
  expect(menu?.some((entry) => entry.label === "PDF")).toBe(true);
  expect(menu?.find((entry) => entry.label === "PNG")?.disabled).toBe(true);

  await app.chooseMenuItem("PDF");
  expect(app.shows("text:Choice: pdf")).toBe(true);
});

test("menu bar and native menu follow the platform: macOS draws no bar", async () => {
  const mac = await open("./toolbar.fixture.tsx", VIEWPORT);

  // macOS owns its menu bar; nsh/base's MenuBar draws nothing there.
  expect(mac.shows("id:toolbar-menubar")).toBe(false);
  expect(mac.shows("text:Export")).toBe(true);
});

test("menu bar and native menu follow the platform: the web opens no native menu", async () => {
  const web = await open("./toolbar.fixture.tsx", { width: 940, height: 720, platform: "web" });

  expect(web.shows("id:toolbar-menubar")).toBe(false);
  expect(web.shows("text:Export")).toBe(true);
  await web.press("label:Export");
  expect(web.menu()).toBeNull();
  expect(web.shows("text:Presses: 0")).toBe(true);
});

test("menu button items/label and toolbar children follow signal changes", async () => {
  const app = await open("./toolbar.fixture.tsx", VIEWPORT);
  expect(app.shows("text:Export")).toBe(true);

  await app.press("label:Swap export menu");
  expect(app.shows("text:Share")).toBe(true);
  expect(app.shows("text:Export")).toBe(false);
  await app.press("label:Share");
  const menu = app.menu();
  expect(menu?.some((entry) => entry.label === "Share")).toBe(true);
  expect(menu?.find((entry) => entry.label === "ZIP")?.disabled).toBe(true);
  await app.chooseMenuItem("Share");
  expect(app.shows("text:Choice: share")).toBe(true);

  expect(app.shows("label:Strike")).toBe(false);
  await app.press("label:Add toolbar item");
  expect(app.shows("label:Strike")).toBe(true);
  await app.press("label:Strike");
  expect(app.shows("text:Presses: 1")).toBe(true);
});

test("toolbar roving focus: Tab enters at Undo, arrows skip disabled Redo, Space and Enter run the focused item", async () => {
  const app = await open("./toolbar.fixture.tsx", VIEWPORT);

  expect(app.accessibility("label:Formatting")?.role).toBe("toolbar");
  // One focus stop: Tab lands on Undo (first enabled item).
  await app.keyboard.press("tab");
  await app.wait(60);
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Presses: 1"));
  expect(app.shows("text:Presses: 1")).toBe(true);
  expect(app.shows("text:Last: undo")).toBe(true);

  // Right skips the disabled Redo and lands on Bold; Space runs Bold.
  await app.keyboard.press("right");
  await app.wait(60);
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Presses: 2"));
  expect(app.shows("text:Presses: 2")).toBe(true);
  expect(app.shows("text:Last: bold")).toBe(true);

  // End goes to the last item (Bold, the only remaining enabled item on the
  // main toolbar besides Undo); Left returns to Undo and Enter runs it. The
  // per-item readout proves Left moved the roving focus back to Undo.
  await app.keyboard.press("home");
  await app.wait(60);
  await app.keyboard.press("end");
  await app.wait(60);
  await app.keyboard.press("left");
  await app.wait(60);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Presses: 3"));
  expect(app.shows("text:Presses: 3")).toBe(true);
  expect(app.shows("text:Last: undo")).toBe(true);

  // Escape leaves the toolbar and does not change the count or the choice.
  await app.keyboard.press("escape");
  await app.wait(60);
  expect(app.shows("text:Presses: 3")).toBe(true);
  expect(app.shows("text:Last: undo")).toBe(true);
});

test("toolbar accessible tree exposes its groups and disabled item", async () => {
  const app = await open("./toolbar.fixture.tsx", VIEWPORT);
  const bar = app.accessibility("label:Formatting");
  expect(Boolean(bar)).toBe(true);
  expect(bar?.children?.some((child) => child.role === "group")).toBe(true);
  expect(app.accessibility("label:Redo")?.disabled).toBe(true);
  expect(app.accessibility("label:Undo")?.disabled).toBe(false);
});
