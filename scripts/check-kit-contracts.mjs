#!/usr/bin/env node
/**
 * Kit contract gate: small, measurable visual/behavioral contracts that are
 * easy to regress while editing components.
 *
 * Rules:
 *   (a) GlassProgress animates steps: the indicator keeps full width, scales
 *       from the left (`transformOrigin: "left center"`, `scale: [ratio, 1]`)
 *       and transitions `transform` with the shared motion helper.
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

export function contractProblems({ controls, overlays, motionExtras, collections }) {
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
  return problems;
}

function selfTest() {
  const good = {
    controls: 'export function progressIndicatorStyle() { return { width: "100%", transformOrigin: "left center", scale: [ratio(), 1] }; }\nexport function GlassProgress() { const step = progressIndicatorStyle(); return { ...step, ...motion(MOTION.medium, MOTION.float, "transform, backgroundColor") }; }\nexport function Other() {}',
    overlays: 'function placementAlignment() { const isLeft = placement.startsWith("left") || placement.endsWith("Left"); const isRight = placement.startsWith("right") || placement.endsWith("Right"); }\nconst x = 1;',
    motionExtras: 'export function FluidHighlight() { const s = { paddingTop: 3, paddingBottom: 3, paddingLeft: 3, paddingRight: 3 }; }\nconst x = 1;',
    collections: 'styles={{ headerCell: { paddingHorizontal: 12, color: token("muted-foreground") } }}',
  };
  const cases = [
    ["valid contract fixture", contractProblems(good).length, 0],
    ["progress scale missing", contractProblems({ ...good, controls: good.controls.replace("scale: [ratio(), 1]", "") }).length > 0, true],
    ["progress helper unwired", contractProblems({ ...good, controls: good.controls.replace("progressIndicatorStyle();", "{};") }).length > 0, true],
    ["toast leftCenter bug", contractProblems({ ...good, overlays: 'function placementAlignment() { const align = placement.endsWith("Left"); }\nconst x = 1;' }).length > 0, true],
    ["fluid asymmetric padding", contractProblems({ ...good, motionExtras: good.motionExtras.replace("paddingBottom: 3", "paddingBottom: 5") }).length > 0, true],
    ["datatable header missing colour", contractProblems({ ...good, collections: 'styles={{ headerCell: { paddingHorizontal: 12 } }}' }).length > 0, true],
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
});
if (problems.length > 0) {
  for (const problem of problems) console.error(`kit contracts: ${problem}`);
  process.exit(1);
}
console.log("kit contracts: clean — progress steps, toast placements, symmetric fluid highlight, themed table header");
process.exit(0);
