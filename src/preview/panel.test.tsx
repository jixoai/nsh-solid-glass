// Live interaction tests for the panel inside the real app. They open the app,
// navigate to the preview page through the rail, and press the rendered
// controls; a static specimen would fail the readouts that follow each press.
import { expect, open, test } from "nsh/test";

test("panel: the rail reaches the preview page and the Button counts presses", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  expect(app.texts()).toContain("Overview");
  await app.press("Components Preview");
  expect(app.texts()).toContain("Presses: 0");
  await app.press("Install component");
  expect(app.texts()).toContain("Presses: 1");
  await app.press("Install component");
  expect(app.texts()).toContain("Presses: 2");
});

test("panel: switch and checkbox own their values", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await app.press("Components Preview");
  await app.press("Switch");
  expect(app.texts()).toContain("Off · press to turn it on");
  await app.press("role:switch[Wi-Fi]");
  expect(app.texts()).toContain("On · press to turn it off");
  await app.press("Checkbox");
  await app.press("role:checkbox[Send release notes]");
  expect(app.texts()).toContain("Checked · a press clears it");
});

test("panel: unsupported states explain themselves instead of rendering", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await app.press("Components Preview");
  await app.press("Button");
  await app.press("role:combobox[State]");
  await app.press("error · unsupported");
  expect(app.texts()).toContain("This state has no preview");
});

test("panel: dialog, tabs, progress and toast respond", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await app.press("Components Preview");

  await app.press("Dialog");
  await app.press("Delete workspace…");
  expect(app.texts()).toContain("The workspace and its local history are removed. This cannot be undone.");
  await app.press("Cancel");
  expect(app.texts()).toContain("Closed · press the trigger");

  await app.press("Tabs");
  await app.press("Activity");
  expect(app.texts()).toContain("Selected: Activity");

  await app.press("Progress");
  await app.press("Advance");
  expect(app.texts()).toContain("51%");

  await app.press("Toast");
  await app.press("Show a toast");
  expect(app.texts()).toContain("2 in the stack · up to 3");
});

test("panel: the theme toggle re-reads tokens for live styles", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900, colorScheme: "dark" });
  await app.press("Components Preview");
  const darkButton = app.viewStyle("id:preview-button");
  expect(Boolean(darkButton)).toBe(true);

  await app.press("Toggle preview theme");
  await app.wait(400);
  expect(app.texts()).toContain("light");
  const lightButton = app.viewStyle("id:preview-button");
  expect(Boolean(lightButton)).toBe(true);
  expect(lightButton?.backgroundColor === darkButton?.backgroundColor).toBe(false);

  // The Popover trigger's material is built by the app, not the runtime: it
  // must follow the same live change and come back when the theme returns.
  await app.press("Popover");
  await app.wait(150);
  const lightPopover = app.viewStyle("id:preview-popover-trigger");
  expect(Boolean(lightPopover)).toBe(true);
  await app.press("Toggle preview theme");
  await app.wait(400);
  const darkPopover = app.viewStyle("id:preview-popover-trigger");
  expect(Boolean(darkPopover)).toBe(true);
  expect(darkPopover?.backgroundColor === lightPopover?.backgroundColor).toBe(false);
  await app.press("Toggle preview theme");
  await app.wait(400);
  const lightPopoverAgain = app.viewStyle("id:preview-popover-trigger");
  expect(lightPopoverAgain?.backgroundColor).toBe(lightPopover?.backgroundColor);
});
