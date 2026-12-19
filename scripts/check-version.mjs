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

function selfTest() {
  const good = {
    source: 'export const SG_VERSION = "1.3.0";\nexport const SG_RELEASE = `sg-v${SG_VERSION}`;\nexport const SG_RELEASES_URL = "https://example.test/releases";',
    manifestVersion: "1.3.0",
    indexSource: 'export * from "./version";',
    appShell: 'import { SG_VERSION } from "../sg/version"; t("brand.version", { version: SG_VERSION })',
    nativeShell: 'import { SG_VERSION } from "../sg/version"; t("brand.version", { version: SG_VERSION })',
  };
  const cases = [
    ["valid fixture", versionProblems(good).length, 0],
    ["manifest mismatch", versionProblems({ ...good, manifestVersion: "0.1.0" }).length > 0, true],
    ["missing shell usage", versionProblems({ ...good, appShell: "Chip" }).length > 0, true],
    ["bad release tag", versionProblems({ ...good, source: good.source.replace("sg-v${SG_VERSION}", "v-${SG_VERSION}") }).length > 0, true],
    ["barrel missing export", versionProblems({ ...good, indexSource: "" }).length > 0, true],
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
if (problems.length > 0) {
  for (const problem of problems) console.error(`version: ${problem}`);
  process.exit(1);
}
const version = /export const SG_VERSION = "([^"]+)"/.exec(read("src/sg/version.ts"))?.[1];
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
