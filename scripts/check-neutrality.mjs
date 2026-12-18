#!/usr/bin/env node
/**
 * Neutrality gate: no tracked file may carry a prior product/brand or a
 * private kit name.
 *
 * The repo was first built around another internal product; that coupling was
 * stripped in the T0 refactor. This script keeps it stripped: it scans every
 * tracked path and text file for the old brand, its private hosts, its app id,
 * the legacy page folder/ids and the private reference-kit name, and exits
 * non-zero on a hit or on a tracked file missing from the working tree.
 *
 *   node scripts/check-neutrality.mjs              # scan tracked paths + files
 *   node scripts/check-neutrality.mjs --self-test  # prove the patterns fire
 *
 * Forbidden tokens are built from fragments so this file does not match
 * itself, and the script's own path is skipped. Generic layout words
 * ("alignItems: center", "center split") are deliberately not matched.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

const brand = ["fde", "2e"].join("");
const brandPattern = ["fde", "2e"].join("\\s*");
const productWord = ["cen", "ter"].join("");
const ProductWord = `${productWord[0].toUpperCase()}${productWord.slice(1)}`;
const legacyPages = ["pages", productWord].join("/");
const kitName = ["ke", "el"].join("");

const patterns = [
  { label: "legacy app id", test: new RegExp(`com\\.${brandPattern}`, "i") },
  { label: "legacy data path", test: new RegExp(`Application Support/${brandPattern}`, "i") },
  { label: "legacy catalog host", test: new RegExp(`catalog\\.${brandPattern}`, "i") },
  { label: "legacy docs host", test: new RegExp(`(www|alpha-nsh-solid-glass|local-[a-z0-9-]+)\\.${brandPattern}`, "i") },
  { label: "legacy pages folder", test: new RegExp(legacyPages, "i") },
  { label: "legacy page id", test: new RegExp(`${productWord}-(store|detail|settings|downloads)`, "i") },
  { label: "legacy page title", test: new RegExp(`${ProductWord}\\s*·\\s*(Store|Detail|Settings|Downloads)`, "i") },
  { label: "private kit name", test: new RegExp(`\\b${kitName}\\b`, "i") },
  { label: "prior brand", test: new RegExp(brandPattern, "i") },
];

function selfTest() {
  const positive = [
    ["prior brand", brand.toUpperCase()],
    ["prior brand", [brand.slice(0, 3), brand.slice(3)].join(" ")],
    ["legacy app id", `com.${brand}.app`],
    ["legacy data path", `~/Library/Application Support/${brand}/app`],
    ["legacy catalog host", `catalog.${brand}.com`],
    ["legacy docs host", `www.${brand}.com`],
    ["legacy docs host", `alpha-nsh-solid-glass.${brand}.com`],
    ["legacy pages folder", `src/${legacyPages}/Store.tsx`],
    ["legacy page id", `?page=${productWord}-store`],
    ["legacy page title", `${ProductWord} · Store`],
    ["legacy page title", `${ProductWord.toLowerCase()} · store`],
    ["private kit name", `${kitName[0].toUpperCase()}${kitName.slice(1)}'s`],
  ];
  const negative = [
    "alignItems: center",
    "center split",
    "pages/showcase",
    "Showcase · Store",
    "catalog.example.test",
    "Application Support/SolidGlass/app",
    "NSH · Theme demo",
    "reference kit",
    "web/kit/ComponentsPreview.tsx",
  ];
  let failed = 0;
  for (const [label, text] of positive) {
    const pattern = patterns.find((p) => p.label === label);
    if (pattern.test.test(text)) {
      console.log(`ok   ${label}: ${text}`);
    } else {
      console.error(`FAIL ${label} did not match: ${text}`);
      failed += 1;
    }
  }
  for (const text of negative) {
    if (patterns.some((p) => p.test.test(text))) {
      console.error(`FAIL false positive: ${text}`);
      failed += 1;
    } else {
      console.log(`ok   neutral: ${text}`);
    }
  }
  if (failed > 0) {
    console.error(`neutrality self-test: ${failed} failure(s)`);
    process.exit(1);
  }
  console.log(`neutrality self-test: ${positive.length + negative.length} checks passed`);
  process.exit(0);
}

if (process.argv.includes("--self-test")) selfTest();

if (process.argv.includes("--help")) {
  console.log("usage: node scripts/check-neutrality.mjs [--self-test]");
  process.exit(0);
}

let repo;
try {
  repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
} catch {
  console.error("neutrality: not a git repository");
  process.exit(2);
}

const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: repo, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  .split("\0")
  .filter(Boolean);

const scriptRel = relative(repo, fileURLToPath(import.meta.url)).split(sep).join("/");
let pathsChecked = 0;
let scanned = 0;
let binary = 0;
let missing = 0;
let hits = 0;

for (const file of tracked) {
  const path = file.split(sep).join("/");
  if (path.startsWith(".git/") || path.startsWith(".worktrees/")) continue;
  if (path === scriptRel) continue;

  // The tracked path itself is part of the repo's public surface.
  pathsChecked += 1;
  const pathPattern = patterns.find((pattern) => pattern.test.test(path));
  if (pathPattern) {
    hits += 1;
    console.error(`${path}:0: [${pathPattern.label}] tracked path: ${path}`);
    continue;
  }

  let buffer;
  try {
    buffer = readFileSync(resolve(repo, file));
  } catch {
    missing += 1;
    console.error(`${path}:0: [missing] tracked file missing from the working tree`);
    continue;
  }
  if (buffer.includes(0)) {
    binary += 1;
    continue;
  }
  scanned += 1;
  const lines = buffer.toString("utf8").split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const linePattern = patterns.find((pattern) => pattern.test.test(line));
    if (!linePattern) continue;
    hits += 1;
    const snippet = line.trim().replace(/\s+/g, " ").slice(0, 160);
    console.error(`${path}:${i + 1}: [${linePattern.label}] ${snippet}`);
  }
}

if (hits > 0 || missing > 0) {
  console.error(
    `neutrality: ${hits} hit(s), ${missing} missing tracked file(s); ${pathsChecked} paths, ${scanned} files read (${binary} binary skipped)`,
  );
  process.exit(1);
}
console.log(`neutrality: clean — ${pathsChecked} tracked paths, ${scanned} files read (${binary} binary skipped)`);
process.exit(0);
