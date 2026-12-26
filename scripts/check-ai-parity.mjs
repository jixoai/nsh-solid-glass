#!/usr/bin/env node
/**
 * Solid Glass AI parity gate: the upstream-parity components keep the numbers
 * they were traced from.
 *
 * The sources of truth are the pinned upstream files (`src/components/ui/*.tsx`
 * and `src/solid-glass.css` at the commit in `theme/solid-glass.lock.json`) and
 * the matrix in `research/solid-glass-ai-parity.md`. This gate does not compare
 * against a network checkout; it pins the translated numbers that the native
 * kit must keep: radii, paddings, gaps, font sizes, line heights and the
 * exports the catalog promises.
 *
 *   node scripts/check-ai-parity.mjs              # scan this repo
 *   node scripts/check-ai-parity.mjs --self-test  # prove every probe fires
 *
 * Exit codes: 0 clean, 1 hits.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");

const FILES = {
  ai: "src/sg/kit/ai.tsx",
  solid: "src/sg/kit/solid-ai.tsx",
  specimen: "src/preview/specimens/ai.tsx",
  page: "src/pages/AI.tsx",
};

/** One metric that must stay at its upstream value. */
export const PROBES = [
  // ---- Bubble / Message (upstream ui/bubble.tsx, ui/message.tsx) -----------
  { file: "ai", pattern: /const BUBBLE_RADIUS = 19\.6;/, bad: "const BUBBLE_RADIUS = 14;", why: "bubble radius is --radius-xl (19.6)" },
  { file: "ai", pattern: /maxWidth: ghost\(\) \? "100%" : "80%"/, bad: 'maxWidth: "86%"', why: "Bubble max width is 80%" },
  { file: "ai", pattern: /paddingHorizontal: variant\(\) === "ghost" \? 0 : 12/, bad: "paddingHorizontal: 10", why: "BubbleContent px-3 (12)" },
  { file: "ai", pattern: /paddingVertical: variant\(\) === "ghost" \? 0 : 8/, bad: "paddingVertical: 9", why: "BubbleContent py-2 (8)" },
  { file: "ai", pattern: /export function BubbleGroup[\s\S]{0,300}?gap: 8/, bad: "export function GroupOld() { return null }", why: "BubbleGroup gap-2 (8)" },
  { file: "ai", pattern: /export function MessageGroup[\s\S]{0,300}?gap: 8/, bad: "export function GroupOld() { return null }", why: "MessageGroup gap-2 (8)" },
  { file: "ai", pattern: /gap: 8,\n\s*width: "100%",\n\s*minWidth: 0/, bad: "gap: 9", why: "Message gap-2 (8)" },
  { file: "ai", pattern: /gap: 10,\n\s*alignItems: align\(\) === "end"/, bad: "gap: 5", why: "MessageContent gap-2.5 (10)" },
  { file: "ai", pattern: /export function MessageHeader[\s\S]{0,900}?fontSize: 12, fontWeight: "500"/, bad: "export function HeaderOld() { return null }", why: "MessageHeader px-3 / text-xs" },
  { file: "ai", pattern: /export function MessageScrollerContent[\s\S]*?gap: 24/, bad: "gap: 16", why: "MessageScrollerContent gap-6 (24)" },
  // BubbleReactions diverges from upstream's absolute overlay on purpose: the
  // row stays in flow inside the Bubble column so a following sibling never
  // sits under the pills (upstream's `has-[button]:p-0` keeps buttons in the
  // pill; the kit's outer pane is a 2 pt-inset flat popover pane and each
  // button owns its padding: min 28 pt, px 8, py 4, 13 pt label, tabular
  // muted count). The function must not leave the flow (no absolute position
  // or translate — array or string form — and no side-derived alignment
  // default) and must keep that flat single-pane recipe.
  { file: "ai", pattern: /export function BubbleReactions\(props: BubbleReactionsProps\) \{(?:(?!position: "absolute"|transform:\s*\[\s*\{\s*translateY|transform:\s*["'`]|translate:)[\s\S])*?export interface BubbleProps/, bad: 'export function BubbleReactions(props: BubbleReactionsProps) { position: "absolute"; transform: [{ translateY: 20 }]; export interface BubbleProps', why: "BubbleReactions in-flow row (no absolute/translate; documented divergence from upstream's overlay)" },
  { file: "ai", pattern: /export function BubbleReactions\(props: BubbleReactionsProps\) \{(?:(?!transform:\s*["'`])[\s\S])*?export interface BubbleProps/, bad: 'export function BubbleReactions(props: BubbleReactionsProps) { transform: "translateY(20px)"; export interface BubbleProps', why: "BubbleReactions string translate form is in flow (no string transform)" },
  { file: "ai", pattern: /const align = \(\) => props\.align;/, bad: 'const align = () => props.align ?? (side() === "top" ? "start" : undefined);', why: "BubbleReactions alignment follows align or the Bubble only (side never defaults alignment)" },
  { file: "ai", pattern: /padding: 2,\n\s*width: "fit-content",[\s\S]*?minHeight: 28,\n\s*paddingHorizontal: 8,\n\s*paddingVertical: 4,[\s\S]*?fontSize: 13, lineHeight: 18, color: token\("foreground"\) \}\}>\{reaction\(\)\.label\}[\s\S]*?fontVariant: \["tabular-nums"\], color: token\("muted-foreground"\)/, bad: "padding: 6", why: "BubbleReactions flat single-pane row (padding 2, fit-content) with 28 pt buttons (px 8, py 4), 13 pt label and tabular muted count" },
  { file: "ai", pattern: /"tinted" \| "accent"/, bad: '"tinted"', why: "legacy accent stays an alias of tinted" },

  // ---- Attachment (upstream ui/attachment.tsx) ------------------------------
  { file: "ai", pattern: /default: \{ gap: 8, fontSize: 14, media: 40, mediaRadius: 14, cardRadius: 19\.6 \}/, bad: "default: { gap: 9, fontSize: 13, media: 30, mediaRadius: 11, cardRadius: 14 }", why: "Attachment default size metrics" },
  { file: "ai", pattern: /sm: \{ gap: 10, fontSize: 12, media: 32, mediaRadius: 14, cardRadius: 19\.6 \}/, bad: "sm: { gap: 8, fontSize: 12, media: 30, mediaRadius: 11, cardRadius: 14 }", why: "Attachment sm metrics" },
  { file: "ai", pattern: /xs: \{ gap: 6, fontSize: 12, media: 28, mediaRadius: 11\.2, cardRadius: 14 \}/, bad: "xs: { gap: 6, fontSize: 12, media: 24, mediaRadius: 11, cardRadius: 14 }", why: "Attachment xs metrics" },
  { file: "ai", pattern: /minWidth: orientation\(\) === "vertical" \? 0 : 160/, bad: "minWidth: 140", why: "Attachment horizontal min-w-40 (160)" },
  { file: "ai", pattern: /width: orientation\(\) === "vertical" \? 96 : "fit-content"/, bad: 'width: "fit-content"', why: "Attachment vertical w-24 (96)" },
  { file: "ai", pattern: /export function AttachmentTrigger\b/, bad: "export function AttachmentTriggerOld", why: "AttachmentTrigger export" },
  { file: "ai", pattern: /export function AttachmentGroup\b/, bad: "export function AttachmentGroupOld", why: "AttachmentGroup export" },
  { file: "ai", pattern: /export function MarkerIcon\b/, bad: "export function MarkerIconOld", why: "MarkerIcon export" },
  { file: "ai", pattern: /export function MarkerContent\b/, bad: "export function MarkerContentOld", why: "MarkerContent export" },
  { file: "ai", pattern: /<If when=\{streaming\(\)\}>\n\s*<GradientText label=\{summary\(\)\} tone="shimmer" fontSize=\{12\.5\} lineHeight=\{18\} \/>/, bad: '<Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{summary()}</Text>', why: "Reasoning streaming summary is gradient-clipped (status-shimmer) at 12.5" },
  { file: "ai", pattern: /fontSize: 12\.5, lineHeight: 18, color: token\("muted-foreground"\) \}\}>\{summary\(\)\}/, bad: "fontSize: 12", why: "Reasoning idle summary stays muted at 12.5" },
  { file: "ai", pattern: /fontSize: 13, lineHeight: 21\.125/, bad: "fontSize: 12.5, lineHeight: 19", why: "Reasoning body 13 / leading-relaxed" },
  { file: "ai", pattern: /borderLeftWidth: 2,/, bad: "borderLeftWidth: 1,", why: "Reasoning border-l-2" },

  // ---- solid-ai.tsx shared radii -------------------------------------------
  { file: "solid", pattern: /const RADIUS_XL = 19\.6;/, bad: "const RADIUS_XL = 14;", why: "radius-xl 19.6" },
  { file: "solid", pattern: /const RADIUS_MD = 11\.2;/, bad: "const RADIUS_MD = 14;", why: "radius-md 11.2" },
  { file: "solid", pattern: /const RADIUS_SM = 8\.4;/, bad: "const RADIUS_SM = 11;", why: "radius-sm 8.4" },

  // ---- Composer (upstream ui/composer.tsx) ---------------------------------
  { file: "solid", pattern: /paddingTop: 8,\n\s*paddingBottom: 8,\n\s*paddingLeft: 8,\n\s*paddingRight: 4,/, bad: "padding: 9", why: "Composer py-2 pl-2 pr-1" },
  { file: "solid", pattern: /maxHeight: 200,/, bad: "maxHeight: 180,", why: "Composer textarea max-h-50 (200)" },
  { file: "solid", pattern: /paddingVertical: 4,\n\s*fontSize: 14,\n\s*lineHeight: 24,/, bad: "fontSize: 13,\nlineHeight: 20,", why: "Composer text-sm leading-6" },
  { file: "solid", pattern: /width: 32,\n\s*height: 32,/, bad: "width: 30,\nheight: 30,", why: "Composer send mark 32" },
  { file: "solid", pattern: /marginTop: 4,[\s\S]{0,200}?paddingRight: 9,\n\s*paddingLeft: 10,/, bad: "marginTop: 6", why: "ComposerFooter mt-1 pr-[9px] pl-2.5" },
  { file: "solid", pattern: /height: 24,\n\s*flexDirection: "row",\n\s*alignItems: "center",\n\s*gap: 4,\n\s*paddingHorizontal: 6,/, bad: "height: 28", why: "ComposerPick h-6 (24)" },

  // ---- StatusGlyph / TurnStatus -------------------------------------------
  { file: "solid", pattern: /const GLYPH_RADIUS = 1\.7;/, bad: "const GLYPH_RADIUS = 2;", why: "glyph point radius 1.7" },
  { file: "solid", pattern: /const CORNERS = \[\n\s*\{ x: 8, y: 2\.6 \},/, bad: "const CORNERS = []", why: "glyph triangle corners" },
  { file: "solid", pattern: /export function formatDuration/, bad: "function formatDuration", why: "formatDuration export" },
  { file: "solid", pattern: /export function useElapsed/, bad: "function useElapsed", why: "useElapsed export" },
  { file: "solid", pattern: /height: 20, maxWidth: "100%", alignItems: "center", gap: 6/, bad: "height: 24", why: "TurnStatus h-5 (20)" },
  { file: "solid", pattern: /<GradientText label=\{props\.label \?\? ""\} tone="shimmer" fontSize=\{12\.5\} lineHeight=\{18\} numberOfLines=\{1\}/, bad: "<Text>{props.label}</Text>", why: "TurnStatus label is gradient-clipped (status-shimmer) at 12.5" },
  { file: "solid", pattern: /tone="shimmer" fontSize=\{12\.5\} lineHeight=\{18\} numberOfLines=\{1\} style=\{\{ flexShrink: 1, minWidth: 0 \}\}/, bad: 'style={{ minWidth: 0 }}', why: "TurnStatus label keeps its truncation (flexShrink 1, minWidth 0)" },
  // ---- Steps / diff ---------------------------------------------------------
  { file: "solid", pattern: /paddingHorizontal: 10, paddingVertical: 6, borderTopWidth: index\(\) === 0 \? 0 : 1/, bad: "paddingHorizontal: 8", why: "StepList rows px-2.5 py-1.5" },
  { file: "solid", pattern: /export function OutputBlock[\s\S]{0,1200}?fontSize: 11\.5,\n\s*lineHeight: 18\.4,/, bad: "export function OutputBlockOld() { return null }", why: "OutputBlock/DiffView mono 11.5 / 1.6" },
  { file: "solid", pattern: /paddingHorizontal: 12, paddingVertical: 4 \}\}>/, bad: "paddingHorizontal: 10", why: "OutputBlock label px-3 py-1 text-[11px]" },
  { file: "solid", pattern: /maxHeight: props\.maxHeight \?\? 256/, bad: "maxHeight: 200", why: "OutputBlock max-h-64 (256)" },
  { file: "solid", pattern: /maxHeight: props\.maxHeight \?\? 320/, bad: "maxHeight: 280", why: "DiffView max-h-80 (320)" },
  { file: "solid", pattern: /export function patchStats/, bad: "function patchStats", why: "patchStats export" },
  { file: "solid", pattern: /fontVariant: \["tabular-nums"\], fontSize: 12, lineHeight: 17, color: toneInk\("success"\)/, bad: "fontSize: 13", why: "DiffStats 12 pt tabular" },

  // ---- AskCard / ContextRing ----------------------------------------------
  { file: "solid", pattern: /fontSize: 11\.5, lineHeight: 16, color: toneInk\("warning"\)/, bad: "fontSize: 11", why: "AskCard eyebrow 11.5" },
  { file: "solid", pattern: /marginTop: 4, fontSize: 14, lineHeight: 22\.75/, bad: "fontSize: 13", why: "AskCard question 14 / relaxed" },
  { file: "solid", pattern: /height: 28,\n\s*paddingHorizontal: 10,/, bad: "height: 30,", why: "AskCard option h-7" },
  { file: "solid", pattern: /export function ContextRing[\s\S]{0,2200}?width: 24, height: 24, alignItems: "center", justifyContent: "center", \.\.\.corners\(RADIUS_SM\)/, bad: "export function ContextRingOld() { return null }", why: "ContextRing trigger 24" },
  { file: "solid", pattern: /width: 288, minWidth: 0, padding: 12, gap: 8/, bad: "width: 320", why: "ContextRing popover w-72 (288)" },
  { file: "solid", pattern: /height: 4, flexDirection: "row", gap: 1/, bad: "height: 6", why: "ContextRing bar h-1" },
  { file: "solid", pattern: /export function compactTokens/, bad: "function compactTokens", why: "compactTokens export" },

  // ---- Notices / loader / tag ----------------------------------------------
  { file: "solid", pattern: /width: 6,\n\s*height: 6,\n\s*flexShrink: 0,\n\s*\.\.\.corners\(3\)/, bad: "width: 8", why: "TaskNotice dot size-1.5 (6)" },
  { file: "solid", pattern: /export function TaskNotice[\s\S]{0,1600}?fontSize: 12\.5, lineHeight: 18, color: token\("muted-foreground"\)/, bad: "export function TaskNoticeOld() { return null }", why: "TaskNotice 12.5" },
  { file: "solid", pattern: /width: 3,\n\s*height: 3,\n\s*\.\.\.corners\(1\.5\)/, bad: "width: 4", why: "DotLoader dots 3 pt" },
  { file: "solid", pattern: /flexDirection: "row", alignItems: "center", gap: 2, \.\.\.\(props\.style \?\? \{\}\) \}\}>\n\s*<Each of=\{\[0, 1, 2\]\}>/, bad: "gap: 4", why: "DotLoader gap 2" },
  { file: "solid", pattern: /height: 28,\n\s*width: "fit-content",\n\s*maxWidth: 176,/, bad: "height: 30", why: "Tag h-7 max-w-44" },
  { file: "solid", pattern: /paddingLeft: 8,\n\s*paddingRight: props\.onRemove \? 4 : 8,/, bad: "paddingLeft: 10", why: "Tag pl-2 pr-1/2" },
  { file: "solid", pattern: /fontSize: 12, lineHeight: 16, color: props\.error/, bad: "fontSize: 13", why: "Tag text 12" },

  // ---- Panel (renamed AgentPanel) -------------------------------------------
  { file: "solid", pattern: /export function AgentPanel/, bad: "export function Panel", why: "upstream Panel is exported as AgentPanel" },
  { file: "solid", pattern: /height: 32,\n\s*flexShrink: 0,\n\s*alignItems: "center",\n\s*gap: 2,/, bad: "height: 36", why: "AgentPanel header h-8" },
  { file: "solid", pattern: /height: 28,\n\s*width: "100%",\n\s*flexDirection: "row",\n\s*alignItems: "center",\n\s*gap: 8,\n\s*paddingHorizontal: 8,/, bad: "height: 30", why: "PanelRow h-7 px-2" },

  // ---- Questionnaire --------------------------------------------------------
  { file: "solid", pattern: /fontSize: 16, lineHeight: 22, fontWeight: "500"/, bad: "fontSize: 15", why: "QuestionnaireTitle text-base leading-snug" },
  { file: "solid", pattern: /minHeight: 44,[\s\S]*?gap: 10,\n\s*paddingHorizontal: 12,\n\s*paddingVertical: 10,/, bad: "minHeight: 40", why: "QuestionnaireChoice min-h-11 px-3 py-2.5" },
  { file: "solid", pattern: /width: 16,\n\s*height: 16,\n\s*flexShrink: 0,\n\s*marginTop: 3,/, bad: "width: 18", why: "Questionnaire indicator 16" },
  { file: "solid", pattern: /height: 44,\n\s*minHeight: 44,/, bad: "height: 36,", why: "QuestionnaireInput min-h-11" },
  { file: "solid", pattern: /minHeight: 44, width: "100%", flexDirection: "row"/, bad: "minHeight: 40", why: "QuestionnaireActions min-h-11" },

  // ---- Exports the public catalog promises ---------------------------------
  ...["Composer", "ComposerFooter", "ComposerFooterEnd", "ComposerPick", "StatusGlyph", "RollingNumber", "TurnStatus", "OutputBlock", "StepRow", "StepList", "StepGroup", "AskCard", "ContextRing", "TaskNotice", "DotLoader", "Tag", "DiffStats", "DiffView", "AgentPanel", "PanelRow"].map((name) => ({
    file: "solid",
    pattern: new RegExp(`export function ${name}\\b`),
    bad: `function ${name}Old`,
    why: `${name} export`,
  })),
  ...["Questionnaire", "QuestionnaireProgress", "QuestionnaireItem", "QuestionnaireTitle", "QuestionnaireDescription", "QuestionnaireChoices", "QuestionnaireChoice", "QuestionnaireChoiceDescription", "QuestionnaireInput", "QuestionnaireError", "QuestionnaireActions", "QuestionnairePrevious", "QuestionnaireSkip", "QuestionnaireNext", "QuestionnaireSubmit"].map((name) => ({
    file: "solid",
    pattern: new RegExp(`export function ${name}\\b`),
    bad: `function ${name}Old`,
    why: `${name} export`,
  })),
];

/** No page or kit module may hard-code a colour or reach for React. */
const HYGIENE = [
  { file: "ai", pattern: /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/, bad: 'const injected = "#123456";', forbid: true, why: "ai.tsx carries no hex colours" },
  { file: "solid", pattern: /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/, bad: 'const injected = "#123456";', forbid: true, why: "solid-ai.tsx carries no hex colours" },
  { file: "specimen", pattern: /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/, bad: 'const injected = "#123456";', forbid: true, why: "AI specimens carry no hex colours" },
  { file: "page", pattern: /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/, bad: 'const injected = "#123456";', forbid: true, why: "AI page carries no hex colours" },
  { file: "ai", pattern: /from "react"/, bad: 'import * as React from "react";', forbid: true, why: "no React import in ai.tsx" },
  { file: "solid", pattern: /from "react"/, bad: 'import * as React from "react";', forbid: true, why: "no React import in solid-ai.tsx" },
];

function scanSources(root = repo) {
  const sources = {};
  for (const [key, path] of Object.entries(FILES)) {
    try {
      sources[key] = readFileSync(join(root, path), "utf8");
    } catch {
      sources[key] = "";
    }
  }
  return sources;
}

/** Pure audit: returns `file: why` strings; empty is clean. */
export function audit(sources) {
  const problems = [];
  for (const probe of [...PROBES, ...HYGIENE]) {
    const source = sources[probe.file] ?? "";
    const found = probe.pattern.test(source);
    if (probe.forbid ? found : !found) problems.push(`${FILES[probe.file]}: ${probe.why}`);
  }
  return problems;
}

function selfTest() {
  const sources = scanSources();
  const problems = audit(sources);
  let failed = false;
  if (problems.length > 0) {
    failed = true;
    console.error("ai-parity: the current tree already fails; fix it before the self-test can prove the probes");
    for (const problem of problems) console.error(`  ${problem}`);
  }
  let fired = 0;
  for (const probe of [...PROBES, ...HYGIENE]) {
    const source = sources[probe.file] ?? "";
    const mutated = probe.forbid ? `${source}\n${probe.bad}\n` : source.replace(probe.pattern, probe.bad);
    if (mutated === source) continue;
    const found = audit({ ...sources, [probe.file]: mutated });
    if (found.some((problem) => problem.includes(probe.why))) fired += 1;
    else {
      failed = true;
      console.error(`FAIL: ${probe.why} did not fire when mutated`);
    }
  }
  if (fired === 0) {
    failed = true;
    console.error("FAIL: no probe fired");
  }
  if (failed) {
    console.error("ai-parity: self-test failed");
    process.exit(1);
  }
  console.log(`ai-parity: self-test clean (${fired} probes fired)`);
}

if (process.argv.includes("--self-test")) {
  selfTest();
} else if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = audit(scanSources());
  if (problems.length > 0) {
    for (const problem of problems) console.error(`ai-parity: ${problem}`);
    console.error(`ai-parity: ${problems.length} problem(s)`);
    process.exit(1);
  }
  console.log(`ai-parity: clean — ${PROBES.length + HYGIENE.length} upstream metrics held`);
}
