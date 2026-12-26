#!/usr/bin/env node
/**
 * Lazy loading gate: the demo's page and specimen registries keep their
 * modules behind literal dynamic `import()` calls, and the publish script
 * runs the web boot script.
 *
 * Rules:
 *   (a) `src/pages/registry.tsx` statically imports no page module
 *       (`./Overview`, `./Controls`, …, `./showcase/*`); type-only imports are
 *       erased at compile time and allowed. Every page id in the `pages: [...]`
 *       inventory has a dynamic loader whose literal `import("./…")` reaches
 *       its module.
 *   (b) `src/preview/registry.tsx` statically imports no `./specimens/<group>`
 *       renderer module (only `./specimens/shared` for types); the group table's
 *       entry ids cover the manifest's `PREVIEW_ENTRIES` ids exactly once.
 *   (c) Every dynamic `import(` in either registry has a literal relative
 *       path (`import("./…")`) — a non-literal would defeat the web split.
 *   (d) `scripts/publish-pages.sh` invokes `scripts/web-boot.mjs` after staging
 *       the site; `.github/workflows/ci.yml` runs `scripts/web-boot.mjs
 *       --self-test` and this gate.
 *
 *   node scripts/check-lazy-loading.mjs              # scan this repo
 *   node scripts/check-lazy-loading.mjs --self-test  # prove the rules fire
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

/** Strip // and /* *\/ comments while keeping strings intact. */
function stripComments(text) {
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

/** Rule (c): every dynamic `import(` carries a literal relative path. */
export function dynamicImports(source, file) {
  const code = stripComments(source);
  const hits = [];
  for (const match of code.matchAll(/\bimport\s*\(/g)) {
    const rest = code.slice(match.index + match[0].length);
    if (!/^\s*["']\.\.?\//.test(rest)) {
      hits.push({ rule: "non-literal-import", line: lineOf(code, match.index), message: "dynamic import must use a literal relative path (import(\"./Module\"))" });
    }
  }
  for (const match of code.matchAll(/\bimport\s*\(\s*`[^`]*\$\{/g)) {
    hits.push({ rule: "template-import", line: lineOf(code, match.index), message: "dynamic import with a template or interpolation defeats the web split" });
  }
  return hits;
}

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) if (text[i] === "\n") line += 1;
  return line;
}

/** Static (non-type) import specifiers that match a predicate. Type-only
 * imports (`import type {...}` and every specifier marked `type`) are erased
 * and allowed. */
function staticValueImports(text, predicate) {
  const code = stripComments(text);
  const hits = [];
  const statement = /\bimport\s+(?!\()([^;]*?\bfrom\s+)?["']([^"']+)["']/g;
  for (const match of code.matchAll(statement)) {
    const clause = match[1] ?? "";
    const specifier = match[2];
    if (!predicate(specifier)) continue;
    if (/^\s*type\b/.test(clause)) continue; // import type { X } from "..." / import type X from "..."
    hits.push({ specifier, line: lineOf(code, match.index) });
  }
  return hits;
}

/** Rule (a)+(c): the page registry. */
export function pageRegistryProblems(source) {
  const problems = [];
  const value = staticValueImports(source, (spec) => /^\.\/(?:[A-Z][A-Za-z0-9-]*|showcase\/[A-Za-z0-9-]+)$/.test(spec));
  for (const hit of value) {
    problems.push({ rule: "static-page-import", line: hit.line, message: `static page import "${hit.specifier}"; load it with import(\"./…\") in a loader` });
  }
  // The page ids in the `pages: [...]` inventory.
  const code = stripComments(source);
  const start = code.indexOf("export const pages");
  const end = start >= 0 ? code.indexOf("\n];", start) : -1;
  if (start < 0 || end < 0) {
    problems.push({ rule: "pages-inventory", line: 1, message: "src/pages/registry.tsx: missing the exported pages inventory" });
    return problems;
  }
  const inventory = code.slice(start, end);
  const ids = [...inventory.matchAll(/\bpage\(\s*"([^"]+)"/g)].map((m) => m[1]);
  // The resource table: `<id>: pageResource(() => import("./Module")…`.
  const resourceStart = code.indexOf("const resources");
  const resourceEnd = resourceStart >= 0 ? code.indexOf("\n};", resourceStart) : -1;
  const resourceBlock = resourceStart >= 0 && resourceEnd >= 0 ? code.slice(resourceStart, resourceEnd) : "";
  for (const id of ids) {
    const key = /^[A-Za-z_$][\w$]*$/.test(id) ? `\\b${id}\\s*:` : `["']${id}["']\\s*:`;
    const entry = new RegExp(`${key}[^\\n]*pageResource\\(`, "m");
    const lineMatch = new RegExp(`${key}([^\\n]*)`).exec(resourceBlock);
    if (!entry.test(resourceBlock) || !lineMatch || !/import\(\s*["']\.\.?\//.test(lineMatch[1])) {
      problems.push({ rule: "page-loader", line: 1, message: `page "${id}" has no dynamic import loader` });
    }
  }
  for (const id of ["preloadPage", "lazyView"]) {
    if (!new RegExp(`\\b${id}\\b`).test(code)) problems.push({ rule: "page-preload", line: 1, message: `src/pages/registry.tsx: missing ${id}` });
  }
  for (const problem of dynamicImports(source, "src/pages/registry.tsx")) problems.push(problem);
  return problems;
}

/** The manifest's entry ids, parsed from `defineEntry({ id: "X"` and
 * `catalogEntry({ id: "X"` blocks in `src/preview/manifest.ts`. */
export function manifestEntryIds(manifestSource) {
  const code = stripComments(manifestSource);
  const block = code.slice(code.indexOf("export const PREVIEW_ENTRIES"));
  const ids = [...block.matchAll(/(?:defineEntry|catalogEntry)\(\{\s*\n?\s*id:\s*"([^"]+)"/g)].map((m) => m[1]);
  return ids;
}

/** Rule (b)+(c): the preview registry. */
export function previewRegistryProblems(source, manifestSource) {
  const problems = [];
  const value = staticValueImports(source, (spec) => /^\.\/specimens\/(?!shared$)[A-Za-z0-9_-]+$/.test(spec));
  for (const hit of value) {
    problems.push({ rule: "static-specimen-import", line: hit.line, message: `static specimen import "${hit.specifier}"; load the group with import(\"./specimens/…\")` });
  }
  // The group table ids.
  const code = stripComments(source);
  const tableStart = code.indexOf("export const PREVIEW_RENDERER_GROUPS");
  const tableEnd = tableStart >= 0 ? code.indexOf("\n];", tableStart) : -1;
  if (tableStart < 0 || tableEnd < 0) {
    problems.push({ rule: "group-table", line: 1, message: "src/preview/registry.tsx: missing PREVIEW_RENDERER_GROUPS" });
    return problems;
  }
  const table = code.slice(tableStart, tableEnd);
  const seen = new Map();
  // Each entry is `{ name: "...", ids: [...], load: () => import("./specimens/x").then(...) }`.
  // Split on the entry boundaries so a missing or non-literal load cannot
  // borrow the next entry's import.
  const entries = table.split(/\},\s*\{/).map((part) => (part.startsWith("{") ? part : `{${part}`));
  for (const entry of entries) {
    const name = /name:\s*"([^"]+)"/.exec(entry)?.[1];
    if (!name) continue;
    const idsBlock = /ids:\s*\[([\s\S]*?)\]/.exec(entry)?.[1] ?? "";
    for (const id of [...idsBlock.matchAll(/"([^"]+)"/g)].map((m) => m[1])) {
      seen.set(id, (seen.get(id) ?? 0) + 1);
    }
    if (!/load:\s*\(\)\s*=>\s*import\(\s*["']\.\/specimens\/[A-Za-z0-9_-]+["']\s*(?:\.then\([^)]*\))?\s*\)/.test(entry)) {
      problems.push({ rule: "group-loader", line: lineOf(code, tableStart), message: `group "${name}" has no literal dynamic specimen import loader` });
    }
  }
  const manifestIds = manifestEntryIds(manifestSource);
  for (const id of manifestIds) {
    const count = seen.get(id) ?? 0;
    if (count === 0) problems.push({ rule: "group-coverage", line: 1, message: `manifest entry "${id}" is not in any preview renderer group` });
    if (count > 1) problems.push({ rule: "group-duplicate", line: 1, message: `manifest entry "${id}" appears in ${count} preview renderer groups; it must appear in exactly one` });
  }
  const manifestSet = new Set(manifestIds);
  for (const [id] of seen) {
    if (!manifestSet.has(id)) problems.push({ rule: "group-extra", line: 1, message: `preview renderer group id "${id}" is not a manifest entry` });
  }
  for (const id of ["previewRenderers", "rendererFor", "preloadSpecimen", "preloadSpecimenGroup"]) {
    if (!new RegExp(`\\b${id}\\b`).test(code)) problems.push({ rule: "preview-exports", line: 1, message: `src/preview/registry.tsx: missing ${id}` });
  }
  for (const problem of dynamicImports(source, "src/preview/registry.tsx")) problems.push(problem);
  return problems;
}

/** Rule (d): publish script and CI wire the boot script. */
export function publishProblems(publishScript, ciYaml) {
  const problems = [];
  const publish = stripShellComments(publishScript);
  if (!/\bnode\s+[^\n]*scripts\/web-boot\.mjs|\$\{?root\}?\/scripts\/web-boot\.mjs|\$root\/scripts\/web-boot\.mjs/.test(publish)) {
    problems.push({ rule: "publish-web-boot", line: 1, message: "scripts/publish-pages.sh must invoke scripts/web-boot.mjs on the staged site" });
  }
  if (!/web-boot\.mjs/.test(ciYaml) || !/web-boot\.mjs\s+--self-test/.test(ciYaml)) {
    problems.push({ rule: "ci-web-boot", line: 1, message: ".github/workflows/ci.yml must run node scripts/web-boot.mjs --self-test" });
  }
  if (!/check-lazy-loading\.mjs/.test(ciYaml)) {
    problems.push({ rule: "ci-gate", line: 1, message: ".github/workflows/ci.yml must run node scripts/check-lazy-loading.mjs" });
  }
  return problems;
}

function stripShellComments(text) {
  return text
    .split(/\r?\n/)
    .map((line) => {
      const hash = line.search(/(^|\s)#/);
      return hash >= 0 ? line.slice(0, hash) : line;
    })
    .join("\n");
}

function selfTest() {
  let failed = 0;
  let total = 0;
  const check = (name, condition, detail = "") => {
    total += 1;
    if (condition) console.log(`ok   ${name}`);
    else {
      console.error(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
      failed += 1;
    }
  };
  const goodPages = `
import type { IconName } from "../sg/Icon";
import { createLazyResource, lazyView } from "../lazy";
const resources = {
  preview: pageResource(() => import("./ComponentsPreview").then((m) => m.ComponentsPreviewPage)),
  overview: pageResource(() => import("./Overview").then((m) => m.Overview)),
  store: pageResource(() => import("./showcase/Store").then((m) => m.StorePage)),
};
export const pages = [
  page("preview", "a", "b", "c", "blocks", resources.preview),
  page("overview", "a", "b", "c", "blocks", resources.overview),
  page("store", "a", "b", "c", "blocks", resources.store),
];
export function preloadPage(id: string) { return resources[id]?.preload(); }
const lazyViewUsed = lazyView;
`;
  check("good page registry passes", pageRegistryProblems(goodPages).length === 0);
  check(
    "static page import is caught",
    pageRegistryProblems(`${goodPages}\nimport { Overview } from "./Overview";`).some((p) => p.rule === "static-page-import"),
  );
  check(
    "static showcase page import is caught",
    pageRegistryProblems(`${goodPages}\nimport { StorePage } from "./showcase/Store";`).some((p) => p.rule === "static-page-import"),
  );
  check(
    "type-only page import is allowed",
    pageRegistryProblems(`${goodPages}\nimport type { Overview } from "./Overview";`).length === 0,
  );
  check(
    "missing page loader is caught",
    pageRegistryProblems(goodPages.replace('  page("store", "a", "b", "c", "blocks", resources.store),\n', '  page("store", "a", "b", "c", "blocks", resources.store),\n  page("extra", "a", "b", "c", "blocks", resources.extra),\n')).some((p) => p.rule === "page-loader"),
  );
  check(
    "non-literal dynamic import is caught",
    pageRegistryProblems(goodPages.replace('import("./Overview")', 'import(path)')).some((p) => p.rule === "non-literal-import"),
  );
  check(
    "template dynamic import is caught",
    pageRegistryProblems(goodPages.replace('import("./Overview")', "import(`./${page}`)")).some((p) => p.rule === "template-import"),
  );

  const manifest = `
export const PREVIEW_ENTRIES: readonly PreviewEntry[] = [
  defineEntry({ id: "Button", category: "action" }),
  catalogEntry({ id: "Card", category: "display" }),
];
`;
  const goodPreview = `
import type { PreviewRenderer } from "./specimens/shared";
import { createLazyResource, lazyComponent } from "../lazy";
export const PREVIEW_RENDERER_GROUPS = [
  { name: "actions", ids: ["Button"], load: () => import("./specimens/actions").then((m) => m.actionRenderers) },
  { name: "display", ids: ["Card"], load: () => import("./specimens/display").then((m) => m.displayRenderers) },
];
export const previewRenderers = {};
export function rendererFor(id: string) { return previewRenderers[id]; }
export function preloadSpecimen(id: string) {}
export function preloadSpecimenGroup(name: string) {}
const lazyComponentUsed = lazyComponent;
`;
  check("good preview registry passes", previewRegistryProblems(goodPreview, manifest).length === 0);
  check(
    "static specimen import is caught",
    previewRegistryProblems(`${goodPreview}\nimport { actionRenderers } from "./specimens/actions";`, manifest).some((p) => p.rule === "static-specimen-import"),
  );
  check(
    "types-only shared specimen import is allowed",
    previewRegistryProblems(goodPreview, manifest).length === 0 && !staticValueImports(goodPreview, (s) => s === "./specimens/shared").length,
  );
  check(
    "manifest entry missing from the group table is caught",
    previewRegistryProblems(goodPreview, manifest.replace('catalogEntry({ id: "Card"', 'catalogEntry({ id: "Table"')).some((p) => p.rule === "group-coverage"),
  );
  check(
    "duplicate group id is caught",
    previewRegistryProblems(goodPreview.replace('ids: ["Card"]', 'ids: ["Card", "Button"]'), manifest).some((p) => p.rule === "group-duplicate"),
  );
  check(
    "extra group id is caught",
    previewRegistryProblems(goodPreview.replace('ids: ["Card"]', 'ids: ["Card", "Ghost"]'), manifest).some((p) => p.rule === "group-extra"),
  );
  check(
    "non-literal specimen import is caught",
    previewRegistryProblems(goodPreview.replace('import("./specimens/display")', "import(group)"), manifest).some((p) => p.rule === "non-literal-import"),
  );

  const goodPublish = 'node "$root/scripts/web-boot.mjs" "$wt" || die "web-boot failed"';
  const goodCi = "run: node scripts/web-boot.mjs --self-test\nrun: node scripts/check-lazy-loading.mjs";
  check("publish + CI good passes", publishProblems(goodPublish, goodCi).length === 0);
  check(
    "publish script missing web-boot is caught",
    publishProblems("echo staged", goodCi).some((p) => p.rule === "publish-web-boot"),
  );
  check(
    "commented-out web-boot call is caught",
    publishProblems("# node scripts/web-boot.mjs \"$wt\"", goodCi).some((p) => p.rule === "publish-web-boot"),
  );
  check(
    "CI missing the web-boot self-test is caught",
    publishProblems(goodPublish, "run: node scripts/check-lazy-loading.mjs").some((p) => p.rule === "ci-web-boot"),
  );
  check(
    "CI missing the lazy gate is caught",
    publishProblems(goodPublish, "run: node scripts/web-boot.mjs --self-test").some((p) => p.rule === "ci-gate"),
  );
  if (failed > 0) {
    console.error(`lazy loading self-test: ${failed} failure(s)`);
    return 1;
  }
  console.log(`lazy loading self-test: ${total} checks passed`);
  return 0;
}

if (process.argv.includes("--self-test")) process.exit(selfTest());
if (process.argv.includes("--help")) {
  console.log("usage: node scripts/check-lazy-loading.mjs [--self-test]");
  process.exit(0);
}

let repo;
try {
  repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
} catch {
  console.error("lazy loading: not a git repository");
  process.exit(2);
}
const read = (rel) => {
  const path = resolve(repo, rel);
  return existsSync(path) ? readFileSync(path, "utf8") : "";
};
const problems = [
  ...pageRegistryProblems(read("src/pages/registry.tsx")).map((p) => ({ file: "src/pages/registry.tsx", ...p })),
  ...previewRegistryProblems(read("src/preview/registry.tsx"), read("src/preview/manifest.ts")).map((p) => ({ file: "src/preview/registry.tsx", ...p })),
  ...publishProblems(read("scripts/publish-pages.sh"), read(".github/workflows/ci.yml")).map((p) => ({ file: "scripts", ...p })),
];
if (problems.length > 0) {
  for (const problem of problems) console.error(`${problem.file}:${problem.line}: [lazy-loading] ${problem.message}`);
  console.error(`lazy loading: ${problems.length} hit(s)`);
  process.exit(1);
}
console.log("lazy loading: clean — page and specimen registries import only via literal dynamic imports, the group table covers the manifest, publish runs the boot script");
process.exit(0);
