// Batch 3 demo primitive replacements: the hand-drawn icon actions in the
// Showcase pages and the Overlays toast now come from the Solid Glass kit
// (`IconButton`), so they are real buttons with the same accessible names,
// the same press behaviour and a stable 30 pt toolbar box in the Store header.

import { expect, open, test } from "nsh/test";

const APP = "../../App.tsx";
const VIEWPORT = { width: 1280, height: 900 };

test("the Store header actions are kit IconButtons with the same names", async () => {
  const app = await open(APP, VIEWPORT);
  await app.press("id:sg-shell-rail >> label:Showcase · Store");

  const downloads = app.accessibility("label:Downloads");
  const settings = app.accessibility("label:Settings");
  expect(downloads?.role).toBe("button");
  expect(settings?.role).toBe("button");

  // The toolbar box stays the 30 pt square the hand-drawn control used.
  const box = app.layout("label:Downloads");
  expect(box?.width).toBe(30);
  expect(box?.height).toBe(30);

  // Every card's more-actions control is a real button too.
  expect(app.shows("role:button[More actions]")).toBe(true);
  expect(app.layout("label:More actions >> nth=0")).not.toBeNull();
});

test("the Store install toast closes through its kit IconButton", async () => {
  const app = await open(APP, VIEWPORT);
  await app.press("id:sg-shell-rail >> label:Showcase · Store");

  expect(app.shows("label:Close")).toBe(false);
  await app.press("label:Install >> nth=0");
  expect(app.texts()).toContain("Installing Demo Tool 0.1.0");
  expect(app.accessibility("label:Close")?.role).toBe("button");

  await app.press("label:Close");
  expect(app.texts()).not.toContain("Installing Demo Tool 0.1.0");
  expect(app.shows("label:Close")).toBe(false);
});

test("the Downloads retry toast closes through its kit IconButton", async () => {
  const app = await open(APP, { ...VIEWPORT, clock: {} });
  await app.press("id:sg-shell-rail >> label:Showcase · Downloads");

  await app.press("label:Retry");
  await app.clock?.runFor(1500);
  expect(app.texts()).toContain("Failing Tool retried successfully");
  expect(app.accessibility("label:Close")?.role).toBe("button");

  await app.press("label:Close");
  expect(app.texts()).not.toContain("Failing Tool retried successfully");
});

test("the Overlays toast dismiss is a kit IconButton that removes one toast", async () => {
  const app = await open(APP, VIEWPORT);
  await app.press("id:sg-shell-rail >> label:Overlays");

  expect(app.texts()).toContain("2 in the stack · up to 3");
  const dismiss = app.accessibility("label:Dismiss Snapshot saved");
  expect(dismiss?.role).toBe("button");

  await app.press("label:Dismiss Snapshot saved");
  expect(app.texts()).toContain("1 in the stack · up to 3");
  expect(app.shows("label:Dismiss Snapshot saved")).toBe(false);
  expect(app.shows("label:Dismiss Update ready")).toBe(true);
});
