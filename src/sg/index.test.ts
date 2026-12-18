import { expect, test } from "nsh/test";
import * as sg from "./index";
import type { AppShellProps, IconName, NativeShellProps, ShellBrand, ShellItem } from "./index";

// The barrel is a contract: every symbol below is named by INTEGRATION.md and
// is imported through `./index`. The assertions check values and pure helper
// results, so a missing export, a renamed material or a dropped curve fails.

const iconName: IconName = "check";

test("the barrel exports every UI primitive", () => {
  const primitives = [sg.Pane, sg.Panel, sg.PopoverPane, sg.Btn, sg.Chip, sg.Field, sg.Section, sg.Demo, sg.Divider, sg.Kbd, sg.Dot, sg.Row, sg.Swatch];
  expect(primitives.length).toBe(13);
  for (const primitive of primitives) expect(typeof primitive).toBe("function");
});

test("the barrel exports the material recipes and constants", () => {
  const recipes = [
    sg.pane,
    sg.panel,
    sg.popover,
    sg.control,
    sg.barSurface,
    sg.field,
    sg.primary,
    sg.primaryDown,
    sg.ink,
    sg.well,
    sg.knob,
    sg.selected,
    sg.hovered,
    sg.badge,
  ];
  for (const recipe of recipes) expect(typeof recipe).toBe("function");

  expect(sg.R).toEqual({ card: 14, control: 11, pill: 999 });
  expect(sg.BLUR).toEqual({ pane: "blur(26px) saturate(180%)", control: "blur(14px)" });
  expect(sg.cornerCurve).toBe("continuous");
  expect(sg.corners(8)).toEqual({ borderRadius: 8, borderCurve: "continuous" });
  expect(sg.corners(8).borderCurve).toBe(sg.cornerCurve);
  expect(sg.corners(sg.R.card).borderRadius).toBe(14);

  // `pressed` is a value, `selected` a recipe: both are exported exactly once,
  // from ./materials, and both keep their documented shape.
  expect(sg.pressed).toEqual({ opacity: 0.72 });
  expect(sg.selected).not.toBe(sg.pressed);
  expect(typeof sg.text).toBe("object");
  for (const role of [sg.text.title, sg.text.body, sg.text.muted, sg.text.faint, sg.text.accent]) {
    expect(typeof role).toBe("function");
  }
});

test("the barrel exports Icon and the IconName union", () => {
  expect(typeof sg.Icon).toBe("function");
  expect(iconName).toBe("check");
});

test("the barrel exports the progressive-blur helpers", () => {
  for (const helper of [sg.ProgressiveBlur, sg.buildRows, sg.fallbackRows, sg.nativeMode, sg.backdropBlurAvailable]) {
    expect(typeof helper).toBe("function");
  }
  const rows = sg.buildRows({ count: 3, maxBlur: 8, dir: "top", mode: "blur", onMask: -1 });
  expect(rows.length).toBe(3);
  expect(rows.map((row) => row.meta.blur)).toEqual([2, 4, 8]);
  expect(rows.map((row) => row.id)).toEqual(["top:blur:3:0", "top:blur:3:1", "top:blur:3:2"]);
});

test("the barrel exports the public layout", () => {
  expect(typeof sg.AppShell).toBe("function");
  expect(typeof sg.groupItems).toBe("function");

  // The layout contract is typed through the barrel: items, brand and props.
  const item: ShellItem = { id: "start", title: "Start", icon: "sparkles", group: "Start" };
  const brand: ShellBrand = { name: "Solid Glass", subtitle: "Demo", glyph: "S" };
  const props: AppShellProps = { items: [item], activeId: item.id, onNavigate: () => {}, brand };
  expect(props.items.length).toBe(1);
  expect(sg.groupItems(props.items).map((group) => group.group)).toEqual(["Start"]);
});

test("the barrel exports the native-app layout", () => {
  expect(typeof sg.NativeShell).toBe("function");

  const item: ShellItem = { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox", count: 12 };
  const props: NativeShellProps = { items: [item], activeId: item.id, onNavigate: () => {}, mobileNavMax: 4 };
  expect(props.items[0].count).toBe(12);
  expect(sg.groupItems(props.items).map((group) => group.group)).toEqual(["Mailbox"]);
});

test("the barrel exports the window helpers", () => {
  expect(sg.APP_BAR_HEIGHT).toBe(44);
  expect(sg.RAIL_COMPACT_BREAKPOINT).toBe(960);
  expect(sg.RAIL_DRAWER_BREAKPOINT).toBe(600);
  expect(sg.railModeFor(1440, "regular", true)).toBe("full");
  expect(sg.railModeFor(599, "regular", true)).toBe("drawer");
  expect(sg.windowBarHeight(false, 0, 47)).toBe(91);
  expect(sg.insetsLabel({ top: 47, right: 0, bottom: 34, left: 0 })).toBe("47 / 0 / 34 / 0 pt");
  expect(typeof sg.contentPaddingFor).toBe("function");
  expect(typeof sg.titleBarRoom).toBe("function");
  expect(typeof sg.toolbarControlInset).toBe("function");
  expect(sg.toolbarControlInset({ left: 0, right: 138 }, true).right).toBe(138);
  expect(typeof sg.railWidthFor).toBe("function");
  // The sidebar material decision: native glass only on macOS/Windows/iOS.
  expect(typeof sg.systemGlassAvailable).toBe("function");
  expect(sg.systemGlassAvailable("macos")).toBe(true);
  expect(sg.systemGlassAvailable("windows")).toBe(true);
  expect(sg.systemGlassAvailable("ios")).toBe(true);
  expect(sg.systemGlassAvailable("web")).toBe(false);
  expect(sg.systemGlassAvailable("linux")).toBe(false);
});
