import { expect, open, test } from "nsh/test";

const APP = "../../App.tsx";
const VIEWPORT = { width: 1280, height: 900 };

test("the Motion page lives under Primitives and drives the four motion pieces", async () => {
  const app = await open(APP, VIEWPORT);
  await app.press("id:sg-shell-rail >> label:Motion");
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Motion");

  const texts = app.texts();
  for (const heading of ["NumberFlow", "BlurReveal", "FluidHighlight", "MorphSwitch"]) {
    expect(texts).toContain(heading);
  }
  expect(app.texts()).toContain("Morph: off");

  expect(app.accessibility("id:kit-number-flow")?.label).toBe("41");
  await app.press("label:Increase points");
  expect(app.accessibility("id:kit-number-flow")?.label).toBe("42");

  await app.press("role:tab[Monthly]");
  expect(app.texts()).toContain("Showing: Monthly");
  expect(app.accessibility("role:tab[Monthly]")?.selected).toBe(true);

  expect(app.accessibility("label:Theme morph")?.checked).toBe("false");
  await app.press("label:Theme morph");
  expect(app.accessibility("label:Theme morph")?.checked).toBe("true");
  expect(app.texts()).toContain("Morph: on");
});

test("the Motion page follows zh-CN", async () => {
  const app = await open(APP, { ...VIEWPORT, locale: "zh-CN" });
  await app.press("id:sg-shell-rail >> label:动效");
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("动效");
  expect(app.texts().some((text) => text.includes("动效是一等基础能力"))).toBe(true);
});
