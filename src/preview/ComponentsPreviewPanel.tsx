// ComponentsPreviewPanel: a standalone inspector for the manifest entries.
//
// Layout: a searchable entry rail (wide), a variant picker, a state picker, a
// light/dark switch, one live specimen bay and the entry's source readout.
// At narrow widths the rail becomes a searchable Select and the columns stack.
//
// The panel reads only preview/manifest, preview/helpers and preview/registry;
// it never touches production pages or the shell. `?entry`, `?variant`,
// `?state` and `?theme` make a reviewed scenario reproducible in a browser.
// Every visible line is a `preview.*` or `shell.*` key read with `t()`.

import { batch, colorScheme, type JSX, Scroll, setColorScheme, signal, Text, token, UrlScheme, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { Select } from "nsh/base";
import { Icon, type IconName } from "../sg/Icon";
import { GlassField } from "../sg/controls";
import { Btn, Chip, Divider, Panel, Pane } from "../sg/ui";
import { control, corners, field, hovered, panel, popover, pressed, selected, toneInk, well } from "../sg/materials";
import { MOTION, motion, POPUP_EXIT, POPUP_START, popupMotion } from "../sg/motion";
import {
  PREVIEW_CATEGORY_KEYS,
  PREVIEW_ENTRIES,
  PREVIEW_STATES,
  type PreviewCategory,
  type PreviewEntry,
  type PreviewStateId,
} from "./manifest";
import {
  explanationFor,
  filterEntries,
  groupEntries,
  parsePreviewSelection,
  resolveEntry,
  resolveState,
  resolveVariant,
  stateOptions,
  supportFor,
} from "./helpers";
import { rendererFor } from "./registry";
import { containerQuery } from "../sg/container";

const NARROW_WIDTH = 820;

const CATEGORY_ICONS: Record<PreviewCategory, IconName> = {
  action: "circle-play",
  selection: "circle-check",
  form: "text-cursor-input",
  display: "blocks",
  feedback: "bell",
  navigation: "panel-left",
  overlay: "layers",
  motion: "play",
  effects: "sparkles",
  ai: "message-circle",
  primitive: "layers",
  shell: "panel-top",
};

const selectItemClass = "group rounded-[8px] border border-transparent active:opacity-70 focus:bg-hover focus:border-border selected:bg-glass-state corner-squircle";

const translate = (key: TranslationKey) => t(key);

/** A labelled glass Select used by the panel's three pickers. */
function Picker(props: {
  label: string;
  value: string | null;
  valueLabel: string;
  items: { value: string; title: string }[];
  onChange: (value: string) => void;
  empty?: JSX.Element;
  searchable?: boolean;
  grow?: number;
  vertical?: boolean;
  testID?: string;
}) {
  return (
    <View testID={props.testID} style={{ gap: 4, flexBasis: props.vertical ? "auto" : 150, flexGrow: props.vertical ? 0 : (props.grow ?? 1), width: props.vertical ? "100%" : undefined, minWidth: props.vertical ? 0 : 132 }}>
      <Text style={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground") }}>{props.label.toUpperCase()}</Text>
      <Select
        items={props.items}
        value={props.value}
        searchable={props.searchable}
        onChange={({ value }) => {
          if (value) props.onChange(value);
        }}
        accessibilityLabel={props.label}
        placement="bottom"
        align="start"
        offset={6}
        popupStyle={{ ...popover(), padding: 5, minWidth: 220, ...popupMotion() }}
        popupStartingStyle={POPUP_START}
        popupEndingStyle={POPUP_EXIT}
        itemClass={selectItemClass}
        itemStyle={{ fontSize: 13, color: token("foreground") }}
        empty={props.empty}
        trigger={
          <View hoverStyle={hovered()} style={{ ...field(), flexDirection: "row", alignItems: "center", gap: 6, height: 34, paddingHorizontal: 10 }}>
            <Text style={{ flex: 1, numberOfLines: 1, fontSize: 13, color: token("foreground") }}>{props.valueLabel}</Text>
            <Icon name="arrow-down" size={13} tint={token("muted-foreground")} />
          </View>
        }
      />
    </View>
  );
}

/** What the state picker says about a state the entry does not declare. */
function isSupported(entry: PreviewEntry, state: PreviewStateId): boolean {
  return supportFor(entry, state).supported;
}

function EntryRow(props: { entry: PreviewEntry; active: boolean; onPress: () => void }) {
  return (
    <View
      role="button"
      accessibilityLabel={t(props.entry.nameKey)}
      accessibilityState={{ selected: props.active }}
      onPress={props.onPress}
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
      <Icon name={CATEGORY_ICONS[props.entry.category]} size={14} tint={props.active ? token("foreground") : token("muted-foreground")} />
      <Text style={{ flex: 1, fontSize: 13, fontWeight: props.active ? "600" : "450", color: props.active ? token("foreground") : token("muted-foreground") }}>{t(props.entry.nameKey)}</Text>
      {props.entry.runtimeNoteKey ? <Icon name="info" size={12} tint={token("muted-foreground")} /> : null}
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

export function ComponentsPreviewPanel(): JSX.Element {
  // The address can be installed a moment after the module first runs (the web
  // host's ordering); `initial` is the module-time read and the timer below
  // re-applies the same query once the app is mounted.
  const initial = (() => {
    try {
      return parsePreviewSelection(PREVIEW_ENTRIES, previewSearch());
    } catch {
      return null;
    }
  })();
  if (initial?.scheme) setColorScheme(initial.scheme);

  const search = signal("");
  const q = containerQuery();
  const entryId = signal(initial?.entryId ?? PREVIEW_ENTRIES[0].id);
  const variantId = signal(initial?.variantId ?? PREVIEW_ENTRIES[0].variants[0]?.id ?? "");
  const stateId = signal<PreviewStateId>(initial?.stateId ?? resolveState(PREVIEW_ENTRIES[0], "default"));
  let touched = false;

  try {
    setTimeout(() => {
      if (touched) return;
      const requested = parsePreviewSelection(PREVIEW_ENTRIES, previewSearch());
      if (!requested) return;
      batch(() => {
        entryId.set(requested.entryId);
        variantId.set(requested.variantId);
        stateId.set(requested.stateId);
      });
      if (requested.scheme) setColorScheme(requested.scheme);
    }, 0);
  } catch {
    // no timers in this realm; the module-time read stands
  }

  const entry = () => resolveEntry(PREVIEW_ENTRIES, entryId()) ?? PREVIEW_ENTRIES[0];
  const variant = () => resolveVariant(entry(), variantId());
  const state = () => resolveState(entry(), stateId());
  const support = () => supportFor(entry(), state());
  const supportNote = () => explanationFor(entry(), state(), translate);
  const filtered = () => filterEntries(PREVIEW_ENTRIES, search(), translate);
  const narrow = () => q.narrow(NARROW_WIDTH);
  const compact = () => q.narrow(520);
  const currentVariant = () => resolveVariant(entry(), variantId());
  const variantLabel = () => {
    const current = currentVariant();
    return current ? t(current.labelKey) : t("preview.panel.noVariants");
  };

  const selectEntry = (id: string) => {
    touched = true;
    const next = resolveEntry(PREVIEW_ENTRIES, id);
    if (!next) return;
    batch(() => {
      entryId.set(next.id);
      variantId.set(next.variants[0]?.id ?? "");
      stateId.set(resolveState(next, "default"));
    });
  };

  const variantItems = () => entry().variants.map((item) => ({ value: item.id, title: t(item.labelKey) }));
  const stateItems = () =>
    stateOptions(entry()).map((item) => ({
      value: item.id,
      title: item.supported ? item.id : `${item.id} · ${t("preview.panel.unsupported")}`,
    }));
  const entryItems = () => filtered().map((item) => ({ value: item.id, title: t(item.nameKey) }));

  const renderer = () => rendererFor(entry().id);
  const Specimen = () => {
    const Render = renderer();
    if (!Render) {
      return (
        <View style={{ gap: 6, alignItems: "center" }}>
          <Icon name="circle-x" size={18} tint={token("destructive")} />
          <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t("preview.panel.noRenderer", { id: entry().id })}</Text>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("preview.panel.registryDisagrees")}</Text>
        </View>
      );
    }
    return <Render variantId={currentVariant()?.id ?? ""} state={state()} />;
  };

  return (
    <View style={{ gap: 14 }} onLayout={q.onLayout}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <View style={{ ...control(), width: 36, height: 36, ...corners(10), alignItems: "center", justifyContent: "center" }}>
          <Icon name="blocks" size={18} tint={token("foreground")} />
        </View>
        <View style={{ flex: 1, minWidth: 220, gap: 2 }}>
          <Text style={{ fontSize: 22, fontWeight: "700", letterSpacing: -0.3, color: token("foreground") }}>{t("pages.preview.title")}</Text>
          <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>
            {t("preview.panel.subtitle", { entries: String(PREVIEW_ENTRIES.length), states: String(PREVIEW_STATES.length) })}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <Chip label={colorScheme() === "dark" ? t("shell.dark") : t("shell.light")} tone="secondary" />
          <Btn
            kind="secondary"
            size="sm"
            icon={colorScheme() === "dark" ? "sun" : "moon"}
            label={colorScheme() === "dark" ? t("shell.light") : t("shell.dark")}
            accessibilityLabel={t("preview.panel.toggleTheme")}
            onPress={() => {
              touched = true;
              setColorScheme(colorScheme() === "dark" ? "light" : "dark");
            }}
          />
        </View>
      </View>

      <View style={{ ...panel(), padding: 14, gap: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <View style={{ flexGrow: 1, flexBasis: compact() ? 0 : 260, minWidth: compact() ? 0 : 200 }}>
            <GlassField value={search()} onChange={(value) => search.set(value)} placeholder={t("preview.panel.search")} icon="search" accessibilityLabel={t("preview.panel.search")} />
          </View>
          <Chip label={t("preview.panel.count", { shown: String(filtered().length), total: String(PREVIEW_ENTRIES.length) })} tone={filtered().length === 0 ? "destructive" : "secondary"} />
          <If when={search().trim().length > 0}>
            <Btn kind="ghost" size="sm" icon="x" label={t("preview.panel.clear")} onPress={() => search.set("")} />
          </If>
        </View>

        <View style={{ flexDirection: narrow() ? "column" : "row", alignItems: "flex-start", gap: 14 }}>
          {narrow() ? (
            <View style={{ width: "100%" }}>
              <Picker
                vertical
                testID="preview-component-picker"
                label={t("preview.panel.component")}
                value={entry().id}
                valueLabel={t(entry().nameKey)}
                items={entryItems()}
                onChange={selectEntry}
                empty={<Text style={{ paddingVertical: 16, textAlign: "center", fontSize: 12.5, color: token("muted-foreground") }}>{t("preview.panel.noMatches")}</Text>}
              />
            </View>
          ) : (
            <Panel style={{ width: 250, padding: 8, gap: 2 }}>
              <Scroll style={{ maxHeight: 540 }}>
                <View style={{ gap: 2, paddingBottom: 2 }}>
                  <Each of={groupEntries(filtered())}>
                    {(group) => (
                      <View style={{ gap: 2, paddingTop: 6 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8, paddingBottom: 3 }}>
                          <Text style={{ flex: 1, fontSize: 10, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>{t(group().labelKey).toUpperCase()}</Text>
                          <Text style={{ fontSize: 10, color: token("muted-foreground") }}>{group().entries.length}</Text>
                        </View>
                        <Each of={group().entries}>
                          {(item) => <EntryRow entry={item()} active={entry().id === item().id} onPress={() => selectEntry(item().id)} />}
                        </Each>
                      </View>
                    )}
                  </Each>
                  <If when={filtered().length === 0}>
                    <View style={{ gap: 6, alignItems: "center", paddingVertical: 24 }}>
                      <Icon name="search" size={16} tint={token("muted-foreground")} />
                      <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{t("preview.panel.noMatchesFor", { query: search().trim() })}</Text>
                      <Btn kind="ghost" size="sm" label={t("preview.panel.clearSearch")} onPress={() => search.set("")} />
                    </View>
                  </If>
                </View>
              </Scroll>
            </Panel>
          )}

          <View style={{ flex: 1, width: narrow() ? "100%" : undefined, gap: 14 }}>
            <View style={{ flexDirection: compact() ? "column" : "row", gap: 10, flexWrap: "wrap" }}>
              <Picker
                vertical={compact()}
                testID="preview-variant-picker"
                label={t("preview.panel.variant")}
                value={currentVariant()?.id ?? null}
                valueLabel={variantLabel()}
                items={variantItems()}
                onChange={(value) => {
                  touched = true;
                  variantId.set(value);
                }}
              />
              <Picker
                vertical={compact()}
                testID="preview-state-picker"
                label={t("preview.panel.state")}
                value={state()}
                valueLabel={isSupported(entry(), state()) ? state() : `${state()} · ${t("preview.panel.unsupported")}`}
                items={stateItems()}
                onChange={(value) => {
                  touched = true;
                  stateId.set(value as PreviewStateId);
                }}
              />
            </View>

            <Pane style={{ padding: 0, overflow: "hidden" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 10, flexWrap: "wrap" }}>
                <Icon name={CATEGORY_ICONS[entry().category]} size={15} tint={token("foreground")} />
                <Text style={{ fontSize: 14, fontWeight: "600", color: token("card-foreground") }}>{t(entry().nameKey)}</Text>
                <Chip label={t(PREVIEW_CATEGORY_KEYS[entry().category])} tone="outline" />
                <View style={{ flex: 1 }} />
                <Chip label={`${variantLabel()} · ${state()}`} tone={isSupported(entry(), state()) ? "secondary" : "outline"} />
              </View>
              <Divider />
              <View style={{ padding: 18, minHeight: 220, alignItems: "center", justifyContent: "center" }}>
                <View style={{ ...well(), width: "100%", minHeight: 170, ...corners(10), padding: 24, alignItems: "center", justifyContent: "center" }} testID="preview-bay">
                  {isSupported(entry(), state()) ? (
                    <Each of={[`${entry().id}:${currentVariant()?.id ?? ""}:${state()}`]}>{(scenario) => <Specimen />}</Each>
                  ) : (
                    <View style={{ gap: 8, maxWidth: 520, alignItems: "center" }}>
                      <Icon name="circle-x" size={20} tint={token("status-interrupted")} />
                      <Text style={{ fontSize: 14, fontWeight: "600", color: token("foreground") }}>{t("preview.panel.unsupportedTitle")}</Text>
                      <Text style={{ fontSize: 12.5, lineHeight: 19, textAlign: "center", color: token("muted-foreground") }}>{supportNote()}</Text>
                      <Text style={{ fontSize: 11, color: token("muted-foreground") }}>
                        {t("preview.panel.unsupportedDetail", { name: t(entry().nameKey), state: state() })}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </Pane>

            <Panel style={{ padding: 14, gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t("preview.panel.metadata")}</Text>
                <Chip label={entry().id} tone="outline" />
                <Chip label={t("preview.panel.statesDeclared", { count: String(entry().states.length) })} tone="secondary" />
                <View style={{ flex: 1 }} />
                <Text style={{ fontFamily: "monospace", fontSize: 10.5, color: token("muted-foreground") }}>
                  {entry().id}:{currentVariant()?.id ?? "—"}:{state()}
                </Text>
              </View>
              <Divider />
              <MetaRow label={t("preview.panel.source")} value={entry().source} mono />
              <MetaRow label={t("preview.panel.renderedBy")} value={t(entry().renderedByKey)} />
              <MetaRow label={t("preview.panel.summary")} value={t(entry().summaryKey)} />
              <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
                <Text style={{ width: 92, fontSize: 11, fontWeight: "600", letterSpacing: 0.3, color: token("muted-foreground") }}>{t("preview.panel.tags")}</Text>
                <View style={{ flex: 1, flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                  <Each of={[...entry().tags]}>{(tag) => <Chip label={tag()} tone="outline" />}</Each>
                </View>
              </View>
              <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
                <Text style={{ width: 92, fontSize: 11, fontWeight: "600", letterSpacing: 0.3, color: token("muted-foreground") }}>{t("catalog.panel.covers")}</Text>
                <View style={{ flex: 1, flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                  <Each of={[...entry().covers]}>{(name) => <Chip label={name()} tone="secondary" />}</Each>
                </View>
              </View>
              <Divider />
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                <Icon name={isSupported(entry(), state()) ? "circle-check" : "circle-x"} size={13} tint={isSupported(entry(), state()) ? token("success") : token("status-interrupted")} />
                <Text style={{ flex: 1, fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>
                  {isSupported(entry(), state()) ? t("preview.panel.declaredLive", { state: state() }) : supportNote()}
                </Text>
              </View>
              <If when={entry().notesKey}>
                <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{entry().notesKey ? t(entry().notesKey as TranslationKey) : ""}</Text>
              </If>
              <If when={entry().runtimeNoteKey}>
                <View style={{ ...well(), ...corners(9), padding: 10, flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                  <Icon name="info" size={13} tint={toneInk("brand")} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: "600", color: token("foreground") }}>{t("preview.panel.runtimeNote")}</Text>
                    <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{entry().runtimeNoteKey ? t(entry().runtimeNoteKey as TranslationKey) : ""}</Text>
                  </View>
                </View>
              </If>
            </Panel>
          </View>
        </View>
      </View>
    </View>
  );
}
