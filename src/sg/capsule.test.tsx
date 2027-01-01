// The toolbar capsule radius: every `Btn`/`IconButton` inside the
// `toolbarActions`/`toolbarLeading` capsule follows the pill's inner curve
// (`capsuleSelectedRadius()` = `concentric(999, 3)` = 996) — selected and
// unselected alike — so the selected pane and the hover fill share the pill
// outline instead of an 11 pt rounded rect. Buttons outside any capsule keep
// `R.control` 11. Each button stays inside the capsule's 3 pt horizontal / 2 pt
// vertical padding. `src/sg/capsule.fixture.tsx` holds three `Btn` actions
// selected first / middle / last, an `IconButton` in `toolbarLeading`, and a
// plain selected `Btn` outside any capsule as the default-radius control.

import { expect, open, test } from "nsh/test";

const FIXTURE = "./capsule.fixture.tsx";
const WIDE = { width: 1280, height: 900, platform: "macos" as const };

type Frame = { x: number; y: number; width: number; height: number };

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

// Every capsule button stays inside the capsule wrapper's inner box: the
// wrapper is the pill (paddingHorizontal 3, paddingVertical 2), so a button's
// left edge is at least wrapper.x + 3 and its right edge at most
// wrapper.x + wrapper.width - 3 (and vertically wrapper.y + 2 .. bottom - 2).
function expectInsideCapsule(button: Frame | null, wrapper: Frame | null) {
  expect(button).not.toBeNull();
  expect(wrapper).not.toBeNull();
  const b = button as Frame;
  const w = wrapper as Frame;
  expect(b.x).toBeGreaterThanOrEqual(w.x + 3 - 0.5);
  expect(b.x + b.width).toBeLessThanOrEqual(w.x + w.width - 3 + 0.5);
  expect(b.y).toBeGreaterThanOrEqual(w.y + 2 - 0.5);
  expect(b.y + b.height).toBeLessThanOrEqual(w.y + w.height - 2 + 0.5);
}

test("capsule: the first of three toolbar actions selected — every capsule button is pill-radius, the selected one wears selected(), and all fit inside the capsule padding", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: env({ select: "one" }) });
  expectPill(app, "id:capsule-one");
  expectPill(app, "id:capsule-two");
  expectPill(app, "id:capsule-three");
  // The selected action's pane fill differs from the unselected ghost button's
  // transparent rest fill (the unselected button still carries the ghost
  // `active:opacity` class, so compare against the selected one's).
  expect(app.viewStyle("id:capsule-one")?.backgroundColor).toBeDefined();
  expect(app.viewStyle("id:capsule-one")?.backgroundColor).not.toBe(app.viewStyle("id:capsule-two")?.backgroundColor);
  // Geometry: measured against the capsule wrapper (`native-capsule-actions`),
  // never against the button itself.
  const wrapper = app.layout("id:native-capsule-actions");
  expectInsideCapsule(app.layout("id:capsule-one"), wrapper);
  expectInsideCapsule(app.layout("id:capsule-two"), wrapper);
  expectInsideCapsule(app.layout("id:capsule-three"), wrapper);
  expect(app.texts("id:capsule-selection").join("")).toBe("Selected: one");
});

test("capsule: the middle of three toolbar actions selected — every capsule button is pill-radius, the secondary-kind selected one wears selected()", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: env({ select: "two" }) });
  expectPill(app, "id:capsule-one");
  expectPill(app, "id:capsule-two");
  expectPill(app, "id:capsule-three");
  const two = app.viewStyle("id:capsule-two");
  expect(two?.backgroundColor).toBeDefined();
  // The middle button sits between the other two, inside the capsule padding.
  const wrapper = app.layout("id:native-capsule-actions");
  const one = app.layout("id:capsule-one");
  const mid = app.layout("id:capsule-two");
  const three = app.layout("id:capsule-three");
  expectInsideCapsule(one, wrapper);
  expectInsideCapsule(mid, wrapper);
  expectInsideCapsule(three, wrapper);
  expect(mid!.x).toBeGreaterThanOrEqual(one!.x + one!.width);
  expect(three!.x).toBeGreaterThanOrEqual(mid!.x + mid!.width);
  expect(app.texts("id:capsule-selection").join("")).toBe("Selected: two");
});

test("capsule: the last of three toolbar actions selected — every capsule button is pill-radius and the last stays inside the capsule's right padding", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: env({ select: "three" }) });
  expectPill(app, "id:capsule-one");
  expectPill(app, "id:capsule-two");
  expectPill(app, "id:capsule-three");
  const wrapper = app.layout("id:native-capsule-actions");
  const last = app.layout("id:capsule-three");
  expectInsideCapsule(last, wrapper);
  expect(app.texts("id:capsule-selection").join("")).toBe("Selected: three");
});

test("capsule: a selected IconButton in toolbarLeading follows the pill's inner curve and stays inside its capsule padding", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: env({ select: "none", icon: true }) });
  expectPill(app, "id:capsule-leading-icon");
  expectPill(app, "id:capsule-one");
  expectPill(app, "id:capsule-two");
  expectPill(app, "id:capsule-three");
  expectInsideCapsule(app.layout("id:capsule-leading-icon"), app.layout("id:native-capsule-leading"));
});

test("capsule: unselected capsule buttons are pill-radius too (hover/selected share the pill outline), while a button outside any capsule keeps R.control 11", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: env({ select: "none" }) });
  // Unselected capsule actions all take the capsule pill radius (so the hover
  // fill paints a pill, matching the selected pane); the leading icon too.
  expectPill(app, "id:capsule-one");
  expectPill(app, "id:capsule-two");
  expectPill(app, "id:capsule-three");
  expectPill(app, "id:capsule-leading-icon");
  // The default (no provider) is unchanged: a plain selected Btn outside any
  // capsule keeps its own R.control 11.
  expectControl(app, "id:plain-selected");
  expectControl(app, "id:plain-unselected");
  await app.press("id:plain-selected");
  await app.wait(40);
  expectControl(app, "id:plain-selected");
  // Hover keeps the pill: hoverStyle only changes the fill (the hovered view's
  // own corners clip it), so an unselected capsule button stays 996.
  await app.hover("id:capsule-three");
  await app.wait(60);
  expectPill(app, "id:capsule-three");
});
