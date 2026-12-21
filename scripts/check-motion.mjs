#!/usr/bin/env node
/**
 * Motion gate: one timing vocabulary, one page transition, motion everywhere
 * a state changes.
 *
 * Rules:
 *   (a) Raw `transitionDuration` / `transitionTimingFunction` /
 *       `transitionProperty` values are forbidden outside `src/sg/motion.ts`
 *       (the tokens) and `src/sg/page-transition.tsx` (the page constants).
 *       Use `motion(...)`, `popupMotion()` or `blurReveal()` instead.
 *   (b) `motion(N)` with a numeric literal must use a duration from the shared
 *       vocabulary in `src/sg/motion.ts` (+ `PAGE_MOTION_MS`).
 *   (c) Both public layouts (`AppShell`, `NativeShell`) wire `PageStack` with
 *       `renderPage`; `page-transition.tsx` keeps `sharedBounds`,
 *       `sharedTransition`, `PAGE_BLUR = 14`, `PAGE_TRAVEL = 14`,
 *       `PAGE_MOTION_MS = 280` and `nextDirection`.
 *   (d) Interactive layers carry motion:
 *       - `src/sg/ui.tsx` and `src/sg/controls.tsx` reference `motion(`;
 *         `controls.tsx` also uses `concentric(`.
 *       - every non-test `src/sg/kit/**` file references one of `motion(`,
 *         `popupMotion(`, `blurReveal(` or popup start/end presets.
 *       - every `src/pages/**` / `src/preview/**` file that has `hoverStyle`
 *         or `activeStyle` references `motion(`/`popupMotion(`/`blurReveal(`
 *         or the shared kit; every file with `popupStyle` also uses
 *         `popupStartingStyle` + `popupEndingStyle` (unless it only uses kit
 *         wrappers).
 *
 *   node scripts/check-motion.mjs              # scan tracked src
 *   node scripts/check-motion.mjs --self-test  # prove the rules fire
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const TOKEN_FILE = "src/sg/motion.ts";
const PAGE_FILE = "src/sg/page-transition.tsx";

/** Read the shared duration vocabulary from motion.ts + page-transition.tsx. */
export function readVocabulary(root) {
  const motionText = readFileSync(resolve(root, TOKEN_FILE), "utf8");
  const pageText = readFileSync(resolve(root, PAGE_FILE), "utf8");
  const block = /export const MOTION = \{([\s\S]*?)\n\} as const;/.exec(motionText);
  const durations = new Set([0]);
  const easings = new Set();
  if (block) {
    for (const match of block[1].matchAll(/^\s*\w+:\s*(\d+),/gm)) durations.add(Number(match[1]));
    for (const match of block[1].matchAll(/^\s*\w+:\s*"([^"]+)",/gm)) easings.add(match[1]);
  }
  const pageMs = /export const PAGE_MOTION_MS = (\d+);/.exec(pageText);
  if (pageMs) durations.add(Number(pageMs[1]));
  return { durations, easings };
}

/** Strip comments, keeping line structure. Strings are kept for value checks. */
export function stripComments(text) {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const n = text[i + 1];
    if (c === "/" && n === "/") {
      while (i < text.length && text[i] !== "\n") i += 1;
      continue;
    }
    if (c === "/" && n === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) {
        if (text[i] === "\n") out += "\n";
        i += 1;
      }
      i += 2;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      const quote = c;
      out += c;
      i += 1;
      while (i < text.length) {
        const ch = text[i];
        out += ch;
        i += 1;
        if (ch === "\\") {
          if (i < text.length) {
            out += text[i];
            i += 1;
          }
          continue;
        }
        if (ch === quote) break;
      }
      continue;
    }
    out += c;
    i += 1;
  }
  return out;
}

function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) if (text[i] === "\n") line += 1;
  return line;
}

/** Rule (a)+(b): raw transition literals and invalid motion() durations. */
export function checkMotionSource(text, file, vocabulary) {
  const problems = [];
  const code = stripComments(text);
  if (file !== TOKEN_FILE && file !== PAGE_FILE) {
    for (const match of code.matchAll(/\b(transitionDuration|transitionDelay|transitionTimingFunction|transitionProperty)\s*:\s*([^,\n}]+)/g)) {
      const key = match[1];
      const value = match[2].trim();
      if (key === "transitionDuration" || key === "transitionDelay") {
        // Numeric literal values, or arithmetic on literals, are raw: use MOTION.
        if (/^\d/.test(value) || /\b\d+\s*(?:\*|\/|\+|-)/.test(value)) {
          problems.push({
            line: lineAt(text, match.index),
            message: `raw ${key} ${value}; use motion()/MOTION tokens`,
          });
        }
      } else if (/^["'`]/.test(value)) {
        problems.push({
          line: lineAt(text, match.index),
          message: `raw ${key} literal ${value}; use motion()/popupMotion()/blurReveal()`,
        });
      }
    }
  }
  for (const match of code.matchAll(/\bmotion\(\s*(\d+)/g)) {
    const duration = Number(match[1]);
    if (!vocabulary.durations.has(duration)) {
      problems.push({
        line: lineAt(text, match.index),
        message: `motion(${duration}) is not a shared MOTION duration (${[...vocabulary.durations].sort((a, b) => a - b).join(", ")})`,
      });
    }
  }
  return problems;
}

/** Rule (c) — the page transition must pair BlurIn and BlurOut over one
 * balanced window instead of letting the old page vanish on a fast exit. */
export function pageTransitionProblems(page) {
  const problems = [];
  if (!/export const PAGE_EXIT_MS = PAGE_MOTION_MS;/.test(page)) {
    problems.push("page transition must pair PAGE_EXIT_MS with PAGE_MOTION_MS");
  }
  if (!/duration: PAGE_MOTION_MS, bezier:/.test(page)) {
    problems.push("page shared transition must run over PAGE_MOTION_MS");
  }
  if (/MOTION\.float/.test(page)) {
    problems.push("page transition must use a balanced curve (MOTION.move), not a fast float-out");
  }
  const paired = page.match(/motion\(PAGE_MOTION_MS, MOTION\.move, "opacity, filter, transform"\)/g) ?? [];
  if (paired.length < 2) problems.push("page enter/rest must both use motion(PAGE_MOTION_MS, MOTION.move, \"opacity, filter, transform\")");
  if (!/motion\(PAGE_EXIT_MS, MOTION\.move, "opacity, filter, transform"\)/.test(page)) {
    problems.push("page exit must use motion(PAGE_EXIT_MS, MOTION.move, \"opacity, filter, transform\")");
  }
  return problems;
}

/** Rule (c)+(d) file-level checks. Returns [{file, line, message}] */
export function checkStructure(files, read) {
  const problems = [];
  const has = (file, pattern) => pattern.test(read(file) ?? "");
  const exists = (file) => files.includes(file);

  if (exists(PAGE_FILE)) {
    const page = read(PAGE_FILE);
    for (const [needle, message] of [
      [/sharedBounds/, "page transition must pair views with sharedBounds"],
      [/sharedTransition/, "page transition must set sharedTransition"],
      [/<Each\b[^>]*key=/, "sharedBounds view must live in a keyed Each so the old row leaves as the new enters"],
      [/shownPages/, "page transition must swap the keyed page row on navigation"],
      [/export const PAGE_MOTION_MS = 280;/, "page transition must use 280ms (PAGE_MOTION_MS)"],
      [/export const PAGE_TRAVEL = 14;/, "page travel must be 14pt"],
      [/export const PAGE_BLUR = 14;/, "page blur must be 14pt"],
      [/export function nextDirection/, "page direction must alternate through nextDirection()"],
      [/blur\(/, "page transition must blur the panel"],
    ]) {
      if (!needle.test(page)) problems.push({ file: PAGE_FILE, line: 1, message });
    }
    for (const problem of pageTransitionProblems(page)) problems.push({ file: PAGE_FILE, line: 1, message: problem });
  }
  // The three shells delegate their page stack to the shared core; the core
  // must wire PageStack with renderPage and every shell must import the core.
  const CORE = "src/sg/shell-core.tsx";
  if (read(CORE) == null || !has(CORE, /<PageStack\b/) || !has(CORE, /renderPage/)) {
    problems.push({ file: CORE, line: 1, message: "the shared shell core must render pages through PageStack and pass renderPage" });
  }
  for (const layout of ["src/sg/layout.tsx", "src/sg/native-shell.tsx", "src/sg/unified-shell.tsx"]) {
    if (!exists(layout)) continue;
    const text = read(layout) ?? "";
    const direct = /<PageStack\b/.test(text) && /renderPage/.test(text);
    const delegated = /from\s+["']\.\/shell-core["']/.test(text) && /(PagedContent|FilledContent)/.test(text);
    if (!direct && !delegated) problems.push({ file: layout, line: 1, message: "layout must render pages through PageStack (directly or via the shared shell core)" });
  }
  for (const file of ["src/sg/ui.tsx", "src/sg/controls.tsx"]) {
    if (exists(file) && !has(file, /\bmotion\(/)) problems.push({ file, line: 1, message: "shared primitives must use motion()" });
  }
  if (exists("src/sg/controls.tsx") && !has("src/sg/controls.tsx", /\bconcentric\(/)) {
    problems.push({ file: "src/sg/controls.tsx", line: 1, message: "normalized controls must use concentric() for nested radii" });
  }
  for (const file of files) {
    if (file.startsWith("src/sg/kit/") && file.endsWith(".tsx") && !/\.(test|fixture)\.tsx$/.test(file)) {
      const text = read(file);
      if (!/\b(motion|popupMotion|blurReveal)\(|POPUP_START/.test(text)) {
        problems.push({ file, line: 1, message: "kit component must use the shared motion helpers" });
      }
    }
    if ((file.startsWith("src/pages/") || file.startsWith("src/preview/")) && file.endsWith(".tsx") && !/\.(test|fixture)\.tsx$/.test(file)) {
      const text = read(file);
      if (/\b(hoverStyle|activeStyle)\b/.test(text)) {
        if (!/\b(motion|popupMotion|blurReveal)\(/.test(text) && !/from\s+["'][^"']*sg\/kit/.test(text) && !/\btransition/.test(text)) {
          problems.push({ file, line: 1, message: "interactive page states need motion()/kit transitions (hoverStyle/activeStyle found without motion)" });
        }
      }
      if (/\bpopupStyle\s*=/.test(text) && !/from\s+["'][^"']*sg\/kit/.test(text)) {
        if (!/popupStartingStyle/.test(text) || !/popupEndingStyle/.test(text)) {
          problems.push({ file, line: 1, message: "popups need popupStartingStyle + popupEndingStyle (or use the sg kit wrappers)" });
        }
      }
    }
  }
  return problems;
}

function selfTest() {
  const vocabulary = { durations: new Set([0, 120, 150, 200, 240, 280, 300]), easings: new Set(["ease-out", "ease-in-out", "cubic-bezier(0.22, 1, 0.36, 1)"]) };
  const cases = [
    ["raw duration", 'const s = { transitionDuration: 150 };', "src/pages/A.tsx", 1],
    ["raw property", 'const s = { transitionProperty: "all" };', "src/pages/A.tsx", 1],
    ["raw timing", 'const s = { transitionTimingFunction: "ease-out" };', "src/pages/A.tsx", 1],
    ["helper ok", 'const s = { ...motion(MOTION.base) };', "src/pages/A.tsx", 0],
    ["bad duration", 'const s = { ...motion(180) };', "src/pages/A.tsx", 1],
    ["token duration ok", 'const s = { ...motion(MOTION.base) };', "src/pages/A.tsx", 0],
    ["token literal ok", 'const s = { ...motion(200) };', "src/pages/A.tsx", 0],
    ["flow token ok", 'const s = { ...motion(300) };', "src/pages/A.tsx", 0],
    ["motion.ts exempt", 'const s = { transitionProperty: "all", transitionDuration: 150 };', "src/sg/motion.ts", 0],
    ["page file exempt", 'const s = { transitionProperty: "opacity", transitionDuration: PAGE_MOTION_MS };', "src/sg/page-transition.tsx", 0],
    ["comment ignored", '// transitionDuration: 150\nconst s = { ...motion(MOTION.base) };', "src/pages/A.tsx", 0],
  ];
  let failed = 0;
  for (const [name, source, file, expected] of cases) {
    const got = checkMotionSource(source, file, vocabulary).length;
    if (got !== expected) {
      console.error(`FAIL ${name}: expected ${expected}, got ${got}`);
      failed += 1;
    } else console.log(`ok   ${name}`);
  }
  const goodPage = [
    "export const PAGE_MOTION_MS = 280;",
    "export const PAGE_EXIT_MS = PAGE_MOTION_MS;",
    "export const PAGE_SHARED = { type: \"bezier\" as const, duration: PAGE_MOTION_MS, bezier: [0, 0, 0, 0] };",
    "...motion(PAGE_MOTION_MS, MOTION.move, \"opacity, filter, transform\"),",
    "...motion(PAGE_MOTION_MS, MOTION.move, \"opacity, filter, transform\"),",
    "...motion(PAGE_EXIT_MS, MOTION.move, \"opacity, filter, transform\"),",
  ].join("\n");
  const pageCases = [
    ["page pair ok", pageTransitionProblems(goodPage).length, 0],
    ["page exit unpaired", pageTransitionProblems(goodPage.replace("export const PAGE_EXIT_MS = PAGE_MOTION_MS;", "export const PAGE_EXIT_MS = MOTION.medium;")).length > 0, true],
    ["page fast float", pageTransitionProblems(goodPage.replace("MOTION.move", "MOTION.float")).length > 0, true],
  ];
  const goodCore = "export function PagedContent() { return <PageStack activeId={activeId()} renderPage={renderPage()} />; }\n";
  const goodShell = 'import { PagedContent } from "./shell-core";\nexport function AppShell() { return <PagedContent />; }\n';
  const badShell = "export function AppShell() { return <View />; }\n";
  const coreFiles = ["src/sg/shell-core.tsx", "src/sg/layout.tsx", "src/sg/native-shell.tsx", "src/sg/unified-shell.tsx"];
  const coreMap = new Map([
    ["src/sg/shell-core.tsx", goodCore],
    ["src/sg/layout.tsx", goodShell],
    ["src/sg/native-shell.tsx", goodShell],
    ["src/sg/unified-shell.tsx", goodShell],
  ]);
  const okStructure = checkStructure(coreFiles, (file) => coreMap.get(file) ?? null);
  const badMap = new Map(coreMap);
  badMap.set("src/sg/layout.tsx", badShell);
  const badStructure = checkStructure(coreFiles, (file) => badMap.get(file) ?? null);
  const coreCases = [
    ["page stack wired through the shared core", okStructure.filter((p) => p.file.startsWith("src/sg/") && /PageStack|shell core/.test(p.message)).length, 0],
    ["a shell that does not delegate is caught", badStructure.some((p) => p.file === "src/sg/layout.tsx" && /PageStack/.test(p.message)), true],
  ];
  for (const [name, got, expected] of coreCases) {
    if (got !== expected) {
      console.error(`FAIL ${name}: expected ${expected}, got ${got}`);
      failed += 1;
    } else console.log(`ok   ${name}`);
  }
  for (const [name, got, expected] of pageCases) {
    if (got !== expected) {
      console.error(`FAIL ${name}: expected ${expected}, got ${got}`);
      failed += 1;
    } else console.log(`ok   ${name}`);
  }
  if (failed > 0) {
    console.error(`motion self-test: ${failed} failure(s)`);
    process.exit(1);
  }
  console.log(`motion self-test: ${cases.length + pageCases.length} checks passed`);
  process.exit(0);
}

if (process.argv.includes("--self-test")) selfTest();
if (process.argv.includes("--help")) {
  console.log("usage: node scripts/check-motion.mjs [--self-test]");
  process.exit(0);
}

let repo;
try {
  repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
} catch {
  console.error("motion: not a git repository");
  process.exit(2);
}

const vocabulary = readVocabulary(repo);
const tracked = execFileSync("git", ["ls-files", "-z", "src"], { cwd: repo, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  .split("\0")
  .filter(Boolean)
  .map((file) => file.split(sep).join("/"))
  .filter((file) => (file.endsWith(".ts") || file.endsWith(".tsx")) && !file.endsWith(".d.ts"));

const cache = new Map();
const read = (file) => {
  if (!cache.has(file)) {
    try {
      cache.set(file, readFileSync(resolve(repo, file), "utf8"));
    } catch {
      cache.set(file, null);
    }
  }
  return cache.get(file);
};

const problems = [];
for (const file of tracked) {
  const text = read(file);
  if (text == null) {
    problems.push({ file, line: 0, message: "tracked file missing from the working tree" });
    continue;
  }
  for (const problem of checkMotionSource(text, file, vocabulary)) problems.push({ file, ...problem });
}
for (const problem of checkStructure(tracked, read)) problems.push(problem);

if (problems.length > 0) {
  for (const problem of problems.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)) {
    console.error(`${problem.file}:${problem.line}: [motion] ${problem.message}`);
  }
  console.error(`motion: ${problems.length} hit(s)`);
  process.exit(1);
}
console.log(
  `motion: clean — ${tracked.length} TS/TSX files, durations {${[...vocabulary.durations].filter((d) => d > 0).sort((a, b) => a - b).join(", ")}}ms, page transition wired in the shared shell core and all three shells`,
);
process.exit(0);
