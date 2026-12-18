#!/usr/bin/env node
/**
 * Corner gate: every radius in the app is a superellipse.
 *
 * nsh 0.10 has no global corner switch — `borderCurve: "continuous"` is a
 * per-view style and `corner-squircle` is a per-class token. The project's
 * convention is therefore enforced here:
 *
 *   (a) every radius property in tracked TypeScript files under `src` —
 *       `borderRadius` or a per-corner `borderTopLeftRadius`,
 *       `borderTopRightRadius`, `borderBottomLeftRadius`,
 *       `borderBottomRightRadius` (and the logical start/end corners) — must
 *       sit in a style object that also spreads `...corners(...)` or carries a
 *       `borderCurve`/`cornerCurve` property. The curve is checked at the
 *       object's top level: a nested object or a conditional branch that only
 *       sometimes carries it does not count.
 *   (b) every class-ish string literal carrying a Tailwind `rounded` utility
 *       must also carry `corner-squircle`. Class-ish means the value of
 *       `class=`/`className=`, a `*Class` prop or variable (itemClass,
 *       trackClass, optionClass…), including template literals, conditional
 *       expressions and props split over lines.
 *
 * Comments are stripped and strings are not searched for radius properties
 * (prose such as `detail="rounded rect"` is not a class list; a comment
 * mentioning `borderCurve` does not make a radius continuous). The gate is a
 * static check: a class list assembled in an untyped helper variable is only
 * seen at the literal definition.
 *
 *   node scripts/check-corners.mjs              # scan tracked src
 *   node scripts/check-corners.mjs --self-test  # prove the rules fire
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

/** A radius property in a style object. */
const radiusKey = /\b(?:borderRadius|border(?:Top|Bottom)(?:Left|Right)Radius|border(?:Start|End)(?:Start|End)Radius)\s*:/g;

/** The key of a class-ish prop/variable: class=, className=, itemClass:, trackClass =. */
const classKey = /(?:^|[^\w$])(?:className|class|[A-Za-z_$][\w$]*Class)\s*[=:]/g;

/** A rounded utility token, with or without a variant prefix (`hover:`). */
function roundedUtility(token) {
  const utility = token.slice(token.lastIndexOf(":") + 1);
  return utility === "rounded" || utility.startsWith("rounded-");
}

/** Whether a class-list body carries a rounded utility without its curve. */
function classProblem(body) {
  const tokens = body.split(/\s+/).filter(Boolean);
  if (!tokens.some(roundedUtility)) return null;
  if (tokens.some((token) => token === "corner-squircle" || token.endsWith(":corner-squircle"))) return null;
  return body;
}

/**
 * Mask comments and string/template bodies, keeping every other character in
 * place. The result is a same-length string where code can be searched without
 * matching prose; the literals are returned separately for class checks.
 * @param {string} text
 */
function lex(text) {
  const chars = text.split("");
  const literals = [];
  const mask = (from, to) => {
    for (let i = from; i < to; i += 1) if (chars[i] !== "\n") chars[i] = " ";
  };
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const next = text[i + 1];
    if (c === "/" && next === "/") {
      let j = i + 2;
      while (j < text.length && text[j] !== "\n") j += 1;
      mask(i, j);
      i = j;
      continue;
    }
    if (c === "/" && next === "*") {
      let j = i + 2;
      while (j < text.length && !(text[j] === "*" && text[j + 1] === "/")) j += 1;
      j = Math.min(text.length, j + 2);
      mask(i, j);
      i = j;
      continue;
    }
    if (c === '"' || c === "'") {
      const start = i;
      let j = i + 1;
      while (j < text.length && text[j] !== c) {
        if (text[j] === "\\") j += 2;
        else if (text[j] === "\n") break;
        else j += 1;
      }
      const closed = j < text.length && text[j] === c;
      if (closed) j += 1;
      literals.push({
        start,
        end: j,
        body: text.slice(start + 1, closed ? j - 1 : j),
      });
      mask(start, j);
      i = j;
      continue;
    }
    if (c === "`") {
      const start = i;
      let j = i + 1;
      let interpolation = 0;
      while (j < text.length) {
        const ch = text[j];
        if (ch === "\\") {
          j += 2;
          continue;
        }
        if (interpolation === 0 && ch === "`") {
          j += 1;
          break;
        }
        if (ch === "$" && text[j + 1] === "{") {
          interpolation += 1;
          j += 2;
          continue;
        }
        if (interpolation > 0) {
          if (ch === "{") interpolation += 1;
          else if (ch === "}") interpolation -= 1;
        }
        j += 1;
      }
      const closed = interpolation === 0 && j > start && text[j - 1] === "`";
      literals.push({ start, end: j, body: text.slice(start + 1, closed ? j - 1 : j) });
      mask(start, j);
      i = j;
      continue;
    }
    i += 1;
  }
  return { masked: chars.join(""), literals };
}

/** The matching `}` of the `{` at `open`, in masked code. */
function matchingBrace(masked, open) {
  let depth = 0;
  for (let i = open; i < masked.length; i += 1) {
    if (masked[i] === "{") depth += 1;
    else if (masked[i] === "}") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Where a class-ish value expression ends: a top-level `,`, `;` or closer. */
function expressionEnd(masked, start) {
  let depth = 0;
  for (let i = start; i < masked.length; i += 1) {
    const ch = masked[i];
    if (ch === "(" || ch === "[" || ch === "{") depth += 1;
    else if (ch === ")" || ch === "]" || ch === "}") {
      if (depth === 0) return i;
      depth -= 1;
    } else if (depth === 0 && (ch === "," || ch === ";")) return i;
  }
  return masked.length;
}

/** The nearest enclosing object literal of `index`, in masked code. */
function enclosingObject(masked, index) {
  let depth = 0;
  for (let i = index - 1; i >= 0; i -= 1) {
    const ch = masked[i];
    if (ch === "}") depth += 1;
    else if (ch === "{") {
      if (depth === 0) {
        const close = matchingBrace(masked, i);
        return close < 0 ? null : { open: i, close };
      }
      depth -= 1;
    }
  }
  return null;
}

/** The object body with every nested `{}`, `()` and `[]` blanked out. */
function topLevel(body) {
  let out = "";
  let depth = 0;
  for (const ch of body) {
    if (ch === "{" || ch === "(" || ch === "[") {
      depth += 1;
      out += " ";
    } else if (ch === "}" || ch === ")" || ch === "]") {
      depth = Math.max(0, depth - 1);
      out += " ";
    } else {
      out += depth === 0 ? ch : " ";
    }
  }
  return out;
}

/** Whether a style object carries the curve as a property or shorthand. */
function hasCurveProperty(top) {
  if (/\b(?:borderCurve|cornerCurve)\s*:/.test(top)) return true;
  // Shorthand: `{ borderCurve, … }` or `{ …, cornerCurve }`, not a value.
  return /(?:^|[,{])\s*(?:borderCurve|cornerCurve)\s*(?=[,}]|$)/.test(top);
}

/** The 1-based line of `index`. */
function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) if (text[i] === "\n") line += 1;
  return line;
}

/**
 * Every corner-convention problem in one file.
 * @param {string} text file contents
 * @returns {{line: number, kind: string, message: string, detail: string}[]}
 */
export function checkSource(text) {
  const { masked, literals } = lex(text);
  const problems = [];
  const literalAt = new Map(literals.map((literal) => [literal.start, literal]));
  const checked = new Set();

  const addClass = (literal) => {
    if (checked.has(literal.start)) return;
    checked.add(literal.start);
    const body = classProblem(literal.body);
    if (!body) return;
    problems.push({
      line: lineAt(text, literal.start),
      kind: "class",
      message: "rounded class without corner-squircle",
      detail: body,
    });
  };

  // Rule (b): class-ish literals, including template/conditional/multiline.
  for (const match of masked.matchAll(classKey)) {
    const p = match.index + match[0].length;
    let start = p;
    while (start < text.length && /\s/.test(text[start])) start += 1;
    if (text[start] === '"' || text[start] === "'" || text[start] === "`") {
      // A plain literal is one class list: do not scan past its end into the
      // next prop, which may be prose (`label="rounded"`).
      const literal = literalAt.get(start);
      if (literal) addClass(literal);
      continue;
    }
    if (text[start] === "{") {
      const close = matchingBrace(masked, start);
      if (close < 0) continue;
      for (const literal of literals) {
        if (literal.start > start && literal.end <= close) addClass(literal);
      }
      continue;
    }
    // A conditional or a call on the right-hand side: scan the expression
    // up to its top-level terminator, so every branch's literal is checked.
    const end = expressionEnd(masked, start);
    for (const literal of literals) {
      if (literal.start >= start && literal.end <= end) addClass(literal);
    }
  }

  // Rule (a): radius properties, checked against their own style object.
  for (const match of masked.matchAll(radiusKey)) {
    const key = match[0].slice(0, match[0].indexOf(":")).trim();
    const object = enclosingObject(masked, match.index);
    if (!object) {
      problems.push({
        line: lineAt(text, match.index),
        kind: "radius",
        message: `${key} outside a style object`,
        detail: text.slice(match.index, match.index + 120).split("\n")[0].trim(),
      });
      continue;
    }
    const top = topLevel(masked.slice(object.open + 1, object.close));
    if (hasCurveProperty(top)) continue;
    if (/\.\.\.\s*corners\b/.test(top)) continue;
    problems.push({
      line: lineAt(text, match.index),
      kind: "radius",
      message: `${key} without corners()/borderCurve in its style object`,
      detail: text.slice(match.index, match.index + 120).split("\n")[0].trim(),
    });
  }

  return problems.sort((a, b) => a.line - b.line || a.kind.localeCompare(b.kind));
}

/**
 * Concentric corners: an inner radius is the outer radius minus its inset.
 * Inline arithmetic in `corners(...)` hides the relationship, and a rounded
 * part (indicator, thumb, caret, range) with a raw literal radius in a page or
 * kit component is not derived from the track it sits in.
 * @param {string} text
 * @param {string} file repo-relative path
 */
export function checkConcentric(text, file) {
  const { masked } = lex(text);
  const problems = [];
  const partScoped = file.startsWith("src/pages/") || file.startsWith("src/sg/kit/") || file.startsWith("src/preview/");
  // (a) No inline arithmetic inside corners(): write concentric(outer, inset).
  for (const match of masked.matchAll(/\.\.\.\s*corners\(([^)]*)\)/g)) {
    const arg = match[1].trim();
    if (/\d\s*-\s*\d|[A-Za-z_$)]\s*-\s*[A-Za-z_$(\d]/.test(arg)) {
      problems.push({
        line: lineAt(text, match.index),
        kind: "concentric",
        message: "arithmetic inside corners(); use concentric(outer, inset)",
        detail: text.slice(match.index, match.index + 80).split("\n")[0].trim(),
      });
    }
  }
  // (b) Rounded parts derive their inner radius from the track.
  if (partScoped) {
    for (const match of masked.matchAll(/\b(indicatorStyle|thumbStyle|caretStyle|rangeStyle)\s*[:=]\s*\{/g)) {
      const open = match.index + match[0].length - 1;
      const close = matchingBrace(masked, open);
      if (close < 0) continue;
      const body = masked.slice(open + 1, close);
      const cornersCall = /\.\.\.\s*corners\(\s*(\d+)\s*\)/.exec(body);
      if (!cornersCall) continue;
      const radius = Number(cornersCall[1]);
      if (radius === 999) continue;
      if (/concentric\(/.test(body)) continue;
      problems.push({
        line: lineAt(text, match.index),
        kind: "concentric",
        message: `${match[1]} uses corners(${radius}); derive it with concentric(outer, inset) or a pill`,
        detail: text.slice(match.index, match.index + 100).split("\n")[0].trim(),
      });
    }
  }
  return problems;
}

function selfTest() {
  const cases = [
    // [kind, source, expected problems]
    ["radius", "const style = { borderRadius: 4 };", 1],
    ["radius", "const style = { ...corners(4) };", 0],
    ["radius", "const style = { borderRadius: 4, borderCurve: cornerCurve };", 0],
    ["radius", 'const style = { width: 8, borderRadius: 8, borderCurve: "continuous" };', 0],
    ["radius", "export const corners = (radius: number) => ({ borderRadius: radius, borderCurve: cornerCurve });", 0],
    ["radius", "const style = { cornerCurve, backgroundColor };", 0],
    // A legitimate multi-line style object pairs the radius with the curve.
    ["radius", "const style = {\n  width: 8,\n  borderRadius: 8,\n  borderCurve: \"continuous\",\n};", 0],
    // The curve must be in this object's top level, not a nested branch.
    ["radius", "const style = { borderRadius: 8, ...(active ? { borderCurve: \"continuous\" } : {}) };", 1],
    ["radius", "const style = { borderRadius: 8, shadow: { borderCurve: \"continuous\" } };", 1],
    ["radius", "const style = { borderRadius: 8, onPress: borderCurve };", 1],
    ["radius", "const style = { borderCurve, borderRadius: 8 };", 0],
    ["radius", "const style = { borderRadius: 8, borderCurve };", 0],
    // A comment does not make a radius continuous.
    ["radius", "const style = { borderRadius: 8 }; // borderCurve", 1],
    ["radius", "// borderRadius: 8 is the old form\nconst style = { ...corners(8) };", 0],
    // Per-corner radii are corners too.
    ["radius", "const style = { borderTopLeftRadius: 8 };", 1],
    ["radius", "const style = { borderBottomRightRadius: 8, borderCurve: \"continuous\" };", 0],
    ["radius", "const style = { ...corners(8), borderTopLeftRadius: 0 };", 0],
    // Prose is not a style object.
    ["radius", 'const detail = "borderRadius: 8 without a curve";', 0],
    // Class literals: plain, variant, prop and variable forms.
    ["class", 'class="rounded-md"', 1],
    ["class", 'class="rounded-md corner-squircle"', 0],
    ["class", 'itemClass="group rounded-[8px] active:opacity-70"', 1],
    ["class", 'itemClass="group rounded-[8px] corner-squircle active:opacity-70"', 0],
    ["class", 'panelClass="rounded-[10px]"', 1],
    ["class", 'const optionClass = "group rounded-[8px]";', 1],
    ["class", 'const optionClass = "group rounded-[8px] corner-squircle";', 0],
    ["class", 'segmentClass="group rounded-[5px]"', 1],
    ["class", 'trackClass="h-3 rounded-full"', 1],
    ["class", 'thumbClass="w-4 h-4 rounded-full corner-squircle"', 0],
    ["class", 'fallbackClass="rounded-full overflow-hidden"', 1],
    ["class", 'overflowClass="items-center justify-center rounded-full corner-squircle"', 0],
    ["class", 'class="hover:rounded-md"', 1],
    ["class", 'class="rounded corner-squircle"', 0],
    // Template literals.
    ["class", "const itemClass = `group rounded-[8px]`;", 1],
    ["class", "const itemClass = `group rounded-[8px] corner-squircle`;", 0],
    ["class", "const itemClass = `group rounded-${size} corner-squircle`;", 0],
    // Conditional expressions, both branches checked.
    ["class", 'class={active ? "rounded-md" : ""}', 1],
    ["class", 'class={active ? "rounded-md corner-squircle" : ""}', 0],
    ["class", 'class={active ? "rounded-md" : "rounded-lg"}', 2],
    ["class", 'partProps={{ trackClass: active ? "rounded-full" : "rounded-full corner-squircle" }}', 1],
    // A class prop split over lines.
    ["class", 'class={\n  "rounded-md"\n}', 1],
    ["class", 'class={\n  "rounded-md corner-squircle"\n}', 0],
    // Comments and prose are not class lists.
    ["class", '// class="rounded-md" is the old form', 0],
    ["class", 'detail="One 2D recording per frame: rounded rect, layered strokes"', 0],
    // A plain class literal is not scanned past its own closing quote.
    ["class", '<View class="rounded-md corner-squircle" label="rounded" />', 0],
    ["radius", "style={{ borderRadius: 8 }}", 1],
  ];
  const concentricCases = [
    ["src/sg/kit/base.tsx", "const s = { ...corners(12 - 3) };", 1],
    ["src/sg/kit/base.tsx", "const s = { ...corners(concentric(12, 3)) };", 0],
    ["src/sg/kit/base.tsx", "const s = { indicatorStyle: { ...corners(9) } };", 1],
    ["src/sg/kit/base.tsx", "const s = { indicatorStyle: { ...corners(concentric(12, 3)) } };", 0],
    ["src/sg/kit/base.tsx", "const s = { indicatorStyle: { ...corners(999) } };", 0],
    ["src/pages/X.tsx", "const s = { thumbStyle: { width: 16, height: 16, ...corners(8) } };", 1],
    ["src/sg/controls.tsx", "const s = { thumbStyle: { width: 16, height: 16, ...corners(8) } };", 0],
    ["src/pages/X.tsx", "const s = { indicatorStyle: { ...corners(R.control) } };", 0],
  ];
  let failed = 0;
  for (const [file, source, expected] of concentricCases) {
    const got = checkConcentric(source, file).length;
    if (got === expected) {
      console.log(`ok   concentric: ${source}`);
    } else {
      console.error(`FAIL concentric expected ${expected} hit(s), got ${got}: ${source}`);
      failed += 1;
    }
  }
  for (const [kind, source, expected] of cases) {
    const got = checkSource(source).filter((problem) => problem.kind === kind).length;
    if (got === expected) {
      console.log(`ok   ${kind}: ${source.replace(/\n/g, "\\n")}`);
    } else {
      console.error(`FAIL ${kind} expected ${expected} hit(s), got ${got}: ${source.replace(/\n/g, "\\n")}`);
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

function main() {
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
    for (const problem of [...checkSource(text), ...checkConcentric(text, file)]) {
      hits += 1;
      console.error(`${file}:${problem.line}: [${problem.message}] ${problem.detail.slice(0, 160)}`);
    }
  }

  if (hits > 0 || missing > 0) {
    console.error(`corners: ${hits} hit(s), ${missing} missing tracked file(s); ${files} files read`);
    process.exit(1);
  }
  console.log(`corners: clean — ${files} tracked TS/TSX files in src, every radius continuous`);
  process.exit(0);
}

const invoked =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (invoked) {
  if (process.argv.includes("--self-test")) selfTest();
  if (process.argv.includes("--help")) {
    console.log("usage: node scripts/check-corners.mjs [--self-test]");
    process.exit(0);
  }
  main();
}
