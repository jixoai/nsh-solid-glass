#!/usr/bin/env node
/**
 * Generate the agent-facing plain-text docs: repo-root `llms.txt` and
 * `llms-full.txt` (llmstxt.org format, absolute GitHub URLs).
 *
 * `llms.txt` is the index: title + summary, the install route and version,
 * then link lists (absolute `https://github.com/jixoai/nsh-solid-glass/blob/main/…`
 * URLs) for the README, the skill and its references, the contract sections of
 * INTEGRATION.md (anchors computed with GitHub's slug rule from the real
 * headings), the research notes, the icon standard (`docs/ICONS.md` when it
 * exists, else the self-contained skill reference) and AGENTS.md.
 *
 * `llms-full.txt` inlines a bounded, ordered body: the skill (SKILL.md and
 * every reference it lists), README.md, a fixed set of INTEGRATION.md sections
 * (layout, shared contract, motion/language, Liquid Glass controls, lint +
 * testing practice, gates, what a consumer provides, agent docs & nsh add),
 * research/testing-practice.md and docs/ICONS.md when present. Size is capped
 * (`MAX_FULL_BYTES`, 150 KB); the generator fails rather than exceed it.
 * INTEGRATION.md's migration-note history (§6 is not an excerpt) stays out.
 *
 * The output is deterministic: headings and files are read from the repo, no
 * timestamps, LF line endings, one trailing newline.
 *
 *   node scripts/gen-llms.mjs            # write llms.txt + llms-full.txt
 *   node scripts/gen-llms.mjs --check    # fail when either file is stale
 *   node scripts/gen-llms.mjs --self-test  # prove the generator's rules
 *
 * Exit codes: 0 clean, 1 error/stale, 2 usage.
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");

export const BASE_URL = "https://github.com/jixoai/nsh-solid-glass/blob/main/";
export const SITE_URL = "https://nsh-solid-glass.jixoai.com/";
export const MAX_FULL_BYTES = 150 * 1024;

const SKILL_DIR = "skills/nsh-solid-glass";
const SKILL_FILE = `${SKILL_DIR}/SKILL.md`;
const SKILL_REFERENCES = [
  "getting-started.md",
  "components.md",
  "layout-and-theming.md",
  "liquid-glass.md",
  "icons.md",
  "testing.md",
  "gates.md",
  "upgrading.md",
];

/** INTEGRATION.md headings indexed in llms.txt, with their list descriptions.
 * The anchors are computed from the heading text with GitHub's slug rule, and
 * the heading must exist verbatim in INTEGRATION.md (the generator throws). */
export const CONTRACT_SECTIONS = [
  ["## 1. The public layer", "The versioned public layer, module table and every public symbol."],
  ["### Which layout", "AppShell (Glass Shell / Floating Canvas), NativeShell (Native Vibrancy), UnifiedShell (Unified Toolbar) and SmallWindow — pick by product shape."],
  ["#### Three skins, one contract", "The shared shell props: nav/chrome slots, contentMode, status area, collapse, sidebar blur, floating canvas."],
  ["### Component catalog", "Every kit component, its props and examples."],
  ["### Consumer API details (sg-v1.4.0)", "Action slots, controlled/uncontrolled fields, ConfirmDialog focus, Dialog sizing, Sheet, container-layer modals, scroll gutters, toasts, Tabs."],
  ["### Motion, page transition, language and labels", "MOTION tokens, PageStack transition, LanguageSwitcher, ShellLabels, brand mark."],
  ["## 2. Consume it: git submodule + one local barrel", "The supported install route: submodule at a tag, local barrel, nsh.json theme/window wiring, Windows Mica, bar height, lazy loading, web boot, publish."],
  ["#### SmallWindow (compact native-material window)", "Variants, platform material table, host Window wiring, drag region, Preview entry and verification boundary."],
  ["#### Private showcase (`PreviewPanel`)", "Public PreviewPanel over a host-owned plain-string catalog: props, honest states, layout, deep links, labels, helpers."],
  ["## 3. Theme and brand overrides", "Theme tokens, HUD tokens, brand overrides, contrast."],
  ["### Liquid Glass controls (sg-v1.5.0 surface)", "LiquidButton/LiquidMenu tiers, platform matrix, fallback and contrast rules."],
  ["## 4. Component inventory and what consumers still own", "What nsh/base provides and what stays in the consumer app."],
  ["## 5. Platform matrix", "Per-platform blur, corners, window chrome, safe areas and fallback; measured vs documented-only hosts."],
  ["### Style lint for consumer apps", "scripts/lint-solid-glass.mjs --root: reject raw nsh/base Select/Combobox in app UI."],
  ["### Testing practice for consumer apps (one app per test, nsh#9240)", "The one-app-per-test rule and the check-test-practice.mjs gate for consumer apps."],
  ["## 6. Pins, tags and version policy", "Public version, tag policy, runtime pin, upstream theme pin."],
  ["## 7. Gates and CI", "Every gate command and CI wiring."],
  ["## 8. Consumer migration slices", "The incremental migration path from an old kit."],
  ["## 9. What a consumer provides", "What the consumer supplies to the library."],
  ["## 10. Agent docs & distribution", "The consumer skill, llms.txt/llms-full.txt, the docs site and the nsh add audit."],
  ["### The `nsh add` audit", "Why `nsh add` has no verified recipe on nsh 0.11.1 and the submodule is the supported route."],
];

/** INTEGRATION.md section excerpts inlined in llms-full.txt as [start, end]
 * lines (start inclusive, end exclusive). `end` is a heading line or a line
 * prefix such as "- **Migration notes for". */
export const FULL_EXCERPTS = [
  ["### Which layout", "#### Workspace options"],
  ["### Motion, page transition, language and labels", "## 2. Consume it: git submodule + one local barrel"],
  ["### Liquid Glass controls (sg-v1.5.0 surface)", "## 4. Component inventory and what consumers still own"],
  ["### Style lint for consumer apps", "## 6. Pins, tags and version policy"],
  ["## 7. Gates and CI", "## 8. Consumer migration slices"],
  ["## 9. What a consumer provides", "## 10. Agent docs & distribution"],
  ["## 10. Agent docs & distribution", "- **Migration notes for"],
];

/** Working links on the published site (staged by publish-pages.sh). */
export const SITE_PATHS = ["llms.txt", "llms-full.txt", `${SKILL_FILE}`, "docs/ICONS.md"];

/** GitHub's heading anchor slug: lowercase, keep letters/digits/space/hyphen/
 * underscore, drop other punctuation, turn spaces into hyphens (each one). */
export function slugify(heading) {
  const text = heading.replace(/^#+\s*/, "").trim().toLowerCase();
  let out = "";
  for (const ch of text) {
    if (/\p{L}|\p{N}|[\s_-]/u.test(ch)) out += ch === " " ? "-" : ch;
  }
  return out;
}

/** The `blob/main/…#anchor` URL for a heading in a repo file. */
export function anchorUrl(file, heading) {
  return `${BASE_URL}${file}#${slugify(heading)}`;
}

/** Which references SKILL.md lists (markdown links to `references/<name>.md`). */
export function listedReferences(skillText) {
  const names = new Set();
  for (const match of skillText.matchAll(/\]\(references\/([A-Za-z0-9._-]+\.md)\)/g)) names.add(match[1]);
  return [...names].sort();
}

/** Find the single line `heading` in `text`; throws when missing or repeated. */
function headingIndex(lines, heading, file) {
  const at = lines.filter((line) => line.trim() === heading).length;
  if (at === 0) throw new Error(`${file}: required heading not found: ${heading}`);
  if (at > 1) throw new Error(`${file}: heading is not unique: ${heading}`);
  return lines.findIndex((line) => line.trim() === heading);
}

/** Lines from `start` heading (inclusive) to `end` line (exclusive; a heading
 * line when it starts with '#', else a line prefix). */
export function sliceSection(text, start, end, file = "INTEGRATION.md") {
  const lines = text.split("\n");
  const from = headingIndex(lines, start, file);
  let to = -1;
  for (let i = from + 1; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (end.startsWith("#") ? line === end : line.startsWith(end)) {
      to = i;
      break;
    }
  }
  if (to < 0) throw new Error(`${file}: end marker not found after ${start}: ${end}`);
  return lines.slice(from, to).join("\n").trim();
}

/** Read the Solid Glass release version and the pinned nsh version from the repo. */
export function repoFacts(read) {
  const versionSource = read("src/sg/version.ts");
  if (versionSource === null) throw new Error("src/sg/version.ts is missing");
  const version = /export const SG_VERSION = "([^"]+)";/.exec(versionSource)?.[1];
  if (!version) throw new Error("src/sg/version.ts has no SG_VERSION");
  const release = `sg-v${version}`;
  const nshConfig = read("nsh.json");
  const nshVersion = /"version"\s*:\s*"([^"]+)"/.exec(nshConfig ?? "");
  return { version, release, nshVersion: nshVersion?.[1] ?? null };
}

function fileRead(root) {
  return (rel) => {
    const path = join(root, rel);
    return existsSync(path) ? readFileSync(path, "utf8") : null;
  };
}

/** Build `llms.txt` from a repo root (pure read; throws on missing inputs). */
export function buildIndex(root, options = {}) {
  const read = options.read ?? fileRead(root);
  const exists = options.exists ?? ((rel) => existsSync(join(root, rel)));
  const base = options.base ?? BASE_URL;
  const { release } = repoFacts(read);
  const integration = read("INTEGRATION.md");
  if (integration === null) throw new Error("INTEGRATION.md is missing");
  const skill = read(SKILL_FILE);
  if (skill === null) throw new Error(`${SKILL_FILE} is missing`);
  const references = listedReferences(skill);
  if (references.length === 0) throw new Error(`${SKILL_FILE}: no references/*.md links found`);
  for (const name of references) {
    if (!exists(`${SKILL_DIR}/references/${name}`)) throw new Error(`${SKILL_DIR}/references/${name} is listed in SKILL.md but missing`);
  }
  const iconsDoc = exists("docs/ICONS.md");

  const parts = [];
  parts.push(`# nsh-solid-glass`);
  parts.push(
    `> Solid Glass — a shadcn/ui theme rebuilt as a native NSH component library: 280 public components in 39 modules, three window shells on one contract (AppShell, NativeShell, UnifiedShell), the compact SmallWindow, the public PreviewPanel, the pinned theme/solid-glass.json token source and an agent skill for consumers. NSH-only (nsh 0.11.1).`,
  );
  parts.push(
    `Release ${release} (tag \`${release}\`) · nsh 0.11.1 · MIT. The current pin is \`${release}\`. The docs site ${SITE_URL} also serves \`llms.txt\`, \`llms-full.txt\`, \`skills/\` and \`docs/\` (the skill and icon standard appear there too; the other pages below are GitHub blob links).`,
  );
  parts.push(
    `Install: pin this repo as a git submodule at \`${release}\` and re-export \`src/sg/index.ts\` from one local barrel. There is no verified \`nsh add\` recipe on nsh 0.11.1: the tag format (\`sg-v…\`) is not a semver version tag, the app manifest name "NSH Solid Glass" is not a package name, and no \`exports\`/\`nsh\` fields are shipped — see [The nsh add audit](${anchorUrl("INTEGRATION.md", "### The `nsh add` audit")}) and [references/getting-started.md](${base}${SKILL_DIR}/references/getting-started.md).`,
  );

  parts.push(`## Start here`);
  parts.push(
    [
      `- [README](${base}README.md): what the library is, highlights, the live demo, how to run the repo's demo.`,
      `- [INTEGRATION.md](${base}INTEGRATION.md): the executable consumer contract — every import path, prop, command, platform limit and migration note.`,
      `- [llms-full.txt](${base}llms-full.txt): the skill and the key contract sections inlined in one file.`,
      `- [AGENTS.md](${base}AGENTS.md): maintainer rules for this repository (contributors only; consumers use the skill).`,
      `- [theme/solid-glass.json](${base}theme/solid-glass.json): the pinned theme tokens.`,
    ].join("\n"),
  );

  parts.push(`## Agent skill`);
  parts.push(
    [
      `- [skills/nsh-solid-glass/SKILL.md](${base}${SKILL_FILE}): the consumer skill — when to use, entry points, non-negotiables, Liquid Glass, icons, testing practice, gates, pins.`,
      ...references.map(
        (name) => `- [references/${name}](${base}${SKILL_DIR}/references/${name}): ${referenceSummary(name)}`,
      ),
    ].join("\n"),
  );

  parts.push(`## Contract sections — INTEGRATION.md`);
  const links = [];
  for (const [heading, description] of CONTRACT_SECTIONS) {
    headingIndex(integration.split("\n"), heading, "INTEGRATION.md");
    links.push(`- [${heading.replace(/^#+\s*/, "")}](${anchorUrl("INTEGRATION.md", heading)}): ${description}`);
  }
  parts.push(links.join("\n"));

  parts.push(`## Research, standards and gates`);
  const extra = [
    `- [research/testing-practice.md](${base}research/testing-practice.md): the one-app-per-test rule (upstream longbridge/nsh#9240), measurements, runner facts, the gate and its boundaries.`,
    `- [research/liquid-glass.md](${base}research/liquid-glass.md): the Liquid Glass study — native glass tiers, tints, deviations and platform limits.`,
    `- [research/platform-matrix-0.10.md](${base}research/platform-matrix-0.10.md): per-platform blur, corners, window chrome, safe areas, fallback; measured vs documented-only hosts.`,
    `- [research/solid-glass-ai-parity.md](${base}research/solid-glass-ai-parity.md): the upstream → native AI Elements parity matrix and recorded deviations.`,
    `- [research/reactbits.md](${base}research/reactbits.md): the effects study.`,
  ];
  if (iconsDoc) {
    extra.push(`- [docs/ICONS.md](${base}docs/ICONS.md): the app icon standard — Vitro, LOGO-only, macOS squircle Liquid Glass across every platform.`);
  } else {
    extra.push(`- [App icon standard — skill reference](${base}${SKILL_DIR}/references/icons.md): the Vitro standard (LOGO-only, macOS squircle Liquid Glass, \`vitro new/render/export\`); \`docs/ICONS.md\` is the planned canonical document in change #206.`);
  }
  parts.push(extra.join("\n"));

  parts.push(`## Optional`);
  parts.push(
    [
      `- [docs/screenshots](${base}docs/screenshots): the 12 README screenshots captured on a live macOS AppKit host.`,
      `- [LICENSE](${base}LICENSE) · [NOTICE](${base}NOTICE): MIT license and attribution.`,
    ].join("\n"),
  );

  return `${parts.join("\n\n")}\n`;
}

function referenceSummary(name) {
  const map = {
    "getting-started.md": "install via submodule + local barrel, nsh.json wiring, a minimal AppShell app, verify commands, and the honest nsh add audit.",
    "components.md": "choosing and composing the shells, SmallWindow, PreviewPanel, AIChatView, DecisionCard, ChartStatCard and the kit families.",
    "layout-and-theming.md": "tokens, materials, continuous corners, the MOTION vocabulary, bilingual copy, brand, width/safe-area/back behaviour, platform truth.",
    "liquid-glass.md": "the nsh#9376 Liquid Glass best practices: where glass belongs, tint table, transparent background + glassTintColor, regular under text, own edge, interactive on the pressable view, no window-sized glass, the library's recorded exception.",
    "icons.md": "the Vitro icon standard: LOGO-only artwork, macOS squircle continuous-corner glass icon across platforms, exact vitro commands and limits.",
    "testing.md": "one app per test (longbridge/nsh#9240), the check-test-practice.mjs --root gate and harness patterns.",
    "gates.md": "the consumer gates, the repo-internal gates and the minimum consumer CI.",
    "upgrading.md": "pin/upgrade a tag, read the migration notes, re-run gates, nsh runtime pin.",
  };
  return map[name] ?? "skill reference";
}

/** Build `llms-full.txt`: skill + README + INTEGRATION excerpts + research,
 * bounded to `options.maxBytes` (default MAX_FULL_BYTES). */
export function buildFull(root, options = {}) {
  const read = options.read ?? fileRead(root);
  const exists = options.exists ?? ((rel) => existsSync(join(root, rel)));
  const base = options.base ?? BASE_URL;
  const maxBytes = options.maxBytes ?? MAX_FULL_BYTES;
  const { release } = repoFacts(read);
  const skill = read(SKILL_FILE);
  if (skill === null) throw new Error(`${SKILL_FILE} is missing`);
  const readme = read("README.md");
  if (readme === null) throw new Error("README.md is missing");
  const integration = read("INTEGRATION.md");
  if (integration === null) throw new Error("INTEGRATION.md is missing");
  const testing = read("research/testing-practice.md");
  if (testing === null) throw new Error("research/testing-practice.md is missing");
  const references = listedReferences(skill);
  for (const name of references) {
    if (!exists(`${SKILL_DIR}/references/${name}`)) throw new Error(`${SKILL_DIR}/references/${name} is listed in SKILL.md but missing`);
  }

  const header = [
    `# nsh-solid-glass`,
    ``,
    `> Solid Glass — a shadcn/ui theme rebuilt as a native NSH component library (280 public components in 39 modules, three window shells on one contract, SmallWindow, PreviewPanel, theme/solid-glass.json, an agent skill). NSH-only, pinned to nsh 0.11.1.`,
    ``,
    `Release ${release} · nsh 0.11.1 · MIT · docs site ${SITE_URL}`,
    ``,
    `This file inlines the consumer skill, every reference it lists, the README, the key INTEGRATION.md sections and research/testing-practice.md. The migration-note history in INTEGRATION.md §6 is not inlined; read it at ${base}INTEGRATION.md#6-pins-tags-and-version-policy.`,
  ].join("\n");

  const blocks = [];
  // Strip trailing whitespace from every inlined line (README.md carries a
  // deliberate double-space line break) so `git diff --check` stays clean.
  const clean = (body) => body.replace(/[ \t]+$/gm, "").trim();
  const add = (title, body, source) => {
    blocks.push(`${title}\n\nSource: ${source}\n\n${clean(body)}`);
  };

  add(`# Part 1 — Agent skill`, skill, `${base}${SKILL_FILE}`);
  for (const name of references) {
    const text = read(`${SKILL_DIR}/references/${name}`);
    add(`# Skill reference — ${name}`, text, `${base}${SKILL_DIR}/references/${name}`);
  }
  add(`# Part 2 — README`, readme, `${base}README.md`);
  for (const [start, end] of FULL_EXCERPTS) {
    const body = sliceSection(integration, start, end, "INTEGRATION.md");
    add(`# INTEGRATION.md — ${start.replace(/^#+\s*/, "")}`, body, `${anchorUrl("INTEGRATION.md", start)}`);
  }
  add(`# Part 3 — Research — testing practice`, testing, `${base}research/testing-practice.md`);
  if (exists("docs/ICONS.md")) {
    add(`# Part 4 — App icon standard`, read("docs/ICONS.md"), `${base}docs/ICONS.md`);
  } else {
    blocks.push(
      `# App icon standard\n\nSource: ${base}${SKILL_DIR}/references/icons.md\n\n\`docs/ICONS.md\` is the planned canonical icon standard (change #206); until it lands the self-contained rules are the \`icons.md\` skill reference inlined above.`,
    );
  }

  const out = `${header}\n\n---\n\n${blocks.join("\n\n---\n\n")}\n`;
  const bytes = Buffer.byteLength(out, "utf8");
  if (bytes > maxBytes) {
    throw new Error(`llms-full.txt would be ${bytes} bytes, over the ${maxBytes}-byte bound; trim an inlined section`);
  }
  return out;
}

/** Generate both files in memory for `root`. */
export function generate(root = repo, options = {}) {
  return { index: buildIndex(root, options), full: buildFull(root, options) };
}

/** Compare the generated output with the files on disk. */
export function staleProblems(root = repo, options = {}) {
  const problems = [];
  let generated;
  try {
    generated = generate(root, options);
  } catch (error) {
    return [`gen-llms: ${String(error.message ?? error)}`];
  }
  for (const [name, text] of [
    ["llms.txt", generated.index],
    ["llms-full.txt", generated.full],
  ]) {
    const path = join(root, name);
    if (!existsSync(path)) {
      problems.push(`${name}: missing — run node scripts/gen-llms.mjs`);
      continue;
    }
    if (readFileSync(path, "utf8") !== text) problems.push(`${name}: stale — run node scripts/gen-llms.mjs`);
  }
  return problems;
}

// ---------------------------------------------------------------------------
// Self-test
// ---------------------------------------------------------------------------

function writeFixture(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    const path = join(root, rel);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
}

const FIXTURE_INTEGRATION = [
  "## 1. The public layer",
  "public layer body",
  "### Which layout",
  "which layout body",
  "#### Three skins, one contract",
  "skins body",
  "#### Workspace options",
  "workspace options body (not inlined)",
  "### Component catalog",
  "catalog body",
  "### Consumer API details (sg-v1.4.0)",
  "api body",
  "### Motion, page transition, language and labels",
  "motion body",
  "## 2. Consume it: git submodule + one local barrel",
  "consume body (not inlined)",
  "#### SmallWindow (compact native-material window)",
  "small window body",
  "#### Private showcase (`PreviewPanel`)",
  "preview panel body",
  "## 3. Theme and brand overrides",
  "theme body",
  "### Liquid Glass controls (sg-v1.5.0 surface)",
  "liquid body",
  "## 4. Component inventory and what consumers still own",
  "inventory body",
  "## 5. Platform matrix",
  "platform body",
  "### Style lint for consumer apps",
  "lint body",
  "### Testing practice for consumer apps (one app per test, nsh#9240)",
  "testing body",
  "## 6. Pins, tags and version policy",
  "- **Migration notes for `sg-v1.0.0`:** old history Android API 31 text.",
  "## 7. Gates and CI",
  "gates body",
  "## 8. Consumer migration slices",
  "slices body",
  "## 9. What a consumer provides",
  "consumer body",
  "## 10. Agent docs & distribution",
  "agent docs body",
  "### The `nsh add` audit",
  "audit body",
  "- **Migration notes for the next release",
  "next release note",
].join("\n");

const FIXTURE_SKILL = [
  "---",
  "name: nsh-solid-glass",
  "description: fixture",
  "---",
  "# Skill",
  "",
  "[a](references/getting-started.md) [b](references/gates.md)",
  "",
].join("\n");

function fixtureFiles(overrides = {}) {
  const files = {
    "src/sg/version.ts": 'export const SG_VERSION = "1.2.3";\nexport const SG_RELEASE = `sg-v${SG_VERSION}`;\n',
    "nsh.json": '{ "name": "fixture", "version": "1.2.3" }\n',
    "README.md": "# fixture readme\n",
    "INTEGRATION.md": `${FIXTURE_INTEGRATION}\n`,
    "research/testing-practice.md": "# testing fixture\n",
    [`${SKILL_FILE}`]: FIXTURE_SKILL,
    [`${SKILL_DIR}/references/getting-started.md`]: "# getting started fixture\n",
    [`${SKILL_DIR}/references/gates.md`]: "# gates fixture\n",
    "AGENTS.md": "# agents fixture\n",
    "theme/solid-glass.json": "{}\n",
    "research/liquid-glass.md": "# liquid fixture\n",
    "research/platform-matrix-0.10.md": "# platform fixture\n",
    "research/solid-glass-ai-parity.md": "# ai parity fixture\n",
    "research/reactbits.md": "# reactbits fixture\n",
    "LICENSE": "MIT\n",
    "NOTICE": "notice\n",
    "docs/screenshots/README.md": "screenshots\n",
    [`${SKILL_DIR}/references/icons.md`]: "# icons fixture\n",
    ...overrides,
  };
  return files;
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
  const throws = (fn, needle) => {
    try {
      fn();
      return false;
    } catch (error) {
      return String(error.message ?? error).includes(needle);
    }
  };
  const root = mkdtempSync(join(tmpdir(), "sg-gen-llms-"));
  try {
    // Slugs follow GitHub's anchor rule on the real contract headings.
    const slugs = [
      ["## 1. The public layer", "1-the-public-layer"],
      ["#### Three skins, one contract", "three-skins-one-contract"],
      ["### Liquid Glass controls (sg-v1.5.0 surface)", "liquid-glass-controls-sg-v150-surface"],
      ["#### Rail collapse state (`defaultCollapsed` / `onCollapsedChange`)", "rail-collapse-state-defaultcollapsed--oncollapsedchange"],
      ["### Testing practice for consumer apps (one app per test, nsh#9240)", "testing-practice-for-consumer-apps-one-app-per-test-nsh9240"],
      ["### SmallWindow (compact native-material window)", "smallwindow-compact-native-material-window"],
      ["### The `nsh add` audit", "the-nsh-add-audit"],
    ];
    for (const [heading, expected] of slugs) {
      check(`slugify "${heading}"`, slugify(heading) === expected, slugify(heading));
    }
    check("anchorUrl composes blob/main + anchor", anchorUrl("INTEGRATION.md", "## 1. The public layer") === `${BASE_URL}INTEGRATION.md#1-the-public-layer`);

    // Slice extraction is exact and throws on missing/duplicate markers.
    const sliced = sliceSection(FIXTURE_INTEGRATION, "### Which layout", "#### Workspace options");
    check("slice includes the start heading and body", sliced.startsWith("### Which layout") && sliced.includes("which layout body"));
    check("slice excludes the end marker", !sliced.includes("Workspace options"));
    check("prefix end marker stops the next-release note", sliceSection(FIXTURE_INTEGRATION, "## 10. Agent docs & distribution", "- **Migration notes for").endsWith("audit body"));
    check("missing start heading throws", throws(() => sliceSection(FIXTURE_INTEGRATION, "### Nope", "## 8. Consumer migration slices"), "required heading not found"));
    check("missing end marker throws", throws(() => sliceSection(FIXTURE_INTEGRATION, "### Which layout", "### Nope"), "end marker not found"));
    check("duplicate heading throws", throws(() => sliceSection("### A\nx\n### A\ny\n", "### A", "### A"), "not unique"));

    // buildIndex on the fixture.
    const files = fixtureFiles();
    writeFixture(root, files);
    const index = buildIndex(root);
    check("index starts with the H1 title", index.startsWith("# nsh-solid-glass\n"));
    check("index has the blockquote summary", index.includes("\n> Solid Glass — "));
    check("index names the version from src/sg/version.ts", index.includes("Release sg-v1.2.3") && index.includes("The current pin is `sg-v1.2.3`"));
    check("index links README with an absolute blob URL", index.includes(`[README](${BASE_URL}README.md)`));
    check("index links the skill and every listed reference", index.includes(`(${BASE_URL}${SKILL_FILE})`) && index.includes(`(${BASE_URL}${SKILL_DIR}/references/getting-started.md)`) && index.includes(`(${BASE_URL}${SKILL_DIR}/references/gates.md)`));
    check("index lists an INTEGRATION section with its computed anchor", index.includes(`[1. The public layer](${BASE_URL}INTEGRATION.md#1-the-public-layer)`));
    check("index links research/testing-practice.md", index.includes(`[research/testing-practice.md](${BASE_URL}research/testing-practice.md)`));
    check("index points at AGENTS.md as maintainer-only", index.includes(`[AGENTS.md](${BASE_URL}AGENTS.md)`));
    check("index states the nsh add audit blocker", index.includes("There is no verified `nsh add` recipe on nsh 0.11.1"));
    check("without docs/ICONS.md the index points at the icons reference with the planned-doc note", index.includes(`[App icon standard — skill reference](${BASE_URL}${SKILL_DIR}/references/icons.md)`) && !index.includes(`${BASE_URL}docs/ICONS.md`));
    check("index never links docs/ICONS.md when the file is missing", !/\]\([^)]*docs\/ICONS\.md\)/.test(index));

    // Every GitHub blob link in the index maps to a real fixture file (ignoring anchors
    // and the generated llms-full.txt, which the generator itself writes).
    const linked = [...index.matchAll(/\]\((https:\/\/github\.com\/jixoai\/nsh-solid-glass\/blob\/main\/[^)#]+)(?:#[^)]*)?\)/g)]
      .map((m) => m[1])
      .filter((url) => url !== `${BASE_URL}llms-full.txt`);
    check("every blob link resolves to an existing file in the fixture", linked.length > 0 && linked.every((url) => existsSync(join(root, url.slice(BASE_URL.length)))), linked.filter((url) => !existsSync(join(root, url.slice(BASE_URL.length)))).join(", "));
    check("index is deterministic", buildIndex(root) === index);

    // docs/ICONS.md present → linked.
    writeFixture(root, { "docs/ICONS.md": "# Icon standard fixture\n" });
    const withIcons = buildIndex(root);
    check("with docs/ICONS.md the index links it", withIcons.includes(`[docs/ICONS.md](${BASE_URL}docs/ICONS.md)`));
    rmSync(join(root, "docs/ICONS.md"));

    // Missing inputs throw with a clear message.
    check("missing SKILL.md throws naming the file", (() => {
      const dir = mkdtempSync(join(tmpdir(), "sg-gen-llms-x-"));
      writeFixture(dir, fixtureFiles());
      rmSync(join(dir, SKILL_FILE));
      const hit = throws(() => buildIndex(dir), "SKILL.md is missing");
      rmSync(dir, { recursive: true, force: true });
      return hit;
    })());
    check("listed reference missing throws naming it", (() => {
      const dir = mkdtempSync(join(tmpdir(), "sg-gen-llms-y-"));
      writeFixture(dir, fixtureFiles());
      rmSync(join(dir, `${SKILL_DIR}/references/gates.md`));
      const hit = throws(() => buildIndex(dir), "references/gates.md is listed in SKILL.md but missing");
      rmSync(dir, { recursive: true, force: true });
      return hit;
    })());
    check("missing INTEGRATION heading throws naming it", (() => {
      const dir = mkdtempSync(join(tmpdir(), "sg-gen-llms-z-"));
      writeFixture(dir, fixtureFiles({ "INTEGRATION.md": "## 1. The public layer\nonly\n" }));
      const hit = throws(() => buildIndex(dir), "required heading not found");
      rmSync(dir, { recursive: true, force: true });
      return hit;
    })());

    // buildFull on the fixture.
    const full = buildFull(root);
    check("full starts with the header and version", full.startsWith("# nsh-solid-glass\n") && full.includes("Release sg-v1.2.3 · nsh 0.11.1 · MIT"));
    check("full inlines the skill and every listed reference", full.includes("# Skill") && full.includes("# getting started fixture") && full.includes("# gates fixture"));
    check("full inlines README.md", full.includes("# fixture readme"));
    check("full inlines the Which layout excerpt with its source anchor", full.includes("# INTEGRATION.md — Which layout") && full.includes(`${BASE_URL}INTEGRATION.md#which-layout`));
    check("full inlines the gates excerpt", full.includes("# INTEGRATION.md — 7. Gates and CI") && full.includes("gates body"));
    check("full inlines the agent docs section and the nsh add audit", full.includes("agent docs body") && full.includes("audit body"));
    check("full does not inline the migration-note history", !full.includes("old history Android API 31 text") && !full.includes("next release note"));
    check("full does not inline non-excerpt sections", !full.includes("workspace options body (not inlined)") && !full.includes("consume body (not inlined)") && !full.includes("inventory body"));
    check("full inlines research/testing-practice.md", full.includes("# testing fixture"));
    check("full notes docs/ICONS.md is planned when absent", full.includes("`docs/ICONS.md` is the planned canonical icon standard"));
    check("full stays under the bound on the fixture", Buffer.byteLength(full, "utf8") < MAX_FULL_BYTES);
    check("full throws over the bound", throws(() => buildFull(root, { maxBytes: 100 }), "over the 100-byte bound"));
    check("full is deterministic", buildFull(root) === full);
    writeFixture(root, { "docs/ICONS.md": "# Icon standard fixture\n" });
    check("full inlines docs/ICONS.md when present", buildFull(root).includes("# Part 4 — App icon standard\n\nSource: " + BASE_URL + "docs/ICONS.md") && buildFull(root).includes("# Icon standard fixture"));
    rmSync(join(root, "docs/ICONS.md"));

    // write + staleProblems.
    const gen = generate(root);
    check("generate returns index and full", gen.index === index && gen.full === full);
    check("staleProblems reports both files missing before writing", staleProblems(root).length === 2);
    writeFileSync(join(root, "llms.txt"), gen.index);
    writeFileSync(join(root, "llms-full.txt"), gen.full);
    check("staleProblems is clean when both match", staleProblems(root).length === 0);
    writeFileSync(join(root, "llms.txt"), "# stale\n");
    const stale = staleProblems(root);
    check("staleProblems names a stale llms.txt", stale.length === 1 && stale[0].startsWith("llms.txt: stale"));
    check("staleProblems reports a missing llms-full.txt", (() => {
      rmSync(join(root, "llms-full.txt"));
      return staleProblems(root).some((p) => p.startsWith("llms-full.txt: missing"));
    })());
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  if (failed > 0) {
    console.error(`gen-llms self-test: ${failed} failure(s)`);
    return 1;
  }
  console.log(`gen-llms self-test: ${total} checks passed`);
  return 0;
}

const invoked = process.argv[1] !== undefined && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (invoked) {
  if (process.argv.includes("--self-test")) process.exit(selfTest());
  if (process.argv.includes("--help")) {
    console.log("usage: node scripts/gen-llms.mjs [--check] [--self-test]");
    process.exit(0);
  }
  if (process.argv.includes("--check")) {
    const problems = staleProblems(repo);
    if (problems.length > 0) {
      for (const problem of problems) console.error(`gen-llms: ${problem}`);
      process.exit(1);
    }
    console.log("gen-llms: clean — llms.txt and llms-full.txt match their sources");
    process.exit(0);
  }
  try {
    const { index, full } = generate(repo);
    writeFileSync(join(repo, "llms.txt"), index);
    writeFileSync(join(repo, "llms-full.txt"), full);
    console.log(`gen-llms: wrote llms.txt (${Buffer.byteLength(index, "utf8")} bytes) and llms-full.txt (${Buffer.byteLength(full, "utf8")} bytes)`);
    process.exit(0);
  } catch (error) {
    console.error(`gen-llms: ${String(error.message ?? error)}`);
    process.exit(1);
  }
}
