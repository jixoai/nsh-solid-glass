// The base kit's contract, driven through the live gallery: real presses, real
// typing, a real popup. Every assertion reads the app, never a style object.

import { expect, open, test } from "nsh/test";

test("actions press, count and report a running build", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 1700 });

  expect(app.shows("label:Save")).toBe(true);
  expect(app.shows("label:Refresh")).toBe(true);
  expect(app.shows("label:Docs")).toBe(true);

  await app.press("label:Save");
  await app.press("label:Save");
  await app.press("label:Refresh");

  expect(app.shows("text:Pressed 3")).toBe(true);

  await app.press("label:Start build");

  expect(app.shows("label:Building")).toBe(true);
  expect(app.accessibility("label:Building")?.busy).toBe(true);
});

test("fields type, open a select and filter a combobox", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 1700 });

  await app.type("id:project-input", "Solid Glass");
  expect(app.value("id:project-input")).toBe("Solid Glass");
  expect(app.shows("text:Name: Solid Glass")).toBe(true);

  await app.type("id:notes-input", "Ship the kit");
  expect(app.value("id:notes-input")).toBe("Ship the kit");
  expect(app.shows("text:Notes: Ship the kit")).toBe(true);

  await app.press("id:region-trigger");
  expect(app.shows("text:Europe")).toBe(true);
  await app.press("text:Europe");
  expect(app.shows("text:Region: eu")).toBe(true);

  await app.type("id:tags-input", "des");
  await app.press("text:Design");
  expect(app.shows("text:Tags: design")).toBe(true);
});

test("selection controls toggle and keep one chosen view", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 1700 });

  expect(app.accessibility("label:Notifications")?.checked).toBe("true");
  await app.press("label:Notifications");
  expect(app.accessibility("label:Notifications")?.checked).toBe("false");

  expect(app.accessibility("label:Pin build")?.checked).toBe("false");
  await app.press("label:Pin build");
  expect(app.accessibility("label:Pin build")?.checked).toBe("true");

  expect(app.accessibility("label:Weekly")?.checked).toBe("true");
  await app.press("label:Daily");
  expect(app.accessibility("label:Daily")?.checked).toBe("true");
  expect(app.accessibility("label:Weekly")?.checked).toBe("false");

  expect(app.shows("text:View: list")).toBe(true);
  await app.press("label:Grid");
  expect(app.shows("text:View: grid")).toBe(true);
});

test("display pieces show their copy, initials and count", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 1700 });

  expect(app.shows("text:Draft")).toBe(true);
  expect(app.shows("text:Healthy")).toBe(true);
  expect(app.shows("text:Blocked")).toBe(true);
  expect(app.shows("text:Deployment failed")).toBe(true);
  expect(app.shows("text:No projects")).toBe(true);
  expect(app.shows("text:Advanced")).toBe(true);
  expect(app.shows("text:AL")).toBe(true);
  expect(app.shows("text:+5")).toBe(true);
  expect(app.shows("label:Loading preview")).toBe(true);

  await app.press("label:Retry");
  expect(app.shows("text:Retries: 1")).toBe(true);
});

test("a table row presses and marks itself selected", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 1700 });

  expect(app.shows("text:Row: none")).toBe(true);
  await app.press("label:Alpha row");

  expect(app.shows("text:Row: Alpha")).toBe(true);
  expect(app.accessibility("label:Alpha row")?.selected).toBe(true);
});

test("a button and a card wear a material with continuous-corner radii", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 1700 });

  const button = app.viewStyle("label:Save");
  expect(button?.backgroundColor).toBeDefined();
  expect(button?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(button?.boxShadow?.length).toBeGreaterThan(0);

  const card = app.viewStyle("id:card");
  expect(card?.backgroundColor).toBeDefined();
  expect(card?.cornerRadii).toEqual([14, 14, 14, 14]);
});
