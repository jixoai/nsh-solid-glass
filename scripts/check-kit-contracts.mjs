#!/usr/bin/env node
/**
 * Kit contract gate: small, measurable visual/behavioral contracts that are
 * easy to regress while editing components.
 *
 * Rules:
 *   (a) GlassProgress animates steps: the indicator keeps full width, scales
 *       from the left (`transformOrigin: "left center"`, `scale: [ratio, 1]`)
 *       and transitions `transform` with the shared motion helper; the pill
 *       track clips the indicator (`overflow: "hidden"`) so its rounded slot
 *       owns the corners at every value.
 *   (b) ToastViewport resolves left/right for both naming forms:
 *       `topLeft`/`bottomRight` (suffix) and `leftCenter`/`rightCenter` (prefix).
 *   (c) FluidHighlight keeps equal explicit padding on all four sides (3 pt).
 *   (d) The Collections DataTable header sets an explicit token text colour on
 *       its header cells so the header follows light/dark.
 *   (e) The HUD primitives keep their safety and reduced-motion contracts:
 *       InlineConfirm is an alertdialog with initial focus on deny applied once,
 *       one countdown clock, idempotent callbacks, focus-in/out tracking, no
 *       global Enter/Return/Space/Escape/Tab binding, confirmKeystroke called
 *       over props.confirmKey (not just declared), a finished guard in the
 *       timeout tick callback, and no reduced-motion gate on the countdown;
 *       Waveform cancels its rAF loop, honours reduced motion, paints bars at
 *       WAVEFORM_BAR_ALPHA and resets its smoothed level when not live;
 *       LiveTranscript exposes a live region and measures overflow without
 *       timers.
 *
 *   node scripts/check-kit-contracts.mjs              # scan this repo
 *   node scripts/check-kit-contracts.mjs --self-test  # prove the probes fire
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

function block(text, start, next) {
  const at = text.indexOf(start);
  if (at < 0) return "";
  const end = text.indexOf(next, at + start.length);
  return text.slice(at, end > 0 ? end : text.length);
}

export function contractProblems({ controls, overlays, motionExtras, collections, base, effects, hud, materials }) {
  const problems = [];
  const step = block(controls, "export function progressIndicatorStyle", "\nexport function ");
  if (!step) problems.push("src/sg/controls.tsx: progressIndicatorStyle is missing");
  else {
    if (!/width:\s*"100%"/.test(step)) problems.push("GlassProgress indicator must be full width (width: \"100%\")");
    if (!/transformOrigin:\s*"left center"/.test(step)) problems.push("GlassProgress indicator must scale from the left");
    if (!/scale:\s*\[/.test(step)) problems.push("GlassProgress indicator must drive the step with scale: [ratio, 1]");
  }
  const progress = block(controls, "export function GlassProgress", "\nexport function ");
  if (!progress) problems.push("src/sg/controls.tsx: GlassProgress is missing");
  else {
    if (!/progressIndicatorStyle\(/.test(progress)) problems.push("GlassProgress must consume progressIndicatorStyle()");
    if (!/motion\([^)]*["'][^"']*transform/.test(progress)) problems.push("GlassProgress indicator must transition transform with motion()");
    if (!/overflow:\s*"hidden"/.test(progress)) problems.push("GlassProgress track must clip its indicator (overflow: \"hidden\")");
  }

  const align = block(overlays, "function placementAlignment", "\n}");
  if (!align) problems.push("src/sg/kit/overlays.tsx: placementAlignment is missing");
  else {
    for (const [needle, label] of [
      [/startsWith\("left"\)/, "left prefix (leftCenter)"],
      [/startsWith\("right"\)/, "right prefix (rightCenter)"],
      [/endsWith\("Left"\)/, "Left suffix (topLeft/bottomLeft)"],
      [/endsWith\("Right"\)/, "Right suffix (topRight/bottomRight)"],
    ]) {
      if (!needle.test(align)) problems.push(`ToastViewport placementAlignment must map the ${label}`);
    }
  }
  const viewport = block(overlays, "export function ToastViewport", "\nexport const ToastStack");
  if (!viewport) problems.push("src/sg/kit/overlays.tsx: ToastViewport is missing");
  else if (!/const placement = \(\) =>/.test(viewport)) {
    problems.push("ToastViewport placement must stay reactive (const placement = () => props.placement ...)");
  }

  const fluid = block(motionExtras, "export function FluidHighlight", "\n}\n");
  if (!fluid) problems.push("src/sg/kit/motion-extras.tsx: FluidHighlight is missing");
  else {
    const paddings = ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight"].map((side) => {
      const match = new RegExp(`${side}:\\s*(\\d+)`).exec(fluid);
      return match ? Number(match[1]) : null;
    });
    if (paddings.some((value) => value === null)) problems.push("FluidHighlight must declare explicit paddingTop/Bottom/Left/Right");
    else if (new Set(paddings).size !== 1) problems.push(`FluidHighlight padding must be symmetric (got ${paddings.join("/")})`);
  }

  const headerCell = /headerCell:\s*\{([^}]*)\}/.exec(collections)?.[1] ?? "";
  if (!/color:\s*token\("muted-foreground"\)/.test(headerCell)) {
    problems.push("Collections DataTable headerCell must set color: token(\"muted-foreground\")");
  }

  if (base) {
    const select = block(base, "export function Select(props: SelectProps)", "\nexport interface ComboboxProps");
    if (!select) problems.push("src/sg/kit/base.tsx: Select is missing");
    else {
      if (!/name="chevron-down"/.test(select)) problems.push("Select trigger must use the Lucide chevron-down caret");
      if (/name="arrow-down"/.test(select)) problems.push("Select trigger must not use the three-prong arrow-down icon");
    }
  }
  if (overlays) {
    const dialog = block(overlays, "export function Dialog(props: DialogProps)", "\nexport interface ConfirmDialogProps");
    if (!dialog) problems.push("src/sg/kit/overlays.tsx: Dialog is missing");
    else {
      if (!/margin:\s*"auto"/.test(dialog)) problems.push("Dialog popup must center with margin: \"auto\"");
      if (/popupMotion\(/.test(dialog) || /popupSurface\(/.test(dialog)) {
        problems.push("Dialog must let the native modal animation own its entrance (no CSS popupMotion on the popup)");
      }
    }
    const sheetBlock = block(overlays, "export function Sheet(props: SheetProps)", "\n// ---------------------------------------------------------------------------\n// HoverCard and Tooltip");
    if (!sheetBlock) problems.push("src/sg/kit/overlays.tsx: Sheet is missing");
    else {
      if (!/popover\(\)/.test(sheetBlock)) problems.push("Sheet popupStyle must use the plain popover() surface");
      if (/popupSurface\(/.test(sheetBlock) || /popupMotion\(/.test(sheetBlock)) {
        problems.push("Sheet must let the native sheet slide own its motion (no CSS popupMotion on popupStyle)");
      }
    }
    const menuRow = block(overlays, "function MenuActionRow(props: { item: MenuAction })", "\nfunction menuPopupStyle");
    if (!menuRow) problems.push("src/sg/kit/overlays.tsx: MenuActionRow is missing");
    else {
      if (!/MenuSeparator/.test(menuRow)) problems.push("MenuActionRow must draw group separators with MenuSeparator");
      if (/borderTopWidth/.test(menuRow)) problems.push("MenuActionRow must not draw a button-like border on the row (use MenuSeparator)");
    }
  }
  if (effects) {
    const alpha = block(effects, "function withAlpha", "\n}");
    if (!alpha) problems.push("src/sg/kit/effects.tsx: withAlpha is missing");
    else if (!/slice\(0, 7\)|\{8\}/.test(alpha)) {
      problems.push("withAlpha must replace the alpha byte on #rrggbbaa token colours (token() returns 8-digit hex)");
    }
    const beam = block(effects, "export function BorderBeam", "\n// ---------------------------------------------------------------------------\n// CountUp");
    if (!beam) problems.push("src/sg/kit/effects.tsx: BorderBeam is missing");
    else {
      if (!/createConicGradient/.test(beam)) problems.push("BorderBeam must draw one continuous conic-gradient beam");
      if (/setLineDash/.test(beam)) problems.push("BorderBeam must not use dashed segments (banding)");
    }
    const blur = block(effects, "export function BlurText", "\n// ---------------------------------------------------------------------------\n// SpotlightCard");
    if (!blur) problems.push("src/sg/kit/effects.tsx: BlurText is missing");
    else {
      if (/transitionDelay/.test(blur)) problems.push("BlurText must stagger with timers, not double transitionDelay");
      if (!/requestAnimationFrame/.test(blur)) problems.push("BlurText must paint its hidden starting frame before revealing");
      if (!/verticalAlign:\s*"baseline"/.test(blur)) problems.push("BlurText units must stay inline in one paragraph (verticalAlign baseline)");
    }
    const spot = effects.indexOf("export function SpotlightCard");
    const spotBlock = spot >= 0 ? effects.slice(spot) : "";
    if (!spotBlock) problems.push("src/sg/kit/effects.tsx: SpotlightCard is missing");
    else {
      if (!/requestAnimationFrame/.test(spotBlock) || !/Math\.hypot/.test(spotBlock)) {
        problems.push("SpotlightCard must smooth pointer follow/release by pointer distance");
      }
    }
  }
  if (hud) {
    const audio = block(hud, "export const AudioLevel", "\n/** The reduced-motion");
    if (!audio) problems.push("src/sg/kit/hud.tsx: AudioLevel is missing");
    else {
      for (const fn of ["rms", "level", "normalize", "smooth", "envelope", "staticLevel", "bars"]) {
        if (!new RegExp("\\b" + fn + "\\(").test(audio)) problems.push(`AudioLevel must expose ${fn}()`);
      }
    }
    const wave = block(hud, "export function Waveform", "\n// ---------------------------------------------------------------------------\n// LiveTranscript");
    if (!wave) problems.push("src/sg/kit/hud.tsx: Waveform is missing");
    else {
      if (!/lessMotion\(\)|reduceMotion\(\)/.test(wave)) problems.push("Waveform must honour reduced motion");
      if (!/requestAnimationFrame\(/.test(wave)) problems.push("Waveform must animate with requestAnimationFrame");
      if (!/cancelAnimationFrame\(/.test(wave)) problems.push("Waveform must cancel its animation frame on unmount");
      if (!/const frozen = still\(\)/.test(wave)) problems.push("Waveform must freeze its drawing on the static frame");
      if (!/cx\.globalAlpha = WAVEFORM_BAR_ALPHA;/.test(wave) || /globalAlpha = clamp\(0\.5 \+ value/.test(wave)) {
        problems.push("Waveform must paint bars at WAVEFORM_BAR_ALPHA (effective 3:1 mark contrast)");
      }
      if (!/smoothed = AudioLevel\.normalize\(/.test(wave)) problems.push("Waveform must reset its smoothed level when not live");
    }
    const transcript = block(hud, "export function LiveTranscript", "\n// ---------------------------------------------------------------------------\n// InlineConfirm");
    if (!transcript) problems.push("src/sg/kit/hud.tsx: LiveTranscript is missing");
    else {
      if (!/accessibilityLiveRegion=/.test(transcript)) problems.push("LiveTranscript must expose accessibilityLiveRegion");
      if (!/numberOfLines[:=]/.test(transcript)) problems.push("LiveTranscript must clamp lines with numberOfLines");
      if (!/onLayout=|onLayout:\s*/.test(transcript)) problems.push("LiveTranscript must measure the hidden overflow copy with onLayout");
      if (/setInterval\(|requestAnimationFrame\(/.test(transcript)) problems.push("LiveTranscript must not animate; layout stability comes from fixed clamping");
    }
    const confirm = block(hud, "const FORBIDDEN_CONFIRM_KEYS", "\n// End of file marker that never appears");
    if (!confirm || !/export function InlineConfirm/.test(confirm)) problems.push("src/sg/kit/hud.tsx: InlineConfirm is missing");
    else {
      if (!/role="alertdialog"/.test(confirm)) problems.push("InlineConfirm must be an alertdialog");
      if (!/props\.initialFocus === "confirm" \? "confirm" : "deny"/.test(confirm)) {
        problems.push("InlineConfirm must default its initial focus to deny");
      }
      const forbidden = /const FORBIDDEN_CONFIRM_KEYS = [^;]+;/.exec(confirm)?.[0] ?? "";
      for (const key of ["enter", "return", "space", "escape", "esc", "tab"]) {
        if (!new RegExp(`["']${key}["']`).test(forbidden)) {
          problems.push(`InlineConfirm must refuse ${key} as a global approve key`);
        }
      }
      // The confirm binding is shape-checked, not merely presence-checked: the
      // only allowed source of the confirm key is the single value returned by
      // confirmKeystroke(props.confirmKey). A ternary, nullish fallback or a
      // second bind around props.confirmKey would reopen a global Enter
      // approval while still calling the helper somewhere in the function.
      const confirmBody = confirm.slice(confirm.indexOf("export function InlineConfirm"));
      const confirmCode = confirmBody.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
      if (!/const\s+key\s*=\s*confirmKeystroke\(\s*props\.confirmKey\s*\);/.test(confirmCode)) {
        problems.push("InlineConfirm must bind only the key returned by confirmKeystroke(props.confirmKey) (const key = confirmKeystroke(props.confirmKey);)");
      }
      const confirmKeyReads = (confirmCode.match(/props\.confirmKey/g) ?? []).length;
      if (confirmKeyReads !== 1) {
        problems.push(`InlineConfirm must read props.confirmKey only in confirmKeystroke(props.confirmKey) (got ${confirmKeyReads} reads)`);
      }
      const allBinds = (confirmCode.match(/keymap\.bind\(/g) ?? []).length;
      const bindKeys = [...confirmCode.matchAll(/keymap\.bind\(\s*([A-Za-z_$][\w$]*|["'][^"']*["'])\s*,/g)].map((m) => m[1]);
      if (allBinds !== bindKeys.length) {
        problems.push("InlineConfirm keymap.bind() keys must be the confirm key, Escape, Tab and Shift+Tab; no expression or other literal approve key");
      }
      const allowedBindKeys = new Set(["key", "esc", '"tab"', "'tab'", '"shift+tab"', "'shift+tab'"]);
      for (const bindKey of bindKeys) {
        if (!allowedBindKeys.has(bindKey)) {
          problems.push(`InlineConfirm must not bind ${bindKey} as a confirm shortcut`);
        }
      }
      if (bindKeys.filter((bindKey) => bindKey === "key").length !== 1 || !/keymap\.bind\(\s*key\s*,\s*\(\)\s*=>\s*finish\("confirm"\)\s*\)/.test(confirmCode)) {
        problems.push('InlineConfirm must bind exactly one confirm shortcut: keymap.bind(key, () => finish("confirm"))');
      }
      if (bindKeys.includes("esc") && !/keymap\.bind\(\s*esc\s*,\s*\(\)\s*=>\s*finish\("escape"\)\s*\)/.test(confirmCode)) {
        problems.push('InlineConfirm Escape binding must stay keymap.bind(esc, () => finish("escape"))');
      }
      for (const tabKey of ['"tab"', "'tab'", '"shift+tab"', "'shift+tab'"]) {
        if (!bindKeys.includes(tabKey)) continue;
        const escaped = tabKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (!new RegExp(`keymap\\.bind\\(\\s*${escaped}\\s*,\\s*trapTab\\s*\\)`).test(confirmCode)) {
          problems.push(`InlineConfirm ${tabKey} binding must stay keymap.bind(${tabKey}, trapTab)`);
        }
      }
      const intervals = (confirm.match(/setInterval\(/g) ?? []).length;
      if (intervals !== 1) problems.push(`InlineConfirm must drive the countdown with exactly one clock (got ${intervals})`);
      const tick = block(confirm, "setInterval(", "}, 100)");
      if (!/finish\("timeout"\)/.test(confirm)) problems.push("InlineConfirm countdown must resolve as timeout");
      if (!/if \(finished !== null\) return;/.test(confirm) || !/if \(finished !== null\)/.test(tick)) {
        problems.push("InlineConfirm timeout tick and callbacks must be idempotent (finished guard)");
      }
      if (!/initialFocusApplied/.test(confirm)) problems.push("InlineConfirm initial focus must run once per mount (initialFocusApplied guard)");
      if (!/cardFocused/.test(confirm) || !/onFocusOut=/.test(confirm) || !/onFocusIn=/.test(confirm)) {
        problems.push("InlineConfirm must track focus inside the card (onFocusIn/onFocusOut) for the Tab trap");
      }
      if ((confirm.match(/disabled=\{resolved\(\) !== null\}/g) ?? []).length < 2) {
        problems.push("InlineConfirm must disable both buttons after it resolves");
      }
      if (/reduceMotion\(|lessMotion\(/.test(confirm)) {
        problems.push("InlineConfirm must keep its safety countdown running under reduced motion");
      }
      if (!/const CONFIRM_BAR_ALPHA = 1;/.test(hud)) {
        problems.push("InlineConfirm countdown bar must set CONFIRM_BAR_ALPHA = 1");
      }
      if (!/const barInk = \(\) => toneInk\("warning"\);/.test(hud)) {
        problems.push('InlineConfirm countdown track/fill must use toneInk("warning")');
      }
      if (!/color-mix\(in oklab, \$\{barInk\(\)\} 15%, transparent\)/.test(hud)) {
        problems.push("InlineConfirm countdown track must be 15% warning ink");
      }
      if (!/backgroundColor: barInk\(\),\s*\n\s*opacity: CONFIRM_BAR_ALPHA,/.test(hud)) {
        problems.push("InlineConfirm countdown fill must use barInk() at CONFIRM_BAR_ALPHA");
      }
      if (/backgroundColor: barColor\(\),\s*\n\s*opacity: 0\.9,/.test(hud)) {
        problems.push("InlineConfirm countdown fill must not stay raw status-interrupted at opacity 0.9");
      }
    }
  }
  if (materials) {
    // HUD outer shadow layers must paint within HUD_SHADOW_MARGIN: parse the
    // layer tuples and the reach formula so a widened shadow fails the gate.
    const marginMatch = /export const HUD_SHADOW_MARGIN = (\d+);/.exec(materials);
    const extentMatch = /export const HUD_SHADOW_EXTENT = (\d+);/.exec(materials);
    const layerBlock = block(materials, "export const HUD_SHADOW_LAYERS", "] as const;");
    if (!marginMatch || !extentMatch || !layerBlock) {
      problems.push("src/sg/materials.ts: HUD_SHADOW_MARGIN/HUD_SHADOW_EXTENT/HUD_SHADOW_LAYERS are missing");
    } else {
      const margin = Number(marginMatch[1]);
      const extent = Number(extentMatch[1]);
      const layers = [...layerBlock.matchAll(/\{\s*x:\s*(-?[\d.]+),\s*y:\s*(-?[\d.]+),\s*blur:\s*([\d.]+),\s*spread:\s*(-?[\d.]+)\s*\}/g)].map((m) => ({
        x: Number(m[1]),
        y: Number(m[2]),
        blur: Number(m[3]),
        spread: Number(m[4]),
      }));
      if (layers.length === 0) problems.push("src/sg/materials.ts: HUD_SHADOW_LAYERS has no layers to measure");
      const reach = layers.reduce((max, l) => Math.max(max, 1.5 * l.blur + l.spread + Math.abs(l.x), 1.5 * l.blur + l.spread + Math.abs(l.y)), 0);
      if (Math.max(reach, extent) > margin) {
        problems.push(`src/sg/materials.ts: HUD 3σ shadow reach ${Math.max(reach, extent)} pt exceeds HUD_SHADOW_MARGIN ${margin} pt`);
      }
      if (!/export function shadowLayerReach\(/.test(materials) || !/1\.5 \* layer\.blur \+ layer\.spread \+ Math\.abs/.test(materials)) {
        problems.push("src/sg/materials.ts: shadowLayerReach must use 1.5*blur + spread + |offset| (3σ bound)");
      }
      if (!/3σ/.test(materials)) {
        problems.push("src/sg/materials.ts: HUD shadow docs must name the conservative 3σ Gaussian bound");
      }
    }
  }
  return problems;
}

function selfTest() {
  const good = {
    controls: 'export function progressIndicatorStyle() { return { width: "100%", transformOrigin: "left center", scale: [ratio(), 1] }; }\nexport function GlassProgress() { const step = progressIndicatorStyle(); const track = { trackStyle: { overflow: "hidden" } }; return { ...step, ...track, ...motion(MOTION.medium, MOTION.float, "transform, backgroundColor") }; }\nexport function Other() {}',
    overlays: [
      'function placementAlignment() { const isLeft = placement.startsWith("left") || placement.endsWith("Left"); const isRight = placement.startsWith("right") || placement.endsWith("Right"); }',
      'export function Dialog(props: DialogProps) { return { ...popover(), margin: "auto" }; }',
      'export interface ConfirmDialogProps {}',
      'function MenuActionRow(props: { item: MenuAction }) { return <MenuSeparator />; }',
      '\nfunction menuPopupStyle() {}',
      'export function Sheet(props: SheetProps) { return { ...popover() }; }',
      'export function ToastViewport(props) { const placement = () => props.placement ?? "bottomRight"; return null; }',
      'export const ToastStack = ToastViewport;',
    ].join('\n'),
    motionExtras: 'export function FluidHighlight() { const s = { paddingTop: 3, paddingBottom: 3, paddingLeft: 3, paddingRight: 3 }; }\nconst x = 1;',
    collections: 'styles={{ headerCell: { paddingHorizontal: 12, color: token("muted-foreground") } }}',
    base: 'export function Select(props: SelectProps) { const c = <Icon name="chevron-down" />; return c; }\nexport interface ComboboxProps {}',
    effects: [
      'function withAlpha(color, alpha) { return color.slice(0, 7) + alpha; }',
      'export function BorderBeam() { const g = cx.createConicGradient(0, 0, 0); return g; }',
      '// ---------------------------------------------------------------------------',
      '// CountUp',
      'export function BlurText() { const frame = requestAnimationFrame(() => {}); const s = { verticalAlign: "baseline" }; return [frame, s]; }',
      '// ---------------------------------------------------------------------------',
      '// SpotlightCard',
      'export function SpotlightCard() { const d = Math.hypot(1, 2); return requestAnimationFrame(() => d); }',
    ].join("\n"),
    materials: [
      'export const HUD_SHADOW_MARGIN = 12;',
      'export const HUD_SHADOW_EXTENT = 12;',
      'export const HUD_SHADOW_LAYERS = [',
      '  { x: 0, y: 1, blur: 2, spread: 0 },',
      '  { x: 0, y: 2, blur: 10, spread: -5 },',
      '  { x: 0, y: 1, blur: 6, spread: -2 },',
      '] as const;',
      '// 3σ Gaussian tail bound',
      'export function shadowLayerReach(layer) { return Math.max(0, 1.5 * layer.blur + layer.spread + Math.abs(layer.x), 1.5 * layer.blur + layer.spread + Math.abs(layer.y)); }',
    ].join("\n"),
    hud: [
      'export const AudioLevel = { rms() {}, level() {}, normalize() {}, smooth() {}, envelope() {}, staticLevel() {}, bars() {} };',
      '/** The reduced-motion accessor */',
      'function lessMotion() { return false; }',
      'export function Waveform() { const live = () => !lessMotion(); const frozen = still(); smoothed = AudioLevel.normalize(0, 0, 1); effect(() => { if (!live()) return; frame = requestAnimationFrame(step); return () => cancelAnimationFrame(frame); }); cx.globalAlpha = WAVEFORM_BAR_ALPHA; return frozen; }',
      '// ---------------------------------------------------------------------------',
      '// LiveTranscript',
      'export function LiveTranscript() { return { accessibilityLiveRegion={props.ariaLive ?? "polite"} numberOfLines={isExpanded() ? 0 : maxLines()} onLayout={(event) => fullHeight.set(event.bounds.size.height)} }; }',
      '// ---------------------------------------------------------------------------',
      '// InlineConfirm',
      'const CONFIRM_BAR_ALPHA = 1;',
      'const barInk = () => toneInk("warning");',
      'const FORBIDDEN_CONFIRM_KEYS = new Set(["enter", "return", "numpadenter", "space", "spacebar", "escape", "esc", "tab"]);',
      'export function InlineConfirm() {',
      '  const track = () => ({ backgroundColor: `color-mix(in oklab, ${barInk()} 15%, transparent)` });',
      '  const fill = () => ({ backgroundColor: barInk(),\n    opacity: CONFIRM_BAR_ALPHA, });',
      '  let initialFocusApplied = false;',
      '  let cardFocused = false;',
      '  const focus = () => (props.initialFocus === "confirm" ? "confirm" : "deny");',
      '  function confirmKeystroke(confirmKey) { if (isForbiddenConfirmKey(confirmKey)) return null; return confirmKey; }',
      '  const finish = (outcome) => { if (finished !== null) return; finished = outcome; };',
      '  timer = setInterval(() => { if (finished !== null) { stopTimer(); return; } finish("timeout"); }, 100);',
      '  effect(() => { const key = confirmKeystroke(props.confirmKey); if (key) off.push(keymap.bind(key, () => finish("confirm"))); return () => off.forEach((stop) => stop()); });',
      '  return <View role="alertdialog" onFocusIn={() => { cardFocused = true; }} onFocusOut={() => { cardFocused = false; }} disabled={resolved() !== null} disabled={resolved() !== null} />;',
      '}',
    ].join("\n"),
  };
  const cases = [
    ["valid contract fixture", contractProblems(good).length, 0],
    ["progress scale missing", contractProblems({ ...good, controls: good.controls.replace("scale: [ratio(), 1]", "") }).length > 0, true],
    ["progress track does not clip", contractProblems({ ...good, controls: good.controls.replace('overflow: "hidden"', 'overflow: "visible"') }).length > 0, true],
    ["progress helper unwired", contractProblems({ ...good, controls: good.controls.replace("progressIndicatorStyle();", "{};") }).length > 0, true],
    ["toast leftCenter bug", contractProblems({ ...good, overlays: 'function placementAlignment() { const align = placement.endsWith("Left"); }\nexport function ToastViewport(props) { const placement = () => props.placement ?? "bottomRight"; return null; }\nexport const ToastStack = ToastViewport;' }).length > 0, true],
    ["toast placement snapshot", contractProblems({ ...good, overlays: good.overlays.replace("const placement = () => props.placement ?? \"bottomRight\";", "const placement = props.placement ?? \"bottomRight\";") }).length > 0, true],
    ["fluid asymmetric padding", contractProblems({ ...good, motionExtras: good.motionExtras.replace("paddingBottom: 3", "paddingBottom: 5") }).length > 0, true],
    ["datatable header missing colour", contractProblems({ ...good, collections: 'styles={{ headerCell: { paddingHorizontal: 12 } }}' }).length > 0, true],
    ["select arrow bug", contractProblems({ ...good, base: good.base.replace('name="chevron-down"', 'name="arrow-down"') }).length > 0, true],
    ["dialog off-center", contractProblems({ ...good, overlays: good.overlays.replace(', margin: "auto"', "") }).length > 0, true],
    ["dialog css motion", contractProblems({ ...good, overlays: good.overlays.replace('return { ...popover(), margin: "auto" };', 'return { ...popover(), ...popupMotion(), margin: "auto" };') }).length > 0, true],
    ["sheet css motion", contractProblems({ ...good, overlays: good.overlays.replace("return { ...popover() };", "return { ...popover(), ...popupMotion() };") }).length > 0, true],
    ["menu row button border", contractProblems({ ...good, overlays: good.overlays.replace("return <MenuSeparator />;", "return <View style={{ borderTopWidth: 1 }} />;") }).length > 0, true],
    ["border beam dashed", contractProblems({ ...good, effects: good.effects.replace("createConicGradient(0, 0, 0)", "setLineDash([4, 4])") }).length > 0, true],
    ["border beam alpha ignored", contractProblems({ ...good, effects: good.effects.replace("color.slice(0, 7)", "color") }).length > 0, true],
    ["blur double delay", contractProblems({ ...good, effects: good.effects.replace('verticalAlign: "baseline"', "transitionDelay: 10") }).length > 0, true],
    ["spotlight snaps", contractProblems({ ...good, effects: good.effects.replace("Math.hypot(1, 2)", "Math.abs(1)") }).length > 0, true],
    ["hud audio helper missing", contractProblems({ ...good, hud: good.hud.replace("bars() {}", "") }).length > 0, true],
    ["hud waveform no reduced motion", contractProblems({ ...good, hud: good.hud.replace("const live = () => !lessMotion();", "const live = () => true;") }).length > 0, true],
    ["hud waveform no rAF cleanup", contractProblems({ ...good, hud: good.hud.replace("cancelAnimationFrame(frame)", "0") }).length > 0, true],
    ["hud transcript no live region", contractProblems({ ...good, hud: good.hud.replace("accessibilityLiveRegion=", "ariaHidden=") }).length > 0, true],
    ["hud transcript timer", contractProblems({ ...good, hud: good.hud.replace("export function LiveTranscript() {", "export function LiveTranscript() { setInterval(() => {}, 100);") }).length > 0, true],
    ["hud confirm not alertdialog", contractProblems({ ...good, hud: good.hud.replace('role="alertdialog"', 'role="dialog"') }).length > 0, true],
    ["hud confirm initial focus confirm", contractProblems({ ...good, hud: good.hud.replace('props.initialFocus === "confirm" ? "confirm" : "deny"', '"confirm"') }).length > 0, true],
    ["hud confirm allows enter key", contractProblems({ ...good, hud: good.hud.replace('"enter", ', "") }).length > 0, true],
    ["hud confirm global enter bind", contractProblems({ ...good, hud: good.hud.replace('keymap.bind(key,', 'keymap.bind("enter",') }).length > 0, true],
    ["hud confirm two clocks", contractProblems({ ...good, hud: good.hud.replace("timer = setInterval(", "timer = setInterval(() => {}, 1); other = setInterval(") }).length > 0, true],
    ["hud confirm no timeout", contractProblems({ ...good, hud: good.hud.replace('finish("timeout")', 'finish("deny")') }).length > 0, true],
    ["hud confirm not idempotent", contractProblems({ ...good, hud: good.hud.replace("if (finished !== null) return;", "") }).length > 0, true],
    ["hud confirm buttons stay enabled", contractProblems({ ...good, hud: good.hud.replace(/disabled=\{resolved\(\) !== null\}/g, "") }).length > 0, true],
    ["hud confirm gates timer on reduced motion", contractProblems({ ...good, hud: good.hud.replace("  timer = setInterval(", "  if (reduceMotion()) return;\n  timer = setInterval(") }).length > 0, true],
    ["hud confirm allows escape key", contractProblems({ ...good, hud: good.hud.replace('"escape", ', "") }).length > 0, true],
    ["hud confirm allows tab key", contractProblems({ ...good, hud: good.hud.replace('"tab"', '""') }).length > 0, true],
    ["hud confirm bind site bypasses confirmKeystroke", contractProblems({ ...good, hud: good.hud.replace("confirmKeystroke(props.confirmKey)", "props.confirmKey") }).length > 0, true],
    ["hud confirm enter ternary before confirmKeystroke", contractProblems({ ...good, hud: good.hud.replace("const key = confirmKeystroke(props.confirmKey);", 'const key = props.confirmKey === "enter" ? "enter" : confirmKeystroke(props.confirmKey);') }).length > 0, true],
    ["hud confirm enter nullish fallback after confirmKeystroke", contractProblems({ ...good, hud: good.hud.replace("const key = confirmKeystroke(props.confirmKey);", 'const key = confirmKeystroke(props.confirmKey) ?? (props.confirmKey === "enter" ? "enter" : null);') }).length > 0, true],
    ["hud confirm extra literal enter bind", contractProblems({ ...good, hud: good.hud.replace('  return <View role="alertdialog"', '  off.push(keymap.bind("enter", () => finish("confirm")));\n  return <View role="alertdialog"') }).length > 0, true],
    ["hud confirm dynamic key expression bind", contractProblems({ ...good, hud: good.hud.replace("keymap.bind(key,", 'keymap.bind("en" + "ter",') }).length > 0, true],
    ["hud confirm no focus tracking", contractProblems({ ...good, hud: good.hud.replace(' onFocusOut={() => { cardFocused = false; }}', "") }).length > 0, true],
    ["hud confirm no initial focus guard", contractProblems({ ...good, hud: good.hud.replace("let initialFocusApplied = false;", "") }).length > 0, true],
    ["hud waveform value-scaled alpha fails", contractProblems({ ...good, hud: good.hud.replace("cx.globalAlpha = WAVEFORM_BAR_ALPHA;", "cx.globalAlpha = clamp(0.5 + value * 0.46, 0, 1);") }).length > 0, true],
    ["hud waveform no smoothed reset", contractProblems({ ...good, hud: good.hud.replace("smoothed = AudioLevel.normalize(0, 0, 1);", "") }).length > 0, true],
    ["HUD shadow wider than margin fails", contractProblems({ ...good, materials: good.materials.replace("{ x: 0, y: 2, blur: 10, spread: -5 }", "{ x: 0, y: 4, blur: 16, spread: -4 }") }).length > 0, true],
    ["HUD old half-blur shade layer fails 3σ gate", contractProblems({ ...good, materials: good.materials.replace("{ x: 0, y: 2, blur: 10, spread: -5 }", "{ x: 0, y: 4, blur: 16, spread: -4 }") }).length > 0, true],
    ["HUD shadow extent above margin fails", contractProblems({ ...good, materials: good.materials.replace("HUD_SHADOW_EXTENT = 12", "HUD_SHADOW_EXTENT = 14") }).length > 0, true],
    ["HUD shadow reach formula wrong fails", contractProblems({ ...good, materials: good.materials.replace("1.5 * layer.blur + layer.spread + Math.abs(layer.x)", "1.5 * layer.blur - layer.spread + Math.abs(layer.x)").replace("1.5 * layer.blur + layer.spread + Math.abs(layer.y)", "1.5 * layer.blur - layer.spread + Math.abs(layer.y)") }).length > 0, true],
    ["HUD shadow old blur/2 formula fails", contractProblems({ ...good, materials: good.materials.replace(/1\.5 \* layer\.blur/g, "layer.blur / 2") }).length > 0, true],
    ["hud confirm bar raw status ink fails", contractProblems({ ...good, hud: good.hud.replace('const barInk = () => toneInk("warning");', 'const barInk = () => token("status-interrupted");') }).length > 0, true],
    ["hud confirm bar opacity 0.9 fails", contractProblems({ ...good, hud: good.hud.replace("opacity: CONFIRM_BAR_ALPHA,", "opacity: 0.9,") }).length > 0, true],
    ["hud confirm bar missing alpha fails", contractProblems({ ...good, hud: good.hud.replace("const CONFIRM_BAR_ALPHA = 1;", "") }).length > 0, true],
  ];
  for (const [name, got, expected] of cases) {
    if (got !== expected) {
      console.error(`FAIL ${name}: expected ${expected}, got ${got}`);
      process.exit(1);
    }
    console.log(`ok   ${name}`);
  }
  console.log(`kit contracts self-test: ${cases.length} checks passed`);
  process.exit(0);
}

if (process.argv.includes("--self-test")) selfTest();
if (process.argv.includes("--help")) {
  console.log("usage: node scripts/check-kit-contracts.mjs [--self-test]");
  process.exit(0);
}

let repo;
try {
  repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
} catch {
  console.error("kit contracts: not a git repository");
  process.exit(2);
}
const read = (rel) => {
  const path = resolve(repo, rel);
  if (!existsSync(path)) {
    console.error(`kit contracts: missing ${rel}`);
    process.exit(1);
  }
  return readFileSync(path, "utf8");
};
const problems = contractProblems({
  controls: read("src/sg/controls.tsx"),
  overlays: read("src/sg/kit/overlays.tsx"),
  motionExtras: read("src/sg/kit/motion-extras.tsx"),
  collections: read("src/pages/Collections.tsx"),
  base: read("src/sg/kit/base.tsx"),
  effects: read("src/sg/kit/effects.tsx"),
  hud: read("src/sg/kit/hud.tsx"),
  materials: read("src/sg/materials.ts"),
});
if (problems.length > 0) {
  for (const problem of problems) console.error(`kit contracts: ${problem}`);
  process.exit(1);
}
console.log("kit contracts: clean — progress steps, toast placements, symmetric fluid highlight, themed table header, HUD safety/reduced-motion");
process.exit(0);
