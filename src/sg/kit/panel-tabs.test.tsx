import { expect, open, test } from "nsh/test";

// PanelTabs is a real tab list with add/close, a dirty marker, orientation,
// overflow scrolling and independently mounted panels. Every assertion drives
// the actual control: presses, keyboard steps and the runtime's layout tree.

const fixture = "./panel-tabs.fixture.tsx";

test("panel tabs: the strip starts horizontal and the toggle turns it vertical", async () => {
  const app = await open(fixture, { width: 900, height: 900 });

  expect(app.shows("text:Active: overview · horizontal")).toBe(true);
  const first = app.layout("id:main-tab-overview");
  const second = app.layout("id:main-tab-notes");
  expect(Boolean(first && second)).toBe(true);
  expect((second?.x ?? 0) > (first?.x ?? 0)).toBe(true);
  expect((second?.y ?? 0) === (first?.y ?? 0)).toBe(true);

  await app.press("id:main-orientation");
  expect(app.shows("text:Active: overview · vertical")).toBe(true);
  const verticalFirst = app.layout("id:main-tab-overview");
  const verticalSecond = app.layout("id:main-tab-notes");
  expect((verticalSecond?.y ?? 0) > (verticalFirst?.y ?? 0)).toBe(true);
});

test("panel tabs: add selects a new tab and close leaves the other selection alone", async () => {
  const app = await open(fixture, { width: 900, height: 900 });

  await app.press("id:main-close-notes");
  expect(app.shows("text:Active: overview · horizontal")).toBe(true);
  expect(app.shows("id:main-tab-notes")).toBe(false);

  await app.press("id:main-add");
  expect(app.shows("text:Active: new-1 · horizontal")).toBe(true);
  expect(app.accessibility("id:main-tab-new-1")?.selected).toBe(true);
  expect(app.shows("text:Panel 1 count: 0")).toBe(true);

  await app.press("id:main-close-new-1");
  expect(app.shows("text:Active: locked · horizontal")).toBe(true);
});

test("panel tabs: a dirty tab is named as modified and keeps its dot", async () => {
  const app = await open(fixture, { width: 900, height: 900 });

  expect(app.accessibility("id:main-tab-notes")?.label).toBe("Notes, modified");
  expect(app.shows("id:main-dirty-notes")).toBe(true);
  expect(app.shows("id:main-dirty-overview")).toBe(false);
});

test("panel tabs: hidden panels keep their state and leave the accessibility tree", async () => {
  const app = await open(fixture, { width: 900, height: 900 });

  await app.press("Bump Overview");
  expect(app.shows("text:Overview count: 1")).toBe(true);

  await app.press("id:main-tab-chat");
  expect(app.shows("text:Chat count: 0")).toBe(true);
  expect(app.shows("text:Overview count: 1")).toBe(false);
  expect(app.accessibility("id:main-panel-overview")).toBe(null);

  await app.press("id:main-tab-overview");
  expect(app.shows("text:Overview count: 1")).toBe(true);

  // keepMounted=false unmounts: the transient panel starts from zero again.
  await app.press("Bump One");
  expect(app.shows("text:One count: 1")).toBe(true);
  await app.press("id:transient-tab-two");
  await app.press("id:transient-tab-one");
  expect(app.shows("text:One count: 0")).toBe(true);
});

test("panel tabs: arrow keys, Home and End move selection with the runtime tab list", async () => {
  const app = await open("./panel-tabs-keyboard.fixture.tsx", { platform: "macos", width: 900, height: 700 });

  await app.keyboard.press("tab");
  await app.keyboard.press("right");
  expect(app.shows("text:Keyboard: beta")).toBe(true);
  await app.keyboard.press("end");
  expect(app.shows("text:Keyboard: gamma")).toBe(true);
  await app.keyboard.press("left");
  expect(app.shows("text:Keyboard: beta")).toBe(true);
  await app.keyboard.press("home");
  expect(app.shows("text:Keyboard: alpha")).toBe(true);
  await app.keyboard.press("space");
  expect(app.shows("text:Keyboard: alpha")).toBe(true);
});

test("panel tabs: close is a focusable button", async () => {
  // Close: the list is the first stop, the selected tab's close button the next.
  const closing = await open("./panel-tabs-actions.fixture.tsx", { platform: "macos", width: 900, height: 700 });
  await closing.keyboard.press("tab");
  await closing.keyboard.press("tab");
  await closing.keyboard.press("enter");
  expect(closing.shows("text:Actions: beta · horizontal")).toBe(true);
  expect(closing.shows("id:actions-tab-alpha")).toBe(false);
});

test("panel tabs: add is a focusable button", async () => {
  // Add: after the two close buttons, the add button appends and selects.
  const adding = await open("./panel-tabs-actions.fixture.tsx", { platform: "macos", width: 900, height: 700 });
  for (let index = 0; index < 4; index += 1) await adding.keyboard.press("tab");
  await adding.keyboard.press("space");
  expect(adding.shows("text:Actions: new-1 · horizontal")).toBe(true);
});

test("panel tabs: orientation is a focusable button", async () => {
  // Orientation: the toggle is the next stop after add.
  const turning = await open("./panel-tabs-actions.fixture.tsx", { platform: "macos", width: 900, height: 700 });
  for (let index = 0; index < 5; index += 1) await turning.keyboard.press("tab");
  await turning.keyboard.press("enter");
  expect(turning.shows("text:Actions: alpha · vertical")).toBe(true);
});

test("panel tabs: the selected tab scrolls into view when the strip overflows", async () => {
  const app = await open("./panel-tabs-overflow.fixture.tsx", { platform: "macos", width: 900, height: 900 });

  const lastBefore = app.layout("id:overflow-tab-o11");
  expect(lastBefore?.clipped).toBe(true);

  await app.keyboard.press("tab");
  await app.keyboard.press("end");
  await app.wait(400);
  expect(app.shows("text:Overflow: o11 · horizontal")).toBe(true);
  const lastAfter = app.layout("id:overflow-tab-o11");
  expect(lastAfter?.clipped).toBe(false);
  const strip = app.layout("id:overflow-strip");
  expect((lastAfter?.x ?? 0) >= (strip?.x ?? 0)).toBe(true);
  expect((lastAfter?.x ?? 0) + (lastAfter?.width ?? 0) <= (strip?.x ?? 0) + (strip?.width ?? 0) + 1).toBe(true);
});

test("panel tabs: a vertical overflowing strip also reveals the last tab", async () => {
  const app = await open("./panel-tabs-vertical.fixture.tsx", { platform: "macos", width: 900, height: 900 });

  expect(app.shows("text:Overflow: o0 · vertical")).toBe(true);
  const lastBefore = app.layout("id:overflow-tab-o11");
  expect(lastBefore?.clipped).toBe(true);

  await app.keyboard.press("tab");
  await app.keyboard.press("end");
  await app.wait(400);
  expect(app.shows("text:Overflow: o11 · vertical")).toBe(true);
  const lastAfter = app.layout("id:overflow-tab-o11");
  expect(lastAfter?.clipped).toBe(false);
});
