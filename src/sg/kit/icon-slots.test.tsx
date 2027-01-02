// Button head/tail icon slots and rounded-end optical padding, driven through
// the live fixture: custom nodes vs string icons, loading, the control/pill
// geometry and the LiquidButton delegation. Optical numbers are pinned by pure
// table tests and measured end positions (a label's x and its right gap), not
// by style objects.

import { expect, open, test } from "nsh/test";
import { opticalEndInset } from "./base";

test("opticalEndInset: the geometric table and edge cases", () => {
  // Pill caps: 40 pt tall, text block 21.3, radius 20 -> 3; content 24 -> 4;
  // content reaching the top edge -> the full 20; content 16 -> 2.
  expect(opticalEndInset(20, 40, 21.3)).toBe(3);
  expect(opticalEndInset(20, 40, 24)).toBe(4);
  expect(opticalEndInset(20, 40, 16)).toBe(2);
  expect(opticalEndInset(20, 40, 40)).toBe(20);
  // Control caps: 34 pt tall, contentHeight 19.88, radius 11 -> 1; 28 pt, 17.75 -> 2; 40 pt, 21.3 -> 0.
  expect(opticalEndInset(11, 34, 19.88)).toBe(1);
  expect(opticalEndInset(11, 28, 17.75)).toBe(2);
  expect(opticalEndInset(11, 40, 21.3)).toBe(0);
  // Degenerate and clamped inputs never throw: non-finite or non-positive give 0.
  expect(opticalEndInset(Number.NaN, 40, 20)).toBe(0);
  expect(opticalEndInset(20, Number.POSITIVE_INFINITY, 20)).toBe(0);
  expect(opticalEndInset(20, 40, Number.NaN)).toBe(0);
  expect(opticalEndInset(0, 40, 20)).toBe(0);
  expect(opticalEndInset(-3, 40, 20)).toBe(0);
  expect(opticalEndInset(20, 0, 20)).toBe(0);
  expect(opticalEndInset(20, 40, 0)).toBe(0);
  // Clamped content and cap: content taller than the button reads the button
  // height; a radius larger than the half-height clamps to the half-height.
  expect(opticalEndInset(20, 40, 100)).toBe(opticalEndInset(20, 40, 40));
  expect(opticalEndInset(999, 40, 24)).toBe(opticalEndInset(20, 40, 24));
});

test("custom head and tail nodes render in the fixed icon box in slot order, and a string icon still draws Icon", async () => {
  const app = await open("./icon-slots.fixture.tsx", { width: 1000, height: 700, platform: "macos" });

  expect(app.shows("id:custom-icon")).toBe(false);
  expect(app.shows("id:custom-md-icon")).toBe(true);
  expect(app.shows("id:custom-md-icon-right")).toBe(true);
  expect(app.shows("id:mark-custom-head")).toBe(true);
  expect(app.shows("id:mark-custom-tail")).toBe(true);
  expect(app.shows("id:custom-md")).toBe(true);
  const head = app.layout("id:custom-md-icon");
  const tail = app.layout("id:custom-md-icon-right");
  const label = app.layout("text:Custom");
  const button = app.layout("id:custom-md");
  expect(Boolean(head && tail && label && button)).toBe(true);
  // The custom node's box is the md icon box (16 x 16), the 10 px mark centred.
  expect(head?.width).toBe(16);
  expect(head?.height).toBe(16);
  expect(tail?.width).toBe(16);
  expect(app.layout("id:mark-custom-head")?.x).toBe((head?.x ?? 0) + 3);
  expect((head?.x ?? 0) < (label?.x ?? 0)).toBe(true);
  expect((tail?.x ?? 0) > (label?.x ?? 0)).toBe(true);
  // Control md: both ends are the icon end 14 + 1 = 15; gap 7.
  expect(Math.round((label?.x ?? 0) - ((head?.x ?? 0) + (head?.width ?? 0)))).toBe(7);
  expect(Math.round((tail?.x ?? 0) - ((label?.x ?? 0) + (label?.width ?? 0)))).toBe(7);
  // A string IconName still draws through Icon: no custom box exists, and the
  // button keeps its 34 pt md height.
  expect(app.shows("id:string-md")).toBe(true);
  expect(app.layout("id:string-md")?.height).toBe(34);

  await app.press("id:custom-md");
  expect(app.shows("text:Presses: 1")).toBe(true);
});

test("loading takes only the head slot: the spinner replaces icon, iconRight keeps rendering", async () => {
  const app = await open("./icon-slots.fixture.tsx", { width: 1000, height: 700, platform: "macos" });

  expect(app.shows("id:loading-right")).toBe(true);
  // The head custom node is not rendered while loading; the tail box and mark are.
  expect(app.shows("id:mark-loading-head")).toBe(false);
  expect(app.shows("id:mark-loading-tail")).toBe(true);
  expect(app.layout("id:loading-right-icon-right")?.width).toBe(16);
  expect(app.accessibility("id:loading-right")?.busy).toBe(true);
  // The tail slot sits after the label, so it is still right of the text.
  const label = app.layout("text:Saving");
  const tail = app.layout("id:mark-loading-tail");
  expect((tail?.x ?? 0) > (label?.x ?? 0)).toBe(true);
});

test("custom nodes and the string icon: sm/lg boxes, icon-only and IconButton", async () => {
  const app = await open("./icon-slots.fixture.tsx", { width: 1000, height: 700, platform: "macos" });

  // The custom box follows the size's icon metric: 14 sm, 18 lg.
  expect(app.layout("id:custom-sm-icon")?.width).toBe(14);
  expect(app.layout("id:custom-lg-icon")?.width).toBe(18);
  expect(app.layout("id:mark-custom-sm")?.x).toBe((app.layout("id:custom-sm-icon")?.x ?? 0) + 2);
  // Button with only an icon: the left end is the icon end (md control 15),
  // the empty right end keeps the base 14 -> width 15 + 16 + 14 = 45.
  expect(app.layout("id:icon-only")?.width).toBe(45);
  expect(app.layout("id:icon-only")?.height).toBe(34);
  expect(app.layout("id:icon-only-icon")?.x).toBe((app.layout("id:icon-only")?.x ?? 0) + 15);
  expect(app.layout("id:mark-icon-only")?.x).toBe((app.layout("id:icon-only")?.x ?? 0) + 18);
  // A pill with only an icon: 9 + 16 + 14 = 39.
  expect(app.layout("id:pill-icon-only")?.width).toBe(39);
  expect(app.layout("id:ctl-icon-only")?.width).toBe(45);
  // IconButton: the custom node renders in its fixed box; the button stays a
  // 32 pt md square with the 16 pt box centred.
  expect(app.layout("id:icon-button-custom")?.width).toBe(32);
  expect(app.layout("id:icon-button-custom")?.height).toBe(32);
  expect(app.layout("id:icon-button-custom-icon")?.width).toBe(16);
  expect(app.layout("id:mark-icon-button")?.x).toBe((app.layout("id:icon-button-custom")?.x ?? 0) + 11);
  expect(app.shows("id:icon-button-string")).toBe(true);
  expect(app.layout("id:icon-button-string")?.width).toBe(32);
});

test("pill vs control optical end padding at md: measured label-to-edge gaps", async () => {
  const app = await open("./icon-slots.fixture.tsx", { width: 1000, height: 700, platform: "macos" });

  const gap = (button: string, text: string, side: "left" | "right") => {
    const b = app.layout(`id:${button}`);
    const t = app.layout(`text:${text}`);
    expect(Boolean(b && t)).toBe(true);
    if (side === "left") return Math.round((t?.x ?? 0) - (b?.x ?? 0));
    return Math.round((b?.x ?? 0) + (b?.width ?? 0) - ((t?.x ?? 0) + (t?.width ?? 0)));
  };

  // md pill height 34, base 14, gap 7, icon 16, content 19.88:
  // icon end 17 - 8 = 9; content end 14 + 3 = 17; control ends 14 + 1 = 15.
  // Pill icon+label: label starts at 9 + 16 + 7 = 32 and ends 17 from the right.
  expect(gap("pill-icon-label", "Pill label", "left")).toBe(32);
  expect(gap("pill-icon-label", "Pill label", "right")).toBe(17);
  // Control icon+label: both ends 15 and the label starts at 15 + 16 + 7 = 38.
  expect(gap("ctl-icon-label", "Ctl label", "left")).toBe(38);
  expect(gap("ctl-icon-label", "Ctl label", "right")).toBe(15);
  // A label is content even without an icon: the control content end takes
  // 14 + 1 = 15, the pill content end 14 + 3 = 17.
  expect(gap("ctl-label-only", "Ctl only", "left")).toBe(15);
  expect(gap("ctl-label-only", "Ctl only", "right")).toBe(15);
  expect(gap("pill-label-only", "Pill only", "left")).toBe(17);
  expect(gap("pill-label-only", "Pill only", "right")).toBe(17);
  // A pill right icon: from the label's end the gap 7 + the 16 icon box + the
  // 9 pt cap-centre end inset = 32; the label starts at its content end 17.
  expect(gap("md-pill-right", "Right", "right")).toBe(32);
  expect(gap("md-pill-right", "Right", "left")).toBe(17);
});

test("pill vs control optical end padding at sm and lg: measured label-to-edge gaps", async () => {
  const app = await open("./icon-slots.fixture.tsx", { width: 1000, height: 700, platform: "macos" });

  const gap = (button: string, text: string, side: "left" | "right") => {
    const b = app.layout(`id:${button}`);
    const t = app.layout(`text:${text}`);
    expect(Boolean(b && t)).toBe(true);
    if (side === "left") return Math.round((t?.x ?? 0) - (b?.x ?? 0));
    return Math.round((b?.x ?? 0) + (b?.width ?? 0) - ((t?.x ?? 0) + (t?.width ?? 0)));
  };
  // sm: pill icon end 14 - 7 = 7, content end 10 + 3 = 13; control ends 10 + 2
  // = 12; gap 5. Sm pill: label starts 7 + 14 + 5 = 26, ends 13 from the right.
  expect(gap("sm-pill", "Sm pill", "left")).toBe(26);
  expect(gap("sm-pill", "Sm pill", "right")).toBe(13);
  expect(gap("sm-ctl", "Sm ctl", "left")).toBe(12 + 14 + 5);
  expect(gap("sm-ctl", "Sm ctl", "right")).toBe(12);
  // lg: pill icon end 20 - 9 = 11, content end 18 + 3 = 21; control end 18 + 0
  // = 18; gap 8. Lg pill: label starts 11 + 18 + 8 = 37, ends 21.
  expect(gap("lg-pill", "Lg pill", "left")).toBe(37);
  expect(gap("lg-pill", "Lg pill", "right")).toBe(21);
  expect(gap("lg-ctl", "Lg ctl", "left")).toBe(18 + 18 + 8);
  expect(gap("lg-ctl", "Lg ctl", "right")).toBe(18);
});

test("pill shape radius, corners and the md/lg/sm heights", async () => {
  const app = await open("./icon-slots.fixture.tsx", { width: 1000, height: 700, platform: "macos" });

  expect(app.viewStyle("id:pill-icon-label")?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(app.viewStyle("id:ctl-icon-label")?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(app.viewStyle("id:btn-pill")?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(app.viewStyle("id:btn-string")?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(app.layout("id:sm-pill")?.height).toBe(28);
  expect(app.layout("id:lg-pill")?.height).toBe(40);
  expect(app.layout("id:pill-icon-label")?.height).toBe(34);
});

test("Btn takes custom head/tail nodes, a string icon and the pill shape", async () => {
  const app = await open("./icon-slots.fixture.tsx", { width: 1000, height: 700, platform: "macos" });

  expect(app.layout("id:btn-custom-icon")?.width).toBe(16);
  expect(app.layout("id:btn-custom-icon-right")?.width).toBe(16);
  expect(app.shows("id:mark-btn-head")).toBe(true);
  expect(app.shows("id:mark-btn-tail")).toBe(true);
  const btn = app.layout("id:btn-custom");
  const head = app.layout("id:btn-custom-icon");
  const label = app.layout("text:Btn");
  const tail = app.layout("id:btn-custom-icon-right");
  expect(Boolean(btn && head && label && tail)).toBe(true);
  expect((head?.x ?? 0) < (label?.x ?? 0)).toBe(true);
  expect((tail?.x ?? 0) > (label?.x ?? 0)).toBe(true);

  // Btn's md geometry: height 35.88, control inset 0 so content end 14, pill
  // content end 14 + 3 = 17; sm both content ends 10 + 2 = 12.
  const gap = (button: string, text: string, side: "left" | "right") => {
    const b = app.layout(`id:${button}`);
    const t = app.layout(`text:${text}`);
    expect(Boolean(b && t)).toBe(true);
    if (side === "left") return Math.round((t?.x ?? 0) - (b?.x ?? 0));
    return Math.round((b?.x ?? 0) + (b?.width ?? 0) - ((t?.x ?? 0) + (t?.width ?? 0)));
  };
  expect(gap("btn-custom", "Btn", "left")).toBe(14 + 16 + 6);
  expect(gap("btn-custom", "Btn", "right")).toBe(6 + 16 + 14);
  expect(gap("btn-control-label", "Btn control", "left")).toBe(14);
  expect(gap("btn-control-label", "Btn control", "right")).toBe(14);
  expect(gap("btn-pill-label", "Btn pill label", "left")).toBe(17);
  expect(gap("btn-pill-label", "Btn pill label", "right")).toBe(17);
  // Btn md height 35.88: pill icon end 17.94 - 8 = 9.94 -> 10; pill content 17.
  expect(gap("btn-pill", "Btn pill", "left")).toBe(10 + 16 + 6);
  expect(gap("btn-pill", "Btn pill", "right")).toBe(17);
  // Btn sm height 27.04, control inset 11 -> 2 so ends 12; its iconRight is
  // 6 gap + 14 box + 12 end = 32 from the label.
  expect(gap("btn-sm", "Btn sm", "left")).toBe(12 + 14 + 6);
  expect(gap("btn-sm", "Btn sm", "right")).toBe(6 + 14 + 12);

  await app.press("label:Btn");
  expect(app.shows("text:Presses: 1")).toBe(true);
});

test("LiquidButton fallback: custom nodes on both slots, capsule -> pill, rounded -> control", async () => {
  const app = await open("./icon-slots.fixture.tsx", { width: 1000, height: 700, platform: "macos" });

  // glass="off" is the kit Button fallback: capsule maps to pill geometry and
  // its radius; rounded keeps R.control 11.
  expect(app.viewStyle("id:liquid-pill-label")?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(app.viewStyle("id:liquid-rounded-label")?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(app.shows("id:mark-liquid-head")).toBe(true);
  expect(app.shows("id:mark-liquid-tail")).toBe(true);
  expect(app.layout("id:liquid-custom-icon")?.width).toBe(16);
  expect(app.layout("id:liquid-custom-icon-right")?.width).toBe(16);
  const label = app.layout("text:Liquid custom");
  const tail = app.layout("id:liquid-custom-icon-right");
  const head = app.layout("id:liquid-custom-icon");
  expect((tail?.x ?? 0) > (label?.x ?? 0)).toBe(true);
  // Capsule fallback = md pill: left icon end 9, right icon end 9, gap 7.
  expect(Math.round((label?.x ?? 0) - ((head?.x ?? 0) + (head?.width ?? 0)))).toBe(7);
  expect(Math.round((tail?.x ?? 0) - ((label?.x ?? 0) + (label?.width ?? 0)))).toBe(7);
  expect(Math.round((head?.x ?? 0) - (app.layout("id:liquid-custom")?.x ?? 0))).toBe(9);
  // Icon-only fallback = pill: 9 + 16 + base 14 = 39.
  expect(app.layout("id:liquid-icon-only")?.width).toBe(39);
  // A rounded label+icon: left icon end 15, content end 15 (md control).
  expect(app.viewStyle("id:liquid-rounded-label")?.cornerRadii).toEqual([11, 11, 11, 11]);
  await app.press("label:Liquid custom");
  expect(app.shows("text:Presses: 1")).toBe(true);
});

const MACOS27 = { nsh: { platform: { name: "macos", os: "macos", version: "27.0", idiom: "desktop", desktop: true, catalyst: false } } } as any;

test("LiquidButton native tier: custom nodes and optical padding follow the capsule/rounded shape", async () => {
  const app = await open("./icon-slots.fixture.tsx", { width: 1000, height: 700, platform: "macos", modules: MACOS27 });

  // glass="off" has no native tier; the default capsule on macOS 27 is the
  // interactive glass tier with custom nodes passed through in the fixed box.
  expect(app.shows("id:mark-liquid-head")).toBe(true);
  expect(app.shows("id:mark-liquid-tail")).toBe(true);
  expect(app.layout("id:liquid-custom-icon")?.width).toBe(16);
  expect(app.layout("id:liquid-custom-icon-right")?.width).toBe(16);
  const label = app.layout("text:Liquid custom");
  const head = app.layout("id:liquid-custom-icon");
  const tail = app.layout("id:liquid-custom-icon-right");
  const button = app.layout("id:liquid-custom");
  expect(Math.round((head?.x ?? 0) - (button?.x ?? 0))).toBe(9);
  expect(Math.round((label?.x ?? 0) - ((head?.x ?? 0) + (head?.width ?? 0)))).toBe(7);
  expect(Math.round((tail?.x ?? 0) - ((label?.x ?? 0) + (label?.width ?? 0)))).toBe(7);
  expect(Math.round((button?.x ?? 0) + (button?.width ?? 0) - ((tail?.x ?? 0) + (tail?.width ?? 0)))).toBe(9);
  // The native capsule keeps the 999 pill radius; the rounded one 11.
  expect(app.viewStyle("id:liquid-pill-label")?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(app.viewStyle("id:liquid-rounded-label")?.cornerRadii).toEqual([11, 11, 11, 11]);
  // Rounded label+icon: left icon end 15, content end 15 (md control).
  expect(app.layout("id:liquid-rounded-label")?.height).toBe(34);
});
