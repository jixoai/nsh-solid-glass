// PreviewPanel: the fused Components Preview panel for any host-owned catalog.
//
// One fused panel with a searchable entry rail (wide), the Variant and State
// Solid Glass Selects, one live specimen bay and the entry metadata — no
// repeated page heading or theme toggle (the shell owns those). At narrow
// widths the rail becomes a component Select and the columns stack; below
// 520 pt the Variant/State pickers stack.
//
// Every piece of data comes from props (entries, renderers, categories,
// labels), read through accessors so a host can swap any of them while mounted:
// a catalog swap keeps the selection valid and a renderer swap remounts the
// specimen bay (the scenario key carries the renderer's stable identity). Copy
// is prop-driven with English defaults in `DEFAULT_PREVIEW_PANEL_LABELS`; the
// module carries no i18n import, no literal hex and no demo catalog.
// `?entry`, `?variant`, `?state` and `?theme` make a reviewed scenario
// reproducible in a browser; the query is read from the runtime address, with
// the browser location as a fallback.

import { batch, colorScheme, effect, locale, type JSX, Scroll, type ScrollRef, setColorScheme, signal, Text, token, UrlScheme, View, type ViewStyle } from "nsh";
import { Select } from "../kit/base";
import { Icon, type IconName } from "../Icon";
import { GlassField } from "../controls";
import { Btn, Chip, Divider, Panel, Pane } from "../ui";
import { BLUR, corners, hovered, pressed, selected, toneInk, well } from "../materials";
import { MOTION, motion } from "../motion";
import { containerQuery } from "../container";
import { groundedSurface, pageGround } from "../ground";
import { buildRows, EdgeFade, nativeMode, ProgressiveBlur, rampMounted, rampProgress, type EdgeFadeInput } from "../progressive-blur";
import {
  PREVIEW_OTHER_CATEGORY,
  previewExplanationFor,
  previewFilterEntries,
  previewGroupEntries,
  previewIsStateSupported,
  previewParseSelection,
  previewResolveEntry,
  previewResolveState,
  previewResolveVariant,
  previewStateOptions,
  previewVariantState,
  resolvePreviewPanelLabels,
  type PreviewCatalogCategory,
  type PreviewCatalogEntry,
  type PreviewCatalogGroup,
  type PreviewCatalogVariant,
  type PreviewPanelLabels,
  type PreviewRenderer,
  type PreviewStateId,
} from "./catalog";

const NARROW_WIDTH = 820;
const RAIL_WIDTH = 250;
const RAIL_MAX_HEIGHT = 540;
// The specimen bay is a bounded scroll: short specimens keep the previous
// minimum well height (clamped on the well itself so a short host never
// collapses it), tall host pages (a real page or composite renderer, measured
// up to 764 pt in a consumer) cap at BAY_MAX_HEIGHT and scroll inside the well
// instead of being clipped by the panel or the shell. The well's 24 pt pad
// lives on the scroll content so the viewport keeps the well's full edge.
const BAY_MIN_HEIGHT = 170;
const BAY_MAX_HEIGHT = 420;
// The rail's outer pad lives inside the scroll content and the search overlay
// instead of on the rounded panel: the clip container keeps its true edge for
// the ramps. The search band is pad + the 36 pt field + pad, so the field sits
// 8 pt below the panel's top edge exactly as it did inside the padded panel.
const RAIL_PAD = 8;
const RAIL_SEARCH_HEIGHT = RAIL_PAD + 36 + RAIL_PAD;
const RAIL_BLUR_HEIGHT = 18;
// The top ramp sits over the search field, so it needs real strength: six
// layers reach far enough in that a row is a soft haze at the field, not text
// over it. The 18 pt bottom ramp only softens the list's last line.
const RAIL_TOP_BLUR_MAX = 24;
const RAIL_TOP_BLUR_COUNT = 6;
const RAIL_BOTTOM_BLUR_MAX = 2;
const RAIL_BOTTOM_BLUR_COUNT = 3;
const FALLBACK_ICON: IconName = "blocks";

// A stable numeric identity per host renderer function. The specimen bay's
// scenario key carries it, so swapping a renderer for the same
// (entry, variant, state, locale) remounts the specimen instead of leaving the
// previous renderer on screen; an absent renderer is identity 0.
const RENDERER_IDS = new WeakMap<PreviewRenderer, number>();
let nextRendererId = 1;
function rendererId(renderer: PreviewRenderer | undefined): number {
  if (!renderer) return 0;
  let id = RENDERER_IDS.get(renderer);
  if (id === undefined) {
    id = nextRendererId;
    nextRendererId += 1;
    RENDERER_IDS.set(renderer, id);
  }
  return id;
}

/** What `PreviewPanel` takes: a host-owned catalog, one renderer per entry id
 * and optional categories, labels, testID prefix and style. Every prop is read
 * through an accessor so swapping any of them while mounted re-renders; a
 * renderer swap remounts the specimen bay. */
export type PreviewPanelProps = {
  readonly entries: readonly PreviewCatalogEntry[];
  readonly renderers: Readonly<Record<string, PreviewRenderer>>;
  /** The rail groups' order and copy; entries with an unknown category are
   * appended in one synthetic "Other" group. When omitted, categories are
   * derived from the entries in first-appearance order (label = category id). */
  readonly categories?: readonly PreviewCatalogCategory[];
  /** Partial label overrides over the English defaults. */
  readonly labels?: Partial<PreviewPanelLabels>;
  /** The testID prefix for every internal node (default `"preview"`). */
  readonly testID?: string;
  /** Immersive list edges (`edgeFade`, Owner 2026-12-31): when true, the wide
   * rail's scroll viewport wears a vertical `maskImage` fade (`edgeFadeMask`)
   * whose edges melt into the background — bottom while the list continues
   * past the viewport, top once it has left the top edge, both mid-scroll. A
   * fitting list draws no mask; the mask is independent of blur availability
   * (GPUI drops `maskImage`). Default false (look unchanged when omitted). */
  readonly edgeFade?: boolean;
  /** Optional intent preload: called with an entry id when a rail row is hovered
   * (`onMouseEnter`) or takes keyboard focus (`onFocusIn`), when the narrow
   * component picker opens, and when the selection changes. The host owns the
   * effect (e.g. loading a specimen chunk); look and behaviour are unchanged
   * when omitted. */
  readonly onEntryIntent?: (entryId: string) => void;
  /** Variant → state sync (`fix-sg-preview-variant-state`, issue #215): when
   * true, picking a Variant whose `props.previewState` is a valid
   * `PreviewStateId` that the entry declares also selects that state (the
   * State picker and the rendered scenario follow the chosen variant on the
   * same update). An unmapped variant, or a mapped state the entry does not
   * declare, leaves the State tab unchanged. The sync fires on the Variant
   * picker only (switching entries keeps its reset; deep links and a catalog
   * swap are unchanged). Read through an accessor (a swap while mounted
   * re-renders). Default false (behaviour unchanged). */
  readonly syncStateToVariant?: boolean;
  readonly style?: ViewStyle;
};

/** A labelled Solid Glass Select used by the panel's pickers: one standard
 * field geometry, padding, caret and popup — never a hand-styled trigger. */
function Picker(props: {
  label: string;
  value: string | null;
  valueLabel?: string;
  items: { value: string; title: string }[];
  onChange: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
  empty?: JSX.Element;
  grow?: number;
  vertical?: boolean;
  testID?: string;
}) {
  return (
    <View testID={props.testID} style={{ gap: 6, flexBasis: props.vertical ? "auto" : 150, flexGrow: props.vertical ? 0 : (props.grow ?? 1), width: props.vertical ? "100%" : undefined, minWidth: props.vertical ? 0 : 132 }}>
      <Text style={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground") }}>{props.label.toUpperCase()}</Text>
      <Select
        items={props.items}
        value={props.value}
        onChange={(value) => {
          if (value) props.onChange(value);
        }}
        onOpenChange={props.onOpenChange}
        accessibilityLabel={props.label}
        placeholder={props.valueLabel}
        empty={props.empty}
        testID={props.testID ? `${props.testID}-select` : undefined}
      />
    </View>
  );
}

function EntryRow(props: { entry: PreviewCatalogEntry; icon: IconName; active: boolean; onPress: () => void; onIntent?: () => void }) {
  return (
    <View
      role="button"
      accessibilityLabel={props.entry.name}
      accessibilityState={{ selected: props.active }}
      onPress={props.onPress}
      onMouseEnter={props.onIntent}
      onFocusIn={props.onIntent}
      hoverStyle={props.active ? undefined : hovered()}
      activeStyle={pressed}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        minHeight: 32,
        paddingHorizontal: 8,
        paddingVertical: 5,
        ...corners(8),
        ...(props.active ? selected() : {}),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
      }}
    >
      <Icon name={props.icon} size={14} tint={props.active ? token("foreground") : token("muted-foreground")} />
      <Text style={{ flex: 1, fontSize: 13, fontWeight: props.active ? "600" : "450", color: props.active ? token("foreground") : token("muted-foreground") }}>{props.entry.name}</Text>
      {props.entry.runtimeNote ? <Icon name="info" size={12} tint={token("muted-foreground")} /> : null}
      <If when={props.active}>
        <Icon name="check" size={12} tint={token("foreground")} stroke={2.6} />
      </If>
    </View>
  );
}

function MetaRow(props: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
      <Text style={{ width: 92, fontSize: 11, fontWeight: "600", letterSpacing: 0.3, color: token("muted-foreground") }}>{props.label.toUpperCase()}</Text>
      <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 18, color: token("foreground"), fontFamily: props.mono ? "monospace" : undefined }}>{props.value}</Text>
    </View>
  );
}

/** The address the runtime reports, with the browser location as a fallback. */
function previewSearch(): string {
  try {
    const url = UrlScheme.url();
    if (url) return new URL(url, "http://local").search;
  } catch {
    // a platform without an address
  }
  try {
    return (globalThis as { location?: { search?: string } }).location?.search ?? "";
  } catch {
    return "";
  }
}

export function PreviewPanel(props: PreviewPanelProps): JSX.Element {
  const entries = (): readonly PreviewCatalogEntry[] => props.entries ?? [];
  const renderers = (): Readonly<Record<string, PreviewRenderer>> => props.renderers ?? {};
  const labels = (): PreviewPanelLabels => resolvePreviewPanelLabels(props.labels);
  const prefix = (): string => props.testID ?? "preview";
  const syncStateToVariant = (): boolean => props.syncStateToVariant === true;
  const givenCategories = (): readonly PreviewCatalogCategory[] | undefined => props.categories;
  // Without an explicit category list the panel derives one from the entries
  // in first-appearance order, so entries still group under their own
  // category ids instead of all falling into the synthetic Other group.
  const categories = (): readonly PreviewCatalogCategory[] => {
    const given = givenCategories();
    if (given) return given;
    const seen: PreviewCatalogCategory[] = [];
    for (const entry of entries()) {
      if (!seen.some((category) => category.id === entry.category)) {
        seen.push({ id: entry.category, label: entry.category });
      }
    }
    return seen;
  };
  const categoryFor = (entry: PreviewCatalogEntry): PreviewCatalogCategory => {
    const found = categories().find((category) => category.id === entry.category);
    return found ?? { ...PREVIEW_OTHER_CATEGORY, label: labels().otherCategory };
  };

  // The address can be installed a moment after the module first runs (the web
  // host's ordering); `initial` is the mount-time read and the timer below
  // re-applies the same query once the app is mounted.
  const initial = (() => {
    try {
      return previewParseSelection(entries(), previewSearch());
    } catch {
      return null;
    }
  })();
  if (initial?.scheme) setColorScheme(initial.scheme);

  const first = entries()[0];
  const search = signal("");
  const railOffset = signal(0);
  const railContent = signal(0);
  const railViewport = signal(0);
  let railScroll: ScrollRef | undefined;
  const q = containerQuery();
  const entryId = signal(initial?.entryId ?? first?.id ?? "");
  const variantId = signal(initial?.variantId ?? first?.variants[0]?.id ?? "");
  const stateId = signal<PreviewStateId>(initial?.stateId ?? (first ? previewResolveState(first, "default") : "default"));
  // Seed the swap-sync effect's baseline with the initial catalog so the first
  // effect run is a no-op (a same-catalog re-render must not reset a pick made
  // before the effect ran).
  let touched = false;

  try {
    setTimeout(() => {
      if (touched) return;
      const requested = previewParseSelection(entries(), previewSearch());
      if (!requested) return;
      batch(() => {
        entryId.set(requested.entryId);
        variantId.set(requested.variantId);
        stateId.set(requested.stateId);
      });
      if (requested.scheme) setColorScheme(requested.scheme);
    }, 0);
  } catch {
    // no timers in this realm; the mount-time read stands
  }

  // A host may swap `entries` while the panel is mounted. Resolve the
  // selection against the current catalog and keep the signals in step with
  // it: if the selected id disappeared (or the catalog became empty), fall
  // back to the new first entry / first variant / default state so no stale id
  // from the old catalog sticks around; if the same entry stayed, keep the
  // chosen variant and state (validating them against the new definition).
  const catalogKey = (): string =>
    entries()
      .map((item) => `${item.id}:${item.variants.map((variantItem) => variantItem.id).join("|")}:${item.states.join("|")}`)
      .join("\u0001");
  let lastCatalogKey: string | null = null;
  effect(() => {
    const key = catalogKey();
    if (lastCatalogKey === null) lastCatalogKey = key;
    if (key === lastCatalogKey) return;
    lastCatalogKey = key;
    const list = entries();
    const first = list[0];
    const current = list.find((item) => item.id === entryId());
    if (!first) {
      batch(() => {
        entryId.set("");
        variantId.set("");
        stateId.set("default");
      });
      return;
    }
    if (!current) {
      batch(() => {
        entryId.set(first.id);
        variantId.set(first.variants[0]?.id ?? "");
        stateId.set(previewResolveState(first, "default"));
      });
      return;
    }
    if (!current.variants.some((variantItem) => variantItem.id === variantId())) {
      variantId.set(current.variants[0]?.id ?? "");
    }
    const nextState = previewResolveState(current, stateId());
    if (nextState !== stateId()) stateId.set(nextState);
  });
  const entry = (): PreviewCatalogEntry | undefined => {
    const list = entries();
    const id = entryId();
    return list.find((item) => item.id === id) ?? list[0];
  };
  const variant = (): PreviewCatalogVariant | undefined => {
    const current = entry();
    return current ? previewResolveVariant(current, variantId()) : undefined;
  };
  const state = (): PreviewStateId => {
    const current = entry();
    return current ? previewResolveState(current, stateId()) : "default";
  };
  const isSupported = (): boolean => {
    const current = entry();
    return current ? previewIsStateSupported(current, state()) : false;
  };
  const supportNote = (): string => {
    const current = entry();
    return current ? previewExplanationFor(current, state(), labels().unsupportedGeneric) : "";
  };
  const filtered = (): PreviewCatalogEntry[] => previewFilterEntries(entries(), search());
  const grouped = (): PreviewCatalogGroup[] => previewGroupEntries(filtered(), categories(), labels().otherCategory);
  const narrow = (): boolean => q.narrow(NARROW_WIDTH);
  const compact = (): boolean => q.narrow(520);
  // The rail's search is an overlay on its scroll list; the progressive edge
  // ramps follow the measured overflow and offset, like a sidebar. The
  // fallback tint must be opaque (a translucent panel token would let rows
  // show through where no blur is drawn), so it composes the panel-like fill
  // over the page background like the shell sidebars do.
  const railState = () => ({
    mode: "auto" as const,
    offsetY: railOffset(),
    contentHeight: railContent(),
    viewportHeight: railViewport(),
  });
  // The stacks stay mounted while the rail overflows and slide in and out
  // with the scroll (reveal progress), instead of toggling on a boolean.
  const railMounted = () => rampMounted(railState());
  // The edge fade mask reads the same measured rail facts (and the same
  // reveal-progress semantics as the ramps), on the rail's viewport wrapper.
  const railEdgeFade = (): boolean => props.edgeFade === true;
  const railEdgeState = (): EdgeFadeInput => ({ offsetY: railOffset(), contentHeight: railContent(), viewportHeight: railViewport(), height: RAIL_BLUR_HEIGHT });
  const railTopHeight = RAIL_SEARCH_HEIGHT;
  const railProgress = (dir: "top" | "bottom") => rampProgress({ ...railState(), height: dir === "top" ? railTopHeight : RAIL_BLUR_HEIGHT, dir });
  const railFallbackTint = () =>
    `color-mix(in oklab, ${token("foreground")} ${colorScheme() === "dark" ? 6 : 4}%, ${token("background")})`;
  const railRampRows = (dir: "top" | "bottom") => () =>
    dir === "top"
      ? buildRows({ count: RAIL_TOP_BLUR_COUNT, maxBlur: RAIL_TOP_BLUR_MAX, dir, mode: nativeMode(), tint: railFallbackTint() })
      : buildRows({ count: RAIL_BOTTOM_BLUR_COUNT, maxBlur: RAIL_BOTTOM_BLUR_MAX, dir, mode: nativeMode(), tint: railFallbackTint() });
  // A narrow/wide switch unmounts or remounts the rail; clear the old
  // measurements and offset so the new Scroll cannot light a stale ramp.
  // nsh does not call a callback ref with `null` on unmount, so the mode
  // effect also drops the old Scroll handle when the rail leaves.
  let railModeKey = "";
  effect(() => {
    const next = narrow() ? "narrow" : "wide";
    if (next === railModeKey) return;
    railModeKey = next;
    if (next === "narrow") railScroll = undefined;
    batch(() => {
      railOffset.set(0);
      railContent.set(0);
      railViewport.set(0);
    });
  });
  // Drop the handle when the panel itself unmounts, so a pending timer cannot
  // reach the old Scroll.
  effect(() => () => {
    railScroll = undefined;
  });
  const setSearch = (value: string) => {
    if (value !== search()) {
      railOffset.set(0);
      // The filtered list is shorter: bring the real Scroll back to the top
      // after layout so its offset agrees with the signal.
      try {
        setTimeout(() => {
          if (!narrow()) railScroll?.scrollTo({ y: 0, animated: false });
        }, 0);
      } catch {
        // no timers in this realm
      }
    }
    search.set(value);
  };
  // The rail's field is the one glass field that sits on a progressive ramp:
  // its own backdrop blur would be composited into the ramp's backdrop pass
  // (the frame comes out blurred together with the rows), so here the ramp
  // owns the blur. The field also carries most of the theme background under
  // its fill: over scrolling rows a 6% dark field let the softened row still
  // read as a ghost behind the placeholder, and a search field has to win.
  const searchField = () => (
    <GlassField
      value={search()}
      onChange={setSearch}
      placeholder={labels().searchShort}
      icon="search"
      accessibilityLabel={labels().search}
      style={{ backdropFilter: "none", backgroundColor: `color-mix(in oklab, ${token("foreground")} 8%, ${token("background")})` }}
      trailing={
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Text testID={`${prefix()}-search-count`} style={{ fontSize: 10.5, fontVariant: ["tabular-nums"], color: filtered().length === 0 ? toneInk("destructive") : token("muted-foreground") }}>{labels().count(filtered().length, entries().length)}</Text>
          <If when={search().trim().length > 0}>
            <Btn kind="ghost" size="sm" icon="x" accessibilityLabel={labels().clear} onPress={() => setSearch("")} style={{ paddingHorizontal: 5, paddingVertical: 2 }} />
          </If>
        </View>
      }
    />
  );
  const variantLabel = () => {
    const current = variant();
    return current ? current.label : labels().noVariants;
  };

  const selectEntry = (id: string) => {
    touched = true;
    const next = previewResolveEntry(entries(), id);
    if (!next) return;
    // Selection is intent: report the chosen entry before the bay re-renders.
    props.onEntryIntent?.(next.id);
    batch(() => {
      entryId.set(next.id);
      variantId.set(next.variants[0]?.id ?? "");
      stateId.set(previewResolveState(next, "default"));
    });
  };

  const variantItems = () => {
    const current = entry();
    return current ? current.variants.map((item) => ({ value: item.id, title: item.label })) : [];
  };
  const stateItems = () => {
    const current = entry();
    return current
      ? previewStateOptions(current).map((item) => ({
          value: item.id,
          title: item.supported ? item.id : `${item.id} · ${labels().unsupported}`,
        }))
      : [];
  };
  const entryItems = () => filtered().map((item) => ({ value: item.id, title: item.name }));

  const renderer = () => {
    const current = entry();
    return current ? renderers()[current.id] : undefined;
  };
  const Specimen = () => {
    const current = entry();
    if (!current) return <View />;
    const Render = renderer();
    if (!Render) {
      return (
        <View style={{ gap: 6, alignItems: "center" }}>
          <Icon name="circle-x" size={18} tint={token("destructive")} />
          <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{labels().noRenderer(current.id)}</Text>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{labels().registryDisagrees}</Text>
        </View>
      );
    }
    return <Render variantId={variant()?.id ?? ""} state={state()} />;
  };
  // The scenario key includes the renderer's stable identity, so a host swap of
  // `renderers` for the same (entry, variant, state, locale) remounts the bay
  // and the new renderer is drawn.
  const scenarioKey = (): string => `${entry()?.id ?? ""}:${variant()?.id ?? ""}:${state()}:${locale()}:${rendererId(renderer())}`;
  const emptyMatches = () => (
    <View style={{ gap: 6, alignItems: "center", paddingVertical: 24 }}>
      <Icon name="search" size={16} tint={token("muted-foreground")} />
      <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{search().trim().length > 0 ? labels().noMatchesFor(search().trim()) : labels().noMatches}</Text>
      <If when={search().trim().length > 0}>
        <Btn kind="ghost" size="sm" label={labels().clearSearch} onPress={() => setSearch("")} />
      </If>
    </View>
  );

  // The narrow and wide branches are separate `If` arms so the wide rail's
  // `Scroll` never mounts in the narrow layout (and vice versa). The right
  // column carries its own `If` so an empty catalog resolves to no selection
  // without evaluating a selected entry's fields in the narrow branch.
  return (
    <View testID={prefix()} style={{ flexDirection: "column", gap: 14, width: "100%", flexGrow: 1, flexShrink: 1, minHeight: 0, ...(props.style ?? {}) }} onLayout={q.onLayout}>
      <View style={{ flexDirection: narrow() ? "column" : "row", alignItems: "flex-start", flex: 1, minHeight: 0, width: "100%", gap: 14 }}>
        <If when={narrow()} else={
          <Panel testID={`${prefix()}-rail-panel`} style={{ width: RAIL_WIDTH, padding: 0, gap: 0, overflow: "hidden", maxHeight: RAIL_MAX_HEIGHT, flexShrink: 1, minHeight: 0, ...groundedSurface(token("panel"), BLUR.pane, pageGround()) }}>
            <View testID={`${prefix()}-rail`} style={{ position: "relative", minHeight: 0, maxHeight: RAIL_MAX_HEIGHT }}>
              <EdgeFade
                enabled={railEdgeFade}
                state={railEdgeState}
                testID={`${prefix()}-rail-edge-fade`}
                style={{ maxHeight: RAIL_MAX_HEIGHT, flexShrink: 1, minHeight: 0 }}
              >
              <Scroll
                ref={(view) => {
                  // The rail's Scroll mounts only in the wide branch; the
                  // narrow switch clears it in the effect above.
                  railScroll = view;
                }}
                testID={`${prefix()}-rail-scroll`}
                onLayout={(event) => {
                  const height = event.bounds.size.height;
                  if (height !== railViewport()) railViewport.set(height);
                }}
                onScroll={(event) => {
                  if (event.size.height !== railViewport()) railViewport.set(event.size.height);
                  if (event.contentSize.height !== railContent()) railContent.set(event.contentSize.height);
                  const offset = Math.max(0, event.offset.y);
                  if (offset !== railOffset()) railOffset.set(offset);
                }}
                style={{ maxHeight: RAIL_MAX_HEIGHT, flexShrink: 1, minHeight: 0 }}
              >
                <View
                  testID={`${prefix()}-rail-content`}
                  onLayout={(event) => {
                    const height = event.bounds.size.height;
                    if (height !== railContent()) railContent.set(height);
                  }}
                  style={{ gap: 2, paddingHorizontal: RAIL_PAD, paddingTop: RAIL_SEARCH_HEIGHT, paddingBottom: RAIL_BLUR_HEIGHT }}
                >
                  <Each of={grouped()}>
                    {(group) => (
                      <View style={{ gap: 2, paddingTop: 6 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8, paddingBottom: 3 }}>
                          <Text style={{ flex: 1, fontSize: 10, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>{group().label.toUpperCase()}</Text>
                          <Text style={{ fontSize: 10, color: token("muted-foreground") }}>{group().entries.length}</Text>
                        </View>
                        <Each of={group().entries}>
                          {(item) => (
                            <EntryRow
                              entry={item()}
                              icon={categoryFor(item()).icon ?? FALLBACK_ICON}
                              active={entry()?.id === item().id}
                              onPress={() => selectEntry(item().id)}
                              onIntent={props.onEntryIntent ? () => props.onEntryIntent?.(item().id) : undefined}
                            />
                          )}
                        </Each>
                      </View>
                    )}
                  </Each>
                  <If when={filtered().length === 0}>{emptyMatches()}</If>
                </View>
              </Scroll>
              </EdgeFade>
              {/* The ramps anchor at the rail's true edge (the rounded panel
                  clips them); the search overlay sits above them so its
                  field never has a row drawn over it. */}
              <If when={railMounted()}>
                <ProgressiveBlur
                  testID={`${prefix()}-rail-blur-top`}
                  rows={railRampRows("top")}
                  dir="top"
                  reveal={() => railProgress("top")}
                  style={{ top: 0, left: 0, right: 0, height: railTopHeight, zIndex: 1 }}
                />
                <ProgressiveBlur
                  testID={`${prefix()}-rail-blur-bottom`}
                  rows={railRampRows("bottom")}
                  dir="bottom"
                  reveal={() => railProgress("bottom")}
                  style={{ bottom: 0, left: 0, right: 0, height: RAIL_BLUR_HEIGHT, zIndex: 1 }}
                />
              </If>
              <View
                testID={`${prefix()}-rail-search`}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  zIndex: 10,
                  height: RAIL_SEARCH_HEIGHT,
                  boxSizing: "border-box",
                  paddingHorizontal: RAIL_PAD,
                  paddingTop: RAIL_PAD,
                  paddingBottom: RAIL_PAD,
                  pointerEvents: "auto",
                }}
              >
                {searchField()}
              </View>
            </View>
          </Panel>
        }>
          <View style={{ width: "100%", gap: 8 }}>
            {searchField()}
            <Picker
              vertical
              testID={`${prefix()}-component-picker`}
              label={labels().component}
              value={entry()?.id ?? null}
              valueLabel={entry()?.name ?? labels().noMatches}
              items={entryItems()}
              onChange={selectEntry}
              onOpenChange={(open) => {
                // Opening the narrow picker preloads the selected entry's group;
                // choosing an entry goes through selectEntry (which also reports).
                const current = entry();
                if (open && current) props.onEntryIntent?.(current.id);
              }}
              empty={<Text style={{ paddingVertical: 16, textAlign: "center", fontSize: 12.5, color: token("muted-foreground") }}>{labels().noMatches}</Text>}
            />
          </View>
        </If>

        <View style={{ flex: 1, minHeight: 0, alignSelf: "stretch", width: narrow() ? "100%" : undefined, gap: 14 }}>
          <If when={Boolean(entry())}>
            <View style={{ flexDirection: compact() ? "column" : "row", gap: 10, flexWrap: "wrap" }}>
              <Picker
                vertical={compact()}
                testID={`${prefix()}-variant-picker`}
                label={labels().variant(variantItems().length)}
                value={variant()?.id ?? null}
                valueLabel={variantLabel()}
                items={variantItems()}
                onChange={(value) => {
                  touched = true;
                  const current = entry();
                  const chosen = current ? current.variants.find((item) => item.id === value) : undefined;
                  const mapped = previewVariantState(chosen);
                  if (syncStateToVariant() && current && mapped !== undefined && current.states.includes(mapped)) {
                    batch(() => {
                      variantId.set(value);
                      stateId.set(mapped);
                    });
                  } else {
                    variantId.set(value);
                  }
                }}
              />
              <Picker
                vertical={compact()}
                testID={`${prefix()}-state-picker`}
                label={labels().state(stateItems().length)}
                value={state()}
                valueLabel={isSupported() ? state() : `${state()} · ${labels().unsupported}`}
                items={stateItems()}
                onChange={(value) => {
                  touched = true;
                  stateId.set(value as PreviewStateId);
                }}
              />
            </View>

            <Pane style={{ padding: 0, overflow: "hidden", flex: 1, minHeight: 0, flexDirection: "column" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 10, flexWrap: "wrap", flexShrink: 0 }}>
                <Icon name={entry() ? (categoryFor(entry() as PreviewCatalogEntry).icon ?? FALLBACK_ICON) : FALLBACK_ICON} size={15} tint={token("foreground")} />
                <Text style={{ fontSize: 14, fontWeight: "600", color: token("card-foreground") }}>{entry()?.name ?? ""}</Text>
                <Chip label={entry() ? categoryFor(entry() as PreviewCatalogEntry).label : ""} tone="outline" />
                <View style={{ flex: 1 }} />
                <Chip label={`${variantLabel()} · ${state()}`} tone={isSupported() ? "secondary" : "outline"} />
              </View>
              <Divider />
              <View style={{ flex: 1, minHeight: 0, padding: 18, alignItems: "center", justifyContent: "center" }}>
                <View style={{ ...well(), ...corners(10), width: "100%", minHeight: BAY_MIN_HEIGHT, maxHeight: BAY_MAX_HEIGHT, flexShrink: 1, overflow: "hidden", flexDirection: "column" }} testID={`${prefix()}-bay`}>
                  <Scroll testID={`${prefix()}-bay-scroll`} style={{ flex: "1 1 auto", minHeight: 0, width: "100%" }} contentStyle={{ minHeight: BAY_MIN_HEIGHT, padding: 24, alignItems: "center", justifyContent: "center" }}>
                    {isSupported() ? (
                      <Each of={[scenarioKey()]}>{(scenario) => <Specimen />}</Each>
                    ) : (
                      <View style={{ gap: 8, maxWidth: 520, alignItems: "center" }}>
                        <Icon name="circle-x" size={20} tint={token("status-interrupted")} />
                        <Text style={{ fontSize: 14, fontWeight: "600", color: token("foreground") }}>{labels().unsupportedTitle}</Text>
                        <Text style={{ fontSize: 12.5, lineHeight: 19, textAlign: "center", color: token("muted-foreground") }}>{supportNote()}</Text>
                        <Text style={{ fontSize: 11, color: token("muted-foreground") }}>
                          {labels().unsupportedDetail(entry()?.name ?? "", state())}
                        </Text>
                      </View>
                    )}
                  </Scroll>
                </View>
              </View>
            </Pane>

            <Panel style={{ padding: 14, gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{labels().metadata}</Text>
                <Chip label={entry()?.id ?? ""} tone="outline" />
                <Chip label={labels().statesDeclared(entry()?.states.length ?? 0)} tone="secondary" />
                <View style={{ flex: 1 }} />
                <Text style={{ fontFamily: "monospace", fontSize: 10.5, color: token("muted-foreground") }}>
                  {entry()?.id ?? ""}:{variant()?.id ?? "—"}:{state()}
                </Text>
              </View>
              <Divider />
              <If when={Boolean(entry()?.source)}>
                <MetaRow label={labels().source} value={entry()?.source ?? ""} mono />
              </If>
              <If when={Boolean(entry()?.renderedBy)}>
                <MetaRow label={labels().renderedBy} value={entry()?.renderedBy ?? ""} />
              </If>
              <If when={Boolean(entry()?.summary)}>
                <MetaRow label={labels().summary} value={entry()?.summary ?? ""} />
              </If>
              <If when={(entry()?.tags?.length ?? 0) > 0}>
                <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
                  <Text style={{ width: 92, fontSize: 11, fontWeight: "600", letterSpacing: 0.3, color: token("muted-foreground") }}>{labels().tags}</Text>
                  <View style={{ flex: 1, flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                    <Each of={[...(entry()?.tags ?? [])]}>{(tag) => <Chip label={tag()} tone="outline" />}</Each>
                  </View>
                </View>
              </If>
              <If when={(entry()?.covers?.length ?? 0) > 0}>
                <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
                  <Text style={{ width: 92, fontSize: 11, fontWeight: "600", letterSpacing: 0.3, color: token("muted-foreground") }}>{labels().covers}</Text>
                  <View style={{ flex: 1, flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                    <Each of={[...(entry()?.covers ?? [])]}>{(name) => <Chip label={name()} tone="secondary" />}</Each>
                  </View>
                </View>
              </If>
              <Divider />
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                <Icon name={isSupported() ? "circle-check" : "circle-x"} size={13} tint={isSupported() ? token("success") : token("status-interrupted")} />
                <Text style={{ flex: 1, fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>
                  {isSupported() ? labels().declaredLive(state()) : supportNote()}
                </Text>
              </View>
              <If when={Boolean(entry()?.notes)}>
                <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{entry()?.notes ?? ""}</Text>
              </If>
              <If when={Boolean(entry()?.runtimeNote)}>
                <View style={{ ...well(), ...corners(9), padding: 10, flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                  <Icon name="info" size={13} tint={toneInk("brand")} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: "600", color: token("foreground") }}>{labels().runtimeNote}</Text>
                    <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{entry()?.runtimeNote ?? ""}</Text>
                  </View>
                </View>
              </If>
            </Panel>
          </If>
          <If when={!entry() && narrow()}>
            <Pane style={{ padding: 0, overflow: "hidden" }}>
              <View style={{ padding: 18, minHeight: 220, alignItems: "center", justifyContent: "center" }}>
                <View style={{ ...well(), width: "100%", minHeight: 170, ...corners(10), padding: 24, alignItems: "center", justifyContent: "center" }}>
                  {emptyMatches()}
                </View>
              </View>
            </Pane>
          </If>
        </View>
      </View>
    </View>
  );
}
