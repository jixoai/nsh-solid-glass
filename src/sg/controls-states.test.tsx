// The disabled face of the normalized controls (issue #118) and its follow-ups
// (issue #122): every control's disabled row differs visibly from its default,
// a disabled radio in a group dims on its own, the Switch's label, detail and
// track dim together, the NumberInput frame dims once (and keeps its min/max
// spent dim only while enabled), Field/OTP/Slider dim once at the frame/row/root,
// a label-less Switch paints no divider stub, a detail-only Switch keeps its
// divider and accessible name, and a bare Switch takes an explicit
// accessibilityLabel.

import { expect, open, test } from "nsh/test";

const fixture = "./controls-states.fixture.tsx";
const viewport = { width: 460, height: 2000 };

/** The 55% dim shared by Input/Textarea/Select and the normalized controls. */
const DIM = 0.55;
const SPENT = 0.38;

function close(actual: number | undefined, expected: number): boolean {
  return typeof actual === "number" && Math.abs(actual - expected) < 0.015;
}

function find(nodes: any[], id: string): any {
  for (const node of nodes) {
    if (node.testID === id) return node;
    const hit = node.children ? find(node.children, id) : null;
    if (hit) return hit;
  }
  return null;
}

test("disabled Checkbox dims its row once while the accessible state stays disabled", async () => {
  const app = await open(fixture, viewport);

  const openRow = app.viewStyle("label:Checkbox open");
  const lockedRow = app.viewStyle("label:Checkbox locked");
  expect(openRow?.opacity).toBe(1);
  expect(close(lockedRow?.opacity, DIM)).toBe(true);
  expect(lockedRow?.opacity).not.toBe(openRow?.opacity);
  // The dim sits at the row, so the indicator and label/detail inherit it
  // without compounding a second opacity of their own.
  expect(app.viewStyle("text:Checkbox locked")?.effectiveOpacity).toBe(lockedRow?.effectiveOpacity);
  expect(app.viewStyle("text:Required by policy")?.effectiveOpacity).toBe(lockedRow?.effectiveOpacity);
  expect(app.viewStyle("text:Checkbox locked")?.opacity).toBe(1);
  expect(app.viewStyle("text:Required by policy")?.opacity).toBe(1);

  expect(app.accessibility("role:checkbox[Checkbox locked]")?.disabled).toBe(true);
  expect(app.enabled("role:checkbox[Checkbox locked]")).toBe(false);
  await expect(app.press("role:checkbox[Checkbox locked]")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
});

test("disabled Radio dims per row inside a RadioGroup", async () => {
  const app = await open(fixture, viewport);

  const group = app.accessibility("role:radiogroup[Plan group]");
  expect(group?.children.map((child) => [child.label, child.disabled])).toEqual([
    ["Radio open", false],
    ["Radio locked", true],
    ["Radio dynamic", false],
  ]);

  const openRow = app.viewStyle("label:Radio open");
  const lockedRow = app.viewStyle("label:Radio locked");
  expect(openRow?.opacity).toBe(1);
  expect(close(lockedRow?.opacity, DIM)).toBe(true);
  expect(app.viewStyle("text:Radio locked")?.effectiveOpacity).toBe(lockedRow?.effectiveOpacity);
  expect(app.viewStyle("text:Enterprise only")?.effectiveOpacity).toBe(lockedRow?.effectiveOpacity);
  // The ring and dot sit inside the row and inherit the one dim, never double it.
  expect(app.viewStyle("text:Radio locked")?.opacity).toBe(1);

  await expect(app.press("role:radio[Radio locked]")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
});

test("disabled NumberInput dims frame and both steppers once and keeps the spent dim only when enabled", async () => {
  const app = await open(fixture, viewport);

  const openField = app.viewStyle("label:Number open");
  const lockedField = app.viewStyle("label:Number locked");
  expect(openField?.opacity).toBe(1);
  expect(close(lockedField?.effectiveOpacity, DIM)).toBe(true);
  // Both stepper buttons dim with the frame, not only the at-min side.
  expect(close(app.viewStyle("label:Decrease locked")?.effectiveOpacity, DIM)).toBe(true);
  expect(close(app.viewStyle("label:Increase locked")?.effectiveOpacity, DIM)).toBe(true);

  // At min while enabled the decrement keeps the 0.38 spent dim and the
  // increment stays full; the field itself stays full.
  expect(close(app.viewStyle("label:Decrease min")?.effectiveOpacity, SPENT)).toBe(true);
  expect(app.viewStyle("label:Increase min")?.effectiveOpacity).toBe(1);
  expect(app.viewStyle("label:Number min")?.opacity).toBe(1);

  // At max while enabled the increment keeps the 0.38 spent dim and the
  // decrement stays full, symmetric with the min side.
  expect(close(app.viewStyle("label:Increase max")?.effectiveOpacity, SPENT)).toBe(true);
  expect(app.viewStyle("label:Increase max")?.opacity).toBe(1);
  expect(app.viewStyle("label:Decrease max")?.effectiveOpacity).toBe(1);
  expect(app.viewStyle("label:Number max")?.opacity).toBe(1);

  // Disabled at max: the spent 0.38 is suppressed so the frame's 0.55 dims
  // once; disabled+spent is 0.55, not 0.38 x 0.55.
  expect(close(app.viewStyle("label:Number max locked")?.effectiveOpacity, DIM)).toBe(true);
  const lockedSpentInc = app.viewStyle("label:Increase max locked");
  expect(close(lockedSpentInc?.effectiveOpacity, DIM)).toBe(true);
  expect(lockedSpentInc?.opacity).toBe(1);
  expect(close(app.viewStyle("label:Decrease max locked")?.effectiveOpacity, DIM)).toBe(true);
  expect(app.accessibility("role:spinbutton[Number max locked]")?.disabled).toBe(true);

  // Disabled at min: the spent 0.38 is suppressed so the frame's 0.55 dims
  // once; disabled+spent is 0.55, not 0.38 x 0.55.
  const lockedSpentDec = app.viewStyle("label:Decrease min locked");
  expect(close(lockedSpentDec?.effectiveOpacity, DIM)).toBe(true);
  expect(lockedSpentDec?.opacity).toBe(1);
  expect(app.accessibility("role:spinbutton[Number locked]")?.disabled).toBe(true);
  expect(app.enabled("role:spinbutton[Number locked]")).toBe(false);
});

test("disabled Switch dims its track, label and detail together at 55%", async () => {
  const app = await open(fixture, viewport);

  const enabledTrack = app.viewStyle("role:switch[Switch first]");
  const lockedTrack = app.viewStyle("role:switch[Switch locked]");
  expect(enabledTrack?.effectiveOpacity).toBe(1);
  expect(close(lockedTrack?.effectiveOpacity, DIM)).toBe(true);
  // The label and detail bands dim with the track — not full brightness.
  expect(close(app.viewStyle("text:Switch locked")?.effectiveOpacity, DIM)).toBe(true);
  expect(close(app.viewStyle("text:Endpoint quota reached")?.effectiveOpacity, DIM)).toBe(true);
  // The row carries the dim; the track's own opacity stays 1 (one dim, no
  // 0.55 x 0.40 compounding from a separate disabled class).
  expect(lockedTrack?.opacity).toBe(1);
  expect(app.accessibility("role:switch[Switch locked]")?.disabled).toBe(true);
  await expect(app.press("role:switch[Switch locked]")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
});

test("disabled Field, OtpInput and Slider dim once at their frame, row and root", async () => {
  const app = await open(fixture, viewport);

  // GlassField: the frame carries 0.55 and the input inherits it with no own
  // opacity (one dim, no 0.55 x 0.55 compounding).
  expect(app.viewStyle("label:Field open")?.effectiveOpacity).toBe(1);
  const lockedInput = app.viewStyle("label:Field locked");
  expect(close(lockedInput?.effectiveOpacity, DIM)).toBe(true);
  expect(lockedInput?.opacity).toBe(1);
  expect(app.accessibility("label:Field locked")?.disabled).toBe(true);
  expect(app.enabled("label:Field locked")).toBe(false);

  // GlassOtpInput: the row carries 0.55; the accessible input, cells and
  // groups inherit that effective opacity without a second dim.
  expect(app.viewStyle("label:Otp open")?.effectiveOpacity).toBe(1);
  expect(app.viewStyle("id:otp-open")?.opacity).toBe(1);
  const lockedOtpRow = app.viewStyle("id:otp-locked");
  expect(close(lockedOtpRow?.opacity, DIM)).toBe(true);
  expect(close(lockedOtpRow?.effectiveOpacity, DIM)).toBe(true);
  const lockedOtpInput = app.viewStyle("label:Otp locked");
  expect(lockedOtpInput?.opacity).toBe(1);
  expect(close(lockedOtpInput?.effectiveOpacity, DIM)).toBe(true);
  // A cell's own opacity stays 1: it inherits the row's one dim.
  const lockedCell = app.viewStyle("id:otp-locked >> text:1");
  expect(lockedCell?.opacity).toBe(1);
  expect(close(lockedCell?.effectiveOpacity, DIM)).toBe(true);
  expect(app.accessibility("label:Otp locked")?.disabled).toBe(true);
  await expect(app.press("label:Otp locked")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });

  // GlassSlider: the root carries 0.55; the thumb inherits it with its own
  // opacity still 1, so the groove, range and knob dim together once.
  expect(app.viewStyle("label:Slider open")?.effectiveOpacity).toBe(1);
  const lockedThumb = app.viewStyle("label:Slider locked");
  expect(close(lockedThumb?.effectiveOpacity, DIM)).toBe(true);
  expect(lockedThumb?.opacity).toBe(1);
  expect(app.accessibility("role:adjustable[Slider locked]")?.disabled).toBe(true);
  expect(app.enabled("role:adjustable[Slider locked]")).toBe(false);
});

test("signal-backed disabled follows after mount for all normalized controls", async () => {
  const app = await open(fixture, viewport);

  const before = {
    checkbox: app.viewStyle("label:Checkbox dynamic")?.opacity,
    radio: app.viewStyle("label:Radio dynamic")?.opacity,
    sw: app.viewStyle("role:switch[Switch dynamic]")?.effectiveOpacity,
    number: app.viewStyle("label:Number dynamic")?.effectiveOpacity,
    depleted: app.viewStyle("label:Decrease depleted")?.effectiveOpacity,
    field: app.viewStyle("label:Field dynamic")?.effectiveOpacity,
    otp: app.viewStyle("label:Otp dynamic")?.effectiveOpacity,
    slider: app.viewStyle("label:Slider dynamic")?.effectiveOpacity,
  };
  expect(before.checkbox).toBe(1);
  expect(before.radio).toBe(1);
  expect(before.sw).toBe(1);
  expect(before.number).toBe(1);
  expect(before.field).toBe(1);
  expect(before.otp).toBe(1);
  expect(before.slider).toBe(1);
  // Before disable, the at-min dynamic stepper shows the spent dim.
  expect(close(before.depleted, SPENT)).toBe(true);

  await app.press("label:Toggle disabled");
  await app.wait(200);

  expect(close(app.viewStyle("label:Checkbox dynamic")?.opacity, DIM)).toBe(true);
  expect(close(app.viewStyle("label:Radio dynamic")?.opacity, DIM)).toBe(true);
  expect(close(app.viewStyle("role:switch[Switch dynamic]")?.effectiveOpacity, DIM)).toBe(true);
  expect(close(app.viewStyle("label:Number dynamic")?.effectiveOpacity, DIM)).toBe(true);
  expect(close(app.viewStyle("label:Decrease depleted")?.effectiveOpacity, DIM)).toBe(true);
  expect(close(app.viewStyle("label:Field dynamic")?.effectiveOpacity, DIM)).toBe(true);
  expect(close(app.viewStyle("label:Otp dynamic")?.effectiveOpacity, DIM)).toBe(true);
  expect(close(app.viewStyle("label:Slider dynamic")?.effectiveOpacity, DIM)).toBe(true);
  expect(app.accessibility("role:switch[Switch dynamic]")?.disabled).toBe(true);
  expect(app.accessibility("label:Field dynamic")?.disabled).toBe(true);
  expect(app.accessibility("label:Otp dynamic")?.disabled).toBe(true);
  expect(app.accessibility("role:adjustable[Slider dynamic]")?.disabled).toBe(true);

  await app.press("label:Toggle disabled");
  await app.wait(200);
  expect(app.viewStyle("label:Checkbox dynamic")?.opacity).toBe(1);
  expect(app.viewStyle("label:Radio dynamic")?.opacity).toBe(1);
  expect(app.viewStyle("role:switch[Switch dynamic]")?.effectiveOpacity).toBe(1);
  expect(app.viewStyle("label:Number dynamic")?.effectiveOpacity).toBe(1);
  expect(close(app.viewStyle("label:Decrease depleted")?.effectiveOpacity, SPENT)).toBe(true);
  expect(app.viewStyle("label:Field dynamic")?.effectiveOpacity).toBe(1);
  expect(app.viewStyle("label:Otp dynamic")?.effectiveOpacity).toBe(1);
  expect(app.viewStyle("label:Slider dynamic")?.effectiveOpacity).toBe(1);
});

test("GlassSwitch accessible names: label fallback, explicit accessibilityLabel, detail-only", async () => {
  const app = await open(fixture, viewport);

  // Labeled rows keep their label as the accessible name; a detail-only row
  // and a bare row take the explicit accessibilityLabel.
  expect(app.accessibility("role:switch[Switch first]")?.name).toBe("Switch first");
  expect(app.accessibility("role:switch[Detail only]")?.name).toBe("Detail only");
  expect(app.accessibility("role:switch[Bare switch]")?.name).toBe("Bare switch");
  // An explicit accessibilityLabel wins over the visible row label.
  expect(app.accessibility("role:switch[Explicit name]")?.name).toBe("Explicit name");
  expect(app.shows("role:switch[Row label]")).toBe(false);
  // Detail-only copy is rendered and the explicit label names the control.
  expect(app.shows("text:Detail only copy")).toBe(true);
  expect(app.shows("role:switch[Detail only first]")).toBe(true);
});

test("the switch divider belongs to labeled rows only and first removes it", async () => {
  const app = await open(fixture, viewport);
  const tree = app.layoutTree() as any[];

  // Labeled rows: `first` drops the 1 pt top border (height 52 vs 53 for the
  // row that follows it).
  const labeledFirst = find(tree, "wrap-switch-first");
  const labeledNext = find(tree, "wrap-switch-next");
  expect(labeledFirst).not.toBeNull();
  expect(labeledNext).not.toBeNull();
  expect(labeledNext.frame.y - (labeledFirst.frame.y + labeledFirst.frame.height)).toBe(0);
  expect(labeledNext.frame.height).toBe(labeledFirst.frame.height + 1);

  // Bare switches (no label, no detail): no divider whether `first` is set or
  // not, so both rows have the same height (40, without the 1 pt stub) and
  // the second is not taller than the first.
  const bareFirst = find(tree, "wrap-switch-bare-first");
  const bareNext = find(tree, "wrap-switch-bare-next");
  expect(bareFirst).not.toBeNull();
  expect(bareNext).not.toBeNull();
  expect(bareFirst.frame.height).toBe(40);
  expect(bareNext.frame.height).toBe(40);
  // The bare row's content is only the control: its inner row is the switch
  // track (34x20), with no empty label column eating the width.
  const bareInner = bareFirst.children?.[0];
  expect(bareInner?.children?.length).toBe(1);
  expect(bareInner?.children?.[0]?.frame?.width).toBe(34);

  // A labeled row without `first` shows its divider again in the tree shape:
  // a label-only row (no detail) gets the 1 pt border, which `first` drops.
  const labelOnlyFirst = find(tree, "wrap-switch-labelonly-first");
  const labelOnlyNext = find(tree, "wrap-switch-labelonly-next");
  expect(labelOnlyFirst).not.toBeNull();
  expect(labelOnlyNext).not.toBeNull();
  expect(labelOnlyNext.frame.height).toBe(labelOnlyFirst.frame.height + 1);

  // A detail-only row keeps its divider too: the row without `first` is 1 pt
  // taller than the `first` row (41 vs 40), and its detail copy renders.
  const detailFirst = find(tree, "wrap-switch-detail-first");
  const detailOnly = find(tree, "wrap-switch-detail");
  expect(detailOnly).not.toBeNull();
  expect(detailFirst).not.toBeNull();
  expect(detailFirst.frame.height).toBe(40);
  expect(detailOnly.frame.height).toBe(detailFirst.frame.height + 1);
  expect(detailOnly.frame.y - (detailFirst.frame.y + detailFirst.frame.height)).toBe(0);
});


test("controls take keyboard focus and respond to Space and arrow keys", async () => {
  const app = await open("./controls-keyboard.fixture.tsx", { width: 460, height: 1200, platform: "macos" });

  // Each control is its own Tab stop. Switch: Space toggles through the real
  // runtime key handling.
  await app.keyboard.press("tab");
  expect(app.accessibility("role:switch[Keyboard switch]")?.checked).toBe("false");
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Switch: on"));
  expect(app.shows("text:Switch: on")).toBe(true);
  expect(app.accessibility("role:switch[Keyboard switch]")?.checked).toBe("true");

  // Checkbox: Space checks it.
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Checkbox: checked"));
  expect(app.shows("text:Checkbox: checked")).toBe(true);

  // RadioGroup: arrows move the selection within the group.
  await app.keyboard.press("tab");
  await app.keyboard.press("right");
  await app.waitUntil(() => app.shows("text:Radio: two"));
  expect(app.shows("text:Radio: two")).toBe(true);
  expect(app.accessibility("role:radio[Radio two]")?.checked).toBe("true");
  await app.keyboard.press("left");
  await app.waitUntil(() => app.shows("text:Radio: one"));
  expect(app.shows("text:Radio: one")).toBe(true);
  expect(app.accessibility("role:radio[Radio one]")?.checked).toBe("true");

  // NumberInput: arrows step the value; Up increments, Down decrements.
  await app.keyboard.press("tab");
  await app.keyboard.press("up");
  await app.waitUntil(() => app.shows("text:Number: 4"));
  expect(app.shows("text:Number: 4")).toBe(true);
  await app.keyboard.press("down");
  await app.waitUntil(() => app.shows("text:Number: 3"));
  expect(app.shows("text:Number: 3")).toBe(true);

  // Slider: Right raises the value.
  await app.keyboard.press("tab");
  await app.keyboard.press("right");
  await app.waitUntil(() => app.shows("text:Slider: 41"));
  expect(app.shows("text:Slider: 41")).toBe(true);
  await app.keyboard.press("left");
  await app.waitUntil(() => app.shows("text:Slider: 40"));
  expect(app.shows("text:Slider: 40")).toBe(true);
});

test("controls expose progressbar, adjustable and spinbutton roles with values", async () => {
  const app = await open("./controls-keyboard.fixture.tsx", { width: 460, height: 1200, platform: "macos" });

  const progress = app.accessibility("id:keyboard-progress");
  expect(progress?.role).toBe("progressbar");
  expect(progress?.value ?? progress?.label).toBeTruthy();
  const slider = app.accessibility("role:adjustable[Keyboard slider]");
  expect(slider?.role).toBe("adjustable");
  expect(Boolean(slider?.value ?? slider?.label)).toBe(true);
  const spin = app.accessibility("role:spinbutton[Keyboard number]");
  expect(spin?.role).toBe("spinbutton");
  expect(spin?.value).toBe("3");
  expect(app.accessibility("role:switch[Keyboard switch]")?.role).toBe("switch");
  expect(app.accessibility("role:checkbox[Keyboard checkbox]")?.role).toBe("checkbox");
  expect(app.accessibility("label:Radio one")?.role).toBe("radio");
});
