// Button head/tail icon slots and rounded-end optical padding, driven through
// the live fixtures: custom nodes vs string icons, loading, the control/pill
// geometry and the LiquidButton fallback + native tiers. Optical numbers are
// pinned by a pure table and by hand-checkable measured end positions (a
// label's x, right gap and icon-box x from `app.layout`), never by a constant
// the implementation itself produced.

import { expect, open, test } from "nsh/test";
import { opticalEndInset } from "./base";

test("opticalEndInset: the geometric table and edge cases", () => {
  // Pill caps: 40 pt tall (cap 20). Real label line boxes: lg 18 -> 2; the
  // video's 21.3 text -> 3; 24 -> 4; 16 -> 2; content reaching the top edge
  // -> the full 20.
  expect(opticalEndInset(20, 40, 18)).toBe(2);
  expect(opticalEndInset(20, 40, 21.3)).toBe(3);
  expect(opticalEndInset(20, 40, 24)).toBe(4);
  expect(opticalEndInset(20, 40, 16)).toBe(2);
  expect(opticalEndInset(20, 40, 40)).toBe(20);
  // Control caps: radius 11. Real label line boxes: sm 28/15 -> 1; md 34/16.8
  // -> 0; lg 40/18 -> 0.
  expect(opticalEndInset(11, 28, 15)).toBe(1);
  expect(opticalEndInset(11, 34, 16.8)).toBe(0);
  expect(opticalEndInset(11, 40, 18)).toBe(0);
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

  // The md custom box is 16 x 16; the 10 px mark sits centred (3 pt in).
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
  expect(head?.width).toBe(16);
  expect(head?.height).toBe(16);
  expect(tail?.width).toBe(16);
  expect(app.layout("id:mark-custom-head")?.x).toBe((head?.x ?? 0) + 3);
  expect((head?.x ?? 0) < (label?.x ?? 0)).toBe(true);
  expect((tail?.x ?? 0) > (label?.x ?? 0)).toBe(true);
  // Control md ends are the base 14 (optical inset 0); gap 7. The head box
  // starts 14 pt from the left edge; the label starts 14 + 16 + 7 = 37.
  expect(Math.round((head?.x ?? 0) - (button?.x ?? 0))).toBe(14);
  expect(Math.round((label?.x ?? 0) - (button?.x ?? 0))).toBe(37);
  expect(Math.round((label?.x ?? 0) - ((head?.x ?? 0) + (head?.width ?? 0)))).toBe(7);
  expect(Math.round((tail?.x ?? 0) - ((label?.x ?? 0) + (label?.width ?? 0)))).toBe(7);
  expect(Math.round((button?.x ?? 0) + (button?.width ?? 0) - ((tail?.x ?? 0) + (tail?.width ?? 0)))).toBe(14);
  // A string IconName still draws through Icon: no custom box exists for the
  // string button's icon/iconRight slots, and the button keeps its 34 pt height.
  expect(app.shows("id:string-md")).toBe(true);
  expect(app.shows("id:string-md-icon")).toBe(false);
  expect(app.shows("id:string-md-icon-right")).toBe(false);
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
  // Button with only an icon: the control md left end takes the content wedge
  // 14 + opticalEndInset(11, 34, 16.8) = 14 (the simple rule; icon box 16),
  // the empty right end keeps 14 -> width 14 + 16 + 14 = 44.
  expect(app.layout("id:icon-only")?.width).toBe(44);
  expect(app.layout("id:icon-only")?.height).toBe(34);
  expect(app.layout("id:icon-only-icon")?.x).toBe((app.layout("id:icon-only")?.x ?? 0) + 14);
  expect(app.layout("id:mark-icon-only")?.x).toBe((app.layout("id:icon-only")?.x ?? 0) + 17);
  // A pill with only an icon: icon end 17 - 8 = 9, base right 14 -> 39.
  expect(app.layout("id:pill-icon-only")?.width).toBe(39);
  expect(app.layout("id:ctl-icon-only")?.width).toBe(44);
  // IconButton: the custom node renders in its fixed box; the button stays a
  // 32 pt md square with the 16 pt box centred (8 pt each side).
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

  // md height 34, base 14, gap 7, icon 16, real label block 16.8:
  // pill icon end 17 - 8 = 9; pill content end 14 + 2 = 16; control ends 14.
  // Pill icon+label: label starts 9 + 16 + 7 = 32 and ends 16 from the right.
  expect(gap("pill-icon-label", "Pill label", "left")).toBe(32);
  expect(gap("pill-icon-label", "Pill label", "right")).toBe(16);
  // Control icon+label: label starts 14 + 16 + 7 = 37 and ends 14 from the right.
  expect(gap("ctl-icon-label", "Ctl label", "left")).toBe(37);
  expect(gap("ctl-icon-label", "Ctl label", "right")).toBe(14);
  // A label-only control keeps 14/14; a label-only pill takes 16/16.
  expect(gap("ctl-label-only", "Ctl only", "left")).toBe(14);
  expect(gap("ctl-label-only", "Ctl only", "right")).toBe(14);
  expect(gap("pill-label-only", "Pill only", "left")).toBe(16);
  expect(gap("pill-label-only", "Pill only", "right")).toBe(16);
  // A pill right icon: from the label's end the gap 7 + the 16 icon box + the
  // 9 pt cap-centre end inset = 32; the label starts at its content end 16.
  expect(gap("md-pill-right", "Right", "right")).toBe(32);
  expect(gap("md-pill-right", "Right", "left")).toBe(16);
  // leading is an arbitrary node and takes the content end rule on a pill:
  // 16 pt left gap, then the 10 pt mark, the 7 pt gap and the label at 33.
  const leadButton = app.layout("id:pill-leading");
  const leadMark = app.layout("id:mark-pill-leading");
  const leadLabel = app.layout("text:Pill lead");
  expect(Boolean(leadButton && leadMark && leadLabel)).toBe(true);
  expect(Math.round((leadMark?.x ?? 0) - (leadButton?.x ?? 0))).toBe(16);
  expect(Math.round((leadLabel?.x ?? 0) - (leadButton?.x ?? 0))).toBe(16 + 10 + 7);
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
  // sm: pill icon end 14 - 7 = 7, content end 10 + 2 = 12; control ends
  // 10 + 1 = 11; gap 5. Sm pill: label starts 7 + 14 + 5 = 26, ends 12.
  expect(gap("sm-pill", "Sm pill", "left")).toBe(26);
  expect(gap("sm-pill", "Sm pill", "right")).toBe(12);
  expect(gap("sm-ctl", "Sm ctl", "left")).toBe(11 + 14 + 5);
  expect(gap("sm-ctl", "Sm ctl", "right")).toBe(11);
  // lg: pill icon end 20 - 9 = 11, content end 18 + 2 = 20; control ends 18;
  // gap 8. Lg pill: label starts 11 + 18 + 8 = 37, ends 20.
  expect(gap("lg-pill", "Lg pill", "left")).toBe(37);
  expect(gap("lg-pill", "Lg pill", "right")).toBe(20);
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
  // Btn's natural layout height stays 33 md / 25 sm; its optical height
  // (16.8 label block + 2 x 8 rounded to 33 md, 14.4 + 2 x 5 rounded to 24 sm)
  // drives the padding: control ends 14, pill content ends 16, pill icon end
  // 16.5 - 8 = 8.5 -> 9; gap 6, icon 16.
  expect(btn?.height).toBe(33);
  expect(app.layout("id:btn-sm")?.height).toBe(25);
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
  expect(gap("btn-pill-label", "Btn pill label", "left")).toBe(16);
  expect(gap("btn-pill-label", "Btn pill label", "right")).toBe(16);
  // Btn md pill icon end 9; label starts 9 + 16 + 6 = 31, ends 16 from the right.
  expect(gap("btn-pill", "Btn pill", "left")).toBe(9 + 16 + 6);
  expect(gap("btn-pill", "Btn pill", "right")).toBe(16);
  // Btn sm: fixed 24 height, control ends 10 + opticalEndInset(11, 24, 14.4) = 12.
  expect(gap("btn-sm", "Btn sm", "left")).toBe(12 + 14 + 6);
  expect(gap("btn-sm", "Btn sm", "right")).toBe(6 + 14 + 12);
  // Btn sm pill: optical height 24, pill icon end 12 - 7 = 5, pill content end
  // 10 + opticalEndInset(12, 24, 14.4) = 12; gap 6, icon 14. The label starts
  // 5 + 14 + 6 = 25 and ends 12 from the right; the natural layout height is 25.
  expect(gap("btn-pill-sm", "Btn pill sm", "left")).toBe(5 + 14 + 6);
  expect(gap("btn-pill-sm", "Btn pill sm", "right")).toBe(12);
  expect(app.layout("id:btn-pill-sm")?.height).toBe(25);
  expect(app.viewStyle("id:btn-pill-sm")?.cornerRadii).toEqual([999, 999, 999, 999]);

  await app.press("label:Btn");
  expect(app.shows("text:Presses: 1")).toBe(true);
});

test("LiquidButton fallback: custom nodes on both slots, capsule -> pill, rounded -> control", async () => {
  const app = await open("./icon-slots.fixture.tsx", { width: 1000, height: 700, platform: "macos" });

  // glass="off" is the kit Button fallback: capsule maps to pill geometry and
  // its radius; rounded keeps R.control 11. The fallback paints a solid fill.
  expect(app.viewStyle("id:liquid-pill-label")?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(app.viewStyle("id:liquid-rounded-label")?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(app.viewStyle("id:liquid-custom")?.backgroundColor).toBeDefined();
  expect(app.shows("id:mark-liquid-head")).toBe(true);
  expect(app.shows("id:mark-liquid-tail")).toBe(true);
  expect(app.layout("id:liquid-custom-icon")?.width).toBe(16);
  expect(app.layout("id:liquid-custom-icon-right")?.width).toBe(16);
  const label = app.layout("text:Liquid custom");
  const tail = app.layout("id:liquid-custom-icon-right");
  const head = app.layout("id:liquid-custom-icon");
  const button = app.layout("id:liquid-custom");
  expect(Boolean(label && tail && head && button)).toBe(true);
  expect((tail?.x ?? 0) > (label?.x ?? 0)).toBe(true);
  // Capsule fallback = md pill: left icon end 9, right icon end 9, gap 7.
  expect(Math.round((head?.x ?? 0) - (button?.x ?? 0))).toBe(9);
  expect(Math.round((label?.x ?? 0) - ((head?.x ?? 0) + (head?.width ?? 0)))).toBe(7);
  expect(Math.round((tail?.x ?? 0) - ((label?.x ?? 0) + (label?.width ?? 0)))).toBe(7);
  expect(Math.round((button?.x ?? 0) + (button?.width ?? 0) - ((tail?.x ?? 0) + (tail?.width ?? 0)))).toBe(9);
  // Icon-only fallback = pill: 9 + 16 + base 14 = 39.
  expect(app.layout("id:liquid-icon-only")?.width).toBe(39);
  // The leading slot takes the pill content end 16: mark at 16, label at 16 + 10 + 7.
  const leadButton = app.layout("id:liquid-leading");
  const leadMark = app.layout("id:mark-liquid-leading");
  const leadLabel = app.layout("text:Liquid lead");
  expect(Boolean(leadButton && leadMark && leadLabel)).toBe(true);
  expect(Math.round((leadMark?.x ?? 0) - (leadButton?.x ?? 0))).toBe(16);
  expect(Math.round((leadLabel?.x ?? 0) - (leadButton?.x ?? 0))).toBe(16 + 10 + 7);
  // Rounded label+icon: control md ends 14, label starts 14 + 16 + 7 = 37.
  expect(Math.round((app.layout("text:Liquid rounded")?.x ?? 0) - (app.layout("id:liquid-rounded-label")?.x ?? 0))).toBe(37);
  await app.press("label:Liquid custom");
  expect(app.shows("text:Presses: 1")).toBe(true);
});

const MACOS27 = { nsh: { platform: { name: "macos", os: "macos", version: "27.0", idiom: "desktop", desktop: true, catalyst: false } } } as any;

test("LiquidButton native tier: custom nodes and optical padding follow the capsule/rounded shape", async () => {
  // No glass="off" on this fixture: macOS 27 resolves to the interactive
  // liquid tier. Prove it is the native glass (transparent, no border, inset
  // light line), not the painted fallback.
  const app = await open("./icon-slots-native.fixture.tsx", { width: 1000, height: 700, platform: "macos", modules: MACOS27 });

  const native = app.viewStyle("id:native-liquid-custom");
  expect(native?.backgroundColor).toBeUndefined();
  expect(native?.borderWidths).toBeUndefined();
  expect((native?.boxShadow ?? []).some((layer) => layer.inset && layer.spread === 0.5)).toBe(true);
  expect(app.shows("id:native-mark-head")).toBe(true);
  expect(app.shows("id:native-mark-tail")).toBe(true);
  expect(app.layout("id:native-liquid-custom-icon")?.width).toBe(16);
  expect(app.layout("id:native-liquid-custom-icon-right")?.width).toBe(16);
  const label = app.layout("text:Native custom");
  const head = app.layout("id:native-liquid-custom-icon");
  const tail = app.layout("id:native-liquid-custom-icon-right");
  const button = app.layout("id:native-liquid-custom");
  expect(Boolean(label && head && tail && button)).toBe(true);
  expect(Math.round((head?.x ?? 0) - (button?.x ?? 0))).toBe(9);
  expect(Math.round((label?.x ?? 0) - ((head?.x ?? 0) + (head?.width ?? 0)))).toBe(7);
  expect(Math.round((tail?.x ?? 0) - ((label?.x ?? 0) + (label?.width ?? 0)))).toBe(7);
  expect(Math.round((button?.x ?? 0) + (button?.width ?? 0) - ((tail?.x ?? 0) + (tail?.width ?? 0)))).toBe(9);
  // The native capsule keeps the 999 pill radius; the rounded one 11.
  expect(app.viewStyle("id:native-liquid-pill-label")?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(app.viewStyle("id:native-liquid-rounded")?.cornerRadii).toEqual([11, 11, 11, 11]);
  // Rounded label+icon: control md ends 14, label starts 14 + 16 + 7 = 37.
  expect(Math.round((app.layout("text:Native rounded")?.x ?? 0) - (app.layout("id:native-liquid-rounded")?.x ?? 0))).toBe(37);
  // Icon-only capsule: 9 + 16 + base 14 = 39.
  expect(app.layout("id:native-liquid-icon-only")?.width).toBe(39);
  // Leading slot takes the pill content end 16.
  const leadButton = app.layout("id:native-liquid-leading");
  const leadMark = app.layout("id:native-mark-leading");
  const leadLabel = app.layout("text:Native lead");
  expect(Boolean(leadButton && leadMark && leadLabel)).toBe(true);
  expect(Math.round((leadMark?.x ?? 0) - (leadButton?.x ?? 0))).toBe(16);
  expect(Math.round((leadLabel?.x ?? 0) - (leadButton?.x ?? 0))).toBe(16 + 10 + 7);
  await app.press("label:Native custom");
  expect(app.shows("text:Presses: 1")).toBe(true);
});
