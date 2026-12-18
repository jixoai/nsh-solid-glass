// The ComponentsPreview manifest: what can be inspected, in which variants,
// and which states the real component can honestly show.
//
// This file is data only. It imports no runtime from nsh, src/sg or the preview
// registry — only the `TranslationKey` type — so tests and the panel can read
// it without mounting a renderer. Every user-visible line is a key the panel
// and the renderers resolve with `t()`; an explanation key holds the reason
// only, and the panel prefixes the state id it refused.
// `src/preview/registry.tsx` maps every entry id to a live renderer; a test
// checks the two inventories have no missing or extra entry.

import type { TranslationKey } from "nsh/i18n";

/** The states the preview can ask for. An entry declares only the ones it can
 * really express; every other state carries an explanation instead of being
 * rendered as a look-alike default. */
export const PREVIEW_STATES = ["default", "hover", "focus", "disabled", "loading", "empty", "error"] as const;
export type PreviewStateId = (typeof PREVIEW_STATES)[number];

export type PreviewCategory = "action" | "selection" | "form" | "overlay" | "feedback" | "navigation" | "display";

export const PREVIEW_CATEGORY_ORDER: readonly PreviewCategory[] = ["action", "selection", "form", "overlay", "feedback", "navigation", "display"];

/** The category labels, as keys; the panel reads them with `t()`. */
export const PREVIEW_CATEGORY_KEYS: Record<PreviewCategory, TranslationKey> = {
  action: "preview.category.action",
  selection: "preview.category.selection",
  form: "preview.category.form",
  overlay: "preview.category.overlay",
  feedback: "preview.category.feedback",
  navigation: "preview.category.navigation",
  display: "preview.category.display",
};

/** One selectable look of an entry. `props` is descriptive metadata for the
 * renderer (a kind, a placement, a tone); it never feeds a production API
 * directly. */
export type PreviewVariant = {
  readonly id: string;
  readonly labelKey: TranslationKey;
  readonly props?: Readonly<Record<string, string | number | boolean>>;
};

/** A state is either rendered for real or refused with a reason a reviewer can
 * read. There is no third "pretend it works" case. `explanationKey` holds the
 * reason; the panel shows it after the state id. */
export type PreviewSupport = { readonly supported: true } | { readonly supported: false; readonly explanationKey: TranslationKey };

export type PreviewEntry = {
  readonly id: string;
  /** The component name, translated. */
  readonly nameKey: TranslationKey;
  readonly category: PreviewCategory;
  readonly tags: readonly string[];
  readonly summaryKey: TranslationKey;
  /** The production component this entry renders, named for the reader. A
   * technical reference (`nsh/base Button · src/sg/ui.tsx Btn`) stays literal. */
  readonly source: string;
  /** How the renderer builds it, in one sentence. */
  readonly renderedByKey: TranslationKey;
  readonly variants: readonly PreviewVariant[];
  /** The states this entry declares and can show. At least one. */
  readonly states: readonly PreviewStateId[];
  /** The full matrix: every PREVIEW_STATES id is present. */
  readonly support: Record<PreviewStateId, PreviewSupport>;
  readonly notesKey?: TranslationKey;
  /** Set when the runtime has no primitive by this name: what stands in for it. */
  readonly runtimeNoteKey?: TranslationKey;
};

type EntryInput = Omit<PreviewEntry, "support"> & {
  /** Why a non-declared state is not shown. Missing keys get the generic reason. */
  readonly unsupported: Partial<Record<PreviewStateId, TranslationKey>>;
};

function defineEntry(input: EntryInput): PreviewEntry {
  const support = {} as Record<PreviewStateId, PreviewSupport>;
  for (const state of PREVIEW_STATES) {
    if (input.states.includes(state)) {
      support[state] = { supported: true };
    } else {
      support[state] = {
        supported: false,
        explanationKey: input.unsupported[state] ?? "preview.unsupported.generic",
      };
    }
  }
  const { unsupported: _unsupported, ...entry } = input;
  return { ...entry, support };
}

const BUTTON_VARIANTS: readonly PreviewVariant[] = [
  { id: "primary", labelKey: "preview.variant.primary", props: { kind: "primary" } },
  { id: "secondary", labelKey: "preview.variant.secondary", props: { kind: "secondary" } },
  { id: "outline", labelKey: "preview.variant.outline", props: { kind: "outline" } },
  { id: "ghost", labelKey: "preview.variant.ghost", props: { kind: "ghost" } },
];

const BADGE_VARIANTS: readonly PreviewVariant[] = [
  { id: "default", labelKey: "preview.variant.default", props: { tone: "default" } },
  { id: "secondary", labelKey: "preview.variant.secondary", props: { tone: "secondary" } },
  { id: "outline", labelKey: "preview.variant.outline", props: { tone: "outline" } },
  { id: "destructive", labelKey: "preview.variant.destructive", props: { tone: "destructive" } },
];

const SWITCH_VARIANTS: readonly PreviewVariant[] = [
  { id: "off", labelKey: "preview.variant.off", props: { checked: false } },
  { id: "on", labelKey: "preview.variant.on", props: { checked: true } },
];

const CHECKBOX_VARIANTS: readonly PreviewVariant[] = [
  { id: "unchecked", labelKey: "preview.variant.unchecked", props: { checked: false } },
  { id: "checked", labelKey: "preview.variant.checked", props: { checked: true } },
  { id: "indeterminate", labelKey: "preview.variant.indeterminate", props: { indeterminate: true } },
];

const RADIO_VARIANTS: readonly PreviewVariant[] = [
  { id: "unselected", labelKey: "preview.variant.unselected", props: { checked: false } },
  { id: "selected", labelKey: "preview.variant.selected", props: { checked: true } },
];

const INPUT_VARIANTS: readonly PreviewVariant[] = [
  { id: "text", labelKey: "preview.variant.text", props: { icon: "text-cursor-input" } },
  { id: "search", labelKey: "preview.variant.search", props: { icon: "search" } },
  { id: "password", labelKey: "preview.variant.password", props: { masked: true } },
];

const TEXTAREA_VARIANTS: readonly PreviewVariant[] = [
  { id: "empty", labelKey: "preview.variant.empty", props: { value: "" } },
  { id: "filled", labelKey: "preview.variant.filled", props: { value: "filled" } },
];

const SELECT_VARIANTS: readonly PreviewVariant[] = [
  { id: "closed", labelKey: "preview.variant.closed", props: { open: false } },
  { id: "open", labelKey: "preview.variant.open", props: { open: true } },
];

const POPOVER_VARIANTS: readonly PreviewVariant[] = [
  { id: "bottom", labelKey: "preview.variant.bottom", props: { placement: "bottom" } },
  { id: "right", labelKey: "preview.variant.right", props: { placement: "right" } },
];

const DIALOG_VARIANTS: readonly PreviewVariant[] = [
  { id: "confirm", labelKey: "preview.variant.confirm", props: { tone: "default" } },
  { id: "form", labelKey: "preview.variant.form", props: { tone: "form" } },
];

const TABS_VARIANTS: readonly PreviewVariant[] = [
  { id: "underline", labelKey: "preview.variant.underline", props: { indicator: "underline" } },
  { id: "pill", labelKey: "preview.variant.pill", props: { indicator: "pill" } },
];

const PROGRESS_VARIANTS: readonly PreviewVariant[] = [
  { id: "determinate", labelKey: "preview.variant.determinate", props: { indeterminate: false } },
  { id: "indeterminate", labelKey: "preview.variant.indeterminate", props: { indeterminate: true } },
];

const TOAST_VARIANTS: readonly PreviewVariant[] = [
  { id: "success", labelKey: "preview.variant.success", props: { tone: "success" } },
  { id: "info", labelKey: "preview.variant.info", props: { tone: "info" } },
];

/**
 * The inventory. Thirteen entries cover the components a production screen actually
 * uses; where nsh 0.10 has no primitive (Badge, Textarea) the entry says so and
 * renders the runtime-equivalent composition instead of inventing a control.
 */
export const PREVIEW_ENTRIES: readonly PreviewEntry[] = [
  defineEntry({
    id: "Button",
    nameKey: "preview.entry.Button.name",
    category: "action",
    tags: ["control", "action", "press"],
    summaryKey: "preview.entry.Button.summary",
    source: "nsh/base Button · styled like src/sg/ui.tsx Btn",
    renderedByKey: "preview.entry.Button.renderedBy",
    variants: BUTTON_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "loading"],
    unsupported: {
      empty: "preview.entry.Button.unsupported.empty",
      error: "preview.entry.Button.unsupported.error",
    },
    notesKey: "preview.entry.Button.notes",
  }),
  defineEntry({
    id: "Badge",
    nameKey: "preview.entry.Badge.name",
    category: "display",
    tags: ["label", "status", "tone"],
    summaryKey: "preview.entry.Badge.summary",
    source: "nsh View + src/sg/ui.tsx Chip · materials.badge()",
    renderedByKey: "preview.entry.Badge.renderedBy",
    runtimeNoteKey: "preview.entry.Badge.runtimeNote",
    variants: BADGE_VARIANTS,
    states: ["default"],
    unsupported: {
      hover: "preview.entry.Badge.unsupported.hover",
      focus: "preview.entry.Badge.unsupported.focus",
      disabled: "preview.entry.Badge.unsupported.disabled",
      loading: "preview.entry.Badge.unsupported.loading",
      empty: "preview.entry.Badge.unsupported.empty",
      error: "preview.entry.Badge.unsupported.error",
    },
  }),
  defineEntry({
    id: "Switch",
    nameKey: "preview.entry.Switch.name",
    category: "selection",
    tags: ["control", "toggle", "settings"],
    summaryKey: "preview.entry.Switch.summary",
    source: "nsh/base Switch · track/thumb materials",
    renderedByKey: "preview.entry.Switch.renderedBy",
    variants: SWITCH_VARIANTS,
    states: ["default", "hover", "focus", "disabled"],
    unsupported: {
      loading: "preview.entry.Switch.unsupported.loading",
      empty: "preview.entry.Switch.unsupported.empty",
      error: "preview.entry.Switch.unsupported.error",
    },
    notesKey: "preview.entry.Switch.notes",
  }),
  defineEntry({
    id: "Checkbox",
    nameKey: "preview.entry.Checkbox.name",
    category: "selection",
    tags: ["control", "multi-select", "filter"],
    summaryKey: "preview.entry.Checkbox.summary",
    source: "nsh/base Checkbox · indicator materials",
    renderedByKey: "preview.entry.Checkbox.renderedBy",
    variants: CHECKBOX_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "error"],
    unsupported: {
      loading: "preview.entry.Checkbox.unsupported.loading",
      empty: "preview.entry.Checkbox.unsupported.empty",
    },
    notesKey: "preview.entry.Checkbox.notes",
  }),
  defineEntry({
    id: "Radio",
    nameKey: "preview.entry.Radio.name",
    category: "selection",
    tags: ["control", "single-select", "group"],
    summaryKey: "preview.entry.Radio.summary",
    source: "nsh/base Radio + RadioGroup",
    renderedByKey: "preview.entry.Radio.renderedBy",
    variants: RADIO_VARIANTS,
    states: ["default", "hover", "focus", "disabled"],
    unsupported: {
      loading: "preview.entry.Radio.unsupported.loading",
      empty: "preview.entry.Radio.unsupported.empty",
      error: "preview.entry.Radio.unsupported.error",
    },
  }),
  defineEntry({
    id: "Input",
    nameKey: "preview.entry.Input.name",
    category: "form",
    tags: ["field", "text", "form"],
    summaryKey: "preview.entry.Input.summary",
    source: "nsh/base Input · field() material",
    renderedByKey: "preview.entry.Input.renderedBy",
    variants: INPUT_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "empty", "error"],
    unsupported: {
      loading: "preview.entry.Input.unsupported.loading",
    },
    notesKey: "preview.entry.Input.notes",
  }),
  defineEntry({
    id: "Textarea",
    nameKey: "preview.entry.Textarea.name",
    category: "form",
    tags: ["field", "multiline", "form"],
    summaryKey: "preview.entry.Textarea.summary",
    source: "nsh/base Input (multiline) · field() material",
    renderedByKey: "preview.entry.Textarea.renderedBy",
    runtimeNoteKey: "preview.entry.Textarea.runtimeNote",
    variants: TEXTAREA_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "empty", "error"],
    unsupported: {
      loading: "preview.entry.Textarea.unsupported.loading",
    },
  }),
  defineEntry({
    id: "Select",
    nameKey: "preview.entry.Select.name",
    category: "form",
    tags: ["field", "popup", "single-select"],
    summaryKey: "preview.entry.Select.summary",
    source: "nsh/base Select · popover() popup",
    renderedByKey: "preview.entry.Select.renderedBy",
    variants: SELECT_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "empty", "error"],
    unsupported: {
      loading: "preview.entry.Select.unsupported.loading",
    },
    notesKey: "preview.entry.Select.notes",
  }),
  defineEntry({
    id: "Popover",
    nameKey: "preview.entry.Popover.name",
    category: "overlay",
    tags: ["overlay", "anchored", "popup"],
    summaryKey: "preview.entry.Popover.summary",
    source: "nsh/base Popover · popover() popup",
    renderedByKey: "preview.entry.Popover.renderedBy",
    variants: POPOVER_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "empty"],
    unsupported: {
      loading: "preview.entry.Popover.unsupported.loading",
      error: "preview.entry.Popover.unsupported.error",
    },
    notesKey: "preview.entry.Popover.notes",
  }),
  defineEntry({
    id: "Dialog",
    nameKey: "preview.entry.Dialog.name",
    category: "overlay",
    tags: ["overlay", "modal", "confirm"],
    summaryKey: "preview.entry.Dialog.summary",
    source: "nsh/base Dialog · popover() popup",
    renderedByKey: "preview.entry.Dialog.renderedBy",
    variants: DIALOG_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "empty", "error"],
    unsupported: {
      loading: "preview.entry.Dialog.unsupported.loading",
    },
    notesKey: "preview.entry.Dialog.notes",
  }),
  defineEntry({
    id: "Tabs",
    nameKey: "preview.entry.Tabs.name",
    category: "navigation",
    tags: ["navigation", "selection", "sections"],
    summaryKey: "preview.entry.Tabs.summary",
    source: "nsh/base Tabs + Tab",
    renderedByKey: "preview.entry.Tabs.renderedBy",
    variants: TABS_VARIANTS,
    states: ["default", "hover", "focus", "disabled"],
    unsupported: {
      loading: "preview.entry.Tabs.unsupported.loading",
      empty: "preview.entry.Tabs.unsupported.empty",
      error: "preview.entry.Tabs.unsupported.error",
    },
  }),
  defineEntry({
    id: "Progress",
    nameKey: "preview.entry.Progress.name",
    category: "feedback",
    tags: ["feedback", "progress", "status"],
    summaryKey: "preview.entry.Progress.summary",
    source: "nsh/base Progress · well()/ink()",
    renderedByKey: "preview.entry.Progress.renderedBy",
    variants: PROGRESS_VARIANTS,
    states: ["default", "loading", "empty", "error"],
    unsupported: {
      hover: "preview.entry.Progress.unsupported.hover",
      focus: "preview.entry.Progress.unsupported.focus",
      disabled: "preview.entry.Progress.unsupported.disabled",
    },
    notesKey: "preview.entry.Progress.notes",
  }),
  defineEntry({
    id: "Toast",
    nameKey: "preview.entry.Toast.name",
    category: "feedback",
    tags: ["feedback", "overlay", "message"],
    summaryKey: "preview.entry.Toast.summary",
    source: "nsh/base Toast + ToastStack · popover()",
    renderedByKey: "preview.entry.Toast.renderedBy",
    variants: TOAST_VARIANTS,
    states: ["default", "loading", "error", "empty"],
    unsupported: {
      hover: "preview.entry.Toast.unsupported.hover",
      focus: "preview.entry.Toast.unsupported.focus",
      disabled: "preview.entry.Toast.unsupported.disabled",
    },
  }),
];

/** The entries as a map, for direct id lookup in a renderer. */
export const PREVIEW_ENTRY_BY_ID: Readonly<Record<string, PreviewEntry>> = Object.fromEntries(
  PREVIEW_ENTRIES.map((entry) => [entry.id, entry]),
);
