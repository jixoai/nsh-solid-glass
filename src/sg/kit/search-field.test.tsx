// The SearchField contract, driven through the live fixture: roles, typing,
// submit, the conditional clear control, Escape clearing, disabled/loading
// and the custom labels/role/size props.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 1000, height: 1600, platform: "macos" as const };

test("SearchField: a searchbox with a leading mark, typing and submit", async () => {
  const app = await open("./search-field.fixture.tsx", VIEWPORT);

  const acc = app.accessibility("id:search-controlled");
  expect(acc?.role).toBe("search");
  expect(acc?.label).toBe("Search files");
  expect(acc?.busy).toBe(false);
  expect(app.value("id:search-controlled")).toBe("");
  // No clear control while the query is empty.
  expect(app.shows("id:search-controlled-clear")).toBe(false);

  await app.type("id:search-controlled", "report");
  await app.waitUntil(() => app.shows("text:Query: report"));
  expect(app.shows("text:Events: change:report")).toBe(true);
  expect(app.accessibility("id:search-controlled-clear")?.label).toBe("Clear search");
  expect(app.accessibility("id:search-controlled-clear")?.role).toBe("button");

  // Return submits the query and keeps the focus in the field.
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Submitted: report"));
  expect(app.shows("text:Submitted: report")).toBe(true);
  expect(app.shows("text:Focus: focused")).toBe(true);
});

test("SearchField: the clear control empties the query and restores focus", async () => {
  const app = await open("./search-field.fixture.tsx", VIEWPORT);

  await app.type("id:search-controlled", "abc");
  await app.waitUntil(() => app.shows("text:Query: abc"));
  expect(app.shows("id:search-controlled-clear")).toBe(true);

  await app.press("id:search-controlled-clear");
  await app.waitUntil(() => app.shows("text:Query: empty"));
  expect(app.value("id:search-controlled")).toBe("");
  expect(app.shows("id:search-controlled-clear")).toBe(false);
  // The clear button is keyboard reachable (role=button) and gives focus back.
  expect(app.shows("text:Focus: focused")).toBe(true);

  // Typing continues after clearing.
  await app.type("id:search-controlled", "z");
  await app.waitUntil(() => app.shows("text:Query: z"));
  expect(app.value("id:search-controlled")).toBe("z");
});

test("SearchField: Escape clears a non-empty focused query", async () => {
  const app = await open("./search-field.fixture.tsx", VIEWPORT);

  await app.type("id:search-controlled", "draft");
  await app.waitUntil(() => app.shows("text:Query: draft"));
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.shows("text:Query: empty"));
  expect(app.value("id:search-controlled")).toBe("");
  expect(app.shows("id:search-controlled-clear")).toBe(false);
  await app.waitUntil(() => app.shows("text:Focus: focused"));
  expect(app.shows("text:Focus: focused")).toBe(true);

  // Escape on an empty query binds nothing (it does not clear or re-report).
  await app.keyboard.press("escape");
  await app.wait(40);
  expect(app.shows("text:Query: empty")).toBe(true);
  expect(app.shows("text:Events: change:")).toBe(true);
});

test("SearchField: uncontrolled defaultValue, disabled and loading report honestly", async () => {
  const app = await open("./search-field.fixture.tsx", VIEWPORT);

  // Uncontrolled starts at defaultValue and reports edits; its clear control
  // clears it back to empty.
  expect(app.value("id:search-uncontrolled")).toBe("logs");
  expect(app.accessibility("id:search-uncontrolled")?.label).toBe("Filter events");
  await app.type("id:search-uncontrolled", "!");
  await app.waitUntil(() => app.shows("text:Uncontrolled: logs!"));
  await app.press("id:search-uncontrolled-clear");
  await app.waitUntil(() => app.shows("text:Uncontrolled: empty"));
  expect(app.value("id:search-uncontrolled")).toBe("");

  // The disabled field refuses typing and shows no clear control.
  expect(app.accessibility("id:search-disabled")?.disabled).toBe(true);
  expect(app.enabled("id:search-disabled")).toBe(false);
  expect(app.shows("id:search-disabled-clear")).toBe(false);
  await app.wait(40);

  // Loading shows a busy state and a spinner; the clear control stays usable.
  expect(app.accessibility("id:search-loading")?.busy).toBe(true);
  expect(app.shows("id:search-loading-spinner")).toBe(true);
  expect(app.accessibility("id:search-loading-spinner")?.role).toBe("progressbar");
  expect(app.accessibility("id:search-loading-spinner")?.label).toBe("Searching");
  expect(app.shows("id:search-loading-clear")).toBe(true);
  expect((app.viewStyle("id:search-disabled-field")?.effectiveOpacity ?? 1) < 1).toBe(true);

  // The custom field: textbox role, small height, prop-driven labels and
  // clearable=false keeps the clear control and Escape off.
  expect(app.accessibility("id:search-custom")?.role).toBe("textbox");
  expect(app.layout("id:search-custom-field")?.height).toBe(30);
  await app.type("id:search-custom", "abc");
  await app.wait(40);
  expect(app.shows("id:search-custom-clear")).toBe(false);
  await app.keyboard.press("escape");
  await app.wait(40);
  expect(app.value("id:search-custom")).toBe("abc");
});

test("SearchField: empty field has no trailing slot and 36 pt md frame with the control radius", async () => {
  const app = await open("./search-field.fixture.tsx", VIEWPORT);

  expect(app.layout("id:search-empty-field")?.height).toBe(36);
  expect(app.viewStyle("id:search-empty-field")?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(app.shows("id:search-empty-trailing")).toBe(false);
  expect(app.shows("id:search-empty-clear")).toBe(false);
  expect(app.accessibility("id:search-empty")?.label).toBe("Nothing typed");

  // An empty-string or whitespace-only placeholder is treated as absent: the
  // field still names itself "Search" instead of carrying an empty name.
  expect(app.accessibility("id:search-empty-placeholder")?.label).toBe("Search");
  expect(app.accessibility("id:search-blank-placeholder")?.label).toBe("Search");

  // A blank label falls through to a non-empty placeholder (the precedence
  // path), and a non-empty label/placeholder is trimmed before it is used.
  expect(app.accessibility("id:search-blank-label")?.label).toBe("Filter rows");
  expect(app.accessibility("id:search-padded-label")?.label).toBe("Search files");
  expect(app.accessibility("id:search-padded-placeholder")?.label).toBe("Find");
});
