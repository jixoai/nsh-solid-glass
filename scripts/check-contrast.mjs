#!/usr/bin/env node
/**
 * Contrast gate: semantic tone ink (success/warning/destructive), brand ink and
 * running-status ink, plus destructive actions, must clear WCAG AA in both
 * colour schemes, on the background, card and panel surfaces. Text clears
 * 4.5:1; meaningful marks (icons, dots, indicators) clear 3:1.
 *
 * The theme tokens are read from `theme/solid-glass.json`; nothing here is a
 * hard-coded colour. The tests mirror the recipes in the public layer:
 *
 *   (a) Badge default/secondary/outline/success/warning/destructive ink over
 *       its own surface, in light and dark.
 *   (b) Button variant "destructive" rest (12% tint), hover (18% tint),
 *       selected (glass-state + foreground) and pressed (group opacity 0.92).
 *   (c) The audited tone marks: Chip/Dot, menu destructive rows, toast icons,
 *       alert icons, form errors and AI status text/icons.
 *   (d) OverlayButton's solid destructive action at rest/hover/active.
 *   (e) Brand ink: Link (rest/hover/active per tone), navigation active icons/
 *       indicator (plain and selected-tile composition), alert/toast info
 *       icons, AI source/prompt accents, file "renamed" and text.accent.
 *   (f) Running ink: Dot busy, AI running text/spinner and DotLoader marks.
 *   (g) Focus edge: the focus-line token clears 3:1 on every surface.
 *   (h) Class scan: demo/kit/preview class strings reject raw brand utilities
 *       (`text-brand`, `bg-brand`, `border-brand`) and low-contrast focus
 *       utilities (`outline-ring`, `ring-ring`, alpha-modified focus-line).
 *   (i) Field / OTP cell: GlassField/Input/Textarea/Select/OtpInput cells/
 *       ShortcutInput sit on the composited `field` pane; foreground text,
 *       muted-foreground text and the focus-line edge clear AA on every page
 *       surface, and an OTP cell resting on a card (`foreground` over the
 *       composited `card`) clears AA.
 *
 * It also proves the source still uses `toneInk()` and the measured state
 * recipes: if anyone reverts a Badge, a destructive Button, a Link state
 * opacity, a brand or running mark, a task checkbox fill, or one of the
 * audited uses to the raw tone token, the gate fails even though the colour
 * maths would no longer see the recipe.
 *
 *   node scripts/check-contrast.mjs              # scan this repo
 *   node scripts/check-contrast.mjs --self-test  # prove the probes fire
 *   node scripts/check-contrast.mjs --report     # print every measured ratio
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const D2R = Math.PI / 180;
const MIN_CONTRAST = 4.5;
const MIN_MARK_CONTRAST = 3;
/** Link state dims: 0.94 hover, 0.92 active keep all three tones above AA. */
const LINK_HOVER_OPACITY = 0.94;
const LINK_ACTIVE_OPACITY = 0.92;
const TONE_TOKENS = {
  success: "success",
  warning: "status-interrupted",
  destructive: "destructive",
  brand: "brand",
  running: "status-running",
  signal: "signal",
};

// ---------------------------------------------------------------------------
// Colour maths: sRGB <-> OKLab, CSS color-mix(in oklab), alpha compositing.
// ---------------------------------------------------------------------------

const clamp01 = (value) => Math.min(1, Math.max(0, value));

/** Parse one theme token: oklch(), #rrggbb[aa] or transparent. */
export function parseColor(raw) {
  const text = String(raw).trim();
  if (text === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const oklch = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/i.exec(text);
  if (oklch) {
    const L = Number(oklch[1]) / (oklch[2] === "%" ? 100 : 1);
    const C = Number(oklch[3]);
    const h = Number(oklch[4]);
    let a = oklch[5] === undefined ? 1 : Number(oklch[5]);
    if (oklch[6] === "%") a /= 100;
    return oklchToSrgb(L, C, h, a);
  }
  const hex = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(text);
  if (hex) {
    const n = Number.parseInt(hex[1], 16);
    return {
      r: ((n >> 16) & 255) / 255,
      g: ((n >> 8) & 255) / 255,
      b: (n & 255) / 255,
      a: hex[2] === undefined ? 1 : Number.parseInt(hex[2], 16) / 255,
    };
  }
  throw new Error(`unsupported colour: ${text}`);
}

/** OKLCH -> gamma-encoded sRGB (clamped to the gamut, as nsh's token() does). */
export function oklchToSrgb(L, C, h, alpha) {
  const a = C * Math.cos(h * D2R);
  const b = C * Math.sin(h * D2R);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const [r, g, blue] = linear.map((value) => {
    const x = clamp01(value);
    return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
  });
  return { r, g, b: blue, a: alpha };
}

export function srgbToOklab({ r, g, b }) {
  const lr = clamp01(r) <= 0.04045 ? clamp01(r) / 12.92 : ((clamp01(r) + 0.055) / 1.055) ** 2.4;
  const lg = clamp01(g) <= 0.04045 ? clamp01(g) / 12.92 : ((clamp01(g) + 0.055) / 1.055) ** 2.4;
  const lb = clamp01(b) <= 0.04045 ? clamp01(b) / 12.92 : ((clamp01(b) + 0.055) / 1.055) ** 2.4;
  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);
  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
  };
}

export function oklabToSrgb({ L, a, b, alpha }) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const [r, g, blue] = linear.map((value) => {
    const x = clamp01(value);
    return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
  });
  return { r, g, b: blue, a: alpha };
}

/** `color-mix(in oklab, c1 w1, c2 w2)` with premultiplied alpha. */
export function mixOklab(c1, w1, c2, w2) {
  const x1 = srgbToOklab(c1);
  const x2 = srgbToOklab(c2);
  const alpha = c1.a * w1 + c2.a * w2;
  if (alpha <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  const L = (x1.L * c1.a * w1 + x2.L * c2.a * w2) / alpha;
  const a = (x1.a * c1.a * w1 + x2.a * c2.a * w2) / alpha;
  const b = (x1.b * c1.a * w1 + x2.b * c2.a * w2) / alpha;
  return oklabToSrgb({ L, a, b, alpha });
}

/** CSS alpha compositing over a backing colour. */
export function composite(fg, bg) {
  const alpha = fg.a + bg.a * (1 - fg.a);
  if (alpha <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  return {
    r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / alpha,
    g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / alpha,
    b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / alpha,
    a: alpha,
  };
}

/** WCAG 2.x relative luminance and contrast ratio. */
export function relativeLuminance({ r, g, b }) {
  const linear = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function contrast(c1, c2) {
  const a = relativeLuminance(c1);
  const b = relativeLuminance(c2);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// ---------------------------------------------------------------------------
// Recipes from the public layer.
// ---------------------------------------------------------------------------

function tokenColor(theme, scheme, name) {
  const raw = theme?.cssVars?.[scheme]?.[name];
  if (raw === undefined) throw new Error(`theme token ${scheme}.${name} is missing`);
  return parseColor(raw);
}

function tint(theme, scheme, name, percent) {
  const color = tokenColor(theme, scheme, name);
  return { ...color, a: color.a * (percent / 100) };
}

export function toneInk(theme, scheme, tone, share) {
  return mixOklab(
    tokenColor(theme, scheme, TONE_TOKENS[tone]),
    share / 100,
    tokenColor(theme, scheme, "foreground"),
    1 - share / 100,
  );
}

function surfaces(theme, scheme) {
  const background = tokenColor(theme, scheme, "background");
  return {
    background,
    card: composite(tokenColor(theme, scheme, "card"), background),
    panel: composite(tokenColor(theme, scheme, "panel"), background),
  };
}

function flatten(ink, background) {
  return composite(ink, background);
}

/** The HUD tokens that must exist in both schemes and the alpha range that
 * keeps their roles truthful: `signal` is an opaque mark colour, `signal-soft`
 * and `signal-line` are translucent layers, `hud-fill` is near-opaque (>= 90%
 * and < 100% so some desktop shows through the 30 pt blur) and `hud-edge` is a
 * translucent hairline. */
export const HUD_TOKENS = ["signal", "signal-soft", "signal-line", "hud-fill", "hud-edge"];

export function hudTokenProblems(theme) {
  const problems = [];
  const expected = {
    signal: (a) => a === 1,
    "signal-soft": (a) => a > 0 && a < 0.5,
    "signal-line": (a) => a > 0 && a < 0.7,
    "hud-fill": (a) => a >= 0.9 && a < 1,
    "hud-edge": (a) => a > 0 && a < 0.5,
  };
  const role = {
    signal: "opaque signal mark",
    "signal-soft": "translucent signal tint",
    "signal-line": "translucent signal line",
    "hud-fill": "near-opaque HUD face (90-99%)",
    "hud-edge": "translucent HUD edge",
  };
  for (const scheme of ["light", "dark"]) {
    for (const name of HUD_TOKENS) {
      const raw = theme?.cssVars?.[scheme]?.[name];
      if (raw === undefined) {
        problems.push(`theme/${scheme}: missing HUD token ${name}`);
        continue;
      }
      const color = parseColor(raw);
      if (!expected[name](color.a)) {
        problems.push(`theme/${scheme}: ${name} alpha ${color.a.toFixed(3)} does not match its ${role[name]} role`);
      }
    }
  }
  return problems;
}

// The contrast gate mirrors the nsh#9376 calibration table for the native
// Liquid Glass tiers (LIQUID_TINT_TABLE in src/sg/kit/liquid.tsx): ink on each
// calibrated tint over the page background, light and dark.
export const LIQUID_TINTS = {
  menu: { light: 0.34, dark: 0.42 },
  composer: { light: 0.32, dark: 0.58 },
  composerTyping: { light: 0.5, dark: 0.64 },
  quiet: { light: 0.56, dark: 0.08 },
  tone: { light: 0.2, dark: 0.26 },
  pill: { light: 0.78, dark: 0.72 },
  main: { light: 0.88, dark: 0.88 },
};

/**
 * Parse the source `LIQUID_TINT_TABLE` from `src/sg/kit/liquid.tsx` and compare
 * it with this gate's mirrored `LIQUID_TINTS`. The gate keeps its own copy so
 * the contrast maths does not import nsh at build time (the table is a pure
 * constant, no `token()` calls), so this cross-check keeps the two in step: a
 * drift in either fails with the surface and both alphas.
 */
export function liquidTintTableProblems(source, expected = LIQUID_TINTS) {
  const problems = [];
  const block = /export const LIQUID_TINT_TABLE = \{([\s\S]*?)\} as const;/.exec(source)?.[0] ?? "";
  if (!block) return ["src/sg/kit/liquid.tsx: LIQUID_TINT_TABLE is missing"];
  for (const [surface, row] of Object.entries(expected)) {
    const hit = new RegExp(`${surface}:\\s*\\{\\s*light:\\s*([0-9.]+),\\s*dark:\\s*([0-9.]+)\\s*\\}`).exec(block);
    if (!hit) {
      problems.push(`src/sg/kit/liquid.tsx: LIQUID_TINT_TABLE is missing ${surface}`);
      continue;
    }
    const light = Number(hit[1]);
    const dark = Number(hit[2]);
    if (light !== row.light || dark !== row.dark) {
      problems.push(`src/sg/kit/liquid.tsx: LIQUID_TINT_TABLE.${surface} is ${light}/${dark}, but this gate measures ${row.light}/${row.dark} — keep the source table and LIQUID_TINTS in step`);
    }
  }
  return problems;
}

/** Measure every recipe and return rows plus any AA failures. */
export function measure(theme, share, linkOpacity = { hover: LINK_HOVER_OPACITY, active: LINK_ACTIVE_OPACITY }, waveformAlpha = 1, confirmBarAlpha = 1, ringMarkAlpha = 1, liquidTints = LIQUID_TINTS) {
  const rows = [];
  const problems = [];

  const check = (scheme, surface, subject, state, ink, background, min = MIN_CONTRAST) => {
    const ratio = contrast(flatten(ink, background), background);
    rows.push({ scheme, surface, subject, state, ratio, min });
    if (!(ratio >= min)) {
      problems.push(`${scheme}/${surface}: ${subject} ${state} = ${ratio.toFixed(2)}:1 (< ${min}:1)`);
    }
  };

  const liquidLayer = (scheme, surface, backing, typing = false) => {
    const row = typing && surface === "composer" ? liquidTints.composerTyping : liquidTints[surface];
    const dark = scheme === "dark";
    const alpha = dark ? row.dark : row.light;
    const white = { r: 1, g: 1, b: 1, a: 1 };
    const black = { r: 0, g: 0, b: 0, a: 1 };
    let color;
    if (surface === "tone" || surface === "pill") {
      const d = tokenColor(theme, scheme, "destructive");
      color = { ...d, a: d.a * alpha };
    } else if (surface === "main") {
      color = { ...(dark ? white : black), a: alpha };
    } else if (dark && (surface === "menu" || surface === "composer")) {
      const b = tokenColor(theme, scheme, "background");
      color = { ...b, a: alpha };
    } else {
      color = { ...white, a: alpha };
    }
    return composite(color, backing);
  };

  for (const scheme of ["light", "dark"]) {
    const s = surfaces(theme, scheme);
    const foreground = tokenColor(theme, scheme, "foreground");
    const primary = tokenColor(theme, scheme, "primary");
    const primaryInk = tokenColor(theme, scheme, "primary-foreground");
    const secondary = tokenColor(theme, scheme, "secondary");
    const secondaryInk = tokenColor(theme, scheme, "secondary-foreground");
    const glassState = tokenColor(theme, scheme, "glass-state");
    const destructive = tokenColor(theme, scheme, "destructive");
    const mutedForeground = tokenColor(theme, scheme, "muted-foreground");
    const focusLine = tokenColor(theme, scheme, "focus-line");
    const semanticInk = {
      success: toneInk(theme, scheme, "success", share),
      warning: toneInk(theme, scheme, "warning", share),
      destructive: toneInk(theme, scheme, "destructive", share),
      brand: toneInk(theme, scheme, "brand", share),
      running: toneInk(theme, scheme, "running", share),
    };
    const hudFill = tokenColor(theme, scheme, "hud-fill");
    const signalRaw = tokenColor(theme, scheme, "signal");
    const warnRaw = tokenColor(theme, scheme, "status-interrupted");
    const successRaw = tokenColor(theme, scheme, "success");
    const destructiveRaw = tokenColor(theme, scheme, "destructive");
    const confirmFill = { ...semanticInk.warning, a: clamp01(confirmBarAlpha) };

    // HUD face checks: the near-opaque hud-fill sits over a backdrop (the
    // page surfaces below, and the black/white desktop endpoints after the
    // loop). Text (foreground, muted foreground, the warning/destructive tone
    // inks the consent card uses) must clear 4.5:1; the waveform's tone tokens
    // (signal/warning/success/destructive) are meaningful marks and clear 3:1
    // at their effective composited alpha (Waveform draws every bar at
    // WAVEFORM_BAR_ALPHA, so a lower per-bar opacity that drops the mark below
    // 3:1 fails). The raw translucent signal-line is not an ink (it stays a
    // progress/breath layer). The 6 pt warning header dot is measured as a
    // mark, while its 16% halo is decorative and recorded without a gate
    // (dot-to-halo is 2.63:1 in light, 2.58:1 over a black desktop); the
    // warning-ink title/countdown carry the consent state.
    const checkHud = (surface, backdrop) => {
      const hud = composite(hudFill, backdrop);
      const signalBar = signalRaw ? composite({ ...signalRaw, a: signalRaw.a * clamp01(waveformAlpha) }, hud) : null;
      const warnBar = warnRaw ? composite({ ...warnRaw, a: warnRaw.a * clamp01(waveformAlpha) }, hud) : null;
      check(scheme, surface, "HUD foreground", "rest", foreground, hud);
      check(scheme, surface, "HUD muted", "rest", mutedForeground, hud);
      check(scheme, surface, "HUD warning ink", "rest", semanticInk.warning, hud);
      check(scheme, surface, "HUD destructive ink", "rest", semanticInk.destructive, hud);
      if (signalRaw) check(scheme, surface, "HUD signal mark", "rest", signalRaw, hud, MIN_MARK_CONTRAST);
      if (signalBar) check(scheme, surface, "HUD signal bar", "rest", signalBar, hud, MIN_MARK_CONTRAST);
      if (warnRaw) check(scheme, surface, "HUD warning waveform", "rest", warnRaw, hud, MIN_MARK_CONTRAST);
      if (warnBar) check(scheme, surface, "HUD warning bar", "rest", warnBar, hud, MIN_MARK_CONTRAST);
      if (successRaw) check(scheme, surface, "HUD success waveform", "rest", successRaw, hud, MIN_MARK_CONTRAST);
      if (destructiveRaw) check(scheme, surface, "HUD destructive waveform", "rest", destructiveRaw, hud, MIN_MARK_CONTRAST);
      if (warnRaw) {
        check(scheme, surface, "HUD warning dot", "rest", warnRaw, hud, MIN_MARK_CONTRAST);
        // The halo is ornament around the dot, below the 3:1 mark threshold in
        // light. Record the measured pair so the decorative number in the docs
        // stays auditable without turning a decorative ring into a failed gate.
        const dot = composite(warnRaw, hud);
        const halo = composite({ ...warnRaw, a: warnRaw.a * 0.16 }, hud);
        rows.push({
          scheme,
          surface,
          subject: "HUD warning dot halo (decorative)",
          state: "rest",
          ratio: contrast(dot, halo),
          min: 0,
        });
      }
      // InlineConfirm countdown: a 2 px warning-ink fill (toneInk("warning"))
      // at CONFIRM_BAR_ALPHA over its 15% warning-ink track. The fill must
      // clear 3:1 against the track at its effective alpha; the raw
      // status-interrupted token over its own 15% track is only 2.6:1 in
      // light, so the bar uses the readable ink recipe and the gate measures
      // that effective fill/track pair.
      const confirmTrack = composite({ ...semanticInk.warning, a: 0.15 }, hud);
      check(scheme, surface, "HUD confirm bar on track", "rest", confirmFill, confirmTrack, MIN_MARK_CONTRAST);
      check(scheme, surface, "HUD confirm bar on hud", "rest", confirmFill, hud, MIN_MARK_CONTRAST);
      // RingMeter lit marks: the readable tone inks (default brand, warning for
      // permission, success/destructive tones) at RING_METER_MARK_ALPHA, over
      // the HUD face and over the signal-soft core well the dot/icon sit on.
      const ringAlpha = clamp01(ringMarkAlpha);
      const wellRaw = tokenColor(theme, scheme, "signal-soft");
      const well = wellRaw ? composite(wellRaw, hud) : hud;
      for (const [label, tone] of [
        ["HUD ring tick", { ...semanticInk.brand, a: ringAlpha }],
        ["HUD ring tick permission", { ...semanticInk.warning, a: ringAlpha }],
        ["HUD ring tick success", { ...semanticInk.success, a: ringAlpha }],
        ["HUD ring tick destructive", { ...semanticInk.destructive, a: ringAlpha }],
      ]) {
        check(scheme, surface, label, "rest", tone, hud, MIN_MARK_CONTRAST);
      }
      check(scheme, surface, "HUD ring core on well", "rest", { ...semanticInk.brand, a: ringAlpha }, well, MIN_MARK_CONTRAST);
      check(scheme, surface, "HUD ring core well permission", "rest", { ...semanticInk.warning, a: ringAlpha }, well, MIN_MARK_CONTRAST);
      check(scheme, surface, "HUD ring core well success", "rest", { ...semanticInk.success, a: ringAlpha }, well, MIN_MARK_CONTRAST);
      check(scheme, surface, "HUD ring core well destructive", "rest", { ...semanticInk.destructive, a: ringAlpha }, well, MIN_MARK_CONTRAST);
      // LiveTranscript's partial caret is 2 px of signal at opacity 0.9.
      if (signalRaw) check(scheme, surface, "HUD signal caret", "rest", { ...signalRaw, a: signalRaw.a * 0.9 }, hud, MIN_MARK_CONTRAST);
    };

    for (const name of ["background", "card", "panel"]) {
      const bg = s[name];

      // Badge: default, secondary and outline keep their existing recipes.
      check(scheme, name, "Badge default", "rest", primaryInk, composite({ ...primary, a: 0xe0 / 255 }, bg));
      check(scheme, name, "Badge secondary", "rest", secondaryInk, composite(secondary, bg));
      check(scheme, name, "Badge outline", "rest", foreground, bg);
      check(scheme, name, "Badge success", "rest", semanticInk.success, composite(tint(theme, scheme, "success", 13), bg));
      check(scheme, name, "Badge warning", "rest", semanticInk.warning, composite(tint(theme, scheme, "status-interrupted", 13), bg));
      check(scheme, name, "Badge destructive", "rest", semanticInk.destructive, composite(tint(theme, scheme, "destructive", 12), bg));
      check(scheme, name, "Badge info", "rest", semanticInk.brand, composite(tint(theme, scheme, "brand", 13), bg));

      // Button variant destructive.
      const restBg = composite(tint(theme, scheme, "destructive", 12), bg);
      const hoverBg = composite(tint(theme, scheme, "destructive", 18), bg);
      const selectedColor = mixOklab(glassState, 0.94, foreground, 0.06);
      const selectedBg = composite(selectedColor, bg);
      check(scheme, name, "Button destructive", "rest", semanticInk.destructive, restBg);
      check(scheme, name, "Button destructive", "hover", semanticInk.destructive, hoverBg);
      check(scheme, name, "Button destructive", "selected", foreground, selectedBg);
      for (const percent of [12, 18]) {
        const pressedInk = composite({ ...semanticInk.destructive, a: 0.92 }, bg);
        const pressedBg = composite(tint(theme, scheme, "destructive", percent * 0.92), bg);
        check(scheme, name, "Button destructive", `pressed ${percent}%`, pressedInk, pressedBg);
      }
      const selectedPressedInk = composite({ ...foreground, a: 0.92 }, bg);
      const selectedPressedBg = composite({ ...selectedColor, a: selectedColor.a * 0.92 }, bg);
      check(scheme, name, "Button destructive", "selected pressed", selectedPressedInk, selectedPressedBg);

      // Chip destructive shares the badge recipe; Dot, form errors and AI
      // status text sit directly on the surface.
      check(scheme, name, "Chip destructive", "rest", semanticInk.destructive, restBg);
      check(scheme, name, "Dot success", "rest", semanticInk.success, bg);
      check(scheme, name, "Dot warning", "rest", semanticInk.warning, bg);
      check(scheme, name, "Dot destructive", "rest", semanticInk.destructive, bg);
      check(scheme, name, "Form error", "rest", semanticInk.destructive, bg);
      check(scheme, name, "AI status success", "rest", semanticInk.success, bg);
      check(scheme, name, "AI status warning", "rest", semanticInk.warning, bg);
      check(scheme, name, "AI status error", "rest", semanticInk.destructive, bg);
      check(scheme, name, "AI ask eyebrow", "rest", semanticInk.warning, bg);
      check(scheme, name, "AI output error", "rest", semanticInk.destructive, bg);
      check(scheme, name, "AI tag error", "rest", semanticInk.destructive, bg);
      check(scheme, name, "AI diff added", "rest", semanticInk.success, bg);
      check(scheme, name, "AI diff removed", "rest", semanticInk.destructive, bg);
      check(scheme, name, "AI questionnaire error", "rest", semanticInk.destructive, bg);
      check(scheme, name, "AI context ring warning", "rest", semanticInk.warning, bg);
      check(scheme, name, "AI task notice success", "rest", semanticInk.success, bg);
      check(scheme, name, "AI attachment error", "rest", semanticInk.destructive, bg);

      // Menu destructive rows live on the popover pane.
      const popover = composite(tokenColor(theme, scheme, "popover"), bg);
      check(scheme, name, "Menu destructive", "rest", semanticInk.destructive, popover);

      // Toast icons sit in a glass-control tile on the popover pane.
      const toastTile = composite(tokenColor(theme, scheme, "glass-control"), popover);
      check(scheme, name, "Toast success icon", "rest", semanticInk.success, toastTile);
      check(scheme, name, "Toast warning icon", "rest", semanticInk.warning, toastTile);
      check(scheme, name, "Toast error icon", "rest", semanticInk.destructive, toastTile);

      // Liquid Glass (nsh#9376): the colour is the tint — a native surface is
      // transparent and the tint sits in glassTintColor. Measure the ink the
      // components draw on each calibrated tint over the page background:
      // quiet button 0.56 white / 0.08 white; menu 0.34 white / 0.42 of the dark
      // surface colour; composer 0.32 / 0.58 (0.50 / 0.64 while typing) with
      // the muted-foreground label; the coloured button 0.20 / 0.26 of the
      // destructive token with the toneInk("destructive") label; the main
      // action 0.88 black (light) / white (dark) with primary-foreground. The
      // web blur tier keeps the glass-control fill; the selected state stays
      // on glass-state + foreground.
      const quietTint = liquidLayer(scheme, "quiet", bg);
      const menuTint = liquidLayer(scheme, "menu", bg);
      const composerTint = liquidLayer(scheme, "composer", bg);
      const composerTypingTint = liquidLayer(scheme, "composer", bg, true);
      const toneTint = liquidLayer(scheme, "tone", bg);
      const mainTint = liquidLayer(scheme, "main", bg);
      const liquidSelectedColor = mixOklab(glassState, 0.94, foreground, 0.06);
      const liquidSelectedBg = composite(liquidSelectedColor, bg);
      check(scheme, name, "Liquid quiet", "rest", foreground, quietTint);
      check(scheme, name, "Liquid menu", "rest", foreground, menuTint);
      check(scheme, name, "Liquid composer", "rest", mutedForeground, composerTint);
      check(scheme, name, "Liquid composer", "typing", mutedForeground, composerTypingTint);
      check(scheme, name, "Liquid primary", "rest", primaryInk, mainTint);
      check(scheme, name, "Liquid destructive", "rest", semanticInk.destructive, toneTint);
      check(scheme, name, "Liquid blur glass-control", "regular/clear", foreground, composite(tokenColor(theme, scheme, "glass-control"), bg));
      check(scheme, name, "Liquid selected primary", "rest", foreground, liquidSelectedBg);
      check(scheme, name, "Liquid selected destructive", "rest", foreground, liquidSelectedBg);

      // Alert icons sit in a 14% tone tile on the alert's pane.
      const alertPane = composite(tokenColor(theme, scheme, "card"), bg);
      check(scheme, name, "Alert success icon", "rest", semanticInk.success, composite(tint(theme, scheme, "success", 14), alertPane));
      check(scheme, name, "Alert warning icon", "rest", semanticInk.warning, composite(tint(theme, scheme, "status-interrupted", 14), alertPane));
      check(scheme, name, "Alert destructive icon", "rest", semanticInk.destructive, composite(tint(theme, scheme, "destructive", 14), alertPane));

      // Link: all three tones stay AA at rest, hover and active.
      for (const [label, ink] of [
        ["Link foreground", foreground],
        ["Link brand", semanticInk.brand],
        ["Link muted", mutedForeground],
      ]) {
        for (const [state, opacity] of [
          ["rest", 1],
          ["hover", linkOpacity.hover],
          ["active", linkOpacity.active],
        ]) {
          const inkState = opacity === 1 ? ink : composite({ ...ink, a: opacity }, bg);
          check(scheme, name, label, state, inkState, bg);
        }
      }
      // The navigation's active icon sits in a glass-control tile inside the
      // selected accordion row. Measure that real composition, not a plain
      // tile over the page.
      const navSelected = composite(selectedColor, bg);
      const navSelectedTile = composite(tokenColor(theme, scheme, "glass-control"), navSelected);
      check(scheme, name, "Nav active icon", "selected tile", semanticInk.brand, navSelectedTile, MIN_MARK_CONTRAST);
      check(scheme, name, "Nav active icon", "selected tile foreground", foreground, navSelectedTile, MIN_MARK_CONTRAST);
      check(scheme, name, "Focus edge", "rest", focusLine, bg, MIN_MARK_CONTRAST);

      // Brand ink: text and meaningful marks keep the brand hue while clearing
      // AA. Text sits on the page, the popover or the toast action row; marks
      // sit in control tiles, alert tiles, nav rails and the context ring.
      const navTile = composite(tokenColor(theme, scheme, "glass-control"), bg);
      const secondaryTrack = composite(secondary, popover);
      check(scheme, name, "Text accent brand", "rest", semanticInk.brand, bg);
      check(scheme, name, "AI source brand", "rest", semanticInk.brand, popover);
      check(scheme, name, "AI prompt brand", "rest", semanticInk.brand, bg);
      check(scheme, name, "Toast action brand", "rest", semanticInk.brand, popover);
      check(scheme, name, "File renamed", "rest", semanticInk.brand, bg);
      check(scheme, name, "File renamed", "selected", semanticInk.brand, selectedBg);
      check(scheme, name, "Nav active icon", "rest", semanticInk.brand, navTile, MIN_MARK_CONTRAST);      check(scheme, name, "Nav indicator", "rest", semanticInk.brand, bg, MIN_MARK_CONTRAST);
      check(scheme, name, "Toast info icon", "rest", semanticInk.brand, toastTile, MIN_MARK_CONTRAST);
      check(scheme, name, "Alert info icon", "rest", semanticInk.brand, composite(tint(theme, scheme, "brand", 14), alertPane), MIN_MARK_CONTRAST);
      check(scheme, name, "AI source icon", "rest", semanticInk.brand, popover, MIN_MARK_CONTRAST);
      check(scheme, name, "Context ring brand", "rest", semanticInk.brand, secondaryTrack, MIN_MARK_CONTRAST);

      // GradientText: every stop is text ink and must clear AA on the page,
      // card and panel. Brand and signal stops use the readable tone mix (the
      // raw brand token is 2.17:1 in light, the raw signal 4.10:1); the
      // shimmer preset is upstream's muted-foreground → foreground →
      // muted-foreground palette, so its ends are the muted ink.
      const signalInk = toneInk(theme, scheme, "signal", share);
      for (const [label, ink] of [
        ["GradientText brand", semanticInk.brand],
        ["GradientText brand end", signalInk],
        ["GradientText signal", signalInk],
        ["GradientText foreground", foreground],
        ["GradientText muted", mutedForeground],
        ["GradientText shimmer middle", foreground],
      ]) {
        check(scheme, name, label, "rest", ink, bg);
      }

      // Running ink: the busy dot and AI running text/spinner. The text must
      // clear 4.5:1; the mark is retested against the 3:1 graphics threshold.
      check(scheme, name, "AI running text", "rest", semanticInk.running, bg);
      check(scheme, name, "Dot busy", "rest", semanticInk.running, bg, MIN_MARK_CONTRAST);
      check(scheme, name, "AI running mark", "rest", semanticInk.running, bg, MIN_MARK_CONTRAST);

      // The solid destructive footer action: a 12% foreground mix carries the
      // primary foreground at rest, hover and active.
      // Window caption buttons (frameless Windows): the rest glyph is
      // foreground on the bar for every button; the close button's hovered
      // glyph is primary-foreground on the raw destructive fill. Both clear AA.
      check(scheme, name, "Window caption glyph", "rest", foreground, bg, MIN_MARK_CONTRAST);
      check(scheme, name, "Window caption close glyph", "hover", primaryInk, composite(destructive, bg), MIN_MARK_CONTRAST);

      const solid = mixOklab(destructive, 0.88, foreground, 0.12);
      for (const [state, opacity] of [
        ["rest", 1],
        ["hover", 0.94],
        ["active", 0.9],
      ]) {
        const solidInk = opacity === 1 ? primaryInk : composite({ ...primaryInk, a: opacity }, bg);
        const solidBg = opacity === 1 ? composite(solid, bg) : composite({ ...solid, a: opacity }, bg);
        check(scheme, name, "OverlayButton destructive", state, solidInk, solidBg);
      }

      // Field / OTP cell: GlassField, Input, Textarea, Select, OtpInput cells
      // and ShortcutInput sit on the translucent `field` fill; text, muted text
      // and the focus edge must clear AA over the pane composited on each page
      // surface. An OTP cell resting on a card reads foreground over the
      // composited card.
      const fieldPane = composite(tokenColor(theme, scheme, "field"), bg);
      check(scheme, name, "field foreground", "rest", foreground, fieldPane);
      check(scheme, name, "field muted", "rest", mutedForeground, fieldPane);
      check(scheme, name, "field focus edge", "rest", focusLine, fieldPane, MIN_MARK_CONTRAST);
      const cellPane = composite(tokenColor(theme, scheme, "card"), bg);
      check(scheme, name, "cell foreground", "rest", foreground, cellPane);

      checkHud(name, bg);
    }

    // Worst-case desktop backdrops behind the HUD face: an opaque black or
    // white desktop is the extreme the translucent hud-fill can sit over.
    // These rows bound the wallpaper claim to the black/white endpoints; no
    // translucent face can guarantee every arbitrary image.
    for (const [surface, desktop] of [
      ["desktop-black", { r: 0, g: 0, b: 0, a: 1 }],
      ["desktop-white", { r: 1, g: 1, b: 1, a: 1 }],
    ]) {
      checkHud(surface, desktop);
    }
  }
  return { rows, problems };
}

// ---------------------------------------------------------------------------
// Source recipes: prove the components still call toneInk().
// ---------------------------------------------------------------------------

function block(text, start, next) {
  const at = text.indexOf(start);
  if (at < 0) return "";
  const end = text.indexOf(next, at + start.length);
  return text.slice(at, end > 0 ? end : text.length);
}

/** Strip // and /* *\/ comments and keep string/template literal bodies, so a
 * literal-hex scan reads code only: a doc comment mentioning `nsh#9376` is
 * not a hex colour (`#9376` matches the 3-8 hex regex), a real `"#fff"` value
 * still is. Strings are kept (a hex literal lives in a string); comments are
 * replaced by spaces. Not a full lexer: regex literals are not in these files. */
export function withoutComments(text) {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const n = text[i + 1];
    if (c === "/" && n === "/") {
      while (i < text.length && text[i] !== "\n") { out += " "; i += 1; }
      continue;
    }
    if (c === "/" && n === "*") {
      i += 2;
      out += "  ";
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) {
        out += text[i] === "\n" ? "\n" : " ";
        i += 1;
      }
      if (i < text.length) { out += "  "; i += 2; }
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      const q = c;
      out += c;
      i += 1;
      while (i < text.length) {
        const ch = text[i];
        out += ch;
        i += 1;
        if (ch === "\\") { if (i < text.length) { out += text[i]; i += 1; } continue; }
        if (ch === q) break;
      }
      continue;
    }
    out += c;
    i += 1;
  }
  return out;
}

export function sourceProblems({ materials, base, ui, overlays, ai, solid, liquid, navigation, editors, data, hud, hudKit }) {
  const problems = [];
  if (!/const TONE_INK_SHARE = \d+;/.test(materials)) problems.push("src/sg/materials.ts: missing TONE_INK_SHARE");
  if (!/export const toneInk =/.test(materials)) problems.push("src/sg/materials.ts: missing toneInk()");
  if (!/brand:\s*"brand"/.test(materials)) problems.push("src/sg/materials.ts: TONE_TOKEN is missing brand");
  if (!/running:\s*"status-running"/.test(materials)) problems.push("src/sg/materials.ts: TONE_TOKEN is missing running (status-running)");
  if (!/accent: \(\) => toneInk\("brand"\)/.test(materials)) problems.push("src/sg/materials.ts: text.accent must use toneInk(\"brand\")");
  if (/accent: \(\) => token\("brand"\)/.test(materials)) problems.push("src/sg/materials.ts: text.accent falls back to token(\"brand\")");
  if (!/color-mix\(in oklab/.test(materials) || !/token\("foreground"\)/.test(materials)) {
    problems.push("src/sg/materials.ts: toneInk() must mix the tone with token(\"foreground\") in oklab");
  }
  if (!/\$\{TONE_INK_SHARE\}%/.test(materials) || !/\$\{100 - TONE_INK_SHARE\}%/.test(materials)) {
    problems.push("src/sg/materials.ts: toneInk() must use TONE_INK_SHARE for both sides of the mix");
  }
  if (!/export const badge =/.test(materials) || !/color-mix\(in oklch, \$\{token\("destructive"\)\} 12%/.test(materials)) {
    problems.push("src/sg/materials.ts: destructive badge tint must stay at 12%");
  }

  const badgeInk = block(base, "function badgeInk", "\n}");
  if (!/toneInk\(/.test(badgeInk)) problems.push("src/sg/kit/base.tsx: Badge ink must use toneInk()");
  if (/token\("(destructive|success|status-interrupted)"\)/.test(badgeInk)) problems.push("src/sg/kit/base.tsx: Badge ink falls back to a raw tone token");
  const badgeSurface = block(base, "function badgeSurface", "\n}");
  if (!/13%/.test(badgeSurface)) problems.push("src/sg/kit/base.tsx: success/warning badge tint must stay at 13%");
  if (!/tone === "info"\) return toneInk\("brand"\)/.test(badgeInk)) {
    problems.push('src/sg/kit/base.tsx: Badge info ink must use toneInk("brand")');
  }
  if (!/tone === "info" \? "brand" : tone/.test(badgeSurface)) {
    problems.push('src/sg/kit/base.tsx: Badge info surface must map to the brand tint');
  }

  const link = block(base, "export function Link", "\n}");
  if (!/tone(?:\(\))? === "brand" \? toneInk\("brand"\)/.test(link)) problems.push("src/sg/kit/base.tsx: Link tone=\"brand\" must use toneInk(\"brand\")");
  if (/token\("brand"\)/.test(link)) problems.push("src/sg/kit/base.tsx: Link tone=\"brand\" falls back to token(\"brand\")");
  if (!/hoverStyle=\{\{\s*opacity:\s*0\.94\s*\}\}/.test(link) || !/activeStyle=\{\{\s*opacity:\s*0\.92\s*\}\}/.test(link)) {
    problems.push("src/sg/kit/base.tsx: Link hover/active must keep opacity 0.94 / 0.92 (AA for all tones)");
  }
  if (/opacity:\s*0\.(?:72|55)\b/.test(link)) problems.push("src/sg/kit/base.tsx: Link falls back to the low-contrast 0.72/0.55 opacity recipe");

  const gradientStyle = block(base, "export function gradientTextStyle(", "\n}");
  if (!/color: "transparent"/.test(gradientStyle) || !/backgroundClip: "text"/.test(gradientStyle)) {
    problems.push('src/sg/kit/base.tsx: gradientTextStyle must clip a transparent gradient to the glyphs (backgroundClip "text")');
  }
  if (!/linear-gradient\(\$\{angle\}deg/.test(gradientStyle)) {
    problems.push("src/sg/kit/base.tsx: gradientTextStyle must build a linear-gradient from the angle");
  }
  const gradientStops = block(base, "function gradientTextStops(", "\n}");
  if (!/toneInk\("brand"\)/.test(gradientStops) || !/toneInk\("signal"\)/.test(gradientStops)) {
    problems.push('src/sg/kit/base.tsx: GradientText brand/signal stops must use toneInk("brand"/"signal")');
  }
  if (/token\("brand"\)|token\("signal"\)/.test(gradientStops)) {
    problems.push("src/sg/kit/base.tsx: GradientText falls back to the raw brand/signal tokens (below AA as text)");
  }
  if (!/token\("muted-foreground"\)\} 35%/.test(gradientStops) || !/token\("foreground"\)\} 50%/.test(gradientStops) || !/token\("muted-foreground"\)\} 65%/.test(gradientStops)) {
    problems.push("src/sg/kit/base.tsx: GradientText shimmer stops must keep upstream's 35/50/65 palette");
  }
  if (/#[0-9a-f]{3,8}\b/i.test(gradientStyle + gradientStops)) {
    problems.push("src/sg/kit/base.tsx: GradientText must carry no literal hex colour");
  }
  if (solid !== undefined && !/<GradientText label=\{props\.label \?\? ""\} tone="shimmer"/.test(solid)) {
    problems.push('src/sg/kit/solid-ai.tsx: TurnStatus label must be GradientText tone="shimmer"');
  }
  if (ai !== undefined && !/<GradientText label=\{summary\(\)\} tone="shimmer"/.test(ai)) {
    problems.push('src/sg/kit/ai.tsx: the streaming Reasoning summary must be GradientText tone="shimmer"');
  }

  const buttonInk = block(base, "function buttonInk", "\n}");
  if (!/toneInk\("destructive"\)/.test(buttonInk)) problems.push("src/sg/kit/base.tsx: destructive Button ink must use toneInk(\"destructive\")");
  if (/token\("destructive"\)/.test(buttonInk)) problems.push("src/sg/kit/base.tsx: destructive Button ink falls back to token(\"destructive\")");

  if (!/destructiveTint\(18\)/.test(block(base, "function buttonHover", "\n}"))) {
    problems.push("src/sg/kit/base.tsx: destructive Button hover must use the 18% tint");
  }
  if (!/12 \| 18/.test(block(base, "function destructiveTint", "\n}"))) {
    problems.push("src/sg/kit/base.tsx: destructiveTint() must keep the 12%/18% recipe");
  }
  if (!/destructiveTint\(12\)/.test(block(base, "function buttonSurface", "\n}"))) {
    problems.push("src/sg/kit/base.tsx: destructive Button rest must use the 12% tint");
  }
  if (!/destructiveDown/.test(block(base, "const buttonActive", ";"))) {
    problems.push("src/sg/kit/base.tsx: destructive Button must use destructiveDown()");
  }
  if (!/opacity: 0\.92/.test(block(base, "const destructiveDown", ";"))) {
    problems.push("src/sg/kit/base.tsx: destructiveDown() must keep opacity 0.92");
  }
  for (const tone of ["success", "warning", "destructive"]) {
    if (!new RegExp(`toneInk\\("${tone}"\\)`).test(block(base, "function alertTone", "\n}"))) {
      problems.push(`src/sg/kit/base.tsx: Alert ${tone} icon must use toneInk("${tone}")`);
    }
  }
  const alert = block(base, "function alertTone", "\n}");
  if (!/tone === "info"\) return \{ tint: token\("brand"\), ink: toneInk\("brand"\)/.test(alert)) {
    problems.push('src/sg/kit/base.tsx: Alert info icon must use toneInk("brand") over the brand tint');
  }
  if (!/props\.error \? toneInk\("destructive"\)/.test(block(base, "export function Label", "\n}"))) {
    problems.push("src/sg/kit/base.tsx: Label error ink must use toneInk(\"destructive\")");
  }
  if (!/toneInk\("destructive"\)/.test(block(base, "export function FormField", "\n}"))) {
    problems.push("src/sg/kit/base.tsx: FormField error icon/text must use toneInk(\"destructive\")");
  }

  if (!/toneInk\("destructive"\)/.test(block(ui, "export function Chip", "\n}"))) {
    problems.push("src/sg/ui.tsx: Chip destructive ink must use toneInk(\"destructive\")");
  }
  if (!/toneInk\("success"\)/.test(block(ui, "export function Dot", "\n}"))) {
    problems.push("src/sg/ui.tsx: Dot semantic tones must use toneInk()");
  }
  const dot = block(ui, "export function Dot", "\n}");
  if (!/tone(?:\(\))? === "busy" \? toneInk\("running"\)/.test(dot)) problems.push("src/sg/ui.tsx: Dot busy must use toneInk(\"running\")");
  if (/token\("status-running"\)/.test(dot)) problems.push("src/sg/ui.tsx: Dot busy falls back to token(\"status-running\")");

  if (navigation !== undefined) {
    if (!/toneInk\("brand"\)/.test(navigation)) problems.push("src/sg/kit/navigation.tsx: navigation active marks must use toneInk(\"brand\")");
    if (/token\("brand"\)/.test(navigation)) problems.push("src/sg/kit/navigation.tsx: navigation marks fall back to token(\"brand\")");
  }

  if (editors !== undefined) {
    if (!/checked:bg-primary checked:border-primary/.test(editors)) {
      problems.push("src/sg/kit/editors.tsx: RichEditor task checkbox must fill with primary when checked");
    }
    if (!/taskCheckmark:\s*\{\s*color:\s*token\("primary-foreground"\)/.test(editors)) {
      problems.push("src/sg/kit/editors.tsx: taskCheckmark must use primary-foreground (AA mark ink)");
    }
    if (/checked:bg-brand|checked:border-brand|brand-foreground/.test(editors)) {
      problems.push("src/sg/kit/editors.tsx: task checkbox falls back to the low-contrast brand fill/ink");
    }
    if (/#[0-9a-f]{3,8}\b/i.test(block(editors, "function editorStyles", "\n}"))) {
      problems.push("src/sg/kit/editors.tsx: no literal hex colour in editor styles");
    }
  }
  if (data !== undefined) {
    if (!/moveIndicator:\s*\{\s*backgroundColor:\s*toneInk\("brand"\)/.test(data)) {
      problems.push("src/sg/kit/data.tsx: DataTable moveIndicator mark must use toneInk(\"brand\")");
    }
  }

  if (!/toneInk\("destructive"\)/.test(block(overlays, "function MenuActionRow", "\n}"))) {
    problems.push("src/sg/kit/overlays.tsx: menu destructive row must use toneInk(\"destructive\")");
  }
  if (liquid !== undefined) {
    if (!/toneInk\("destructive"\)/.test(liquid)) problems.push("src/sg/kit/liquid.tsx: destructive ink must use toneInk(\"destructive\")");
    // nsh#9376 (Owner 2026-12-31): the guide's calibrated glass tint literals
    // (white / black / dark surface) are allowed in liquid.tsx; the rest of the
    // file stays token-driven and carries no literal hex.
    if (!/LIQUID_TINT_TABLE/.test(liquid)) problems.push("src/sg/kit/liquid.tsx: the calibrated glass tint table (LIQUID_TINT_TABLE) is missing");
    if (!/liquidTintFor\("menu", dark\)/.test(liquid)) problems.push("src/sg/kit/liquid.tsx: the menu popover tint must come from liquidTintFor(\"menu\", dark)");
    if (!/token\("glass-control"\)/.test(liquid)) problems.push("src/sg/kit/liquid.tsx: the blur/fallback glass fill must use token(\"glass-control\")");
    if (!/props\.selected \? token\("foreground"\) : liquidInk\(tone\)/.test(liquid)) problems.push("src/sg/kit/liquid.tsx: selected liquid ink must use foreground");
    if (!/opts\.selected \? token\("glass-state"\) : \(opts\.tint \?\? liquidTint\(tone, undefined, dark\)\)/.test(liquid)) problems.push("src/sg/kit/liquid.tsx: selected liquid glassTintColor must use glass-state");
    if (!/background:\s*"transparent"|backgroundColor:\s*"transparent"/.test(liquid)) problems.push('src/sg/kit/liquid.tsx: the native glass surface must be transparent (the colour is the tint, nsh#9376)');
    if (/#[0-9a-f]{3,8}\b/i.test(withoutComments(liquid))) problems.push("src/sg/kit/liquid.tsx: no literal hex colour (comments are ignored; nsh#9376 in prose is not a colour)");
  }
  const toast = block(overlays, "function toastTint", "\n}");
  for (const tone of ["success", "warning", "destructive"]) {
    if (!new RegExp(`toneInk\\("${tone}"\\)`).test(toast)) {
      problems.push(`src/sg/kit/overlays.tsx: toast ${tone} icon must use toneInk("${tone}")`);
    }
  }
  if (!/return toneInk\("brand"\)/.test(toast)) problems.push("src/sg/kit/overlays.tsx: toast info icon must use toneInk(\"brand\")");
  if (/token\("brand"\)/.test(toast)) problems.push("src/sg/kit/overlays.tsx: toast info icon falls back to token(\"brand\")");
  const toastCard = block(overlays, "export function ToastCard", "\n}");
  if (!/color: toneInk\("brand"\)/.test(toastCard)) problems.push("src/sg/kit/overlays.tsx: toast action label must use toneInk(\"brand\")");
  if (/color: token\("brand"\)/.test(toastCard)) problems.push("src/sg/kit/overlays.tsx: toast action label falls back to token(\"brand\")");
  const overlayButton = block(overlays, "function OverlayButton", "\n}\n");
  if (!/backgroundColor: `color-mix\(in oklab, \$\{token\("destructive"\)\} 88%, \$\{token\("foreground"\)\} 12%\)`/.test(overlayButton)) {
    problems.push("src/sg/kit/overlays.tsx: destructive OverlayButton must mix 12% foreground into the fill");
  }
  if (!/kind === "destructive" \? 0\.9 : 0\.72/.test(overlayButton)) {
    problems.push("src/sg/kit/overlays.tsx: destructive OverlayButton active opacity must stay at 0.9");
  }

  for (const [fragment, tone, label] of [
    ['color: props.tone === "error" ? toneInk("destructive") : token("foreground")', "destructive", "OutputBlock error"],
    ['fontSize: 11.5, lineHeight: 16, color: toneInk("warning")', "warning", "AskCard eyebrow"],
    ['fraction() >= 0.9 ? toneInk("destructive") : fraction() >= 0.7 ? toneInk("warning")', "warning", "ContextRing tone"],
    ['notice().status === "completed"\n                    ? toneInk("success")\n                    : notice().status === "failed"\n                      ? toneInk("destructive")', "success", "TaskNotice dots"],
    ['numberOfLines: 1, fontSize: 12, lineHeight: 16, color: props.error ? toneInk("destructive")', "destructive", "Tag error text"],
    ['fontVariant: ["tabular-nums"], fontSize: 12, lineHeight: 17, color: toneInk("success")', "success", "DiffStats added"],
    ['color: toneInk("destructive") }}>{`−${props.removed}`}', "destructive", "DiffStats removed"],
    ['color: line().startsWith("+")\n                  ? toneInk("success")', "success", "DiffView added text"],
    ['line().startsWith("-")\n                    ? toneInk("destructive")', "destructive", "DiffView removed text"],
    ['marginTop: 8, fontSize: 14, lineHeight: 20, color: toneInk("destructive")', "destructive", "QuestionnaireError"],
  ]) {
    const hits = solid.split(fragment).length - 1;
    if (hits < 1) problems.push(`src/sg/kit/solid-ai.tsx: ${label} must use toneInk("${tone}")`);
  }
  if (!/tint=\{state\(\) === "error" \? toneInk\("destructive"\)/.test(ai)) {
    problems.push("src/sg/kit/ai.tsx: AttachmentMedia error marks must use toneInk(\"destructive\")");
  }
  if (!/props\.state === "error" \? toneInk\("destructive"\) : token\("muted-foreground"\)/.test(ai)) {
    problems.push("src/sg/kit/ai.tsx: AttachmentDescription error text must use toneInk(\"destructive\")");
  }
  for (const [name, tone] of [
    ["statusTone", "success"],
    ["statusTone", "destructive"],
    ["statusTone", "warning"],
    ["fileTone", "success"],
    ["fileTone", "destructive"],
    ["fileTone", "warning"],
  ]) {
    if (!new RegExp(`toneInk\\("${tone}"\\)`).test(block(ai, `function ${name}`, "\n}"))) {
      problems.push(`src/sg/kit/ai.tsx: ${name} must use toneInk("${tone}")`);
    }
  }
  if (!/if \(status === "running"\) return toneInk\("running"\)/.test(block(ai, "function statusTone", "\n}"))) {
    problems.push('src/sg/kit/ai.tsx: statusTone running must use toneInk("running")');
  }
  if (/token\("status-running"\)/.test(ai)) problems.push("src/sg/kit/ai.tsx: raw token(\"status-running\") remains");
  const inlineCitation = block(ai, "export function InlineCitation", "\n}");
  if (!/tint=\{toneInk\("brand"\)\}/.test(inlineCitation) || !/color: toneInk\("brand"\)/.test(inlineCitation)) {
    problems.push('src/sg/kit/ai.tsx: source icon and "Open source" text must use toneInk("brand")');
  }
  if (!/color: toneInk\("brand"\)/.test(block(ai, "export function Terminal", "\n}"))) {
    problems.push('src/sg/kit/ai.tsx: command prompt accent must use toneInk("brand")');
  }
  if (!/status === "renamed"\) return toneInk\("brand"\)/.test(block(ai, "function fileTone", "\n}"))) {
    problems.push('src/sg/kit/ai.tsx: renamed file mark must use toneInk("brand")');
  }
  const dotLoader = block(solid, "export function DotLoader", "\n}");
  if (!/toneInk\("running"\)/.test(dotLoader)) problems.push('src/sg/kit/solid-ai.tsx: DotLoader must use toneInk("running")');
  if (/token\("status-running"\)/.test(dotLoader)) problems.push("src/sg/kit/solid-ai.tsx: DotLoader falls back to token(\"status-running\")");
  if (hud !== undefined) {
    // HUD source contract: the surface reads hud-fill/hud-edge/HUD_BLUR from
    // the theme; the waveform reads the signal token (and the warning token
    // for permission); no hex literals anywhere in the HUD module.
    for (const [needle, label] of [
      [/token\("hud-fill"\)/, "hudSurface must fill with token(\"hud-fill\")"],
      [/token\("hud-edge"\)/, "hudSurface must draw its edge with token(\"hud-edge\")"],
      [/HUD_BLUR/, "hudSurface must use the 30 pt HUD_BLUR recipe"],
      [/material:\s*"hudWindow"/, "hudBackdrop must use macOS hudWindow vibrancy"],
      [/material:\s*"blur"/, "hudBackdrop must use the Windows per-view blur"],
    ]) {
      if (!needle.test(hud)) problems.push(`src/sg/kit/hud.tsx / materials.ts: ${label}`);
    }
    if (/material:\s*"window"/.test(hud)) {
      problems.push("src/sg/kit/hud.tsx / materials.ts: HUD must not use a window-level Mica backdrop");
    }
    const hudCode = hud.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
    if (/#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b/i.test(hudCode)) problems.push("src/sg/kit/hud.tsx: no literal hex colour");
    if (!/return token\("signal"\)/.test(block(hud, "function waveColor", "\n}"))) {
      problems.push('src/sg/kit/hud.tsx: Waveform default tone must use token("signal")');
    }
    if (!/token\("status-interrupted"\)/.test(block(hud, "function waveColor", "\n}"))) {
      problems.push('src/sg/kit/hud.tsx: permission waveform must use token("status-interrupted")');
    }
    if (!/export const WAVEFORM_BAR_ALPHA = 1;/.test(hud)) {
      problems.push("src/sg/kit/hud.tsx: Waveform must export WAVEFORM_BAR_ALPHA = 1 (effective 3:1 mark contrast)");
    }
    if (!/cx\.globalAlpha = WAVEFORM_BAR_ALPHA;/.test(hud)) {
      problems.push("src/sg/kit/hud.tsx: Waveform must draw bars at WAVEFORM_BAR_ALPHA");
    }
    if (/globalAlpha = clamp\(0\.5 \+ value/.test(hud)) {
      problems.push("src/sg/kit/hud.tsx: Waveform must not scale bar alpha by value (drops below 3:1)");
    }
    if (!/const CONFIRM_BAR_ALPHA = 1;/.test(hud)) {
      problems.push("src/sg/kit/hud.tsx: InlineConfirm countdown bar must set CONFIRM_BAR_ALPHA = 1 (effective 3:1 over its track)");
    }
    if (!/const barInk = \(\) => toneInk\("warning"\);/.test(hud)) {
      problems.push('src/sg/kit/hud.tsx: InlineConfirm countdown track/fill must use toneInk("warning")');
    }
    if (!/color-mix\(in oklab, \$\{barInk\(\)\} 15%, transparent\)/.test(hud)) {
      problems.push("src/sg/kit/hud.tsx: InlineConfirm countdown track must be 15% warning ink");
    }
    if (!/backgroundColor: barInk\(\),\s*\n\s*opacity: CONFIRM_BAR_ALPHA,/.test(hud)) {
      problems.push("src/sg/kit/hud.tsx: InlineConfirm countdown fill must use barInk() at CONFIRM_BAR_ALPHA");
    }
    if (/backgroundColor: barColor\(\),\s*\n\s*opacity: 0\.9,/.test(hud)) {
      problems.push("src/sg/kit/hud.tsx: InlineConfirm countdown fill must not stay raw status-interrupted at opacity 0.9");
    }
    if (!/backgroundColor: token\("signal"\),\s*\n\s*opacity: 0\.9,/.test(hud)) {
      problems.push("src/sg/kit/hud.tsx: LiveTranscript caret must stay signal at opacity 0.9 (measured by the HUD signal caret row)");
    }
    const kit = hudKit ?? hud;
    if (!/export const RING_METER_MARK_ALPHA = 1;/.test(hud)) {
      problems.push("src/sg/kit/hud.tsx: RingMeter lit ticks must set RING_METER_MARK_ALPHA = 1 (effective 3:1 mark contrast)");
    }
    if (!/cx\.globalAlpha = RING_METER_MARK_ALPHA;/.test(kit)) {
      problems.push("src/sg/kit/hud.tsx: RingMeter must draw lit ticks at RING_METER_MARK_ALPHA");
    }
    if (!/function ringColor\(/.test(kit) || !/toneInk\("brand"\)/.test(kit) || !/toneInk\("warning"\)/.test(kit)) {
      problems.push('src/sg/kit/hud.tsx: RingMeter marks must use toneInk("brand")/toneInk("warning")/toneInk("success")/toneInk("destructive") so they clear 3:1 over the signal-soft core well');
    }
    if (!/cx\.strokeStyle = tick\.status === "pending" \? token\("signal-line"\) : inkColor;/.test(kit)) {
      problems.push('src/sg/kit/hud.tsx: RingMeter pending ticks must use token("signal-line") (a track, not an ink)');
    }
  }
  return problems;
}

// ---------------------------------------------------------------------------
// Demo/preview sources: brand text and meaningful icons must also route
// through toneInk("brand"). Decorative brand surfaces (swatches, gradients,
// effect colours, carets, fixtures) intentionally keep the raw token.
// ---------------------------------------------------------------------------

const DEMO_RULES = [
  {
    path: "src/pages/Text.tsx",
    count: 2,
    require: /color: toneInk\("brand"\)/,
    forbid: /color: token\("(?:brand|success|status-interrupted|destructive)"\)/,
    requires: [/color: toneInk\("success"\)/, /color: toneInk\("warning"\)/, /color: toneInk\("destructive"\)/],
  },
  { path: "src/pages/Layout.tsx", count: 7, require: /toneInk\("brand"\)/, forbid: /token\("brand"\)/ },
  { path: "src/pages/Overlays.tsx", count: 2, require: /toneInk\("brand"\)/, forbid: /(?:color|tint)[^\n]*token\("brand"\)/ },
  { path: "src/pages/Editors.tsx", count: 1, require: /toneInk\("brand"\)/, forbid: /token\("brand"\)/ },
  { path: "src/pages/Navigation.tsx", count: 2, require: /toneInk\("brand"\)/, forbid: /token\("brand"\)/ },
  { path: "src/pages/ProgressiveBlur.tsx", count: 1, require: /toneInk\("brand"\)/, forbid: /tint=\{[^}]*token\("brand"\)/ },
  { path: "src/pages/Collections.tsx", count: 3, require: /toneInk\("brand"\)/, forbid: /token\("brand"\)/ },
  { path: "src/pages/AI.tsx", count: 1, require: /toneInk\("brand"\)/, forbid: /token\("brand"\)/ },
  // The runtime-note icon's brand ink moved with the panel into the public
  // PreviewPanel module; the demo wrapper is layout-free now.
  { path: "src/sg/preview/panel.tsx", count: 1, require: /toneInk\("brand"\)/, forbid: /token\("brand"\)/ },
  { path: "src/preview/specimens/ai.tsx", count: 1, require: /toneInk\("brand"\)/, forbid: /token\("brand"\)/ },
];

export function demoSourceProblems(files) {
  const problems = [];
  for (const rule of DEMO_RULES) {
    const text = files[rule.path];
    if (text === undefined) {
      problems.push(`${rule.path}: missing from the contrast scan`);
      continue;
    }
    const hits = (text.match(new RegExp(rule.require.source, "g")) ?? []).length;
    if (hits < (rule.count ?? 1)) problems.push(`${rule.path}: expected at least ${rule.count ?? 1} toneInk("brand") route(s)`);
    if (rule.forbid && rule.forbid.test(text)) problems.push(`${rule.path}: raw brand token fallback remains (${rule.forbid})`);
    for (const needle of rule.requires ?? []) {
      if (!needle.test(text)) problems.push(`${rule.path}: missing required route ${needle}`);
    }
  }
  return problems;
}

// ---------------------------------------------------------------------------
// Class-string scan: demo, kit and preview class lists must not reintroduce
// raw brand utilities (text-brand, bg-brand, border-brand), state-selected
// primary fills, low-contrast ring tokens (outline-ring/ring-ring) or an
// alpha-diluted focus-line. Tints (brand-muted) and the primary-on-checked
// recipe (checked:bg-primary + primary-foreground mark) stay allowed.
// ---------------------------------------------------------------------------

const STATE_BRAND_CLASS = /^(?:text|bg|border|outline|ring|fill|stroke|decoration|divide|from|via|to)-brand$/;
const STATE_PRIMARY_CLASS = /^(?:group-)?(?:selected|aria-selected|focus|focus-visible):(?:text|bg|border|outline|ring)-(?:primary|primary-foreground)$/;
const WEAK_RING_CLASS = /^(?:outline-ring|ring-ring|outline-focus-line\/[\d.[\]%]+|ring-focus-line\/[\d.[\]%]+)$/;

/** Whether one whitespace class token is a forbidden contrast shape. */
export function classTokenProblem(token) {
  const t = token.replace(/^!/, "");
  const base = t.slice(t.lastIndexOf(":") + 1);
  if (STATE_BRAND_CLASS.test(base)) return "raw brand utility";
  if (base === "outline-ring" || base === "ring-ring") return "low-contrast ring token";
  if (STATE_PRIMARY_CLASS.test(t)) return "selected/focus primary fill";
  if (WEAK_RING_CLASS.test(base)) return "diluted focus-line";
  return null;
}

/** String-literal bodies with their 1-based line, comments skipped. */
function classLiterals(text) {
  const literals = [];
  let line = 1;
  let i = 0;
  const push = (body, startLine) => literals.push({ body, line: startLine });
  while (i < text.length) {
    const c = text[i];
    const next = text[i + 1];
    if (c === "\n") {
      line += 1;
      i += 1;
      continue;
    }
    if (c === "/" && next === "/") {
      while (i < text.length && text[i] !== "\n") i += 1;
      continue;
    }
    if (c === "/" && next === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) {
        if (text[i] === "\n") line += 1;
        i += 1;
      }
      i += 2;
      continue;
    }
    if (c === '"' || c === "'") {
      const startLine = line;
      let j = i + 1;
      let body = "";
      while (j < text.length && text[j] !== c) {
        if (text[j] === "\\") {
          body += text[j + 1] ?? "";
          j += 2;
        } else {
          if (text[j] === "\n") line += 1;
          body += text[j];
          j += 1;
        }
      }
      push(body, startLine);
      i = j + 1;
      continue;
    }
    if (c === "`") {
      const startLine = line;
      let j = i + 1;
      let body = "";
      while (j < text.length && text[j] !== "`") {
        if (text[j] === "\\") {
          body += text[j + 1] ?? "";
          j += 2;
        } else {
          if (text[j] === "\n") line += 1;
          body += text[j];
          j += 1;
        }
      }
      push(body, startLine);
      i = j + 1;
      continue;
    }
    i += 1;
  }
  return literals;
}

/**
 * Scan class-ish string literals for raw brand/primary and weak-ring shapes.
 * `files` maps repo-relative path to file text.
 * @returns {string[]}
 */
export function classProblems(files) {
  const problems = [];
  const seen = new Set();
  for (const [path, text] of Object.entries(files)) {
    for (const literal of classLiterals(text)) {
      for (const token of literal.body.split(/\s+/)) {
        if (!token) continue;
        const kind = classTokenProblem(token);
        if (!kind) continue;
        const key = `${path}:${literal.line}:${token}`;
        if (seen.has(key)) continue;
        seen.add(key);
        problems.push(`${path}:${literal.line}: ${kind} \`${token}\``);
      }
    }
  }
  return problems;
}

/** Read every TS/TSX file under the demo, kit and preview trees. */
export function classScanFiles(repo) {
  const files = {};
  const walk = (rel) => {
    const dir = resolve(repo, rel);
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const child = `${rel}/${entry.name}`;
      if (entry.isDirectory()) walk(child);
      else if (/\.tsx?$/.test(entry.name)) files[child] = readFileSync(resolve(repo, child), "utf8");
    }
  };
  for (const root of ["src/pages", "src/preview", "src/sg"]) walk(root);
  return files;
}

// ---------------------------------------------------------------------------
// Self-test.
// ---------------------------------------------------------------------------

const FIXTURE_THEME = {
  cssVars: {
    light: {
      background: "oklch(0.925 0.007 265)",
      foreground: "oklch(0.16 0 0)",
      "muted-foreground": "oklch(0.47 0 0)",
      card: "oklch(0.98 0.004 265 / 60%)",
      panel: "oklch(0.975 0.004 265 / 44%)",
      popover: "oklch(0.985 0.003 265 / 96%)",
      primary: "oklch(0.2 0 0)",
      "primary-foreground": "oklch(0.985 0 0)",
      secondary: "oklch(0.3 0.02 265 / 9%)",
      "secondary-foreground": "oklch(0.2 0 0)",
      destructive: "oklch(0.577 0.245 27.325)",
      success: "oklch(0.58 0.15 152)",
      "status-interrupted": "oklch(0.66 0.16 58)",
      brand: "oklch(0.68 0.13 165)",
      "status-running": "oklch(0.52 0 0)",
      "glass-state": "oklch(0.3 0.02 265 / 9%)",
      "glass-control": "oklch(1 0 0 / 55%)",
      "focus-line": "oklch(0.2 0 0 / 50%)",
      signal: "oklch(0.52 0.14 230)",
      "signal-soft": "oklch(0.52 0.14 230 / 14%)",
      "signal-line": "oklch(0.52 0.14 230 / 44%)",
      "hud-fill": "oklch(0.985 0.003 265 / 99%)",
      "hud-edge": "oklch(0.38 0.03 265 / 17%)",
      field: "oklch(1 0 0 / 60%)",
    },
    dark: {
      background: "oklch(0.16 0 0)",
      foreground: "oklch(0.985 0 0)",
      "muted-foreground": "oklch(0.72 0 0)",
      card: "oklch(0.31 0 0 / 46%)",
      panel: "oklch(1 0 0 / 4.5%)",
      popover: "oklch(0.22 0 0 / 96%)",
      primary: "oklch(0.94 0 0)",
      "primary-foreground": "oklch(0.18 0 0)",
      secondary: "oklch(1 0 0 / 10%)",
      "secondary-foreground": "oklch(0.985 0 0)",
      destructive: "oklch(0.704 0.191 22.216)",
      success: "oklch(0.74 0.16 152)",
      "status-interrupted": "oklch(0.77 0.15 62)",
      brand: "oklch(0.78 0.13 166)",
      "status-running": "oklch(0.72 0 0)",
      "glass-state": "oklch(1 0 0 / 7%)",
      "glass-control": "oklch(1 0 0 / 7%)",
      "focus-line": "oklch(1 0 0 / 40%)",
      signal: "oklch(0.78 0.12 215)",
      "signal-soft": "oklch(0.78 0.12 215 / 16%)",
      "signal-line": "oklch(0.78 0.12 215 / 46%)",
      "hud-fill": "oklch(0.22 0 0 / 92%)",
      "hud-edge": "oklch(1 0 0 / 10%)",
      field: "oklch(1 0 0 / 6%)",
    },
  },
};

const FIXTURE_SOURCES = {
  materials: [
    'const TONE_INK_SHARE = 40;',
    'const TONE_TOKEN = { success: "success", warning: "status-interrupted", destructive: "destructive", brand: "brand", running: "status-running", signal: "signal" };',
    'export const toneInk = (tone: SemanticTone) =>\n  `color-mix(in oklab, ${toneToken(tone)} ${TONE_INK_SHARE}%, ${token("foreground")} ${100 - TONE_INK_SHARE}%)`;',
    'export const badge = (tone) => ({ backgroundColor: `color-mix(in oklch, ${token("destructive")} 12%, transparent)` });',
    'export const text = { accent: () => toneInk("brand") };',
  ].join("\n"),
  base: [
    'function badgeInk(tone: BadgeTone): string { if (tone === "info") return toneInk("brand"); return toneInk(tone); }',
    'function badgeSurface(tone: BadgeTone, size: "sm" | "md"): ViewStyle { const tint = toneToken(tone === "info" ? "brand" : tone); return { backgroundColor: `color-mix(in oklab, ${tint} 13%, transparent)` }; }',
    'function buttonInk(variant: ButtonVariant, isSelected: boolean): string { return toneInk("destructive"); }',
    'function destructiveTint(percent: 12 | 18): ViewStyle { return {}; }',
    'function buttonSurface(variant: ButtonVariant, isSelected: boolean): ViewStyle { return destructiveTint(12); }',
    'function buttonHover(variant: ButtonVariant, isSelected: boolean): ViewStyle { return destructiveTint(18); }',
    'const destructiveDown = () => ({ opacity: 0.92 });',
    'const buttonActive = (variant: ButtonVariant): ViewStyle => (variant === "destructive" ? destructiveDown() : pressDown());',
    'function alertTone(tone: AlertTone) { if (tone === "success") return { ink: toneInk("success") }; if (tone === "warning") return { ink: toneInk("warning") }; if (tone === "destructive") return { ink: toneInk("destructive") }; if (tone === "info") return { tint: token("brand"), ink: toneInk("brand") }; }',
    'export function Link(props: LinkProps) { const ink = () => (tone === "brand" ? toneInk("brand") : token("foreground")); <Text hoverStyle={{ opacity: 0.94 }} activeStyle={{ opacity: 0.92 }} /> }',
    'function gradientTextStops(tone: GradientTextTone): string[] { if (tone === "shimmer") return [`${token("muted-foreground")} 35%`, `${token("foreground")} 50%`, `${token("muted-foreground")} 65%`]; return [`${toneInk("brand")} 0%`, `${toneInk("signal")} 100%`]; }',
    'export function gradientTextStyle(options?: GradientTextStyleOptions): TextStyle { return { color: "transparent", backgroundImage: `linear-gradient(${angle}deg, ${stops.join(", ")})`, backgroundClip: "text" }; }',
    'export function Label(props: LabelProps) { const ink = () => (props.error ? toneInk("destructive") : token("foreground")); }',
    'export function FormField(props: FormFieldProps) { <Icon tint={toneInk("destructive")} /> <Text style={{ color: toneInk("destructive") }} /> }',
  ].join("\n"),
  ui: 'export function Chip() { toneInk("destructive"); }\nexport function Dot() { toneInk("success"); tone === "busy" ? toneInk("running") : token("muted-foreground"); }',
  navigation: 'const indicator = () => toneInk("brand"); const active = () => toneInk("brand"); const dirty = () => toneInk("brand");',
  overlays: [
    'function MenuActionRow(props: { item: MenuAction }) { item.destructive ? toneInk("destructive") : token("muted-foreground"); }',
    'function toastTint(tone: ToastTone): string { if (tone === "success") return toneInk("success"); if (tone === "warning") return toneInk("warning"); if (tone === "error") return toneInk("destructive"); return toneInk("brand"); }',
    'export function ToastCard() { <Text style={{ fontSize: 12, fontWeight: "600", color: toneInk("brand") }} /> }',
    'function OverlayButton() { activeStyle={{ opacity: kind === "destructive" ? 0.9 : 0.72 }}; backgroundColor: `color-mix(in oklab, ${token("destructive")} 88%, ${token("foreground")} 12%)`; }',
  ].join("\n"),
  ai: 'function statusTone() { if (status === "running") return toneInk("running"); return toneInk("success") + toneInk("destructive") + toneInk("warning"); }\nfunction fileTone() { if (status === "renamed") return toneInk("brand"); return toneInk("success") + toneInk("destructive") + toneInk("warning"); }\nexport function InlineCitation() { <Icon tint={toneInk("brand")} /> <Text style={{ color: toneInk("brand") }} /> }\nexport function Terminal() { <Text style={{ color: toneInk("brand") }} /> }\ntint={state() === "error" ? toneInk("destructive") : undefined}\ncolor: props.state === "error" ? toneInk("destructive") : token("muted-foreground"),\n<If when={streaming()}>\n  <GradientText label={summary()} tone="shimmer" fontSize={12.5} lineHeight={18} />\n</If>',
  solid: 'color: props.tone === "error" ? toneInk("destructive") : token("foreground")\nfontSize: 11.5, lineHeight: 16, color: toneInk("warning")\nfraction() >= 0.9 ? toneInk("destructive") : fraction() >= 0.7 ? toneInk("warning")\nnotice().status === "completed"\n                    ? toneInk("success")\n                    : notice().status === "failed"\n                      ? toneInk("destructive")\nnumberOfLines: 1, fontSize: 12, lineHeight: 16, color: props.error ? toneInk("destructive")\nfontVariant: ["tabular-nums"], fontSize: 12, lineHeight: 17, color: toneInk("success")\ncolor: toneInk("destructive") }}>{`−${props.removed}`}\ncolor: line().startsWith("+")\n                  ? toneInk("success")\nline().startsWith("-")\n                    ? toneInk("destructive")\nmarginTop: 8, fontSize: 14, lineHeight: 20, color: toneInk("destructive")\nexport function DotLoader() { backgroundColor: props.tint ?? toneInk("running"); }\n<GradientText label={props.label ?? ""} tone="shimmer" fontSize={12.5} lineHeight={18} numberOfLines={1} style={{ flexShrink: 1, minWidth: 0 }} />',
  liquid: 'export const LIQUID_TINT_TABLE = { menu: { light: 0.34, dark: 0.42 }, composer: { light: 0.32, dark: 0.58 }, composerTyping: { light: 0.5, dark: 0.64 }, quiet: { light: 0.56, dark: 0.08 }, tone: { light: 0.2, dark: 0.26 }, pill: { light: 0.78, dark: 0.72 }, main: { light: 0.88, dark: 0.88 } } as const;\nexport function liquidInk() { return toneInk("destructive"); }\nexport const glass = token("glass-control");\nconst ink = () => (props.selected ? token("foreground") : liquidInk(tone));\nconst tint = opts.selected ? token("glass-state") : (opts.tint ?? liquidTint(tone, undefined, dark));\nconst shadow = { backgroundColor: "transparent", borderWidth: 0, glassTintColor: opts.tint ?? liquidTintFor("menu", dark) };',
  editors: 'const RICH_TASK_CHECKBOX_CLASS = "border border-border checked:bg-primary checked:border-primary hover:border-focus-line";\nfunction editorStyles() { return { taskCheckmark: { color: token("primary-foreground"), fontSize: 12 } }; }',
  data: 'const DATATABLE_CLASSES = { resizeHandle: "bg-border", selectionOutline: "outline-1 outline-focus-line" };\nfunction dataTableStyles() { return { moveIndicator: { backgroundColor: toneInk("brand") } }; }',
  hud: [
    'export const HUD_BLUR = "blur(30px) saturate(168%)";',
    'export const hudSurface = () => ({ backgroundColor: token("hud-fill"), backdropFilter: HUD_BLUR, boxShadow: `0 0 0 1px ${token("hud-edge")}` });',
    'export const hudBackdrop = (os) => (os === "macos" ? { macos: { backdrop: { material: "hudWindow" } } } : { windows: { backdrop: { material: "blur" } } });',
    'function waveColor(tone) { if (tone === "warning") return token("status-interrupted"); return token("signal"); }',
    'export const WAVEFORM_BAR_ALPHA = 1;',
    'const draw = () => { cx.globalAlpha = WAVEFORM_BAR_ALPHA; };',
    'const CONFIRM_BAR_ALPHA = 1;',
    'const barInk = () => toneInk("warning");',
    'const track = () => ({ backgroundColor: `color-mix(in oklab, ${barInk()} 15%, transparent)` });',
    'const fill = () => ({ backgroundColor: barInk(),\n    opacity: CONFIRM_BAR_ALPHA, });',
    'const caret = () => ({ backgroundColor: token("signal"),\n    opacity: 0.9, });',
    'export const RING_METER_MARK_ALPHA = 1;',
    'function ringColor(tone) { if (tone === "warning") return toneInk("warning"); return toneInk("brand") + toneInk("success") + toneInk("destructive"); }',
    'const ringDraw = () => { cx.globalAlpha = RING_METER_MARK_ALPHA; cx.strokeStyle = tick.status === "pending" ? token("signal-line") : inkColor; };',
  ].join("\n"),
};

const FIXTURE_DEMO = {
  "src/pages/Text.tsx": 'color: toneInk("brand"); color: toneInk("brand"); color: toneInk("success"); color: toneInk("warning"); color: toneInk("destructive");',
  "src/pages/Layout.tsx": Array.from({ length: 7 }, () => 'toneInk("brand")').join(" "),
  "src/pages/Overlays.tsx": 'toneInk("brand") toneInk("brand")',
  "src/pages/Editors.tsx": 'toneInk("brand")',
  "src/pages/Navigation.tsx": 'toneInk("brand") toneInk("brand")',
  "src/pages/ProgressiveBlur.tsx": 'toneInk("brand")',
  "src/pages/Collections.tsx": 'toneInk("brand") toneInk("brand") toneInk("brand")',
  "src/pages/AI.tsx": 'toneInk("brand")',
  "src/sg/preview/panel.tsx": 'toneInk("brand")',
  "src/preview/specimens/ai.tsx": 'toneInk("brand")',
};

function selfTest() {
  const cases = [
    ["valid theme at 40%", measure(FIXTURE_THEME, 40).problems.length, 0],
    ["raw tone ink at 100% fails", measure(FIXTURE_THEME, 100).problems.length > 0, true],
    ["ink mixed toward the surface fails", measure({ cssVars: { ...FIXTURE_THEME.cssVars, light: { ...FIXTURE_THEME.cssVars.light, foreground: "oklch(0.925 0.007 265)" } } }, 40).problems.length > 0, true],
    ["valid source recipes", sourceProblems(FIXTURE_SOURCES).length, 0],
    ["valid demo recipes", demoSourceProblems(FIXTURE_DEMO).length, 0],
    ["Link old 0.72/0.55 opacity fails in light", measure(FIXTURE_THEME, 40, { hover: 0.72, active: 0.55 }).problems.some((p) => p.includes("Link")), true],
    ["Link old 0.9 muted opacity fails in light", measure(FIXTURE_THEME, 40, { hover: 0.9, active: 0.9 }).problems.some((p) => p.includes("Link muted")), true],
    ["Link state source reverted to 0.72/0.55 fails", sourceProblems({ ...FIXTURE_SOURCES, base: FIXTURE_SOURCES.base.replace('hoverStyle={{ opacity: 0.94 }} activeStyle={{ opacity: 0.92 }}', 'hoverStyle={{ opacity: 0.72 }} activeStyle={{ opacity: 0.55 }}') }).length > 0, true],
    ["reverted task checkbox brand fill fails", sourceProblems({ ...FIXTURE_SOURCES, editors: FIXTURE_SOURCES.editors.replace("checked:bg-primary checked:border-primary", "checked:bg-brand checked:border-brand") }).length > 0, true],
    ["reverted task mark brand-foreground fails", sourceProblems({ ...FIXTURE_SOURCES, editors: FIXTURE_SOURCES.editors.replace('token("primary-foreground")', 'token("brand-foreground")') }).length > 0, true],
    ["reverted moveIndicator raw brand fails", sourceProblems({ ...FIXTURE_SOURCES, data: FIXTURE_SOURCES.data.replace('moveIndicator: { backgroundColor: toneInk("brand") }', 'moveIndicator: { backgroundColor: token("brand") }') }).length > 0, true],
    ["old Pagination selected:bg-brand class fails", classProblems({ "src/pages/Collections.tsx": 'itemClass="selected:bg-brand selected:text-brand-foreground focus:outline-2 focus:outline-ring"' }).length > 0, true],
    ["old Tree selected:text-brand class fails", classProblems({ "src/pages/Collections.tsx": 'itemClass="selected:bg-brand-muted selected:text-brand"' }).length > 0, true],
    ["old Forms group-selected:text-brand fails", classProblems({ "src/pages/Forms.tsx": 'class="text-foreground transition-colors group-selected:text-brand"' }).length > 0, true],
    ["old Forms group-focus:border-brand fails", classProblems({ "src/pages/Forms.tsx": 'class="group-data-range-middle:bg-transparent group-focus:border-brand"' }).length > 0, true],
    ["old kit date group-aria-selected:text-brand fails", classProblems({ "src/sg/kit/date.tsx": 'class="text-foreground group-aria-selected:text-brand"' }).length > 0, true],
    ["old RichEditor checked:bg-brand fails", classProblems({ "src/sg/kit/editors.tsx": 'const RICH_TASK_CHECKBOX_CLASS = "border border-border checked:bg-brand checked:border-brand";' }).length > 0, true],
    ["old DataTable moveIndicator bg-brand fails", classProblems({ "src/sg/kit/data.tsx": 'const c = { moveIndicator: "bg-brand" };' }).length > 0, true],
    ["old outline-ring focus class fails", classProblems({ "src/pages/Collections.tsx": 'const itemClass = "focus:outline-2 focus:outline-ring";' }).length > 0, true],
    ["diluted focus-line ring fails", classProblems({ "src/sg/controls.tsx": 'const cellClass = "focus:ring-focus-line/60";' }).length > 0, true],
    ["fixed class recipes pass", classProblems({ "src/pages/Forms.tsx": 'const c = "text-foreground group-selected:bg-glass-state group-selected:text-foreground group-focus:border-focus-line focus:bg-brand-muted hover:border-focus-line focus-visible:outline-2 focus-visible:outline-focus-line selected:text-foreground";' }).length, 0],
    ["brand tint and checked primary pass", classProblems({ "src/sg/kit/editors.tsx": 'const c = "checked:bg-primary checked:border-primary hover:border-focus-line";', "src/sg/kit/date.tsx": 'class="focus:bg-brand-muted group-aria-selected:bg-glass-state group-aria-selected:text-foreground"' }).length, 0],
    ["reverted Badge ink fails", sourceProblems({ ...FIXTURE_SOURCES, base: FIXTURE_SOURCES.base.replace('if (tone === "info") return toneInk("brand"); return toneInk(tone);', 'return token("destructive");') }).length > 0, true],
    ["Badge info raw brand fails", sourceProblems({ ...FIXTURE_SOURCES, base: FIXTURE_SOURCES.base.replace('if (tone === "info") return toneInk("brand");', 'if (tone === "info") return token("brand");') }).length > 0, true],
    ["Badge info surface fallback fails", sourceProblems({ ...FIXTURE_SOURCES, base: FIXTURE_SOURCES.base.replace('tone === "info" ? "brand" : tone', 'tone') }).length > 0, true],
    ["reverted Link brand ink fails", sourceProblems({ ...FIXTURE_SOURCES, base: FIXTURE_SOURCES.base.replace('tone === "brand" ? toneInk("brand")', 'tone === "brand" ? token("brand")') }).length > 0, true],
    ["gradient text without background-clip text fails", sourceProblems({ ...FIXTURE_SOURCES, base: FIXTURE_SOURCES.base.replace('backgroundClip: "text"', 'backgroundClip: "border-box"') }).length > 0, true],
    ["gradient text raw brand stop fails", sourceProblems({ ...FIXTURE_SOURCES, base: FIXTURE_SOURCES.base.replace('toneInk("brand")', 'token("brand")') }).length > 0, true],
    ["gradient text shimmer palette reverted fails", sourceProblems({ ...FIXTURE_SOURCES, base: FIXTURE_SOURCES.base.replace('token("muted-foreground")} 35%', 'token("muted-foreground")} 30%') }).length > 0, true],
    ["TurnStatus plain label fails", sourceProblems({ ...FIXTURE_SOURCES, solid: FIXTURE_SOURCES.solid.replace('<GradientText label={props.label ?? ""}', '<Text label={props.label ?? ""}') }).length > 0, true],
    ["Reasoning streaming plain summary fails", sourceProblems({ ...FIXTURE_SOURCES, ai: FIXTURE_SOURCES.ai.replace('<GradientText label={summary()}', '<Text label={summary()}') }).length > 0, true],
    ["reverted Alert info ink fails", sourceProblems({ ...FIXTURE_SOURCES, base: FIXTURE_SOURCES.base.replace('ink: toneInk("brand")', 'ink: token("brand")') }).length > 0, true],
    ["reverted Dot busy ink fails", sourceProblems({ ...FIXTURE_SOURCES, ui: FIXTURE_SOURCES.ui.replace('tone === "busy" ? toneInk("running")', 'tone === "busy" ? token("status-running")') }).length > 0, true],
    ["reverted AI running ink fails", sourceProblems({ ...FIXTURE_SOURCES, ai: FIXTURE_SOURCES.ai.replace('if (status === "running") return toneInk("running");', 'if (status === "running") return token("status-running");') }).length > 0, true],
    ["reverted toast info ink fails", sourceProblems({ ...FIXTURE_SOURCES, overlays: FIXTURE_SOURCES.overlays.replace('return toneInk("brand")', 'return token("brand")') }).length > 0, true],
    ["reverted raw brand navigation fails", sourceProblems({ ...FIXTURE_SOURCES, navigation: 'const indicator = () => token("brand");' }).length > 0, true],
    ["reverted raw brand page text fails", demoSourceProblems({ ...FIXTURE_DEMO, "src/pages/Text.tsx": 'color: token("brand"); color: token("brand");' }).length > 0, true],
    ["reverted Text semantic token ink fails", demoSourceProblems({ ...FIXTURE_DEMO, "src/pages/Text.tsx": 'color: toneInk("brand"); color: toneInk("brand"); color: token("success"); color: token("status-interrupted"); color: token("destructive");' }).length > 0, true],
    ["reverted raw brand page icon fails", demoSourceProblems({ ...FIXTURE_DEMO, "src/pages/Navigation.tsx": 'toneInk("brand") token("brand")' }).length > 0, true],
    ["12% hover fails", sourceProblems({ ...FIXTURE_SOURCES, base: FIXTURE_SOURCES.base.replace("destructiveTint(18)", "destructiveTint(12)") }).length > 0, true],
    ["0.82 press fails", sourceProblems({ ...FIXTURE_SOURCES, base: FIXTURE_SOURCES.base.replace("opacity: 0.92", "opacity: 0.82") }).length > 0, true],
    ["reverted toast ink fails", sourceProblems({ ...FIXTURE_SOURCES, overlays: FIXTURE_SOURCES.overlays.replace('return toneInk("success")', 'return token("success")') }).length > 0, true],
    ["raw solid destructive fails", sourceProblems({ ...FIXTURE_SOURCES, overlays: FIXTURE_SOURCES.overlays.replace('backgroundColor: `color-mix(in oklab, ${token("destructive")} 88%, ${token("foreground")} 12%)`', 'backgroundColor: token("destructive")') }).length > 0, true],
    ["reverted solid-ai eyebrow fails", sourceProblems({ ...FIXTURE_SOURCES, solid: FIXTURE_SOURCES.solid.replace('fontSize: 11.5, lineHeight: 16, color: toneInk("warning")', 'fontSize: 11.5, lineHeight: 16, color: token("status-interrupted")') }).length > 0, true],
    ["reverted attachment error fails", sourceProblems({ ...FIXTURE_SOURCES, ai: FIXTURE_SOURCES.ai.replace('color: props.state === "error" ? toneInk("destructive") : token("muted-foreground"),', 'color: props.state === "error" ? token("destructive") : token("muted-foreground"),') }).length > 0, true],
    ["reverted liquid ink fails", sourceProblems({ ...FIXTURE_SOURCES, liquid: 'export const LIQUID_TINT_TABLE = {}; export function liquidInk() { return token("destructive"); }\nexport const tint = opts.selected ? token("glass-state") : (opts.tint ?? liquidTint(tone, undefined, dark));\nconst x = { backgroundColor: "transparent", glassTintColor: opts.tint ?? liquidTintFor("menu", dark) };' }).length > 0, true],
    ["literal hex in liquid fails", sourceProblems({ ...FIXTURE_SOURCES, liquid: FIXTURE_SOURCES.liquid + '\nexport const glass = "#ffffff";' }).length > 0, true],
    ["liquid without the calibration table fails", sourceProblems({ ...FIXTURE_SOURCES, liquid: FIXTURE_SOURCES.liquid.replace("LIQUID_TINT_TABLE", "TINTS") }).length > 0, true],
    ["liquid native glass opaque fails", sourceProblems({ ...FIXTURE_SOURCES, liquid: FIXTURE_SOURCES.liquid.replace('backgroundColor: "transparent"', 'backgroundColor: token("glass-control")') }).length > 0, true],
    ["liquid menu tint bypasses liquidTintFor fails", sourceProblems({ ...FIXTURE_SOURCES, liquid: FIXTURE_SOURCES.liquid.replace('glassTintColor: opts.tint ?? liquidTintFor("menu", dark)', 'glassTintColor: token("glass-control")') }).length > 0, true],
    ["literal hex in a liquid comment mentioning nsh#9376 passes", sourceProblems({ ...FIXTURE_SOURCES, liquid: FIXTURE_SOURCES.liquid + '\n// nsh#9376 the guide\n/* #abc123 */' }).length, 0],
    ["literal hex #fff in a liquid string fails", sourceProblems({ ...FIXTURE_SOURCES, liquid: FIXTURE_SOURCES.liquid + '\nexport const bad = "#fff";' }).length > 0, true],
    ["literal hex in a liquid string after a comment fails", sourceProblems({ ...FIXTURE_SOURCES, liquid: FIXTURE_SOURCES.liquid + '\n// a comment with #fff\nexport const bad = "#abc";' }).length > 0, true],
    ["liquid tint table drift fails the cross-check", liquidTintTableProblems(FIXTURE_SOURCES.liquid.replace("quiet: { light: 0.56, dark: 0.08 }", "quiet: { light: 0.62, dark: 0.08 }")).length > 0, true],
    ["liquid tint table matching source passes", liquidTintTableProblems(FIXTURE_SOURCES.liquid).length, 0],
    ["liquid pale main action fails contrast", measure(FIXTURE_THEME, 40, undefined, 1, 1, 1, { ...LIQUID_TINTS, main: { light: 0, dark: 0.88 } }).problems.some((p) => p.includes("Liquid primary")), true],
    ["liquid opaque destructive tint fails contrast", measure(FIXTURE_THEME, 40, undefined, 1, 1, 1, { ...LIQUID_TINTS, tone: { light: 1, dark: 1 } }).problems.some((p) => p.includes("Liquid destructive")), true],
    ["liquid main action 0.88 passes", measure(FIXTURE_THEME, 40).problems.some((p) => p.includes("Liquid primary")), false],
    ["liquid calibrated rows pass", measure(FIXTURE_THEME, 40).rows.filter((row) => row.subject.startsWith("Liquid ") && row.ratio >= MIN_CONTRAST).length, 54],
    ["valid HUD token roles pass", hudTokenProblems(FIXTURE_THEME).length, 0],
    ["missing HUD tokens fail", hudTokenProblems({ cssVars: { light: {}, dark: {} } }).length > 0, true],
    ["opaque hud-fill fails", hudTokenProblems({ cssVars: { light: { ...FIXTURE_THEME.cssVars.light, "hud-fill": "oklch(0.985 0.003 265)" }, dark: FIXTURE_THEME.cssVars.dark } }).length > 0, true],
    ["translucent signal fails", hudTokenProblems({ cssVars: { light: { ...FIXTURE_THEME.cssVars.light, signal: "oklch(0.52 0.14 230 / 40%)" }, dark: FIXTURE_THEME.cssVars.dark } }).length > 0, true],
    ["missing signal token fails threshold", hudTokenProblems({ cssVars: { light: { ...FIXTURE_THEME.cssVars.light, signal: undefined }, dark: FIXTURE_THEME.cssVars.dark } }).length > 0, true],
    ["HUD fill too translucent fails contrast", measure({ cssVars: { light: { ...FIXTURE_THEME.cssVars.light, "hud-fill": "oklch(0.985 0.003 265 / 30%)" }, dark: FIXTURE_THEME.cssVars.dark } }, 40).problems.some((p) => p.includes("HUD")), true],
    ["HUD signal caret measured on both schemes and all HUD surfaces", measure(FIXTURE_THEME, 40).rows.filter((row) => row.subject === "HUD signal caret" && row.ratio >= MIN_MARK_CONTRAST).length, 10],
    ["HUD success and destructive waveform tones measured as marks", measure(FIXTURE_THEME, 40).rows.filter((row) => (row.subject === "HUD success waveform" || row.subject === "HUD destructive waveform") && row.ratio >= MIN_MARK_CONTRAST).length, 20],
    ["HUD warning dot measured as a mark on every HUD surface", measure(FIXTURE_THEME, 40).rows.filter((row) => row.subject === "HUD warning dot" && row.ratio >= MIN_MARK_CONTRAST).length, 10],
    ["HUD decorative dot halo recorded without a mark gate", measure(FIXTURE_THEME, 40).rows.filter((row) => row.subject === "HUD warning dot halo (decorative)" && row.min === 0).length, 10],
    ["HUD decorative dot halo stays below 3:1 in light as documented", measure(FIXTURE_THEME, 40).rows.filter((row) => row.scheme === "light" && row.subject === "HUD warning dot halo (decorative)" && row.ratio < MIN_MARK_CONTRAST).length, 5],
    ["HUD black desktop with 94% light fill fails warning mark", measure({ cssVars: { light: { ...FIXTURE_THEME.cssVars.light, "hud-fill": "oklch(0.985 0.003 265 / 94%)" }, dark: FIXTURE_THEME.cssVars.dark } }, 40).problems.some((p) => p.includes("desktop-black") && p.includes("HUD warning")), true],
    ["HUD black desktop with 98% light fill still fails warning mark", measure({ cssVars: { light: { ...FIXTURE_THEME.cssVars.light, "hud-fill": "oklch(0.985 0.003 265 / 98%)" }, dark: FIXTURE_THEME.cssVars.dark } }, 40).problems.some((p) => p.includes("desktop-black") && p.includes("HUD warning")), true],
    ["HUD desktop endpoints pass at 99%/92%", measure(FIXTURE_THEME, 40).problems.some((p) => p.includes("desktop-")), false],
    ["HUD dark fill too low fails desktop-white", measure({ cssVars: { light: FIXTURE_THEME.cssVars.light, dark: { ...FIXTURE_THEME.cssVars.dark, "hud-fill": "oklch(0.22 0 0 / 30%)" } } }, 40).problems.some((p) => p.includes("desktop-white")), true],
    ["HUD source missing signal token fails", sourceProblems({ ...FIXTURE_SOURCES, hud: FIXTURE_SOURCES.hud.replace('return token("signal")', 'return token("primary")') }).length > 0, true],
    ["HUD source hex fails", sourceProblems({ ...FIXTURE_SOURCES, hud: FIXTURE_SOURCES.hud + '\nconst x = "#ff00ff";' }).length > 0, true],
    ["HUD source Mica backdrop fails", sourceProblems({ ...FIXTURE_SOURCES, hud: FIXTURE_SOURCES.hud + '\nmaterial: "window"' }).length > 0, true],
    ["HUD ring meter marks measured on both schemes and all HUD surfaces", measure(FIXTURE_THEME, 40).rows.filter((row) => row.subject.startsWith("HUD ring ") && row.ratio >= MIN_MARK_CONTRAST).length, 80],
    ["HUD ring meter alpha 0.5 fails light", measure(FIXTURE_THEME, 40, { hover: LINK_HOVER_OPACITY, active: LINK_ACTIVE_OPACITY }, 1, 1, 0.5).problems.some((p) => p.includes("HUD ring ")), true],
    ["HUD source without RING_METER_MARK_ALPHA fails", sourceProblems({ ...FIXTURE_SOURCES, hud: FIXTURE_SOURCES.hud.replace("export const RING_METER_MARK_ALPHA = 1;", "") }).length > 0, true],
    ["HUD source ring meter alpha bypass fails", sourceProblems({ ...FIXTURE_SOURCES, hud: FIXTURE_SOURCES.hud.replace("cx.globalAlpha = RING_METER_MARK_ALPHA;", "cx.globalAlpha = 0.5;") }).length > 0, true],
    ["HUD source ring meter pending raw ink fails", sourceProblems({ ...FIXTURE_SOURCES, hud: FIXTURE_SOURCES.hud.replace('token("signal-line")', 'token("signal")') }).length > 0, true],
    ["HUD effective bar alpha 1 passes", measure(FIXTURE_THEME, 40, { hover: LINK_HOVER_OPACITY, active: LINK_ACTIVE_OPACITY }, 1).problems.some((p) => p.includes("HUD signal bar") || p.includes("HUD warning bar")), false],
    ["HUD effective bar alpha 0.53 fails light warning", measure(FIXTURE_THEME, 40, { hover: LINK_HOVER_OPACITY, active: LINK_ACTIVE_OPACITY }, 0.53).problems.some((p) => p.includes("HUD signal bar") || p.includes("HUD warning bar")), true],
    ["HUD source without WAVEFORM_BAR_ALPHA fails", sourceProblems({ ...FIXTURE_SOURCES, hud: FIXTURE_SOURCES.hud.replace("export const WAVEFORM_BAR_ALPHA = 1;", "") }).length > 0, true],
    ["HUD source value-scaled bar alpha fails", sourceProblems({ ...FIXTURE_SOURCES, hud: FIXTURE_SOURCES.hud + '\ncx.globalAlpha = clamp(0.5 + value * 0.46, 0, 1);' }).length > 0, true],
    ["HUD confirm bar alpha 1 passes", measure(FIXTURE_THEME, 40, { hover: LINK_HOVER_OPACITY, active: LINK_ACTIVE_OPACITY }, 1, 1).problems.some((p) => p.includes("HUD confirm bar")), false],
    ["HUD confirm bar alpha 0.53 fails light", measure(FIXTURE_THEME, 40, { hover: LINK_HOVER_OPACITY, active: LINK_ACTIVE_OPACITY }, 1, 0.53).problems.some((p) => p.includes("HUD confirm bar")), true],
    ["HUD source without CONFIRM_BAR_ALPHA fails", sourceProblems({ ...FIXTURE_SOURCES, hud: FIXTURE_SOURCES.hud.replace("const CONFIRM_BAR_ALPHA = 1;", "") }).length > 0, true],
    ["HUD source raw countdown bar ink fails", sourceProblems({ ...FIXTURE_SOURCES, hud: FIXTURE_SOURCES.hud.replace('const barInk = () => toneInk("warning");', 'const barInk = () => token("status-interrupted");') }).length > 0, true],
    ["HUD source countdown bar opacity 0.9 fails", sourceProblems({ ...FIXTURE_SOURCES, hud: FIXTURE_SOURCES.hud.replace("opacity: CONFIRM_BAR_ALPHA,", "opacity: 0.9,") }).length > 0, true],
    ["HUD caret opacity change fails source check", sourceProblems({ ...FIXTURE_SOURCES, hud: FIXTURE_SOURCES.hud.replace('backgroundColor: token("signal"),\n    opacity: 0.9,', 'backgroundColor: token("signal"),\n    opacity: 0.5,') }).length > 0, true],
    ["valid fixture has no field or cell contrast problems", measure(FIXTURE_THEME, 40).problems.some((p) => p.includes("field ") || p.includes("cell ")), false],
    ["weakened light field fails field foreground", measure({ cssVars: { ...FIXTURE_THEME.cssVars, light: { ...FIXTURE_THEME.cssVars.light, field: "oklch(0.2 0 0 / 60%)" } } }, 40).problems.some((p) => p.includes("field foreground")), true],
    ["weakened light field fails field muted", measure({ cssVars: { ...FIXTURE_THEME.cssVars, light: { ...FIXTURE_THEME.cssVars.light, field: "oklch(0.2 0 0 / 60%)" } } }, 40).problems.some((p) => p.includes("field muted")), true],
    ["weakened light focus-line fails field focus edge", measure({ cssVars: { ...FIXTURE_THEME.cssVars, light: { ...FIXTURE_THEME.cssVars.light, "focus-line": "oklch(0.2 0 0 / 20%)" } } }, 40).problems.some((p) => p.includes("field focus edge")), true],
    ["too opaque dark card fails cell foreground", measure({ cssVars: { ...FIXTURE_THEME.cssVars, dark: { ...FIXTURE_THEME.cssVars.dark, card: "oklch(0.9 0.004 265 / 90%)" } } }, 40).problems.some((p) => p.includes("cell foreground")), true],
  ];
  for (const [name, got, expected] of cases) {
    if (got !== expected) {
      console.error(`FAIL ${name}: expected ${expected}, got ${got}`);
      process.exit(1);
    }
    console.log(`ok   ${name}`);
  }
  console.log(`contrast self-test: ${cases.length} checks passed`);
  process.exit(0);
}

// ---------------------------------------------------------------------------
// Main.
// ---------------------------------------------------------------------------

if (process.argv.includes("--self-test")) selfTest();
if (process.argv.includes("--help")) {
  console.log("usage: node scripts/check-contrast.mjs [--self-test] [--report]");
  process.exit(0);
}

let repo;
try {
  repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
} catch {
  console.error("contrast: not a git repository");
  process.exit(2);
}

const read = (rel) => {
  const path = resolve(repo, rel);
  if (!existsSync(path)) {
    console.error(`contrast: missing ${rel}`);
    process.exit(1);
  }
  return readFileSync(path, "utf8");
};

const themePath = resolve(repo, "theme/solid-glass.json");
let theme;
try {
  theme = JSON.parse(readFileSync(themePath, "utf8"));
} catch (error) {
  console.error(`contrast: theme/solid-glass.json: ${error.message}`);
  process.exit(1);
}

const materials = read("src/sg/materials.ts");
const hudSource = `${materials}\n${read("src/sg/kit/hud.tsx")}`;
const shareMatch = /const TONE_INK_SHARE = (\d+);/.exec(materials);
const share = shareMatch ? Number(shareMatch[1]) : Number.NaN;
const problems = [];
if (!Number.isFinite(share) || share <= 0 || share >= 100) {
  problems.push("src/sg/materials.ts: TONE_INK_SHARE must be a percentage between 1 and 99");
}
problems.push(...hudTokenProblems(theme));

const waveformAlphaMatch = /export const WAVEFORM_BAR_ALPHA = ([0-9.]+);/.exec(hudSource);
const waveformAlpha = waveformAlphaMatch ? Number(waveformAlphaMatch[1]) : Number.NaN;
if (!(Number.isFinite(waveformAlpha) && waveformAlpha >= 0.9 && waveformAlpha <= 1)) {
  problems.push("src/sg/kit/hud.tsx: WAVEFORM_BAR_ALPHA must be 0.9..1 so effective bar contrast stays ≥ 3:1");
}
const confirmBarAlphaMatch = /const CONFIRM_BAR_ALPHA = ([0-9.]+);/.exec(hudSource);
const confirmBarAlpha = confirmBarAlphaMatch ? Number(confirmBarAlphaMatch[1]) : Number.NaN;
if (confirmBarAlpha !== 1) {
  problems.push("src/sg/kit/hud.tsx: CONFIRM_BAR_ALPHA must be 1 so the countdown bar stays ≥ 3:1 over its 15% track");
}
const ringMarkAlphaMatch = /export const RING_METER_MARK_ALPHA = ([0-9.]+);/.exec(hudSource);
const ringMarkAlpha = ringMarkAlphaMatch ? Number(ringMarkAlphaMatch[1]) : Number.NaN;
if (!(Number.isFinite(ringMarkAlpha) && ringMarkAlpha >= 0.9 && ringMarkAlpha <= 1)) {
  problems.push("src/sg/kit/hud.tsx: RING_METER_MARK_ALPHA must be 0.9..1 so effective RingMeter tick contrast stays ≥ 3:1");
}
if (Number.isFinite(share)) {
  const measured = measure(
    theme,
    share,
    { hover: LINK_HOVER_OPACITY, active: LINK_ACTIVE_OPACITY },
    Number.isFinite(waveformAlpha) ? waveformAlpha : 0.5,
    Number.isFinite(confirmBarAlpha) ? confirmBarAlpha : 0.5,
    Number.isFinite(ringMarkAlpha) ? ringMarkAlpha : 0.5,
  );
  problems.push(...measured.problems);
  if (process.argv.includes("--report")) {
    for (const row of measured.rows) {
      console.log(`${row.scheme.padEnd(5)} ${row.surface.padEnd(10)} ${row.subject.padEnd(24)} ${row.state.padEnd(15)} ${row.ratio.toFixed(2)}:1`);
    }
  }
}

problems.push(...liquidTintTableProblems(read("src/sg/kit/liquid.tsx")));
problems.push(
  ...sourceProblems({
    materials,
    base: read("src/sg/kit/base.tsx"),
    ui: read("src/sg/ui.tsx"),
    overlays: read("src/sg/kit/overlays.tsx"),
    ai: read("src/sg/kit/ai.tsx"),
    solid: read("src/sg/kit/solid-ai.tsx"),
    liquid: read("src/sg/kit/liquid.tsx"),
    navigation: read("src/sg/kit/navigation.tsx"),
    editors: read("src/sg/kit/editors.tsx"),
    data: read("src/sg/kit/data.tsx"),
    hud: hudSource,
    hudKit: read("src/sg/kit/hud.tsx"),
  }),
);

const demoFiles = {};
for (const rule of DEMO_RULES) demoFiles[rule.path] = read(rule.path);
problems.push(...demoSourceProblems(demoFiles));
problems.push(...classProblems(classScanFiles(repo)));

if (problems.length > 0) {
  for (const problem of problems) console.error(`contrast: ${problem}`);
  process.exit(1);
}
console.log(
  `contrast: clean — semantic, brand and running ink clear ${MIN_CONTRAST}:1 for text and ${MIN_MARK_CONTRAST}:1 for marks in light/dark on background, card and panel (${theme.cssVars ? "theme" : "?"} tokens)`,
);
process.exit(0);
