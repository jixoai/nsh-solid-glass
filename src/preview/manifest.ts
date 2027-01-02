// The ComponentsPreview catalog: what can be inspected, in which variants,
// which states the real component can honestly show, and which public exports
// each entry covers.
//
// This file is data only. It imports no runtime from nsh, src/sg or the preview
// registry — only the `TranslationKey` type — so tests, the panel and
// `scripts/check-kit-coverage.mjs` can read it without mounting a renderer.
//
// `covers` is the coverage contract: every public component export from
// `src/sg/kit/*.tsx` and `src/sg/controls.tsx` appears in exactly one entry's
// `covers` list. A family entry may list its parts (CardHeader, TableRow), so
// the live bay shows the family while the export still has a home. The gate
// scans `covers: [...]` literals in this file; keep them literal arrays.
//
// `src/preview/registry.tsx` maps every entry id to a live renderer; a test
// checks the two inventories have no missing or extra entry.

import type { TranslationKey } from "nsh/i18n";

/** The states the preview can ask for. An entry declares only the ones it can
 * really express; every other state carries an explanation instead of being
 * rendered as a look-alike default. */
export const PREVIEW_STATES = ["default", "hover", "focus", "disabled", "loading", "empty", "error"] as const;
export type PreviewStateId = (typeof PREVIEW_STATES)[number];

export type PreviewCategory =
  | "action"
  | "selection"
  | "form"
  | "display"
  | "feedback"
  | "navigation"
  | "overlay"
  | "motion"
  | "effects"
  | "ai"
  | "primitive"
  | "hud"
  | "shell";

export const PREVIEW_CATEGORY_ORDER: readonly PreviewCategory[] = [
  "shell",
  "action",
  "selection",
  "form",
  "display",
  "feedback",
  "navigation",
  "overlay",
  "motion",
  "effects",
  "ai",
  "primitive",
  "hud",
];

/** The category labels, as keys; the panel reads them with `t()`. */
export const PREVIEW_CATEGORY_KEYS: Record<PreviewCategory, TranslationKey> = {
  action: "catalog.category.action",
  selection: "catalog.category.selection",
  form: "catalog.category.form",
  display: "catalog.category.display",
  feedback: "catalog.category.feedback",
  navigation: "catalog.category.navigation",
  overlay: "catalog.category.overlay",
  motion: "catalog.category.motion",
  effects: "catalog.category.effects",
  ai: "catalog.category.ai",
  primitive: "catalog.category.primitive",
  hud: "catalog.category.hud",
  shell: "catalog.category.shell",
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
  /** Every public export this entry makes reachable in the preview. The
   * coverage gate unions these lists and demands the public kit's exports. */
  readonly covers: readonly string[];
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

const DEFAULT_VARIANT: PreviewVariant = { id: "default", labelKey: "preview.variant.default" };

/** The locale keys for a catalog-only entry live under `catalog.entry.<id>`. */
function entryKey(id: string, part: string): TranslationKey {
  return `catalog.entry.${id}.${part}` as TranslationKey;
}

/** A catalog entry with the common shape: default variant, default state,
 * generic refusals, and its three copy keys under `catalog.entry.<id>`. */
function catalogEntry(input: {
  readonly id: string;
  readonly category: PreviewCategory;
  readonly covers: readonly string[];
  readonly tags: readonly string[];
  readonly source: string;
  readonly states?: readonly PreviewStateId[];
  readonly variants?: readonly PreviewVariant[];
  readonly unsupported?: Partial<Record<PreviewStateId, TranslationKey>>;
  readonly notesKey?: TranslationKey;
  readonly runtimeNoteKey?: TranslationKey;
}): PreviewEntry {
  return defineEntry({
    id: input.id,
    nameKey: entryKey(input.id, "name"),
    category: input.category,
    tags: input.tags,
    summaryKey: entryKey(input.id, "summary"),
    source: input.source,
    renderedByKey: entryKey(input.id, "renderedBy"),
    covers: input.covers,
    variants: input.variants ?? [DEFAULT_VARIANT],
    states: input.states ?? ["default"],
    unsupported: input.unsupported ?? {},
    notesKey: input.notesKey,
    runtimeNoteKey: input.runtimeNoteKey,
  });
}

const BUTTON_VARIANTS: readonly PreviewVariant[] = [
  { id: "primary", labelKey: "preview.variant.primary", props: { kind: "primary" } },
  { id: "secondary", labelKey: "preview.variant.secondary", props: { kind: "secondary" } },
  { id: "outline", labelKey: "preview.variant.outline", props: { kind: "outline" } },
  { id: "ghost", labelKey: "preview.variant.ghost", props: { kind: "ghost" } },
  { id: "destructive", labelKey: "preview.variant.destructive", props: { kind: "destructive" } },
  { id: "pill", labelKey: "preview.variant.pill", props: { shape: "pill", icon: "check", iconRight: "chevron-right" } },
  { id: "custom-icon", labelKey: "preview.variant.customIcon", props: { icon: "custom-node", iconRight: "custom-node" } },
];

const BADGE_VARIANTS: readonly PreviewVariant[] = [
  { id: "default", labelKey: "preview.variant.default", props: { tone: "default" } },
  { id: "secondary", labelKey: "preview.variant.secondary", props: { tone: "secondary" } },
  { id: "outline", labelKey: "preview.variant.outline", props: { tone: "outline" } },
  { id: "destructive", labelKey: "preview.variant.destructive", props: { tone: "destructive" } },
  { id: "success", labelKey: "preview.variant.success", props: { tone: "success" } },
  { id: "warning", labelKey: "preview.variant.warning", props: { tone: "warning" } },
  { id: "info", labelKey: "preview.variant.info", props: { tone: "info" } },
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

// Filled is the default variant: the declared `empty` state clears the text and
// is visibly distinct from `state=default` (an empty default variant would make
// `empty` a look-alike default).
const TEXTAREA_VARIANTS: readonly PreviewVariant[] = [
  { id: "filled", labelKey: "preview.variant.filled", props: { value: "filled" } },
  { id: "empty", labelKey: "preview.variant.empty", props: { value: "" } },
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
  { id: "vertical", labelKey: "catalog.variant.vertical", props: { orientation: "vertical" } },
];

const PROGRESS_VARIANTS: readonly PreviewVariant[] = [
  { id: "determinate", labelKey: "preview.variant.determinate", props: { indeterminate: false } },
  { id: "indeterminate", labelKey: "preview.variant.indeterminate", props: { indeterminate: true } },
];

const TOAST_VARIANTS: readonly PreviewVariant[] = [
  { id: "success", labelKey: "preview.variant.success", props: { tone: "success" } },
  { id: "info", labelKey: "preview.variant.info", props: { tone: "info" } },
];

/** The inventory. Family entries list their parts in `covers`; every public
 * component export therefore has one entry that renders it or its family. */
export const PREVIEW_ENTRIES: readonly PreviewEntry[] = [
  // -------------------------------------------------------------------------
  // Actions
  defineEntry({
    id: "Button",
    nameKey: "preview.entry.Button.name",
    category: "action",
    tags: ["control", "action", "press"],
    summaryKey: "preview.entry.Button.summary",
    source: "src/sg/kit/base.tsx Button · nsh/base Button with primary()/control()",
    renderedByKey: "preview.entry.Button.renderedBy",
    covers: ["Button"],
    variants: BUTTON_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "loading"],
    unsupported: {
      empty: "preview.entry.Button.unsupported.empty",
      error: "preview.entry.Button.unsupported.error",
    },
    notesKey: "preview.entry.Button.notes",
  }),
  catalogEntry({
    id: "LiquidButton",
    category: "action",
    covers: ["LiquidButton"],
    tags: ["glass", "native", "press"],
    source: "src/sg/kit/liquid.tsx LiquidButton · nsh/base Button + glassEffect, Solid Glass fallback",
    states: ["default", "disabled", "loading"],
    variants: [
      { id: "regular", labelKey: "catalog.variant.regular", props: { material: "regular" } },
      { id: "clear", labelKey: "catalog.variant.clear", props: { material: "clear" } },
      { id: "primary", labelKey: "preview.variant.primary", props: { tone: "primary" } },
      { id: "destructive", labelKey: "preview.variant.destructive", props: { tone: "destructive" } },
      { id: "rounded", labelKey: "catalog.variant.rounded", props: { shape: "rounded" } },
    ],
  }),
  catalogEntry({
    id: "IconButton",
    category: "action",
    covers: ["IconButton"],
    tags: ["press", "icon", "compact"],
    source: "src/sg/kit/base.tsx IconButton · nsh/base Button",
    states: ["default", "disabled", "loading"],
    variants: [
      { id: "square", labelKey: "catalog.variant.square", props: { shape: "square" } },
      { id: "circle", labelKey: "catalog.variant.circle", props: { shape: "circle" } },
    ],
  }),
  catalogEntry({
    id: "Link",
    category: "action",
    covers: ["Link"],
    tags: ["text", "navigation", "inline"],
    source: "src/sg/kit/base.tsx Link · nsh/base Link with the brand ink",
    states: ["default", "disabled"],
    variants: [
      { id: "default", labelKey: "preview.variant.default", props: { tone: "default" } },
      { id: "brand", labelKey: "catalog.variant.brand", props: { tone: "brand" } },
      { id: "muted", labelKey: "catalog.variant.muted", props: { tone: "muted" } },
    ],
  }),
  catalogEntry({
    id: "Toggle",
    category: "action",
    covers: ["Toggle", "ToggleGroup"],
    tags: ["press", "selection", "view"],
    source: "src/sg/kit/base.tsx Toggle + ToggleGroup",
    states: ["default", "disabled"],
    variants: [
      { id: "toggle", labelKey: "catalog.variant.toggle", props: { kind: "toggle" } },
      { id: "group", labelKey: "catalog.variant.group", props: { kind: "group" } },
    ],
  }),

  // -------------------------------------------------------------------------
  // Selection
  defineEntry({
    id: "Switch",
    nameKey: "preview.entry.Switch.name",
    category: "selection",
    tags: ["control", "toggle", "settings"],
    summaryKey: "preview.entry.Switch.summary",
    source: "src/sg/controls.tsx GlassSwitch · nsh/base Switch track/thumb",
    renderedByKey: "preview.entry.Switch.renderedBy",
    covers: ["Switch", "GlassSwitch"],
    variants: SWITCH_VARIANTS,
    states: ["default", "disabled"],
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
    source: "src/sg/controls.tsx GlassCheckbox · nsh/base Checkbox indicator",
    renderedByKey: "preview.entry.Checkbox.renderedBy",
    covers: ["Checkbox", "GlassCheckbox"],
    variants: CHECKBOX_VARIANTS,
    states: ["default", "disabled", "error"],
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
    source: "src/sg/controls.tsx GlassRadio + GlassRadioGroup · nsh/base Radio",
    renderedByKey: "preview.entry.Radio.renderedBy",
    covers: ["Radio", "RadioGroup", "GlassRadio", "GlassRadioGroup"],
    variants: RADIO_VARIANTS,
    states: ["default", "disabled"],
    unsupported: {
      loading: "preview.entry.Radio.unsupported.loading",
      empty: "preview.entry.Radio.unsupported.empty",
      error: "preview.entry.Radio.unsupported.error",
    },
  }),
  catalogEntry({
    id: "Slider",
    category: "selection",
    covers: ["Slider", "GlassSlider"],
    tags: ["control", "range", "value"],
    source: "src/sg/controls.tsx GlassSlider · nsh/base Slider",
    states: ["default", "disabled"],
  }),

  // -------------------------------------------------------------------------
  // Forms
  catalogEntry({
    id: "GlassField",
    category: "form",
    covers: ["GlassField", "glassFieldStyle"],
    tags: ["field", "text", "focus"],
    source: "src/sg/controls.tsx GlassField + glassFieldStyle · nsh/base Input",
    states: ["default", "focus", "disabled", "error"],
    variants: [
      { id: "text", labelKey: "preview.variant.text", props: { icon: "text-cursor-input" } },
      { id: "search", labelKey: "preview.variant.search", props: { icon: "search" } },
    ],
  }),
  defineEntry({
    id: "Input",
    nameKey: "preview.entry.Input.name",
    category: "form",
    tags: ["field", "text", "form"],
    summaryKey: "preview.entry.Input.summary",
    source: "src/sg/kit/base.tsx Input + Label + FormField",
    renderedByKey: "preview.entry.Input.renderedBy",
    covers: ["Input", "Label", "FormField"],
    variants: INPUT_VARIANTS,
    states: ["default", "focus", "disabled", "empty", "error"],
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
    source: "src/sg/kit/base.tsx Textarea · nsh/base Input multiline",
    renderedByKey: "preview.entry.Textarea.renderedBy",
    runtimeNoteKey: "preview.entry.Textarea.runtimeNote",
    covers: ["Textarea"],
    variants: TEXTAREA_VARIANTS,
    states: ["default", "focus", "disabled", "empty", "error"],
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
    source: "src/sg/kit/base.tsx Select · popover() popup",
    renderedByKey: "preview.entry.Select.renderedBy",
    covers: ["Select"],
    variants: SELECT_VARIANTS,
    states: ["default", "disabled", "empty", "error"],
    unsupported: {
      loading: "preview.entry.Select.unsupported.loading",
    },
    notesKey: "preview.entry.Select.notes",
  }),
  catalogEntry({
    id: "Combobox",
    category: "form",
    covers: ["Combobox"],
    tags: ["field", "filter", "multi-select"],
    source: "src/sg/kit/base.tsx Combobox · nsh/base Combobox",
    states: ["default", "disabled", "empty", "loading"],
    variants: [
      { id: "single", labelKey: "catalog.variant.single", props: { multiple: false } },
      { id: "multiple", labelKey: "catalog.variant.multiple", props: { multiple: true } },
      { id: "credential", labelKey: "catalog.variant.credential", props: { kind: "credential" } },
    ],
  }),
  catalogEntry({
    id: "NumberInput",
    category: "form",
    covers: ["NumberInput", "GlassNumberInput"],
    tags: ["field", "quantity", "stepper"],
    source: "src/sg/controls.tsx GlassNumberInput · nsh/base NumberInput",
    states: ["default", "disabled"],
  }),
  catalogEntry({
    id: "OtpInput",
    category: "form",
    covers: ["OtpInput", "GlassOtpInput"],
    tags: ["field", "code", "verification"],
    source: "src/sg/controls.tsx GlassOtpInput · nsh/base OtpInput",
    states: ["default", "disabled", "error"],
    variants: [
      { id: "empty", labelKey: "preview.variant.empty", props: { value: "" } },
      { id: "filled", labelKey: "preview.variant.filled", props: { value: "123456" } },
    ],
  }),
  catalogEntry({
    id: "ShortcutInput",
    category: "form",
    covers: ["ShortcutInput", "GlassShortcutInput"],
    tags: ["field", "shortcut", "keyboard"],
    source: "src/sg/controls.tsx GlassShortcutInput · nsh/base ShortcutInput",
    states: ["default", "disabled"],
    variants: [
      { id: "default", labelKey: "preview.variant.default", props: { value: "ctrl+shift+t" } },
      { id: "empty", labelKey: "preview.variant.empty", props: { value: "" } },
    ],
  }),

  // -------------------------------------------------------------------------
  // Display
  defineEntry({
    id: "Badge",
    nameKey: "preview.entry.Badge.name",
    category: "display",
    tags: ["label", "status", "tone"],
    summaryKey: "preview.entry.Badge.summary",
    source: "src/sg/kit/base.tsx Badge · materials.badge()",
    renderedByKey: "preview.entry.Badge.renderedBy",
    runtimeNoteKey: "preview.entry.Badge.runtimeNote",
    covers: ["Badge"],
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
  catalogEntry({
    id: "Card",
    category: "display",
    covers: ["Card", "CardHeader", "CardTitle", "CardDescription", "CardContent", "CardFooter"],
    tags: ["surface", "container", "settings"],
    source: "src/sg/kit/base.tsx Card + CardHeader/Title/Description/Content/Footer",
    states: ["default"],
    variants: [
      { id: "default", labelKey: "preview.variant.default", props: { selected: false } },
      { id: "selected", labelKey: "preview.variant.selected", props: { selected: true } },
    ],
  }),
  catalogEntry({
    id: "Table",
    category: "display",
    covers: ["Table", "TableHeader", "TableBody", "TableFooter", "TableRow", "TableHead", "TableCell", "TableCaption"],
    tags: ["data", "rows", "selection"],
    source: "src/sg/kit/base.tsx Table + Header/Body/Footer/Row/Head/Cell/Caption",
    states: ["default", "empty"],
  }),
  catalogEntry({
    id: "ChartStatCard",
    category: "display",
    covers: ["ChartStatCard", "buildUsageSeriesWindow", "usagePointsFromSeries", "utcDayKey", "utcDayStartMs"],
    tags: ["stats", "chart", "history", "series", "card", "dialog", "table", "canvas"],
    source: "src/sg/kit/stats.tsx ChartStatCard · Canvas 2D stacked square bars on token(\"success\")/token(\"destructive\") + Dialog + Table",
    states: ["default", "empty"],
    variants: [
      { id: "week", labelKey: "catalog.variant.week", props: { days: 7 } },
      { id: "sparse", labelKey: "catalog.variant.sparse", props: { days: 7, omitted: true } },
    ],
    notesKey: "catalog.entry.ChartStatCard.notes",
    unsupported: {
      hover: "catalog.entry.ChartStatCard.unsupported.hover",
      focus: "catalog.entry.ChartStatCard.unsupported.focus",
      disabled: "catalog.entry.ChartStatCard.unsupported.disabled",
      loading: "catalog.entry.ChartStatCard.unsupported.loading",
      error: "catalog.entry.ChartStatCard.unsupported.error",
    },
  }),
  catalogEntry({
    id: "Avatar",
    category: "display",
    covers: ["Avatar", "AvatarGroup"],
    tags: ["identity", "people", "stack"],
    source: "src/sg/kit/base.tsx Avatar + AvatarGroup",
    states: ["default"],
  }),
  catalogEntry({
    id: "Separator",
    category: "display",
    covers: ["Separator", "Kbd"],
    tags: ["divider", "keyboard", "hint"],
    source: "src/sg/kit/base.tsx Separator + Kbd",
    states: ["default"],
  }),
  catalogEntry({
    id: "GradientText",
    category: "display",
    covers: ["GradientText"],
    tags: ["text", "gradient", "brand", "ai"],
    source: "src/sg/kit/base.tsx GradientText · nsh Text backgroundClip: \"text\"",
    states: ["default"],
    variants: [
      { id: "brand", labelKey: "catalog.variant.brand", props: { tone: "brand" } },
      { id: "signal", labelKey: "catalog.variant.signal", props: { tone: "signal" } },
      { id: "foreground", labelKey: "catalog.variant.foreground", props: { tone: "foreground" } },
      { id: "shimmer", labelKey: "catalog.variant.shimmer", props: { tone: "shimmer" } },
    ],
  }),
  catalogEntry({
    id: "Loading",
    category: "display",
    covers: ["Skeleton", "Spinner"],
    tags: ["loading", "placeholder", "busy"],
    source: "src/sg/kit/base.tsx Skeleton + Spinner",
    states: ["default", "loading"],
    variants: [
      { id: "skeleton", labelKey: "catalog.variant.skeleton", props: { kind: "skeleton" } },
      { id: "spinner", labelKey: "catalog.variant.spinner", props: { kind: "spinner" } },
    ],
  }),

  // -------------------------------------------------------------------------
  // Feedback
  catalogEntry({
    id: "Alert",
    category: "feedback",
    covers: ["Alert"],
    tags: ["message", "status", "action"],
    source: "src/sg/kit/base.tsx Alert",
    states: ["default", "error"],
    variants: [
      { id: "info", labelKey: "preview.variant.info", props: { tone: "info" } },
      { id: "success", labelKey: "preview.variant.success", props: { tone: "success" } },
      { id: "warning", labelKey: "catalog.variant.warning", props: { tone: "warning" } },
      { id: "destructive", labelKey: "preview.variant.destructive", props: { tone: "destructive" } },
    ],
  }),
  catalogEntry({
    id: "Empty",
    category: "feedback",
    covers: ["Empty"],
    tags: ["empty", "first-run", "action"],
    source: "src/sg/kit/base.tsx Empty",
    states: ["default", "empty"],
  }),
  defineEntry({
    id: "Progress",
    nameKey: "preview.entry.Progress.name",
    category: "feedback",
    tags: ["feedback", "progress", "status"],
    summaryKey: "preview.entry.Progress.summary",
    source: "src/sg/kit/base.tsx Progress · well()/ink()",
    renderedByKey: "preview.entry.Progress.renderedBy",
    covers: ["Progress", "GlassProgress"],
    variants: PROGRESS_VARIANTS,
    states: ["default", "loading", "empty", "error"],
    unsupported: {
      hover: "preview.entry.Progress.unsupported.hover",
      focus: "preview.entry.Progress.unsupported.focus",
      disabled: "preview.entry.Progress.unsupported.disabled",
    },
    notesKey: "preview.entry.Progress.notes",
  }),

  // -------------------------------------------------------------------------
  // Navigation
  defineEntry({
    id: "Tabs",
    nameKey: "preview.entry.Tabs.name",
    category: "navigation",
    tags: ["navigation", "selection", "sections"],
    summaryKey: "preview.entry.Tabs.summary",
    source: "src/sg/kit/navigation.tsx Tabs + Tab + NavIcon",
    renderedByKey: "preview.entry.Tabs.renderedBy",
    covers: ["Tab", "Tabs", "NavIcon"],
    variants: TABS_VARIANTS,
    states: ["default", "disabled"],
    unsupported: {
      loading: "preview.entry.Tabs.unsupported.loading",
      empty: "preview.entry.Tabs.unsupported.empty",
      error: "preview.entry.Tabs.unsupported.error",
    },
  }),
  defineEntry({
    id: "PanelTabs",
    nameKey: "catalog.entry.PanelTabs.name",
    category: "navigation",
    tags: ["navigation", "tabs", "panels", "overflow"],
    summaryKey: "catalog.entry.PanelTabs.summary",
    source: "src/sg/kit/navigation.tsx PanelTabs · nsh/base Tabs + Tab",
    renderedByKey: "catalog.entry.PanelTabs.renderedBy",
    covers: ["PanelTabs"],
    variants: [
      { id: "horizontal", labelKey: "catalog.variant.horizontal", props: { orientation: "horizontal" } },
      { id: "vertical", labelKey: "catalog.variant.vertical", props: { orientation: "vertical" } },
    ],
    states: ["default", "disabled"],
    unsupported: {
      hover: "catalog.entry.PanelTabs.unsupported.hover",
      focus: "catalog.entry.PanelTabs.unsupported.focus",
      loading: "catalog.entry.PanelTabs.unsupported.loading",
      empty: "catalog.entry.PanelTabs.unsupported.empty",
      error: "catalog.entry.PanelTabs.unsupported.error",
    },
  }),
  catalogEntry({
    id: "Segmented",
    category: "navigation",
    covers: ["Segmented"],
    tags: ["filter", "views", "compact"],
    source: "src/sg/kit/navigation.tsx Segmented",
    states: ["default", "disabled"],
  }),
  catalogEntry({
    id: "Accordion",
    category: "navigation",
    covers: ["Accordion"],
    tags: ["disclosure", "sections", "settings"],
    source: "src/sg/kit/navigation.tsx Accordion",
    states: ["default", "disabled"],
    variants: [
      { id: "single", labelKey: "catalog.variant.single", props: { multiple: false } },
      { id: "multiple", labelKey: "catalog.variant.multiple", props: { multiple: true } },
    ],
  }),
  catalogEntry({
    id: "Collapsible",
    category: "navigation",
    covers: ["Collapsible"],
    tags: ["disclosure", "details", "compact"],
    source: "src/sg/kit/navigation.tsx Collapsible",
    states: ["default", "disabled"],
    variants: [
      { id: "framed", labelKey: "catalog.variant.framed", props: { variant: "framed" } },
      { id: "bare", labelKey: "catalog.variant.bare", props: { variant: "bare" } },
    ],
  }),
  catalogEntry({
    id: "Breadcrumb",
    category: "navigation",
    covers: ["Breadcrumb"],
    tags: ["path", "location", "history"],
    source: "src/sg/kit/navigation.tsx Breadcrumb",
    states: ["default"],
  }),
  catalogEntry({
    id: "Pagination",
    category: "navigation",
    covers: ["Pagination", "pageSlots"],
    tags: ["pager", "pages", "archive"],
    source: "src/sg/kit/navigation.tsx Pagination + pageSlots",
    states: ["default", "disabled"],
  }),
  catalogEntry({
    id: "ScrollArea",
    category: "navigation",
    covers: ["ScrollArea"],
    tags: ["scroll", "viewport", "list"],
    source: "src/sg/kit/navigation.tsx ScrollArea",
    states: ["default"],
  }),
  defineEntry({
    id: "TileGrid",
    nameKey: "catalog.entry.TileGrid.name",
    category: "display",
    tags: ["layout", "grid", "overlay", "geometry"],
    summaryKey: "catalog.entry.TileGrid.summary",
    source: "src/sg/kit/grid.tsx TileGrid",
    renderedByKey: "catalog.entry.TileGrid.renderedBy",
    covers: ["TileGrid"],
    variants: [
      { id: "auto", labelKey: "catalog.variant.auto", props: { columns: "auto" } },
      { id: "fixed", labelKey: "catalog.variant.fixed", props: { columns: "fixed" } },
    ],
    states: ["default", "empty"],
    unsupported: {
      hover: "catalog.entry.TileGrid.unsupported.hover",
      focus: "catalog.entry.TileGrid.unsupported.focus",
      disabled: "catalog.entry.TileGrid.unsupported.disabled",
      loading: "catalog.entry.TileGrid.unsupported.loading",
      error: "catalog.entry.TileGrid.unsupported.error",
    },
  }),
  catalogEntry({
    id: "Resizable",
    category: "navigation",
    covers: ["ResizablePanelGroup", "ResizablePanel"],
    tags: ["split", "workspace", "drag"],
    source: "src/sg/kit/navigation.tsx ResizablePanelGroup + ResizablePanel",
    states: ["default", "disabled"],
  }),

  // -------------------------------------------------------------------------
  // Overlays
  defineEntry({
    id: "Popover",
    nameKey: "preview.entry.Popover.name",
    category: "overlay",
    tags: ["overlay", "anchored", "popup"],
    summaryKey: "preview.entry.Popover.summary",
    source: "src/sg/kit/overlays.tsx Popover · popover() popup",
    renderedByKey: "preview.entry.Popover.renderedBy",
    covers: ["Popover"],
    variants: POPOVER_VARIANTS,
    states: ["default", "disabled", "empty"],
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
    source: "src/sg/kit/overlays.tsx Dialog + ConfirmDialog/AlertDialog",
    renderedByKey: "preview.entry.Dialog.renderedBy",
    covers: ["Dialog", "ConfirmDialog", "AlertDialog"],
    variants: DIALOG_VARIANTS,
    states: ["default", "disabled", "empty", "error"],
    unsupported: {
      loading: "preview.entry.Dialog.unsupported.loading",
    },
    notesKey: "preview.entry.Dialog.notes",
  }),
  catalogEntry({
    id: "DropdownMenu",
    category: "overlay",
    covers: ["DropdownMenu", "MenuItem", "MenuSeparator"],
    tags: ["menu", "actions", "anchored"],
    source: "src/sg/kit/overlays.tsx DropdownMenu + MenuItem/MenuSeparator",
    states: ["default"],
  }),
  catalogEntry({
    id: "LiquidMenu",
    category: "overlay",
    covers: ["LiquidMenu"],
    tags: ["menu", "glass", "expand"],
    source: "src/sg/kit/liquid.tsx LiquidMenu · nsh/base Menu + liquidPopover, DropdownMenu fallback",
    states: ["default"],
    variants: [
      { id: "bottom", labelKey: "preview.variant.bottom", props: { placement: "bottom" } },
      { id: "top", labelKey: "catalog.variant.top", props: { placement: "top" } },
      { id: "instant", labelKey: "catalog.variant.instant", props: { expand: false } },
    ],
  }),
  catalogEntry({
    id: "ContextMenu",
    category: "overlay",
    covers: ["ContextMenu"],
    tags: ["menu", "context", "row"],
    source: "src/sg/kit/overlays.tsx ContextMenu",
    states: ["default"],
  }),
  catalogEntry({
    id: "Sheet",
    category: "overlay",
    covers: ["Sheet"],
    tags: ["panel", "edge", "filters"],
    source: "src/sg/kit/overlays.tsx Sheet",
    states: ["default"],
    variants: [
      { id: "right", labelKey: "preview.variant.right", props: { side: "right" } },
      { id: "bottom", labelKey: "preview.variant.bottom", props: { side: "bottom" } },
    ],
  }),
  catalogEntry({
    id: "HoverCard",
    category: "overlay",
    covers: ["HoverCard", "Tooltip"],
    tags: ["preview", "hint", "pointer"],
    source: "src/sg/kit/overlays.tsx HoverCard + Tooltip",
    states: ["default"],
    variants: [
      { id: "card", labelKey: "catalog.variant.card", props: { kind: "card" } },
      { id: "tooltip", labelKey: "catalog.variant.tooltip", props: { kind: "tooltip" } },
    ],
  }),
  catalogEntry({
    id: "Command",
    category: "overlay",
    covers: ["Command"],
    tags: ["palette", "search", "actions"],
    source: "src/sg/kit/overlays.tsx Command",
    states: ["default", "empty", "loading"],
    variants: [
      { id: "default", labelKey: "preview.variant.default", props: { kind: "inline" } },
      { id: "dialog", labelKey: "catalog.variant.dialog", props: { kind: "dialog" } },
    ],
  }),
  defineEntry({
    id: "Toast",
    nameKey: "preview.entry.Toast.name",
    category: "overlay",
    tags: ["feedback", "overlay", "message"],
    summaryKey: "preview.entry.Toast.summary",
    source: "src/sg/kit/overlays.tsx Toast + ToastCard/ToastViewport/ToastStack",
    renderedByKey: "preview.entry.Toast.renderedBy",
    covers: ["Toast", "ToastCard", "ToastViewport", "ToastStack"],
    variants: TOAST_VARIANTS,
    states: ["default", "loading", "error", "empty"],
    unsupported: {
      hover: "preview.entry.Toast.unsupported.hover",
      focus: "preview.entry.Toast.unsupported.focus",
      disabled: "preview.entry.Toast.unsupported.disabled",
    },
  }),

  // -------------------------------------------------------------------------
  // Motion
  catalogEntry({
    id: "NumberFlow",
    category: "motion",
    covers: ["NumberFlow"],
    tags: ["number", "roll", "value"],
    source: "src/sg/kit/motion-extras.tsx NumberFlow",
    states: ["default"],
  }),
  catalogEntry({
    id: "BlurReveal",
    category: "motion",
    covers: ["BlurReveal"],
    tags: ["reveal", "blur", "enter"],
    source: "src/sg/kit/motion-extras.tsx BlurReveal",
    states: ["default"],
  }),
  catalogEntry({
    id: "FluidHighlight",
    category: "motion",
    covers: ["FluidHighlight"],
    tags: ["shared-element", "highlight", "tabs"],
    source: "src/sg/kit/motion-extras.tsx FluidHighlight",
    states: ["default"],
    variants: [
      { id: "horizontal", labelKey: "catalog.variant.horizontal", props: { orientation: "horizontal" } },
      { id: "vertical", labelKey: "catalog.variant.vertical", props: { orientation: "vertical" } },
    ],
  }),
  catalogEntry({
    id: "MorphSwitch",
    category: "motion",
    covers: ["MorphSwitch"],
    tags: ["switch", "morph", "theme"],
    source: "src/sg/kit/motion-extras.tsx MorphSwitch",
    states: ["default", "disabled"],
    variants: SWITCH_VARIANTS,
  }),


  // -------------------------------------------------------------------------
  // AI Elements
  catalogEntry({
    id: "Bubble",
    category: "ai",
    covers: ["Bubble", "BubbleContent", "BubbleReactions", "BubbleGroup"],
    tags: ["chat", "bubble", "reaction"],
    source: "src/sg/kit/ai.tsx Bubble + BubbleContent + BubbleReactions + BubbleGroup · upstream ui/bubble.tsx",
    states: ["default"],
  }),
  catalogEntry({
    id: "Message",
    category: "ai",
    covers: ["Message", "MessageAvatar", "MessageContent", "MessageHeader", "MessageFooter", "MessageGroup"],
    tags: ["chat", "avatar", "header"],
    source: "src/sg/kit/ai.tsx Message family + MessageGroup · upstream ui/message.tsx",
    states: ["default"],
  }),
  catalogEntry({
    id: "MessageScroller",
    category: "ai",
    covers: ["MessageScroller", "MessageScrollerViewport", "MessageScrollerContent", "MessageScrollerItem", "MessageScrollerButton"],
    tags: ["scroll", "transcript", "anchor"],
    source: "src/sg/kit/ai.tsx MessageScroller family",
    states: ["default"],
    variants: [
      { id: "default", labelKey: "preview.variant.default" },
      { id: "virtual", labelKey: "catalog.variant.virtual" },
    ],
  }),
  catalogEntry({
    id: "Attachment",
    category: "ai",
    covers: ["Attachment", "AttachmentMedia", "AttachmentContent", "AttachmentTitle", "AttachmentDescription", "AttachmentActions", "AttachmentAction", "AttachmentGroup", "AttachmentTrigger"],
    tags: ["file", "upload", "media"],
    source: "src/sg/kit/ai.tsx Attachment family · upstream ui/attachment.tsx",
    states: ["default", "error"],
  }),
  catalogEntry({
    id: "Composer",
    category: "ai",
    covers: ["Composer", "ComposerFooter", "ComposerFooterEnd", "ComposerPick"],
    tags: ["composer", "prompt", "send", "model"],
    source: "src/sg/kit/solid-ai.tsx Composer family · upstream ui/composer.tsx",
    states: ["default", "loading"],
  }),
  catalogEntry({
    id: "StatusGlyph",
    category: "ai",
    covers: ["StatusGlyph", "RollingNumber", "TurnStatus"],
    tags: ["status", "activity", "turn"],
    source: "src/sg/kit/solid-ai.tsx StatusGlyph + RollingNumber + TurnStatus · upstream ui/status-glyph.tsx + ui/turn-status.tsx",
    states: ["default"],
  }),
  catalogEntry({
    id: "ToolSteps",
    category: "ai",
    covers: ["StepGroup", "StepList", "StepRow", "OutputBlock", "DiffView", "DiffStats"],
    tags: ["steps", "tool", "diff", "output"],
    source: "src/sg/kit/solid-ai.tsx StepGroup/StepList/StepRow/OutputBlock + DiffView/DiffStats · upstream ui/tool-steps.tsx + ui/diff-view.tsx",
    states: ["default"],
  }),
  catalogEntry({
    id: "AskCard",
    category: "ai",
    covers: ["AskCard"],
    tags: ["decision", "question", "options"],
    source: "src/sg/kit/solid-ai.tsx AskCard · upstream ui/ask-card.tsx",
    states: ["default"],
  }),
  catalogEntry({
    id: "ContextRing",
    category: "ai",
    covers: ["ContextRing"],
    tags: ["context", "ring", "window"],
    source: "src/sg/kit/solid-ai.tsx ContextRing · upstream ui/context-ring.tsx",
    states: ["default"],
  }),
  catalogEntry({
    id: "TaskNotice",
    category: "ai",
    covers: ["TaskNotice", "DotLoader"],
    tags: ["notice", "background", "loader"],
    source: "src/sg/kit/solid-ai.tsx TaskNotice + DotLoader · upstream ui/task-notice.tsx + ui/dot-loader.tsx",
    states: ["default"],
  }),
  catalogEntry({
    id: "Tag",
    category: "ai",
    covers: ["Tag"],
    tags: ["attachment", "chip", "progress"],
    source: "src/sg/kit/solid-ai.tsx Tag · upstream ui/tag.tsx",
    states: ["default"],
  }),
  catalogEntry({
    id: "AgentPanel",
    category: "ai",
    covers: ["AgentPanel", "PanelRow"],
    tags: ["panel", "sidebar", "row"],
    source: "src/sg/kit/solid-ai.tsx AgentPanel + PanelRow · upstream ui/panel.tsx (renamed from Panel)",
    states: ["default"],
  }),
  catalogEntry({
    id: "Questionnaire",
    category: "ai",
    covers: ["Questionnaire", "QuestionnaireProgress", "QuestionnaireItem", "QuestionnaireTitle", "QuestionnaireDescription", "QuestionnaireChoices", "QuestionnaireChoice", "QuestionnaireChoiceDescription", "QuestionnaireInput", "QuestionnaireError", "QuestionnaireActions", "QuestionnairePrevious", "QuestionnaireSkip", "QuestionnaireNext", "QuestionnaireSubmit"],
    tags: ["question", "choice", "form", "agent"],
    source: "src/sg/kit/solid-ai.tsx Questionnaire family · upstream ui/questionnaire.tsx",
    states: ["default"],
  }),
  catalogEntry({
    id: "InputGroup",
    category: "ai",
    covers: ["InputGroup", "InputGroupInput", "InputGroupTextarea", "InputGroupAddon", "InputGroupButton", "InputGroupText"],
    tags: ["input", "composer", "addon", "form"],
    source: "src/sg/kit/ai.tsx InputGroup family (stacked composer + inline single-line form)",
    states: ["default", "disabled"],
    variants: [
      { id: "stacked", labelKey: "catalog.variant.stacked", props: { orientation: "stacked" } },
      { id: "singleLine", labelKey: "catalog.variant.singleLine", props: { orientation: "inline" } },
    ],
    unsupported: {
      hover: "catalog.entry.InputGroup.unsupported.hover",
      focus: "catalog.entry.InputGroup.unsupported.focus",
      loading: "catalog.entry.InputGroup.unsupported.loading",
      empty: "catalog.entry.InputGroup.unsupported.empty",
      error: "catalog.entry.InputGroup.unsupported.error",
    },
  }),
  catalogEntry({
    id: "CodeBlock",
    category: "ai",
    covers: ["CodeBlock", "CodeBlockHeader", "CodeBlockTitle", "CodeBlockActions", "CodeBlockCopyButton", "CodeBlockLine", "CodeBlockContent", "CodeBlockFooter"],
    tags: ["code", "copy", "mono"],
    source: "src/sg/kit/ai.tsx CodeBlock family",
    states: ["default"],
  }),
  catalogEntry({
    id: "Trace",
    category: "ai",
    covers: ["Trace", "TraceLine", "TraceIcon", "TraceTitle", "TraceDescription", "TraceCollapsible", "TraceCollapsibleTrigger", "TraceCollapsibleContent"],
    tags: ["trace", "status", "disclosure"],
    source: "src/sg/kit/ai.tsx Trace family",
    states: ["default"],
  }),
  catalogEntry({
    id: "Marker",
    category: "ai",
    covers: ["Marker", "MarkerIcon", "MarkerContent"],
    tags: ["divider", "label", "transcript"],
    source: "src/sg/kit/ai.tsx Marker",
    states: ["default"],
  }),
  catalogEntry({
    id: "Reasoning",
    category: "ai",
    covers: ["Reasoning"],
    tags: ["model", "thinking", "stream"],
    source: "src/sg/kit/ai.tsx Reasoning",
    states: ["default"],
  }),
  catalogEntry({
    id: "Tool",
    category: "ai",
    covers: ["Tool"],
    tags: ["tool", "call", "status"],
    source: "src/sg/kit/ai.tsx Tool",
    states: ["default"],
  }),
  catalogEntry({
    id: "ChainOfThought",
    category: "ai",
    covers: ["ChainOfThought"],
    tags: ["reasoning", "steps", "disclosure"],
    source: "src/sg/kit/ai.tsx ChainOfThought",
    states: ["default"],
  }),
  catalogEntry({
    id: "Plan",
    category: "ai",
    covers: ["Plan"],
    tags: ["plan", "steps", "progress"],
    source: "src/sg/kit/ai.tsx Plan",
    states: ["default"],
  }),
  catalogEntry({
    id: "Task",
    category: "ai",
    covers: ["Task"],
    tags: ["task", "checklist", "status"],
    source: "src/sg/kit/ai.tsx Task",
    states: ["default"],
  }),
  catalogEntry({
    id: "Queue",
    category: "ai",
    covers: ["Queue"],
    tags: ["queue", "work", "order"],
    source: "src/sg/kit/ai.tsx Queue",
    states: ["default"],
  }),
  catalogEntry({
    id: "Sources",
    category: "ai",
    covers: ["Sources"],
    tags: ["source", "citation", "reference"],
    source: "src/sg/kit/ai.tsx Sources",
    states: ["default"],
  }),
  catalogEntry({
    id: "InlineCitation",
    category: "ai",
    covers: ["InlineCitation"],
    tags: ["citation", "popover", "source"],
    source: "src/sg/kit/ai.tsx InlineCitation",
    states: ["default"],
  }),
  catalogEntry({
    id: "Context",
    category: "ai",
    covers: ["Context"],
    tags: ["context", "usage", "popover"],
    source: "src/sg/kit/ai.tsx Context",
    states: ["default"],
  }),
  catalogEntry({
    id: "Confirmation",
    category: "ai",
    covers: ["Confirmation"],
    tags: ["approval", "action", "decision"],
    source: "src/sg/kit/ai.tsx Confirmation",
    states: ["default"],
  }),
  catalogEntry({
    id: "DecisionCard",
    category: "ai",
    covers: ["DecisionCard"],
    tags: ["decision", "approval", "deadline", "protocol", "batch", "sensitive"],
    source: "src/sg/kit/decision.tsx DecisionCard",
    states: ["default", "disabled", "loading", "error"],
    variants: [
      { id: "default", labelKey: "preview.variant.default", props: { mode: "default" } },
      { id: "sensitive", labelKey: "catalog.variant.masked", props: { mode: "sensitive" } },
      { id: "deadline", labelKey: "catalog.variant.time", props: { mode: "deadline" } },
      { id: "batch", labelKey: "catalog.variant.group", props: { mode: "batch" } },
    ],
    notesKey: "catalog.entry.DecisionCard.notes",
    unsupported: {
      hover: "catalog.entry.DecisionCard.unsupported.hover",
      focus: "catalog.entry.DecisionCard.unsupported.focus",
    },
  }),
  catalogEntry({
    id: "ModelSelector",
    category: "ai",
    covers: ["ModelSelector"],
    tags: ["model", "effort", "popover", "slots"],
    source: "src/sg/kit/ai.tsx ModelSelector",
    states: ["default"],
    variants: [
      { id: "default", labelKey: "preview.variant.default" },
      { id: "slots", labelKey: "catalog.variant.slots" },
      { id: "custom", labelKey: "catalog.variant.custom" },
    ],
  }),
  catalogEntry({
    id: "Checkpoint",
    category: "ai",
    covers: ["Checkpoint"],
    tags: ["checkpoint", "restore", "state"],
    source: "src/sg/kit/ai.tsx Checkpoint",
    states: ["default"],
  }),
  catalogEntry({
    id: "Suggestion",
    category: "ai",
    covers: ["Suggestion"],
    tags: ["prompt", "suggestion", "chip", "rows"],
    source: "src/sg/kit/ai.tsx Suggestion",
    states: ["default"],
    variants: [
      { id: "pills", labelKey: "catalog.variant.pills", props: { layout: "pills" } },
      { id: "rows", labelKey: "catalog.variant.rows", props: { layout: "rows" } },
    ],
  }),
  catalogEntry({
    id: "StackTrace",
    category: "ai",
    covers: ["StackTrace"],
    tags: ["error", "stack", "frames"],
    source: "src/sg/kit/ai.tsx StackTrace",
    states: ["default"],
  }),
  catalogEntry({
    id: "Subagent",
    category: "ai",
    covers: ["Subagent"],
    tags: ["agent", "nested", "trace"],
    source: "src/sg/kit/ai.tsx Subagent",
    states: ["default"],
  }),
  catalogEntry({
    id: "Terminal",
    category: "ai",
    covers: ["Terminal"],
    tags: ["terminal", "command", "output"],
    source: "src/sg/kit/ai.tsx Terminal",
    states: ["default"],
  }),
  catalogEntry({
    id: "TestResults",
    category: "ai",
    covers: ["TestResults"],
    tags: ["tests", "results", "status"],
    source: "src/sg/kit/ai.tsx TestResults",
    states: ["default"],
  }),
  catalogEntry({
    id: "FileTree",
    category: "ai",
    covers: ["FileTree"],
    tags: ["files", "tree", "changes"],
    source: "src/sg/kit/ai.tsx FileTree",
    states: ["default"],
  }),
  catalogEntry({
    id: "PromptInput",
    category: "ai",
    covers: ["PromptInput"],
    tags: ["composer", "prompt", "attachments"],
    source: "src/sg/kit/ai.tsx PromptInput",
    states: ["default", "disabled", "loading"],
  }),
  catalogEntry({
    id: "Chat",
    category: "ai",
    covers: ["Chat"],
    tags: ["chat", "transcript", "composer"],
    source: "src/sg/kit/ai.tsx Chat",
    states: ["default"],
  }),
  catalogEntry({
    id: "AIChatView",
    category: "ai",
    covers: ["AIChatView", "AIChatProvider"],
    tags: ["chat", "view", "controller", "transcript", "virtualized", "composer", "approval"],
    source: "src/sg/views/ai-chat/view.tsx AIChatView + primitives · controller.ts createAIChat",
    states: ["default", "empty", "error"],
    variants: [
      { id: "default", labelKey: "preview.variant.default", props: { kind: "default" } },
      { id: "empty", labelKey: "preview.variant.empty", props: { kind: "empty" } },
      { id: "streaming", labelKey: "catalog.variant.streaming", props: { kind: "streaming" } },
      { id: "tools", labelKey: "catalog.variant.tools", props: { kind: "tools" } },
      { id: "approval", labelKey: "catalog.variant.approval", props: { kind: "approval" } },
      { id: "paged", labelKey: "catalog.variant.paged", props: { kind: "paged" } },
      { id: "compact", labelKey: "catalog.variant.compact", props: { kind: "compact" } },
    ],
    notesKey: "catalog.entry.AIChatView.notes",
    unsupported: {
      loading: "catalog.entry.AIChatView.unsupported.loading",
      disabled: "catalog.entry.AIChatView.unsupported.disabled",
      hover: "catalog.entry.AIChatView.unsupported.hover",
      focus: "catalog.entry.AIChatView.unsupported.focus",
    },
  }),
  catalogEntry({
    id: "AIChatCommandView",
    category: "ai",
    covers: ["AIChatCommandView"],
    tags: ["chat", "view", "controller", "command", "result", "composer", "approval"],
    source: "src/sg/views/ai-chat/command-view.tsx AIChatCommandView · controller.ts createAIChat",
    states: ["default", "empty", "error"],
    variants: [
      { id: "default", labelKey: "preview.variant.default", props: { kind: "default" } },
      { id: "empty", labelKey: "preview.variant.empty", props: { kind: "empty" } },
      { id: "streaming", labelKey: "catalog.variant.streaming", props: { kind: "streaming" } },
      { id: "tools", labelKey: "catalog.variant.tools", props: { kind: "tools" } },
      { id: "approval", labelKey: "catalog.variant.approval", props: { kind: "approval" } },
    ],
    notesKey: "catalog.entry.AIChatCommandView.notes",
    unsupported: {
      loading: "catalog.entry.AIChatCommandView.unsupported.loading",
      disabled: "catalog.entry.AIChatCommandView.unsupported.disabled",
      hover: "catalog.entry.AIChatCommandView.unsupported.hover",
      focus: "catalog.entry.AIChatCommandView.unsupported.focus",
    },
  }),

  // -------------------------------------------------------------------------
  // ReactBits-inspired effects
  catalogEntry({
    id: "Aurora",
    category: "effects",
    covers: ["Aurora"],
    tags: ["shader", "canvas", "background"],
    source: "src/sg/kit/effects.tsx Aurora · WGSL Shader + Canvas 2D fallback",
    states: ["default"],
  }),
  catalogEntry({
    id: "Particles",
    category: "effects",
    covers: ["Particles"],
    tags: ["canvas", "particles", "field"],
    source: "src/sg/kit/effects.tsx Particles · Canvas 2D",
    states: ["default"],
  }),
  catalogEntry({
    id: "BorderBeam",
    category: "effects",
    covers: ["BorderBeam"],
    tags: ["canvas", "border", "beam"],
    source: "src/sg/kit/effects.tsx BorderBeam · Canvas 2D",
    states: ["default"],
  }),
  catalogEntry({
    id: "CountUp",
    category: "effects",
    covers: ["CountUp"],
    tags: ["number", "count", "animation"],
    source: "src/sg/kit/effects.tsx CountUp",
    states: ["default"],
  }),
  catalogEntry({
    id: "BlurText",
    category: "effects",
    covers: ["BlurText"],
    tags: ["text", "blur", "reveal"],
    source: "src/sg/kit/effects.tsx BlurText",
    states: ["default"],
  }),
  catalogEntry({
    id: "SpotlightCard",
    category: "effects",
    covers: ["SpotlightCard"],
    tags: ["pointer", "light", "card"],
    source: "src/sg/kit/effects.tsx SpotlightCard",
    states: ["default"],
  }),

  // -------------------------------------------------------------------------
  // Primitives
  catalogEntry({
    id: "Primitives",
    category: "primitive",
    covers: ["Btn", "Chip", "Pane", "Panel", "PopoverPane", "Field", "Section", "Demo", "Divider", "Dot", "Row", "Swatch"],
    tags: ["layout", "surface", "text"],
    source: "src/sg/ui.tsx Pane, Panel, PopoverPane, Btn, Chip, Field, Section, Demo, Divider, Dot, Row, Swatch",
    states: ["default"],
  }),
  catalogEntry({
    id: "Icon",
    category: "primitive",
    covers: ["Icon"],
    tags: ["lucide", "glyph", "canvas"],
    source: "src/sg/Icon.tsx Icon · Lucide names",
    states: ["default"],
  }),
  catalogEntry({
    id: "ProgressiveBlur",
    category: "primitive",
    covers: ["ProgressiveBlur", "EdgeFade"],
    tags: ["blur", "edge", "dock", "edge-fade", "mask"],
    source: "src/sg/progressive-blur.tsx ProgressiveBlur + buildRows",
    states: ["default"],
    variants: [
      { id: "top", labelKey: "catalog.variant.top", props: { dir: "top" } },
      { id: "bottom", labelKey: "preview.variant.bottom", props: { dir: "bottom" } },
      { id: "edge-fade", labelKey: "preview.variant.edgeFade", props: { edgeFade: true } },
    ],
  }),

  // -------------------------------------------------------------------------
  // Brand and shell
  catalogEntry({
    id: "GlassMark",
    category: "shell",
    covers: ["GlassMark"],
    tags: ["brand", "mark", "icon"],
    source: "src/sg/brand.tsx GlassMark · src/sg/assets/icon.ts",
    states: ["default"],
  }),
  catalogEntry({
    id: "LanguageSwitcher",
    category: "shell",
    covers: ["LanguageSwitcher"],
    tags: ["locale", "language", "menu"],
    source: "src/sg/language.tsx LanguageSwitcher",
    states: ["default"],
  }),
  catalogEntry({
    id: "AppShell",
    category: "shell",
    covers: ["AppShell"],
    tags: ["window", "rail", "layout", "glass"],
    source: "src/sg/layout.tsx AppShell · src/sg/shell-core.tsx",
    states: ["default"],
    variants: [
      { id: "default", labelKey: "preview.variant.shellClassic" },
      { id: "floating", labelKey: "preview.variant.floating" },
      { id: "floating-panels", labelKey: "preview.variant.floatingPanels" },
      { id: "immersive", labelKey: "preview.variant.immersive" },
      { id: "edge-fade", labelKey: "preview.variant.edgeFade" },
      { id: "brand-logo", labelKey: "preview.variant.brandLogo" },
      { id: "brand-none", labelKey: "preview.variant.brandNone" },
    ],
    notesKey: "catalog.entry.AppShell.notes",
  }),
  catalogEntry({
    id: "NativeShell",
    category: "shell",
    covers: ["NativeShell"],
    tags: ["window", "vibrancy", "layout", "native"],
    source: "src/sg/native-shell.tsx NativeShell · src/sg/shell-core.tsx",
    states: ["default"],
    variants: [
      { id: "default", labelKey: "preview.variant.shellClassic" },
      { id: "floating", labelKey: "preview.variant.floating" },
      { id: "floating-panels", labelKey: "preview.variant.floatingPanels" },
      { id: "edge-fade", labelKey: "preview.variant.edgeFade" },
      { id: "brand-logo", labelKey: "preview.variant.brandLogo" },
      { id: "brand-none", labelKey: "preview.variant.brandNone" },
    ],
    notesKey: "catalog.entry.NativeShell.notes",
  }),
  catalogEntry({
    id: "UnifiedShell",
    category: "shell",
    covers: ["UnifiedShell"],
    tags: ["window", "sidebar", "layout", "toolbar"],
    source: "src/sg/unified-shell.tsx UnifiedShell · src/sg/shell-core.tsx",
    states: ["default"],
    variants: [
      { id: "default", labelKey: "preview.variant.shellClassic" },
      { id: "collapsed", labelKey: "preview.variant.collapsed" },
      { id: "floating", labelKey: "preview.variant.floating" },
      { id: "floating-panels", labelKey: "preview.variant.floatingPanels" },
      { id: "edge-fade", labelKey: "preview.variant.edgeFade" },
      { id: "brand-logo", labelKey: "preview.variant.brandLogo" },
      { id: "brand-none", labelKey: "preview.variant.brandNone" },
    ],
    notesKey: "catalog.entry.UnifiedShell.notes",
  }),
  catalogEntry({
    id: "SmallWindow",
    category: "shell",
    covers: ["SmallWindow"],
    tags: ["window", "dialog", "login", "glass", "material"],
    source: "src/sg/small-window.tsx SmallWindow · src/sg/shell-core.tsx",
    states: ["default", "error"],
    variants: [
      { id: "top", labelKey: "catalog.variant.top", props: { variant: "top" } },
      { id: "bottom", labelKey: "preview.variant.bottom", props: { variant: "bottom" } },
      { id: "whole", labelKey: "catalog.variant.whole", props: { variant: "whole" } },
      { id: "ai", labelKey: "catalog.variant.aiLive", props: { variant: "whole" } },
    ],
    notesKey: "catalog.entry.SmallWindow.notes",
    unsupported: {
      hover: "preview.entry.SmallWindow.unsupported.hover",
      focus: "preview.entry.SmallWindow.unsupported.focus",
      disabled: "preview.entry.SmallWindow.unsupported.disabled",
      loading: "preview.entry.SmallWindow.unsupported.loading",
      empty: "preview.entry.SmallWindow.unsupported.empty",
    },
  }),
  catalogEntry({
    id: "PageStack",
    category: "shell",
    covers: ["PageStack"],
    tags: ["transition", "blur", "navigation"],
    source: "src/sg/page-transition.tsx PageStack",
    states: ["default"],
  }),
  catalogEntry({
    id: "PreviewPanel",
    category: "shell",
    covers: ["PreviewPanel"],
    tags: ["preview", "catalog", "private", "showcase", "panel"],
    source: "src/sg/preview/panel.tsx PreviewPanel · src/sg/preview/catalog.ts",
    states: ["default", "empty"],
    variants: [
      { id: "mini", labelKey: "catalog.variant.mini", props: { entries: 2 } },
      { id: "edge-fade", labelKey: "preview.variant.edgeFade", props: { edgeFade: true } },
    ],
    notesKey: "catalog.entry.PreviewPanel.notes",
    unsupported: {
      hover: "catalog.entry.PreviewPanel.unsupported.hover",
      focus: "catalog.entry.PreviewPanel.unsupported.focus",
      disabled: "catalog.entry.PreviewPanel.unsupported.disabled",
      loading: "catalog.entry.PreviewPanel.unsupported.loading",
      error: "catalog.entry.PreviewPanel.unsupported.error",
    },
  }),
  // -------------------------------------------------------------------------
  // Batch 1 families: date/time, color, emoji, carousel, data collections, toolbar and layout helpers
  catalogEntry({
    id: "Calendar",
    category: "form",
    covers: ["Calendar"],
    tags: ["date", "calendar", "range"],
    source: "src/sg/kit/date.tsx Calendar · nsh/base Calendar",
    states: ["default", "disabled"],
    variants: [
      { id: "single", labelKey: "catalog.variant.single", props: { range: false } },
      { id: "range", labelKey: "catalog.variant.range", props: { range: true } },
    ],
  }),
  catalogEntry({
    id: "DatePicker",
    category: "form",
    covers: ["DatePicker"],
    tags: ["date", "picker", "popup"],
    source: "src/sg/kit/date.tsx DatePicker · nsh/base DatePicker",
    states: ["default", "disabled"],
    variants: [
      { id: "single", labelKey: "catalog.variant.single", props: { range: false } },
      { id: "range", labelKey: "catalog.variant.range", props: { range: true } },
    ],
  }),
  catalogEntry({
    id: "TimeField",
    category: "form",
    covers: ["TimeField"],
    tags: ["time", "segments", "field"],
    source: "src/sg/kit/date.tsx TimeField · nsh/base TimeField",
    states: ["default", "disabled"],
    variants: [
      { id: "minute", labelKey: "catalog.variant.minute", props: { precision: "minute" } },
      { id: "second", labelKey: "catalog.variant.second", props: { precision: "second" } },
    ],
  }),
  catalogEntry({
    id: "ColorPicker",
    category: "form",
    covers: ["ColorPicker", "ColorArea", "ColorSlider", "ColorField", "ColorSwatch", "ColorEyeDropper"],
    tags: ["color", "picker", "palette"],
    source: "src/sg/kit/color.tsx ColorPicker/ColorArea/ColorSlider/ColorField/ColorSwatch/ColorEyeDropper · nsh/base color parts",
    states: ["default", "disabled"],
  }),
  catalogEntry({
    id: "EmojiPicker",
    category: "form",
    covers: ["EmojiPicker"],
    tags: ["emoji", "picker", "search"],
    source: "src/sg/kit/pickers.tsx EmojiPicker · nsh/base EmojiPicker",
    states: ["default"],
  }),
  catalogEntry({
    id: "Carousel",
    category: "navigation",
    covers: ["Carousel", "CarouselContent", "CarouselItem", "CarouselPrevious", "CarouselNext", "CarouselPagination", "CarouselPaginationItem"],
    tags: ["slides", "swipe", "pagination"],
    source: "src/sg/kit/carousel.tsx Carousel family · nsh/base carousel parts",
    states: ["default"],
  }),
  catalogEntry({
    id: "DataTable",
    category: "display",
    covers: ["DataTable"],
    tags: ["table", "sort", "selection"],
    source: "src/sg/kit/data.tsx DataTable · nsh/base DataTable",
    states: ["default", "empty", "loading"],
  }),
  catalogEntry({
    id: "Tree",
    category: "display",
    covers: ["Tree"],
    tags: ["hierarchy", "folders", "selection"],
    source: "src/sg/kit/data.tsx Tree · nsh/base Tree",
    states: ["default", "disabled"],
  }),
  catalogEntry({
    id: "Scrollbar",
    category: "display",
    covers: ["Scrollbar"],
    tags: ["scroll", "thumb", "track"],
    source: "src/sg/kit/layout-parts.tsx Scrollbar · nsh/base Scrollbar",
    states: ["default"],
  }),
  catalogEntry({
    id: "Toolbar",
    category: "navigation",
    covers: ["Toolbar", "ToolbarGroup", "ToolbarSeparator"],
    tags: ["actions", "group", "separator"],
    source: "src/sg/kit/toolbar.tsx Toolbar/ToolbarGroup/ToolbarSeparator · nsh/base Toolbar",
    states: ["default", "disabled"],
  }),
  catalogEntry({
    id: "MenuBar",
    category: "overlay",
    covers: ["MenuBar", "MenuButton", "Submenu"],
    tags: ["menu", "native", "submenu"],
    source: "src/sg/kit/toolbar.tsx MenuBar/MenuButton/Submenu · nsh/base menus",
    states: ["default"],
  }),
  catalogEntry({
    id: "AspectRatio",
    category: "display",
    covers: ["AspectRatio"],
    tags: ["layout", "ratio", "box"],
    source: "src/sg/kit/layout-parts.tsx AspectRatio · SG View composition",
    states: ["default"],
  }),
  catalogEntry({
    id: "Drawer",
    category: "overlay",
    covers: ["Drawer"],
    tags: ["sheet", "edge", "panel"],
    source: "src/sg/kit/layout-parts.tsx Drawer · src/sg/kit/overlays.tsx Sheet",
    states: ["default"],
  }),
  // Batch 2 editors: the code editor, the rich document editor and the
  // read-only text view.
  catalogEntry({
    id: "Editor",
    category: "form",
    covers: ["Editor"],
    tags: ["code", "syntax", "gutter"],
    source: "src/sg/kit/editors.tsx Editor · nsh/base Editor",
    states: ["default"],
    variants: [
      { id: "editable", labelKey: "catalog.variant.editable" },
      { id: "readonly", labelKey: "catalog.variant.readOnly" },
    ],
  }),
  catalogEntry({
    id: "RichEditor",
    category: "form",
    covers: ["RichEditor"],
    tags: ["rich-text", "document", "session"],
    source: "src/sg/kit/editors.tsx RichEditor · nsh/base RichEditor",
    states: ["default"],
    variants: [
      { id: "editable", labelKey: "catalog.variant.editable" },
      { id: "readonly", labelKey: "catalog.variant.readOnly" },
    ],
  }),
  catalogEntry({
    id: "TextView",
    category: "display",
    covers: ["TextView"],
    tags: ["markdown", "document", "read-only"],
    source: "src/sg/kit/editors.tsx TextView · nsh/base TextView",
    states: ["default"],
  }),
  catalogEntry({
    id: "SplitView",
    category: "navigation",
    covers: ["SplitView"],
    tags: ["split", "columns", "navigation"],
    source: "src/sg/kit/layout.tsx SplitView · nsh/base SplitView",
    states: ["default"],
    variants: [
      { id: "two", labelKey: "catalog.variant.two", props: { columns: 2 } },
      { id: "three", labelKey: "catalog.variant.three", props: { columns: 3 } },
    ],
  }),
  catalogEntry({
    id: "DockArea",
    category: "navigation",
    covers: ["DockArea"],
    tags: ["dock", "workspace", "tabs"],
    source: "src/sg/kit/layout.tsx DockArea · nsh/base DockArea",
    states: ["default"],
  }),
  catalogEntry({
    id: "NavStack",
    category: "navigation",
    covers: ["NavStack", "NavPage"],
    tags: ["stack", "routes", "pages"],
    source: "src/sg/kit/layout.tsx NavStack/NavPage · nsh/base NavStack/NavPage",
    states: ["default"],
  }),
  catalogEntry({
    id: "TitleBar",
    category: "shell",
    covers: ["TitleBar"],
    tags: ["window", "chrome", "bar"],
    source: "src/sg/kit/layout.tsx TitleBar · nsh/base TitleBar",
    states: ["default"],
  }),
  catalogEntry({
    id: "AccordionParts",
    category: "navigation",
    covers: ["AccordionHeader", "AccordionItem", "AccordionTrigger", "AccordionPanel"],
    tags: ["accordion", "disclosure", "parts"],
    source: "src/sg/kit/navigation.tsx AccordionHeader/AccordionItem/AccordionTrigger/AccordionPanel · nsh/base Accordion parts",
    states: ["default", "disabled"],
  }),
  catalogEntry({
    id: "Menu",
    category: "overlay",
    covers: ["Menu", "MenuSectionHeading"],
    tags: ["menu", "popup", "items", "heading"],
    source: "src/sg/kit/overlays.tsx Menu · nsh/base Menu + MenuSectionHeading",
    states: ["default"],
  }),
  // -------------------------------------------------------------------------
  // HUD primitives (voice waveform, live transcript, inline consent bar, RingMeter dial).
  catalogEntry({
    id: "Waveform",
    category: "hud",
    covers: ["Waveform", "AudioLevel"],
    tags: ["hud", "voice", "waveform", "audio", "canvas"],
    source: "src/sg/kit/hud.tsx Waveform · Canvas 2D on the signal token",
    states: ["default", "error"],
    unsupported: {
      loading: "catalog.entry.Waveform.unsupported.loading",
      disabled: "catalog.entry.Waveform.unsupported.disabled",
    },
    variants: [
      { id: "idle", labelKey: "catalog.variant.idle", props: { state: "idle", bars: 9 } },
      { id: "listening", labelKey: "catalog.variant.listening", props: { state: "listening", bars: 20 } },
      { id: "speaking", labelKey: "catalog.variant.speaking", props: { state: "speaking", bars: 20 } },
      { id: "permission", labelKey: "catalog.variant.permission", props: { state: "permission", bars: 9 } },
    ],
  }),
  catalogEntry({
    id: "LiveTranscript",
    category: "hud",
    covers: ["LiveTranscript"],
    tags: ["hud", "voice", "transcript", "streaming", "aria-live"],
    source: "src/sg/kit/hud.tsx LiveTranscript · clamped live region",
    states: ["default", "empty"],
    unsupported: {
      loading: "catalog.entry.LiveTranscript.unsupported.loading",
      disabled: "catalog.entry.LiveTranscript.unsupported.disabled",
    },
    variants: [
      { id: "partial", labelKey: "catalog.variant.partial", props: { partial: true } },
      { id: "final", labelKey: "catalog.variant.final", props: { partial: false } },
    ],
  }),
  catalogEntry({
    id: "InlineConfirm",
    category: "hud",
    covers: ["InlineConfirm"],
    tags: ["hud", "consent", "confirm", "alertdialog", "safety"],
    source: "src/sg/kit/hud.tsx InlineConfirm + hudSurface()/hudBackdrop() · default deny",
    states: ["default", "focus"],
    unsupported: {
      disabled: "catalog.entry.InlineConfirm.unsupported.disabled",
    },
  }),
  catalogEntry({
    id: "RingMeter",
    category: "hud",
    covers: ["RingMeter", "ringMeterTicks", "RING_METER_TICKS", "RING_METER_SIZES", "RING_METER_MARK_ALPHA"],
    tags: ["hud", "voice", "meter", "ring", "dial", "progress", "canvas"],
    source: "src/sg/kit/hud.tsx RingMeter · 60-tick Canvas dial on the signal token",
    states: ["default", "error"],
    unsupported: {
      loading: "catalog.entry.RingMeter.unsupported.loading",
      disabled: "catalog.entry.RingMeter.unsupported.disabled",
    },
    variants: [
      { id: "dot", labelKey: "catalog.variant.dot", props: { core: "dot" } },
      { id: "icon", labelKey: "catalog.variant.icon", props: { core: "icon" } },
      { id: "count", labelKey: "catalog.variant.count", props: { core: "count" } },
    ],
  }),
  // -------------------------------------------------------------------------
  // Consumer components (issue #135): Item family, Listbox, Status,
  // PasswordInput, SearchField, PageHeader and the InputGroup inline form.
  // -------------------------------------------------------------------------
  catalogEntry({
    id: "Item",
    category: "display",
    covers: ["Item", "ItemGroup", "ItemSeparator"],
    tags: ["row", "list", "pressable", "item"],
    source: "src/sg/kit/consumer.tsx Item + ItemGroup + ItemSeparator",
    states: ["default", "disabled"],
    variants: [
      { id: "group", labelKey: "catalog.variant.group", props: { group: true } },
      { id: "flat", labelKey: "catalog.variant.flat", props: { flat: true } },
      { id: "selected", labelKey: "catalog.variant.selected", props: { selected: true } },
      { id: "leading", labelKey: "catalog.variant.leading", props: { leading: true } },
    ],
    unsupported: {
      hover: "catalog.entry.Item.unsupported.hover",
      focus: "catalog.entry.Item.unsupported.focus",
      loading: "catalog.entry.Item.unsupported.loading",
      empty: "catalog.entry.Item.unsupported.empty",
      error: "catalog.entry.Item.unsupported.error",
    },
  }),
  catalogEntry({
    id: "Listbox",
    category: "selection",
    covers: ["Listbox"],
    tags: ["list", "listbox", "keyboard", "selection"],
    source: "src/sg/kit/consumer.tsx Listbox · inline role=listbox / role=option",
    states: ["default", "disabled", "empty"],
    variants: [
      { id: "single", labelKey: "catalog.variant.single", props: { multiple: false } },
      { id: "multiple", labelKey: "catalog.variant.multiple", props: { multiple: true } },
    ],
    unsupported: {
      hover: "catalog.entry.Listbox.unsupported.hover",
      focus: "catalog.entry.Listbox.unsupported.focus",
      loading: "catalog.entry.Listbox.unsupported.loading",
      error: "catalog.entry.Listbox.unsupported.error",
    },
  }),
  catalogEntry({
    id: "Status",
    category: "display",
    covers: ["Status"],
    tags: ["status", "tone", "dot", "live"],
    source: "src/sg/kit/consumer.tsx Status · Dot + role=status",
    states: ["default"],
    variants: [
      { id: "ok", labelKey: "catalog.variant.ok", props: { tone: "ok" } },
      { id: "warn", labelKey: "catalog.variant.warn", props: { tone: "warn" } },
      { id: "bad", labelKey: "catalog.variant.bad", props: { tone: "bad" } },
      { id: "muted", labelKey: "catalog.variant.muted", props: { tone: "muted" } },
      { id: "busy", labelKey: "catalog.variant.busy", props: { tone: "busy" } },
    ],
    unsupported: {
      hover: "catalog.entry.Status.unsupported.hover",
      focus: "catalog.entry.Status.unsupported.focus",
      disabled: "catalog.entry.Status.unsupported.disabled",
      loading: "catalog.entry.Status.unsupported.loading",
      empty: "catalog.entry.Status.unsupported.empty",
      error: "catalog.entry.Status.unsupported.error",
    },
  }),
  catalogEntry({
    id: "PasswordInput",
    category: "form",
    covers: ["PasswordInput"],
    tags: ["password", "masked", "field", "reveal"],
    source: "src/sg/kit/consumer.tsx PasswordInput · Input masked + eye/eye-off IconButton",
    states: ["default", "disabled", "error"],
    variants: [
      { id: "masked", labelKey: "catalog.variant.masked", props: { revealed: false } },
      { id: "revealed", labelKey: "catalog.variant.revealed", props: { revealed: true } },
    ],
    unsupported: {
      hover: "catalog.entry.PasswordInput.unsupported.hover",
      focus: "catalog.entry.PasswordInput.unsupported.focus",
      loading: "catalog.entry.PasswordInput.unsupported.loading",
      empty: "catalog.entry.PasswordInput.unsupported.empty",
    },
  }),
  catalogEntry({
    id: "SearchField",
    category: "form",
    covers: ["SearchField"],
    tags: ["search", "input", "filter", "clear"],
    source: "src/sg/kit/consumer.tsx SearchField · Input + clear IconButton + Spinner",
    states: ["default", "focus", "disabled", "loading", "empty"],
    variants: [
      { id: "filled", labelKey: "preview.variant.filled", props: { size: "md" } },
      { id: "compact", labelKey: "catalog.variant.compact", props: { size: "sm" } },
    ],
    unsupported: {
      hover: "catalog.entry.SearchField.unsupported.hover",
      error: "catalog.entry.SearchField.unsupported.error",
    },
  }),
  catalogEntry({
    id: "PageHeader",
    category: "navigation",
    covers: ["PageHeader"],
    tags: ["header", "title", "page", "responsive"],
    source: "src/sg/kit/consumer.tsx PageHeader · containerQuery responsive header",
    states: ["default"],
    variants: [
      { id: "wide", labelKey: "catalog.variant.wide", props: { narrow: false } },
      { id: "narrow", labelKey: "catalog.variant.narrow", props: { narrow: true } },
    ],
    unsupported: {
      hover: "catalog.entry.PageHeader.unsupported.hover",
      focus: "catalog.entry.PageHeader.unsupported.focus",
      disabled: "catalog.entry.PageHeader.unsupported.disabled",
      loading: "catalog.entry.PageHeader.unsupported.loading",
      empty: "catalog.entry.PageHeader.unsupported.empty",
      error: "catalog.entry.PageHeader.unsupported.error",
    },
  }),
];

/** The entries as a map, for direct id lookup in a renderer. */
export const PREVIEW_ENTRY_BY_ID: Readonly<Record<string, PreviewEntry>> = Object.fromEntries(
  PREVIEW_ENTRIES.map((entry) => [entry.id, entry]),
);

/** Every public name the catalog claims. The coverage gate reads the same
 * union from `covers` literals; this getter is for the panel and tests. */
export function cataloguedNames(): string[] {
  return [...new Set(PREVIEW_ENTRIES.flatMap((entry) => entry.covers))];
}
