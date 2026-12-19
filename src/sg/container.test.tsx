import { expect, open, test } from "nsh/test";

// The primitive answers the container's own width: one window, two containers,
// two layouts. A window-based breakpoint could not tell these apart.
test("a measured container adapts independently of the window", async () => {
  const app = await open("./container.fixture.tsx", { width: 1000, height: 600 });

  const narrow = app.layout("id:probe-narrow");
  const wide = app.layout("id:probe-wide");
  expect(narrow?.width).toBe(240);
  expect(wide?.width).toBeGreaterThan(500);

  const narrowA = app.layout("id:probe-narrow-a");
  const narrowB = app.layout("id:probe-narrow-b");
  const wideA = app.layout("id:probe-wide-a");
  const wideB = app.layout("id:probe-wide-b");
  expect(narrowA).not.toBeNull();
  expect(narrowB).not.toBeNull();
  expect(wideA).not.toBeNull();
  expect(wideB).not.toBeNull();

  // Narrow: the second child wraps under the first (same x, lower y).
  expect(narrowB!.x).toBe(narrowA!.x);
  expect(narrowB!.y).toBeGreaterThan(narrowA!.y);
  // Wide: the two sit on one row.
  expect(wideB!.x).toBeGreaterThan(wideA!.x);
  expect(wideB!.y).toBe(wideA!.y);

  expect(app.texts()).toContain("narrow");
  expect(app.texts()).toContain("wide");
});

test("the same probe follows a container resized by the window", async () => {
  const app = await open("./container.fixture.tsx", { width: 1000, height: 600 });
  const before = app.layout("id:probe-wide");
  expect(before?.width).toBeGreaterThan(500);

  // The fixture's outer row is 900 wide; a narrower window shrinks the flex
  // slot, so the probe must re-read its own width and take the compact shape.
  await app.setViewport(300, 600);
  const after = app.layout("id:probe-wide");
  expect(after?.width).toBeLessThan(320);
  const a = app.layout("id:probe-wide-a");
  const b = app.layout("id:probe-wide-b");
  expect(a).not.toBeNull();
  expect(b).not.toBeNull();
  expect(b!.x).toBe(a!.x);
  expect(b!.y).toBeGreaterThan(a!.y);
});
