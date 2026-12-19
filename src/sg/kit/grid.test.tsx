import { expect, open, test } from "nsh/test";

// TileGrid is geometry: every assertion compares the metrics the component
// reported with where the runtime actually laid the cells out, plus the
// behavior of the overlay and the constrained viewport.

const fixture = "./grid.fixture.tsx";

test("tile grid: auto columns follow the measured width and report deterministic metrics", async () => {
  const app = await open(fixture, { width: 900, height: 2000 });
  expect(app.shows("text:auto cols:4 rows:2 height:226")).toBe(true);
  // The overlay receives the same column count and first rect.
  expect(app.shows("text:overlay cols:4 a0:8,8")).toBe(true);
  expect(app.accessibility("id:auto-grid")?.role).toBe("grid");

  await app.setViewport(500, 2000);
  await app.wait(60);
  expect(app.shows("text:auto cols:2 rows:4 height:446")).toBe(true);

  await app.setViewport(360, 2000);
  await app.wait(60);
  expect(app.shows("text:auto cols:1 rows:7 height:776")).toBe(true);

  await app.setViewport(900, 2000);
  await app.wait(60);
  expect(app.shows("text:auto cols:4 rows:2 height:226")).toBe(true);
});

test("tile grid: column and row spans place cells at exact rects", async () => {
  const app = await open(fixture, { width: 900, height: 2000 });

  expect(app.shows("text:span cols:2 rows:3 cell:0 overlay:0")).toBe(true);
  expect(app.shows("text:a:0,0,640,80 b:0,90,315,170")).toBe(true);
  expect(app.shows("text:overlay a:0,0,640,80")).toBe(true);
  expect(app.shows("text:c · selected")).toBe(true);
  expect(app.shows("text:d disabled")).toBe(true);

  // The overlay marker and the cell sit at the same page coordinates.
  const cell = app.layout("id:span-grid-cell-a");
  const marker = app.layout("id:span-overlay-marker");
  expect(Boolean(cell && marker)).toBe(true);
  expect(marker?.x).toBe(cell?.x);
  expect(marker?.y).toBe(cell?.y);
});

test("tile grid: a non-interactive overlay lets cells take the press", async () => {
  const app = await open(fixture, { width: 900, height: 2000 });

  // The overlay button covers cell a; with pointerEvents none the press
  // reaches the cell beneath it.
  await app.press("id:span-overlay-press");
  expect(app.shows("text:span cols:2 rows:3 cell:1 overlay:0")).toBe(true);

  // The interactive overlay takes the same press instead.
  await app.press("id:interactive-overlay-press");
  expect(app.shows("text:interactive overlay:1 cols:2")).toBe(true);
});

test("tile grid: a constrained height scrolls inside and the overlay scrolls with the cells", async () => {
  const app = await open(fixture, { width: 900, height: 2000 });

  expect(app.shows("text:constrained cols:2 rows:3 height:260")).toBe(true);
  const grid = app.layout("id:constrained-grid");
  expect(grid?.height).toBe(140);
  const last = app.layout("id:constrained-grid-cell-c5");
  expect(last?.clipped).toBe(true);

  await app.scroll("id:constrained-grid", 200);
  const scrolled = app.layout("id:constrained-grid-cell-c5");
  expect(scrolled?.clipped).toBe(false);
});

test("tile grid: an empty list has no rows and zero height", async () => {
  const app = await open(fixture, { width: 900, height: 2000 });

  expect(app.shows("text:empty cols:3 rows:0 height:0")).toBe(true);
  const grid = app.layout("id:empty-grid");
  expect((grid?.height ?? 1) <= 1).toBe(true);
});
