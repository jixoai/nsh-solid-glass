// The effects kit's contract, driven through the live fixture: the shader and
// canvases mount, the counter and the copy resolve, the spotlight takes a
// pointer, and the whole set unmounts without leaving work behind.

import { expect, open, test } from "nsh/test";

test("all six effects mount and keep their surfaces", async () => {
  const app = await open("./effects.fixture.tsx", { width: 820, height: 1150, platform: "web", clock: {} });

  expect(app.shows("id:aurora")).toBe(true);
  expect(app.shows("id:particles")).toBe(true);
  expect(app.shows("id:border-beam")).toBe(true);
  expect(app.shows("text:Beam frame")).toBe(true);
  expect(app.shows("id:count-up")).toBe(true);
  expect(app.texts().some((text) => text.includes("Glass"))).toBe(true);
  expect(app.shows("id:spotlight")).toBe(true);
  expect(app.shows("text:Spotlight content")).toBe(true);

  // A desktop pointer over the card is handled, not thrown.
  await app.hover("id:spotlight");
  expect(app.shows("text:Spotlight content")).toBe(true);
});

test("CountUp tweens to its value and lands at once under reduced motion", async () => {
  const app = await open("./effects.fixture.tsx", { width: 820, height: 1150, clock: {} });

  expect(app.accessibility("id:count-up")?.label).toBe("120 units");

  await app.press("label:Set count");
  await app.wait(400);
  expect(app.accessibility("id:count-up")?.label).toBe("1,240 units");

  // A dependency change mid-tween (duration) restarts from the current value
  // and still lands on the target instead of freezing midway.
  await app.press("label:Reset count");
  await app.press("label:Set count");
  await app.wait(100);
  await app.press("label:Slow tween");
  await app.wait(800);
  expect(app.accessibility("id:count-up")?.label).toBe("1,240 units");

  const still = await open("./effects.fixture.tsx", { width: 820, height: 1150, reducedMotion: true, clock: {} });
  expect(still.accessibility("id:count-up")?.label).toBe("120 units");
  await still.press("label:Set count");
  expect(still.accessibility("id:count-up")?.label).toBe("1,240 units");
});

test("BlurText reveals its copy and replays from the start", async () => {
  const app = await open("./effects.fixture.tsx", { width: 820, height: 1150, clock: {} });

  await app.wait(500);
  expect(app.texts().some((text) => text.includes("Glass"))).toBe(true);
  expect(app.texts().some((text) => text.includes("word"))).toBe(true);
  expect(app.texts().some((text) => text.includes("\u00A0"))).toBe(false);
  expect(app.viewStyle("id:blur-text-0")?.opacity).toBe(1);

  await app.press("label:Replay");
  await app.wait(30);
  expect(app.viewStyle("id:blur-text-0")?.opacity).toBe(0);

  await app.wait(500);
  expect(app.viewStyle("id:blur-text-0")?.opacity).toBe(1);
  expect(app.texts().some((text) => text.includes("Glass"))).toBe(true);

  const still = await open("./effects.fixture.tsx", { width: 820, height: 1150, reducedMotion: true, clock: {} });
  await still.press("label:Replay");
  expect(still.viewStyle("id:blur-text-0")?.opacity).toBe(1);
});

test("Aurora, Particles and BorderBeam stay visible paused and under reduced motion", async () => {
  const app = await open("./effects.fixture.tsx", { width: 820, height: 1150, reducedMotion: true, clock: {} });

  expect(app.shows("id:aurora")).toBe(true);
  expect(app.shows("id:particles")).toBe(true);
  expect(app.shows("id:border-beam")).toBe(true);
  expect(app.shows("text:Beam frame")).toBe(true);
});

test("effects unmount and remount without leaving timers or frames behind", async () => {
  const app = await open("./effects.fixture.tsx", { width: 820, height: 1150, clock: {} });

  await app.press("label:Set count");
  await app.press("label:Toggle effects");
  await app.wait(420);
  expect(app.shows("id:aurora")).toBe(false);
  expect(app.shows("id:count-up")).toBe(false);
  const quiet = app.workCounts();
  await app.wait(360);
  const later = app.workCounts();
  expect(later.ops - quiet.ops).toBe(0);
  expect(later.commits - quiet.commits).toBe(0);
  expect(later.mountItems - quiet.mountItems).toBe(0);
  expect(later.layouts - quiet.layouts).toBe(0);

  await app.press("label:Toggle effects");
  await app.wait(420);
  expect(app.shows("id:aurora")).toBe(true);
  expect(app.shows("id:particles")).toBe(true);
  expect(app.shows("id:border-beam")).toBe(true);
});
