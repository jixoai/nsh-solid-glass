// The public Components Preview catalog: plain-string types, prop-driven
// labels and pure helpers over host-owned entries.
//
// A consumer project keeps its own catalog in its own source tree. The panel
// (`PreviewPanel` in `./panel.tsx`) never ships or imports a demo catalog: it
// reads the entries, categories, labels and renderers from its props. Copy is
// plain strings chosen by the host, so this module carries no i18n import and
// no runtime coupling; every helper is a pure function over the values it is
// handed.

import type { JSX } from "nsh";
import type { IconName } from "../Icon";

/** The seven states the preview can ask for. An entry declares the subset it
 * can really express; any other state is refused with an explanation instead
 * of being rendered as a look-alike default. */
export const PREVIEW_STATES = ["default", "hover", "focus", "disabled", "loading", "empty", "error"] as const;

export type PreviewStateId = (typeof PREVIEW_STATES)[number];

/** One selectable look of an entry. `label` is host-supplied copy; `props` is
 * descriptive metadata for the host's renderer (the renderer receives only
 * `variantId` and `state`). */
export type PreviewCatalogVariant = {
  readonly id: string;
  readonly label: string;
  readonly props?: Readonly<Record<string, string | number | boolean>>;
};

/** One inspectable item in a host-owned catalog. Every visible line is a
 * plain string chosen by the host; optional fields are omitted from the
 * metadata card when absent. */
export type PreviewCatalogEntry = {
  readonly id: string;
  readonly name: string;
  /** A category id resolved against `PreviewCatalogCategory.id` (unknown ids
   * fall back to the synthetic other group and the default category icon). */
  readonly category: string;
  readonly tags?: readonly string[];
  readonly summary?: string;
  readonly source?: string;
  readonly renderedBy?: string;
  readonly covers?: readonly string[];
  readonly variants: readonly PreviewCatalogVariant[];
  /** The states this entry declares and can show. */
  readonly states: readonly PreviewStateId[];
  /** Per-state refusal reasons for states the entry does not declare; a
   * missing reason falls back to the generic unsupported copy. */
  readonly explanations?: Partial<Record<PreviewStateId, string>>;
  readonly notes?: string;
  readonly runtimeNote?: string;
};

/** One rail group: `categories` order is the host's order; entries whose
 * category is not listed are appended in one synthetic group. */
export type PreviewCatalogCategory = {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
};

/** The props every host renderer receives: the selected variant id and state. */
export type PreviewRendererProps = {
  readonly variantId: string;
  readonly state: PreviewStateId;
};

/** A host renderer for one catalog entry id. */
export type PreviewRenderer = (props: PreviewRendererProps) => JSX.Element;

/** A resolved state option with its support flag (for the state picker). */
export type PreviewStateOption = {
  readonly id: PreviewStateId;
  readonly supported: boolean;
};

/** The resolved selection for one entry, used by the panel and deep links. */
export type PreviewSelection = {
  readonly entryId: string;
  readonly variantId: string;
  readonly stateId: PreviewStateId;
  /** A `theme` query value, or null when the query does not ask for one. */
  readonly scheme: "light" | "dark" | null;
};

/** One rendered rail group: the host category (or the synthetic other group)
 * and the entries in input order. */
export type PreviewCatalogGroup = {
  readonly category: string;
  readonly label: string;
  readonly icon?: IconName;
  readonly entries: readonly PreviewCatalogEntry[];
  /** True for the synthetic group holding entries with an unknown category. */
  readonly synthetic?: boolean;
};

/** The single synthetic group for entries whose category is not in the host's
 * category list: appended after every host category, in input order. */
export const PREVIEW_OTHER_CATEGORY: PreviewCatalogCategory = {
  id: "__other",
  label: "Other",
  icon: "layers",
};

// ---------------------------------------------------------------------------
// Labels: English defaults, partial overrides
// ---------------------------------------------------------------------------

/** Every user-visible line the panel draws. A host passes a partial object and
 * the rest stays in English; functions carry the counts, names and states. */
export type PreviewPanelLabels = {
  /** Search count, e.g. "12 of 137". */
  readonly count: (shown: number, total: number) => string;
  readonly search: string;
  readonly searchShort: string;
  readonly clear: string;
  readonly component: string;
  readonly variant: (count: number) => string;
  readonly state: (count: number) => string;
  readonly noVariants: string;
  readonly unsupported: string;
  readonly noMatches: string;
  readonly noMatchesFor: (query: string) => string;
  readonly clearSearch: string;
  readonly metadata: string;
  readonly statesDeclared: (count: number) => string;
  readonly source: string;
  readonly renderedBy: string;
  readonly summary: string;
  readonly tags: string;
  readonly covers: string;
  readonly runtimeNote: string;
  readonly declaredLive: (state: string) => string;
  readonly unsupportedTitle: string;
  readonly unsupportedDetail: (name: string, state: string) => string;
  readonly noRenderer: (id: string) => string;
  readonly registryDisagrees: string;
  /** The generic refusal reason when an entry supplies no explanation. */
  readonly unsupportedGeneric: string;
  /** Label for the synthetic group holding entries with an unknown category
   * (defaults to "Other"); the panel and hosts pass their localized copy. */
  readonly otherCategory: string;
};

/** The English defaults for `PreviewPanelLabels`. */
export const DEFAULT_PREVIEW_PANEL_LABELS: PreviewPanelLabels = {
  count: (shown, total) => `${shown} of ${total}`,
  search: "Search components, tags or notes",
  searchShort: "Search",
  clear: "Clear",
  component: "Component",
  variant: (count) => `Variants (${count})`,
  state: (count) => `States (${count})`,
  noVariants: "No variants",
  unsupported: "unsupported",
  noMatches: "No component matches",
  noMatchesFor: (query) => `No component matches “${query}”`,
  clearSearch: "Clear search",
  metadata: "Metadata",
  statesDeclared: (count) => `${count} states declared`,
  source: "Source",
  renderedBy: "Rendered by",
  summary: "Summary",
  tags: "TAGS",
  covers: "Covers",
  runtimeNote: "Runtime note",
  declaredLive: (state) => `${state} is declared and rendered live.`,
  unsupportedTitle: "This state has no preview",
  unsupportedDetail: (name, state) => `${name} · ${state} · nothing is replaced with a default look`,
  noRenderer: (id) => `No renderer for ${id}`,
  registryDisagrees: "The manifest and registry disagree; this is a visible failure, not a blank bay.",
  unsupportedGeneric: "This component does not declare this state; the preview does not substitute a default look.",
  otherCategory: "Other",
};

/** Resolve host overrides over the English defaults field by field. */
export function resolvePreviewPanelLabels(partial?: Partial<PreviewPanelLabels>): PreviewPanelLabels {
  return partial ? { ...DEFAULT_PREVIEW_PANEL_LABELS, ...partial } : DEFAULT_PREVIEW_PANEL_LABELS;
}

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

function isPreviewStateId(value: string | null | undefined): value is PreviewStateId {
  return value !== null && value !== undefined && (PREVIEW_STATES as readonly string[]).includes(value);
}

/** The entry with `id`, else the first entry. An empty list has no entry at
 * all: callers get `undefined`, never a fabricated one. */
export function previewResolveEntry(entries: readonly PreviewCatalogEntry[], id: string | null | undefined): PreviewCatalogEntry | undefined {
  const found = id ? entries.find((entry) => entry.id === id) : undefined;
  return found ?? entries[0];
}

/** The variant with `id`, else the entry's first variant. Empty variants: `undefined`. */
export function previewResolveVariant(entry: PreviewCatalogEntry, id: string | null | undefined): PreviewCatalogVariant | undefined {
  const found = id ? entry.variants.find((variant) => variant.id === id) : undefined;
  return found ?? entry.variants[0];
}

/** The state a variant maps to through `variant.props.previewState`, when that
 * value is a string in `PREVIEW_STATES`; otherwise `undefined`. Pure and
 * tolerant: an undefined variant, missing props, an unknown string or a
 * non-string value map to nothing (the panel then leaves the State tab
 * unchanged). */
export function previewVariantState(variant: PreviewCatalogVariant | null | undefined): PreviewStateId | undefined {
  const raw = variant?.props?.previewState;
  return typeof raw === "string" && isPreviewStateId(raw) ? raw : undefined;
}

/** A valid state id stays selected even when the entry does not declare it, so
 * the panel can explain it instead of disguising it as default. Unknown or
 * missing ids fall back to `default` when declared, else the first declared
 * state, else `default`. */
export function previewResolveState(entry: PreviewCatalogEntry, id: string | null | undefined): PreviewStateId {
  if (isPreviewStateId(id)) return id;
  if (entry.states.includes("default")) return "default";
  return entry.states[0] ?? "default";
}

/** Whether the entry declares the state. Support is explicit: only declared
 * states render live. */
export function previewIsStateSupported(entry: PreviewCatalogEntry, state: PreviewStateId): boolean {
  return entry.states.includes(state);
}

/** The support verdict for a state. An undeclared state carries its host
 * explanation when supplied, else the generic reason; it is never supported. */
export function previewSupportFor(
  entry: PreviewCatalogEntry,
  state: PreviewStateId,
  generic: string = DEFAULT_PREVIEW_PANEL_LABELS.unsupportedGeneric,
): { readonly supported: true } | { readonly supported: false; readonly explanation: string } {
  if (previewIsStateSupported(entry, state)) return { supported: true };
  return { supported: false, explanation: entry.explanations?.[state] ?? generic };
}

/** The user-visible explanation of a refused state: the state id, then the
 * reason. A supported state explains nothing (`""`). */
export function previewExplanationFor(
  entry: PreviewCatalogEntry,
  state: PreviewStateId,
  generic: string = DEFAULT_PREVIEW_PANEL_LABELS.unsupportedGeneric,
): string {
  const support = previewSupportFor(entry, state, generic);
  return support.supported ? "" : `${state} · ${support.explanation}`;
}

/** Every state with its support, in PREVIEW_STATES order (for the picker). */
export function previewStateOptions(entry: PreviewCatalogEntry): PreviewStateOption[] {
  return PREVIEW_STATES.map((id) => ({ id, supported: previewIsStateSupported(entry, id) }));
}

/** One lowercased haystack per entry: id, name, category, tags, summary, notes,
 * runtime note and variant labels. `translate` maps each field through a host
 * function when a host localizes at search time; the default is identity. */
function searchText(entry: PreviewCatalogEntry, translate: (text: string) => string): string {
  return [
    entry.id,
    entry.name,
    entry.category,
    entry.summary ?? "",
    entry.notes ?? "",
    entry.runtimeNote ?? "",
    ...(entry.tags ?? []),
    ...entry.variants.map((variant) => `${variant.id} ${variant.label}`),
  ]
    .map((text) => translate(text))
    .join(" ")
    .toLowerCase();
}

/** Case-insensitive search over id, name, category, tags, summary, notes,
 * runtime note and variant labels. Whitespace splits the query into terms that
 * must all match. An empty query returns every entry in input order; no match
 * returns an empty list. */
export function previewFilterEntries(
  entries: readonly PreviewCatalogEntry[],
  query: string,
  translate?: (text: string) => string,
): PreviewCatalogEntry[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [...entries];
  const map = translate ?? ((text: string) => text);
  return entries.filter((entry) => {
    const haystack = searchText(entry, map);
    return terms.every((term) => haystack.includes(term));
  });
}

/** Entries grouped by category in the host's category order, empty groups
 * omitted. Entries whose category is not in `categories` are appended in one
 * deterministic synthetic group (`PREVIEW_OTHER_CATEGORY`), in input order;
 * `otherLabel` overrides its visible label (default `PREVIEW_OTHER_CATEGORY.label`,
 * "Other"), so a host can localize the group through `labels.otherCategory`. */
export function previewGroupEntries(
  entries: readonly PreviewCatalogEntry[],
  categories: readonly PreviewCatalogCategory[],
  otherLabel: string = PREVIEW_OTHER_CATEGORY.label,
): PreviewCatalogGroup[] {
  const groups: PreviewCatalogGroup[] = [];
  const known = new Set<string>();
  for (const category of categories) {
    if (known.has(category.id)) continue;
    known.add(category.id);
    const members = entries.filter((entry) => entry.category === category.id);
    if (members.length > 0) {
      groups.push({ category: category.id, label: category.label, icon: category.icon, entries: members });
    }
  }
  const leftovers = entries.filter((entry) => !known.has(entry.category));
  if (leftovers.length > 0) {
    groups.push({
      category: PREVIEW_OTHER_CATEGORY.id,
      label: otherLabel,
      icon: PREVIEW_OTHER_CATEGORY.icon,
      entries: leftovers,
      synthetic: true,
    });
  }
  return groups;
}

/** Read `entry` / `variant` / `state` / `theme` from a location search,
 * resolving against the host catalog. Unknown ids fall back safely; a valid
 * undeclared state stays selected so the panel can explain it; `theme` is only
 * honoured as `light` or `dark`. An empty catalog has no selection (`null`). */
export function previewParseSelection(entries: readonly PreviewCatalogEntry[], search: string): PreviewSelection | null {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const entry = previewResolveEntry(entries, params.get("entry"));
  if (!entry) return null;
  const variant = previewResolveVariant(entry, params.get("variant"));
  const theme = params.get("theme");
  return {
    entryId: entry.id,
    variantId: variant?.id ?? "",
    stateId: previewResolveState(entry, params.get("state")),
    scheme: theme === "light" || theme === "dark" ? theme : null,
  };
}
