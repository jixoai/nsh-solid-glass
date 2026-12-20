// Covers: DataTable, Tree.
import { expect, open, test } from "nsh/test";

const fixture = "./data.fixture.tsx";
const viewport = { width: 900, height: 900, platform: "macos" as const, reducedMotion: true };
const has = (app: Awaited<ReturnType<typeof open>>, fragment: string) => app.texts().some((text) => text.includes(fragment));

test("data table: cells render, a row press selects and reports, headers and sorting report", async () => {
  const app = await open(fixture, viewport);

  expect(app.texts()).toContain("Alpha");
  expect(app.texts()).toContain("120");
  expect(app.texts()).toContain("Ready");
  expect(app.shows("text:sort:none:- selected:none rows:0 columns:0 changes:0")).toBe(true);

  const restingFill = app.viewStyle("role:row[Bravo 80 Queued]")?.backgroundColor ?? "";
  await app.press("text:Bravo");
  await app.waitUntil(() => has(app, "selected:1 rows:1 columns:0 changes:0"));
  expect(app.accessibility("role:row[Bravo 80 Queued]")?.selected).toBe(true);

  // The selected row wears the shared glass pane, not the resting fill.
  const selectedFill = app.viewStyle("role:row[Bravo 80 Queued]")?.backgroundColor ?? "";
  expect(selectedFill).not.toBe("");
  expect(selectedFill).not.toBe(restingFill);

  // A header press reports the column without sorting it.
  await app.press("id:data-table >> role:columnheader[Status]");
  await app.waitUntil(() => has(app, "columns:1"));
  expect(app.texts()).toContain("sort:none:- selected:none rows:1 columns:1 changes:0");

  // The sort control cycles ascending, descending, then cleared. The sort
  // indicator does not cap its chevrons in a parent opacity: its own opacity
  // stays at 1 so `selected:opacity-100` can make the active chevron full.
  expect(app.viewStyle("id:data-table >> id:sort:name")?.effectiveOpacity).toBe(1);
  await app.press("id:data-table >> id:sort:name");
  await app.waitUntil(() => has(app, "sort:name:ascending"));
  expect(app.texts()).toContain("sort:name:ascending selected:none rows:1 columns:1 changes:1");
  expect(app.viewStyle("id:data-table >> id:sort:name")?.effectiveOpacity).toBe(1);
  await app.press("id:data-table >> id:sort:name");
  await app.waitUntil(() => has(app, "sort:name:descending"));
  expect(app.texts()).toContain("sort:name:descending selected:none rows:1 columns:1 changes:2");
  expect(app.viewStyle("id:data-table >> id:sort:name")?.effectiveOpacity).toBe(1);
  await app.press("id:data-table >> id:sort:name");
  await app.waitUntil(() => has(app, "sort:none:- selected:none rows:1 columns:1 changes:3"));
  expect(app.texts()).toContain("sort:none:- selected:none rows:1 columns:1 changes:3");

  await app.press("id:data-table >> id:sort:size");
  await app.waitUntil(() => has(app, "sort:size:ascending"));
  expect(app.texts()).toContain("sort:size:ascending selected:none rows:1 columns:1 changes:4");
});

test("data table: an empty data set shows the app's empty slot", async () => {
  const app = await open(fixture, viewport);

  expect(app.shows("id:data-empty-state")).toBe(true);
  expect(app.shows("text:No releases")).toBe(true);
  expect(app.shows("text:Try another filter.")).toBe(true);
  expect(app.shows("id:data-empty")).toBe(true);
});

test("tree: a press expands and selects, children select, and collapsing hides them", async () => {
  const app = await open(fixture, viewport);

  expect(app.texts()).toContain("expanded:none selected:none actions:none");
  expect(app.shows("text:main.ts")).toBe(false);
  const restingFill = app.viewStyle("role:treeitem[src]")?.backgroundColor ?? "";

  await app.press("text:src");
  await app.waitUntil(() => has(app, "expanded:src selected:src"));
  expect(app.texts()).toContain("expanded:src selected:src actions:none");
  expect(app.shows("text:main.ts")).toBe(true);
  expect(app.shows("text:kit.ts")).toBe(true);

  // The selected row's fill is the layered glass pane, not its resting state.
  const selectedFill = app.viewStyle("role:treeitem[src]")?.backgroundColor ?? "";
  expect(selectedFill).not.toBe("");
  expect(selectedFill).not.toBe(restingFill);
  expect(app.accessibility("role:treeitem[src]")?.selected).toBe(true);

  await app.press("text:main.ts");
  await app.waitUntil(() => has(app, "selected:main"));
  expect(app.texts()).toContain("expanded:src selected:main actions:none");
  expect(app.accessibility("role:treeitem[main.ts]")?.selected).toBe(true);

  // A folder press selects it and collapses it; its children leave the tree.
  await app.press("text:src");
  await app.waitUntil(() => has(app, "expanded:none"));
  expect(app.texts()).toContain("expanded:none selected:src actions:none");
  expect(app.shows("text:main.ts")).toBe(false);
  expect(app.shows("text:README.md")).toBe(true);

  await app.press("text:README.md");
  await app.waitUntil(() => has(app, "selected:readme"));
  expect(app.texts()).toContain("expanded:none selected:readme actions:none");
});

test("tree: keyboard selection and disclosure still belong to nsh/base", async () => {
  const app = await open(fixture, viewport);

  await app.press("text:src");
  await app.waitUntil(() => has(app, "expanded:src selected:src"));
  await app.keyboard.press("down");
  await app.waitUntil(() => has(app, "selected:main"));
  expect(app.texts()).toContain("expanded:src selected:main actions:none");
  await app.keyboard.press("up");
  await app.waitUntil(() => has(app, "selected:src"));
  await app.keyboard.press("left");
  await app.waitUntil(() => has(app, "expanded:none"));
  expect(app.texts()).toContain("expanded:none selected:src actions:none");
});

test("data table token colors follow the light/dark theme", async () => {
  const app = await open(fixture, viewport);
  const root0 = app.viewStyle("id:data-table");
  const header0 = app.spanStyle("text:Size >> nth=0").color;
  expect(root0).not.toBeNull();
  expect(header0).toBeDefined();

  await app.press("label:Toggle scheme");
  await app.wait(120);
  const root1 = app.viewStyle("id:data-table");
  const header1 = app.spanStyle("text:Size >> nth=0").color;
  expect(root1?.backgroundColor).not.toBe(root0?.backgroundColor);
  expect(header1).not.toBe(header0);
});
