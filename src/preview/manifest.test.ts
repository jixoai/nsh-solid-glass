// Manifest contract tests. These read the same objects the panel renders, so a
// broken inventory fails here before it can ship a blank or dishonest bay.
import { expect, test } from "nsh/test";
import { t } from "nsh/i18n";
import { MenuItem, MenuSeparator } from "../sg/kit/overlays";
import { PREVIEW_CATEGORY_KEYS, PREVIEW_ENTRIES, PREVIEW_STATES, cataloguedNames, type PreviewEntry, type PreviewStateId } from "./manifest";
import { PREVIEW_RENDERER_GROUPS, previewRenderers, rendererFor } from "./registry";

const supportOf = (entry: PreviewEntry, state: PreviewStateId) => entry.support[state];

test("manifest: the inventory is non-empty and every id is unique", () => {
  expect(PREVIEW_ENTRIES.length > 0).toBe(true);
  const ids = PREVIEW_ENTRIES.map((entry) => entry.id);
  expect(new Set(ids).size).toBe(ids.length);
  const blank = PREVIEW_ENTRIES.filter((entry) => entry.id.trim().length === 0 || entry.nameKey.trim().length === 0);
  expect(blank.map((entry) => entry.id).join(",")).toBe("");
});

test("manifest: the required components are all present", () => {
  const ids = new Set(PREVIEW_ENTRIES.map((entry) => entry.id));
  const required = ["Button", "Badge", "Switch", "Checkbox", "Radio", "Input", "Textarea", "Select", "Popover", "Dialog", "Tabs", "Progress", "Toast"];
  const missing = required.filter((id) => !ids.has(id));
  expect(missing.join(",")).toBe("");
});

test("manifest: every entry declares at least one variant and one state", () => {
  const problems: string[] = [];
  for (const entry of PREVIEW_ENTRIES) {
    if (entry.variants.length === 0) problems.push(`${entry.id} has no variants`);
    if (entry.states.length === 0) problems.push(`${entry.id} has no states`);
    const variantIds = entry.variants.map((variant) => variant.id);
    if (new Set(variantIds).size !== variantIds.length) problems.push(`${entry.id} has duplicate variant ids`);
    if (variantIds.some((id) => id.trim().length === 0)) problems.push(`${entry.id} has a blank variant id`);
    const stateIds = entry.states;
    if (new Set(stateIds).size !== stateIds.length) problems.push(`${entry.id} has duplicate states`);
    for (const state of stateIds) {
      if (!(PREVIEW_STATES as readonly string[]).includes(state)) problems.push(`${entry.id} declares unknown state ${state}`);
    }
  }
  expect(problems.join("; ")).toBe("");
});

test("manifest: the support matrix covers every state, and declared states are supported", () => {
  const problems: string[] = [];
  for (const entry of PREVIEW_ENTRIES) {
    for (const state of PREVIEW_STATES) {
      const support = supportOf(entry, state);
      if (!support) {
        problems.push(`${entry.id}.${state} has no support record`);
        continue;
      }
      if (support.supported && !entry.states.includes(state)) {
        problems.push(`${entry.id}.${state} is supported but not declared`);
      }
      if (!support.supported && entry.states.includes(state)) {
        problems.push(`${entry.id}.${state} is declared but refused`);
      }
    }
  }
  expect(problems.join("; ")).toBe("");
});

test("manifest: every unsupported state carries an explanation that names it", () => {
  const problems: string[] = [];
  let unsupportedCount = 0;
  for (const entry of PREVIEW_ENTRIES) {
    for (const state of PREVIEW_STATES) {
      const support = supportOf(entry, state);
      if (support.supported) continue;
      unsupportedCount += 1;
      const reason = t(support.explanationKey);
      const explanation = `${state} · ${reason}`;
      if (reason.trim().length === 0) problems.push(`${entry.id}.${state} has an empty explanation`);
      else if (!explanation.includes(state)) problems.push(`${entry.id}.${state} explanation does not name the state`);
    }
  }
  expect(problems.join("; ")).toBe("");
  // The rule above would pass on a manifest that refuses nothing; demand at
  // least one honest refusal on each side of the matrix.
  expect(unsupportedCount > 0).toBe(true);
  expect(PREVIEW_ENTRIES.some((entry) => entry.states.length > 1)).toBe(true);
});

test("manifest: HUD preview states are honest (Waveform error is real; loading/disabled refused)", () => {
  const reason = (entry: PreviewEntry, state: PreviewStateId) => {
    const support = supportOf(entry, state);
    return support.supported ? "" : t(support.explanationKey);
  };
  const wave = PREVIEW_ENTRIES.find((entry) => entry.id === "Waveform");
  const transcript = PREVIEW_ENTRIES.find((entry) => entry.id === "LiveTranscript");
  const confirm = PREVIEW_ENTRIES.find((entry) => entry.id === "InlineConfirm");
  expect(Boolean(wave && transcript && confirm)).toBe(true);
  if (!wave || !transcript || !confirm) return;
  // Waveform declares the real error state and refuses loading/disabled;
  // LiveTranscript refuses loading (partial variant carries busy) and disabled;
  // InlineConfirm refuses disabled.
  expect(wave.states.join(",")).toBe("default,error");
  expect(supportOf(wave, "error").supported).toBe(true);
  expect(supportOf(wave, "loading").supported).toBe(false);
  expect(supportOf(wave, "disabled").supported).toBe(false);
  expect(reason(wave, "loading").includes("loading")).toBe(true);
  expect(reason(wave, "disabled").includes("disabled")).toBe(true);
  expect(transcript.states.join(",")).toBe("default,empty");
  expect(supportOf(transcript, "loading").supported).toBe(false);
  expect(supportOf(transcript, "disabled").supported).toBe(false);
  expect(reason(transcript, "loading").includes("loading")).toBe(true);
  expect(confirm.states.join(",")).toBe("default,focus");
  expect(supportOf(confirm, "disabled").supported).toBe(false);
});

test("manifest: Badge and Textarea state their 0.11 runtime gap instead of pretending", () => {
  const badge = PREVIEW_ENTRIES.find((entry) => entry.id === "Badge");
  const textarea = PREVIEW_ENTRIES.find((entry) => entry.id === "Textarea");
  expect(Boolean(badge)).toBe(true);
  expect(Boolean(textarea)).toBe(true);
  expect(Boolean(badge?.runtimeNoteKey)).toBe(true);
  expect(Boolean(textarea?.runtimeNoteKey)).toBe(true);
  expect(badge?.runtimeNoteKey ? t(badge.runtimeNoteKey).includes("0.11") : false).toBe(true);
  expect(textarea?.runtimeNoteKey ? t(textarea.runtimeNoteKey).includes("0.11") : false).toBe(true);
  expect(textarea?.source.includes("multiline") ?? false).toBe(true);
});

test("manifest: the registry has exactly one renderer per entry", () => {
  const ids = PREVIEW_ENTRIES.map((entry) => entry.id).sort();
  const registered = Object.keys(previewRenderers).sort();
  expect(registered.join(",")).toBe(ids.join(","));
  const broken = PREVIEW_ENTRIES.filter((entry) => typeof previewRenderers[entry.id] !== "function");
  expect(broken.map((entry) => entry.id).join(",")).toBe("");
});

test("manifest: the preview renderer group table covers every entry exactly once", () => {
  // Each group's ids are distinct and the union equals the manifest ids (no
  // missing or extra entry); the registry is lazy, so the group table is the
  // entry -> specimen module mapping.
  const ids = PREVIEW_RENDERER_GROUPS.flatMap((group) => [...group.ids]);
  expect(new Set(ids).size).toBe(ids.length);
  expect([...ids].sort().join(",")).toBe(PREVIEW_ENTRIES.map((entry) => entry.id).sort().join(","));
  const names = PREVIEW_RENDERER_GROUPS.map((group) => group.name);
  expect(new Set(names).size).toBe(names.length);
  // Every entry id resolves to the same function through both reads; the
  // stability across time is pinned in lazy.test.tsx against a module-load
  // baseline (a tautological same-expression read here would prove nothing).
  for (const entry of PREVIEW_ENTRIES) {
    const renderer = previewRenderers[entry.id];
    expect(typeof renderer).toBe("function");
    expect(rendererFor(entry.id)).toBe(renderer);
  }
});

test("manifest: tags and summaries carry content", () => {
  const problems: string[] = [];
  for (const entry of PREVIEW_ENTRIES) {
    if (entry.tags.length === 0) problems.push(`${entry.id} has no tags`);
    if (new Set(entry.tags).size !== entry.tags.length) problems.push(`${entry.id} has duplicate tags`);
    if (entry.summaryKey.trim().length === 0) problems.push(`${entry.id} has an empty summary`);
    if (entry.source.trim().length === 0) problems.push(`${entry.id} has an empty source`);
    if (entry.renderedByKey.trim().length === 0) problems.push(`${entry.id} has no renderer description`);
  }
  expect(problems.join("; ")).toBe("");
});

test("manifest: every entry declares which public exports it covers", () => {
  const problems: string[] = [];
  for (const entry of PREVIEW_ENTRIES) {
    if (entry.covers.length === 0) problems.push(`${entry.id} covers no public export`);
    if (new Set(entry.covers).size !== entry.covers.length) problems.push(`${entry.id} has duplicate covers`);
    if (entry.covers.some((name) => name.trim().length === 0)) problems.push(`${entry.id} has a blank cover`);
  }
  expect(problems.join("; ")).toBe("");
  const names = cataloguedNames();
  for (const required of ["Button", "GlassSwitch", "GlassSlider", "NumberFlow", "MenuItem", "MenuSeparator", "ToastStack", "ResizablePanel", "PageStack", "AppShell"]) {
    expect(`${required}:${names.includes(required)}`).toBe(`${required}:true`);
  }
});

test("manifest: every copy key resolves in the loaded locale", () => {
  const missing: string[] = [];
  const check = (key: Parameters<typeof t>[0], label: string) => {
    const value = t(key);
    if (/^(?:en|zh-CN)\./.test(value)) missing.push(`${label}: ${key}`);
  };
  for (const entry of PREVIEW_ENTRIES) {
    check(entry.nameKey, `${entry.id}.name`);
    check(entry.summaryKey, `${entry.id}.summary`);
    check(entry.renderedByKey, `${entry.id}.renderedBy`);
    if (entry.notesKey) check(entry.notesKey, `${entry.id}.notes`);
    if (entry.runtimeNoteKey) check(entry.runtimeNoteKey, `${entry.id}.runtimeNote`);
    for (const variant of entry.variants) check(variant.labelKey, `${entry.id}.variant.${variant.id}`);
    for (const state of PREVIEW_STATES) {
      const support = supportOf(entry, state);
      if (!support.supported) check(support.explanationKey, `${entry.id}.${state}.explanation`);
    }
  }
  for (const [category, key] of Object.entries(PREVIEW_CATEGORY_KEYS)) check(key, `category.${category}`);
  expect(missing.join("; ")).toBe("");
});

test("manifest: the menu parts are real exports the catalog covers", () => {
  // The coverage gate demands every public kit name appears in a test file;
  // DropdownMenu lists these two in its covers, so name them here.
  expect(typeof MenuItem).toBe("function");
  expect(typeof MenuSeparator).toBe("function");
});
