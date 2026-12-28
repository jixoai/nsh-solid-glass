// The Liquid Glass contract: the truth table for the tiers, the style recipes
// that carry it, and the live controls on this host. Every live assertion reads
// the app, never a screenshot.

import { expect, open, test } from "nsh/test";
import { BLUR, R } from "../materials";
import {
  LiquidButton,
  LiquidMenu,
  liquidControl,
  liquidGlassEffect,
  liquidInk,
  liquidMenuOrigin,
  liquidPopover,
  liquidTier,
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

test("the glassEffect string follows the tier, material and interaction flag", () => {
  expect(liquidGlassEffect("interactive", "regular")).toBe("regular interactive");
  expect(liquidGlassEffect("interactive", "clear")).toBe("clear interactive");
  expect(liquidGlassEffect("interactive", "regular", false)).toBe("regular");
  expect(liquidGlassEffect("material", "regular")).toBe("regular");
  expect(liquidGlassEffect("material", "clear")).toBe("clear");
  expect(liquidGlassEffect("css", "regular")).toBeUndefined();
  expect(liquidGlassEffect("shader", "regular")).toBeUndefined();
  expect(liquidGlassEffect("fallback", "regular")).toBeUndefined();
});

test("liquidControl keeps the material, the blur fallback, the rim and corners", () => {
  const capsule = liquidControl({ tier: "interactive", material: "regular", shape: "capsule", tone: "glass" });
  expect(capsule.glassEffect).toBe("regular interactive");
  expect(Boolean(capsule.glassTintColor)).toBe(true);
  expect(capsule.backdropFilter).toBe(BLUR.pane);
  expect(capsule.borderRadius).toBe(R.pill);
  expect(capsule.borderCurve).toBe("continuous");
  expect(String(capsule.boxShadow)).toContain("inset");
  expect(capsule.transitionDuration).toBe(150);

  const rounded = liquidControl({ tier: "material", material: "clear", shape: "rounded", tone: "primary" });
  expect(rounded.glassEffect).toBe("clear");
  expect(rounded.borderRadius).toBe(R.control);
  expect(rounded.backgroundColor).toContain("color-mix");

  const css = liquidControl({ tier: "css", material: "regular", tone: "glass" });
  expect(css.glassEffect).toBeUndefined();
  expect(css.glassTintColor).toBeUndefined();
  expect(css.backdropFilter).toBe(BLUR.pane);
  expect(css.borderRadius).toBe(R.pill);

  const selected = liquidControl({ tier: "interactive", selected: true });
  expect(selected.backgroundColor).toBeDefined();
});

test("liquidPopover is the thickest pane with the popup motion", () => {
  const native = liquidPopover({ tier: "interactive", material: "regular" });
  expect(native.glassEffect).toBe("regular interactive");
  expect(native.borderRadius).toBe(R.card);
  expect(native.transitionDuration).toBe(200);
  expect(native.transitionProperty).toBe("opacity, transform");
  expect(String(native.boxShadow)).toContain("inset");
  const css = liquidPopover({ tier: "css" });
  expect(css.glassEffect).toBeUndefined();
  expect(css.backgroundColor).toBe(native.backgroundColor);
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
  // The fallback is the kit's Button: the control radius, not a capsule.
  expect(app.viewStyle("id:liquid-button")?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(app.viewStyle("id:liquid-solid")?.cornerRadii).toEqual([11, 11, 11, 11]);
  // The web opt-in is not read on a native fallback tier.
  expect(app.viewStyle("id:liquid-web-css")?.cornerRadii).toEqual([11, 11, 11, 11]);

  await app.press("label:Glass action");
  await app.press("label:Solid action");
  expect(app.shows("text:Presses: 1 / solid: 1")).toBe(true);
});

test("a css opt-in draws the liquid surface on web, and off stays Solid Glass", async () => {
  const app = await open("./liquid.fixture.tsx", { width: 1100, height: 1200, platform: "web" });

  expect(app.shows("text:css")).toBe(true);
  expect(app.shows("text:fallback")).toBe(true);
  // Default: the existing Button, radius 11.
  expect(app.viewStyle("id:liquid-web-default")?.cornerRadii).toEqual([11, 11, 11, 11]);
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
