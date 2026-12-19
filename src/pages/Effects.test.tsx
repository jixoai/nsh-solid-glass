import { expect, open, test } from "nsh/test";

const APP = "../../App.tsx";
const VIEWPORT = { width: 1280, height: 900 };

test("the Effects page mounts all six live effects and its controls work", async () => {
  const app = await open(APP, VIEWPORT);
  await app.press("id:sg-shell-rail >> label:Effects");
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Effects");

  const texts = app.texts();
  for (const heading of ["Aurora", "Particles", "Border beam", "Count up", "Blur text", "Spotlight card"]) {
    expect(texts).toContain(heading);
  }
  expect(app.shows("id:effects-aurora")).toBe(true);
  expect(app.shows("id:effects-particles")).toBe(true);
  expect(app.shows("id:effects-beam")).toBe(true);
  expect(app.shows("id:effects-count")).toBe(true);
  expect(app.shows("id:effects-blur-text")).toBe(true);
  expect(app.shows("id:effects-spotlight")).toBe(true);

  // Pause/resume toggles stay live and local to each effect.
  await app.press("id:sg-shell-rail >> label:Effects");
  const before = app.texts().filter((text) => text === "Pause").length;
  expect(before).toBeGreaterThan(0);
  await app.press("label:Pause >> nth=0");
  expect(app.texts().filter((text) => text === "Resume").length).toBeGreaterThan(0);

  // Count-up tweens to the next value and reports it after the tween.
  await app.press("label:Add 137");
  await app.wait(420);
  expect(app.texts()).toContain("Current value: 1377");

  // Blur text replays from the start and still resolves its copy. Scroll it
  // above the floating card's status dock before pressing.
  await app.scroll("id:sg-shell-scroll", 360);
  await app.press("label:Replay");
  await app.wait(520);
  expect(app.texts().some((text) => text.includes("Solid Glass"))).toBe(true);
});

test("the Effects page follows zh-CN", async () => {
  const app = await open(APP, { ...VIEWPORT, locale: "zh-CN" });
  await app.press("id:sg-shell-rail >> label:特效");
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("特效");
  const texts = app.texts();
  for (const heading of ["极光", "粒子", "边框光束", "数字滚动", "模糊文字", "聚光卡片"]) {
    expect(texts).toContain(heading);
  }
});
