// Pure selection, filtering and support helpers for the preview panel.
//
// Everything here is a function over plain manifest data: no nsh runtime, no
// signals, no rendering. Copy is translated by the caller through
// `PreviewText`, so this module stays testable without a locale bundle.
// The panel and the tests call the same functions, so a broken fallback fails a
// test before it can confuse a reviewer.

import type { TranslationKey } from "nsh/i18n";
import {
  PREVIEW_CATEGORY_KEYS,
  PREVIEW_CATEGORY_ORDER,
  PREVIEW_STATES,
  type PreviewCategory,
  type PreviewEntry,
  type PreviewStateId,
  type PreviewSupport,
  type PreviewVariant,
} from "./manifest";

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

/**
 * The entry with `id`, else the first entry. An empty list has no entry at all:
 * callers get `undefined`, not a fabricated one.
 */
export function resolveEntry(entries: readonly PreviewEntry[], id: string | null | undefined): PreviewEntry | undefined {
  const found = id ? entries.find((entry) => entry.id === id) : undefined;
  return found ?? entries[0];
}

/** The variant with `id`, else the entry's first variant. Empty variants: `undefined`. */
export function resolveVariant(entry: PreviewEntry, id: string | null | undefined): PreviewVariant | undefined {
  const found = id ? entry.variants.find((variant) => variant.id === id) : undefined;
  return found ?? entry.variants[0];
}

/**
 * A valid state id stays selected even when the entry does not support it: the
 * panel then shows the explanation instead of disguising it as the default.
 * Unknown or missing ids fall back to `default` when declared, else the first
 * declared state, else `default`.
 */
export function resolveState(entry: PreviewEntry, id: string | null | undefined): PreviewStateId {
  if (isPreviewStateId(id)) return id;
  if (entry.states.includes("default")) return "default";
  return entry.states[0] ?? "default";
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
  const support = supportFor(entry, state);
  return support.supported ? "" : `${state} · ${translate(support.explanationKey)}`;
}

export function isStateSupported(entry: PreviewEntry, state: PreviewStateId): boolean {
  return supportFor(entry, state).supported;
}

/** Every state with its support, in PREVIEW_STATES order (for the state picker). */
export function stateOptions(entry: PreviewEntry): PreviewStateOption[] {
  return PREVIEW_STATES.map((id) => ({ id, supported: isStateSupported(entry, id) }));
}

/** The one haystack a search query is matched against: id, name, category, tags, summary, notes, variants. */
function searchText(entry: PreviewEntry, translate: PreviewText): string {
  return [
    entry.id,
    translate(entry.nameKey),
    entry.category,
    translate(entry.summaryKey),
    entry.notesKey ? translate(entry.notesKey) : "",
    entry.runtimeNoteKey ? translate(entry.runtimeNoteKey) : "",
    ...entry.tags,
    ...entry.variants.map((variant) => `${variant.id} ${translate(variant.labelKey)}`),
  ]
    .join(" ")
    .toLowerCase();
}

/**
 * Case-insensitive search over id, name, category, tags, summary, notes and
 * variants. Whitespace splits the query into terms that must all match, so
 * "form password" narrows instead of widening. An empty query returns every
 * entry (in manifest order); no match returns an empty list.
 */
export function filterEntries(entries: readonly PreviewEntry[], query: string, translate: PreviewText): PreviewEntry[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [...entries];
  return entries.filter((entry) => {
    const haystack = searchText(entry, translate);
    return terms.every((term) => haystack.includes(term));
  });
}

/** Entries grouped by category, in the fixed category order, empty groups omitted. */
export function groupEntries(entries: readonly PreviewEntry[]): PreviewCategoryGroup[] {
  const groups: PreviewCategoryGroup[] = [];
  for (const category of PREVIEW_CATEGORY_ORDER) {
    const members = entries.filter((entry) => entry.category === category);
    if (members.length > 0) groups.push({ category, labelKey: PREVIEW_CATEGORY_KEYS[category], entries: members });
  }
  return groups;
}

/**
 * Read `entry` / `variant` / `state` / `theme` from a location search, resolving
 * every value against the manifest. Unknown entry, variant and state ids fall
 * back safely; an empty inventory returns null. `theme` is only honoured as
 * `light` or `dark`, so a stray value cannot change the app's appearance.
 */
export function parsePreviewSelection(entries: readonly PreviewEntry[], search: string): PreviewSelection | null {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const entry = resolveEntry(entries, params.get("entry"));
  if (!entry) return null;
  const variant = resolveVariant(entry, params.get("variant"));
  const theme = params.get("theme");
  return {
    entryId: entry.id,
    variantId: variant?.id ?? "",
    stateId: resolveState(entry, params.get("state")),
    scheme: theme === "light" || theme === "dark" ? theme : null,
  };
}
