#!/usr/bin/env node
/**
 * Regenerate src/sg/lucide.ts from lucide-static 1.61.0.
 *
 *   node scripts/gen-lucide.mjs --write          # rewrite the table
 *   node scripts/gen-lucide.mjs --check          # fail when the table is stale
 *   node scripts/gen-lucide.mjs --stdout         # print the table
 *   node scripts/gen-lucide.mjs --package <dir>  # use an extracted package
 *   node scripts/gen-lucide.mjs --package <dir> --legacy-package <dir>
 *
 * Without --package the script downloads the pinned tarballs, verifies their
 * SHA-256 and extracts them to a temporary directory. The current entries were
 * taken from lucide-static 1.61.0; the version and digest below pin that
 * source, and the legacy 1.0.0 pin supplies `github`. Lucide is ISC licensed,
 * Copyright (c) Lucide Contributors.
 *
 * The six table row/column glyphs are drawn here on Lucide's 24 × 24 grid
 * (DRAWN): lucide-static has no icon for them. `github` is read from
 * lucide-static 1.0.0 (LEGACY_ICONS), the last 1.x release that carried the
 * brand glyph (1.0.1 onward dropped brand glyphs, including 1.61.0).
 * Everything else is read from the package's SVG files,
 * so no path data is hand-written. Short consumer names that Lucide spells
 * differently are materialized as copies of their source icon (ALIASES);
 * they are not invented drawings.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const VERSION = "1.61.0";
const TARBALL = `https://registry.npmjs.org/lucide-static/-/lucide-static-${VERSION}.tgz`;
const TARBALL_SHA256 = "62773cd2ee411ad2e37c1973d1e4c4b49f9a6c57da6b5d5d0abca08756ba75f1";

// Brand glyphs left lucide-static after 1.0.0 (1.0.1 onward, including 1.61.0);
// `github` comes from 1.0.0, pinned by the same digest check.
const LEGACY_VERSION = "1.0.0";
const LEGACY_TARBALL = `https://registry.npmjs.org/lucide-static/-/lucide-static-${LEGACY_VERSION}.tgz`;
const LEGACY_TARBALL_SHA256 = "7ce4dfe46866c13c6560379a5b3e33c1ac67fd010f4190127f92a73d191644db";
const LEGACY_ICONS = { github: LEGACY_VERSION };

const here = dirname(fileURLToPath(import.meta.url));
const output = resolve(here, "../src/sg/lucide.ts");

// Icons read from lucide-static 1.61.0. Keep this list alphabetical.
const ICONS = [
  "activity",
  "alarm-clock",
  "archive",
  "arrow-down",
  "arrow-up",
  "arrow-up-right",
  "at-sign",
  "atom",
  "bell",
  "bell-ring",
  "between-horizontal-end",
  "between-horizontal-start",
  "between-vertical-end",
  "between-vertical-start",
  "blocks",
  "bold",
  "bot",
  "brain",
  "calendar-days",
  "chart-candlestick",
  "check",
  "chevron-down",
  "chevron-left",
  "chevron-right",
  "chevron-up",
  "circle-check",
  "circle-play",
  "circle-x",
  "clipboard-paste",
  "clock",
  "code",
  "coffee",
  "command",
  "copy",
  "database",
  "download",
  "ellipsis",
  "external-link",
  "eye",
  "eye-off",
  "file",
  "file-plus",
  "file-text",
  "filter",
  "folder-input",
  "github",
  "globe",
  "grip-horizontal",
  "grip-vertical",
  "hand",
  "heading-1",
  "heading-2",
  "heading-3",
  "image",
  "images",
  "inbox",
  "info",
  "italic",
  "key",
  "keyboard",
  "layers",
  "link",
  "list",
  "list-filter",
  "list-indent-decrease",
  "list-indent-increase",
  "list-ordered",
  "list-todo",
  "loader-circle",
  "lock",
  "log-out",
  "mail",
  "map-pin",
  "maximize-2",
  "message-circle",
  "minimize-2",
  "minus",
  "monitor",
  "moon",
  "palette",
  "panel-bottom",
  "panel-left",
  "panel-top",
  "paperclip",
  "pause",
  "pencil",
  "pilcrow",
  "play",
  "plus",
  "redo-2",
  "refresh-cw",
  "replace",
  "replace-all",
  "rotate-ccw",
  "scissors",
  "scroll-text",
  "search",
  "send",
  "send-horizontal",
  "settings",
  "share-2",
  "shield",
  "sliders-horizontal",
  "smartphone",
  "sparkles",
  "square",
  "square-code",
  "star",
  "strikethrough",
  "sun",
  "sunrise",
  "table",
  "table-cells-merge",
  "table-cells-split",
  "terminal",
  "text-cursor-input",
  "text-quote",
  "toggle-right",
  "trash",
  "triangle-alert",
  "type",
  "underline",
  "undo-2",
  "unlink",
  "upload",
  "user-plus",
  "users",
  "volume",
  "volume-off",
  "wifi",
  "wifi-off",
  "wind",
  "x",
];

// Short names used by consumers where Lucide has a different spelling. Each
// alias is emitted with the exact element list of its source icon.
const ALIASES = {
  alert: "circle-alert",
  dots: "ellipsis",
  external: "external-link",
  message: "message-square",
  panel: "panel-left",
  refresh: "rotate-cw",
  spark: "sparkles",
  stop: "square",
  tool: "wrench",
};

// The table's row and column glyphs, drawn on the same 24 × 24 grid because
// lucide-static 1.61.0 carries no icon for them.
const DRAWN = {
  "column-delete": [
    { tag: "rect", x: 4, y: 3, width: 7, height: 18, rx: 1.5 },
    { tag: "path", d: "m15.5 9.5 5 5" },
    { tag: "path", d: "m20.5 9.5-5 5" },
  ],
  "column-insert-left": [
    { tag: "rect", x: 13, y: 3, width: 7, height: 18, rx: 1.5 },
    { tag: "path", d: "M3 12h6" },
    { tag: "path", d: "M6 9v6" },
  ],
  "column-insert-right": [
    { tag: "rect", x: 4, y: 3, width: 7, height: 18, rx: 1.5 },
    { tag: "path", d: "M15 12h6" },
    { tag: "path", d: "M18 9v6" },
  ],
  "row-delete": [
    { tag: "rect", x: 3, y: 4, width: 18, height: 7, rx: 1.5 },
    { tag: "path", d: "m9.5 15.5 5 5" },
    { tag: "path", d: "m14.5 15.5-5 5" },
  ],
  "row-insert-above": [
    { tag: "rect", x: 3, y: 13, width: 18, height: 7, rx: 1.5 },
    { tag: "path", d: "M12 3v6" },
    { tag: "path", d: "M9 6h6" },
  ],
  "row-insert-below": [
    { tag: "rect", x: 3, y: 4, width: 18, height: 7, rx: 1.5 },
    { tag: "path", d: "M12 15v6" },
    { tag: "path", d: "M9 18h6" },
  ],
};

function fail(message) {
  console.error(`gen-lucide: ${message}`);
  process.exit(1);
}

function number(value, where) {
  if (value === undefined) fail(`missing coordinate in ${where}`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) fail(`bad coordinate "${value}" in ${where}`);
  return parsed;
}

function formatNumber(value) {
  return Number.isInteger(value) ? value.toFixed(1) : String(value);
}

function parseIcon(name, dir, version = VERSION) {
  const file = join(dir, "icons", `${name}.svg`);
  if (!existsSync(file)) fail(`lucide-static ${version} has no icons/${name}.svg`);
  const svg = readFileSync(file, "utf8");
  const elements = [];
  const elementRe = /<(path|circle|ellipse|rect|line|polyline|polygon)\b([^>]*?)\/?>/g;
  let match;
  while ((match = elementRe.exec(svg))) {
    const tag = match[1];
    const attributes = {};
    const attributeRe = /([a-zA-Z0-9:-]+)="([^"]*)"/g;
    let attribute;
    while ((attribute = attributeRe.exec(match[2]))) attributes[attribute[1]] = attribute[2];
    if (tag === "path") {
      elements.push({ tag, d: attributes.d });
    } else if (tag === "circle") {
      elements.push({ tag, cx: number(attributes.cx, name), cy: number(attributes.cy, name), r: number(attributes.r, name) });
    } else if (tag === "ellipse") {
      elements.push({
        tag,
        cx: number(attributes.cx, name),
        cy: number(attributes.cy, name),
        rx: number(attributes.rx, name),
        ry: number(attributes.ry, name),
      });
    } else if (tag === "rect") {
      const element = {
        tag,
        x: number(attributes.x, name),
        y: number(attributes.y, name),
        width: number(attributes.width, name),
        height: number(attributes.height, name),
      };
      if (attributes.rx !== undefined) element.rx = number(attributes.rx, name);
      elements.push(element);
    } else if (tag === "line") {
      elements.push({
        tag,
        x1: number(attributes.x1, name),
        y1: number(attributes.y1, name),
        x2: number(attributes.x2, name),
        y2: number(attributes.y2, name),
      });
    } else {
      if (attributes.points === undefined) fail(`missing points in ${name}`);
      elements.push({ tag, points: attributes.points });
    }
  }
  if (elements.length === 0) fail(`icons/${name}.svg has no drawable elements`);
  return elements;
}

function formatElement(element) {
  const parts = [`"tag": ${JSON.stringify(element.tag)}`];
  for (const key of Object.keys(element)) {
    if (key === "tag") continue;
    const value = element[key];
    parts.push(`"${key}": ${typeof value === "number" ? formatNumber(value) : JSON.stringify(value)}`);
  }
  return `{${parts.join(", ")}}`;
}

function formatIcon(elements) {
  return `[${elements.map(formatElement).join(", ")}]`;
}

function sourceFor(name, dir, legacyDir) {
  if (Object.prototype.hasOwnProperty.call(LEGACY_ICONS, name)) {
    if (!legacyDir) fail(`icons/${name}.svg needs the legacy lucide-static ${LEGACY_ICONS[name]} package`);
    return parseIcon(name, legacyDir, LEGACY_ICONS[name]);
  }
  return parseIcon(name, dir);
}

function buildTable(dir, legacyDir) {
  const table = new Map();
  for (const name of ICONS) table.set(name, sourceFor(name, dir, legacyDir));
  for (const [name, elements] of Object.entries(DRAWN)) table.set(name, elements);
  for (const [alias, source] of Object.entries(ALIASES)) {
    if (table.has(alias)) fail(`alias ${alias} collides with a table entry`);
    table.set(alias, sourceFor(source, dir, legacyDir));
  }
  return [...table.keys()]
    .sort()
    .map((name) => `  ${JSON.stringify(name)}: ${formatIcon(table.get(name))},`)
    .join("\n");
}

function buildFile(dir, legacyDir) {
  const header = [
    `// Generated by scripts/gen-lucide.mjs from lucide-static ${VERSION} (github: ${LEGACY_VERSION}): do not edit.`,
    "// Lucide (https://lucide.dev), ISC License, Copyright (c) Lucide Contributors;",
    "// the table's row and column icons are drawn on its grid (scripts/gen-lucide.mjs DRAWN).",
    "//",
    "// Short names materialized from their Lucide source:",
    ...Object.entries(ALIASES).map(([alias, source]) => `//   ${alias} -> ${source}`),
    "",
    "/** One element of a Lucide icon, on its 24 × 24 grid. */",
    "export type LucideElement =",
    '  | { tag: "path"; d: string }',
    '  | { tag: "circle"; cx: number; cy: number; r: number }',
    '  | { tag: "ellipse"; cx: number; cy: number; rx: number; ry: number }',
    '  | { tag: "rect"; x: number; y: number; width: number; height: number; rx?: number }',
    '  | { tag: "line"; x1: number; y1: number; x2: number; y2: number }',
    '  | { tag: "polyline" | "polygon"; points: string };',
    "",
    "export const lucide = {",
  ];
  const footer = [
    "} satisfies Record<string, LucideElement[]>;",
    "",
    "/** The name of an icon the gallery draws. */",
    "export type LucideName = keyof typeof lucide;",
    "",
  ];
  return `${header.join("\n")}\n${buildTable(dir, legacyDir)}\n${footer.join("\n")}`;
}

function verifyPackage(dir, version, label = "--package") {
  const manifest = join(dir, "package.json");
  if (!existsSync(manifest)) fail(`${label} ${dir} has no package.json`);
  const pkg = JSON.parse(readFileSync(manifest, "utf8"));
  if (pkg.name !== "lucide-static" || pkg.version !== version) {
    fail(`expected lucide-static ${version}, found ${pkg.name}@${pkg.version}`);
  }
}

async function downloadPackage(tarballUrl, sha256, version, dirName) {
  const dir = mkdtempSync(join(tmpdir(), `lucide-static-${dirName}-`));
  try {
    console.error(`gen-lucide: downloading lucide-static ${version}`);
    const response = await fetch(tarballUrl);
    if (!response.ok) fail(`download ${tarballUrl} failed with ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    const digest = createHash("sha256").update(bytes).digest("hex");
    if (digest !== sha256) fail(`tarball SHA-256 ${digest} does not match ${sha256}`);
    const tarball = join(dir, "lucide-static.tgz");
    writeFileSync(tarball, bytes);
    execFileSync("tar", ["-xzf", tarball, "-C", dir]);
    return { dir: join(dir, "package"), cleanup: () => rmSync(dir, { recursive: true, force: true }) };
  } catch (error) {
    rmSync(dir, { recursive: true, force: true });
    throw error;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const packageFlag = args.indexOf("--package");
  const legacyFlag = args.indexOf("--legacy-package");
  let source = null;
  let legacySource = null;
  const cleanups = [];
  const cleanup = () => {
    while (cleanups.length) cleanups.pop()();
  };
  if (packageFlag !== -1) {
    const value = args[packageFlag + 1];
    if (!value) fail("--package needs a directory");
    source = resolve(value);
  }
  if (legacyFlag !== -1) {
    const value = args[legacyFlag + 1];
    if (!value) fail("--legacy-package needs a directory");
    legacySource = resolve(value);
  }
  try {
    if (!source) {
      const downloaded = await downloadPackage(TARBALL, TARBALL_SHA256, VERSION, "primary");
      source = downloaded.dir;
      cleanups.push(downloaded.cleanup);
    }
    if (!legacySource) {
      const downloaded = await downloadPackage(LEGACY_TARBALL, LEGACY_TARBALL_SHA256, LEGACY_VERSION, "legacy");
      legacySource = downloaded.dir;
      cleanups.push(downloaded.cleanup);
    }
    verifyPackage(source, VERSION);
    verifyPackage(legacySource, LEGACY_VERSION, "--legacy-package");
    const generated = buildFile(source, legacySource);
    if (args.includes("--stdout")) {
      process.stdout.write(generated);
      return;
    }
    if (args.includes("--check")) {
      const current = existsSync(output) ? readFileSync(output, "utf8") : "";
      if (current !== generated) fail("src/sg/lucide.ts is stale; run node scripts/gen-lucide.mjs --write");
      console.log(`gen-lucide: src/sg/lucide.ts matches lucide-static ${VERSION}`);
      return;
    }
    if (args.includes("--write")) {
      writeFileSync(output, generated);
      console.log(`gen-lucide: wrote src/sg/lucide.ts from lucide-static ${VERSION}`);
      return;
    }
    fail("choose --write, --check or --stdout");
  } finally {
    cleanup();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
