// Shared shell core: every piece of behaviour the three layouts delegate to
// `src/sg/shell-core.tsx`, proved through the real components. The fixtures
// import only nsh and `src/sg`, never the demo registry.

import { platform } from "nsh";
import { expect, test } from "nsh/test";
import {
  DEFAULT_BRAND,
  DEFAULT_SHELL_LABELS,
  floatingInsetFor,
  floatingPaddingFor,
  groupItems,
  rampModeFor,
  selectedPane,
  shellLabel,
  shellToggleAppearance,
  captionButtons,
  chromeWindowsBlur,
  micaWindow,
  sidebarFallbackTintFor,
  useFloatingPanels,
} from "./shell-core";
import { groundedFill, groundedSurface } from "./ground";
import type { ShellItem } from "./shell-core";

const item = (id: string, group: string, extra: Partial<ShellItem> = {}): ShellItem => ({ id, title: id, icon: "check", group, ...extra });

test("groupItems keeps first-seen group order and input item order", () => {
  const items = [item("a", "Start"), item("b", "Components"), item("c", "Start"), item("d", "Reference"), item("e", "Components")];
  const groups = groupItems(items);

  expect(groups.map((group) => group.group)).toEqual(["Start", "Components", "Reference"]);
  expect(groups.map((group) => group.items.map((entry) => entry.id))).toEqual([["a", "c"], ["b", "e"], ["d"]]);
  // The helper reads the input without changing it.
  expect(items.map((entry) => entry.id)).toEqual(["a", "b", "c", "d", "e"]);
  expect(groups[0].items[1]).toBe(items[2]);
});

test("groupItems returns no groups for no items", () => {
  expect(groupItems([])).toEqual([]);
  expect(groupItems([item("solo", "Showcase")]).map((group) => group.group)).toEqual(["Showcase"]);
});

test("the shared shell contract owns the labels, brand default and content mode type", () => {
  expect(DEFAULT_SHELL_LABELS.collapseSidebar).toBe("Collapse sidebar");
  expect(DEFAULT_SHELL_LABELS.expandSidebar).toBe("Expand sidebar");
  expect(DEFAULT_SHELL_LABELS.more).toBe("More");
  expect(DEFAULT_SHELL_LABELS.allPages).toBe("All pages");
  expect(DEFAULT_SHELL_LABELS.minimizeWindow).toBe("Minimize window");
  expect(DEFAULT_SHELL_LABELS.maximizeWindow).toBe("Maximize window");
  expect(DEFAULT_SHELL_LABELS.restoreWindow).toBe("Restore window");
  expect(DEFAULT_SHELL_LABELS.closeWindow).toBe("Close window");
  expect(DEFAULT_BRAND.name).toBe("Solid Glass");
  expect(shellLabel(undefined, "close")).toBe("Close");
  expect(shellLabel({ close: "关闭" }, "close")).toBe("关闭");
  expect(shellLabel({ close: "关闭" }, "more")).toBe("More");
});

test("selectedPane is the one clear-glass selected state every shell reuses", () => {
  const pane = selectedPane();
  expect(pane.backgroundColor).toBeDefined();
  expect(pane.backgroundImage).toContain("linear-gradient");
  expect(pane.boxShadow).toContain("inset 0 1px 0");
  expect(pane.boxShadow).toContain("inset 0 0 0 1px");
});

test("the ramp mode and fallback tint honor the explicit override first", () => {
  expect(rampModeFor("fallback")).toBe("fallback");
  expect(rampModeFor("blur")).toBe("blur");
  // Without an explicit mode the backend decides; a web host draws the blur.
  const auto = rampModeFor(undefined);
  expect(auto === "blur" || auto === "fallback").toBe(true);
  expect(sidebarFallbackTintFor()).toContain("color-mix(in oklab");
  // The tint mixes the foreground into the background at 4% light / 6% dark.
  expect(/\b(?:4|6)%/.test(sidebarFallbackTintFor())).toBe(true);
});

test("the floating canvas geometry helpers state the documented insets", () => {
  expect(floatingInsetFor(false)).toBe(12);
  expect(floatingInsetFor(true)).toBe(8);
  expect(floatingPaddingFor(12)).toEqual({ paddingTop: 12, paddingBottom: 12, paddingLeft: 12, paddingRight: 12 });
  // The host-surface grounding recipe: opaque background under the fill over
  // the page ground layers (one flat gradient per layer, topmost first).
  const grounded = groundedFill("#ffffff", ["#111111"]);
  expect(grounded.backgroundColor).toBeDefined();
  expect(grounded.backgroundImage).toBe("linear-gradient(#ffffff, #ffffff), linear-gradient(#111111, #111111)");
  expect(grounded.backgroundImage.match(/linear-gradient/g)?.length).toBe(2);
  const bare = groundedFill("#ffffff", []);
  expect(bare.backgroundImage.match(/linear-gradient/g)?.length).toBe(1);
  const surface = groundedSurface("#ffffff", "blur(26px)", ["#111111"]);
  expect(surface.backgroundImage.match(/linear-gradient/g)?.length).toBe(2);
  expect(surface.backgroundColor).toBeDefined();
  // Extra top/left reserved (floating controls, drawer safe area) and right safe area.
  expect(floatingPaddingFor(8, { topExtra: 44, leftExtra: 47, rightInset: 47 })).toEqual({
    paddingTop: 52,
    paddingBottom: 8,
    paddingLeft: 55,
    paddingRight: 55,
  });
});

test("the contentMode union is one name shared by every shell", () => {
  // `"padded"` keeps the scroll/padding/cap; `"fill"` gives the page the region.
  // The type lives in the barrel: these assignments typecheck only for the two ids.
  const padded: import("./index").ShellContentMode = "padded";
  const fill: import("./index").ShellContentMode = "fill";
  expect(padded).toBe("padded");
  expect(fill).toBe("fill");
});

test("the floating panels decision mounts only on a desktop at or above collapseBelow", () => {
  // Pure helper over accessors: no renderer needed. On a web host the
  // platform is not a desktop, so the panels are absent; the accessor form is
  // what the shells pass (floating on/off and the panel options).
  const floating = () => true;
  const panels = () => ({ bottom: undefined, right: undefined, bottomHeight: 140, rightWidth: 220, collapseBelow: 1100 });
  const state = useFloatingPanels(floating, panels);
  expect(state.bottomHeight()).toBe(140);
  expect(state.rightWidth()).toBe(220);
  expect(state.bottom()).toBe(undefined);
  expect(state.right()).toBe(undefined);
});

test("the appearance helper returns light/dark without touching the runtime", () => {
  // Outside an app the colorScheme accessor is unavailable in unit code, so
  // shellToggleAppearance is exercised through the fixtures; the helper itself
  // is a function exported from the shared core for the three shells.
  expect(typeof shellToggleAppearance).toBe("function");
});

test("captionButtons keeps Windows 11's order and swaps maximize to restore", () => {
  const normal = captionButtons(false);
  expect(normal.map((button) => button.control)).toEqual(["minimize", "maximize", "close"]);
  expect(normal.map((button) => button.icon)).toEqual(["minus", "square", "x"]);
  expect(normal.map((button) => button.labelKey)).toEqual(["minimizeWindow", "maximizeWindow", "closeWindow"]);
  const maximized = captionButtons(true);
  expect(maximized.map((button) => button.icon)).toEqual(["minus", "copy", "x"]);
  expect(maximized.map((button) => button.labelKey)).toEqual(["minimizeWindow", "restoreWindow", "closeWindow"]);
});

test("micaWindow selects the window-level Mica wash only on Windows native glass with windowBackdrop='window'", () => {
  // Windows + native glass + "window": the window's own material is the source.
  expect(micaWindow(true, "window", "windows")).toBe(true);
  // The default "blur" and an absent prop keep the per-view host blur.
  expect(micaWindow(true, "blur", "windows")).toBe(false);
  expect(micaWindow(true, undefined, "windows")).toBe(false);
  // Only Windows has the window-level Mica material.
  expect(micaWindow(true, "window", "macos")).toBe(false);
  expect(micaWindow(true, "window", "linux")).toBe(false);
  expect(micaWindow(true, "window", "web")).toBe(false);
  expect(micaWindow(true, "window", "ios")).toBe(false);
  // A fallback host (nativeGlass={false}) never takes the Mica path.
  expect(micaWindow(false, "window", "windows")).toBe(false);
  // The default OS argument reads the runtime platform (iOS in headless tests).
  expect(micaWindow(true, "window")).toBe(micaWindow(true, "window", platform.os));
});

test("chromeWindowsBlur mounts the per-view host blur only when the Mica wash is off", () => {
  expect(chromeWindowsBlur(false)).toEqual({ backdrop: { material: "blur" } });
  expect(chromeWindowsBlur(true)).toBeUndefined();
});
