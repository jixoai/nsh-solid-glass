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

export function contractProblems({ controls, overlays, motionExtras, collections, base, effects }) {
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
});
if (problems.length > 0) {
  for (const problem of problems) console.error(`kit contracts: ${problem}`);
  process.exit(1);
}
console.log("kit contracts: clean — progress steps, toast placements, symmetric fluid highlight, themed table header");
process.exit(0);
