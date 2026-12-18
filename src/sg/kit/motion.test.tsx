import { expect, open, test } from "nsh/test";

// Each motion component is proven through its real control: the value change
// rolls to the new number, the reveal changes the wrapper's opacity, the
// highlight moves its selection, and the switch flips its checked state.

test("NumberFlow settles on the new value", async () => {
  const app = await open("./motion.fixture.tsx", { width: 900, height: 700 });

  expect(app.accessibility("id:number-flow")?.label).toBe("$41 USD");

  await app.press("label:Increment");
  expect(app.accessibility("id:number-flow")?.label).toBe("$42 USD");

  // The roll is finite: after it, the new value is still the only one shown.
  await app.wait(420);
  expect(app.accessibility("id:number-flow")?.label).toBe("$42 USD");
});

test("BlurReveal starts defocused and reveals its content", async () => {
  const app = await open("./motion.fixture.tsx", { width: 900, height: 700 });

  expect(app.viewStyle("id:blur-reveal")?.opacity).toBe(0);
  expect(app.shows("text:Revealed content")).toBe(true);

  await app.press("label:Reveal");
  await app.wait(80);
  expect(app.viewStyle("id:blur-reveal")?.opacity).toBe(1);

  await app.press("label:Reveal");
  await app.wait(80);
  expect(app.viewStyle("id:blur-reveal")?.opacity).toBe(0);
});

test("FluidHighlight moves the selection and its pane", async () => {
  const app = await open("./motion.fixture.tsx", { width: 900, height: 700 });

  expect(app.shows("text:Fluid: alpha")).toBe(true);
  expect(app.accessibility("role:tab[Alpha]")?.selected).toBe(true);

  await app.press("label:Beta");

  expect(app.shows("text:Fluid: beta")).toBe(true);
  expect(app.accessibility("role:tab[Beta]")?.selected).toBe(true);
  expect(app.accessibility("role:tab[Alpha]")?.selected).toBe(false);
});

test("MorphSwitch toggles its checked state and glyph", async () => {
  const app = await open("./motion.fixture.tsx", { width: 900, height: 700 });

  expect(app.shows("text:Theme: off")).toBe(true);
  expect(app.accessibility("label:Theme")?.checked).toBe("false");

  await app.press("label:Theme");
  expect(app.shows("text:Theme: on")).toBe(true);
  expect(app.accessibility("label:Theme")?.checked).toBe("true");

  await app.press("label:Theme");
  expect(app.shows("text:Theme: off")).toBe(true);
  expect(app.accessibility("label:Theme")?.checked).toBe("false");
});
