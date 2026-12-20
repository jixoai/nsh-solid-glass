// The date kit's contract, driven through the live gallery: a real day press,
// real arrow keys, a real popup and a real time segment. Every assertion reads
// the app, never a style object.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 1100, height: 900, platform: "macos" as const, reducedMotion: false };

test("a Calendar picks a day, keeps its navigation labels and moves with the keyboard", async () => {
  const app = await open("./date.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Calendar: 2026-12-10")).toBe(true);
  expect(app.shows("label:Previous month")).toBe(true);
  expect(app.shows("label:Next month")).toBe(true);

  // The kit's calendar is a continuous-corner panel, not the headless base.
  const surface = app.viewStyle("id:calendar");
  expect(surface?.backgroundColor).toBeDefined();
  expect(surface?.cornerRadii).toEqual([14, 14, 14, 14]);

  // Four header stops (Previous, the month toggle, the year toggle, Next), then
  // the day grid lands on the value's day. Right moves one day; Enter picks it.
  for (let index = 0; index < 5; index++) await app.keyboard.press("tab");
  await app.keyboard.press("right");
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.texts().includes("Calendar: 2026-12-11"));
  expect(app.texts()).toContain("Calendar: 2026-12-11");

  await app.press("role:button[2026-12-12]");
  await app.waitUntil(() => app.texts().includes("Calendar: 2026-12-12"));
  expect(app.texts()).toContain("Calendar: 2026-12-12");
  expect(app.accessibility("role:button[2026-12-12]")?.selected).toBe(true);
  // The selected day wears the theme's one clear-glass state, in a pill.
  expect(app.viewStyle("id:calendar-cell-2026-12-12")?.backgroundColor).toBeDefined();
  expect(app.viewStyle("id:calendar-cell-2026-12-12")?.cornerRadii).toEqual([999, 999, 999, 999]);
});

test("a DatePicker opens on its trigger, picks a day and closes", async () => {
  const app = await open("./date.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Picked: 2031-06-10")).toBe(true);
  expect(app.shows("id:datepicker-trigger")).toBe(true);
  expect(app.shows("role:button[2031-06-15]")).toBe(false);

  const trigger = app.viewStyle("id:datepicker-trigger");
  expect(trigger?.backgroundColor).toBeDefined();
  expect(trigger?.cornerRadii).toEqual([11, 11, 11, 11]);

  await app.press("id:datepicker-trigger");
  await app.waitFor("role:button[2031-06-15]");
  expect(app.shows("role:button[2031-06-15]")).toBe(true);
  expect(app.shows("text:Picker: open")).toBe(true);

  await app.press("role:button[2031-06-15]");
  await app.waitUntil(() => !app.shows("role:button[2031-06-15]"));
  await app.waitUntil(() => app.texts().includes("Picked: 2031-06-15"));

  expect(app.texts()).toContain("Picked: 2031-06-15");
  expect(app.shows("text:2031-06-15")).toBe(true);
  expect(app.shows("role:button[2031-06-15]")).toBe(false);
  expect(app.shows("text:Picker: closed")).toBe(true);
  expect(app.shows("id:datepicker-trigger")).toBe(true);
});

test("a TimeField edits the hour and the minute with the arrow keys", async () => {
  const app = await open("./date.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Time: 09:30")).toBe(true);

  const field = app.viewStyle("id:time");
  expect(field?.backgroundColor).toBeDefined();
  expect(field?.cornerRadii).toEqual([11, 11, 11, 11]);

  await app.press("text:09");
  await app.keyboard.press("up");
  await app.waitUntil(() => app.texts().includes("Time: 10:30"));
  expect(app.texts()).toContain("Time: 10:30");

  await app.keyboard.press("right");
  await app.keyboard.press("up");
  await app.waitUntil(() => app.texts().includes("Time: 10:31"));
  expect(app.texts()).toContain("Time: 10:31");
});

test("Calendar disabledMatcher follows its signal after mount", async () => {
  const app = await open("./date.fixture.tsx", VIEWPORT);
  expect(app.accessibility("role:button[2026-12-12]")?.disabled).not.toBe(true);
  await app.press("label:Toggle blocked date");
  expect(app.accessibility("role:button[2026-12-12]")?.disabled).toBe(true);
  await app.press("label:Toggle blocked date");
  expect(app.accessibility("role:button[2026-12-12]")?.disabled).not.toBe(true);
});
