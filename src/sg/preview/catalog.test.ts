// Pure helper contract for the public preview catalog: selection fallbacks,
// explicit state support, explanations, search, grouping and deep-link parsing
// over plain-string host entries — no runtime, no rendering.

import { expect, test } from "nsh/test";
import {
  DEFAULT_PREVIEW_PANEL_LABELS,
  PREVIEW_OTHER_CATEGORY,
  PREVIEW_STATES,
  previewExplanationFor,
  previewFilterEntries,
  previewGroupEntries,
  previewIsStateSupported,
  previewParseSelection,
  previewResolveEntry,
  previewResolveState,
  previewResolveVariant,
  previewStateOptions,
  previewSupportFor,
  previewVariantState,
  resolvePreviewPanelLabels,
  type PreviewCatalogCategory,
  type PreviewCatalogEntry,
} from "./catalog";

const card: PreviewCatalogEntry = {
  id: "RevenueCard",
  name: "Revenue card",
  category: "billing",
  tags: ["billing", "metric"],
  summary: "A private card.",
  source: "src/app/RevenueCard.tsx",
  renderedBy: "The host renderer.",
  covers: ["RevenueCard"],
  variants: [
    { id: "full", label: "Full card" },
    { id: "compact", label: "Compact card" },
  ],
  states: ["default", "empty"],
  explanations: { error: "Billing cards have no error state." },
  notes: "Card notes.",
  runtimeNote: "Card runtime caveat.",
};

const feed: PreviewCatalogEntry = {
  id: "RecentActivity",
  name: "Recent activity",
  category: "billing",
  tags: ["feed", "activity"],
  summary: "A feed.",
  covers: ["RecentActivity"],
  variants: [{ id: "full", label: "Full feed" }],
  states: ["default"],
};

const banner: PreviewCatalogEntry = {
  id: "IncidentBanner",
  name: "Incident banner",
  category: "ops",
  summary: "Operations banner.",
  covers: ["IncidentBanner"],
  variants: [{ id: "default", label: "Default banner" }],
  states: ["default"],
};

const entries: readonly PreviewCatalogEntry[] = [card, feed, banner];
const categories: readonly PreviewCatalogCategory[] = [
  { id: "billing", label: "Billing widgets", icon: "activity" },
  { id: "ops", label: "Operations", icon: "panel-top" },
];

test("catalog: the seven state ids are the preview vocabulary", () => {
  expect(PREVIEW_STATES.join(",")).toBe("default,hover,focus,disabled,loading,empty,error");
});

test("catalog: labels default to English and a partial override replaces only named fields", () => {
  expect(DEFAULT_PREVIEW_PANEL_LABELS.count(2, 6)).toBe("2 of 6");
  expect(DEFAULT_PREVIEW_PANEL_LABELS.variant(3)).toBe("Variants (3)");
  expect(DEFAULT_PREVIEW_PANEL_LABELS.state(7)).toBe("States (7)");
  expect(DEFAULT_PREVIEW_PANEL_LABELS.statesDeclared(2)).toBe("2 states declared");
  expect(DEFAULT_PREVIEW_PANEL_LABELS.noMatchesFor("xyz")).toContain("xyz");
  expect(DEFAULT_PREVIEW_PANEL_LABELS.unsupportedDetail("Card", "error")).toContain("Card");
  expect(DEFAULT_PREVIEW_PANEL_LABELS.noRenderer("X")).toContain("X");
  const resolved = resolvePreviewPanelLabels({ search: "Find", tags: "LABELS", count: (shown, total) => `${shown}/${total}` });
  expect(resolved.search).toBe("Find");
  expect(resolved.tags).toBe("LABELS");
  expect(resolved.count(1, 3)).toBe("1/3");
  // Unnamed fields keep their English defaults.
  expect(resolved.metadata).toBe(DEFAULT_PREVIEW_PANEL_LABELS.metadata);
  expect(resolved.declaredLive("focus")).toBe(DEFAULT_PREVIEW_PANEL_LABELS.declaredLive("focus"));
  expect(resolvePreviewPanelLabels(undefined)).toBe(DEFAULT_PREVIEW_PANEL_LABELS);
});

test("catalog: previewResolveEntry falls back to the first entry for unknown/missing ids and returns undefined for an empty catalog", () => {
  expect(previewResolveEntry(entries, "RecentActivity")?.id).toBe("RecentActivity");
  expect(previewResolveEntry(entries, "Unknown")?.id).toBe("RevenueCard");
  expect(previewResolveEntry(entries, null)?.id).toBe("RevenueCard");
  expect(previewResolveEntry(entries, "")?.id).toBe("RevenueCard");
  expect(previewResolveEntry([], "RevenueCard")).toBe(undefined);
});

test("catalog: previewResolveVariant falls back to the entry's first variant and returns undefined when there are none", () => {
  expect(previewResolveVariant(card, "compact")?.id).toBe("compact");
  expect(previewResolveVariant(card, "nope")?.id).toBe("full");
  expect(previewResolveVariant(card, "")?.id).toBe("full");
  expect(previewResolveVariant({ ...card, variants: [] }, "full")).toBe(undefined);
});

test("catalog: previewResolveState keeps a valid undeclared state and falls back for unknown/missing ids", () => {
  // `error` is a real state id the card does not declare: keep it so the panel
  // explains it instead of disguising it as default.
  expect(previewResolveState(card, "empty")).toBe("empty");
  expect(previewResolveState(card, "error")).toBe("error");
  expect(previewResolveState(card, "not-a-state")).toBe("default");
  expect(previewResolveState(card, null)).toBe("default");
  expect(previewResolveState({ ...card, states: ["focus"] }, "nope")).toBe("focus");
  expect(previewResolveState({ ...card, states: [] }, "nope")).toBe("default");
});

test("catalog: support is explicit and an undeclared state carries its host explanation or the generic one", () => {
  expect(previewIsStateSupported(card, "default")).toBe(true);
  expect(previewIsStateSupported(card, "empty")).toBe(true);
  expect(previewIsStateSupported(card, "hover")).toBe(false);
  expect(previewSupportFor(card, "empty")).toEqual({ supported: true });
  const custom = previewSupportFor(card, "error");
  expect(custom.supported).toBe(false);
  if (!custom.supported) expect(custom.explanation).toBe("Billing cards have no error state.");
  // A state without an explanation uses the generic reason.
  const generic = previewSupportFor(banner, "error");
  expect(generic.supported).toBe(false);
  if (!generic.supported) expect(generic.explanation).toBe(DEFAULT_PREVIEW_PANEL_LABELS.unsupportedGeneric);
  // A caller can pass its own generic reason.
  const localized = previewSupportFor(banner, "error", "Localized generic reason.");
  if (!localized.supported) expect(localized.explanation).toBe("Localized generic reason.");
  // A declared state is supported even if explanations mentions it.
  expect(previewSupportFor(card, "empty").supported).toBe(true);
});

test("catalog: previewExplanationFor names the state and is empty for a supported state", () => {
  expect(previewExplanationFor(card, "empty")).toBe("");
  expect(previewExplanationFor(card, "error")).toBe("error · Billing cards have no error state.");
  expect(previewExplanationFor(banner, "focus", "Generic reason.")).toBe("focus · Generic reason.");
});

test("catalog: previewStateOptions lists every state in order with its support flag", () => {
  const options = previewStateOptions(card);
  expect(options.map((option) => option.id).join(",")).toBe(PREVIEW_STATES.join(","));
  expect(options.filter((option) => option.supported).map((option) => option.id).join(",")).toBe("default,empty");
  expect(options.find((option) => option.id === "error")?.supported).toBe(false);
});

test("catalog: previewFilterEntries searches every field, requires all terms, and translates through the callback", () => {
  expect(previewFilterEntries(entries, "").length).toBe(entries.length);
  expect(previewFilterEntries(entries, "   ").length).toBe(entries.length);
  // id, name, category, tags, summary, notes, runtime note and variant labels.
  expect(previewFilterEntries(entries, "RevenueCard").map((entry) => entry.id).join(",")).toBe("RevenueCard");
  expect(previewFilterEntries(entries, "recent").map((entry) => entry.id).join(",")).toBe("RecentActivity");
  expect(previewFilterEntries(entries, "ops").map((entry) => entry.id).join(",")).toBe("IncidentBanner");
  expect(previewFilterEntries(entries, "feed").map((entry) => entry.id).join(",")).toBe("RecentActivity");
  expect(previewFilterEntries(entries, "private card").map((entry) => entry.id).join(",")).toBe("RevenueCard");
  expect(previewFilterEntries(entries, "Card notes").map((entry) => entry.id).join(",")).toBe("RevenueCard");
  expect(previewFilterEntries(entries, "caveat").map((entry) => entry.id).join(",")).toBe("RevenueCard");
  expect(previewFilterEntries(entries, "compact card").map((entry) => entry.id).join(",")).toBe("RevenueCard");
  // All terms must match: "billing feed" narrows to the feed; "ops feed" is empty.
  expect(previewFilterEntries(entries, "billing feed").map((entry) => entry.id).join(",")).toBe("RecentActivity");
  expect(previewFilterEntries(entries, "ops feed").length).toBe(0);
  // Search is case-insensitive.
  expect(previewFilterEntries(entries, "INCIDENT").map((entry) => entry.id).join(",")).toBe("IncidentBanner");
  // No match is an empty list, not everything.
  expect(previewFilterEntries(entries, "zzzz-no-match").length).toBe(0);
  // A translate callback feeds a host's localized text into the haystack.
  const translated = previewFilterEntries([card], "tarjeta", (text) => (text === "billing" ? "billing tarjeta" : text));
  expect(translated.length).toBe(1);
});

test("catalog: previewGroupEntries follows the host category order and appends unknown categories in one synthetic group", () => {
  const grouped = previewGroupEntries(entries, categories);
  expect(grouped.map((group) => group.category).join(",")).toBe("billing,ops");
  expect(grouped[0].label).toBe("Billing widgets");
  expect(grouped[0].icon).toBe("activity");
  expect(grouped[0].entries.map((entry) => entry.id).join(",")).toBe("RevenueCard,RecentActivity");
  expect(grouped[1].entries.map((entry) => entry.id).join(",")).toBe("IncidentBanner");
  expect(grouped.some((group) => group.synthetic === true)).toBe(false);

  // Host order wins: ops first.
  const reordered = previewGroupEntries(entries, [categories[1], categories[0]]);
  expect(reordered.map((group) => group.category).join(",")).toBe("ops,billing");

  // An unknown category lands in the synthetic Other group appended last.
  const misc: PreviewCatalogEntry = { ...feed, id: "MiscWidget", category: "misc" };
  const withOther = previewGroupEntries([...entries, misc], categories);
  expect(withOther.map((group) => group.category).join(",")).toBe(`billing,ops,${PREVIEW_OTHER_CATEGORY.id}`);
  expect(withOther[2].label).toBe(PREVIEW_OTHER_CATEGORY.label);
  expect(withOther[2].synthetic).toBe(true);
  expect(withOther[2].entries.map((entry) => entry.id).join(",")).toBe("MiscWidget");

  // A host can localize the synthetic group label through `otherLabel`
  // (the panel passes `labels().otherCategory`, default "Other").
  expect(DEFAULT_PREVIEW_PANEL_LABELS.otherCategory).toBe("Other");
  const localizedOther = previewGroupEntries([...entries, misc], categories, "其他");
  expect(localizedOther[2].label).toBe("其他");
  expect(localizedOther[2].synthetic).toBe(true);
  expect(resolvePreviewPanelLabels({ otherCategory: "Other things" }).otherCategory).toBe("Other things");

  // Empty groups are omitted; no entries is no groups; a duplicate category id
  // is not duplicated.
  expect(previewGroupEntries([card], categories).map((group) => group.category).join(",")).toBe("billing");
  expect(previewGroupEntries([], categories).length).toBe(0);
  expect(previewGroupEntries(entries, [...categories, categories[0]]).length).toBe(2);
});

test("catalog: previewParseSelection reads a full scenario and falls back safely", () => {
  const full = previewParseSelection(entries, "?page=showcase&entry=RecentActivity&variant=full&state=default&theme=light");
  expect(full).toEqual({ entryId: "RecentActivity", variantId: "full", stateId: "default", scheme: "light" });
  // Without the leading question mark the query still parses.
  expect(previewParseSelection(entries, "entry=RevenueCard&variant=compact&theme=dark")).toEqual({
    entryId: "RevenueCard",
    variantId: "compact",
    stateId: "default",
    scheme: "dark",
  });
  // Unknown ids fall back safely and a stray theme is ignored.
  const unknown = previewParseSelection(entries, "?entry=Nope&variant=nope&state=nope&theme=neon");
  expect(unknown).toEqual({ entryId: "RevenueCard", variantId: "full", stateId: "default", scheme: null });
  // A valid undeclared state survives parsing so the panel can explain it.
  const refused = previewParseSelection(entries, "?entry=RevenueCard&state=error");
  expect(refused?.stateId).toBe("error");
  expect(refused?.scheme).toBe(null);
  // An empty query selects the first entry's first variant and default state.
  expect(previewParseSelection(entries, "")).toEqual({ entryId: "RevenueCard", variantId: "full", stateId: "default", scheme: null });
  // An empty catalog has no selection to fall back to.
  expect(previewParseSelection([], "?entry=RevenueCard")).toBe(null);
});

test("catalog: previewVariantState reads variant.props.previewState and only accepts a PREVIEW_STATES string", () => {
  // A valid state string is returned as the mapped state.
  expect(previewVariantState({ id: "loading", label: "Loading", props: { previewState: "loading" } })).toBe("loading");
  expect(previewVariantState({ id: "submitting", label: "Submitting", props: { previewState: "loading", tone: "info" } })).toBe("loading");
  expect(previewVariantState({ id: "bare", label: "Bare", props: { previewState: "disabled" } })).toBe("disabled");
  // Every PREVIEW_STATES member round-trips.
  for (const state of PREVIEW_STATES) {
    expect(previewVariantState({ id: state, label: state, props: { previewState: state } })).toBe(state);
  }
  // An unknown string, a non-string value and missing props / variant map to nothing.
  expect(previewVariantState({ id: "nope", label: "Nope", props: { previewState: "submitting" } })).toBe(undefined);
  expect(previewVariantState({ id: "nope", label: "Nope", props: { previewState: "Loading" } })).toBe(undefined);
  expect(previewVariantState({ id: "nope", label: "Nope", props: { previewState: " default " } })).toBe(undefined);
  expect(previewVariantState({ id: "nope", label: "Nope", props: { previewState: "" } })).toBe(undefined);
  expect(previewVariantState({ id: "num", label: "Num", props: { previewState: 1 } })).toBe(undefined);
  expect(previewVariantState({ id: "bool", label: "Bool", props: { previewState: true } })).toBe(undefined);
  expect(previewVariantState({ id: "other", label: "Other", props: { kind: "primary" } })).toBe(undefined);
  expect(previewVariantState({ id: "none", label: "None" })).toBe(undefined);
  expect(previewVariantState(undefined)).toBe(undefined);
  expect(previewVariantState(null)).toBe(undefined);
});
