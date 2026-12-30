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
  expect(app.shows("id:spotlight-light")).toBe(true);

  // Settle first: BlurText's reveal timers finish, so the baseline sees only
  // the pointer follow. The light rests at centre (the static amount); an
  // off-centre hover drives follow frames toward the pointer, then leaving
  // fades the light toward 0.
  await app.wait(500);
  const rest = app.viewStyle("id:spotlight-light")?.opacity ?? 0;
  expect(rest).toBeGreaterThan(0);
  const quiet = app.workCounts();
  await app.hover("text:Move the pointer across the card.");
  await app.wait(200);
  expect(app.shows("text:Spotlight content")).toBe(true);
  const follow = app.workCounts();
  expect(follow.ops - quiet.ops).toBeGreaterThan(0);
  expect(follow.commits - quiet.commits).toBeGreaterThan(0);
  expect(follow.mountItems - quiet.mountItems).toBeGreaterThan(0);
  expect(app.viewStyle("id:spotlight-light")?.opacity).toBe(rest);
  await app.hover("id:count-up");
  await app.wait(600);
  const rested = app.viewStyle("id:spotlight-light")?.opacity ?? 1;
  expect(rested).toBeLessThan(rest);
  expect(rested).toBeLessThan(0.05);
});

test("CountUp tweens to its value and restarts on a mid-tween dependency change", async () => {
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
});

test("CountUp lands at once under reduced motion", async () => {
  const still = await open("./effects.fixture.tsx", { width: 820, height: 1150, reducedMotion: true, clock: {} });
  expect(still.accessibility("id:count-up")?.label).toBe("120 units");
  await still.press("label:Set count");
  expect(still.accessibility("id:count-up")?.label).toBe("1,240 units");
});

test("BlurText reveals its copy and replays from the start", async () => {
  const app = await open("./effects.fixture.tsx", { width: 820, height: 1150, clock: {} });

  // The hidden starting frame owns the final box, so blur/travel never move
  // the paragraph while the units resolve or replay.
  const box = app.layout("id:blur-text");
  expect(box).not.toBeNull();
  expect(app.viewStyle("id:blur-text-0")?.opacity).toBe(0);
  await app.wait(150);
  // Mid-reveal: the first unit is shown while the last one is still hidden.
  expect(app.viewStyle("id:blur-text-0")?.opacity).toBe(1);
  expect(app.viewStyle("id:blur-text-4")?.opacity).toBe(0);
  expect(app.layout("id:blur-text")).toEqual(box);
  await app.wait(350);
  expect(app.texts().some((text) => text.includes("Glass"))).toBe(true);
  expect(app.texts().some((text) => text.includes("word"))).toBe(true);
  expect(app.texts().some((text) => text.includes("\u00A0"))).toBe(false);
  expect(app.viewStyle("id:blur-text-0")?.opacity).toBe(1);
  expect(app.layout("id:blur-text")).toEqual(box);

  await app.press("label:Replay");
  await app.wait(30);
  expect(app.viewStyle("id:blur-text-0")?.opacity).toBe(0);
  expect(app.layout("id:blur-text")).toEqual(box);

  await app.wait(500);
  expect(app.viewStyle("id:blur-text-0")?.opacity).toBe(1);
  expect(app.texts().some((text) => text.includes("Glass"))).toBe(true);
  expect(app.layout("id:blur-text")).toEqual(box);
});

test("BlurText replay stays visible under reduced motion", async () => {
  const still = await open("./effects.fixture.tsx", { width: 820, height: 1150, reducedMotion: true, clock: {} });
  await still.press("label:Replay");
  expect(still.viewStyle("id:blur-text-0")?.opacity).toBe(1);
});

test("Aurora, Particles, BorderBeam and Spotlight stay visible paused and under reduced motion", async () => {
  const app = await open("./effects.fixture.tsx", { width: 820, height: 1150, platform: "web", reducedMotion: true, clock: {} });

  expect(app.shows("id:aurora")).toBe(true);
  expect(app.shows("id:particles")).toBe(true);
  expect(app.shows("id:border-beam")).toBe(true);
  expect(app.shows("text:Beam frame")).toBe(true);

  // Reduced motion pins the light at the static amount: hovering and leaving
  // change neither its opacity nor the app's work counts (no follow frames).
  const staticLight = app.viewStyle("id:spotlight-light")?.opacity ?? 0;
  expect(staticLight).toBeGreaterThan(0);
  const quiet = app.workCounts();
  await app.hover("id:spotlight");
  await app.wait(200);
  expect(app.viewStyle("id:spotlight-light")?.opacity).toBe(staticLight);
  await app.hover("id:count-up");
  await app.wait(200);
  expect(app.viewStyle("id:spotlight-light")?.opacity).toBe(staticLight);
  const later = app.workCounts();
  expect(later.ops - quiet.ops).toBe(0);
  expect(later.commits - quiet.commits).toBe(0);
  expect(later.mountItems - quiet.mountItems).toBe(0);
  expect(later.layouts - quiet.layouts).toBe(0);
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
