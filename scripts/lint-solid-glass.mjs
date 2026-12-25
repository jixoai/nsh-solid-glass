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
 *     The rule covers named imports (aliases included), namespace imports
 *     whose namespace accesses `Select`/`Combobox` in code (comments stripped,
 *     string and template literal contents blanked before the member scan),
 *     named/aliased re-exports and wildcard re-exports from `nsh/base`.
 *     Type-only imports and re-exports are erased at compile time and ignored.
 *     A file that genuinely needs the base primitive can opt out with
 *     `// solid-glass-lint-ignore standard-select`.
 *     Static source scan only (no module resolution): the manual-review
 *     boundary is namespace aliases bound to the namespace object
 *     (`const S = Base; S.Select`), destructuring from a namespace
 *     (`const { Select } = Base`), re-exporting the whole namespace binding
 *     (`export { Base }`, `export default Base`), computed member access
 *     (`Base["Select"]`), non-null assertions (`Base!.Select`),
 *     `require("nsh/base")` and dynamic `import("nsh/base")`.
 *     Known static-scan limit (pre-existing): a `//` inside a string literal
 *     on the same line as an import (e.g. a `"https://…"` URL before the
 *     import) is treated as a comment by the line comment stripper and can
 *     blind detection for that line; write the import on its own line.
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

const RAW_NAMES = new Set(["Select", "Combobox"]);
const BASE_FROM = `from\\s*["']nsh\\/base["']`;
const IMPORT_NAMED = new RegExp(`\\bimport(\\s+type)?\\s*\\{([^}]*)\\}\\s*${BASE_FROM}`, "g");
const IMPORT_NAMESPACE = new RegExp(`\\bimport(\\s+type)?\\s*\\*\\s*as\\s+([A-Za-z_$][\\w$]*)\\s*${BASE_FROM}`, "g");
const EXPORT_NAMED = new RegExp(`\\bexport(\\s+type)?\\s*\\{([^}]*)\\}\\s*${BASE_FROM}`, "g");
const EXPORT_WILDCARD = new RegExp(`\\bexport(\\s+type)?\\s*\\*\\s*(?:as\\s+[A-Za-z_$][\\w$]*\\s*)?${BASE_FROM}`, "g");

/**
 * Specifiers in an `import { ... }` / `export { ... }` brace list that are
 * runtime references to the raw base primitives. Inline `type`-prefixed
 * specifiers are erased at compile time and skipped; aliases (`Select as X`)
 * resolve to the source name and still count.
 */
function rawSpecifiers(body) {
  const names = [];
  for (const part of body.split(",")) {
    const raw = part.trim();
    if (!raw || /^type\s+/.test(raw)) continue;
    const name = raw.split(/\s+as\s+/)[0].trim();
    if (RAW_NAMES.has(name)) names.push(name);
  }
  return names;
}

/**
 * Blank string and template literal contents (same length, newlines kept, so
 * indices and line numbers stay put) for the namespace member scan only — the
 * import/export regexes must still see `from "nsh/base"`. Double/single-quoted
 * strings stop at an unescaped matching quote or a raw newline; template
 * literals blank their quasi text but keep `${…}` expressions as code (so
 * `` `${Base.Select}` `` still counts as a member access).
 */
function blankStrings(src) {
  const out = src.split("");
  // Stack of contexts: "template" for a template quasi, a number for the brace
  // depth of a `${…}` expression. Empty or numeric top = scanning code.
  const stack = [];
  const blank = (k) => {
    if (src[k] !== "\n") out[k] = " ";
  };
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    const inTemplate = stack.length > 0 && stack[stack.length - 1] === "template";
    if (inTemplate) {
      if (ch === "\\") {
        blank(i);
        if (i + 1 < src.length && src[i + 1] !== "\n") blank(i + 1);
        i += 2;
        continue;
      }
      if (ch === "`") {
        stack.pop();
        i += 1;
        continue;
      }
      if (ch === "$" && src[i + 1] === "{") {
        stack.push(1);
        i += 2;
        continue;
      }
      blank(i);
      i += 1;
      continue;
    }
    // Code mode (top level or inside a `${…}` expression).
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i += 1;
      while (i < src.length) {
        if (src[i] === "\\") {
          blank(i);
          if (i + 1 < src.length && src[i + 1] !== "\n") blank(i + 1);
          i += 2;
          continue;
        }
        if (src[i] === quote) {
          i += 1;
          break;
        }
        if (src[i] === "\n") break;
        blank(i);
        i += 1;
      }
      continue;
    }
    if (ch === "`") {
      stack.push("template");
      i += 1;
      continue;
    }
    if (stack.length > 0) {
      if (ch === "{") stack[stack.length - 1] += 1;
      else if (ch === "}") {
        stack[stack.length - 1] -= 1;
        if (stack[stack.length - 1] === 0) stack.pop();
      }
    }
    i += 1;
  }
  return out.join("");
}

/** Lint one source file. Returns [{file, line, rule, message}]. */
export function lintSource(text, file) {
  const problems = [];
  // The ignore directive is honoured on the raw text (a comment carrying it counts).
  if (IGNORE.test(text)) return problems;
  const code = text.replace(/\/\/[^\n]*/g, (m) => " ".repeat(m.length)).replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  // Named imports: `import type { ... }` is type-only; inline `type Select` is skipped per specifier.
  for (const match of code.matchAll(IMPORT_NAMED)) {
    if (match[1]) continue;
    for (const name of rawSpecifiers(match[2])) {
      problems.push({
        file,
        line: lineAt(text, match.index),
        rule: "standard-select",
        message: `${name} imported from nsh/base; import ${name} from the Solid Glass layer so field padding, caret and popup stay aligned (or add // solid-glass-lint-ignore standard-select)`,
      });
    }
  }
  // Namespace imports: flag each member access NS.Select / NS.Combobox in code
  // (comments stripped; string/template literal contents blanked before the scan).
  for (const match of code.matchAll(IMPORT_NAMESPACE)) {
    if (match[1]) continue;
    const ns = match[2];
    // `import * as NS` ends at the closing quote; scan the rest of the file for member accesses.
    const from = match.index + match[0].length;
    // `(?<![\\w$])` so `$B.Select` (a `$`-leading namespace) starts the boundary;
    // `$` is escaped because it is a regex anchor in a template-built pattern.
    const memberRe = new RegExp(`(?<![\\w$])${ns.split("$").join("\\$")}\\s*(?:\\?\\.|\\.)\\s*(Select|Combobox)\\b`, "g");
    const rest = blankStrings(code.slice(from));
    for (const member of rest.matchAll(memberRe)) {
      const line = lineAt(text, from + member.index);
      problems.push({
        file,
        line,
        rule: "standard-select",
        message: `${ns}.${member[1]} accesses the raw nsh/base ${member[1]}; import ${member[1]} from the Solid Glass layer so field padding, caret and popup stay aligned (or add // solid-glass-lint-ignore standard-select)`,
      });
    }
  }
  // Named / aliased re-exports from nsh/base (type-only forms skipped).
  for (const match of code.matchAll(EXPORT_NAMED)) {
    if (match[1]) continue;
    for (const name of rawSpecifiers(match[2])) {
      problems.push({
        file,
        line: lineAt(text, match.index),
        rule: "standard-select",
        message: `${name} re-exported from nsh/base; re-export it from the Solid Glass layer instead so field padding, caret and popup stay aligned (or add // solid-glass-lint-ignore standard-select)`,
      });
    }
  }
  // Wildcard re-exports (export * / export * as X) re-export the raw primitives.
  for (const match of code.matchAll(EXPORT_WILDCARD)) {
    if (match[1]) continue;
    problems.push({
      file,
      line: lineAt(text, match.index),
      rule: "standard-select",
      message: `nsh/base is wildcard re-exported; re-export only the Solid Glass layer controls instead so field padding, caret and popup stay aligned (or add // solid-glass-lint-ignore standard-select)`,
    });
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
    // type-only imports are erased at compile time
    ["import type { Select } clean", lintSource('import type { Select } from "nsh/base";', "web/App.tsx").length, 0],
    ["import { type Select, Button } clean", lintSource('import { type Select, Button } from "nsh/base";', "web/App.tsx").length, 0],
    ["inline type Select only skips that specifier", lintSource('import { type Select, Select as SGSelect } from "nsh/base";', "web/App.tsx").length, 1],
    // namespace imports
    ["namespace Base.Select flagged", lintSource('import * as Base from "nsh/base";\nconst x = Base.Select;', "web/App.tsx").length, 1],
    ["namespace Base.Combobox flagged", lintSource('import * as Base from "nsh/base";\nexport const picker = Base.Combobox;', "web/App.tsx").length, 1],
    ["namespace optional chain Base?.Select flagged", lintSource('import * as Base from "nsh/base";\nconst x = Base?.Select;', "web/App.tsx").length, 1],
    ["namespace unused clean", lintSource('import * as Base from "nsh/base";\nconst x = Base.Button;', "web/App.tsx").length, 0],
    ["namespace access inside comment clean", lintSource('import * as Base from "nsh/base";\n// Base.Select\nconst x = 1;', "web/App.tsx").length, 0],
    ["namespace access line reported", lintSource('import * as Base from "nsh/base";\n\nconst x = Base.Select;', "web/App.tsx")[0]?.line ?? 0, 3],
    ["namespace import type * as clean", lintSource('import type * as Base from "nsh/base";\nconst t: Base.Select = null as never;', "web/App.tsx").length, 0],
    // named re-exports
    ["export { Select } from nsh/base flagged", lintSource('export { Select } from "nsh/base";', "web/App.tsx").length, 1],
    ["aliased Combobox re-export flagged", lintSource('export { Combobox as Picker } from "nsh/base";', "web/App.tsx").length, 1],
    ["multiline Select re-export flagged", lintSource('export {\n  Button,\n  Select,\n} from "nsh/base";', "web/App.tsx").length, 1],
    ["export type { Select } clean", lintSource('export type { Select } from "nsh/base";', "web/App.tsx").length, 0],
    ["export { type Select } clean", lintSource('export { type Select } from "nsh/base";', "web/App.tsx").length, 0],
    // wildcard re-exports
    ["export * from nsh/base flagged", lintSource('export * from "nsh/base";', "web/App.tsx").length, 1],
    ["export * as NS from nsh/base flagged", lintSource('export * as NS from "nsh/base";', "web/App.tsx").length, 1],
    // opt-out applies to the new edges too
    ["opt-out comment skips namespace use", lintSource('// solid-glass-lint-ignore standard-select\nimport * as Base from "nsh/base";\nconst x = Base.Select;', "web/App.tsx").length, 0],
    ["opt-out comment skips wildcard re-export", lintSource('// solid-glass-lint-ignore standard-select\nexport * from "nsh/base";', "web/App.tsx").length, 0],
    // `$`-leading namespace names and string/template literals
    ["$ namespace $B.Select flagged", lintSource('import * as $B from "nsh/base";\nconst x = $B.Select;', "web/App.tsx").length, 1],
    ["string literal mentioning Base.Select clean", lintSource('import * as Base from "nsh/base";\nexport const HELP = "Avoid Base.Select; use the Solid Glass Select.";\nconst x = Base.Button;', "web/App.tsx").length, 0],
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
