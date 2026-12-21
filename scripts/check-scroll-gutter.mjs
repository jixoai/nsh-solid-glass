#!/usr/bin/env node
/**
 * Scroll gutter gate: the kit's overlay bars never sit over content.
 *
 * Two rules, both about the root cause the #32 feedback named ("the scrollbar
 * overlaps content everywhere"):
 *
 *   1. `ScrollArea` (src/sg/kit/navigation.tsx) must lay its `Scroll` and
 *      Scrollbar track out side by side: a row container, the
 *      `SCROLLBAR_GUTTER` column, the native indicator off (`scrollbar={false}`)
 *      and no `position: "absolute"` bar. The thumb belongs in the gutter, not
 *      over the viewport.
 *   2. Every other file that places a `<Scrollbar>`/`<BaseScrollbar>` overlay
 *      must reserve the trailing gutter: the file names `SCROLLBAR_GUTTER` or
 *      carries `paddingRight`/`paddingEnd`/`scrollbarInset` for the scrolling
 *      content. `layout-parts.tsx` (the wrapper definition) and the
 *      `ScrollArea` implementation are the only exceptions: they own the bar,
 *      not a target's content.
 *
 * Native `Scroll`/`List` indicators (3–4 pt at 2 pt from the edge) are covered
 * by content padding; the audit in the change's tasks.md lists each viewport
 * and its reserve or its deliberate `scrollbar={false}`.
 *
 *   node scripts/check-scroll-gutter.mjs              # scan this repo
 *   node scripts/check-scroll-gutter.mjs --self-test  # prove the rules fire
 *
 * Exit codes: 0 clean, 1 hits.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");

/** The `ScrollArea` implementation and the wrapper definition own the bar. */
const BAR_OWNERS = new Set([
  "src/sg/kit/navigation.tsx",
  "src/sg/kit/layout-parts.tsx",
]);

/** All rules, over one source text. Returns `{ rule, line, message }` hits. */
export function scanSource(file, source) {
  const hits = [];
  const lines = source.split(/\r?\n/);
  const lineOf = (index) => index + 1;

  // Rule 1: ScrollArea's own layout.
  const start = lines.findIndex((line) => /^\s*export\s+function\s+ScrollArea\s*\(/.test(line));
  if (start !== -1) {
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i += 1) {
      if (/^\s*export\s+(function|const|type|interface|class)\s/.test(lines[i])) {
        end = i;
        break;
      }
    }
    const block = lines.slice(start, end).join("\n");
    const position = lineOf(start);
    if (!/flexDirection:\s*["']row["']/.test(block)) {
      hits.push({ rule: "scroll-area-row", line: position, message: "ScrollArea must lay the viewport and the bar out in a row (flexDirection: \"row\")" });
    }
    if (!/\bSCROLLBAR_GUTTER\b/.test(block)) {
      hits.push({ rule: "scroll-area-gutter", line: position, message: "ScrollArea must reserve the bar's SCROLLBAR_GUTTER beside the Scroll" });
    }
    if (!/scrollbar=\{false\}/.test(block)) {
      hits.push({ rule: "scroll-area-native", line: position, message: "ScrollArea must turn the native indicator off (scrollbar={false})" });
    }
    if (/position:\s*["']absolute["']/.test(block)) {
      hits.push({ rule: "scroll-area-overlay", line: position, message: "ScrollArea's bar must not be absolute over the viewport; lay it out in the gutter" });
    }
  }

  // Rule 2: any other overlay bar reserves the gutter.
  if (!BAR_OWNERS.has(file)) {
    const barLine = lines.findIndex((line) => /<(?:Base)?Scrollbar\b/.test(line));
    if (barLine !== -1 && !/\bSCROLLBAR_GUTTER\b|paddingRight\s*:|paddingEnd\s*:|scrollbarInset\s*=/.test(source)) {
      hits.push({
        rule: "overlay-bar-reserve",
        line: lineOf(barLine),
        message: "overlay Scrollbar without a trailing reserve; name SCROLLBAR_GUTTER in a paddingRight/paddingEnd reserve or use ScrollArea",
      });
    }
  }
  return hits;
}

/** Every `.ts`/`.tsx` file under `root` (tracked or not, but only source). */
function sourceFiles(root) {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
    }
  };
  walk(root);
  return out;
}

function runRepo() {
  const hits = [];
  for (const full of sourceFiles(join(repo, "src"))) {
    const file = relative(repo, full).split("\\").join("/");
    const source = readFileSync(full, "utf8");
    for (const hit of scanSource(file, source)) hits.push({ file, ...hit });
  }
  hits.sort((a, b) => `${a.file}:${a.line}`.localeCompare(`${b.file}:${b.line}`));
  if (hits.length === 0) {
    console.log("scroll gutter: clean");
    return 0;
  }
  for (const hit of hits) console.log(`${hit.file}:${hit.line}  [${hit.rule}] ${hit.message}`);
  console.error(`scroll gutter: ${hits.length} hit(s)`);
  return 1;
}

/** Probes for every rule, so a broken matcher fails the gate too. */
export function selfTest() {
  const failures = [];
  const expectHits = (name, file, source, rules) => {
    const got = scanSource(file, source).map((hit) => hit.rule).sort();
    const want = [...rules].sort();
    if (JSON.stringify(got) !== JSON.stringify(want)) failures.push(`${name}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  };
  const cleanArea = `
export function ScrollArea(props: ScrollAreaProps) {
  return (
    <View style={{ flexDirection: "row" }}>
      <Scroll scrollbar={false} style={{ flex: 1 }}>{props.children}</Scroll>
      <View style={{ width: SCROLLBAR_GUTTER }}><BaseScrollbar scroll={handle} /></View>
    </View>
  );
}`;
  expectHits("clean ScrollArea", "src/sg/kit/navigation.tsx", cleanArea, []);
  expectHits(
    "absolute bar",
    "src/sg/kit/navigation.tsx",
    cleanArea.replace('<View style={{ width: SCROLLBAR_GUTTER }}>', '<BaseScrollbar style={{ position: "absolute", right: 2 }} />\n      <View style={{ width: SCROLLBAR_GUTTER }}>'),
    ["scroll-area-overlay"],
  );
  expectHits(
    "missing gutter",
    "src/sg/kit/navigation.tsx",
    cleanArea.replace("SCROLLBAR_GUTTER", "10"),
    ["scroll-area-gutter"],
  );
  expectHits(
    "native indicator left on",
    "src/sg/kit/navigation.tsx",
    cleanArea.replace("scrollbar={false}", "scrollbar"),
    ["scroll-area-native"],
  );
  expectHits("owning wrapper", "src/sg/kit/layout-parts.tsx", "<BaseScrollbar scroll={handle} />", []);
  expectHits("reserved overlay", "src/pages/Example.tsx", "<Scrollbar scroll={handle} /> content paddingRight: SCROLLBAR_GUTTER", []);
  expectHits("padding reserve", "src/pages/Example.tsx", "<BaseScrollbar scroll={handle} style={{ right: 2 }} /> rows paddingEnd: 12", []);
  expectHits("unreserved overlay", "src/pages/Example.tsx", "<Scrollbar scroll={handle} style={{ right: 2 }} />", ["overlay-bar-reserve"]);
  if (failures.length > 0) {
    for (const failure of failures) console.error(failure);
    return 1;
  }
  console.log(`scroll gutter self-test: ${8} probes passed`);
  return 0;
}

if (process.argv.includes("--self-test")) process.exit(selfTest());
process.exit(runRepo());
