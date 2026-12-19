#!/usr/bin/env node
/**
 * Solid Glass consumer style lint.
 *
 * Runs against any app that consumes NSH-Solid-Glass (a git submodule, a
 * vendored copy or a workspace package) so consumers keep the same component
 * geometry and style contracts as the layer:
 *
 *   rule standard-select — app UI files must not import the raw headless
 *     `Select` / `Combobox` from `nsh/base` (which needs a hand-styled trigger
 *     and drifts in padding/caret/popup to match every demo's taste). Import
 *     `Select` / `Combobox` from the Solid Glass layer instead (the barrel
 *     `src/sg/index.ts` or the thin local re-export consumers already have).
 *     A file that genuinely needs the base primitive can opt out with
 *     `// solid-glass-lint-ignore standard-select`.
 *
 *   node scripts/lint-solid-glass.mjs --root <consumer-root>
 *   node scripts/lint-solid-glass.mjs --root .        # this repo (skips src/sg)
 *   node scripts/lint-solid-glass.mjs --self-test     # prove the rules fire
 *
 * Exit codes: 0 clean, 1 hits, 2 missing root.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SKIP_DIRS = new Set(["node_modules", ".git", ".worktrees", ".nsh", "dist", "build", "target", "coverage", ".next", "out"]);
const EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs"]);
const IGNORE = /solid-glass-lint-ignore\s+standard-select/;

function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) if (text[i] === "\n") line += 1;
  return line;
}

/** Lint one source file. Returns [{file, line, rule, message}]. */
export function lintSource(text, file) {
  const problems = [];
  if (IGNORE.test(text)) return problems;
  const code = text.replace(/\/\/[^\n]*/g, (m) => " ".repeat(m.length)).replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  for (const match of code.matchAll(/\bimport\s*(?:type\s+)?\{([^}]*)\}\s*from\s*["']nsh\/base["']/g)) {
    const specifiers = match[1]
      .split(",")
      .map((part) => part.trim().split(/\s+as\s+/)[0].replace(/^type\s+/, "").trim())
      .filter(Boolean);
    for (const name of specifiers) {
      if (name === "Select" || name === "Combobox") {
        problems.push({
          file,
          line: lineAt(text, match.index),
          rule: "standard-select",
          message: `${name} imported from nsh/base; import ${name} from the Solid Glass layer so field padding, caret and popup stay aligned (or add // solid-glass-lint-ignore standard-select)`,
        });
      }
    }
  }
  return problems;
}

function selfTest() {
  const cases = [
    ["raw Select flagged", lintSource('import { Select } from "nsh/base";\nconst x = 1;', "web/App.tsx").length, 1],
    ["raw Combobox flagged", lintSource('import { Combobox as Picker } from "nsh/base";', "web/App.tsx").length, 1],
    ["raw Select in multi-line import flagged", lintSource('import {\n  Button,\n  Select,\n} from "nsh/base";', "web/App.tsx").length, 1],
    ["Solid Glass Select fine", lintSource('import { Select } from "./ui/solid-glass";', "web/App.tsx").length, 0],
    ["nsh/base non-select fine", lintSource('import { Dialog } from "nsh/base";', "web/App.tsx").length, 0],
    ["opt-out comment honoured", lintSource('// solid-glass-lint-ignore standard-select\nimport { Select } from "nsh/base";', "web/App.tsx").length, 0],
    ["commented import ignored", lintSource('// import { Select } from "nsh/base";', "web/App.tsx").length, 0],
  ];
  let failed = 0;
  for (const [name, got, expected] of cases) {
    if (got !== expected) {
      console.error(`FAIL ${name}: expected ${expected}, got ${got}`);
      failed += 1;
    } else console.log(`ok   ${name}`);
  }
  if (failed > 0) {
    console.error(`consumer lint self-test: ${failed} failure(s)`);
    process.exit(1);
  }
  console.log(`consumer lint self-test: ${cases.length} checks passed`);
  process.exit(0);
}

function walk(dir, files) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    let info;
    try {
      info = statSync(full);
    } catch {
      continue;
    }
    if (info.isDirectory()) walk(full, files);
    else if (EXTS.has(name.slice(name.lastIndexOf(".")))) files.push(full);
  }
}

if (process.argv.includes("--self-test")) selfTest();
if (process.argv.includes("--help")) {
  console.log("usage: node scripts/lint-solid-glass.mjs [--root <consumer-root>] [--self-test]");
  process.exit(0);
}
const rootArg = process.argv.indexOf("--root");
const root = resolve(rootArg >= 0 ? (process.argv[rootArg + 1] ?? ".") : join(here, ".."));
if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error(`solid-glass lint: root is not a directory: ${root}`);
  process.exit(2);
}
const files = [];
walk(root, files);
const linted = [];
let hits = 0;
for (const file of files.sort()) {
  const rel = relative(root, file).split(sep).join("/");
  // The layer itself owns the raw primitives; skip its implementation files.
  if (/^(.*\/)?src\/sg\//.test(rel) || rel.startsWith("src/sg/")) continue;
  if (/\.(test|fixture)\.(ts|tsx)$/.test(rel) || rel.endsWith(".d.ts")) continue;
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  linted.push(rel);
  for (const problem of lintSource(text, rel)) {
    console.error(`${problem.file}:${problem.line}: [solid-glass] ${problem.message}`);
    hits += 1;
  }
}
if (hits > 0) {
  console.error(`solid-glass lint: ${hits} hit(s) in ${linted.length} files under ${root}`);
  process.exit(1);
}
console.log(`solid-glass lint: clean — ${linted.length} consumer files under ${root}`);
process.exit(0);
