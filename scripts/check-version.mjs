#!/usr/bin/env node
/**
 * Version gate: the Solid Glass release version is one source of truth, the
 * app manifest carries it, and both demo shells show it beside the runtime.
 *
 * Rules:
 *   (a) `src/sg/version.ts` declares `SG_VERSION` as semver, `SG_RELEASE` as
 *       `sg-v<SG_VERSION>`, and an https releases URL.
 *   (b) `nsh.json` `version` equals `SG_VERSION`.
 *   (c) `src/sg/index.ts` exports `./version`.
 *   (d) `src/shell/AppShell.tsx` and `src/shell/NativeShellDemo.tsx` import
 *       `SG_VERSION` and render `brand.version` (the visible own-version chip).
 *   (e) Current-release doc claims name `sg-v<SG_VERSION>`: `AGENTS.md` and
 *       `INTEGRATION.md` "current tag / current pin / SG_VERSION and nsh.json"
 *       claims, and every `sg-vX.Y.Z` token in the 12 `README*.md` is the
 *       current tag (READMEs carry no historical tags; a migration note lives
 *       in INTEGRATION.md). Known boundary: the patterns are literal, line-
 *       level and backticked — a wrapped, unquoted, or reworded current claim
 *       outside these forms is not detected.
 *
 *   node scripts/check-version.mjs              # scan this repo
 *   node scripts/check-version.mjs --self-test  # prove the rules fire
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/** Problems for the version source, manifest, barrel and shells. */
export function versionProblems({ source, manifestVersion, indexSource, appShell, nativeShell }) {
  const problems = [];
  const version = /export const SG_VERSION = "([^"]+)";/.exec(source)?.[1];
  const release = /export const SG_RELEASE = `([^`]+)`;/.exec(source)?.[1]
    ?? /export const SG_RELEASE = "([^"]+)";/.exec(source)?.[1];
  const url = /export const SG_RELEASES_URL = "([^"]+)";/.exec(source)?.[1];
  if (!version) problems.push("src/sg/version.ts: missing SG_VERSION");
  else if (!SEMVER.test(version)) problems.push(`src/sg/version.ts: SG_VERSION is not semver (${version})`);
  if (!release) problems.push("src/sg/version.ts: missing SG_RELEASE");
  else if (version && release.replace(/\$\{SG_VERSION\}/g, version) !== `sg-v${version}`) problems.push(`src/sg/version.ts: SG_RELEASE ${release} should be sg-v${version}`);
  if (!url) problems.push("src/sg/version.ts: missing SG_RELEASES_URL");
  else if (!url.startsWith("https://")) problems.push("src/sg/version.ts: SG_RELEASES_URL must be https");
  if (version && manifestVersion !== version) {
    problems.push(`nsh.json: version ${manifestVersion ?? "(missing)"} must equal SG_VERSION ${version}`);
  }
  if (!/export \* from "\.\/version";/.test(indexSource)) {
    problems.push("src/sg/index.ts: must export ./version");
  }
  for (const [name, shell] of [["src/shell/AppShell.tsx", appShell], ["src/shell/NativeShellDemo.tsx", nativeShell]]) {
    if (!/\bSG_VERSION\b/.test(shell)) problems.push(`${name}: must import/use SG_VERSION`);
    if (!/brand\.version/.test(shell)) problems.push(`${name}: must render the brand.version chip`);
  }
  return problems;
}

/** Current-release claims in AGENTS/INTEGRATION and sg-v tokens in READMEs. */
const CURRENT_CLAIMS = [
  ["currently version/tag", /currently `v(\d+\.\d+\.\d+)` \/ tag `sg-v(\d+\.\d+\.\d+)`/g],
  ["SG_VERSION and nsh.json", /`SG_VERSION` and `nsh\.json` are `sg-v(\d+\.\d+\.\d+)`/g],
  ["is the current pin", /`sg-v(\d+\.\d+\.\d+)` is the current pin/g],
  ["the current pin is", /the current pin is `sg-v(\d+\.\d+\.\d+)`/g],
  ["is current", /`sg-v(\d+\.\d+\.\d+)` is current \(/g],
  ["Consumers pin the current tag", /Consumers pin the current tag \(`sg-v(\d+\.\d+\.\d+)`/g],
  ["Current in", /Current in `sg-v(\d+\.\d+\.\d+)`/g],
];

/** Current-version doc claims must name `sg-v<SG_VERSION>`. */
export function docVersionProblems({ version, docs }) {
  const problems = [];
  const current = `sg-v${version}`;
  for (const [name, source] of Object.entries(docs)) {
    if (/^README/i.test(name)) {
      const lines = source.split("\n");
      for (let i = 0; i < lines.length; i++) {
        for (const match of lines[i].matchAll(/sg-v(\d+\.\d+\.\d+)/g)) {
          if (match[0] !== current) problems.push(`${name}:${i + 1}: release token ${match[0]} should be ${current}`);
        }
      }
      continue;
    }
    if (name === "AGENTS.md" || name === "INTEGRATION.md") {
      for (const [label, pattern] of CURRENT_CLAIMS) {
        pattern.lastIndex = 0;
        for (const match of source.matchAll(pattern)) {
          for (const tag of match.slice(1)) {
            if (tag && `sg-v${tag}` !== current) problems.push(`${name}: ${label} names sg-v${tag}, expected ${current}`);
          }
        }
      }
    }
  }
  return problems;
}

function selfTest() {
  const good = {
    source: 'export const SG_VERSION = "1.3.0";\nexport const SG_RELEASE = `sg-v${SG_VERSION}`;\nexport const SG_RELEASES_URL = "https://example.test/releases";',
    manifestVersion: "1.3.0",
    indexSource: 'export * from "./version";',
    appShell: 'import { SG_VERSION } from "../sg/version"; t("brand.version", { version: SG_VERSION })',
    nativeShell: 'import { SG_VERSION } from "../sg/version"; t("brand.version", { version: SG_VERSION })',
  };
  const docsGood = {
    "AGENTS.md": "Consumers pin the current tag (`sg-v1.3.0`, additive minor on top of `sg-v1.2.0`).\nThe shells show the current release (`Solid Glass v<SG_VERSION>`, currently `v1.3.0` / tag `sg-v1.3.0`).\n`SG_VERSION` and `nsh.json` are `sg-v1.3.0`.",
    "INTEGRATION.md": "`sg-v1.3.0` is the current pin: on top of `sg-v1.2.0`.\nThe current pin is `sg-v1.3.0`.\n`sg-v1.3.0` is current (additive minor on top of `sg-v1.2.0`).",
    "README.md": "release `sg-v1.3.0` · MIT\nPin as a submodule at `sg-v1.3.0` and import.",
  };
  const docsCases = [
    ["good docs", docVersionProblems({ version: "1.3.0", docs: docsGood }).length, 0],
    ["stale currently claim", docVersionProblems({ version: "1.4.0", docs: docsGood }).length > 0, true],
    ["stale SG_VERSION claim", docVersionProblems({ version: "1.3.0", docs: { ...docsGood, "AGENTS.md": docsGood["AGENTS.md"].replace("are `sg-v1.3.0`", "are `sg-v1.2.0`") } }).length > 0, true],
    ["stale current pin claim", docVersionProblems({ version: "1.3.0", docs: { ...docsGood, "INTEGRATION.md": "`sg-v1.2.0` is the current pin: additive minor." } }).length > 0, true],
    ["stale README token", docVersionProblems({ version: "1.3.0", docs: { ...docsGood, "README.md": "release `sg-v1.2.0`" } }).length > 0, true],
    ["stale Current in claim", docVersionProblems({ version: "1.3.0", docs: { ...docsGood, "AGENTS.md": docsGood["AGENTS.md"] + "\nCurrent in `sg-v1.2.0`." } }).length > 0, true],
  ];
  const cases = [
    ["valid fixture", versionProblems(good).length, 0],
    ["manifest mismatch", versionProblems({ ...good, manifestVersion: "0.1.0" }).length > 0, true],
    ["missing shell usage", versionProblems({ ...good, appShell: "Chip" }).length > 0, true],
    ["bad release tag", versionProblems({ ...good, source: good.source.replace("sg-v${SG_VERSION}", "v-${SG_VERSION}") }).length > 0, true],
    ["barrel missing export", versionProblems({ ...good, indexSource: "" }).length > 0, true],
    ...docsCases,
  ];
  for (const [name, got, expected] of cases) {
    if (got !== expected) {
      console.error(`FAIL ${name}: expected ${expected}, got ${got}`);
      process.exit(1);
    }
    console.log(`ok   ${name}`);
  }
  console.log(`version self-test: ${cases.length} checks passed`);
  process.exit(0);
}

if (process.argv.includes("--self-test")) selfTest();
if (process.argv.includes("--help")) {
  console.log("usage: node scripts/check-version.mjs [--self-test]");
  process.exit(0);
}

let repo;
try {
  repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
} catch {
  console.error("version: not a git repository");
  process.exit(2);
}
const read = (rel) => {
  const path = resolve(repo, rel);
  return existsSync(path) ? readFileSync(path, "utf8") : "";
};
let manifestVersion;
try {
  manifestVersion = JSON.parse(read("nsh.json")).version;
} catch (error) {
  console.error(`version: nsh.json: ${error.message}`);
  process.exit(1);
}
const problems = versionProblems({
  source: read("src/sg/version.ts"),
  manifestVersion,
  indexSource: read("src/sg/index.ts"),
  appShell: read("src/shell/AppShell.tsx"),
  nativeShell: read("src/shell/NativeShellDemo.tsx"),
});
const version = /export const SG_VERSION = "([^"]+)"/.exec(read("src/sg/version.ts"))?.[1];
if (version) {
  const docs = { "AGENTS.md": read("AGENTS.md"), "INTEGRATION.md": read("INTEGRATION.md") };
  for (const rel of ["README.md", "README.zh-CN.md", "README.zh-TW.md", "README.ja.md", "README.ko.md", "README.de.md", "README.fr.md", "README.es.md", "README.it.md", "README.pt-BR.md", "README.ru.md", "README.ar.md"]) {
    docs[rel] = read(rel);
  }
  problems.push(...docVersionProblems({ version, docs }));
}
if (problems.length > 0) {
  for (const problem of problems) console.error(`version: ${problem}`);
  process.exit(1);
}
const candidates = [process.env.NSH_BIN, process.env.HOME ? `${process.env.HOME}/.local/bin/nsh` : "", "nsh"].filter(Boolean);
let runtime = null;
for (const bin of candidates) {
  try {
    runtime = execFileSync(bin, ["--version"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
    break;
  } catch (error) {
    if (error && error.code === "ENOENT") continue;
    console.error(`version: ${bin} --version failed: ${error?.message ?? error}`);
    process.exit(1);
  }
}
if (!runtime) {
  console.error("version: nsh not found (set NSH_BIN or put nsh on PATH)");
  process.exit(1);
}
console.log(`version: clean — Solid Glass sg-v${version} (nsh.json agrees), shells show it; runtime ${runtime}`);
process.exit(0);
