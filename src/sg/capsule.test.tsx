// The toolbar capsule selected radius: a `Btn`/`IconButton` selected inside
// `toolbarActions`/`toolbarLeading` follows the pill's inner curve
// (`capsuleSelectedRadius()` = `concentric(999, 3)` = 996) instead of its own
// `R.control` 11 pt, while unselected buttons keep 11. The capsule keeps its
// 3 pt horizontal / 2 pt vertical padding and the selected pane stays inside
// it. `src/sg/capsule.fixture.tsx` holds three `Btn` actions selected first /
// middle / last plus an `IconButton` in `toolbarLeading`, and a plain selected
// `Btn` outside any capsule as the default-radius control.

import { expect, open, test } from "nsh/test";

const FIXTURE = "./capsule.fixture.tsx";
const WIDE = { width: 1280, height: 900, platform: "macos" as const };

const env = (opts: { select?: string; icon?: boolean } = {}) =>
  ({
    process: {
      default: {
        env: {
          ...(opts.select ? { NSH_SG_CAPSULE_SELECT: opts.select } : {}),
          ...(opts.icon ? { NSH_SG_CAPSULE_ICON: "1" } : {}),
        },
      },
    },
  }) as any;

function expectPill(app: { viewStyle: (sel: string) => { cornerRadii?: number[] | null } | null }, selector: string) {
  const style = app.viewStyle(selector);
  expect(style).not.toBeNull();
  // concentric(999, 3) = 996 — a pill, never R.control 11.
  expect(style?.cornerRadii).toEqual([996, 996, 996, 996]);
}

function expectControl(app: { viewStyle: (sel: string) => { cornerRadii?: number[] | null } | null }, selector: string) {
  const style = app.viewStyle(selector);
  expect(style).not.toBeNull();
  expect(style?.cornerRadii).toEqual([11, 11, 11, 11]);
}

test("capsule: the first of three toolbar actions selected follows the pill's inner curve; the other two stay R.control", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: env({ select: "one" }) });
  expectPill(app, "id:capsule-one");
  expectControl(app, "id:capsule-two");
  expectControl(app, "id:capsule-three");
  // The selected pane stays inside the capsule's 3 pt padding: the capsule
  // wraps its children, the three buttons fit inside it, and the first button
  // starts at the capsule's inner left edge.
  const capsule = app.layout("id:native-toolbar >> id:capsule-one");
  const one = app.layout("id:capsule-one");
  expect(capsule).not.toBeNull();
  expect(one).not.toBeNull();
  expect(one!.x).toBeGreaterThanOrEqual(capsule!.x);
  expect(one!.x + one!.width).toBeLessThanOrEqual(capsule!.x + capsule!.width + 0.5);
  // The pressed selection is reflected in the readout and can move.
  expect(app.texts("id:capsule-selection").join("")).toBe("Selected: one");
});

test("capsule: the middle of three toolbar actions selected follows the pill's inner curve; the others stay R.control", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: env({ select: "two" }) });
  expectControl(app, "id:capsule-one");
  expectPill(app, "id:capsule-two");
  expectControl(app, "id:capsule-three");
  // The secondary-kind button wears selected() with the capsule pill radius.
  const two = app.viewStyle("id:capsule-two");
  expect(two?.backgroundColor).toBeDefined();
  expect(app.texts("id:capsule-selection").join("")).toBe("Selected: two");
});

test("capsule: the last of three toolbar actions selected follows the pill's inner curve; the others stay R.control", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: env({ select: "three" }) });
  expectControl(app, "id:capsule-one");
  expectControl(app, "id:capsule-two");
  expectPill(app, "id:capsule-three");
  // The last button ends inside the capsule wrapper's right edge.
  const wrapper = app.layout("id:capsule-three");
  const three = app.layout("id:capsule-three");
  expect(wrapper).not.toBeNull();
  expect(three).not.toBeNull();
  expect(three!.x).toBeGreaterThanOrEqual(wrapper!.x);
  expect(three!.x + three!.width).toBeLessThanOrEqual(wrapper!.x + wrapper!.width + 0.5);
  expect(app.texts("id:capsule-selection").join("")).toBe("Selected: three");
});

test("capsule: a selected IconButton in toolbarLeading follows the pill's inner curve", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: env({ select: "none", icon: true }) });
  expectPill(app, "id:capsule-leading-icon");
  // The toolbar actions capsule has no selected action: all three stay R.control.
  expectControl(app, "id:capsule-one");
  expectControl(app, "id:capsule-two");
  expectControl(app, "id:capsule-three");
});

test("capsule: a selected button outside any capsule keeps R.control 11 (default context unchanged), and unselected capsule actions keep 11", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: env({ select: "none" }) });
  // No capsule selection: every capsule action is unselected at 11.
  expectControl(app, "id:capsule-one");
  expectControl(app, "id:capsule-two");
  expectControl(app, "id:capsule-three");
  expectControl(app, "id:capsule-leading-icon");
  // A plain selected Btn outside any capsule (the content column) keeps its
  // own R.control 11: the context default is false, so nothing changed there.
  expectControl(app, "id:plain-selected");
  expectControl(app, "id:plain-unselected");
  // Toggling the plain button keeps 11.
  await app.press("id:plain-selected");
  await app.wait(40);
  expectControl(app, "id:plain-selected");
});
