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

test("FluidHighlight keeps its inner and outer padding symmetric", async () => {
  const app = await open("./motion.fixture.tsx", { width: 900, height: 700 });
  const find = (nodes: any[], id: string): any => {
    for (const node of nodes) {
      if (node.testID === id) return node;
      const hit = node.children ? find(node.children, id) : null;
      if (hit) return hit;
    }
    return null;
  };
  const tree = app.layoutTree() as any[];
  const outer = find(tree, "fluid");
  expect(outer).not.toBeNull();
  const tabs = (outer.children ?? []).filter((child: any) => child.frame?.height === 32);
  expect(tabs.length).toBe(3);
  const top = tabs[0].frame.y - outer.frame.y;
  const bottom = outer.frame.y + outer.frame.height - (tabs[0].frame.y + tabs[0].frame.height);
  const left = tabs[0].frame.x - outer.frame.x;
  const right = outer.frame.x + outer.frame.width - (tabs[2].frame.x + tabs[2].frame.width);
  expect(top).toBe(3);
  expect(bottom).toBe(3);
  expect(left).toBe(3);
  expect(right).toBe(3);
});

test("NumberFlow lands at once under reduced motion with no stale moving glyph", async () => {
  const app = await open("./motion.fixture.tsx", { width: 900, height: 700, reducedMotion: true, clock: {} });

  expect(app.accessibility("id:number-flow")?.label).toBe("$41 USD");
  await app.press("label:Increment");
  // No roll timers: the label is the new value at once and stays there.
  expect(app.accessibility("id:number-flow")?.label).toBe("$42 USD");
  // No moving-out glyph layers: the old "1" is not rendered anywhere, only
  // the settled glyphs "4" and "2" (with motion on the old digit would be a
  // second, sliding-out layer).
  expect(app.texts().includes("1")).toBe(false);
  expect(app.texts().includes("2")).toBe(true);
  await app.wait(420);
  expect(app.accessibility("id:number-flow")?.label).toBe("$42 USD");
});

test("BlurReveal reaches its end opacity under reduced motion", async () => {
  // The fixture's reveal starts hidden; the first toggle reveals it. Under RM
  // motion() zeroes the transition (viewStyle reports the end value either
  // way, so this asserts the RM end state is reached and stable).
  const app = await open("./motion.fixture.tsx", { width: 900, height: 700, reducedMotion: true, clock: {} });

  expect(app.shows("text:Revealed content")).toBe(true);
  expect(app.viewStyle("id:blur-reveal")?.opacity).toBe(0);
  await app.press("label:Reveal");
  await app.wait(40);
  expect(app.viewStyle("id:blur-reveal")?.opacity).toBe(1);
  // Hiding under RM returns to 0 with no lingering revealed hold.
  await app.press("label:Reveal");
  await app.wait(40);
  expect(app.viewStyle("id:blur-reveal")?.opacity).toBe(0);
});
