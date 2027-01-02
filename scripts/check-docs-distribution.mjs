#!/usr/bin/env node
/**
 * Docs distribution gate: the consumer skill, llms.txt/llms-full.txt, the
 * docs-site staging, the README/INTEGRATION pointers and CI wiring stay in
 * sync with the repo.
 *
 * Rules:
 *   (a) `skills/nsh-solid-glass/SKILL.md` has frontmatter with `name:
 *       nsh-solid-glass` and a non-empty `description`; every `references/*.md`
 *       link it lists exists, and every reference file on disk is listed.
 *   (b) `llms.txt` links: every GitHub blob URL maps back to a real repo file
 *       (directories such as `docs/screenshots` must exist); no site URL link
 *       is broken against the staged path list.
 *   (c) `llms.txt` and `llms-full.txt` match `scripts/gen-llms.mjs` (stale
 *       output fails with the regenerate command).
 *   (d) `scripts/publish-pages.sh` stages `llms.txt`, `llms-full.txt`,
 *       `skills` and `docs` at the gh-pages root before `web-boot.mjs` runs.
 *   (e) all 12 READMEs and the INTEGRATION.md "Agent docs & distribution"
 *       section mention the skill path and `llms.txt`; INTEGRATION has the
 *       `nsh add` audit subsection.
 *   (f) `.github/workflows/ci.yml` runs `gen-llms.mjs --check` + `--self-test`
 *       and this gate + `--self-test`.
 *   (g) Current-tree byte-count claims for `llms.txt` / `llms-full.txt` in
 *       `AGENTS.md` and `INTEGRATION.md` (lines that are not frozen migration
 *       notes) name the actual committed file size.
 *
 *   node scripts/check-docs-distribution.mjs              # scan this repo
 *   node scripts/check-docs-distribution.mjs --self-test  # prove the rules fire
 *   node scripts/check-docs-distribution.mjs --root <dir> # scan another checkout
 *
 * Exit codes: 0 clean, 1 hits, 2 missing root.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { BASE_URL, CONTRACT_SECTIONS, FULL_EXCERPTS, SITE_URL, generate, staleProblems } from "./gen-llms.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");
const SKILL_FILE = "skills/nsh-solid-glass/SKILL.md";
const SKILL_REFS = "skills/nsh-solid-glass/references";
const SUBSTANTIVE_REFS = ["getting-started.md", "components.md", "layout-and-theming.md", "liquid-glass.md", "icons.md", "testing.md", "gates.md", "upgrading.md"];
const READMES = ["README.md", "README.zh-CN.md", "README.zh-TW.md", "README.ja.md", "README.ko.md", "README.de.md", "README.fr.md", "README.es.md", "README.it.md", "README.pt-BR.md", "README.ru.md", "README.ar.md"];
const STAGED = ["llms.txt", "llms-full.txt", "skills", "docs"];

/** Frontmatter of SKILL.md: name + non-empty description between `---` lines. */
export function skillFrontmatter(text) {
  const problems = [];
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!match) return ["SKILL.md: frontmatter (--- name/description ---) is missing"];
  const body = match[1];
  const name = /^name:\s*(.+)$/m.exec(body)?.[1]?.trim();
  const description = /^description:\s*(.+)$/m.exec(body)?.[1]?.trim();
  if (name !== "nsh-solid-glass") problems.push(`SKILL.md: frontmatter name must be nsh-solid-glass (got ${name ?? "none"})`);
  if (!description || description.length < 40) problems.push("SKILL.md: frontmatter description is missing or too short");
  if (!/^description:\s*['"]/m.test(body)) problems.push("SKILL.md: description must be a single quoted YAML line (nsh skill convention)");
  return problems;
}

/** Reference links listed in SKILL.md. */
export function listedReferences(skillText) {
  const names = new Set();
  for (const match of skillText.matchAll(/\]\(references\/([A-Za-z0-9._-]+\.md)\)/g)) names.add(match[1]);
  return [...names].sort();
}

/** Rule (a): SKILL.md frontmatter, listed references exist, no unlisted file. */
export function skillProblems(read, exists, listDir = null) {
  const problems = [];
  const skill = read(SKILL_FILE);
  if (skill === null) return [`${SKILL_FILE}: missing`];
  problems.push(...skillFrontmatter(skill));
  const listed = listedReferences(skill);
  if (listed.length === 0) problems.push(`${SKILL_FILE}: lists no references/*.md links`);
  for (const name of listed) {
    if (!exists(`${SKILL_REFS}/${name}`)) problems.push(`${SKILL_FILE}: lists references/${name} but the file is missing`);
  }
  for (const name of SUBSTANTIVE_REFS) {
    if (!listed.includes(name)) problems.push(`${SKILL_FILE}: must list references/${name}`);
  }
  if (listDir) {
    for (const name of listDir(SKILL_REFS)) {
      if (name.endsWith(".md") && !listed.includes(name)) problems.push(`${SKILL_REFS}/${name}: reference file is not listed in SKILL.md`);
    }
  }
  return problems;
}

/** Rule (b): every GitHub blob link in llms.txt maps to a real path. */
export function indexLinkProblems(index, exists) {
  const problems = [];
  const urls = [];
  for (const match of index.matchAll(/\]\((https:\/\/github\.com\/jixoai\/nsh-solid-glass\/blob\/main\/[^)\s]+)\)/g)) urls.push(match[1]);
  if (urls.length === 0) return ["llms.txt: no GitHub blob links found"];
  for (const url of urls) {
    const rest = url.slice(BASE_URL.length);
    const path = rest.split("#")[0];
    if (!path || /^[a-z]+:/.test(rest) || path.startsWith("/")) {
      problems.push(`llms.txt: link is not a repo path: ${url}`);
      continue;
    }
    if (!exists(path)) problems.push(`llms.txt: link target does not exist in the repo: ${path} (${url})`);
  }
  const siteLinks = [...index.matchAll(/\]\((https:\/\/nsh-solid-glass\.jixoai\.com\/?[^)\s]*)\)/g)].map((m) => m[1]);
  for (const url of siteLinks) {
    const path = url.slice(SITE_URL.length).replace(/\/$/, "");
    if (path && !exists(path)) {
      problems.push(`llms.txt: site link points at a path not staged from this repo: ${path}`);
    }
  }
  return problems;
}

/** Rule (c): llms.txt / llms-full.txt in sync with gen-llms.mjs. */
export function syncProblems(root, options = {}) {
  return staleProblems(root, options);
}

/** Rule (d): publish-pages.sh stages llms.txt, llms-full.txt, skills/ and docs/ before web-boot.
 * A staging line is a real copy command naming the path and the staged worktree
 * (`cp`/`rsync`/`tar`/`install` plus `$wt` on the same line — an `echo`/`[ -s ]`
 * guard or comment that merely mentions the names does not count). Boundary:
 * a multi-line shell loop that copies an unnamed loop variable is not recognised;
 * stage in a same-line command. */
export function publishProblems(publishScript) {
  const problems = [];
  if (publishScript === null) return ["scripts/publish-pages.sh: missing"];
  const lines = publishScript.split(/\r?\n/).filter((line) => !/^\s*#/.test(line) && !/^\s*(?:echo|printf)\b/.test(line));
  const COPY_TOOL = /\b(?:cp|rsync|tar|install)\b/;
  const WORKTREE = /\$wt\b|\$\{wt\}/;
  const nameRe = (name) => new RegExp(`\\b${name.replace(".", "\\.")}\\b`);
  const firstStage = (name) => {
    const re = nameRe(name);
    return lines.findIndex((line) => re.test(line) && WORKTREE.test(line) && COPY_TOOL.test(line));
  };
  for (const name of STAGED) {
    if (firstStage(name) < 0) problems.push(`scripts/publish-pages.sh: does not stage ${name} at the site root`);
  }
  const bootAt = lines.findIndex((line) => line.includes("web-boot.mjs"));
  if (bootAt < 0) problems.push("scripts/publish-pages.sh: does not run scripts/web-boot.mjs");
  else {
    for (const name of STAGED) {
      const at = firstStage(name);
      if (at >= 0 && at > bootAt) {
        problems.push(`scripts/publish-pages.sh: stages ${name} after web-boot.mjs (stage the docs before the boot transform)`);
      }
    }
  }
  return problems;
}

/** Rule (e): READMEs and INTEGRATION point at the skill and llms.txt. */
export function pointerProblems(readmes, integration) {
  const problems = [];
  for (const [name, text] of Object.entries(readmes)) {
    if (text === null) {
      problems.push(`${name}: missing`);
      continue;
    }
    if (!text.includes("llms.txt")) problems.push(`${name}: does not mention llms.txt`);
    if (!text.includes("skills/nsh-solid-glass/SKILL.md")) problems.push(`${name}: does not mention skills/nsh-solid-glass/SKILL.md`);
    if (!text.includes(SITE_URL)) problems.push(`${name}: does not mention the docs site ${SITE_URL}`);
  }
  if (integration === null) problems.push("INTEGRATION.md: missing");
  else {
    if (!/^## 10\. Agent docs & distribution/m.test(integration)) problems.push("INTEGRATION.md: no \"## 10. Agent docs & distribution\" section");
    if (!integration.includes("skills/nsh-solid-glass/SKILL.md")) problems.push("INTEGRATION.md: section 10 does not name the skill");
    if (!integration.includes("llms.txt")) problems.push("INTEGRATION.md: does not mention llms.txt");
    if (!/^### The `nsh add` audit/m.test(integration)) problems.push("INTEGRATION.md: no \"### The `nsh add` audit\" subsection");
    if (!integration.includes(SITE_URL)) problems.push("INTEGRATION.md: section 10 does not name the docs site");
  }
  return problems;
}

/** Rule (f): CI runs gen-llms and this gate (+ self-tests). */
export function ciProblems(ciYaml) {
  const problems = [];
  if (ciYaml === null) return [".github/workflows/ci.yml: missing"];
  const lines = ciYaml.split(/\r?\n/).filter((line) => !/^\s*#/.test(line));
  const runs = (script, args) =>
    lines.some((line) => {
      const at = line.indexOf(`node scripts/${script}`);
      if (at < 0) return false;
      const rest = line.slice(at + `node scripts/${script}`.length).trim();
      return args ? rest.includes(args) : rest === "" || rest.startsWith("#");
    });
  const checks = [
    ["gen-llms.mjs --check", runs("gen-llms.mjs", "--check")],
    ["gen-llms.mjs --self-test", runs("gen-llms.mjs", "--self-test")],
    ["check-docs-distribution.mjs", runs("check-docs-distribution.mjs", null)],
    ["check-docs-distribution.mjs --self-test", runs("check-docs-distribution.mjs", "--self-test")],
  ];
  for (const [label, ok] of checks) {
    if (!ok) problems.push(`.github/workflows/ci.yml: does not run ${label}`);
  }
  return problems;
}

function readFrom(root) {
  return (rel) => {
    try {
      return readFileSync(join(root, rel), "utf8");
    } catch {
      return null;
    }
  };
}

function existsFrom(root) {
  return (rel) => existsSync(join(root, rel));
}

function listDirFrom(root) {
  return (rel) => {
    try {
      return readdirSync(join(root, rel), { withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => entry.name);
    } catch {
      return [];
    }
  };
}

/** Rule (g): current-tree `llms.txt` / `llms-full.txt` byte-count claims
 * (outside frozen migration notes) match the real files. A claim is a
 * backticked file name followed by a byte number with space thousands
 * separators (`llms.txt` 10 570 B). Lines starting `- **Migration notes for`
 * are frozen history and are skipped. */
export function byteCountProblems(read, exists) {
  const problems = [];
  const sizes = {};
  for (const name of ["llms.txt", "llms-full.txt"]) {
    if (!exists(name)) {
      problems.push(`${name}: missing — run node scripts/gen-llms.mjs`);
      continue;
    }
    const text = read(name);
    sizes[name] = text === null ? null : Buffer.byteLength(text, "utf8");
  }
  if (problems.length > 0) return problems;
  const claims = [
    [/`llms\.txt` (\d[\d ]*) B/g, "llms.txt"],
    [/`llms-full\.txt` (\d[\d ]*) B/g, "llms-full.txt"],
  ];
  for (const doc of ["AGENTS.md", "INTEGRATION.md"]) {
    const text = read(doc);
    if (text === null) continue;
    for (const [number, line] of text.split("\n").entries()) {
      if (/^- \*\*Migration notes for/.test(line)) continue;
      for (const [re, name] of claims) {
        re.lastIndex = 0;
        for (const match of line.matchAll(re)) {
          const claimed = Number(match[1].replace(/ /g, ""));
          if (claimed !== sizes[name]) {
            problems.push(`${doc}:${number + 1}: says ${name} is ${match[1]} B but the file is ${sizes[name]} B`);
          }
        }
      }
    }
  }
  return problems;
}

/** Run every rule for `root`. */
export function distributionProblems(root = repo) {
  const read = readFrom(root);
  const exists = existsFrom(root);
  const problems = [
    ...skillProblems(read, exists, listDirFrom(root)),
    ...(() => {
      const index = read("llms.txt");
      if (index === null) return ["llms.txt: missing — run node scripts/gen-llms.mjs"];
      if (read("llms-full.txt") === null) return ["llms-full.txt: missing — run node scripts/gen-llms.mjs"];
      return indexLinkProblems(index, exists);
    })(),
    ...syncProblems(root),
    ...publishProblems(read("scripts/publish-pages.sh")),
    ...pointerProblems(Object.fromEntries(READMES.map((name) => [name, read(name)])), read("INTEGRATION.md")),
    ...ciProblems(read(".github/workflows/ci.yml")),
    ...byteCountProblems(read, exists),
  ];
  return problems;
}

// ---------------------------------------------------------------------------
// Self-test
// ---------------------------------------------------------------------------

const GOOD_SKILL = [
  "---",
  "name: nsh-solid-glass",
  "description: 'A long enough description for the Solid Glass consumer skill fixture text.'",
  "---",
  "# Skill",
  "",
  ...SUBSTANTIVE_REFS.map((name) => `- [${name}](references/${name})`),
  "",
].join("\n");
const GOOD_GATES = [
  "cp llms.txt llms-full.txt \"$wt/\"",
  "tar -cf - skills docs | tar -xf - -C \"$wt\"",
  "node scripts/web-boot.mjs \"$wt\"",
].join("\n");
const GOOD_CI = [
  "run: node scripts/gen-llms.mjs --check",
  "run: node scripts/gen-llms.mjs --self-test",
  "run: node scripts/check-docs-distribution.mjs",
  "run: node scripts/check-docs-distribution.mjs --self-test",
].join("\n");

function writeFixture(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    const path = join(root, rel);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
}

const GOOD_INTEGRATION_TAIL = [
  "## 10. Agent docs & distribution",
  "skill skills/nsh-solid-glass/SKILL.md, llms.txt, https://nsh-solid-glass.jixoai.com/",
  "### The `nsh add` audit",
  "blocked",
].join("\n");
// The fixture contract carries every heading the generator indexes and every
// excerpt's start/end marker, in the same order, with a body line under each.
const FIXTURE_INTEGRATION = (() => {
  const lines = ["# Contract"];
  for (const [heading] of CONTRACT_SECTIONS) {
    if (lines.includes(heading)) continue;
    lines.push(heading);
    lines.push(heading.includes("Agent docs & distribution") || heading.includes("nsh add` audit") ? "skill skills/nsh-solid-glass/SKILL.md llms.txt https://nsh-solid-glass.jixoai.com/" : "body");
  }
  for (const [start, end] of FULL_EXCERPTS) {
    if (!lines.includes(start)) lines.push(start, "body");
    if (!lines.includes(end)) lines.push(end, "body");
  }
  return lines.join("\n");
})();

const README_POINTER = "# fixture\n[skill](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · https://nsh-solid-glass.jixoai.com/\n";
const BASE_FIXTURE = {
  "src/sg/version.ts": 'export const SG_VERSION = "1.2.3";\nexport const SG_RELEASE = `sg-v${SG_VERSION}`;\n',
  "nsh.json": '{ "name": "fixture", "version": "1.2.3" }\n',
  ...Object.fromEntries(READMES.map((name) => [name, README_POINTER])),
  "INTEGRATION.md": FIXTURE_INTEGRATION,
  "research/testing-practice.md": "# testing\n",
  "AGENTS.md": "# agents\n",
  [SKILL_FILE]: GOOD_SKILL,
  ...Object.fromEntries(SUBSTANTIVE_REFS.map((name) => [`${SKILL_REFS}/${name}`, `# ${name}\n`])),
  "docs/ICONS.md": "# icons\n",
  "docs/screenshots/README.md": "shots\n",
  "theme/solid-glass.json": "{}\n",
  "research/liquid-glass.md": "# liquid\n",
  "research/platform-matrix-0.10.md": "# matrix\n",
  "research/solid-glass-ai-parity.md": "# parity\n",
  "research/reactbits.md": "# effects\n",
  "LICENSE": "MIT\n",
  "NOTICE": "notice\n",
  "scripts/publish-pages.sh": `#!/usr/bin/env bash\n${GOOD_GATES}\n`,
  ".github/workflows/ci.yml": `name: CI\njobs:\n  verify:\n    steps:\n${GOOD_CI.split("\n").map((line) => `      - ${line}`).join("\n")}\n`,
};

/** Fixed byte sizes for the rule (g) cases (no fixture files needed). */
function freshSizes() {
  const sizes = { tiny: 12345, small: 98765 };
  return sizes;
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
  const root = mkdtempSync(join(tmpdir(), "sg-docs-dist-"));
  const fresh = () => {
    rmSync(root, { recursive: true, force: true });
    mkdirSync(root, { recursive: true });
    writeFixture(root, BASE_FIXTURE);
    const gen = generate(root);
    writeFileSync(join(root, "llms.txt"), gen.index);
    writeFileSync(join(root, "llms-full.txt"), gen.full);
  };
  try {
    // Good fixture passes every rule.
    fresh();
    const good = distributionProblems(root);
    check("good fixture has no problems", good.length === 0, good.join("; "));

    // Rule (a): frontmatter and references.
    check("missing frontmatter fails", skillFrontmatter("# Skill\n").some((p) => p.includes("frontmatter")));
    check("wrong name fails", skillFrontmatter(GOOD_SKILL.replace("name: nsh-solid-glass", "name: other")).some((p) => p.includes("must be nsh-solid-glass")));
    check("short description fails", skillFrontmatter(GOOD_SKILL.replace(/description: '.*'/, "description: short")).some((p) => p.includes("too short")));
    check("unquoted single-line description warning is a problem", skillFrontmatter("---\nname: nsh-solid-glass\ndescription: a long unquoted description that is definitely longer than forty characters\n---\n").some((p) => p.includes("quoted")));
    writeFixture(root, { [SKILL_FILE]: GOOD_SKILL.replace("references/gates.md", "references/missing.md") });
    check("SKILL.md listing a missing reference fails", skillProblems(readFrom(root), existsFrom(root), listDirFrom(root)).some((p) => p.includes("references/missing.md") && p.includes("missing")));
    fresh();
    rmSync(join(root, `${SKILL_REFS}/icons.md`));
    check("a missing required reference file fails", skillProblems(readFrom(root), existsFrom(root), listDirFrom(root)).some((p) => p.includes("references/icons.md") && p.includes("missing")));
    fresh();
    writeFixture(root, { [`${SKILL_REFS}/extra.md`]: "# extra\n" });
    check("an unlisted reference file fails", skillProblems(readFrom(root), existsFrom(root), listDirFrom(root)).some((p) => p.includes("extra.md") && p.includes("not listed")));
    fresh();
    writeFixture(root, { [SKILL_FILE]: GOOD_SKILL.replace("references/upgrading.md", "references/gates.md") });
    check("a required reference dropped from SKILL.md fails", skillProblems(readFrom(root), existsFrom(root), listDirFrom(root)).some((p) => p.includes("references/upgrading.md") && p.includes("must list")));

    // Rule (b): index links.
    const index = readFileSync(join(root, "llms.txt"), "utf8");
    check("a link to a missing file fails", indexLinkProblems(`${index}\n- [x](${BASE_URL}docs/NOFILE.md)\n`, existsFrom(root)).some((p) => p.includes("docs/NOFILE.md")));
    check("an absolute-path link fails", indexLinkProblems(`${index}\n- [x](${BASE_URL}/etc/passwd)\n`, existsFrom(root)).some((p) => p.includes("not a repo path")));
    check("a directory link that exists passes", indexLinkProblems(`${index}\n- [x](${BASE_URL}docs/screenshots)\n`, existsFrom(root)).length === 0);
    check("a site link to a missing staged doc fails", indexLinkProblems(`${index}\n- [x](${SITE_URL}docs/NOFILE.md)\n`, (rel) => rel !== "docs/NOFILE.md" && existsFrom(root)(rel)).some((p) => p.includes("not staged")));
    check("index with no blob links fails", indexLinkProblems("# title\n", existsFrom(root)).some((p) => p.includes("no GitHub blob links")));

    // Rule (c): stale output.
    writeFileSync(join(root, "llms.txt"), "# stale\n");
    check("stale llms.txt fails syncProblems", syncProblems(root).some((p) => p.startsWith("llms.txt: stale")));
    fresh();
    writeFileSync(join(root, "llms-full.txt"), "stale\n");
    check("stale llms-full.txt fails syncProblems", syncProblems(root).some((p) => p.startsWith("llms-full.txt: stale")));
    fresh();
    rmSync(join(root, "llms.txt"));
    check("missing llms.txt fails distributionProblems", distributionProblems(root).some((p) => p.includes("llms.txt: missing")));

    // Rule (d): publish script staging and ordering.
    fresh();
    check("good publish script passes", publishProblems(GOOD_GATES).length === 0);
    check("publish script without llms staging fails", publishProblems("node scripts/web-boot.mjs \"$wt\"").some((p) => p.includes("does not stage llms.txt")));
    check("staging docs after web-boot fails", publishProblems([
      "node scripts/web-boot.mjs \"$wt\"",
      "cp llms.txt llms-full.txt \"$wt/\"",
      "tar -cf - skills docs | tar -xf - -C \"$wt\"",
    ].join("\n")).some((p) => p.includes("after web-boot")));
    check("publish script without web-boot fails", publishProblems("cp llms.txt llms-full.txt \"$wt/\"\ntar -cf - skills docs | tar -xf - -C \"$wt\"\n").some((p) => p.includes("web-boot")));
    check("an echo naming the docs before web-boot does not satisfy staging", publishProblems([
      "echo \"==> Staging agent docs (llms.txt, llms-full.txt, skills/, docs/)\"",
      "node scripts/web-boot.mjs \"$wt\"",
    ].join("\n")).filter((p) => p.includes("does not stage")).length === 4);
    check("echo before web-boot + real cp after web-boot fails the order rule", publishProblems([
      "echo \"==> Staging agent docs (llms.txt, llms-full.txt, skills/, docs/)\"",
      "[ -s \"$root/llms.txt\" ] || die \"llms.txt is missing\"",
      "node scripts/web-boot.mjs \"$wt\"",
      "cp \"$root/llms.txt\" \"$root/llms-full.txt\" \"$wt/\"",
      "cp -R \"$root/skills\" \"$wt/skills\"",
      "cp -R \"$root/docs\" \"$wt/docs\"",
    ].join("\n")).filter((p) => p.includes("after web-boot")).length === 4);
    check("a cp naming the file but not the worktree does not satisfy staging", publishProblems([
      "cp llms.txt llms-full.txt backup/",
      "tar -cf - skills docs | tar -xf - -C \"$wt\"",
      "node scripts/web-boot.mjs \"$wt\"",
    ].join("\n")).some((p) => p.includes("does not stage llms.txt")));

    // Rule (e): README/INTEGRATION pointers.
    const readmes = Object.fromEntries(READMES.map((name) => [name, `[skill](skills/nsh-solid-glass/SKILL.md) llms.txt ${SITE_URL}`]));
    check("good READMEs pass", pointerProblems(readmes, FIXTURE_INTEGRATION).length === 0);
    check("a README without llms.txt fails", pointerProblems({ ...readmes, "README.de.md": "no pointer" }, FIXTURE_INTEGRATION).some((p) => p === "README.de.md: does not mention llms.txt"));
    check("a missing README fails", pointerProblems({ ...readmes, "README.ar.md": null }, FIXTURE_INTEGRATION).some((p) => p.includes("README.ar.md: missing")));
    check("a README without the skill path fails", pointerProblems({ ...readmes, "README.md": `llms.txt ${SITE_URL}` }, FIXTURE_INTEGRATION).some((p) => p.includes("skills/nsh-solid-glass/SKILL.md")));
    check("INTEGRATION without section 10 fails", pointerProblems(readmes, "# Contract\n### The `nsh add` audit\n").some((p) => p.includes("section 10")));
    check("INTEGRATION without the nsh add audit fails", pointerProblems(readmes, "# Contract\n## 10. Agent docs & distribution\nskill llms.txt https://nsh-solid-glass.jixoai.com/\n").some((p) => p.includes("nsh add")));

    // Rule (f): CI wiring.
    check("good CI passes", ciProblems(GOOD_CI).length === 0);
    check("CI missing gen-llms --check fails", ciProblems(GOOD_CI.replace("node scripts/gen-llms.mjs --check", "")).some((p) => p.includes("gen-llms.mjs --check")));
    check("CI missing gen-llms self-test fails", ciProblems(GOOD_CI.replace("node scripts/gen-llms.mjs --self-test", "")).some((p) => p.includes("gen-llms.mjs --self-test")));
    check("CI missing the gate fails", ciProblems(GOOD_CI.replace("node scripts/check-docs-distribution.mjs", "")).some((p) => p.includes("does not run check-docs-distribution.mjs")));
    check("CI missing the gate self-test fails", ciProblems(GOOD_CI.replace("node scripts/check-docs-distribution.mjs --self-test", "")).some((p) => p.includes("check-docs-distribution.mjs --self-test")));
    check("missing ci.yml fails", ciProblems(null).some((p) => p.includes("missing")));

    // Rule (g): documented llms byte counts match the files.
    const BT = String.fromCharCode(96);
    const readTexts = (files) => (rel) => (rel in files ? files[rel] : null);
    const existsFiles = (files) => (rel) => rel in files;
    const sizes = freshSizes();
    check("good llms byte counts pass", byteCountProblems(readTexts({ "llms.txt": "x".repeat(sizes.tiny), "llms-full.txt": "x".repeat(sizes.small), "AGENTS.md": `${BT}llms.txt${BT} ${sizes.tiny} B / ${BT}llms-full.txt${BT} ${sizes.small} B`, "INTEGRATION.md": "" }), existsFiles({ "llms.txt": 1, "llms-full.txt": 1 })).length === 0);
    check("a stale llms-full count fails", byteCountProblems(readTexts({ "llms.txt": "x".repeat(sizes.tiny), "llms-full.txt": "x".repeat(sizes.small), "AGENTS.md": `${BT}llms-full.txt${BT} ${sizes.small - 1} B`, "INTEGRATION.md": "" }), existsFiles({ "llms.txt": 1, "llms-full.txt": 1 })).some((p) => p.includes("AGENTS.md:1") && p.includes("llms-full.txt")));
    check("a stale llms.txt count fails", byteCountProblems(readTexts({ "llms.txt": "x".repeat(sizes.tiny), "llms-full.txt": "x".repeat(sizes.small), "AGENTS.md": "", "INTEGRATION.md": `${BT}llms.txt${BT} ${sizes.tiny + 1} B` }), existsFiles({ "llms.txt": 1, "llms-full.txt": 1 })).some((p) => p.includes("INTEGRATION.md:1") && p.includes("llms.txt")));
    check("a frozen migration-note claim is skipped", byteCountProblems(readTexts({ "llms.txt": "x".repeat(sizes.tiny), "llms-full.txt": "x".repeat(sizes.small), "AGENTS.md": "", "INTEGRATION.md": `- **Migration notes for ${BT}sg-v1.0.0${BT}:** ${BT}llms.txt${BT} ${sizes.tiny + 9} B` }), existsFiles({ "llms.txt": 1, "llms-full.txt": 1 })).length === 0);
    check("a missing llms file fails byteCountProblems", byteCountProblems(readTexts({ "AGENTS.md": "" }), existsFiles({ "llms.txt": 1 })).some((p) => p.includes("llms-full.txt: missing")));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  if (failed > 0) {
    console.error(`docs distribution self-test: ${failed} failure(s)`);
    return 1;
  }
  console.log(`docs distribution self-test: ${total} checks passed`);
  return 0;
}

const invoked = process.argv[1] !== undefined && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (invoked) {
  if (process.argv.includes("--self-test")) process.exit(selfTest());
  if (process.argv.includes("--help")) {
    console.log("usage: node scripts/check-docs-distribution.mjs [--root <dir>] [--self-test]");
    process.exit(0);
  }
  const at = process.argv.indexOf("--root");
  const root = at >= 0 ? resolve(process.argv[at + 1] ?? "") : repo;
  if (!existsSync(root)) {
    console.error(`docs distribution: root does not exist: ${root}`);
    process.exit(2);
  }
  const problems = distributionProblems(root);
  if (problems.length > 0) {
    for (const problem of problems) console.error(`docs distribution: ${problem}`);
    console.error(`docs distribution: ${problems.length} hit(s)`);
    process.exit(1);
  }
  console.log("docs distribution: clean — skill frontmatter and references, llms.txt links and sync, publish staging, README/INTEGRATION pointers, CI wiring");
  process.exit(0);
}
