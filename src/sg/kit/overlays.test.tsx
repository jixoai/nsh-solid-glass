import { expect, open, test } from "nsh/test";

// The overlay kit is a public surface with its own contract: every anchored
// overlay opens and closes, selections report, the command palette filters,
// and a toast dismisses. The fixture imports only nsh, `src/sg` and the kit.

const VIEWPORT = { width: 1280, height: 900, platform: "macos" as const };

test("the glass popover opens on its trigger and closes on a second press", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Popover body")).toBe(false);
  expect(app.texts()).toContain("popover closed");

  await app.press("label:Open notifications");

  expect(app.shows("text:Popover body")).toBe(true);
  expect(app.texts()).toContain("popover open");

  await app.press("label:Open notifications");
  await app.waitUntil(() => !app.shows("text:Popover body"));

  expect(app.shows("text:Popover body")).toBe(false);
  expect(app.texts()).toContain("popover closed");
});

test("the glass dialog opens, closes from its close control and from its footer", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  expect(app.shows("text:About Solid Glass")).toBe(false);

  await app.press("label:Open dialog");

  expect(app.shows("text:About Solid Glass")).toBe(true);
  expect(app.shows("text:dialog open")).toBe(true);
  expect(app.shows("label:Close")).toBe(true);

  await app.press("label:Close");

  expect(app.shows("text:About Solid Glass")).toBe(false);
  expect(app.shows("text:dialog closed")).toBe(true);

  await app.press("label:Open dialog");
  await app.press("label:Acknowledge");

  expect(app.shows("text:About Solid Glass")).toBe(false);
  expect(app.shows("text:dialog closed")).toBe(true);
});

test("a dialog takes a size and caps its height with an inner scroll", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  await app.press("label:Open large dialog");

  expect(app.shows("text:Large dialog")).toBe(true);
  const panel = app.layout("id:overlay-dialog-large-panel");
  expect(panel).not.toBeNull();
  expect((panel?.width ?? 0) > 600).toBe(true);
  expect((panel?.width ?? 0) < 700).toBe(true);
  expect((panel?.height ?? Infinity) <= 260).toBe(true);
  expect(app.layout("id:overlay-dialog-large-body")).not.toBeNull();

  await app.press("label:Close large");
  expect(app.shows("text:Large dialog")).toBe(false);
});

test("a fullscreen sheet fills the window and keeps its close control", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  await app.press("label:Open fullscreen sheet");

  expect(app.shows("text:Fullscreen body")).toBe(true);
  const body = app.layout("id:overlay-fullsheet-body");
  expect(body).not.toBeNull();
  expect((body?.width ?? 0) > 1000).toBe(true);
  expect((body?.height ?? 0) > 700).toBe(true);

  await app.press("label:Close fullscreen");
  expect(app.shows("text:Fullscreen body")).toBe(false);
});

test("the confirm dialog reports confirm and cancel apart", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  await app.press("label:Delete note");

  expect(app.shows("text:Delete note?")).toBe(true);
  expect(app.shows("label:Cancel")).toBe(true);

  await app.press("label:Delete");

  expect(app.texts()).toContain("confirmed");
  expect(app.shows("text:Delete note?")).toBe(false);

  await app.press("label:Delete note");
  await app.press("label:Cancel");

  expect(app.texts()).toContain("cancelled");
  expect(app.shows("text:Delete note?")).toBe(false);
});

test("the dropdown menu opens, chooses a row and closes", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  expect(app.texts()).toContain("menu closed");

  await app.press("label:Open project menu");

  expect(app.shows("text:Rename")).toBe(true);
  expect(app.shows("text:Duplicate")).toBe(true);
  expect(app.texts()).toContain("menu open");

  await app.press("text:Rename");
  await app.waitUntil(() => !app.shows("text:Rename"));

  expect(app.texts()).toContain("renamed");
  expect(app.shows("text:Rename")).toBe(false);
  expect(app.texts()).toContain("menu closed");
});

test("the context menu opens where the app asks and chooses a row", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  await app.press("label:Show context menu");

  expect(app.shows("text:Copy path")).toBe(true);
  expect(app.texts()).toContain("context open");

  await app.press("text:Copy path");
  await app.waitUntil(() => !app.shows("text:Copy path"));

  expect(app.texts()).toContain("copied");
  expect(app.shows("text:Copy path")).toBe(false);
  expect(app.texts()).toContain("context closed");
});

test("the glass sheet opens and closes from its own control", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Sheet body")).toBe(false);

  await app.press("label:Open sheet");

  expect(app.shows("text:Sheet body")).toBe(true);
  expect(app.shows("text:Filters")).toBe(true);
  expect(app.texts()).toContain("sheet open");

  await app.press("label:Close sheet");

  expect(app.shows("text:Sheet body")).toBe(false);
  expect(app.texts()).toContain("sheet closed");
});

test("the hover card and the tooltip follow their controlled state", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Hover card body")).toBe(false);

  await app.press("label:Toggle hover card");

  expect(app.shows("text:Hover card body")).toBe(true);
  expect(app.texts()).toContain("hover open");

  // Escape is the card's own dismissal; the separate toggle only opens it.
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("text:Hover card body"));

  expect(app.shows("text:Hover card body")).toBe(false);
  expect(app.texts()).toContain("hover closed");
  expect(app.shows("text:Pinned hint")).toBe(false);

  await app.press("label:Toggle tooltip");

  expect(app.shows("text:Pinned hint")).toBe(true);

  await app.press("label:Toggle tooltip");
  await app.waitUntil(() => !app.shows("text:Pinned hint"));

  expect(app.shows("text:Pinned hint")).toBe(false);
});

test("the command palette filters by label and keyword and runs the row", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Install kit")).toBe(true);
  expect(app.shows("text:Open settings")).toBe(true);
  expect(app.shows("text:Delete cache")).toBe(true);

  await app.type("label:Search commands", "sett");

  expect(app.shows("text:Open settings")).toBe(true);
  expect(app.shows("text:Install kit")).toBe(false);
  expect(app.shows("text:Delete cache")).toBe(false);

  await app.press("text:Open settings");

  expect(app.texts()).toContain("ran settings");
});

test("a toast shows its action and dismisses", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Snapshot saved")).toBe(true);
  expect(app.shows("text:toast shown")).toBe(true);

  await app.press("label:Undo");

  expect(app.texts()).toContain("undo");
  expect(app.shows("text:Snapshot saved")).toBe(true);

  await app.press("label:Dismiss snapshot");

  expect(app.shows("text:Snapshot saved")).toBe(false);
  expect(app.shows("text:toast gone")).toBe(true);
});

test("data toasts render beside children, run an action and report dismissal", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Sync finished")).toBe(true);
  expect(app.shows("text:Declarative toast")).toBe(true);

  await app.press("label:Review");
  expect(app.texts()).toContain("review sync");

  // The declarative child is the newest toast, so it sits above the data one.
  await app.press("label:Dismiss declarative");
  expect(app.shows("text:Declarative toast")).toBe(false);
  expect(app.shows("text:Sync finished")).toBe(true);

  await app.press("label:Dismiss sync");
  expect(app.shows("text:Sync finished")).toBe(false);
  expect(app.shows("text:Dismissed: sync")).toBe(true);
  expect(app.shows("text:Item closed: sync")).toBe(true);
});
