#!/usr/bin/env node
/**
 * Corner gate: every radius in the app is a superellipse.
 *
 * nsh 0.10 has no global corner switch — `borderCurve: "continuous"` is a
 * per-view style and `corner-squircle` is a per-class token. The project's
 * convention is therefore enforced here:
 *
 *   (a) every `borderRadius` line in tracked TypeScript files under `src`
 *       must come from `corners(...)` (which carries `borderCurve`) or sit on
 *       a line that pairs it with `borderCurve`/`cornerCurve`; the `corners`
 *       helper's own `borderRadius: radius` line is the one allowed exception;
 *   (b) every class-ish string carrying a Tailwind `rounded` utility must also
 *       carry `corner-squircle`. A class-ish string is a literal right after
 *       `class=`, `className=` or a `*Class =` key (itemClass, panelClass,
 *       thumbClass, trackClass, segmentClass, fallbackClass, overflowClass…).
 *       Prose such as `detail="rounded rect"` is not a class list and is not
 *       flagged.
 *
 *   node scripts/check-corners.mjs              # scan tracked src
 *   node scripts/check-corners.mjs --self-test  # prove the rules fire
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const helperPath = "src/sg/materials.ts";
const helperLine = /borderRadius:\s*radius\b/;

/** The literal right before a class-ish key: class=, className=, itemClass=. */
const classKey =
  /(?:^|[^\w$])(?:class|className|[A-Za-z_$][\w$]*Class)\s*[=:]\s*$/;

/** A rounded utility token, with or without a variant prefix (`hover:`). */
function roundedUtility(token) {
  const utility = token.slice(token.lastIndexOf(":") + 1);
  return utility === "rounded" || utility.startsWith("rounded-");
}

/**
 * Rule (a): a line that assigns a radius without the continuous curve.
 * @param {string} line
 * @param {string} file repo-relative path, forward slashes
 * @returns {string | null} reason, or null when allowed
 */
export function radiusProblem(line, file) {
  if (!line.includes("borderRadius")) return null;
  if (file === helperPath && helperLine.test(line)) return null;
  if (line.includes("corners(")) return null;
  if (line.includes("borderCurve") || line.includes("cornerCurve")) return null;
  return "borderRadius without corners()/borderCurve";
}

/**
 * Rule (b): rounded class strings without corner-squircle.
 * @param {string} line
 * @returns {string[]} offending literal bodies
 */
export function classProblems(line) {
  const hits = [];
  const literal = /"([^"\n]*)"|'([^'\n]*)'/g;
  for (const match of line.matchAll(literal)) {
    const body = match[1] ?? match[2];
    if (!body || !body.includes("rounded")) continue;
    const before = line.slice(0, match.index);
    if (!classKey.test(before)) continue;
    const tokens = body.split(/\s+/).filter(Boolean);
    if (!tokens.some(roundedUtility)) continue;
    if (tokens.some((token) => token === "corner-squircle" || token.endsWith(":corner-squircle"))) continue;
    hits.push(body);
  }
  return hits;
}

function selfTest() {
  const cases = [
    // [kind, line, file, expected hits]
    ["radius", "const style = { borderRadius: 4 };", "src/pages/X.tsx", 1],
    ["radius", "const style = { ...corners(4) };", "src/pages/X.tsx", 0],
    ["radius", "const style = { borderRadius: 4, borderCurve: cornerCurve };", "src/pages/X.tsx", 0],
    ["radius", "const style = { width: 8, borderRadius: 8, borderCurve: \"continuous\" };", "src/pages/X.tsx", 0],
    ["radius", "export const corners = (radius: number) => ({ borderRadius: radius, borderCurve: cornerCurve });", "src/sg/materials.ts", 0],
    ["radius", "export const corners = (radius: number) => ({ borderRadius: radius, borderCurve: cornerCurve });", "src/sg/other.ts", 0],
    ["radius", "const style = { cornerCurve, backgroundColor };", "src/pages/X.tsx", 0],
    ["class", 'class="rounded-md"', "", 1],
    ["class", 'class="rounded-md corner-squircle"', "", 0],
    ["class", 'itemClass="group rounded-[8px] active:opacity-70"', "", 1],
    ["class", 'itemClass="group rounded-[8px] corner-squircle active:opacity-70"', "", 0],
    ["class", 'panelClass="rounded-[10px]"', "", 1],
    ["class", 'const optionClass = "group rounded-[8px]";', "", 1],
    ["class", 'const optionClass = "group rounded-[8px] corner-squircle";', "", 0],
    ["class", 'segmentClass="group rounded-[5px]"', "", 1],
    ["class", 'trackClass="h-3 rounded-full"', "", 1],
    ["class", 'thumbClass="w-4 h-4 rounded-full corner-squircle"', "", 0],
    ["class", 'fallbackClass="rounded-full overflow-hidden"', "", 1],
    ["class", 'overflowClass="items-center justify-center rounded-full corner-squircle"', "", 0],
    ["class", 'class="hover:rounded-md"', "", 1],
    ["class", 'class="rounded corner-squircle"', "", 0],
    ["class", 'detail="One 2D recording per frame: rounded rect, layered strokes"', "", 0],
    ["class", 'style={{ borderRadius: 8 }}', "", 0],
  ];
  let failed = 0;
  for (const [kind, line, file, expected] of cases) {
    const got = kind === "radius" ? (radiusProblem(line, file) ? 1 : 0) : classProblems(line).length;
    if (got === expected) {
      console.log(`ok   ${kind}: ${line}`);
    } else {
      console.error(`FAIL ${kind} expected ${expected} hit(s), got ${got}: ${line}`);
      failed += 1;
    }
  }
  if (failed > 0) {
    console.error(`corners self-test: ${failed} failure(s)`);
    process.exit(1);
  }
  console.log(`corners self-test: ${cases.length} checks passed`);
  process.exit(0);
}

if (process.argv.includes("--self-test")) selfTest();

if (process.argv.includes("--help")) {
  console.log("usage: node scripts/check-corners.mjs [--self-test]");
  process.exit(0);
}

let repo;
try {
  repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
} catch {
  console.error("corners: not a git repository");
  process.exit(2);
}

const tracked = execFileSync("git", ["ls-files", "-z", "src"], { cwd: repo, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  .split("\0")
  .filter(Boolean)
  .map((file) => file.split(sep).join("/"))
  .filter((file) => file.endsWith(".ts") || file.endsWith(".tsx"));

let files = 0;
let hits = 0;
let missing = 0;

for (const file of tracked) {
  let text;
  try {
    text = readFileSync(resolve(repo, file), "utf8");
  } catch {
    missing += 1;
    console.error(`${file}:0: [missing] tracked file missing from the working tree`);
    continue;
  }
  files += 1;
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const radius = radiusProblem(line, file);
    if (radius) {
      hits += 1;
      console.error(`${file}:${i + 1}: [${radius}] ${line.trim().slice(0, 160)}`);
    }
    for (const body of classProblems(line)) {
      hits += 1;
      console.error(`${file}:${i + 1}: [rounded class without corner-squircle] ${body.slice(0, 160)}`);
    }
  }
}

if (hits > 0 || missing > 0) {
  console.error(`corners: ${hits} hit(s), ${missing} missing tracked file(s); ${files} files read`);
  process.exit(1);
}
console.log(`corners: clean — ${files} tracked TS/TSX files in src, every radius continuous`);
process.exit(0);
