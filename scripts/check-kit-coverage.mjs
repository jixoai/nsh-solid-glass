#!/usr/bin/env node
/**
 * Kit coverage gate: every public component export is reachable from the
 * Components Preview and documented for consumers.
 *
 * Sources of truth:
 *   - `src/sg/index.ts` (the public barrel): every value it re-exports from
 *     `./ui`, `./kit/*`, `./controls`, `./layout`, `./native-shell`,
 *     `./brand`, `./language`, `./page-transition`, `./progressive-blur`,
 *     `./Icon`, materials, motion, window and version. Wildcard exports are
 *     resolved against the module source; explicit `export { ... }` lists
 *     only contribute the names the barrel actually exposes. A new public
 *     component in any public module (or a new wildcard module) is therefore
 *     auto-discovered.
 *   - `src/preview/manifest.ts`: the `covers: [...]` literals. A family entry
 *     may cover its parts (CardHeader, TableRow); the gate only demands that
 *     each export appear somewhere in the union.
 *   - `INTEGRATION.md`: the consumer catalog lists every export by name.
 *   - `src/**\/*.test.*` plus `App.test.tsx`: at least one test file names it.
 *
 * Non-visual values are allowlisted here, grouped by module and reason.
 * Types and interfaces are not value exports; the parser skips them. Any new
 * value not in this list must be a covered component, so a helper or token
 * cannot slip past the catalog unnoticed.
 *
 *   node scripts/check-kit-coverage.mjs              # scan this repo
 *   node scripts/check-kit-coverage.mjs --self-test  # prove the checks fire
 *
 * Exit codes: 0 clean, 1 hits.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");

/** Public values that are deliberately not components. */
export const ALLOWLIST = new Set([
  // helpers and recipes inside component modules
  "formatFixed", "pageSlots", "glassFieldStyle", "gradientTextStyle",
  // native navigation helper re-exported beside NavStack (not a component)
  "createNavStack",
  // Solid Glass AI parity data and pure helpers (not components)
  "STATUS_FIGURES", "formatDuration", "useElapsed", "compactTokens", "patchStats",
  // materials: tokens, radii, surfaces, state recipes and semantic ink
  "R", "BLUR", "cornerCurve", "corners", "pane", "panel", "popover", "control", "barSurface",
  "field", "primary", "primaryDown", "ink", "well", "knob", "selected", "hovered", "pressed", "badge", "text",
  "toneToken", "toneInk", "SCROLLBAR_GUTTER",
  // floating canvas surfaces, insets and panel gap
  "FLOATING_INSET", "FLOATING_COMPACT_INSET", "FLOATING_PANEL_GAP", "floatingSurface", "floatingChrome", "floatingWindowChrome", "floatingPanel",
  // HUD surface material, platform band, shadow margin and pure audio helpers
  "HUD_BLUR", "HUD_SHADOW_MARGIN", "HUD_SHADOW_EXTENT", "HUD_SHADOW_LAYERS", "hudShadowExtent", "shadowLayerReach", "hudSurface", "hudBackdrop", "AudioLevel", "WAVEFORM_BAR_ALPHA", "isForbiddenConfirmKey", "ringMeterTicks", "RING_METER_TICKS", "RING_METER_SIZES", "RING_METER_MARK_ALPHA",
  // motion vocabulary
  "MOTION", "POPUP_START", "POPUP_END", "POPUP_EXIT", "motion", "concentric", "popupMotion", "blurReveal",
  // release metadata
  "SG_VERSION", "SG_RELEASE", "SG_RELEASES_URL",
  // window measurements and decisions
  "APP_BAR_HEIGHT", "RAIL_FULL_WIDTH", "RAIL_ICON_WIDTH", "RAIL_DRAWER_WIDTH", "RAIL_COMPACT_BREAKPOINT",
  "RAIL_DRAWER_BREAKPOINT", "DOCK_HEIGHT", "DOCK_RAMP_HEIGHT", "systemGlassAvailable", "railModeFor",
  "railWidthFor", "windowBarHeight", "sheetWindowInset", "titleBarRoom", "toolbarControlInset", "nativeToolbarBrandShown",
  "insetsLabel", "contentPaddingFor", "hudWindow",
  "WINDOW_CAPTION_BUTTON", "WINDOW_CAPTION_WIDTH", "appWindowControls",
  // page transition timings and helpers
  "PAGE_MOTION_MS", "PAGE_EXIT_MS", "PAGE_TRAVEL", "PAGE_BLUR", "PAGE_SHARED", "nextDirection", "pageMotion", "cloneTop", "settleSelection",
  // progressive blur ramps
  "backdropBlurAvailable", "nativeMode", "fallbackRows", "buildRows",
  "rampMounted", "rampProgress",
  // edge fade mask recipes (pure; the EdgeFade component is covered in the catalog)
  "edgeFadeMask", "edgeFadeMaskFor", "edgeFadeViewStyle",
  // sidebar edge blur decisions
  "sidebarRampFor", "clampSidebarBlurHeight",
  // Liquid Glass tier helper, surfaces and tone ink
  "liquidTier", "liquidNative", "liquidRimmed", "liquidGlassEffect", "liquidTint", "liquidTintFor", "liquidEdgeShadow", "liquidInk",
  "liquidControl", "liquidPopover", "liquidMenuOrigin", "liquidButtonControl", "LiquidTintSurface",
  "LIQUID_TINT_TABLE", "LIQUID_GLASS_TINT_MAX", "LIQUID_GLASS_TINT_MAIN_MAX",
  // shell helpers and default labels
  "DEFAULT_SHELL_LABELS", "groupItems", "DEFAULT_BRAND_MODE", "shellBrandMode", "shellSidebarBrandForm",
  // SmallWindow geometry, platform tiers, host-window attributes and band decisions
  "SMALL_WINDOW_TOP_BAND", "SMALL_WINDOW_BOTTOM_BAND", "SMALL_WINDOW_FACE_INSET", "DEFAULT_SMALL_WINDOW_LABELS",
  "smallWindowLabel", "smallWindowTier", "smallWindowMaterial", "smallWindowWash", "smallWindowTint", "smallWindowWindow", "smallWindowBand",
  "smallWindowFrameSurface", "smallWindowFaceSurface",
  // locale helpers
  "localePreference", "applyLocalePreference",
  // AI Chat View: controller factory, context hook, label defaults/resolver and the command-result slice helper (not components)
  "createAIChat", "useAIChat", "DEFAULT_AI_CHAT_LABELS", "resolveAIChatLabels", "aiChatCommandSlice",
  // Preview panel: state vocabulary, catalog types' values, label defaults/resolver and the pure selection/search/support helpers (not components)
  "PREVIEW_STATES", "PREVIEW_OTHER_CATEGORY", "DEFAULT_PREVIEW_PANEL_LABELS", "resolvePreviewPanelLabels",
  "previewResolveEntry", "previewResolveVariant", "previewResolveState", "previewSupportFor", "previewIsStateSupported",
  "previewStateOptions", "previewExplanationFor", "previewFilterEntries", "previewGroupEntries", "previewParseSelection",
  "previewVariantState",
  // Traceable statistics card: UTC-day window helpers (the card is ChartStatCard; these are pure series helpers)
  "utcDayStartMs", "utcDayKey", "usagePointsFromSeries", "buildUsageSeriesWindow",
  // Button rounded-end optical padding helper (Button/Btn/IconButton/LiquidButton; pure geometry)
  "opticalEndInset",
]);

/** The text a failure names, so the fix is obvious. */
const CATALOG_FILE = "src/preview/manifest.ts";
const INTEGRATION_FILE = "INTEGRATION.md";

/** One public export and where it was declared. */
export function parseExports(source, file) {
  const exports = [];
  const lines = source.split(/\r?\n/);
  lines.forEach((line, index) => {
    const lineNo = index + 1;
    const decl = /^\s*export\s+(?:async\s+)?(?:function|const)\s+([A-Za-z_$][\w$]*)/.exec(line);
    if (decl) exports.push({ name: decl[1], file, line: lineNo });
    // A re-export list may span lines; collect the statement from this line
    // until the closing brace.
    const start = /^\s*export\s*\{/.exec(line);
    if (start) {
      let statement = line;
      let cursor = index;
      while (!statement.includes("}") && cursor + 1 < lines.length) {
        cursor += 1;
        statement += `\n${lines[cursor]}`;
      }
      const body = statement.slice(statement.indexOf("{") + 1, statement.lastIndexOf("}"));
      for (const part of body.split(",")) {
        const cleaned = part.trim().replace(/^type\s+/, "");
        if (!cleaned) continue;
        const name = cleaned.split(/\s+as\s+/).pop()?.trim() ?? "";
        if (/^[A-Za-z_$][\w$]*$/.test(name)) exports.push({ name, file, line: lineNo });
      }
    }
  });
  return exports;
}

/** Resolve the public barrel's export statements against module sources. */
export function parsePublicExports(indexSource, readModule, indexFile = "src/sg/index.ts") {
  const clean = indexSource
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^\s*\/\/.*$/gm, "");
  const out = [];
  const statements = /export\s+(\*|\{[^}]*\})\s+from\s+["']([^"']+)["']/g;
  const baseDir = dirname(indexFile);
  let statement;
  while ((statement = statements.exec(clean))) {
    const clause = statement[1];
    const spec = statement[2];
    if (!spec.startsWith(".")) continue;
    const stem = join(baseDir, spec).split(sep).join("/");
    let found = null;
    for (const candidate of [`${stem}.tsx`, `${stem}.ts`, stem]) {
      const source = readModule(candidate);
      if (source != null) {
        found = { file: candidate, source };
        break;
      }
    }
    if (!found) throw new Error(`public barrel re-exports missing module ${spec}`);
    const declared = parseExports(found.source, found.file);
    const byName = new Map(declared.map((item) => [item.name, item]));
    if (clause === "*") {
      for (const item of declared) out.push(item);
      continue;
    }
    for (const raw of clause.slice(1, -1).split(",")) {
      const part = raw.trim();
      if (!part || /^type\s+/.test(part)) continue;
      const [original, alias] = part.split(/\s+as\s+/).map((value) => value.trim());
      const item = byName.get(original);
      if (!item) continue;
      out.push({ ...item, name: alias ?? original });
    }
  }
  return out;
}

/** Every `covers: ["A", "B"]` literal in the manifest; the catalog's claims. */
export function parseCatalogCovers(source) {
  const names = new Set();
  const lines = source.split(/\r?\n/);
  lines.forEach((line, index) => {
    const match = /covers:\s*\[([^\]]*)\]/.exec(line);
    if (!match) return;
    for (const quoted of match[1].matchAll(/["']([^"']+)["']/g)) names.add({ name: quoted[1], line: index + 1 });
  });
  return [...names];
}

/** Recursively list test files under src plus App.test.tsx. */
export function testFiles(root) {
  const found = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.test\.(ts|tsx)$/.test(entry.name)) found.push(path);
    }
  };
  walk(join(root, "src"));
  const appTest = join(root, "App.test.tsx");
  try {
    statSync(appTest);
    found.push(appTest);
  } catch {
    // the app test is optional in a fixture-only checkout
  }
  return found;
}

const hasName = (text, name) => new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text);

/**
 * Pure audit over in-memory sources. Returns human-readable problems; an empty
 * array is clean. `exports` is the parsed kit inventory, `covers` the catalog
 * claims, and `tests` the concatenated test text.
 */
export function audit({ exports, covers, integration, tests }) {
  const problems = [];
  const covered = new Set(covers.map((entry) => entry.name));
  const seen = new Map();
  for (const item of exports) {
    if (ALLOWLIST.has(item.name)) continue;
    if (!/^[A-Z]/.test(item.name)) {
      problems.push(`${item.file}:${item.line}: ${item.name} is a non-component export but is not in the gate's allowlist (${[...ALLOWLIST].join(", ")})`);
      continue;
    }
    const prior = seen.get(item.name);
    if (prior) problems.push(`${item.file}:${item.line}: duplicate export ${item.name} (already declared at ${prior.file}:${prior.line})`);
    seen.set(item.name, item);
    if (!covered.has(item.name)) {
      problems.push(`${item.file}:${item.line}: ${item.name} is missing from the preview catalog (add it to a covers: [...] array in ${CATALOG_FILE})`);
    }
    if (!hasName(integration, item.name)) {
      problems.push(`${INTEGRATION_FILE}: ${item.name} is missing from the consumer catalog`);
    }
    if (!hasName(tests, item.name)) {
      problems.push(`${item.file}:${item.line}: ${item.name} is not named in any test file under src/**/*.test.* or App.test.tsx`);
    }
  }
  if (seen.size === 0) problems.push("no public component exports found; the parser or the kit layout changed");
  return problems;
}

/** Locate the public exports through the barrel and run the audit. */
export function scan(root = repo) {
  const indexFile = "src/sg/index.ts";
  const exports = parsePublicExports(
    readFileSync(join(root, indexFile), "utf8"),
    (file) => {
      for (const candidate of [file, `${file}.tsx`, `${file}.ts`]) {
        try {
          return readFileSync(join(root, candidate), "utf8");
        } catch {
          // try the next extension
        }
      }
      return null;
    },
    indexFile,
  );
  const modules = [...new Set(exports.map((item) => item.file))].sort();
  const covers = parseCatalogCovers(readFileSync(join(root, CATALOG_FILE), "utf8"));
  const integration = readFileSync(join(root, INTEGRATION_FILE), "utf8");
  const tests = testFiles(root)
    .map((path) => readFileSync(path, "utf8"))
    .join("\n");
  return { modules, exports, covers, integration, tests };
}

function selfTest() {
  const synthetic = {
    exports: [
      { name: "Button", file: "src/sg/kit/base.tsx", line: 10 },
      { name: "CardHeader", file: "src/sg/kit/base.tsx", line: 20 },
      { name: "formatFixed", file: "src/sg/kit/motion-extras.tsx", line: 5 },
    ],
    covers: [
      { name: "Button", line: 4 },
      { name: "CardHeader", line: 8 },
    ],
    integration: "Catalog: Button, CardHeader.",
    tests: "test('Button', () => {}); test('CardHeader', () => {});",
  };
  const cases = [];
  const complete = audit(synthetic);
  cases.push(["complete fixture passes", complete.length === 0, complete]);

  const missingCatalog = audit({ ...synthetic, covers: [{ name: "Button", line: 4 }] });
  cases.push(["missing catalog entry is caught", missingCatalog.some((p) => p.includes("CardHeader") && p.includes("preview catalog")), missingCatalog]);

  const missingIntegration = audit({ ...synthetic, integration: "Catalog: Button." });
  cases.push(["missing INTEGRATION entry is caught", missingIntegration.some((p) => p.includes("CardHeader") && p.includes(INTEGRATION_FILE)), missingIntegration]);

  const missingTest = audit({ ...synthetic, tests: "test('Button', () => {});" });
  cases.push(["missing test reference is caught", missingTest.some((p) => p.includes("CardHeader") && p.includes("not named")), missingTest]);

  const badHelper = audit({ ...synthetic, exports: [...synthetic.exports, { name: "helper", file: "src/sg/kit/base.tsx", line: 30 }] });
  cases.push(["unlisted lowercase helper is caught", badHelper.some((p) => p.includes("helper") && p.includes("allowlist")), badHelper]);

  const empty = audit({ ...synthetic, exports: [] });
  cases.push(["an empty inventory fails rather than passing vacuously", empty.some((p) => p.includes("no public component exports")), empty]);

  const moduleSources = {
    "src/sg/kit/sample.tsx": "export function Button() {}\nexport function FreshCard() {}\nexport function formatFixed() {}\n",
    "src/sg/internal.tsx": "export function Hidden() {}\nexport function Picked() {}\n",
  };
  const barrel = 'export * from "./kit/sample";\nexport { Picked } from "./internal";\n';
  const publicExports = parsePublicExports(barrel, (file) => moduleSources[file] ?? null);
  const publicNames = publicExports.map((item) => item.name).sort();
  cases.push([
    "barrel parsing includes wildcard and explicit exports only",
    publicNames.join(",") === "Button,FreshCard,Picked,formatFixed",
    publicExports,
  ]);
  const wildcardOnly = parsePublicExports('export * from "./kit/sample";\n', (file) => moduleSources[file] ?? null);
  const wildcardMissing = audit({ ...synthetic, exports: wildcardOnly, covers: [{ name: "Button", line: 4 }, { name: "formatFixed", line: 5 }] });
  cases.push([
    "a new component added to a wildcard public module is caught",
    wildcardMissing.some((p) => p.includes("FreshCard") && p.includes("preview catalog")),
    wildcardMissing,
  ]);

  let failed = false;
  for (const [name, ok, detail] of cases) {
    console.log(`${ok ? "ok" : "FAIL"}: ${name}`);
    if (!ok) {
      failed = true;
      for (const problem of detail) console.error(`  ${problem}`);
    }
  }
  if (failed) {
    console.error("kit coverage: self-test failed");
    process.exit(1);
  }
  console.log(`kit coverage: self-test clean (${cases.length} probes)`);
}

if (process.argv.includes("--self-test")) {
  selfTest();
} else if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { modules, exports, covers, integration, tests } = scan();
  const problems = audit({ exports, covers, integration, tests });
  const checked = [...new Map(exports.filter((item) => !ALLOWLIST.has(item.name)).map((item) => [item.name, item])).keys()];
  const covered = new Set(covers.map((entry) => entry.name));
  const documented = checked.filter((name) => hasName(integration, name));
  const tested = checked.filter((name) => hasName(tests, name));
  if (problems.length > 0) {
    for (const problem of problems) console.error(`kit-coverage: ${problem}`);
    console.error(`kit-coverage: ${problems.length} problem(s) across ${modules.length} module(s)`);
    process.exit(1);
  }
  console.log(
    `kit coverage: clean — ${checked.length} public components in ${modules.length} modules; catalog ${checked.filter((name) => covered.has(name)).length}/${checked.length}, INTEGRATION ${documented.length}/${checked.length}, tests ${tested.length}/${checked.length}`,
  );
}
