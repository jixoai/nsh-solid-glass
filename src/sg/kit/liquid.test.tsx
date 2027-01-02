// The Liquid Glass contract: the truth table for the tiers, the style recipes
// that carry it, and the live controls on this host. Every live assertion reads
// the app, never a screenshot.

import { expect, open, test } from "nsh/test";
import { token } from "nsh";
import { BLUR, R } from "../materials";
import {
  LIQUID_GLASS_TINT_MAIN_MAX,
  LIQUID_GLASS_TINT_MAX,
  LIQUID_TINT_TABLE,
  LiquidButton,
  LiquidMenu,
  liquidButtonControl,
  liquidControl,
  liquidEdgeShadow,
  liquidGlassEffect,
  liquidInk,
  liquidMenuOrigin,
  liquidPopover,
  liquidTier,
  liquidTint,
  liquidTintFor,
} from "./liquid";

test("the module exports the public controls", () => {
  expect(typeof LiquidButton).toBe("function");
  expect(typeof LiquidMenu).toBe("function");
});

test("liquidTier gates the native material by OS and version", () => {
  // iOS 26+ and macOS 27+ react to presses; macOS 26 is the plain material;
  // every older version falls back. Android is blur-less and glass-less at
  // every API level in nsh 0.11.1 (longbridge/nsh issue 8715), so it always falls
  // back — no glassEffect, no backdropFilter.
  expect(liquidTier({ os: "ios", version: "26.0" })).toBe("interactive");
  expect(liquidTier({ os: "ios", version: "26.4.1" })).toBe("interactive");
  expect(liquidTier({ os: "ios", version: "25.6" })).toBe("fallback");
  expect(liquidTier({ os: "macos", version: "26.0" })).toBe("material");
  expect(liquidTier({ os: "macos", version: "27.0" })).toBe("interactive");
  expect(liquidTier({ os: "macos", version: "27.2.1" })).toBe("interactive");
  expect(liquidTier({ os: "macos", version: "25.4" })).toBe("fallback");
  expect(liquidTier({ os: "android", version: "33" })).toBe("fallback");
  expect(liquidTier({ os: "android", version: "35" })).toBe("fallback");
  expect(liquidTier({ os: "android", version: "32" })).toBe("fallback");
  expect(liquidTier({ os: "android", version: "31" })).toBe("fallback");
  // No native material: Windows, Linux and an unreadable version.
  for (const os of ["windows", "linux"] as const) {
    expect(liquidTier({ os, version: "11" })).toBe("fallback");
  }
  expect(liquidTier({ os: "macos", version: "" })).toBe("fallback");
});

test("web needs an explicit opt-in, and the shader waits for a measured probe", () => {
  expect(liquidTier({ os: "web", webGlass: "off" })).toBe("fallback");
  expect(liquidTier({ os: "web" })).toBe("fallback");
  expect(liquidTier({ os: "web", webGlass: "css" })).toBe("css");
  // `shader` is requested but the probe has not passed: the honest css surface.
  expect(liquidTier({ os: "web", webGlass: "shader", shaders: true, shaderReady: false })).toBe("css");
  expect(liquidTier({ os: "web", webGlass: "shader", shaders: false, shaderReady: true })).toBe("css");
  expect(liquidTier({ os: "web", webGlass: "shader", shaders: true, shaderReady: true })).toBe("shader");
  // `webGlass` is never read on a native tier.
  expect(liquidTier({ os: "macos", version: "27", webGlass: "css" })).toBe("interactive");
});

test("glass off and a terminal always force the Solid Glass fallback", () => {
  expect(liquidTier({ os: "macos", version: "27", glass: "off" })).toBe("fallback");
  expect(liquidTier({ os: "ios", version: "26", glass: "off" })).toBe("fallback");
  expect(liquidTier({ os: "macos", version: "27", terminal: true })).toBe("fallback");
  expect(liquidTier({ os: "web", webGlass: "css", glass: "off" })).toBe("fallback");
});

test("the glassEffect string follows the tier, material, interaction flag and disabled state", () => {
  expect(liquidGlassEffect("interactive", "regular")).toBe("regular interactive");
  expect(liquidGlassEffect("interactive", "clear")).toBe("clear interactive");
  expect(liquidGlassEffect("interactive", "regular", false)).toBe("regular");
  // A disabled control is plain "regular" — it must not swell under the finger (nsh#9376).
  expect(liquidGlassEffect("interactive", "regular", true, true)).toBe("regular");
  expect(liquidGlassEffect("material", "regular")).toBe("regular");
  expect(liquidGlassEffect("material", "clear")).toBe("clear");
  expect(liquidGlassEffect("css", "regular")).toBeUndefined();
  expect(liquidGlassEffect("shader", "regular")).toBeUndefined();
  expect(liquidGlassEffect("fallback", "regular")).toBeUndefined();
});

test("the native tier keeps the glass transparent, tinted from the calibration table and edged", () => {
  // The colour is the tint (nsh#9376): no fill over native glass, borderWidth 0,
  // a calibrated glassTintColor and the surface's own edge.
  const capsule = liquidControl({ tier: "interactive", material: "regular", shape: "capsule", tone: "glass", dark: false });
  expect(capsule.glassEffect).toBe("regular interactive");
  expect(capsule.backgroundColor).toBe("transparent");
  expect(capsule.borderWidth).toBe(0);
  expect(capsule.glassTintColor).toBe("rgba(255, 255, 255, 0.56)");
  expect(capsule.backdropFilter).toBeUndefined();
  expect(capsule.borderRadius).toBe(R.pill);
  expect(capsule.borderCurve).toBe("continuous");
  expect(capsule.boxShadow).toBe(liquidEdgeShadow(false));
  expect(String(capsule.boxShadow)).toContain("0 0 0 0.5px");
  expect(String(capsule.boxShadow)).toContain("0 6px 20px");
  expect(capsule.transitionDuration).toBe(150);

  const darkCapsule = liquidControl({ tier: "interactive", material: "regular", tone: "glass", dark: true });
  expect(darkCapsule.backgroundColor).toBe("transparent");
  expect(darkCapsule.glassTintColor).toBe("rgba(255, 255, 255, 0.08)");
  expect(String(darkCapsule.boxShadow)).toContain("inset");
  expect(String(darkCapsule.boxShadow)).toContain("0 6px 20px");

  // The main action (LiquidButton tone="primary") is strongly tinted: black in
  // light, white in dark, at 0.88 (under the 0.9 cap), still transparent.
  const main = liquidControl({ tier: "interactive", tone: "primary", dark: false });
  expect(main.backgroundColor).toBe("transparent");
  expect(main.glassTintColor).toBe("rgba(0, 0, 0, 0.88)");
  expect(main.glassEffect).toBe("regular interactive");
  const mainDark = liquidControl({ tier: "interactive", tone: "primary", dark: true });
  expect(mainDark.glassTintColor).toBe("rgba(255, 255, 255, 0.88)");
  // A disabled main action drops "interactive".
  expect(liquidControl({ tier: "interactive", tone: "primary", disabled: true }).glassEffect).toBe("regular");

  // A coloured button tints its semantic token at the tone alpha (0.20 / 0.26).
  const coloured = liquidControl({ tier: "interactive", tone: "destructive", dark: false });
  expect(coloured.backgroundColor).toBe("transparent");
  expect(String(coloured.glassTintColor)).toBe(`color-mix(in oklab, ${token("destructive")} 20%, transparent)`);
  expect(String(liquidControl({ tier: "interactive", tone: "destructive", dark: true }).glassTintColor)).toBe(
    `color-mix(in oklab, ${token("destructive")} 26%, transparent)`,
  );

  // A material tier (macOS 26) has no press swell; rounded shape keeps R.control.
  const rounded = liquidControl({ tier: "material", material: "regular", shape: "rounded", tone: "glass" });
  expect(rounded.glassEffect).toBe("regular");
  expect(rounded.backgroundColor).toBe("transparent");
  expect(rounded.borderRadius).toBe(R.control);

  // Clear stays an explicit opt-in, not the default under text.
  expect(liquidControl({ tier: "interactive", material: "clear" }).glassEffect).toBe("clear interactive");
});

test("liquidButtonControl carries the disabled/interactive/selected wiring LiquidButton renders", () => {
  // The single pure seam between LiquidButton and its surface: interactive
  // glass on the pressable view only while enabled; disabled drops ` interactive`;
  // interactive:false forces the plain material; selected uses glass-state; dark
  // overrides the live scheme.
  const enabled = liquidButtonControl({ tier: "interactive", dark: true });
  expect(enabled.glassEffect).toBe("regular interactive");
  expect(enabled.backgroundColor).toBe("transparent");
  const disabled = liquidButtonControl({ tier: "interactive", disabled: true, dark: true });
  expect(disabled.glassEffect).toBe("regular");
  expect(disabled.backgroundColor).toBe("transparent");
  expect(disabled.boxShadow).toBe(liquidEdgeShadow(true));
  const plain = liquidButtonControl({ tier: "interactive", interactive: false, dark: true });
  expect(plain.glassEffect).toBe("regular");
  // A material tier (macOS 26) has no press swell whatever the flag.
  expect(liquidButtonControl({ tier: "material", dark: true }).glassEffect).toBe("regular");
  const selected = liquidButtonControl({ tier: "interactive", selected: true, dark: true });
  expect(selected.glassTintColor).toBe(token("glass-state"));
  const primary = liquidButtonControl({ tier: "interactive", tone: "primary", dark: false });
  expect(primary.glassTintColor).toBe("rgba(0, 0, 0, 0.88)");
  const quiet = liquidButtonControl({ tier: "interactive", tone: "glass", dark: false });
  expect(quiet.glassTintColor).toBe("rgba(255, 255, 255, 0.56)");
  const custom = liquidButtonControl({ tier: "interactive", tint: "custom-tint" });
  expect(custom.glassTintColor).toBe("custom-tint");
  // A fallback tier has no glassEffect and keeps the Solid Glass fill.
  expect(liquidButtonControl({ tier: "fallback" }).glassEffect).toBeUndefined();
  expect(liquidButtonControl({ tier: "fallback" }).backgroundColor).toBe(token("glass-control"));
});

test("the web css tier keeps a ≤0.8 blur fill, backdropFilter and the guide's edge", () => {
  const css = liquidControl({ tier: "css", material: "regular", tone: "glass", dark: false });
  expect(css.glassEffect).toBeUndefined();
  expect(css.glassTintColor).toBeUndefined();
  expect(css.backdropFilter).toBe(BLUR.pane);
  expect(css.borderRadius).toBe(R.pill);
  expect(css.boxShadow).toBe(liquidEdgeShadow(false));
  // glass-control is 7% dark / 55% light; primary mixes to 78%; destructive 24%.
  expect(css.backgroundColor).toBe(token("glass-control"));
  expect(String(liquidControl({ tier: "css", tone: "primary" }).backgroundColor)).toBe(`color-mix(in oklab, ${token("primary")} 78%, transparent)`);
  expect(String(liquidControl({ tier: "css", tone: "destructive" }).backgroundColor)).toBe(`color-mix(in oklab, ${token("destructive")} 24%, transparent)`);
  // The selected state stays on glass-state.
  const selected = liquidControl({ tier: "interactive", selected: true });
  expect(selected.backgroundColor).toBe("transparent");
  expect(selected.glassTintColor).toBe(token("glass-state"));
});

test("the fallback tier keeps the Solid Glass control look unchanged", () => {
  const fallback = liquidControl({ tier: "fallback", tone: "glass" });
  expect(fallback.glassEffect).toBeUndefined();
  expect(fallback.glassTintColor).toBeUndefined();
  expect(fallback.backgroundColor).toBe(token("glass-control"));
  expect(fallback.backdropFilter).toBe(BLUR.pane);
  expect(String(fallback.boxShadow)).toContain("inset 0 1px 0");
  expect(String(fallback.boxShadow)).toContain("0 10px 22px -12px");
});

test("the calibration table matches the guide's light / dark alphas", () => {
  expect(LIQUID_TINT_TABLE).toEqual({
    menu: { light: 0.34, dark: 0.42 },
    composer: { light: 0.32, dark: 0.58 },
    composerTyping: { light: 0.5, dark: 0.64 },
    quiet: { light: 0.56, dark: 0.08 },
    tone: { light: 0.2, dark: 0.26 },
    pill: { light: 0.78, dark: 0.72 },
    main: { light: 0.88, dark: 0.88 },
  });
  expect(LIQUID_GLASS_TINT_MAX).toBe(0.8);
  expect(LIQUID_GLASS_TINT_MAIN_MAX).toBe(0.9);
  // Every tint (except the main action) stays at or below the 0.8 cap; the main action at or below 0.9.
  for (const [surface, row] of Object.entries(LIQUID_TINT_TABLE)) {
    for (const alpha of [row.light, row.dark]) {
      expect(alpha).toBeLessThanOrEqual(surface === "main" ? LIQUID_GLASS_TINT_MAIN_MAX : LIQUID_GLASS_TINT_MAX);
      expect(alpha).toBeGreaterThan(0);
    }
  }
  // The live tint helpers read the table: menu, composer (typing), quiet, tone, pill, main.
  expect(liquidTintFor("menu", false)).toBe("rgba(255, 255, 255, 0.34)");
  expect(liquidTintFor("menu", true)).toBe(`color-mix(in oklab, ${token("background")} 42%, transparent)`);
  expect(liquidTintFor("composer", false)).toBe("rgba(255, 255, 255, 0.32)");
  expect(liquidTintFor("composer", false, true)).toBe("rgba(255, 255, 255, 0.5)");
  expect(liquidTintFor("composer", true, true)).toBe(`color-mix(in oklab, ${token("background")} 64%, transparent)`);
  expect(liquidTintFor("quiet", false)).toBe("rgba(255, 255, 255, 0.56)");
  expect(liquidTintFor("quiet", true)).toBe("rgba(255, 255, 255, 0.08)");
  expect(liquidTintFor("tone", false)).toBe(`color-mix(in oklab, ${token("destructive")} 20%, transparent)`);
  expect(liquidTintFor("pill", true)).toBe(`color-mix(in oklab, ${token("destructive")} 72%, transparent)`);
  expect(liquidTintFor("main", false)).toBe("rgba(0, 0, 0, 0.88)");
  expect(liquidTintFor("main", true)).toBe("rgba(255, 255, 255, 0.88)");
  expect(liquidTint("glass", undefined, false)).toBe("rgba(255, 255, 255, 0.56)");
  expect(liquidTint("glass", undefined, true)).toBe("rgba(255, 255, 255, 0.08)");
  expect(liquidTint("primary", undefined, false)).toBe("rgba(0, 0, 0, 0.88)");
  expect(liquidTint("glass", "custom-tint")).toBe("custom-tint");
});

test("the glass edge is one 0.5 px hairline and one 6px 20px soft shadow, inset light line in dark", () => {
  expect(liquidEdgeShadow(false)).toBe("0 0 0 0.5px rgba(0,0,0,0.16), 0 6px 20px rgba(0,0,0,0.10)");
  expect(liquidEdgeShadow(true)).toBe("0 0 0 0.5px rgba(0,0,0,0.48), 0 6px 20px rgba(0,0,0,0.42), inset 0 0 0 0.5px rgba(255,255,255,0.14)");
  // Light mode has no inset light line; dark mode does.
  expect(liquidEdgeShadow(false)).not.toContain("inset");
  expect(liquidEdgeShadow(true)).toContain("inset");
});

test("liquidPopover is the native menu glass with its own edge and the popup motion", () => {
  const native = liquidPopover({ tier: "interactive", material: "regular", dark: false });
  expect(native.glassEffect).toBe("regular");
  expect(native.backgroundColor).toBe("transparent");
  expect(native.borderWidth).toBe(0);
  expect(native.glassTintColor).toBe("rgba(255, 255, 255, 0.34)");
  expect(native.boxShadow).toBe(liquidEdgeShadow(false));
  expect(native.borderRadius).toBe(R.card);
  expect(native.transitionDuration).toBe(200);
  expect(native.transitionProperty).toBe("opacity, transform");
  const darkNative = liquidPopover({ tier: "interactive", material: "regular", dark: true });
  expect(darkNative.glassTintColor).toBe(`color-mix(in oklab, ${token("background")} 42%, transparent)`);
  expect(String(darkNative.boxShadow)).toContain("inset");
  // Clear stays an explicit opt-in for the menu too; the popup itself is never interactive.
  expect(liquidPopover({ tier: "interactive", material: "clear" }).glassEffect).toBe("clear");
  // The web blur tier keeps a ≤0.8 popover fill + backdropFilter + edge; fallback keeps popover().
  const css = liquidPopover({ tier: "css", dark: false });
  expect(css.glassEffect).toBeUndefined();
  expect(css.glassTintColor).toBeUndefined();
  expect(css.backdropFilter).toBe(BLUR.pane);
  expect(String(css.backgroundColor)).toBe(`color-mix(in oklab, ${token("popover")} 78%, transparent)`);
  expect(css.boxShadow).toBe(liquidEdgeShadow(false));
  const fallback = liquidPopover({ tier: "fallback" });
  expect(fallback.backgroundColor).toBe(token("popover"));
  expect(String(fallback.boxShadow)).toContain("0 24px 60px -18px");
});

test("the menu origin grows from the trigger's edge", () => {
  expect(liquidMenuOrigin("bottom", "start")).toBe("top left");
  expect(liquidMenuOrigin("bottom", "center")).toBe("top center");
  expect(liquidMenuOrigin("bottom", "end")).toBe("top right");
  expect(liquidMenuOrigin("top", "start")).toBe("bottom left");
  expect(liquidMenuOrigin("left", "start")).toBe("top right");
  expect(liquidMenuOrigin("left", "center")).toBe("center right");
  expect(liquidMenuOrigin("right", "end")).toBe("bottom left");
});

test("liquid ink follows the tone", () => {
  expect(String(liquidInk("glass")).length > 0).toBe(true);
  expect(liquidInk("primary")).not.toBe(liquidInk("glass"));
  expect(liquidInk("destructive")).not.toBe(liquidInk("glass"));
});

test("Windows renders the Solid Glass controls with no glass layer", async () => {
  const app = await open("./liquid.fixture.tsx", { width: 1100, height: 1200, platform: "windows" });

  expect(app.shows("text:fallback")).toBe(true);
  // The fallback is the kit's Button: the default capsule maps to the pill
  // radius and geometry, never the control radius.
  expect(app.viewStyle("id:liquid-button")?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(app.viewStyle("id:liquid-solid")?.cornerRadii).toEqual([999, 999, 999, 999]);
  // The web opt-in is not read on a native fallback tier.
  expect(app.viewStyle("id:liquid-web-css")?.cornerRadii).toEqual([999, 999, 999, 999]);
  // An explicit rounded shape keeps the theme's control radius.
  expect(app.viewStyle("id:liquid-rounded")?.cornerRadii).toEqual([11, 11, 11, 11]);

  await app.press("label:Glass action");
  await app.press("label:Solid action");
  expect(app.shows("text:Presses: 1 / solid: 1")).toBe(true);
});

test("a css opt-in draws the liquid surface on web, and off stays Solid Glass", async () => {
  const app = await open("./liquid.fixture.tsx", { width: 1100, height: 1200, platform: "web" });

  expect(app.shows("text:css")).toBe(true);
  expect(app.shows("text:fallback")).toBe(true);
  // Default: the existing Button, capsule mapped to the pill radius.
  expect(app.viewStyle("id:liquid-web-default")?.cornerRadii).toEqual([999, 999, 999, 999]);
  // Explicit css (and the unproven shader request) draw the capsule surface.
  expect(app.viewStyle("id:liquid-web-css")?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(app.viewStyle("id:liquid-web-shader")?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(Boolean(app.viewStyle("id:liquid-web-css")?.backgroundColor)).toBe(true);

  await app.press("label:Web css");
  expect(app.shows("text:Presses: 1 / solid: 0")).toBe(true);
});

test("shape keeps the capsule or the theme's control radius", async () => {
  const app = await open("./liquid.fixture.tsx", { width: 1100, height: 1200, platform: "web" });
  expect(app.viewStyle("id:liquid-capsule")?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(app.viewStyle("id:liquid-rounded")?.cornerRadii).toEqual([11, 11, 11, 11]);
});

test("the menu opens, chooses a row, closes and returns focus", async () => {
  const app = await open("./liquid.fixture.tsx", { width: 1100, height: 1200, platform: "windows" });

  expect(app.texts()).toContain("menu closed");
  await app.press("label:Solid menu");
  expect(app.shows("text:Solid rename")).toBe(true);

  await app.press("text:Solid rename");
  await app.waitUntil(() => !app.shows("text:Solid rename"));
  expect(app.shows("text:Last: renamed")).toBe(true);
  expect(app.shows("text:menu closed")).toBe(true);

  // Escape is the native menu's own dismissal; the app's state follows it.
  await app.press("label:Solid menu");
  expect(app.shows("text:Solid rename")).toBe(true);
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("text:Solid rename"));
  expect(app.shows("text:menu closed")).toBe(true);
});

test("the menu takes the keyboard and selects with Enter", async () => {
  const app = await open("./liquid.fixture.tsx", { width: 1100, height: 1200, platform: "windows" });

  await app.press("label:Solid menu");
  expect(app.accessibility("label:Solid rename")?.role).toBe("menuitem");
  await app.keyboard.press("down");
  await app.keyboard.press("enter");
  await app.waitUntil(() => !app.shows("text:Solid rename"));
  expect(app.shows("text:Last: renamed")).toBe(true);
});

test("the web css menu is still a real menu", async () => {
  const app = await open("./liquid.fixture.tsx", { width: 1100, height: 1200, platform: "web" });

  await app.press("label:Web menu");
  expect(app.shows("text:Web duplicate")).toBe(true);
  await app.press("text:Web duplicate");
  await app.waitUntil(() => !app.shows("text:Web duplicate"));
  expect(app.shows("text:Last: duplicated")).toBe(true);
});

test("labels, busy, disabled and the press target stay real", async () => {
  const app = await open("./liquid.fixture.tsx", { width: 1100, height: 1200, platform: "windows" });

  expect(app.accessibility("label:Glass action")?.role).toBe("button");
  expect(app.accessibility("label:More actions")?.label).toBe("More actions");
  expect(app.accessibility("label:Saving")?.busy).toBe(true);
  expect(app.accessibility("label:Disabled")?.disabled).toBe(true);
  expect(app.shows("text:Presses: 0 / solid: 0")).toBe(true);
});

test("reduced motion still opens the menu and presses the button", async () => {
  const app = await open("./liquid.fixture.tsx", { width: 1100, height: 1200, platform: "windows", reducedMotion: true });

  await app.press("label:Glass action");
  expect(app.shows("text:Presses: 1 / solid: 0")).toBe(true);

  await app.press("label:Solid menu");
  expect(app.shows("text:Solid delete")).toBe(true);
  await app.press("text:Solid rename");
  await app.waitUntil(() => !app.shows("text:Solid rename"));
  expect(app.shows("text:Last: renamed")).toBe(true);
});

test("light and dark follow the theme tokens", async () => {
  const app = await open("./liquid.fixture.tsx", { width: 1100, height: 1200, platform: "web", colorScheme: "light" });
  await app.wait(80);
  const lightTint = app.viewStyle("id:liquid-web-css")?.backgroundColor;
  await app.press("label:Toggle scheme");
  await app.wait(120);
  const darkTint = app.viewStyle("id:liquid-web-css")?.backgroundColor;
  expect(Boolean(lightTint)).toBe(true);
  expect(Boolean(darkTint)).toBe(true);
  expect(lightTint).not.toBe(darkTint);
});

test("a selected primary liquid button uses foreground ink on the glass state", async () => {
  const app = await open("./liquid.fixture.tsx", { width: 1100, height: 1200, platform: "web" });

  const selected = app.viewStyle("id:liquid-selected-primary");
  expect(selected?.backgroundColor).toBeDefined();
  expect(app.spanStyle("text:Selected primary").color).toBe(app.spanStyle("text:Glass action").color);
});

const MACOS27 = { nsh: { platform: { name: "macos", os: "macos", version: "27.0", idiom: "desktop", desktop: true, catalyst: false } } } as any;

test("macOS 27 native tier, dark (default): transparent background, borderWidth 0, inset light line and the menu opens", async () => {
  // Headless opens in dark (nsh.json appearance): the grade's dark edge puts the
  // light line inside (inset) and the 6px 20px soft shadow still sits outside.
  const app = await open("./liquid.fixture.tsx", { width: 1100, height: 1200, platform: "macos", modules: MACOS27 });

  // The tier + glassEffect readouts prove the fixture runs the native interactive path.
  expect(app.shows("text:interactive")).toBe(true);
  expect(app.texts("id:liquid-effects").join("")).toBe("enabled=regular interactive disabled=regular popup=regular");
  // The quiet button: no fill, no border, an inset light line and a 6px 20px soft shadow.
  const dark = app.viewStyle("id:liquid-button");
  expect(dark?.backgroundColor).toBeUndefined();
  expect((dark?.borderWidths ?? []).every((width) => width === 0)).toBe(true);
  expect((dark?.boxShadow ?? []).some((layer) => layer.inset && layer.spread === 0.5)).toBe(true);
  expect((dark?.boxShadow ?? []).some((layer) => layer.y === 6 && layer.blur === 20)).toBe(true);
  // The main action: same transparent background, the edge too, and the capsule radius.
  expect(app.viewStyle("id:liquid-primary")?.backgroundColor).toBeUndefined();
  expect(app.viewStyle("id:liquid-primary")?.cornerRadii).toEqual([999, 999, 999, 999]);
  // Shape keeps the pill or the control radius.
  expect(app.viewStyle("id:liquid-rounded")?.cornerRadii).toEqual([11, 11, 11, 11]);
  // The native menu opens as a real menu.
  await app.press("label:Actions");
  expect(app.shows("text:Rename")).toBe(true);
});

test("macOS 27 native tier, light: its own fixture switches the scheme at mount; no inset line, 6/20 shadow, transparent", async () => {
  // The guide's light edge is an outer 0.5 px hairline + 6px 20px soft shadow
  // (no inset light line). nsh.json's dark appearance wins the opener's
  // colorScheme, so the fixture calls setColorScheme("light") at mount.
  const app = await open("./liquid-light.fixture.tsx", { width: 1100, height: 1200, platform: "macos", modules: MACOS27 });
  expect(app.shows("id:liquid-light-scheme")).toBe(true);
  expect(app.texts()).toContain("light");
  const quiet = app.viewStyle("id:liquid-light-quiet");
  expect(quiet?.backgroundColor).toBeUndefined();
  expect((quiet?.borderWidths ?? []).every((width) => width === 0)).toBe(true);
  const layers = quiet?.boxShadow ?? [];
  expect(layers.some((layer) => layer.spread === 0.5 && !layer.inset)).toBe(true);
  expect(layers.some((layer) => layer.y === 6 && layer.blur === 20)).toBe(true);
  expect(layers.some((layer) => layer.inset)).toBe(false);
  // The main action and a disabled button keep the transparent glass on the native tier.
  expect(app.viewStyle("id:liquid-light-primary")?.backgroundColor).toBeUndefined();
  // The helper's rendered disabled effect is exercised by the fixture's `disabled` button label.
  expect(app.accessibility("label:Disabled")?.disabled).toBe(true);
});
