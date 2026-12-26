// Demo-side wrappers over the public preview helpers (`src/sg/preview`).
//
// The public module works on plain-string catalog entries; the demo manifest
// keeps translation keys and the support matrix. These wrappers convert the
// manifest shape once per call and delegate to the public helpers, so there is
// one implementation of selection, filtering, grouping, support and deep-link
// parsing. Copy is translated by the caller through `PreviewText`.

import type { TranslationKey } from "nsh/i18n";
import {
  PREVIEW_CATEGORY_KEYS,
  PREVIEW_CATEGORY_ORDER,
  PREVIEW_ENTRIES,
  PREVIEW_STATES,
  type PreviewCategory,
  type PreviewEntry,
  type PreviewStateId,
  type PreviewSupport,
  type PreviewVariant,
} from "./manifest";
import {
  previewExplanationFor,
  previewFilterEntries,
  previewGroupEntries,
  previewIsStateSupported,
  previewParseSelection,
  previewResolveEntry,
  previewResolveState,
  previewResolveVariant,
  previewStateOptions,
  type PreviewCatalogCategory,
  type PreviewCatalogEntry,
  type PreviewSelection as PublicPreviewSelection,
} from "../sg/preview";

/** Resolves a manifest key to the current language. The panel passes `t`. */
export type PreviewText = (key: TranslationKey) => string;

export type PreviewSelection = {
  readonly entryId: string;
  readonly variantId: string;
  readonly stateId: PreviewStateId;
  /** A `theme` query value, or null when the URL does not ask for one. */
  readonly scheme: "light" | "dark" | null;
};

export type PreviewCategoryGroup = {
  readonly category: PreviewCategory;
  readonly labelKey: TranslationKey;
  readonly entries: readonly PreviewEntry[];
};

export type PreviewStateOption = {
  readonly id: PreviewStateId;
  readonly supported: boolean;
};

/** True for one of the seven state ids, whether or not a given entry declares it. */
export function isPreviewStateId(value: string | null | undefined): value is PreviewStateId {
  return value !== null && value !== undefined && (PREVIEW_STATES as readonly string[]).includes(value);
}

/** Convert one manifest entry into the public plain-string catalog shape. A
 * missing support record is refused with the generic reason, never treated as
 * supported. */
export function toCatalogEntry(entry: PreviewEntry, translate: PreviewText): PreviewCatalogEntry {
  const explanations: Partial<Record<PreviewStateId, string>> = {};
  for (const state of PREVIEW_STATES) {
    const support = entry.support[state];
    if (!support || !support.supported) {
      explanations[state] = translate(support?.explanationKey ?? "preview.unsupported.generic");
    }
  }
  return {
    id: entry.id,
    name: translate(entry.nameKey),
    category: entry.category,
    tags: entry.tags,
    summary: translate(entry.summaryKey),
    source: entry.source,
    renderedBy: translate(entry.renderedByKey),
    covers: entry.covers,
    variants: entry.variants.map((variant) => ({ id: variant.id, label: translate(variant.labelKey), props: variant.props })),
    // A declared state without a supported support record is refused, never
    // rendered as supported (the demo helpers' documented safety rule).
    states: entry.states.filter((state) => entry.support?.[state]?.supported === true),
    explanations,
    notes: entry.notesKey ? translate(entry.notesKey) : undefined,
    runtimeNote: entry.runtimeNoteKey ? translate(entry.runtimeNoteKey) : undefined,
  };
}

/** The demo manifest converted to the public catalog shape for the panel. */
export function demoCatalog(translate: PreviewText): PreviewCatalogEntry[] {
  return PREVIEW_ENTRIES.map((entry) => toCatalogEntry(entry, translate));
}

/** The demo categories in the manifest's fixed order, translated. */
export function demoCategories(translate: PreviewText): PreviewCatalogCategory[] {
  return PREVIEW_CATEGORY_ORDER.map((category) => ({ id: category, label: translate(PREVIEW_CATEGORY_KEYS[category]) }));
}

/** Convert `entries` and keep the original manifest entry for each catalog entry. */
function mapped(entries: readonly PreviewEntry[], translate: PreviewText) {
  return entries.map((entry) => ({ entry, catalog: toCatalogEntry(entry, translate) }));
}

/**
 * The entry with `id`, else the first entry. An empty list has no entry at all:
 * callers get `undefined`, not a fabricated one.
 */
export function resolveEntry(entries: readonly PreviewEntry[], id: string | null | undefined): PreviewEntry | undefined {
  const pair = mapped(entries, translateId);
  const hit = previewResolveEntry(pair.map((item) => item.catalog), id);
  if (!hit) return undefined;
  return pair.find((item) => item.catalog.id === hit.id)?.entry;
}

/** `translateId` maps keys to themselves for the key-free helpers (selection
 * resolution) where copy is never read. */
function translateId(key: TranslationKey): string {
  return key;
}

/** The variant with `id`, else the entry's first variant. Empty variants: `undefined`. */
export function resolveVariant(entry: PreviewEntry, id: string | null | undefined): PreviewVariant | undefined {
  const catalog = toCatalogEntry(entry, translateId);
  const hit = previewResolveVariant(catalog, id);
  return hit ? entry.variants.find((variant) => variant.id === hit.id) : undefined;
}

/**
 * A valid state id stays selected even when the entry does not support it: the
 * panel then shows the explanation instead of disguising it as the default.
 * Unknown or missing ids fall back to `default` when declared, else the first
 * declared state, else `default`.
 */
export function resolveState(entry: PreviewEntry, id: string | null | undefined): PreviewStateId {
  return previewResolveState(toCatalogEntry(entry, translateId), id);
}

/** The support record for a state; a missing record is refused, never treated as supported. */
export function supportFor(entry: PreviewEntry, state: PreviewStateId): PreviewSupport {
  return entry.support[state] ?? {
    supported: false,
    explanationKey: "preview.unsupported.generic",
  };
}

/** The user-visible explanation of a refused state: the state id, then the reason. */
export function explanationFor(entry: PreviewEntry, state: PreviewStateId, translate: PreviewText): string {
  return previewExplanationFor(toCatalogEntry(entry, translate), state, translate("preview.unsupported.generic"));
}

export function isStateSupported(entry: PreviewEntry, state: PreviewStateId): boolean {
  return previewIsStateSupported(toCatalogEntry(entry, translateId), state);
}

/** Every state with its support, in PREVIEW_STATES order (for the state picker). */
export function stateOptions(entry: PreviewEntry): PreviewStateOption[] {
  return previewStateOptions(toCatalogEntry(entry, translateId));
}

/**
 * Case-insensitive search over id, name, category, tags, summary, notes and
 * variants. Whitespace splits the query into terms that must all match, so
 * "form password" narrows instead of widening. An empty query returns every
 * entry (in manifest order); no match returns an empty list.
 */
export function filterEntries(entries: readonly PreviewEntry[], query: string, translate: PreviewText): PreviewEntry[] {
  const pair = mapped(entries, translate);
  const hits = previewFilterEntries(pair.map((item) => item.catalog), query);
  const ids = new Set(hits.map((hit) => hit.id));
  return pair.filter((item) => ids.has(item.catalog.id)).map((item) => item.entry);
}

/** Entries grouped by category, in the fixed category order, empty groups omitted. */
export function groupEntries(entries: readonly PreviewEntry[]): PreviewCategoryGroup[] {
  const pair = mapped(entries, translateId);
  const categories: PreviewCatalogCategory[] = PREVIEW_CATEGORY_ORDER.map((category) => ({
    id: category,
    label: category,
  }));
  const groups = previewGroupEntries(pair.map((item) => item.catalog), categories);
  return groups.map((group) => ({
    category: group.category as PreviewCategory,
    labelKey: PREVIEW_CATEGORY_KEYS[group.category as PreviewCategory] ?? "catalog.category.display",
    entries: pair.filter((item) => item.catalog.category === group.category).map((item) => item.entry),
  }));
}

/**
 * Read `entry` / `variant` / `state` / `theme` from a location search,
 * resolving every value against the manifest. Unknown entry, variant and state
 * ids fall back safely; an empty inventory returns null. `theme` is only
 * honoured as `light` or `dark`, so a stray value cannot change the app's
 * appearance.
 */
export function parsePreviewSelection(entries: readonly PreviewEntry[], search: string): PreviewSelection | null {
  const selection: PublicPreviewSelection | null = previewParseSelection(
    entries.map((entry) => toCatalogEntry(entry, translateId)),
    search,
  );
  return selection ? { ...selection } : null;
}
