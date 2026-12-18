import { expect, open, test } from "nsh/test";

// Real assertions on the demo shell: the brand, the nav, the runtime chip and
// the overview page all come from AppShell + the page registry. Removing a nav
// item, the chip or the page render fails these tests.

test("renders the shell and the overview page", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  const texts = app.texts();

  // The rail: brand and nav groups/items.
  expect(texts).toContain("Solid Glass");
  expect(texts).toContain("NSH · Theme demo");
  expect(texts).toContain("START");
  expect(texts).toContain("Overview");
  expect(texts).toContain("COMPONENTS");
  expect(texts).toContain("Controls");
  expect(texts).toContain("Platform Matrix");
  expect(texts).toContain("SHOWCASE");
  expect(texts).toContain("Showcase · Store");

  // The header: runtime pin and appearance toggle.
  expect(texts).toContain("NSH 0.10.0");
  expect(texts).toContain("What ports, what changes, what to decide");

  // The page body: the overview headline and the material demo.
  expect(texts).toContain("Solid Glass on NSH");
  expect(texts).toContain("The material, live");
});

test("navigates to another page from the rail", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Controls >> nth=0");

  const texts = app.texts();
  expect(texts).toContain("Button, link, toggle, switch, checkbox, radio, slider, progress, number, OTP");
  expect(texts).toContain("Buttons");
  expect(texts).toContain("nsh/base controls are headless: each specimen below is the same behaviour with Solid Glass applied to its parts.");
});

test("navigates to the showcase store from the rail", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Showcase · Store >> nth=0");

  const texts = app.texts();
  expect(texts).toContain("A store screen: grid, filters, cards, install status");
  expect(texts).toContain("6 个组件");
});
