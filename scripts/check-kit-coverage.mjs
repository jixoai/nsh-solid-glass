#!/usr/bin/env node
/**
 * Kit coverage gate: every public component export is reachable from the
 * Components Preview and documented for consumers.
 *
 * Sources of truth:
 *   - `src/sg/kit/*.tsx` (excluding `*.test.tsx` / `*.fixture.tsx`) and
 *     `src/sg/controls.tsx`: every exported const/function/name. New kit
 *     modules (`ai.tsx`, `effects.tsx`, …) are auto-discovered.
 *   - `src/preview/manifest.ts`: the `covers: [...]` literals. A family entry
 *     may cover its parts (CardHeader, TableRow); the gate only demands that
 *     each export appear somewhere in the union.
 *   - `INTEGRATION.md`: the consumer catalog lists every export by name.
 *   - `src/**\/*.test.*` plus `App.test.tsx`: at least one test file names it.
 *
 * Non-visual helpers are allowlisted here, with the reason:
 *   - `formatFixed`  — number formatting used inside NumberFlow, not a component
 *   - `pageSlots`    — pager arithmetic used inside Pagination, not a component
 *   - `glassFieldStyle` — the style recipe behind GlassField, not a component
 * Types and interfaces are not value exports; the parser skips them. A new
 * lowercase export that is not in this list fails loudly, so a helper cannot
 * slip past the catalog unnoticed.
 *
 *   node scripts/check-kit-coverage.mjs              # scan this repo
 *   node scripts/check-kit-coverage.mjs --self-test  # prove the checks fire
 *
 * Exit codes: 0 clean, 1 hits.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");

/** Lowercase exports that are deliberately not components. */
export const ALLOWLIST = new Set(["formatFixed", "pageSlots", "glassFieldStyle"]);

/** The text a failure names, so the fix is obvious. */
const CATALOG_FILE = "src/preview/manifest.ts";
const INTEGRATION_FILE = "INTEGRATION.md";

/** One public export and where it was declared. */
export function parseExports(source, file) {
  const exports = [];
  const lines = source.split(/\r?\n/);
  lines.forEach((line, index) => {
    const lineNo = index + 1;
    const decl = /^\s*export\s+(?:async\s+)?(?:function|const)\s+([A-Za-z_$][\w$]*)/.exec(line);
    if (decl) exports.push({ name: decl[1], file, line: lineNo });
    // A re-export list may span lines; collect the statement from this line
    // until the closing brace.
    const start = /^\s*export\s*\{/.exec(line);
    if (start) {
      let statement = line;
      let cursor = index;
      while (!statement.includes("}") && cursor + 1 < lines.length) {
        cursor += 1;
        statement += `\n${lines[cursor]}`;
      }
      const body = statement.slice(statement.indexOf("{") + 1, statement.lastIndexOf("}"));
      for (const part of body.split(",")) {
        const cleaned = part.trim().replace(/^type\s+/, "");
        if (!cleaned) continue;
        const name = cleaned.split(/\s+as\s+/).pop()?.trim() ?? "";
        if (/^[A-Za-z_$][\w$]*$/.test(name)) exports.push({ name, file, line: lineNo });
      }
    }
  });
  return exports;
}

/** Every `covers: ["A", "B"]` literal in the manifest; the catalog's claims. */
export function parseCatalogCovers(source) {
  const names = new Set();
  const lines = source.split(/\r?\n/);
  lines.forEach((line, index) => {
    const match = /covers:\s*\[([^\]]*)\]/.exec(line);
    if (!match) return;
    for (const quoted of match[1].matchAll(/["']([^"']+)["']/g)) names.add({ name: quoted[1], line: index + 1 });
  });
  return [...names];
}

/** Recursively list test files under src plus App.test.tsx. */
export function testFiles(root) {
  const found = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.test\.(ts|tsx)$/.test(entry.name)) found.push(path);
    }
  };
  walk(join(root, "src"));
  const appTest = join(root, "App.test.tsx");
  try {
    statSync(appTest);
    found.push(appTest);
  } catch {
    // the app test is optional in a fixture-only checkout
  }
  return found;
}

const hasName = (text, name) => new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text);

/**
 * Pure audit over in-memory sources. Returns human-readable problems; an empty
 * array is clean. `exports` is the parsed kit inventory, `covers` the catalog
 * claims, and `tests` the concatenated test text.
 */
export function audit({ exports, covers, integration, tests }) {
  const problems = [];
  const covered = new Set(covers.map((entry) => entry.name));
  const seen = new Map();
  for (const item of exports) {
    if (ALLOWLIST.has(item.name)) continue;
    if (!/^[A-Z]/.test(item.name)) {
      problems.push(`${item.file}:${item.line}: ${item.name} is a non-component export but is not in the gate's allowlist (${[...ALLOWLIST].join(", ")})`);
      continue;
    }
    const prior = seen.get(item.name);
    if (prior) problems.push(`${item.file}:${item.line}: duplicate export ${item.name} (already declared at ${prior.file}:${prior.line})`);
    seen.set(item.name, item);
    if (!covered.has(item.name)) {
      problems.push(`${item.file}:${item.line}: ${item.name} is missing from the preview catalog (add it to a covers: [...] array in ${CATALOG_FILE})`);
    }
    if (!hasName(integration, item.name)) {
      problems.push(`${INTEGRATION_FILE}: ${item.name} is missing from the consumer catalog`);
    }
    if (!hasName(tests, item.name)) {
      problems.push(`${item.file}:${item.line}: ${item.name} is not named in any test file under src/**/*.test.* or App.test.tsx`);
    }
  }
  if (seen.size === 0) problems.push("no public component exports found; the parser or the kit layout changed");
  return problems;
}

/** Locate the kit sources, parse them, and run the audit against the repo. */
export function scan(root = repo) {
  const modules = [];
  const kitDir = join(root, "src/sg/kit");
  for (const entry of readdirSync(kitDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".tsx")) continue;
    if (entry.name.endsWith(".test.tsx") || entry.name.endsWith(".fixture.tsx")) continue;
    modules.push(join(kitDir, entry.name));
  }
  modules.push(join(root, "src/sg/controls.tsx"));
  modules.sort();

  const exports = [];
  for (const path of modules) {
    const file = relative(root, path).split(sep).join("/");
    exports.push(...parseExports(readFileSync(path, "utf8"), file));
  }
  const covers = parseCatalogCovers(readFileSync(join(root, CATALOG_FILE), "utf8"));
  const integration = readFileSync(join(root, INTEGRATION_FILE), "utf8");
  const tests = testFiles(root)
    .map((path) => readFileSync(path, "utf8"))
    .join("\n");
  return { modules, exports, covers, integration, tests };
}

function selfTest() {
  const synthetic = {
    exports: [
      { name: "Button", file: "src/sg/kit/base.tsx", line: 10 },
      { name: "CardHeader", file: "src/sg/kit/base.tsx", line: 20 },
      { name: "formatFixed", file: "src/sg/kit/motion-extras.tsx", line: 5 },
    ],
    covers: [
      { name: "Button", line: 4 },
      { name: "CardHeader", line: 8 },
    ],
    integration: "Catalog: Button, CardHeader.",
    tests: "test('Button', () => {}); test('CardHeader', () => {});",
  };
  const cases = [];
  const complete = audit(synthetic);
  cases.push(["complete fixture passes", complete.length === 0, complete]);

  const missingCatalog = audit({ ...synthetic, covers: [{ name: "Button", line: 4 }] });
  cases.push(["missing catalog entry is caught", missingCatalog.some((p) => p.includes("CardHeader") && p.includes("preview catalog")), missingCatalog]);

  const missingIntegration = audit({ ...synthetic, integration: "Catalog: Button." });
  cases.push(["missing INTEGRATION entry is caught", missingIntegration.some((p) => p.includes("CardHeader") && p.includes(INTEGRATION_FILE)), missingIntegration]);

  const missingTest = audit({ ...synthetic, tests: "test('Button', () => {});" });
  cases.push(["missing test reference is caught", missingTest.some((p) => p.includes("CardHeader") && p.includes("not named")), missingTest]);

  const badHelper = audit({ ...synthetic, exports: [...synthetic.exports, { name: "helper", file: "src/sg/kit/base.tsx", line: 30 }] });
  cases.push(["unlisted lowercase helper is caught", badHelper.some((p) => p.includes("helper") && p.includes("allowlist")), badHelper]);

  const empty = audit({ ...synthetic, exports: [] });
  cases.push(["an empty inventory fails rather than passing vacuously", empty.some((p) => p.includes("no public component exports")), empty]);

  let failed = false;
  for (const [name, ok, detail] of cases) {
    console.log(`${ok ? "ok" : "FAIL"}: ${name}`);
    if (!ok) {
      failed = true;
      for (const problem of detail) console.error(`  ${problem}`);
    }
  }
  if (failed) {
    console.error("kit coverage: self-test failed");
    process.exit(1);
  }
  console.log(`kit coverage: self-test clean (${cases.length} probes)`);
}

if (process.argv.includes("--self-test")) {
  selfTest();
} else if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { modules, exports, covers, integration, tests } = scan();
  const problems = audit({ exports, covers, integration, tests });
  const checked = [...new Map(exports.filter((item) => !ALLOWLIST.has(item.name)).map((item) => [item.name, item])).keys()];
  const covered = new Set(covers.map((entry) => entry.name));
  const documented = checked.filter((name) => hasName(integration, name));
  const tested = checked.filter((name) => hasName(tests, name));
  if (problems.length > 0) {
    for (const problem of problems) console.error(`kit-coverage: ${problem}`);
    console.error(`kit-coverage: ${problems.length} problem(s) across ${modules.length} module(s)`);
    process.exit(1);
  }
  console.log(
    `kit coverage: clean — ${checked.length} public components in ${modules.length} modules; catalog ${checked.filter((name) => covered.has(name)).length}/${checked.length}, INTEGRATION ${documented.length}/${checked.length}, tests ${tested.length}/${checked.length}`,
  );
}
