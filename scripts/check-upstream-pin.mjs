#!/usr/bin/env node
/**
 * Verifies the pinned upstream Solid Glass source and the local theme copy.
 *
 *   node scripts/check-upstream-pin.mjs --check
 *       Fetch deeplethe/solid-glass at the lock's commit, verify SHA-256 and
 *       git blob SHA, then compare :root/.dark/@theme custom properties with
 *       theme/solid-glass.json. Reports the latest upstream main too
 *       (informational). Exit 0 on parity, 1 on drift, 2 on fetch/config errors.
 *
 *   node scripts/check-upstream-pin.mjs --local
 *       Offline sanity: lock shape and token counts. Values are not compared.
 *
 *   node scripts/check-upstream-pin.mjs --update <ref>
 *       Fetch <ref> (commit, branch or tag), rewrite theme/solid-glass.lock.json
 *       (commit, date, blob SHA, SHA-256, bytes, lines, token counts) and print
 *       the theme drift hints for review. Does not edit theme/solid-glass.json.
 *
 * Node stdlib only. Needs network for --check and --update.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LOCK_PATH = join(ROOT, "theme/solid-glass.lock.json");
const THEME_PATH = join(ROOT, "theme/solid-glass.json");
const REPO = "deeplethe/solid-glass";
const SOURCE_PATH = "src/solid-glass.css";
const RAW = (ref) => `https://raw.githubusercontent.com/${REPO}/${ref}/${SOURCE_PATH}`;
const API = (path) => `https://api.github.com/repos/${REPO}/${path}`;
const TIMEOUT_MS = 30000;

const args = process.argv.slice(2);
const mode = args[0] ?? "--check";

function usage(exitCode = 0) {
  const text = `Usage: node scripts/check-upstream-pin.mjs [--check | --local | --update <ref>]

  --check        verify the pinned commit's CSS and theme token parity (network)
  --local        offline lock/token-count sanity (no network)
  --update <ref> rewrite the lock from <ref>; theme is reconciled by hand
`;
  if (exitCode === 0) process.stdout.write(text);
  else process.stderr.write(text);
  process.exit(exitCode);
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`cannot read ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function gitBlobSha(buffer) {
  return createHash("sha1").update(Buffer.concat([Buffer.from(`blob ${buffer.length}\0`), buffer])).digest("hex");
}

async function fetchBytes(url, { attempts = 2, timeoutMs = TIMEOUT_MS } = {}) {
  let last;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": "nsh-solid-glass-upstream-pin" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (error) {
      last = error;
      if (error instanceof Error && error.message.includes("HTTP ")) break;
    }
  }
  throw last;
}

async function fetchJson(url) {
  let last;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          accept: "application/vnd.github+json",
          "user-agent": "nsh-solid-glass-upstream-pin",
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
      return res.json();
    } catch (error) {
      last = error;
      if (error instanceof Error && error.message.includes("HTTP ")) break;
    }
  }
  throw last;
}

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/**
 * The pinned file's bytes. raw.githubusercontent.com is the primary source;
 * the contents API is the fallback when the raw host is unreachable.
 */
async function fetchUpstreamCss(ref) {
  try {
    // One short attempt: a blocked raw host should not delay the API fallback.
    return await fetchBytes(RAW(ref), { attempts: 1, timeoutMs: 15000 });
  } catch (rawError) {
    try {
      const data = await fetchJson(API(`contents/${SOURCE_PATH}?ref=${encodeURIComponent(ref)}`));
      if (!data || data.encoding !== "base64" || typeof data.content !== "string") {
        throw new Error("contents API returned no base64 content");
      }
      return Buffer.from(data.content.replace(/\n/g, ""), "base64");
    } catch (apiError) {
      const rawMessage = rawError instanceof Error ? rawError.message : String(rawError);
      const apiMessage = apiError instanceof Error ? apiError.message : String(apiError);
      throw new Error(`raw fetch failed (${rawMessage}); contents API failed (${apiMessage})`);
    }
  }
}

/** Top-level blocks only, so a :root or .dark inside @media is ignored. */
function topLevelBlocks(input) {
  const css = stripComments(input);
  const blocks = [];
  let start = 0;
  for (let i = 0; i < css.length; i += 1) {
    const c = css[i];
    if (c === ";") {
      start = i + 1;
      continue;
    }
    if (c !== "{") continue;
    let depth = 1;
    let j = i + 1;
    for (; j < css.length && depth > 0; j += 1) {
      if (css[j] === "{") depth += 1;
      else if (css[j] === "}") depth -= 1;
    }
    const selector = css.slice(start, i).trim();
    blocks.push({ selector, body: css.slice(i + 1, j - 1) });
    i = j - 1;
    start = j;
    while (start < css.length && /\s/.test(css[start])) start += 1;
  }
  return blocks;
}

function blockByName(css, selector) {
  const block = topLevelBlocks(css).find((candidate) => candidate.selector === selector);
  if (!block) throw new Error(`upstream CSS has no top-level ${selector} block`);
  return block;
}

function parseDeclarations(body) {
  const props = {};
  for (const match of body.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    props[match[1]] = match[2].trim().replace(/\s+/g, " ");
  }
  return props;
}

function normalize(value) {
  return String(value).trim().replace(/\s+/g, " ");
}

function resolveValue(value, lookup, label, seen = new Set()) {
  const match = /^var\(--([a-z0-9-]+)\)$/i.exec(normalize(value));
  if (!match) return normalize(value);
  const name = match[1];
  if (seen.has(name)) throw new Error(`var() cycle at --${name} in ${label}`);
  seen.add(name);
  const next = lookup(name);
  if (next === undefined) throw new Error(`unresolved var(--${name}) in ${label}`);
  return resolveValue(next, lookup, label, seen);
}

function pxOf(value) {
  const text = normalize(value);
  const px = /^(-?\d+(?:\.\d+)?)px$/i.exec(text);
  if (px) return Number(px[1]);
  const rem = /^(-?\d+(?:\.\d+)?)rem$/i.exec(text);
  if (rem) return Number(rem[1]) * 16;
  return null;
}

function requireString(lock, key) {
  if (typeof lock[key] !== "string" || lock[key].length === 0) {
    throw new Error(`theme/solid-glass.lock.json: "${key}" must be a non-empty string`);
  }
}

function requireNumber(lock, key) {
  if (typeof lock[key] !== "number" || !Number.isFinite(lock[key])) {
    throw new Error(`theme/solid-glass.lock.json: "${key}" must be a number`);
  }
}

function validateLock(lock) {
  for (const key of ["repo", "commit", "commitDate", "path", "blobSha", "sha256", "license", "licensePath", "notice", "generatedAt"]) {
    requireString(lock, key);
  }
  requireNumber(lock, "bytes");
  requireNumber(lock, "lines");
  if (!/^[0-9a-f]{40}$/i.test(lock.commit)) throw new Error("theme/solid-glass.lock.json: commit is not a 40-char sha");
  if (!/^[0-9a-f]{40}$/i.test(lock.blobSha)) throw new Error("theme/solid-glass.lock.json: blobSha is not a 40-char sha");
  if (!/^[0-9a-f]{64}$/i.test(lock.sha256)) throw new Error("theme/solid-glass.lock.json: sha256 is not a 64-char hash");
  if (!lock.tokenCounts || typeof lock.tokenCounts !== "object") {
    throw new Error('theme/solid-glass.lock.json: "tokenCounts" is missing');
  }
  for (const key of ["light", "dark", "theme"]) {
    if (typeof lock.tokenCounts[key] !== "number") {
      throw new Error(`theme/solid-glass.lock.json: tokenCounts.${key} must be a number`);
    }
  }
  if (lock.derived !== undefined) {
    if (!lock.derived || typeof lock.derived !== "object" || Array.isArray(lock.derived)) {
      throw new Error('theme/solid-glass.lock.json: "derived" must be an object');
    }
    for (const [name, entry] of Object.entries(lock.derived)) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        throw new Error(`theme/solid-glass.lock.json: derived.${name} must be an object`);
      }
      for (const scheme of ["light", "dark"]) {
        if (entry[scheme] !== undefined && typeof entry[scheme] !== "string") {
          throw new Error(`theme/solid-glass.lock.json: derived.${name}.${scheme} must be a string`);
        }
      }
      if (entry.light === undefined && entry.dark === undefined) {
        throw new Error(`theme/solid-glass.lock.json: derived.${name} needs a light or dark value`);
      }
      if (typeof entry.reason !== "string" || !entry.reason.trim()) {
        throw new Error(`theme/solid-glass.lock.json: derived.${name} needs a "reason"`);
      }
    }
  }
  if (lock.omitted !== undefined) {
    if (!Array.isArray(lock.omitted)) throw new Error('theme/solid-glass.lock.json: "omitted" must be an array');
    for (const entry of lock.omitted) {
      if (typeof entry === "string") continue;
      if (!entry || typeof entry.token !== "string" || typeof entry.reason !== "string") {
        throw new Error('theme/solid-glass.lock.json: every omitted entry needs a "token" and a "reason"');
      }
    }
  }
}

function themeShape(theme) {
  if (!theme.cssVars || typeof theme.cssVars !== "object") throw new Error("theme/solid-glass.json: cssVars is missing");
  for (const key of ["theme", "light", "dark"]) {
    if (!theme.cssVars[key] || typeof theme.cssVars[key] !== "object") {
      throw new Error(`theme/solid-glass.json: cssVars.${key} is missing`);
    }
  }
  return theme.cssVars;
}

function upstreamMaps(css) {
  const root = parseDeclarations(blockByName(css, ":root").body);
  const dark = parseDeclarations(blockByName(css, ".dark").body);
  const theme = parseDeclarations(blockByName(css, "@theme inline").body);
  return { root, dark, theme };
}

function compareTheme(cssBlocks, theme, lock) {
  const { root, dark, theme: themeBlock } = cssBlocks;
  const vars = themeShape(theme);

  const rootLookup = (name) => root[name];
  const darkLookup = (name) => dark[name] ?? root[name];

  const lightExpected = Object.keys(root).filter((name) => name !== "radius" && name !== "radius-control");
  const darkExpected = Object.keys(dark);
  const themeExpected = ["radius", "radius-control"];
  const derived = lock.derived ?? {};
  const derivedNames = new Set(Object.keys(derived));

  const drift = {
    light: { missing: [], extra: [], changed: [] },
    dark: { missing: [], extra: [], changed: [], inherited: [] },
    theme: { missing: [], extra: [], changed: [] },
    derived: [],
    omitted: [],
    unmapped: [],
  };

  for (const [name, spec] of Object.entries(derived)) {
    if (name in root || name in dark || name in themeBlock) {
      drift.derived.push(`${name} (declared derived but present in the pinned CSS)`);
    }
    if (spec.light !== undefined) {
      if (!(name in vars.light)) drift.light.missing.push(`${name} (derived)`);
      else if (normalize(vars.light[name]) !== normalize(spec.light)) {
        drift.light.changed.push(`${name} (json ${normalize(vars.light[name])} != derived lock ${normalize(spec.light)})`);
      }
    }
    if (spec.dark !== undefined) {
      if (!(name in vars.dark)) drift.dark.missing.push(`${name} (derived)`);
      else if (normalize(vars.dark[name]) !== normalize(spec.dark)) {
        drift.dark.changed.push(`${name} (json ${normalize(vars.dark[name])} != derived lock ${normalize(spec.dark)})`);
      }
    }
  }

  for (const name of lightExpected) {
    if (!(name in vars.light)) drift.light.missing.push(name);
  }
  for (const name of Object.keys(vars.light)) {
    if (!lightExpected.includes(name) && !derivedNames.has(name)) drift.light.extra.push(name);
  }
  for (const name of lightExpected) {
    if (!(name in vars.light)) continue;
    const expected = resolveValue(root[name], rootLookup, `:root --${name}`);
    const actual = normalize(vars.light[name]);
    if (actual !== expected) drift.light.changed.push(`${name} (json ${actual} != pinned ${expected})`);
  }

  for (const name of darkExpected) {
    if (!(name in vars.dark)) drift.dark.inherited.push(name);
  }
  for (const name of Object.keys(vars.dark)) {
    if (!darkExpected.includes(name) && !derivedNames.has(name)) drift.dark.extra.push(name);
  }
  for (const name of darkExpected) {
    const expected = resolveValue(dark[name], darkLookup, `.dark --${name}`);
    const actualSource = name in vars.dark ? vars.dark[name] : vars.light[name];
    if (actualSource === undefined) {
      drift.dark.missing.push(name);
      continue;
    }
    const actual = normalize(actualSource);
    if (actual !== expected) drift.dark.changed.push(`${name} (json ${actual} != pinned ${expected})`);
  }

  for (const name of themeExpected) {
    if (!(name in vars.theme)) drift.theme.missing.push(name);
  }
  for (const name of Object.keys(vars.theme)) {
    if (!themeExpected.includes(name) && !derivedNames.has(name)) drift.theme.extra.push(name);
  }
  for (const name of themeExpected) {
    if (!(name in vars.theme)) continue;
    const expected = pxOf(resolveValue(root[name], rootLookup, `:root --${name}`));
    const actual = pxOf(vars.theme[name]);
    if (expected === null || actual === null || Math.abs(actual - expected) > 0.5) {
      drift.theme.changed.push(`${name} (json ${vars.theme[name]} != pinned ${root[name]})`);
    }
  }

  const omitted = (lock.omitted ?? []).map((entry) => (typeof entry === "string" ? { token: entry } : entry));
  for (const entry of omitted) {
    const name = entry.token;
    const upstreamHas = name in root || name in dark || name in themeBlock;
    const themeHas = name in vars.light || name in vars.dark || name in vars.theme;
    if (!upstreamHas) drift.omitted.push(`${name} (omitted but missing from the pinned CSS)`);
    if (themeHas) drift.omitted.push(`${name} (omitted but present in the theme JSON)`);
  }

  for (const name of lock.unmapped ?? []) {
    const upstreamHas = name in root || name in dark;
    const themeHas = name in vars.light || name in vars.dark;
    if (!upstreamHas) drift.unmapped.push(`${name} (unmapped but missing from the pinned CSS)`);
    if (!themeHas) drift.unmapped.push(`${name} (unmapped but missing from the theme JSON)`);
  }

  return drift;
}

function countDrift(drift) {
  return (
    drift.light.missing.length + drift.light.extra.length + drift.light.changed.length +
    drift.dark.missing.length + drift.dark.extra.length + drift.dark.changed.length +
    drift.theme.missing.length + drift.theme.extra.length + drift.theme.changed.length + drift.derived.length +
    drift.omitted.length + drift.unmapped.length
  );
}

function printDrift(drift) {
  const lines = [];
  const section = (label, data) => {
    const parts = [];
    if (data.missing.length) parts.push(`${data.missing.length} missing`);
    if (data.extra.length) parts.push(`${data.extra.length} extra`);
    if (data.changed.length) parts.push(`${data.changed.length} changed`);
    if (!parts.length) return;
    lines.push(`  ${label}: ${parts.join(", ")}`);
    if (data.missing.length) lines.push(`    missing: ${data.missing.join(", ")}`);
    if (data.extra.length) lines.push(`    extra:   ${data.extra.join(", ")}`);
    for (const item of data.changed) lines.push(`    changed: ${item}`);
  };
  section("light", drift.light);
  section("dark", drift.dark);
  section("theme", drift.theme);
  for (const item of drift.derived) lines.push(`  derived: ${item}`);
  for (const item of drift.omitted) lines.push(`  omitted: ${item}`);
  for (const item of drift.unmapped) lines.push(`  unmapped: ${item}`);
  if (lines.length) {
    console.log("theme drift against the pinned CSS:");
    for (const line of lines) console.log(line);
  } else {
    console.log("theme parity: no drift");
  }
}

function derivedCounts(lock) {
  const entries = Object.values(lock.derived ?? {});
  return {
    light: entries.filter((entry) => entry.light !== undefined).length,
    dark: entries.filter((entry) => entry.dark !== undefined).length,
    theme: 0,
  };
}

function printTokenSummary(cssBlocks, theme, lock) {
  let mismatch = false;
  const vars = themeShape(theme);
  const { root, dark } = cssBlocks;
  const lightExpected = Object.keys(root).filter((name) => name !== "radius" && name !== "radius-control");
  const themeExpected = ["radius", "radius-control"];
  const derived = derivedCounts(lock);
  const expected = { light: lightExpected.length + derived.light, dark: Object.keys(dark).length + derived.dark, theme: themeExpected.length };
  const inherited = Object.keys(dark).filter((name) => !(name in vars.dark) && name in vars.light);
  console.log(`tokens: light ${Object.keys(vars.light).length}/${expected.light}${derived.light ? ` (+${derived.light} derived)` : ""}, dark ${Object.keys(vars.dark).length}/${expected.dark}${derived.dark ? ` (+${derived.dark} derived)` : ""}${inherited.length ? ` (+${inherited.length} inherited: ${inherited.join(", ")})` : ""}, theme ${Object.keys(vars.theme).length}/${expected.theme}`);
  if (lock.tokenCounts) {
    for (const key of ["light", "dark", "theme"]) {
      if (lock.tokenCounts[key] !== expected[key]) {
        console.log(`lock tokenCounts.${key} = ${lock.tokenCounts[key]}, pinned CSS + derived has ${expected[key]} (run --update)`);
        mismatch = true;
      }
    }
  }
  return mismatch;
}

function checkMetadata(lock, bytes) {
  const actualSha = sha256(bytes);
  const actualBlob = gitBlobSha(bytes);
  const actualLines = bytes.toString("utf8").split("\n").length - 1;
  const ok = actualSha === lock.sha256 && actualBlob === lock.blobSha && actualLines === lock.lines && bytes.length === lock.bytes;
  console.log(`upstream:  ${lock.repo}@${lock.commit} (${lock.commitDate})`);
  console.log(`css:       ${lock.path}  ${bytes.length} bytes, ${actualLines} lines`);
  console.log(`sha256:    ${actualSha === lock.sha256 ? "matches lock" : `MISMATCH lock=${lock.sha256} pinned=${actualSha}`}`);
  console.log(`blob sha:  ${actualBlob === lock.blobSha ? "matches lock" : `MISMATCH lock=${lock.blobSha} pinned=${actualBlob}`}`);
  if (actualLines !== lock.lines) console.log(`lines:     MISMATCH lock=${lock.lines} pinned=${actualLines}`);
  if (bytes.length !== lock.bytes) console.log(`bytes:     MISMATCH lock=${lock.bytes} pinned=${bytes.length}`);
  return ok;
}

async function checkLatest(lock) {
  try {
    const commit = await fetchJson(API("commits/main"));
    const sha = commit.sha;
    if (sha === lock.commit) {
      console.log(`latest main: ${sha} (same as the pin)`);
      return;
    }
    console.log(`latest main: ${sha} (upstream moved; pinned check still gates)`);
  } catch {
    try {
      const bytes = await fetchBytes(RAW("main"));
      const moved = sha256(bytes) !== lock.sha256;
      console.log(`latest main: commit unavailable; CSS ${moved ? "differs from the pin (upstream moved)" : "matches the pin"} (informational)`);
    } catch (error) {
      console.log(`latest main: unavailable (${error instanceof Error ? error.message : String(error)}) (informational)`);
    }
  }
}

async function runCheck() {
  const lock = readJson(LOCK_PATH);
  validateLock(lock);
  const theme = readJson(THEME_PATH);

  let bytes;
  try {
    bytes = await fetchUpstreamCss(lock.commit);
  } catch (error) {
    console.error(`upstream pin check failed: ${error instanceof Error ? error.message : String(error)}`);
    console.error("Check the network (raw.githubusercontent.com or api.github.com) and the pinned commit; --local skips the fetch.");
    process.exit(2);
  }

  const metadataOk = checkMetadata(lock, bytes);
  const css = bytes.toString("utf8");
  const blocks = upstreamMaps(css);
  const drift = compareTheme(blocks, theme, lock);
  const countsOk = !printTokenSummary(blocks, theme, lock);
  printDrift(drift);
  await checkLatest(lock);

  if (!metadataOk || !countsOk || countDrift(drift) > 0) {
    console.error("FAIL: pinned upstream or theme has drifted.");
    process.exit(1);
  }
  console.log("OK: pinned upstream CSS and theme/solid-glass.json agree.");
}

function runLocal() {
  const lock = readJson(LOCK_PATH);
  validateLock(lock);
  const theme = readJson(THEME_PATH);
  const vars = themeShape(theme);
  const problems = [];
  const counts = { light: Object.keys(vars.light).length, dark: Object.keys(vars.dark).length, theme: Object.keys(vars.theme).length };
  for (const key of ["light", "dark", "theme"]) {
    if (counts[key] !== lock.tokenCounts[key]) {
      problems.push(`tokenCounts.${key}: lock ${lock.tokenCounts[key]}, theme ${counts[key]}`);
    }
  }
  for (const name of lock.unmapped ?? []) {
    if (!(name in vars.light) && !(name in vars.dark)) problems.push(`unmapped token "${name}" is not in the theme`);
  }
  for (const entry of lock.omitted ?? []) {
    const name = typeof entry === "string" ? entry : entry.token;
    if (name in vars.light || name in vars.dark || name in vars.theme) problems.push(`omitted token "${name}" is present in the theme`);
  }
  for (const [name, spec] of Object.entries(lock.derived ?? {})) {
    for (const scheme of ["light", "dark"]) {
      if (spec[scheme] === undefined) continue;
      const actual = vars[scheme]?.[name];
      if (actual === undefined) problems.push(`derived token "${name}" is missing from theme ${scheme}`);
      else if (normalize(actual) !== normalize(spec[scheme])) problems.push(`derived token "${name}" ${scheme}: theme ${normalize(actual)} != lock ${normalize(spec[scheme])}`);
    }
  }
  console.log(`local: ${REPO}@${lock.commit}, theme ${counts.light} light / ${counts.dark} dark / ${counts.theme} theme tokens`);
  if (problems.length) {
    for (const problem of problems) console.error(`  ${problem}`);
    console.error("FAIL: local lock/theme sanity failed.");
    process.exit(1);
  }
  console.log("OK: local lock/theme sanity passed (values are only compared by --check).");
}

async function resolveCommit(ref) {
  if (/^[0-9a-f]{40}$/i.test(ref)) {
    const commit = await fetchJson(API(`commits/${ref}`));
    return { sha: ref, date: commit.commit?.committer?.date ?? commit.commit?.author?.date };
  }
  const commit = await fetchJson(API(`commits/${encodeURIComponent(ref)}`));
  return {
    sha: commit.sha,
    date: commit.commit?.committer?.date ?? commit.commit?.author?.date,
  };
}

async function runUpdate(ref) {
  if (!ref) usage(2);
  let resolved;
  try {
    resolved = await resolveCommit(ref);
  } catch (error) {
    console.error(`cannot resolve ${ref}: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(2);
  }
  if (!resolved.sha || !resolved.date) {
    console.error(`cannot resolve ${ref}: missing commit sha or date`);
    process.exit(2);
  }

  let bytes;
  try {
    bytes = await fetchUpstreamCss(resolved.sha);
  } catch (error) {
    console.error(`cannot fetch pinned CSS: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(2);
  }

  const lock = readJson(LOCK_PATH);
  validateLock(lock);
  const theme = readJson(THEME_PATH);
  const css = bytes.toString("utf8");
  const blocks = upstreamMaps(css);
  const derived = derivedCounts(lock);
  const counts = {
    light: Object.keys(blocks.root).filter((name) => name !== "radius" && name !== "radius-control").length + derived.light,
    dark: Object.keys(blocks.dark).length + derived.dark,
    theme: 2,
  };

  const updated = {
    ...lock,
    commit: resolved.sha,
    commitDate: resolved.date,
    blobSha: gitBlobSha(bytes),
    sha256: sha256(bytes),
    bytes: bytes.length,
    lines: bytes.toString("utf8").split("\n").length - 1,
    generatedAt: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
    generatedBy: `node scripts/check-upstream-pin.mjs --update ${ref}`,
    tokenCounts: counts,
  };

  writeFileSync(LOCK_PATH, `${JSON.stringify(updated, null, 2)}\n`);

  console.log(`lock updated: ${lock.commit} -> ${updated.commit} (${updated.commitDate})`);
  console.log(`sha256:       ${lock.sha256} -> ${updated.sha256}`);
  console.log(`blob sha:     ${lock.blobSha} -> ${updated.blobSha}`);
  console.log(`size:         ${lock.bytes} -> ${updated.bytes} bytes, ${lock.lines} -> ${updated.lines} lines`);
  console.log("theme/solid-glass.json was not modified. Reconcile it by hand:");
  printTokenSummary(blocks, theme, updated);
  printDrift(compareTheme(blocks, theme, updated));
  console.log("then run the build gate and --check.");
}

try {
  if (["--help", "-h"].includes(mode)) usage(0);
  else if (mode === "--check") {
    await runCheck();
  } else if (mode === "--local") {
    runLocal();
  } else if (mode === "--update") {
    await runUpdate(args[1]);
  } else {
    console.error(`unknown option: ${mode}`);
    usage(2);
  }
} catch (error) {
  console.error(`upstream pin check failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(2);
}
