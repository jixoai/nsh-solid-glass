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
 *   2. Writes `sg-boot.css` matching the app's fixed appearance in `nsh.json`
 *      (`appearance: "dark"` here — the packaged `nsh-page.*.css` is dark only):
 *      a dark app emits the dark theme values only (no `prefers-color-scheme`
 *      light override, which would flash a light page in a dark app); a light
 *      app emits the light values only; a `system` app (or no appearance) emits
 *      dark defaults plus a `@media (prefers-color-scheme: light)` block. The
 *      spinner keeps the kit `Spinner` geometry: 22 pt, 2 pt ring in the theme
 *      `border` token with one lit quadrant in `muted-foreground`, rotating over
 *      720 ms (MOTION.slow × 3) on ease-in-out, with a 0.4 s appear delay so a
 *      fast load never flashes.
 *   3. Links `sg-boot.css` in `index.html` right after the `nsh-page.*.css`
 *      stylesheet, and swaps the `#status` inner spinner for
 *      `<div class="sg-spinner" aria-label="Loading"></div>` (keeping `#status`,
 *      its role/aria-live and nsh's `.failed` error screen).
 *   4. Recompresses the packaged `index.html.br` / `index.html.gz` copies (when
 *      the package carries them) from the transformed HTML with Node's zlib, so
 *      a precompressed copy cannot serve the old boot screen. A stale compressed
 *      copy whose base is missing (or that cannot be rewritten) is deleted and
 *      reported.
 *
 * The transform is idempotent and adds no inline `<style>`, `style=` or inline
 * script.
 *
 *   node scripts/web-boot.mjs <site-dir>
 *   node scripts/web-boot.mjs <site-dir> --theme <theme.json> [--appearance dark|light|system]
 *   node scripts/web-boot.mjs --self-test
 *
 * Exit codes: 0 clean, 1 error, 2 usage.
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, brotliDecompressSync, gunzipSync, gzipSync } from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");

/** The SHA-256 prefix of empty content; a `browser.<digest>` with this digest
 * means nsh's browser host modules were missing when the package ran. */
const EMPTY_CONTENT_DIGEST = "e3b0c44298";

/** The theme tokens the boot screen reads. The boot screen follows the app's
 * own appearance (`nsh.json` `appearance`): the packaged page stylesheet is
 * fixed to that appearance, so the splash must be too. */
const REQUIRED_TOKENS = ["background", "foreground", "border", "muted-foreground"];

/** The supported fixed appearances. An absent or `"system"` appearance emits
 * both schemes (dark default, light under `prefers-color-scheme: light`);
 * `"dark"`/`"light"` emit only that scheme. */
export function normalizeAppearance(appearance) {
  const value = typeof appearance === "string" ? appearance.trim().toLowerCase() : "";
  if (value === "dark" || value === "light") return value;
  return "system";
}

/** Read `appearance` from a parsed `nsh.json` (`"dark"`, `"light"`, `"system"`,
 * or absent → `"system"`). */
export function appearanceFromConfig(config) {
  return normalizeAppearance(config?.appearance);
}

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

/** The site-level Solid Glass boot stylesheet for the app appearance. */
export function bootCss(theme, appearance = "system") {
  const { dark, light } = bootTokens(theme);
  const kind = normalizeAppearance(appearance);
  const page = (tokens) => `html, body { background: ${tokens.background}; color: ${tokens.foreground}; }`;
  const spinner = (tokens, indent = "") => [
    `${indent}.sg-spinner {`,
    `${indent}  width: 22px;`,
    `${indent}  height: 22px;`,
    `${indent}  box-sizing: border-box;`,
    `${indent}  border-radius: 50%;`,
    `${indent}  border: 2px solid ${tokens.border};`,
    `${indent}  border-top-color: ${tokens["muted-foreground"]};`,
    `${indent}  animation: sg-spin 720ms ease-in-out infinite, sg-appear .4s .4s both;`,
    `${indent}}`,
  ].join("\n");
  const rules = [];
  if (kind === "dark") {
    rules.push(page(dark), spinner(dark));
  } else if (kind === "light") {
    rules.push(page(light), spinner(light));
  } else {
    rules.push(
      page(dark),
      "@media (prefers-color-scheme: light) {",
      `  ${page(light)}`,
      "}",
      spinner(dark),
      "@media (prefers-color-scheme: light) {",
      `  .sg-spinner { border-color: ${light.border}; border-top-color: ${light["muted-foreground"]}; }`,
      "}",
    );
  }
  return `/* Solid Glass boot screen for the packaged web page (scripts/web-boot.mjs).
   A site file loaded after nsh-page.*.css; colours come from theme/solid-glass.json,
   the spinner geometry from the kit Spinner (22 pt, 2 pt ring, 720 ms ease-in-out).
   Appearance: ${kind} (follows nsh.json appearance; a fixed app emits only its scheme). */
${rules.join("\n")}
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

/** Rewrite `index.html`, write `sg-boot.css` and recompress any packaged
 * `index.html.br` / `index.html.gz`. Returns the generated CSS and what
 * changed; throws with every problem found (the site is not touched on an
 * error, except that a stale compressed copy whose base is missing is deleted).
 * Idempotent: a converted page yields the same bytes. */
export function applyBoot({ siteDir, theme, appearance = "system", css = bootCss(theme, appearance) }) {
  const index = join(siteDir, "index.html");
  if (!existsSync(index)) {
    const stale = ["index.html.br", "index.html.gz"].filter((name) => existsSync(join(siteDir, name)));
    for (const name of stale) rmSync(join(siteDir, name), { force: true });
    const removed = stale.length > 0 ? `; removed stale compressed copy ${stale.join(", ")} (no index.html to decompress from)` : "";
    throw new Error(`no index.html in ${siteDir}${removed}`);
  }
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
  // The packaged site carries precompressed copies next to index.html; the
  // transformed HTML must replace them or a server would keep serving the old
  // boot screen from the stale compressed copy.
  const recompressed = [];
  const removedStale = [];
  for (const [suffix, compress] of [
    ["br", brotliCompressSync],
    ["gz", gzipSync],
  ]) {
    const file = join(siteDir, `index.html.${suffix}`);
    if (!existsSync(file)) continue;
    try {
      writeFileSync(file, compress(Buffer.from(out, "utf8")));
      recompressed.push(`index.html.${suffix}`);
    } catch (error) {
      rmSync(file, { force: true });
      removedStale.push(`index.html.${suffix} (${String(error.message ?? error)})`);
    }
  }
  return { css, changed: out !== html, recompressed, removedStale };
}

/** Run over a site directory, printing the result. */
function runCli(argv) {
  const args = argv.slice(2);
  let site = "";
  let themePath = join(repo, "theme", "solid-glass.json");
  let appearance; // undefined → read nsh.json
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--theme") {
      i += 1;
      themePath = args[i] ?? "";
    } else if (args[i] === "--appearance") {
      i += 1;
      appearance = args[i] ?? "";
    } else if (!site) {
      site = args[i];
    }
  }
  if (!site) {
    console.error("usage: node scripts/web-boot.mjs <site-dir> [--theme <theme.json>] [--appearance dark|light|system]");
    return 2;
  }
  let theme;
  try {
    theme = JSON.parse(readFileSync(themePath, "utf8"));
  } catch (error) {
    console.error(`web-boot: cannot read theme ${themePath}: ${error.message}`);
    return 1;
  }
  if (appearance === undefined) {
    try {
      appearance = appearanceFromConfig(JSON.parse(readFileSync(join(repo, "nsh.json"), "utf8")));
    } catch (error) {
      console.error(`web-boot: cannot read nsh.json for the app appearance: ${error.message}`);
      return 1;
    }
  }
  try {
    const result = applyBoot({ siteDir: resolve(site), theme, appearance });
    const extras = [
      result.recompressed.length > 0 ? `recompressed ${result.recompressed.join(", ")}` : "",
      result.removedStale.length > 0 ? `removed stale ${result.removedStale.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join("; ");
    console.log(
      `web-boot: ${result.changed ? "applied" : "already applied"} — sg-boot.css written (appearance ${normalizeAppearance(appearance)}), linked after nsh-page CSS, #status spinner replaced${extras ? `; ${extras}` : ""}`,
    );
    return 0;
  } catch (error) {
    console.error(`web-boot: ${String(error.message ?? error).split("\n").join("\nweb-boot: ")}`);
    return 1;
  }
}

/** Write a tiny packaged-site fixture for the self-test. */
const PAGE_CSS =
  "html, body { background: #000000; color: #f2f2f7; }\n#status.failed { pointer-events: auto; }\n#status button { border-radius: 8px; }\n#status pre { max-height: 50vh; }\n";

function fixture(dir, { withStatus = true, withPageCss = true, browserDigest = "81f6cef1c8", withBrowserDir = true, withRuntimeJs = true, withCompressed = false, onlyCompressed = false } = {}) {
  mkdirSync(dir, { recursive: true });
  const links = withPageCss ? `<link rel="stylesheet" href="nsh-page.2a71dc2b3e.css">\n` : "";
  const status = withStatus ? `<div id="status" role="status" aria-live="polite"><div class="spinner" aria-label="Loading"></div></div>\n` : "";
  const html = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Fixture</title>\n${links}</head>\n<body>\n<div id="app"></div>\n${status}<script type="module" src="nsh-start.abc.js"></script>\n</body>\n</html>\n`;
  if (!onlyCompressed) writeFileSync(join(dir, "index.html"), html);
  if (withCompressed || onlyCompressed) {
    writeFileSync(join(dir, "index.html.br"), brotliCompressSync(Buffer.from(html, "utf8")));
    writeFileSync(join(dir, "index.html.gz"), gzipSync(Buffer.from(html, "utf8")));
  }
  writeFileSync(join(dir, "nsh-page.2a71dc2b3e.css"), PAGE_CSS);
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
    // Real theme file tokens match the fixture theme, and the real app is dark.
    const realTheme = JSON.parse(readFileSync(join(repo, "theme", "solid-glass.json"), "utf8"));
    const realTokens = bootTokens(realTheme);
    check("real theme exposes dark/light boot tokens", realTokens.dark.background === "oklch(0.16 0 0)" && realTokens.light.background === "oklch(0.925 0.007 265)");
    const realConfig = JSON.parse(readFileSync(join(repo, "nsh.json"), "utf8"));
    check("real nsh.json appearance is dark (the app launches dark)", appearanceFromConfig(realConfig) === "dark", String(realConfig.appearance));

    // P1: the boot CSS follows the app appearance. A dark app emits only the
    // dark values — no prefers-color-scheme light block that would flash a
    // light page in the dark app.
    const site = fresh("good");
    const result = applyBoot({ siteDir: site, theme: FIXTURE_THEME, appearance: "dark" });
    const html = readFileSync(join(site, "index.html"), "utf8");
    const css = readFileSync(join(site, "sg-boot.css"), "utf8");
    check("dark app boot css has the dark background/foreground", css.includes("html, body { background: oklch(0.16 0 0); color: oklch(0.985 0 0); }"));
    check("dark app boot css has no prefers-color-scheme light block", !css.includes("prefers-color-scheme: light") && !css.includes("oklch(0.925 0.007 265)"));
    check("dark app boot css uses the dark spinner tokens", css.includes("border: 2px solid oklch(1 0 0 / 11%)") && css.includes("border-top-color: oklch(0.72 0 0)"));
    check("boot css uses the spinner geometry (22 pt, 2 pt ring, 720ms ease-in-out, 0.4s delay)", css.includes("width: 22px") && css.includes("border: 2px solid oklch(1 0 0 / 11%)") && css.includes("border-top-color: oklch(0.72 0 0)") && css.includes("720ms ease-in-out") && css.includes(".4s .4s both"));
    check("sg-boot link inserted after the page stylesheet", /href="nsh-page\.2a71dc2b3e\.css"[^\n]*\n\s*<link rel="stylesheet" href="sg-boot\.css">/.test(html), html);
    check("spinner class replaced with sg-spinner, #status semantics kept", html.includes('<div id="status" role="status" aria-live="polite"><div class="sg-spinner" aria-label="Loading"></div></div>') && !html.includes('class="spinner"'));
    const statusLine = html.split(/\r?\n/).find((line) => line.includes('id="status"'));
    check("the status markup is exactly one closed container (no stray closing tag)", statusLine === '<div id="status" role="status" aria-live="polite"><div class="sg-spinner" aria-label="Loading"></div></div>', statusLine);
    check("no inline style element or attribute added", !/<style[\s>]/i.test(html) && !/\sstyle\s*=\s*["']/i.test(html));
    check("no inline script added", (html.match(/<script\b/g) ?? []).length === 1);
    check("first run reports changed", result.changed === true);

    // The failure screen: nsh's own page CSS keeps its #status.failed / button
    // / pre rules and the transformed markup keeps #status role/aria-live; the
    // boot CSS adds no rule that would hide or break that screen.
    const pageCss = readFileSync(join(site, "nsh-page.2a71dc2b3e.css"), "utf8");
    check("nsh-page failure rules survive (failed/button/pre)", pageCss.includes("#status.failed") && pageCss.includes("#status button") && pageCss.includes("#status pre"));
    check("boot css does not hide #status.failed or override #status button/pre", !/#status\.failed\s*\{[^}]*display\s*:\s*none/.test(css) && !/#status\s+button\s*\{/.test(css) && !/#status\s+pre\s*\{/.test(css) && !/#status\{?\s*\{[^}]*display\s*:\s*none/.test(css));
    check("transformed html keeps #status role/aria-live (the failure screen target)", /<div id="status" role="status" aria-live="polite">/.test(html) && !/id="status"[^>]*hidden/.test(html));

    // System appearance: dark default plus the light prefers-color-scheme block.
    const systemSite = fresh("system");
    applyBoot({ siteDir: systemSite, theme: FIXTURE_THEME, appearance: "system" });
    const systemCss = readFileSync(join(systemSite, "sg-boot.css"), "utf8");
    check("system app emits dark defaults and a light prefers-color-scheme block", systemCss.includes("html, body { background: oklch(0.16 0 0); color: oklch(0.985 0 0); }") && systemCss.includes("@media (prefers-color-scheme: light)") && systemCss.includes("html, body { background: oklch(0.925 0.007 265); color: oklch(0.16 0 0); }"));
    check("system app light block also carries the light spinner tokens", systemCss.includes("border-color: oklch(0.3 0.02 265 / 13%); border-top-color: oklch(0.47 0 0);"));

    // Absent appearance = system; light app emits light only.
    check("absent appearance resolves to system", normalizeAppearance(undefined) === "system" && appearanceFromConfig({}) === "system");
    const lightSite = fresh("light");
    applyBoot({ siteDir: lightSite, theme: FIXTURE_THEME, appearance: "light" });
    const lightCss = readFileSync(join(lightSite, "sg-boot.css"), "utf8");
    check("light app emits only the light scheme (no dark values, no media query)", lightCss.includes("html, body { background: oklch(0.925 0.007 265); color: oklch(0.16 0 0); }") && !lightCss.includes("oklch(0.16 0 0); color: oklch(0.985 0 0)") && !lightCss.includes("prefers-color-scheme"));

    const second = applyBoot({ siteDir: site, theme: FIXTURE_THEME, appearance: "dark" });
    const html2 = readFileSync(join(site, "index.html"), "utf8");
    const css2 = readFileSync(join(site, "sg-boot.css"), "utf8");
    check("idempotent: second run changes nothing", second.changed === false && html2 === html && css2 === css);
    check("idempotent: one sg-boot link only", (html2.match(/sg-boot\.css/g) ?? []).length === 1);

    // P2-1: precompressed index.html.br / .gz are recompressed from the
    // transformed HTML, so a server never serves the old boot screen from them.
    const compressedSite = fresh("compressed", { withCompressed: true });
    const beforeBr = readFileSync(join(compressedSite, "index.html.br"));
    const beforeGz = readFileSync(join(compressedSite, "index.html.gz"));
    check("compressed fixture starts with the pre-transform HTML", decompressBr(beforeBr) === decompressGz(beforeGz) && decompressBr(beforeBr) === readFileSync(join(compressedSite, "index.html"), "utf8"));
    const compressedResult = applyBoot({ siteDir: compressedSite, theme: FIXTURE_THEME, appearance: "dark" });
    const transformed = readFileSync(join(compressedSite, "index.html"), "utf8");
    check("compressed copies are recompressed", compressedResult.recompressed.join(",") === "index.html.br,index.html.gz", compressedResult.recompressed.join(","));
    check("index.html.br decodes to the transformed HTML", decompressBr(readFileSync(join(compressedSite, "index.html.br"))) === transformed);
    check("index.html.gz decodes to the transformed HTML", decompressGz(readFileSync(join(compressedSite, "index.html.gz"))) === transformed);
    check("recompressed copies carry the sg-boot link and sg-spinner", decompressBr(readFileSync(join(compressedSite, "index.html.br"))).includes('href="sg-boot.css"') && decompressGz(readFileSync(join(compressedSite, "index.html.gz"))).includes('class="sg-spinner"'));
    const compressedSecond = applyBoot({ siteDir: compressedSite, theme: FIXTURE_THEME, appearance: "dark" });
    check("recompression is idempotent (same decoded bytes, changed false)", compressedSecond.changed === false && decompressBr(readFileSync(join(compressedSite, "index.html.br"))) === transformed && decompressGz(readFileSync(join(compressedSite, "index.html.gz"))) === transformed);

    // A compressed copy without its base is removed and reported.
    const orphanSite = fresh("orphan-compressed", { onlyCompressed: true });
    check("compressed copy without index.html is rejected naming the removal", throwsMessage(() => applyBoot({ siteDir: orphanSite, theme: FIXTURE_THEME, appearance: "dark" }), "removed stale compressed copy index.html.br, index.html.gz"));
    check("orphan compressed copies are deleted", !existsSync(join(orphanSite, "index.html.br")) && !existsSync(join(orphanSite, "index.html.gz")));

    // Negative cases.
    const noStatus = fresh("no-status", { withStatus: false });
    const noStatusBefore = readFileSync(join(noStatus, "index.html"), "utf8");
    check("missing #status is rejected", throwsMessage(() => applyBoot({ siteDir: noStatus, theme: FIXTURE_THEME, appearance: "dark" }), "no <div id=\"status\""));
    check("missing #status leaves the site untouched", readFileSync(join(noStatus, "index.html"), "utf8") === noStatusBefore && !existsSync(join(noStatus, "sg-boot.css")));

    const noPageCss = fresh("no-page-css", { withPageCss: false });
    check("missing nsh-page stylesheet link is rejected", throwsMessage(() => applyBoot({ siteDir: noPageCss, theme: FIXTURE_THEME, appearance: "dark" }), "no nsh-page.<hash>.css"));

    const emptyDigest = fresh("empty-digest", { browserDigest: EMPTY_CONTENT_DIGEST, withBrowserDir: true, withRuntimeJs: true });
    check("empty-content browser digest is rejected", throwsMessage(() => applyBoot({ siteDir: emptyDigest, theme: FIXTURE_THEME, appearance: "dark" }), "empty-content digest"));
    check("empty digest failure names the runtime piece", throwsMessage(() => applyBoot({ siteDir: emptyDigest, theme: FIXTURE_THEME, appearance: "dark" }), "~/.nsh/runtime/web/browser"));

    const missingDir = fresh("missing-browser-dir", { withBrowserDir: false });
    check("missing browser directory is rejected", throwsMessage(() => applyBoot({ siteDir: missingDir, theme: FIXTURE_THEME, appearance: "dark" }), "does not exist in the site"));
    check("missing browser dir failure names the runtime piece", throwsMessage(() => applyBoot({ siteDir: missingDir, theme: FIXTURE_THEME, appearance: "dark" }), "~/.nsh/runtime/web/browser"));

    const missingRuntime = fresh("missing-runtime-js", { withRuntimeJs: false });
    check("missing browser/runtime.js is rejected", throwsMessage(() => applyBoot({ siteDir: missingRuntime, theme: FIXTURE_THEME, appearance: "dark" }), "runtime.js is missing"));

    const noRuntimeModule = join(root, "no-runtime");
    mkdirSync(noRuntimeModule, { recursive: true });
    writeFileSync(join(noRuntimeModule, "index.html"), readFileSync(join(site, "index.html"), "utf8"));
    check("missing nsh.<digest>.js runtime module is rejected", throwsMessage(() => applyBoot({ siteDir: noRuntimeModule, theme: FIXTURE_THEME, appearance: "dark" }), "no packaged runtime module"));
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

function decompressBr(buffer) {
  return brotliDecompressSync(buffer).toString("utf8");
}

function decompressGz(buffer) {
  return gunzipSync(buffer).toString("utf8");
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
