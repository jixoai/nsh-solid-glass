// The colour family's contract, driven through the live gallery: a real field,
// real presses on the area and a slider, and a real swatch. Every assertion
// reads what the app shows, never a style object.
// Covers: ColorPicker, ColorArea, ColorSlider, ColorField, ColorSwatch, ColorEyeDropper.

import { expect, open, test } from "nsh/test";

test("typing a colour in the field changes the formatted value", async () => {
  const app = await open("./color.fixture.tsx", { width: 720, height: 900 });

  expect(app.shows("text:Value: #ff0000")).toBe(true);

  await app.clear("id:color-field");
  await app.type("id:color-field", "#00ff00");
  await app.submit("id:color-field");

  expect(app.value("id:color-field")).toBe("#00ff00");
  expect(app.shows("text:Value: #00ff00")).toBe(true);
  expect(app.shows("text:Ended: #00ff00")).toBe(true);
});

test("pressing a swatch picks its colour and reports the selection", async () => {
  const app = await open("./color.fixture.tsx", { width: 720, height: 900 });

  expect(app.shows("text:Value: #ff0000")).toBe(true);

  await app.press("id:swatch-green");

  expect(app.shows("text:Value: #00ff00")).toBe(true);
  expect(app.shows("text:Ended: #00ff00")).toBe(true);
  expect(app.accessibility("id:swatch-green")?.label).toBe("Pick green");
  expect(app.accessibility("id:swatch-green")?.selected).toBe(true);
});

test("the area thumb adjusts the picker value from the keyboard", async () => {
  const app = await open("./color.fixture.tsx", { width: 720, height: 900 });

  expect(app.shows("text:Value: #ff0000")).toBe(true);
  expect(app.shows("text:Events: 0")).toBe(true);

  await app.press("label:Saturation and brightness");
  await app.keyboard.press("right");

  expect(app.shows("text:Value: #ff0000")).toBe(false);
  expect(app.shows("text:Events: 0")).toBe(false);
});

test("dragging the hue thumb updates the picker value", async () => {
  const app = await open("./color.fixture.tsx", { width: 720, height: 900 });

  expect(app.shows("text:Value: #ff0000")).toBe(true);

  await app.drag("label:Hue", { x: 120, y: 0 });

  expect(app.shows("text:Value: #ff0000")).toBe(false);
  expect(app.shows("text:Events: 0")).toBe(false);
});

test("every part carries an accessible label", async () => {
  const app = await open("./color.fixture.tsx", { width: 720, height: 900 });

  for (const label of [
    "Saturation and brightness",
    "Hue",
    "Alpha",
    "Color value",
    "Pick green",
    "Pick blue",
    "Current color",
    "Sample color",
  ]) {
    expect(app.accessibility(`label:${label}`)).not.toBeNull();
  }
});

test("a vertical ColorSlider lays out vertically and still reports drag", async () => {
  const app = await open("./color.fixture.tsx", { width: 640, height: 900 });
  const vertical = app.layout("id:vertical-slider");
  expect(vertical).not.toBeNull();
  expect(vertical?.width).toBeLessThanOrEqual(24);
  expect((vertical?.height ?? 0) >= 120).toBe(true);

  expect(app.shows("text:Value: #ff0000")).toBe(true);
  await app.drag("label:Hue vertical", { x: 0, y: -40 });
  expect(app.shows("text:Value: #ff0000")).toBe(false);
  expect(app.shows("text:Events: 0")).toBe(false);
});
