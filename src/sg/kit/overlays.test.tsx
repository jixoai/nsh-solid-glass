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

  // The native modal centers its panel in the window (margin: "auto").
  const panel = app.layout("id:overlay-dialog-panel");
  expect(panel).not.toBeNull();
  expect(Math.abs((panel?.x ?? 0) + (panel?.width ?? 0) / 2 - VIEWPORT.width / 2)).toBeLessThanOrEqual(0.5);
  expect(Math.abs((panel?.y ?? 0) + (panel?.height ?? 0) / 2 - VIEWPORT.height / 2)).toBeLessThanOrEqual(0.5);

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

test("dialog and sheet construct their children once per open", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  // Children are lazy: nothing is built before the dialog opens.
  expect(app.texts()).not.toContain("mounts: 1");

  await app.press("label:Open counted dialog");

  expect(app.shows("text:Counted dialog")).toBe(true);
  expect(app.texts()).toContain("mounts: 1");
  expect(app.texts()).not.toContain("mounts: 2");

  await app.press("label:Close counted dialog");
  await app.waitUntil(() => !app.shows("text:Counted dialog"));
  await app.press("label:Open counted dialog");

  // A second open builds the body once more: 2, not 4.
  expect(app.texts()).toContain("mounts: 2");
  expect(app.texts()).not.toContain("mounts: 4");

  await app.press("label:Close counted dialog");
  await app.waitUntil(() => !app.shows("text:Counted dialog"));

  expect(app.texts()).not.toContain("mounts: 3");

  await app.press("label:Open counted sheet");

  expect(app.shows("text:Counted sheet")).toBe(true);
  expect(app.texts()).toContain("mounts: 1");
  expect(app.texts()).not.toContain("mounts: 2");

  await app.press("label:Close counted sheet");
  await app.waitUntil(() => !app.shows("text:Counted sheet"));
  await app.press("label:Open counted sheet");

  expect(app.texts()).toContain("mounts: 2");
  expect(app.texts()).not.toContain("mounts: 4");
});

test("dialog and sheet keep signal-dependent children reactive", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  await app.press("label:Open probe dialog");
  expect(app.shows("text:Probe dialog")).toBe(true);
  expect(app.texts()).toContain("dialog child A");
  expect(app.texts()).not.toContain("dialog child B");

  await app.press("label:Flip dialog probe");
  expect(app.texts()).toContain("dialog child B");
  expect(app.texts()).not.toContain("dialog child A");

  await app.press("label:Flip dialog probe back");
  expect(app.texts()).toContain("dialog child A");
  expect(app.texts()).not.toContain("dialog child B");

  await app.press("label:Close probe dialog");
  await app.waitUntil(() => !app.shows("text:Probe dialog"));

  await app.press("label:Open probe sheet");
  expect(app.shows("text:Probe sheet")).toBe(true);
  expect(app.texts()).toContain("sheet child A");
  expect(app.texts()).not.toContain("sheet child B");

  await app.press("label:Flip sheet probe");
  expect(app.texts()).toContain("sheet child B");
  expect(app.texts()).not.toContain("sheet child A");

  await app.press("label:Flip sheet probe back");
  expect(app.texts()).toContain("sheet child A");
  expect(app.texts()).not.toContain("sheet child B");

  await app.press("label:Close probe sheet");
  await app.waitUntil(() => !app.shows("text:Probe sheet"));
});

test("dialog and confirm dialog expose their roles and close on Escape", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  // Dialog: role dialog, its accessible name the title; Escape dismisses it.
  await app.press("label:Open dialog");
  expect(app.accessibility("id:overlay-dialog")?.role).toBe("dialog");
  expect(app.accessibility("id:overlay-dialog")?.label).toBe("About Solid Glass");
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.shows("text:dialog closed"));
  expect(app.shows("text:About Solid Glass")).toBe(false);
  expect(app.texts()).toContain("dialog closed");

  // ConfirmDialog: role alertdialog, Escape reports a cancel and closes.
  await app.press("label:Delete note");
  expect(app.accessibility("id:overlay-confirm")?.role).toBe("alertdialog");
  expect(app.accessibility("id:overlay-confirm")?.label).toBe("Delete note?");
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.texts().includes("cancelled"));
  expect(app.texts()).toContain("cancelled");
  expect(app.shows("text:Delete note?")).toBe(false);
});

test("dropdown menu keyboard: arrows skip the disabled row, Enter chooses, Escape closes", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  await app.press("label:Open project menu");
  expect(app.shows("text:Rename")).toBe(true);
  expect(app.shows("text:Archive")).toBe(true);
  expect(app.accessibility("label:Archive")?.disabled).toBe(true);
  expect(app.accessibility("id:overlay-menu-trigger")?.role).toBe("button");
  // The open menu is a real menu with menuitem rows.
  expect(app.accessibility("role:menu")?.role).toBe("menu");
  expect(app.accessibility("role:menuitem[Archive]")?.disabled).toBe(true);

  // Down highlights Rename, another Down skips the disabled Archive and lands
  // on Duplicate; Enter runs it and closes the menu with the readout updated.
  await app.keyboard.press("down");
  await app.wait(60);
  await app.keyboard.press("down");
  await app.wait(60);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.texts().includes("duplicated"));
  expect(app.texts()).toContain("duplicated");
  await app.waitUntil(() => !app.shows("text:Rename"));
  expect(app.shows("text:Rename")).toBe(false);
  expect(app.texts()).toContain("menu closed");

  // Reopen and Escape closes without choosing anything.
  await app.press("label:Open project menu");
  await app.waitUntil(() => app.shows("text:Rename"));
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("text:Rename"));
  expect(app.shows("text:Rename")).toBe(false);
  expect(app.texts()).toContain("duplicated");
});

test("toast card exposes its accessible name and the viewport its dismiss control", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);
  expect(app.shows("text:Snapshot saved")).toBe(true);
  expect(app.accessibility("id:overlay-toast")?.label ?? "").toBe("Snapshot saved. App · just now");
  expect(app.accessibility("id:overlay-toast")?.label).toBe("Snapshot saved. App · just now");
  expect(app.accessibility("label:Undo")?.role).toBe("button");
});

test("a container-layer sheet keeps no desktop title-bar band inside a positioned canvas", async () => {
  // A real desktop title bar (44 pt with traffic lights) is mocked the way
  // sheet-native.test.tsx does; the container sheet lives inside the canvas,
  // not at the window edge, so its header keeps only the 20 pt body padding.
  const app = await open("./container-layer.fixture.tsx", {
    width: 900,
    height: 640,
    platform: "macos",
    reducedMotion: true,
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 77, right: 0 } } } as any,
  });
  await app.waitFor("id:container-state");
  await app.press("id:container-open-sheet");
  await app.waitFor("id:container-sheet");
  const canvas = app.layout("id:container-canvas");
  const title = app.layout("id:container-sheet >> text:Scoped sheet");
  expect(canvas && title).toBeTruthy();
  expect(title?.y).toBe((canvas?.y ?? 0) + 20);
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("id:container-sheet"));
});

test("a container-layer dialog, confirm and sheet render inside the positioned host, not the window layer", async () => {
  const app = await open("./overlays.fixture.tsx", VIEWPORT);

  // Dialog: role/name, bounded to the host canvas box, backdrop and close work.
  await app.press("label:Open scoped dialog");
  expect(app.shows("text:Scoped body")).toBe(true);
  expect(app.accessibility("id:overlay-scoped-dialog")?.role).toBe("dialog");
  expect(app.accessibility("id:overlay-scoped-dialog")?.label).toBe("Scoped dialog");
  const canvas = app.layout("id:overlay-canvas");
  const layer = app.layout("id:overlay-scoped-dialog");
  const panel = app.layout("id:overlay-scoped-dialog-panel");
  expect(canvas && layer && panel).toBeTruthy();
  // The layer fills the canvas box, and the panel sits centred inside it.
  expect(layer?.x).toBe(canvas?.x);
  expect(layer?.y).toBe(canvas?.y);
  expect(layer?.width).toBe(canvas?.width);
  expect(layer?.height).toBe(canvas?.height);
  expect((panel?.x ?? 0) >= (canvas?.x ?? 0)).toBe(true);
  expect((panel?.x ?? 0) + (panel?.width ?? 0) <= (canvas?.x ?? 0) + (canvas?.width ?? 0)).toBe(true);
  expect((panel?.y ?? 0) >= (canvas?.y ?? 0)).toBe(true);
  expect((panel?.y ?? 0) + (panel?.height ?? 0) <= (canvas?.y ?? 0) + (canvas?.height ?? 0)).toBe(true);
  // The backdrop fills the canvas box and a press on it closes the layer; the
  // close control and footer also report the controlled state. (Escape stays
  // with nsh's native modal layer and an open toast stack; the in-tree layer
  // has no modal scope, documented on `DialogProps.layer`.)
  const backdrop = app.layout("id:overlay-scoped-dialog-backdrop");
  expect(backdrop?.width).toBe(canvas?.width);
  expect(backdrop?.height).toBe(canvas?.height);
  await app.press("id:overlay-scoped-dialog-backdrop", { position: { x: 10, y: 10 } });
  await app.waitUntil(() => app.shows("text:scoped dialog=false confirm=false sheet=false"));
  expect(app.shows("text:Scoped body")).toBe(false);

  // Confirm: alertdialog, Cancel focused on open, backdrop press cancels.
  await app.press("label:Open scoped confirm");
  expect(app.accessibility("id:overlay-scoped-confirm")?.role).toBe("alertdialog");
  expect(app.accessibility("id:overlay-scoped-confirm")?.label).toBe("Scoped confirm?");
  await app.wait(20);
  await app.keyboard.press("space");
  await app.waitUntil(() => app.texts().includes("scoped cancelled"));
  expect(app.shows("text:Scoped confirm?")).toBe(false);

  // Sheet: dialog pane at the right edge of the canvas, close control works.
  await app.press("label:Open scoped sheet");
  expect(app.shows("text:Scoped sheet body")).toBe(true);
  expect(app.accessibility("id:overlay-scoped-sheet")?.role).toBe("dialog");
  expect(app.accessibility("id:overlay-scoped-sheet")?.label).toBe("Scoped sheet");
  const sheetPanel = app.layout("id:overlay-scoped-sheet-panel");
  expect(sheetPanel?.width).toBe(200);
  expect(sheetPanel?.height).toBe(canvas?.height);
  expect(sheetPanel?.x).toBe((canvas?.x ?? 0) + (canvas?.width ?? 0) - 200);
  await app.press("label:Close scoped sheet");
  await app.waitUntil(() => app.shows("text:scoped dialog=false confirm=false sheet=false"));
  expect(app.shows("text:Scoped sheet body")).toBe(false);
});

test("container-layer dialog/confirm/sheet land focus inside the canvas, close on Space and Escape, and stay inside the host", async () => {
  const app = await open("./container-layer.fixture.tsx", { width: 900, height: 640, platform: "macos", reducedMotion: true });
  await app.waitFor("id:container-state");
  const canvas = app.layout("id:container-canvas");
  expect(canvas).not.toBeNull();
  const inside = (panel: { x: number; y: number; width: number; height: number } | null) => {
    expect(panel).not.toBeNull();
    expect((panel?.x ?? -1) >= (canvas?.x ?? 0)).toBe(true);
    expect((panel?.x ?? 0) + (panel?.width ?? 0) <= (canvas?.x ?? 0) + (canvas?.width ?? 0)).toBe(true);
    expect((panel?.y ?? -1) >= (canvas?.y ?? 0)).toBe(true);
    expect((panel?.y ?? 0) + (panel?.height ?? 0) <= (canvas?.y ?? 0) + (canvas?.height ?? 0)).toBe(true);
  };

  // Dialog: opening lands focus on the header Close control, so Space closes
  // it immediately (the in-tree layer's own focus move, no native modal).
  await app.press("id:container-open-dialog");
  await app.waitFor("id:container-dialog");
  expect(app.accessibility("id:container-dialog")?.role).toBe("dialog");
  expect(app.accessibility("id:container-dialog")?.label).toBe("Scoped dialog");
  inside(app.layout("id:container-dialog-panel"));
  await app.wait(20);
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:dialog=false confirm=false sheet=false last=none"));
  expect(app.shows("id:container-dialog")).toBe(false);

  // Reopen and Escape closes through the layer's key binding.
  await app.press("id:container-open-dialog");
  await app.waitFor("id:container-dialog");
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.shows("text:dialog=false confirm=false sheet=false last=none"));
  expect(app.shows("id:container-dialog")).toBe(false);

  // Confirm: the alertdialog is inside the same canvas box (ConfirmDialog
  // forwards layer), Cancel takes focus on open, and one Tab reaches Confirm
  // (Space on it confirms) — no native window layer involved.
  await app.press("id:container-open-confirm");
  await app.waitFor("id:container-confirm");
  expect(app.accessibility("id:container-confirm")?.role).toBe("alertdialog");
  expect(app.accessibility("id:container-confirm")?.label).toBe("Scoped confirm?");
  inside(app.layout("id:container-confirm-panel"));
  await app.wait(20);
  await app.keyboard.press("tab");
  await app.wait(30);
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:dialog=false confirm=false sheet=false last=confirmed"));
  expect(app.shows("id:container-confirm")).toBe(false);

  // Sheet at the right edge of the canvas box; Close is focused on open (Space
  // closes) and Escape closes a reopened sheet too.
  await app.press("id:container-open-sheet");
  await app.waitFor("id:container-sheet");
  expect(app.accessibility("id:container-sheet")?.role).toBe("dialog");
  expect(app.accessibility("id:container-sheet")?.label).toBe("Scoped sheet");
  const panel = app.layout("id:container-sheet-panel");
  expect(panel?.width).toBe(220);
  expect(panel?.height).toBe(canvas?.height);
  expect(panel?.x).toBe((canvas?.x ?? 0) + (canvas?.width ?? 0) - 220);
  inside(panel);
  await app.wait(20);
  await app.keyboard.press("space");
  await app.waitUntil(() => !app.shows("id:container-sheet"));
  expect(app.shows("id:container-sheet")).toBe(false);
  await app.press("id:container-open-sheet");
  await app.waitFor("id:container-sheet");
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("id:container-sheet"));
  expect(app.shows("id:container-sheet")).toBe(false);
});

test("the overlays fixture lists the container path for AlertDialog", async () => {
  // The overlays fixture lists the same container path for AlertDialog.
  const alert = await open("./overlays.fixture.tsx", VIEWPORT);
  expect(alert.shows("id:overlay-scoped-confirm")).toBe(false);
  await alert.press("label:Open scoped confirm");
  expect(alert.accessibility("id:overlay-scoped-confirm")?.role).toBe("alertdialog");
  expect(alert.accessibility("id:overlay-scoped-confirm")?.label).toBe("Scoped confirm?");
});
