#!/usr/bin/env node
/**
 * Solid Glass boot screen for the packaged web site.
 *
 * `nsh package --target web` ships a hard-coded boot screen: `nsh-page.<hash>.css`
 * styles `#status` and a `.spinner`, the page markup carries `#status` with a
 * bare `.spinner`, and the runtime hides `#status` once the app runs (and
 * `fail()` fills it with the error screen). CSP `style-src 'self'` forbids
 * inline styles, so the Solid Glass look is a site file linked after the page
 * stylesheet.
 *
 * This script, run on a staged/packaged site directory:
 *   1. Guards the site layout: the packaged `nsh.<digest>.js` runtime module
 *      imports `./browser.<digest>/runtime.js`, and that directory and file
 *      must exist. An empty-content digest (`e3b0c44298`, the SHA-256 of empty
 *      input) means nsh's runtime was installed without its browser host JS
 *      (`~/.nsh/runtime/web/browser`); the publish fails instead of shipping a
 *      site that 404s its browser runtime.
 *   2. Writes `sg-boot.css` derived from `theme/solid-glass.json` dark tokens
 *      (page background/foreground) and the kit `Spinner` geometry: a 22 pt,
 *      2 pt ring in the theme `border` token with one lit quadrant in
 *      `muted-foreground`, rotating over 720 ms (MOTION.slow × 3) on
 *      ease-in-out, with a 0.4 s appear delay so a fast load never flashes.
 *   3. Links `sg-boot.css` in `index.html` right after the `nsh-page.*.css`
 *      stylesheet, and swaps the `#status` inner spinner for
 *      `<div class="sg-spinner" aria-label="Loading"></div>` (keeping `#status`,
 *      its role/aria-live and nsh's `.failed` error screen).
 *
 * The transform is idempotent and adds no inline `<style>`, `style=` or inline
 * script.
 *
 *   node scripts/web-boot.mjs <site-dir>
 *   node scripts/web-boot.mjs <site-dir> --theme <theme.json>
 *   node scripts/web-boot.mjs --self-test
 *
 * Exit codes: 0 clean, 1 error, 2 usage.
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");

/** The SHA-256 prefix of empty content; a `browser.<digest>` with this digest
 * means nsh's browser host modules were missing when the package ran. */
const EMPTY_CONTENT_DIGEST = "e3b0c44298";

/** The theme tokens the boot screen reads (the page is `appearance: dark` in
 * nsh.json; light is a `prefers-color-scheme: light` override). */
const REQUIRED_TOKENS = ["background", "foreground", "border", "muted-foreground"];

/** Read the boot tokens from a theme JSON (cssVars.dark / cssVars.light). */
export function bootTokens(theme) {
  const dark = theme?.cssVars?.dark ?? {};
  const light = theme?.cssVars?.light ?? {};
  for (const token of REQUIRED_TOKENS) {
    if (!dark[token]) throw new Error(`theme: cssVars.dark.${token} is missing`);
    if (!light[token]) throw new Error(`theme: cssVars.light.${token} is missing`);
  }
  return {
    dark: Object.fromEntries(REQUIRED_TOKENS.map((token) => [token, dark[token]])),
    light: Object.fromEntries(REQUIRED_TOKENS.map((token) => [token, light[token]])),
  };
}

/** The site-level Solid Glass boot stylesheet. */
export function bootCss(theme) {
  const { dark, light } = bootTokens(theme);
  return `/* Solid Glass boot screen for the packaged web page (scripts/web-boot.mjs).
   A site file loaded after nsh-page.*.css; colours come from theme/solid-glass.json,
   the spinner geometry from the kit Spinner (22 pt, 2 pt ring, 720 ms ease-in-out). */
html, body { background: ${dark.background}; color: ${dark.foreground}; }
@media (prefers-color-scheme: light) {
  html, body { background: ${light.background}; color: ${light.foreground}; }
}
.sg-spinner {
  width: 22px;
  height: 22px;
  box-sizing: border-box;
  border-radius: 50%;
  border: 2px solid ${dark.border};
  border-top-color: ${dark["muted-foreground"]};
  animation: sg-spin 720ms ease-in-out infinite, sg-appear .4s .4s both;
}
@media (prefers-color-scheme: light) {
  .sg-spinner { border-color: ${light.border}; border-top-color: ${light["muted-foreground"]}; }
}
@keyframes sg-spin { to { transform: rotate(360deg); } }
@keyframes sg-appear { from { opacity: 0; } }
`;
}

/**
 * Validate the packaged site's browser runtime: `nsh.<digest>.js` references
 * `./browser.<digest>/runtime.js`, the digest is non-empty and the directory
 * with its runtime.js exists in the site.
 */
export function browserRuntimeProblems(siteDir) {
  const problems = [];
  const files = existsSync(siteDir) ? readdirSync(siteDir) : [];
  const runtimeModules = files.filter((name) => /^nsh\.[0-9a-f]+\.js$/.test(name));
  if (runtimeModules.length === 0) {
    problems.push(
      "no packaged runtime module nsh.<digest>.js found in the site; the web package is missing its runtime (check ~/.nsh/runtime/web)",
    );
    return problems;
  }
  const references = [];
  for (const name of runtimeModules) {
    const source = readFileSync(join(siteDir, name), "utf8");
    for (const match of source.matchAll(/\.\/(browser\.([0-9a-f]+))\/runtime\.js/g)) {
      references.push({ module: name, dir: match[1], digest: match[2] });
    }
  }
  if (references.length === 0) {
    problems.push(
      "the packaged runtime module nsh.<digest>.js does not reference browser.<digest>/runtime.js; the web runtime's browser host is missing or changed (check ~/.nsh/runtime/web/browser)",
    );
    return problems;
  }
  const seen = new Set();
  for (const ref of references) {
    const key = `${ref.dir}/runtime.js`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (ref.digest === EMPTY_CONTENT_DIGEST || /^e3b0c44298/.test(ref.digest)) {
      problems.push(
        `browser.${ref.digest} is the empty-content digest: nsh's browser host modules were missing when the package ran (copy ~/.nsh/runtime/web/browser into place and repackage)`,
      );
      continue;
    }
    if (!existsSync(join(siteDir, ref.dir))) {
      problems.push(
        `${ref.module} references ./${ref.dir}/runtime.js but ${ref.dir}/ does not exist in the site; nsh's web runtime is incomplete (check ~/.nsh/runtime/web/browser and repackage)`,
      );
      continue;
    }
    if (!existsSync(join(siteDir, ref.dir, "runtime.js"))) {
      problems.push(
        `${ref.dir}/runtime.js is missing from the site; nsh's web runtime is incomplete (check ~/.nsh/runtime/web/browser and repackage)`,
      );
    }
  }
  return problems;
}

/** Rewrite `index.html` and write `sg-boot.css`. Returns the generated CSS and
 * what changed; throws with every problem found (the site is not touched on an
 * error). Idempotent: a converted page yields the same bytes. */
export function applyBoot({ siteDir, theme, css = bootCss(theme) }) {
  const index = join(siteDir, "index.html");
  if (!existsSync(index)) throw new Error(`no index.html in ${siteDir}`);
  const html = readFileSync(index, "utf8");
  const problems = [];
  // The packaged page's stylesheet link, e.g. `<link rel="stylesheet" href="nsh-page.2a71dc2b3e.css">`.
  const pageCss = /^[ \t]*<link\s+rel="stylesheet"\s+href="(nsh-page\.[0-9a-f]+\.css)"\s*\/?>[ \t]*$/m.exec(html);
  if (!pageCss) problems.push("index.html has no nsh-page.<hash>.css stylesheet link; not a packaged nsh page");
  // The boot status container and its spinner markup. The packaged markup is
  // `<div id="status" role="status" aria-live="polite"><div class="spinner" …></div></div>`;
  // match the whole container including its nested spinner div so the swap
  // leaves no stray closing tag.
  const status = /<div\s+id="status"\s+role="status"\s+aria-live="polite">\s*<div\b[^>]*>\s*<\/div>\s*<\/div>/.exec(html);
  if (!status) problems.push('index.html has no <div id="status" role="status" aria-live="polite"> boot status container with its spinner');
  problems.push(...browserRuntimeProblems(siteDir));
  if (problems.length > 0) {
    throw new Error(problems.join("\n"));
  }

  const bootLink = `<link rel="stylesheet" href="sg-boot.css">`;
  let out = html;
  if (!out.includes(`href="sg-boot.css"`)) {
    // Insert right after the nsh-page stylesheet link, on its own line with
    // the same indentation.
    const line = pageCss[0];
    const indent = /^[ \t]*/.exec(line)[0];
    out = out.replace(line, `${line}\n${indent}${bootLink}`);
  }
  if (!out.includes(`class="sg-spinner"`)) {
    if (!/class="spinner"/.test(status[0])) {
      throw new Error("the #status boot markup has no .spinner to replace");
    }
    out = out.replace(
      status[0],
      `<div id="status" role="status" aria-live="polite"><div class="sg-spinner" aria-label="Loading"></div></div>`,
    );
  }

  // CSP safety: the only additions are the external stylesheet link and the
  // generated site CSS file. Reject inline styles and inline scripts, which a
  // strict `style-src 'self'` / `script-src 'self'` page would refuse.
  const additionsProblems = [];
  if (/<style[\s>]/i.test(out)) additionsProblems.push("output contains an inline <style> block");
  if (/\sstyle\s*=\s*["']/i.test(out)) additionsProblems.push("output contains an inline style= attribute");
  // Every <script> tag in the output must still be one of the packaged page's
  // own external/data tags; compare counts with the input.
  const scriptCount = (text) => (text.match(/<script\b/g) ?? []).length;
  if (scriptCount(out) !== scriptCount(html)) additionsProblems.push("output added a <script> tag");
  if (additionsProblems.length > 0) throw new Error(additionsProblems.join("\n"));

  writeFileSync(join(siteDir, "sg-boot.css"), css);
  if (out !== html) writeFileSync(index, out);
  return { css, changed: out !== html };
}

/** Run over a site directory, printing the result. */
function runCli(argv) {
  const args = argv.slice(2);
  let site = "";
  let themePath = join(repo, "theme", "solid-glass.json");
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--theme") {
      i += 1;
      themePath = args[i] ?? "";
    } else if (!site) {
      site = args[i];
    }
  }
  if (!site) {
    console.error("usage: node scripts/web-boot.mjs <site-dir> [--theme <theme.json>]");
    return 2;
  }
  let theme;
  try {
    theme = JSON.parse(readFileSync(themePath, "utf8"));
  } catch (error) {
    console.error(`web-boot: cannot read theme ${themePath}: ${error.message}`);
    return 1;
  }
  try {
    const result = applyBoot({ siteDir: resolve(site), theme });
    console.log(`web-boot: ${result.changed ? "applied" : "already applied"} — sg-boot.css written, linked after nsh-page CSS, #status spinner replaced`);
    return 0;
  } catch (error) {
    console.error(`web-boot: ${String(error.message ?? error).split("\n").join("\nweb-boot: ")}`);
    return 1;
  }
}

/** Write a tiny packaged-site fixture for the self-test. */
function fixture(dir, { withStatus = true, withPageCss = true, browserDigest = "81f6cef1c8", withBrowserDir = true, withRuntimeJs = true } = {}) {
  mkdirSync(dir, { recursive: true });
  const links = withPageCss ? `<link rel="stylesheet" href="nsh-page.2a71dc2b3e.css">\n` : "";
  const status = withStatus ? `<div id="status" role="status" aria-live="polite"><div class="spinner" aria-label="Loading"></div></div>\n` : "";
  writeFileSync(
    join(dir, "index.html"),
    `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Fixture</title>\n${links}</head>\n<body>\n<div id="app"></div>\n${status}<script type="module" src="nsh-start.abc.js"></script>\n</body>\n</html>\n`,
  );
  writeFileSync(join(dir, "nsh-page.2a71dc2b3e.css"), "html, body { background: #000000; color: #f2f2f7; }\n");
  writeFileSync(
    join(dir, "nsh.abcdef1234.js"),
    `const createPlayer = async () => ({ createBrowserHost: awaiting });\nconst awaiting = await import(\`./browser.${browserDigest}/runtime.js\`);\n`,
  );
  if (withBrowserDir) {
    mkdirSync(join(dir, `browser.${browserDigest}`), { recursive: true });
    if (withRuntimeJs) writeFileSync(join(dir, `browser.${browserDigest}`, "runtime.js"), "export const x = 1;\n");
  }
  return dir;
}

const FIXTURE_THEME = {
  cssVars: {
    dark: {
      background: "oklch(0.16 0 0)",
      foreground: "oklch(0.985 0 0)",
      border: "oklch(1 0 0 / 11%)",
      "muted-foreground": "oklch(0.72 0 0)",
    },
    light: {
      background: "oklch(0.925 0.007 265)",
      foreground: "oklch(0.16 0 0)",
      border: "oklch(0.3 0.02 265 / 13%)",
      "muted-foreground": "oklch(0.47 0 0)",
    },
  },
};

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
  const root = mkdtempSync(join(tmpdir(), "sg-web-boot-"));
  const fresh = (name, options) => fixture(join(root, name), options);
  const throwsMessage = (fn, needle) => {
    try {
      fn();
      return false;
    } catch (error) {
      return String(error.message ?? error).includes(needle);
    }
  };
  try {
    // Real theme file tokens match the fixture theme.
    const realTheme = JSON.parse(readFileSync(join(repo, "theme", "solid-glass.json"), "utf8"));
    const realTokens = bootTokens(realTheme);
    check("real theme exposes dark/light boot tokens", realTokens.dark.background === "oklch(0.16 0 0)" && realTokens.light.background === "oklch(0.925 0.007 265)");

    const site = fresh("good");
    const result = applyBoot({ siteDir: site, theme: FIXTURE_THEME });
    const html = readFileSync(join(site, "index.html"), "utf8");
    const css = readFileSync(join(site, "sg-boot.css"), "utf8");
    check("boot css written with dark background/foreground", css.includes("background: oklch(0.16 0 0)") && css.includes("color: oklch(0.985 0 0)"));
    check("boot css carries the light prefers-color-scheme block", css.includes("@media (prefers-color-scheme: light)") && css.includes("oklch(0.925 0.007 265)"));
    check("boot css uses the spinner geometry (22 pt, 2 pt ring, 720ms ease-in-out, 0.4s delay)", css.includes("width: 22px") && css.includes("border: 2px solid oklch(1 0 0 / 11%)") && css.includes("border-top-color: oklch(0.72 0 0)") && css.includes("720ms ease-in-out") && css.includes(".4s .4s both"));
    check("sg-boot link inserted after the page stylesheet", /href="nsh-page\.2a71dc2b3e\.css"[^\n]*\n\s*<link rel="stylesheet" href="sg-boot\.css">/.test(html), html);
    check("spinner class replaced with sg-spinner, #status semantics kept", html.includes('<div id="status" role="status" aria-live="polite"><div class="sg-spinner" aria-label="Loading"></div></div>') && !html.includes('class="spinner"'));
    const statusLine = html.split(/\r?\n/).find((line) => line.includes('id="status"'));
    check("the status markup is exactly one closed container (no stray closing tag)", statusLine === '<div id="status" role="status" aria-live="polite"><div class="sg-spinner" aria-label="Loading"></div></div>', statusLine);
    check("no inline style element or attribute added", !/<style[\s>]/i.test(html) && !/\sstyle\s*=\s*["']/i.test(html));
    check("no inline script added", (html.match(/<script\b/g) ?? []).length === 1);
    check("first run reports changed", result.changed === true);

    const second = applyBoot({ siteDir: site, theme: FIXTURE_THEME });
    const html2 = readFileSync(join(site, "index.html"), "utf8");
    const css2 = readFileSync(join(site, "sg-boot.css"), "utf8");
    check("idempotent: second run changes nothing", second.changed === false && html2 === html && css2 === css);
    check("idempotent: one sg-boot link only", (html2.match(/sg-boot\.css/g) ?? []).length === 1);

    // Negative cases.
    const noStatus = fresh("no-status", { withStatus: false });
    const noStatusBefore = readFileSync(join(noStatus, "index.html"), "utf8");
    check("missing #status is rejected", throwsMessage(() => applyBoot({ siteDir: noStatus, theme: FIXTURE_THEME }), "no <div id=\"status\""));
    check("missing #status leaves the site untouched", readFileSync(join(noStatus, "index.html"), "utf8") === noStatusBefore && !existsSync(join(noStatus, "sg-boot.css")));

    const noPageCss = fresh("no-page-css", { withPageCss: false });
    check("missing nsh-page stylesheet link is rejected", throwsMessage(() => applyBoot({ siteDir: noPageCss, theme: FIXTURE_THEME }), "no nsh-page.<hash>.css"));

    const emptyDigest = fresh("empty-digest", { browserDigest: EMPTY_CONTENT_DIGEST, withBrowserDir: true, withRuntimeJs: true });
    check("empty-content browser digest is rejected", throwsMessage(() => applyBoot({ siteDir: emptyDigest, theme: FIXTURE_THEME }), "empty-content digest"));
    check("empty digest failure names the runtime piece", throwsMessage(() => applyBoot({ siteDir: emptyDigest, theme: FIXTURE_THEME }), "~/.nsh/runtime/web/browser"));

    const missingDir = fresh("missing-browser-dir", { withBrowserDir: false });
    check("missing browser directory is rejected", throwsMessage(() => applyBoot({ siteDir: missingDir, theme: FIXTURE_THEME }), "does not exist in the site"));
    check("missing browser dir failure names the runtime piece", throwsMessage(() => applyBoot({ siteDir: missingDir, theme: FIXTURE_THEME }), "~/.nsh/runtime/web/browser"));

    const missingRuntime = fresh("missing-runtime-js", { withRuntimeJs: false });
    check("missing browser/runtime.js is rejected", throwsMessage(() => applyBoot({ siteDir: missingRuntime, theme: FIXTURE_THEME }), "runtime.js is missing"));

    const noRuntimeModule = join(root, "no-runtime");
    mkdirSync(noRuntimeModule, { recursive: true });
    writeFileSync(join(noRuntimeModule, "index.html"), readFileSync(join(site, "index.html"), "utf8"));
    check("missing nsh.<digest>.js runtime module is rejected", throwsMessage(() => applyBoot({ siteDir: noRuntimeModule, theme: FIXTURE_THEME }), "no packaged runtime module"));

    // A failure screen still has its styles: nsh-page CSS keeps `.failed` rules.
    check("nsh-page failure styles are untouched by the boot css", !css.includes("#status.failed") && readFileSync(join(site, "nsh-page.2a71dc2b3e.css"), "utf8").includes("html, body"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  if (failed > 0) {
    console.error(`web-boot self-test: ${failed} failure(s)`);
    return 1;
  }
  console.log(`web-boot self-test: ${total} checks passed`);
  return 0;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  if (process.argv.includes("--self-test")) process.exit(selfTest());
  if (process.argv.includes("--help")) {
    console.log("usage: node scripts/web-boot.mjs <site-dir> [--theme <theme.json>]\n       node scripts/web-boot.mjs --self-test");
    process.exit(0);
  }
  process.exit(runCli(process.argv));
}
