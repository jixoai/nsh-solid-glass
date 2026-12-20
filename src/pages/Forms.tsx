// solid-glass-lint-ignore standard-select — this gallery demonstrates the headless base Select/Combobox custom-trigger props.
import { cleanup, type JSX, signal, Text, token, View, type ViewStyle } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import {
  Avatar,
  AvatarGroup,
  Calendar,
  type CalendarEntry,
  ColorArea,
  ColorEyeDropper,
  ColorField,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  Combobox,
  DatePicker,
  type DatePickerValue,
  Input,
  Select,
  TimeField,
} from "nsh/base";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Demo, Divider, Dot, Pane, Panel, Section } from "../sg/ui";
import { GlassCheckbox, GlassRadio, GlassRadioGroup, glassFieldStyle } from "../sg/controls";
import { control, corners, field, hovered, pane, popover } from "../sg/materials";
import { concentric, MOTION, motion, POPUP_EXIT, POPUP_START, popupMotion } from "../sg/motion";
import { containerQuery } from "../sg/container";

type Channel = "stable" | "beta" | "nightly";
type SourceKind = "catalog" | "git" | "mirror";
type TestState = "idle" | "testing" | "ok";
type Saved = { name: string; feed: string; channel: Channel; kind: SourceKind; verify: boolean; pin: boolean };

/** Translate with percent parameters; the keys and their names are checked by nsh. */
const tr = (key: TranslationKey, params?: Record<string, string | number>) => t(key, (params ?? {}) as never);

const channels: [Channel, TranslationKey, TranslationKey][] = [
  ["stable", "forms.addSource.channelStable", "forms.addSource.channelStableDetail"],
  ["beta", "forms.addSource.channelBeta", "forms.addSource.channelBetaDetail"],
  ["nightly", "forms.addSource.channelNightly", "forms.addSource.channelNightlyDetail"],
];

const sourceKinds: [SourceKind, TranslationKey, TranslationKey, IconName][] = [
  ["catalog", "forms.addSource.kindCatalog", "forms.addSource.kindCatalogDetail", "list"],
  ["git", "forms.addSource.kindGit", "forms.addSource.kindGitDetail", "code"],
  ["mirror", "forms.addSource.kindMirror", "forms.addSource.kindMirrorDetail", "database"],
];

const channelRow = (value: Channel) => channels.find((row) => row[0] === value) ?? channels[0];
const channelLabel = (value: Channel) => t(channelRow(value)[1]);
const channelDetail = (value: Channel) => t(channelRow(value)[2]);

const kindRow = (value: SourceKind) => sourceKinds.find((row) => row[0] === value) ?? sourceKinds[0];
const kindLabel = (value: SourceKind) => t(kindRow(value)[1]);
const kindIcon = (value: SourceKind) => kindRow(value)[3];

/** Label, the control, and the error line under it — the field's whole frame. */
function Labeled(props: { label: string; hint?: string; error?: string; children?: JSX.Element }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 13, fontWeight: "500", color: token("foreground") }}>{props.label}</Text>
        <If when={props.hint}>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{props.hint}</Text>
        </If>
      </View>
      {props.children}
      <If when={props.error}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={{ width: 5, height: 5, ...corners(concentric(5, 2)), backgroundColor: token("destructive") }} />
          <Text style={{ fontSize: 12, color: token("destructive") }}>{props.error}</Text>
        </View>
      </If>
    </View>
  );
}

/**
 * The theme's field: a pane of clear glass with the light on its top edge.
 * Focus lights the outer line; an error replaces it with the destructive line.
 * (`GlassField` is the shared frame; this one keeps the masked token and the
 * blur hook the form needs.)
 */
function TextField(props: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: IconName;
  masked?: boolean;
  autoComplete?: "off";
  error?: string;
  trailing?: JSX.Element;
  onBlur?: () => void;
}) {
  const focused = signal(false);
  return (
    <View
      style={{
        ...glassFieldStyle({ focused: focused(), error: Boolean(props.error) }),
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        height: 36,
        paddingHorizontal: 12,
      }}
    >
      <If when={props.icon}>
        <Icon name={props.icon ?? "blocks"} size={15} tint={token("muted-foreground")} />
      </If>
      <Input
        value={props.value}
        onChange={({ value }) => props.onChange(value)}
        onFocus={() => focused.set(true)}
        onBlur={() => {
          focused.set(false);
          props.onBlur?.();
        }}
        masked={props.masked}
        autoComplete={props.autoComplete}
        placeholder={props.placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        style={{
          flex: 1,
          height: 34,
          fontSize: 14,
          color: token("foreground"),
          placeholderColor: token("muted-foreground"),
          caretColor: token("brand"),
          selectionColor: token("brand-muted"),
        }}
      />
      {props.trailing}
    </View>
  );
}

/**
 * Every row of a list: hover, the highlighted row, the chosen one and a press
 * live on the row's classes, so the runtime draws each row once and only the
 * state changes. `group` lets the row's content follow those states.
 */
const optionClass = "group rounded-[9px] border border-transparent transition-colors active:opacity-70 focus:bg-hover focus:border-border selected:bg-glass-state corner-squircle";

/** One row of a Select's or Combobox's list: a glyph, the title, a detail and the tick of the chosen row. */
function OptionRow(props: { title: string; detail?: string; icon?: IconName }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 9, paddingVertical: 8 }}>
      <If when={props.icon}>
        <Icon name={props.icon ?? "blocks"} size={15} tint={token("muted-foreground")} />
      </If>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ fontSize: 13.5, color: token("foreground") }}>{props.title}</Text>
        <If when={props.detail}>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{props.detail}</Text>
        </If>
      </View>
      <View class="opacity-0 transition-opacity group-selected:opacity-100">
        <Icon name="check" size={14} tint={token("foreground")} />
      </View>
    </View>
  );
}

/**
 * The control's own trigger: the field's frame, the current label and a
 * chevron. The popup is placed against it; open lights the outer line.
 */
function TriggerField(props: { label: string; icon: IconName; open: boolean; placeholder?: boolean; width?: number }) {
  return (
    <View
      hoverStyle={hovered()}
      style={{
        ...field(),
        ...(props.open ? { boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("focus-line")}, 0 1px 2px ${token("glass-contact")}` } : {}),
        ...motion(MOTION.base, MOTION.ease, "boxShadow, backgroundColor"),
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        height: 36,
        paddingHorizontal: 12,
        width: props.width,
      }}
    >
      <Icon name={props.icon} size={15} tint={token("muted-foreground")} />
      <Text style={{ flex: 1, numberOfLines: 1, fontSize: 14, color: props.placeholder ? token("muted-foreground") : token("foreground") }}>{props.label}</Text>
      <Icon name="chevron-down" size={14} tint={token("muted-foreground")} />
    </View>
  );
}

/** The months and weekdays as the date labels spell them. */
const monthKeys: TranslationKey[] = [
  "forms.month.jan",
  "forms.month.feb",
  "forms.month.mar",
  "forms.month.apr",
  "forms.month.may",
  "forms.month.jun",
  "forms.month.jul",
  "forms.month.aug",
  "forms.month.sep",
  "forms.month.oct",
  "forms.month.nov",
  "forms.month.dec",
];

const weekdayKeys: TranslationKey[] = ["forms.weekday.su", "forms.weekday.mo", "forms.weekday.tu", "forms.weekday.we", "forms.weekday.th", "forms.weekday.fr", "forms.weekday.sa"];

const monthLabel = (value: number) => t(monthKeys[value - 1] ?? monthKeys[0]);
const weekdayLabel = (value: number) => t(weekdayKeys[value] ?? weekdayKeys[0]);

const dayPart = (value: string) => value.split("T")[0];

const shortDate = (value: string) => {
  const [year, month, day] = dayPart(value).split("-").map(Number);
  return tr("forms.date.short", { month: monthLabel(month), day, year });
};

const shortDay = (value: string) => {
  const [, month, day] = dayPart(value).split("-").map(Number);
  return tr("forms.date.shortDay", { month: monthLabel(month), day });
};

const rangeLabel = (value: DatePickerValue) => {
  if (!Array.isArray(value)) return value ? shortDate(value) : "";
  const [start, end] = value;
  if (!start && !end) return "";
  if (start && end) return `${shortDay(start)} – ${shortDay(end)}`;
  return `${shortDay((start ?? end)!)} – …`;
};

/**
 * A calendar item drawn by the app, its states carried by the item's classes
 * (`group-selected:`, `group-data-today:`, the range band's `group-data-range-*:`
 * and the keyboard's `group-focus:`). The cells give the grid its 210pt width.
 */
function CalendarCell(props: { item: CalendarEntry }) {
  const kind = props.item.kind;
  if (kind === "previous" || kind === "next") {
    return (
      <View style={{ width: 28, height: 28, alignItems: "center", justifyContent: "center" }}>
        <View style={{ transform: [{ rotate: kind === "previous" ? "180deg" : "0deg" }] }}>
          <Icon name="chevron-left" size={14} tint={token("muted-foreground")} />
        </View>
      </View>
    );
  }
  if (kind === "monthToggle" || kind === "yearToggle") {
    return (
      <Text
        class="rounded-[6px] corner-squircle text-foreground transition-colors group-selected:bg-glass-state group-selected:text-foreground"
        style={{ width: kind === "monthToggle" ? 84 : 52, paddingHorizontal: 3, textAlign: kind === "monthToggle" ? "right" : "left", fontSize: 12.5, fontWeight: "600" }}
      >
        {kind === "monthToggle" ? monthLabel(props.item.value) : String(props.item.value)}
      </Text>
    );
  }
  if (kind === "weekday") {
    return <Text style={{ width: 30, paddingVertical: 4, textAlign: "center", fontSize: 10.5, fontWeight: "600", color: token("muted-foreground") }}>{weekdayLabel(props.item.value)}</Text>;
  }
  if (kind === "month" || kind === "year") {
    return (
      <View class="items-center justify-center rounded-[7px] transition-colors group-selected:bg-glass-state corner-squircle" style={{ width: kind === "month" ? 66 : 48, height: 30 }}>
        <Text class="text-foreground group-selected:text-foreground" style={{ fontSize: 12 }}>
          {kind === "month" ? monthLabel(props.item.value) : String(props.item.value)}
        </Text>
      </View>
    );
  }
  return (
    <View style={{ width: 30, height: 30, alignItems: "center", justifyContent: "center" }}>
      {/* The band of a complete range: it runs from an end's middle to the other's. */}
      <View
        class={
          "absolute inset-y-1 left-0 right-0 hidden group-data-range-middle:flex group-data-range-start:flex group-data-range-start:left-1/2 " +
          "group-data-range-end:flex group-data-range-end:right-1/2 group-data-range-start:group-data-range-end:hidden"
        }
        style={{ backgroundColor: token("brand-muted") }}
      />
      <View
        class={
          "items-center justify-center border-[1.5px] border-transparent transition-colors group-data-today:bg-glass-state group-selected:bg-glass-state " +
          "group-data-range-middle:bg-transparent group-focus:border-focus-line"
        }
        style={{ width: 26, height: 26, ...corners(13) }}
      >
        <Text class="text-foreground group-selected:text-foreground group-data-range-middle:text-foreground" style={{ fontSize: 12 }}>
          {String(props.item.value)}
        </Text>
      </View>
    </View>
  );
}

type Presence = "online" | "busy" | "away" | "offline";

const presenceOrder: Presence[] = ["online", "busy", "away", "offline"];
const presenceKey = (value: Presence): TranslationKey =>
  value === "online" ? "forms.presence.online" : value === "busy" ? "forms.presence.busy" : value === "away" ? "forms.presence.away" : "forms.presence.offline";
const presenceLabel = (value: Presence) => t(presenceKey(value));
const presenceColor = (value: Presence) =>
  value === "online" ? token("success") : value === "busy" ? token("destructive") : value === "away" ? token("status-interrupted") : token("muted-foreground");

const team: { nameKey: TranslationKey; shortKey: TranslationKey; role: TranslationKey }[] = [
  { nameKey: "forms.person.ada", shortKey: "forms.person.adaShort", role: "forms.person.adaRole" },
  { nameKey: "forms.person.grace", shortKey: "forms.person.graceShort", role: "forms.person.graceRole" },
  { nameKey: "forms.person.alan", shortKey: "forms.person.alanShort", role: "forms.person.alanRole" },
  { nameKey: "forms.person.katherine", shortKey: "forms.person.katherineShort", role: "forms.person.katherineRole" },
];

const reviewers: TranslationKey[] = [
  "forms.person.reviewerEdsger",
  "forms.person.reviewerBarbara",
  "forms.person.reviewerDonald",
  "forms.person.reviewerFrances",
  "forms.person.reviewerMargaret",
  "forms.person.reviewerClaude",
  "forms.person.reviewerRadia",
  "forms.person.reviewerKen",
];

/** The categories a Combobox offers: one value, its title, its detail and its glyph. */
const categories: [string, TranslationKey, TranslationKey, IconName][] = [
  ["catalog", "forms.more.categoryCatalog", "forms.more.categoryCatalogDetail", "list"],
  ["installer", "forms.more.categoryInstaller", "forms.more.categoryInstallerDetail", "download"],
  ["themes", "forms.more.categoryThemes", "forms.more.categoryThemesDetail", "palette"],
  ["icons", "forms.more.categoryIcons", "forms.more.categoryIconsDetail", "sparkles"],
  ["media", "forms.more.categoryMedia", "forms.more.categoryMediaDetail", "image"],
  ["editor", "forms.more.categoryEditor", "forms.more.categoryEditorDetail", "square-code"],
  ["tables", "forms.more.categoryTables", "forms.more.categoryTablesDetail", "table"],
  ["forms", "forms.more.categoryForms", "forms.more.categoryFormsDetail", "text-cursor-input"],
];

const categoryRow = (value: string) => categories.find((row) => row[0] === value) ?? categories[0];
const categoryTitle = (value: string) => t(categoryRow(value)[1]);
const categoryDetail = (value: string) => t(categoryRow(value)[2]);
const categoryIcon = (value: string) => categoryRow(value)[3];

export function FormsPage() {
  const q = containerQuery();
  const stacked = () => q.narrow(760);
  const compactFaces = () => q.narrow(420);
  const twoByTwo = () => q.narrow(330);
  const name = signal("");
  const feed = signal("");
  const secret = signal("");
  const reveal = signal(false);
  const channel = signal<Channel>("stable");
  const kind = signal<SourceKind>("catalog");
  const verify = signal(true);
  const pin = signal(false);
  const touched = signal({ name: false, feed: false });
  const pickerOpen = signal(false);
  const test = signal<TestState>("idle");
  const testMs = signal(0);
  const saved = signal<Saved | null>(null);

  // The specimens of "More inputs": every value lives in the app.
  const ring = signal<Channel>("stable");
  const ringOpen = signal(false);
  const picked = signal<string[]>(["catalog", "icons"]);
  const pickedOpen = signal(false);
  const ship = signal<DatePickerValue>("2026-11-17");
  const shipOpen = signal(false);
  const window = signal<DatePickerValue>(["2026-11-18", "2026-11-21"]);
  const windowOpen = signal(false);
  const startsAt = signal("09:30");
  const chosenDay = signal<string | null>("2026-11-12");
  const brand = signal("");
  const brandText = signal("");
  const presence = signal<Presence[]>(["online", "busy", "away", "offline"]);

  /** The palette is the theme's own roles, so the picker never invents a colour. */
  const palette = () => [
    { label: t("forms.more.paletteBrand"), color: token("brand") },
    { label: t("forms.more.paletteLink"), color: token("link") },
    { label: t("forms.more.paletteSuccess"), color: token("success") },
    { label: t("forms.more.paletteDone"), color: token("status-done") },
    { label: t("forms.more.paletteInterrupted"), color: token("status-interrupted") },
    { label: t("forms.more.paletteDestructive"), color: token("destructive") },
  ];

  const cyclePresence = (index: number) => {
    const next = presenceOrder[(presenceOrder.indexOf(presence()[index]) + 1) % presenceOrder.length];
    presence.set(presence().map((value, at) => (at === index ? next : value)));
  };

  const online = () => presence().filter((value) => value === "online").length;

  let timer: ReturnType<typeof setTimeout> | undefined;
  cleanup(() => clearTimeout(timer));

  const markTouched = (key: "name" | "feed") => () => touched.update((state) => ({ ...state, [key]: true }));

  const nameError = () => (touched().name && !name().trim() ? t("forms.addSource.nameError") : "");
  const feedError = () => {
    if (!touched().feed) return "";
    const value = feed().trim();
    if (!value) return t("forms.addSource.feedRequired");
    if (!value.startsWith("https://")) return t("forms.addSource.feedHttps");
    if (!/^https:\/\/[^\s/]+/.test(value)) return t("forms.addSource.feedHost");
    return "";
  };
  const urlOk = () => /^https:\/\/[^\s/]+/.test(feed().trim());
  const formOk = () => !saved() && !!name().trim() && urlOk();

  const rules: [TranslationKey, () => boolean][] = [
    ["forms.addSource.preview.ruleName", () => !!name().trim()],
    ["forms.addSource.preview.ruleHttps", () => feed().trim().startsWith("https://")],
    ["forms.addSource.preview.ruleHost", () => /^https:\/\/[^\s/]+/.test(feed().trim())],
  ];

  const edit = () => saved.set(null);

  const runTest = () => {
    if (!urlOk() || test() === "testing") return;
    test.set("testing");
    clearTimeout(timer);
    timer = setTimeout(() => {
      testMs.set(Math.round(90 + Math.random() * 140));
      test.set("ok");
    }, 900);
  };

  const testLabel = () => {
    if (test() === "testing") return t("forms.addSource.testingLabel");
    if (test() === "ok") return tr("forms.addSource.reachable", { ms: testMs() });
    if (!urlOk()) return t("forms.addSource.needFeed");
    return t("forms.addSource.notTested");
  };

  const submit = () => {
    touched.set({ name: true, feed: true });
    if (!formOk()) return;
    saved.set({ name: name().trim(), feed: feed().trim(), channel: channel(), kind: kind(), verify: verify(), pin: pin() });
  };

  const reset = () => {
    name.set("");
    feed.set("");
    secret.set("");
    reveal.set(false);
    channel.set("stable");
    kind.set("catalog");
    verify.set(true);
    pin.set(false);
    touched.set({ name: false, feed: false });
    pickerOpen.set(false);
    test.set("idle");
    saved.set(null);
  };

  const anatomy: { label: TranslationKey; style: ViewStyle; note: string }[] = [
    { label: "forms.anatomy.fill", style: { height: 30, ...corners(8), backgroundColor: token("field") }, note: "field() · translucent pane" },
    {
      label: "forms.anatomy.light",
      style: { height: 30, ...corners(8), backgroundColor: token("field"), boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("field-edge")}` },
      note: "inset 0 1px 0 field-rim",
    },
    {
      label: "forms.anatomy.focus",
      style: { height: 30, ...corners(8), backgroundColor: token("field"), boxShadow: `0 0 0 1px ${token("focus-line")}` },
      note: "0 0 0 1px focus-line",
    },
    {
      label: "forms.anatomy.error",
      style: { height: 30, ...corners(8), backgroundColor: token("field"), boxShadow: `0 0 0 1px ${token("destructive")}` },
      note: "0 0 0 1px destructive",
    },
  ];

  return (
    <View style={{ gap: 26 }} onLayout={q.onLayout}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("forms.title")}</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>{t("forms.intro")}</Text>
      </View>

      <Section title={t("forms.addSource.title")} detail={t("forms.addSource.detail")}>
        <View style={{ flexDirection: stacked() ? "column" : "row", gap: 14, alignItems: stacked() ? "stretch" : "flex-start" }}>
          <Pane style={{ flex: 1.45, minWidth: 0, padding: 20, gap: 14 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ ...control(), width: 30, height: 30, ...corners(concentric(11, 2)), alignItems: "center", justifyContent: "center" }}>
                <Icon name="globe" size={15} tint={token("foreground")} />
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{t("forms.addSource.newSource")}</Text>
                <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("forms.addSource.newSourceDetail")}</Text>
              </View>
              <If when={saved()} else={<Chip label={t("forms.addSource.live")} tone="outline" />}>
                <Chip label={t("forms.addSource.added")} tone="default" />
              </If>
            </View>

            <Labeled label={t("forms.addSource.name")} hint={t("forms.addSource.required")} error={nameError()}>
              <TextField
                value={name()}
                onChange={(value) => {
                  name.set(value);
                  edit();
                }}
                onBlur={markTouched("name")}
                placeholder={t("forms.addSource.namePlaceholder")}
                icon="blocks"
                error={nameError()}
              />
            </Labeled>

            <Labeled label={t("forms.addSource.feed")} hint={t("forms.addSource.feedHint")} error={feedError()}>
              <TextField
                value={feed()}
                onChange={(value) => {
                  feed.set(value);
                  test.set("idle");
                  edit();
                }}
                onBlur={markTouched("feed")}
                placeholder="https://registry.acme.dev/index.json"
                icon="link"
                error={feedError()}
              />
            </Labeled>

            <Labeled label={t("forms.addSource.token")} hint={t("forms.addSource.tokenHint")}>
              <TextField
                value={secret()}
                onChange={(value) => secret.set(value)}
                placeholder={t("forms.addSource.tokenPlaceholder")}
                icon="lock"
                masked={!reveal()}
                autoComplete="off"
                trailing={<Btn kind="ghost" size="sm" label={reveal() ? t("forms.addSource.hide") : t("forms.addSource.show")} onPress={() => reveal.set(!reveal())} style={{ paddingHorizontal: 8, paddingVertical: 2 }} />}
              />
            </Labeled>

            <Divider />

            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ flex: 1, fontSize: 13, fontWeight: "500", color: token("foreground") }}>{t("forms.addSource.channel")}</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("forms.addSource.channelHint")}</Text>
              </View>
              <GlassRadioGroup accessibilityLabel={t("forms.addSource.channel")}>
                <Each of={channels}>
                  {(row) => (
                    <GlassRadio
                      checked={channel() === row()[0]}
                      onChange={() => {
                        channel.set(row()[0]);
                        edit();
                      }}
                      label={t(row()[1])}
                      detail={t(row()[2])}
                      current={
                        <If when={channel() === row()[0]}>
                          <Chip label={t("forms.addSource.current")} tone="default" />
                        </If>
                      }
                    />
                  )}
                </Each>
              </GlassRadioGroup>
            </View>

            <Labeled label={t("forms.addSource.sourceType")} hint={t("forms.addSource.sourceTypeHint")}>
              <View style={{ gap: 6 }}>
                <Select
                  items={sourceKinds.map(([value, titleKey]) => ({ value, title: t(titleKey) }))}
                  value={kind()}
                  open={pickerOpen()}
                  onOpenChange={({ open }) => pickerOpen.set(open)}
                  onChange={({ value }) => {
                    if (value) kind.set(value as SourceKind);
                    edit();
                  }}
                  accessibilityLabel={t("forms.addSource.sourceType")}
                  placement="bottom"
                  align="start"
                  offset={6}
                  popupStyle={{ ...popover(), ...popupMotion(), padding: 5, width: 312 }}
                  popupStartingStyle={POPUP_START}
                  popupEndingStyle={POPUP_EXIT}
                  itemClass={optionClass}
                  itemStyle={{ fontSize: 13.5, color: token("foreground") }}
                  renderItem={(item) => {
                    const row = sourceKinds.find(([value]) => value === item.value) ?? sourceKinds[0];
                    return <OptionRow title={t(row[1])} detail={t(row[2])} icon={row[3]} />;
                  }}
                  trigger={<TriggerField label={kindLabel(kind())} icon={kindIcon(kind())} open={pickerOpen()} />}
                />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                  <Chip label={t("forms.addSource.selectChip")} tone="outline" />
                  <Text style={{ flex: 1, minWidth: 0, fontSize: 11, color: token("muted-foreground") }}>{t("forms.addSource.selectNote")}</Text>
                </View>
              </View>
            </Labeled>

            <View style={{ gap: 0 }}>
              <GlassCheckbox
                first
                checked={verify()}
                label={t("forms.addSource.verify")}
                detail={t("forms.addSource.verifyDetail")}
                onChange={() => {
                  verify.set(!verify());
                  edit();
                }}
              />
              <GlassCheckbox
                checked={pin()}
                label={t("forms.addSource.pin")}
                detail={t("forms.addSource.pinDetail")}
                onChange={() => {
                  pin.set(!pin());
                  edit();
                }}
              />
            </View>

            <View style={{ ...field(), flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 10 }}>
              <Dot tone={test() === "ok" ? "ok" : test() === "testing" ? "busy" : "muted"} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: "500", color: token("foreground") }}>{t("forms.addSource.connection")}</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{testLabel()}</Text>
              </View>
              <If when={test() === "ok"}>
                <Chip label={t("forms.addSource.reachableChip")} tone="secondary" />
              </If>
              <Btn
                kind="secondary"
                size="sm"
                icon="refresh-cw"
                label={test() === "testing" ? t("forms.addSource.testing") : t("forms.addSource.test")}
                disabled={!urlOk() || test() === "testing"}
                onPress={runTest}
              />
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 2, flexWrap: "wrap" }}>
              <Btn kind="primary" icon={saved() ? "check" : "plus"} label={saved() ? t("forms.addSource.sourceAdded") : t("forms.addSource.addSource")} disabled={!formOk()} onPress={submit} />
              <Btn kind="ghost" label={t("forms.addSource.clear")} onPress={reset} />
              <View style={{ flex: 1 }} />
              <Text style={{ fontSize: 11.5, color: saved() ? token("success") : token("muted-foreground") }}>
                {saved() ? t("forms.addSource.addedStatus") : formOk() ? t("forms.addSource.ready") : t("forms.addSource.fillRequired")}
              </Text>
            </View>

            <If when={saved()}>
              {(s) => (
                <View style={{ ...pane(), padding: 14, gap: 10 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Icon name="circle-check" size={16} tint={token("success")} />
                    <Text style={{ flex: 1, fontSize: 14, fontWeight: "600", color: token("card-foreground") }}>{s().name}</Text>
                    <Chip label={t("forms.addSource.added")} tone="default" />
                  </View>
                  <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>
                    {s().feed} · {channelLabel(s().channel)} · {kindLabel(s().kind)}
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    <Chip label={s().verify ? t("forms.addSource.signatureVerified") : t("forms.addSource.signatureUnchecked")} tone={s().verify ? "secondary" : "outline"} />
                    <Chip label={s().pin ? t("forms.addSource.versionPinned") : t("forms.addSource.followsChannel")} tone="outline" />
                  </View>
                  <View style={{ flexDirection: "row" }}>
                    <Btn kind="ghost" size="sm" icon="plus" label={t("forms.addSource.addAnother")} onPress={reset} />
                  </View>
                </View>
              )}
            </If>
          </Pane>

          <Panel style={{ flex: 1, minWidth: 0, padding: 18, gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 15, fontWeight: "600", color: token("foreground") }}>{t("forms.addSource.preview.title")}</Text>
              <Chip label={saved() ? t("forms.addSource.added") : t("forms.addSource.preview.draft")} tone={saved() ? "default" : "secondary"} />
            </View>

            <View style={{ ...pane(), padding: 14, gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ ...control(), width: 34, height: 34, ...corners(concentric(11, 1)), alignItems: "center", justifyContent: "center" }}>
                  <Icon name={kindIcon(kind())} size={17} tint={token("foreground")} />
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ numberOfLines: 1, fontSize: 14, fontWeight: "600", color: token("card-foreground") }}>{name().trim() || t("forms.addSource.preview.untitled")}</Text>
                  <Text style={{ numberOfLines: 1, fontSize: 11.5, color: token("muted-foreground"), fontFamily: "monospace" }}>{feed().trim() || "https://…"}</Text>
                </View>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                <Chip label={channelLabel(channel())} tone="secondary" />
                <Chip label={kindLabel(kind())} tone="outline" />
                <If when={verify()}>
                  <Chip label={t("forms.addSource.preview.signed")} tone="outline" />
                </If>
                <If when={pin()}>
                  <Chip label={t("forms.addSource.preview.pinned")} tone="outline" />
                </If>
                <If when={secret().length > 0}>
                  <Chip label={t("forms.addSource.preview.tokenSet")} tone="default" />
                </If>
              </View>
            </View>

            <Divider />

            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: token("foreground") }}>{t("forms.addSource.preview.liveChecks")}</Text>
              <Each of={rules}>
                {(row) => (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                    <Icon name={row()[1]() ? "circle-check" : "circle-x"} size={13} tint={row()[1]() ? token("success") : token("muted-foreground")} />
                    <Text style={{ fontSize: 12, color: row()[1]() ? token("foreground") : token("muted-foreground") }}>{t(row()[0])}</Text>
                  </View>
                )}
              </Each>
            </View>

            <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{t("forms.addSource.preview.note")}</Text>
          </Panel>
        </View>
      </Section>

      <Section title={t("forms.anatomy.title")} detail={t("forms.anatomy.detail")}>
        <Demo title={t("forms.anatomy.demoTitle")} detail={t("forms.anatomy.demoDetail")}>
          <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
            <Each of={anatomy}>
              {(row) => (
                <View style={{ flexBasis: stacked() ? "46%" : "21%", flexGrow: 1, minWidth: stacked() ? 0 : 150, gap: 7 }}>
                  <View style={row().style} />
                  <Text style={{ fontSize: 12, fontWeight: "600", color: token("foreground") }}>{t(row().label)}</Text>
                  <Text style={{ fontFamily: "monospace", fontSize: 10.5, color: token("muted-foreground") }}>{row().note}</Text>
                </View>
              )}
            </Each>
          </View>
          <Divider />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Chip label={t("forms.anatomy.focusChip")} tone="outline" />
            <Text style={{ flex: 1, fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{t("forms.anatomy.note")}</Text>
          </View>
        </Demo>
      </Section>

      <Section title={t("forms.more.title")} detail={t("forms.more.detail")}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
          <Demo title={t("forms.more.selectTitle")} detail={t("forms.more.selectDetail")} right={<Chip label="Select" tone="outline" />} style={{ flexBasis: stacked() ? "100%" : 360, flexGrow: 1, minWidth: 0 }}>
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "500", color: token("foreground") }}>{t("forms.more.releaseChannel")}</Text>
                  <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("forms.more.releaseChannelHint")}</Text>
                </View>
                <Select
                  items={channels.map(([value, titleKey]) => ({ value, title: t(titleKey) }))}
                  value={ring()}
                  open={ringOpen()}
                  onOpenChange={({ open }) => ringOpen.set(open)}
                  onChange={({ value }) => {
                    if (value) ring.set(value as Channel);
                  }}
                  accessibilityLabel={t("forms.more.releaseChannelLabel")}
                  placement="bottom"
                  align="end"
                  offset={6}
                  popupStyle={{ ...popover(), ...popupMotion(), padding: 5, width: 262 }}
                  popupStartingStyle={POPUP_START}
                  popupEndingStyle={POPUP_EXIT}
                  itemClass={optionClass}
                  itemStyle={{ fontSize: 13.5, color: token("foreground") }}
                  renderItem={(item) => <OptionRow title={item.title} detail={channelDetail(item.value as Channel)} icon="layers" />}
                  trigger={<TriggerField label={channelLabel(ring())} icon="layers" open={ringOpen()} width={196} />}
                />
              </View>
              <View style={{ ...field(), flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10 }}>
                <Dot tone={ring() === "stable" ? "ok" : ring() === "beta" ? "busy" : "warn"} />
                <Text style={{ flex: 1, fontSize: 12, color: token("muted-foreground") }}>{channelDetail(ring())}</Text>
                <Chip label={channelLabel(ring())} tone="secondary" />
              </View>
            </View>
          </Demo>

          <Demo title={t("forms.more.comboboxTitle")} detail={t("forms.more.comboboxDetail")} right={<Chip label="Combobox" tone="outline" />} style={{ flexBasis: stacked() ? "100%" : 400, flexGrow: 1.2, minWidth: 0 }}>
            <View style={{ gap: 10 }}>
              <Combobox
                items={categories.map(([value, titleKey]) => ({ value, title: t(titleKey) }))}
                multiple
                value={picked()}
                open={pickedOpen()}
                onOpenChange={({ open }) => pickedOpen.set(open)}
                onChange={({ value }) => picked.set(value)}
                accessibilityLabel={t("forms.more.comboboxLabel")}
                placeholder={t("forms.more.searchCategories")}
                placement="bottom"
                align="start"
                offset={6}
                popupStyle={{ ...popover(), ...popupMotion(), padding: 5, width: 300 }}
                popupStartingStyle={POPUP_START}
                popupEndingStyle={POPUP_EXIT}
                itemClass={optionClass}
                itemStyle={{ fontSize: 13.5, color: token("foreground") }}
                renderItem={(item) => <OptionRow title={item.title} detail={categoryDetail(item.value)} icon={categoryIcon(item.value)} />}
                style={{ ...field(), flexDirection: "row", alignItems: "center", gap: 6, height: 38, paddingLeft: 10, paddingRight: 4 }}
                inputStyle={{ flex: 1, height: 34, fontSize: 13.5, color: token("foreground"), placeholderColor: token("muted-foreground") }}
                prefix={<Chip label={tr("forms.more.picked", { count: picked().length })} tone="secondary" />}
                triggerButton={
                  <View style={{ ...control(), width: 26, height: 26, ...corners(concentric(11, 3)), alignItems: "center", justifyContent: "center" }}>
                    <Icon name="chevron-down" size={13} tint={token("muted-foreground")} />
                  </View>
                }
                empty={<Text style={{ paddingVertical: 16, textAlign: "center", fontSize: 12.5, color: token("muted-foreground") }}>{t("forms.more.noMatch")}</Text>}
                footerStyle={{ marginTop: 6, paddingTop: 8, paddingHorizontal: 9, borderTopWidth: 1, borderTopColor: token("border") }}
                footer={<Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tr("forms.more.categoriesFooter", { picked: picked().length, total: categories.length })}</Text>}
              />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                <Each of={picked()}>{(value) => <Chip label={categoryTitle(value())} tone="outline" />}</Each>
                <If when={picked().length === 0}>
                  <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("forms.more.nonePicked")}</Text>
                </If>
              </View>
            </View>
          </Demo>
        </View>

        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
          <Demo title={t("forms.more.dateTitle")} detail={t("forms.more.dateDetail")} right={<Chip label="DatePicker" tone="outline" />} style={{ flexBasis: stacked() ? "100%" : 440, flexGrow: 1.4, minWidth: 0 }}>
            <View style={{ flexDirection: "row", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
              <View style={{ flexBasis: 200, flexGrow: 1, gap: 7 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={{ flex: 1, fontSize: 12.5, fontWeight: "500", color: token("foreground") }}>{t("forms.more.shipDate")}</Text>
                  <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("forms.more.weekdaysOnly")}</Text>
                </View>
                <DatePicker
                  value={ship()}
                  open={shipOpen()}
                  onOpenChange={({ open }) => shipOpen.set(open)}
                  onChange={({ value }) => ship.set(typeof value === "string" ? value : null)}
                  accessibilityLabel={t("forms.more.shipDateLabel")}
                  disabledMatcher={[0, 6]}
                  numberOfMonths={1}
                  placement="bottom"
                  align="start"
                  offset={6}
                  margin={8}
                  popupStyle={{ ...popover(), ...popupMotion(), padding: 8 }}
                  popupStartingStyle={POPUP_START}
                  popupEndingStyle={POPUP_EXIT}
                  calendarStyle={{ padding: 2 }}
                  headerStyle={{ paddingHorizontal: 2, marginBottom: 2 }}
                  bodyStyle={{ gap: 1 }}
                  itemClass="group rounded-[8px] transition-colors active:opacity-70 focus:bg-hover corner-squircle"
                  renderItem={(item) => <CalendarCell item={item} />}
                  trigger={<TriggerField label={typeof ship() === "string" ? shortDate(ship() as string) : t("forms.more.noDate")} icon="calendar-days" open={shipOpen()} placeholder={!ship()} width={200} />}
                />
                <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{ship() ? shortDay(ship() as string) : t("forms.more.nothingScheduled")}</Text>
              </View>
              <View style={{ flexBasis: 220, flexGrow: 1, gap: 7 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={{ flex: 1, fontSize: 12.5, fontWeight: "500", color: token("foreground") }}>{t("forms.more.planningWindow")}</Text>
                  <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("forms.more.range")}</Text>
                </View>
                <DatePicker
                  range
                  value={window()}
                  open={windowOpen()}
                  onOpenChange={({ open }) => windowOpen.set(open)}
                  onChange={({ value }) => window.set(value)}
                  accessibilityLabel={t("forms.more.planningWindowLabel")}
                  numberOfMonths={1}
                  placement="bottom"
                  align="start"
                  offset={6}
                  margin={8}
                  popupStyle={{ ...popover(), ...popupMotion(), padding: 8 }}
                  popupStartingStyle={POPUP_START}
                  popupEndingStyle={POPUP_EXIT}
                  calendarStyle={{ padding: 2 }}
                  headerStyle={{ paddingHorizontal: 2, marginBottom: 2 }}
                  bodyStyle={{ gap: 1 }}
                  itemClass="group rounded-[8px] transition-colors active:opacity-70 focus:bg-hover corner-squircle"
                  renderItem={(item) => <CalendarCell item={item} />}
                  trigger={<TriggerField label={rangeLabel(window()) || t("forms.more.pickRange")} icon="calendar-days" open={windowOpen()} placeholder={!rangeLabel(window())} width={220} />}
                />
                <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{rangeLabel(window()) || t("forms.more.rangeHint")}</Text>
              </View>
            </View>
            <Divider />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
              <Chip label={ship() ? shortDate(ship() as string) : t("forms.more.noDate")} tone={ship() ? "secondary" : "outline"} />
              <Chip label={rangeLabel(window()) || t("forms.more.noRange")} tone={rangeLabel(window()) ? "secondary" : "outline"} />
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{t("forms.more.weekendsNote")}</Text>
            </View>
          </Demo>

          <Demo title={t("forms.more.timeTitle")} detail={t("forms.more.timeDetail")} right={<Chip label="TimeField" tone="outline" />} style={{ flexBasis: stacked() ? "100%" : 300, flexGrow: 1, minWidth: 0 }}>
            <View style={{ gap: 10 }}>
              <View style={{ ...field(), flexDirection: "row", alignItems: "center", gap: 10, height: 40, paddingHorizontal: 12 }}>
                <Icon name="clock" size={15} tint={token("muted-foreground")} />
                <TimeField
                  value={startsAt()}
                  onChange={({ value }) => startsAt.set(value)}
                  precision="minute"
                  hourCycle="h23"
                  accessibilityLabel={t("forms.more.startTime")}
                  style={{ flexDirection: "row", alignItems: "center" }}
                  segmentClass="group rounded-[5px] transition-colors active:opacity-70 focus:bg-brand-muted corner-squircle"
                  segmentStyle={{ fontSize: 14, color: token("foreground"), paddingHorizontal: 4, paddingVertical: 3 }}
                  separatorStyle={{ fontSize: 14, color: token("muted-foreground") }}
                />
                <View style={{ flex: 1 }} />
                <Chip label={startsAt()} tone="secondary" />
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                <Icon name="info" size={13} tint={token("muted-foreground")} />
                <Text style={{ flex: 1, minWidth: 0, fontSize: 11.5, color: token("muted-foreground") }}>{t("forms.more.timeNote")}</Text>
              </View>
            </View>
          </Demo>
        </View>

        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
          <Demo title={t("forms.more.calendarTitle")} detail={t("forms.more.calendarDetail")} right={<Chip label="Calendar" tone="outline" />} style={{ flexBasis: stacked() ? "100%" : 300, flexGrow: 1, minWidth: 0 }}>
            <View style={{ gap: 10 }}>
              <Calendar
                value={chosenDay()}
                onChange={({ value }) => chosenDay.set(typeof value === "string" ? value : null)}
                firstDayOfWeek={1}
                headerStyle={{ paddingHorizontal: 2, marginBottom: 2 }}
                bodyStyle={{ gap: 1 }}
                itemClass="group rounded-[8px] transition-colors active:opacity-70 focus:bg-hover corner-squircle"
                renderItem={(item) => <CalendarCell item={item} />}
              />
              <Divider />
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Icon name="calendar-days" size={14} tint={token("muted-foreground")} />
                <Text style={{ flex: 1, fontSize: 12, color: token("foreground") }}>{chosenDay() ? shortDate(chosenDay()!) : t("forms.more.noDay")}</Text>
                <Chip label="ISO" tone="outline" />
              </View>
            </View>
          </Demo>

          <Demo title={t("forms.more.colorTitle")} detail={t("forms.more.colorDetail")} right={<Chip label="ColorPicker" tone="outline" />} style={{ flexBasis: stacked() ? "100%" : 480, flexGrow: 1.5, minWidth: 0 }}>
            <View style={{ flexDirection: "row", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
              <ColorPicker
                value={brand() || token("brand")}
                format="hex"
                onChange={({ value, formatted }) => {
                  brand.set(value);
                  brandText.set(formatted);
                }}
                style={{ flexBasis: stacked() ? "100%" : 280, flexGrow: 1, minWidth: 0, gap: 10 }}
              >
                <ColorArea
                  accessibilityLabel={t("forms.more.areaLabel")}
                  style={{ height: 120 }}
                  panelClass="rounded-[10px] corner-squircle"
                  panelStyle={{ ...corners(10), boxShadow: `inset 0 0 0 1px ${token("field-edge")}` }}
                  thumbClass="w-[18px] h-[18px] rounded-full border-2 corner-squircle"
                  thumbStyle={{ borderColor: token("knob"), boxShadow: `0 1px 3px ${token("glass-shade")}` }}
                  fillThumb
                />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <ColorSwatch
                    accessibilityLabel={t("forms.more.swatchLabel")}
                    class="transition-transform active:scale-95"
                    style={{ width: 30, height: 30, ...corners(8), borderWidth: 1, borderColor: token("border"), ...motion(MOTION.base, MOTION.ease, "borderColor, transform") }}
                  />
                  <View style={{ flex: 1, gap: 6 }}>
                    <ColorSlider
                      colorSpace="hsb"
                      channel="hue"
                      accessibilityLabel={t("forms.more.hue")}
                      class="h-6 justify-center px-2"
                      style={{ flex: 1 }}
                      trackClass="h-3 rounded-full corner-squircle"
                      thumbClass="w-4 h-4 rounded-full border-2 corner-squircle"
                      thumbStyle={{ borderColor: token("knob"), boxShadow: `0 1px 3px ${token("glass-shade")}` }}
                      fillThumb
                    />
                    <ColorSlider
                      channel="alpha"
                      accessibilityLabel={t("forms.more.alpha")}
                      class="h-6 justify-center px-2"
                      style={{ flex: 1 }}
                      trackClass="h-3 rounded-full corner-squircle"
                      thumbClass="w-4 h-4 rounded-full border-2 corner-squircle"
                      thumbStyle={{ borderColor: token("knob"), boxShadow: `0 1px 3px ${token("glass-shade")}` }}
                      checkerboardColor={token("border")}
                      fillThumb
                    />
                  </View>
                </View>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <ColorField
                      accessibilityLabel={t("forms.more.colorValueLabel")}
                      placeholder={t("forms.more.colorPlaceholder")}
                      class="text-[13px] font-mono text-foreground placeholder:text-muted-foreground"
                      style={{
                        ...field(),
                        height: 34,
                        paddingHorizontal: 10,
                      }}
                    />
                  </View>
                  <ColorEyeDropper
                    accessibilityLabel={t("forms.more.eyedropperLabel")}
                    hoverStyle={hovered()}
                    style={{ ...field(), ...motion(MOTION.base, MOTION.ease, "opacity, boxShadow"), width: 34, height: 34, alignItems: "center", justifyContent: "center" }}
                  >
                    <Icon name="palette" size={15} tint={token("foreground")} />
                  </ColorEyeDropper>
                </View>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  <Each of={palette()}>
                    {(item) => (
                      <ColorSwatch
                        color={item().color}
                        accessibilityLabel={item().label}
                        class="transition-transform active:scale-95"
                        style={{ width: 24, height: 24, ...corners(6), borderWidth: 1, borderColor: token("border"), ...motion(MOTION.base, MOTION.ease, "borderColor, transform") }}
                        selectedStyle={{ borderWidth: 2, borderColor: token("foreground") }}
                      />
                    )}
                  </Each>
                </View>
              </ColorPicker>
              <View style={{ flexBasis: stacked() ? "100%" : 160, flexGrow: 1, minWidth: 0, gap: 8 }}>
                <View style={{ ...pane(), padding: 12, gap: 8 }}>
                  <View
                    style={{
                      height: 52,
                      ...corners(concentric(14, 4)),
                      backgroundColor: brand() || token("brand"),
                      boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("glass-inner")}, 0 0 0 1px ${token("glass-edge")}`,
                      ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
                    }}
                  />
                  <Text style={{ fontFamily: "monospace", fontSize: 11, color: token("foreground") }}>{brand() ? brandText() || brand() : t("forms.more.themeBrand")}</Text>
                  <Text style={{ fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>{t("forms.more.colorNote")}</Text>
                </View>
                <Chip label={brand() ? t("forms.more.custom") : t("forms.more.themeRole")} tone={brand() ? "default" : "outline"} />
              </View>
            </View>
          </Demo>
        </View>

        <Demo title={t("forms.more.avatarTitle")} detail={t("forms.more.avatarDetail")} right={<Chip label={t("forms.more.avatarLabel")} tone="outline" />}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <View
              style={{
                flexDirection: "row",
                gap: 12,
                flexWrap: "wrap",
                width: compactFaces() ? "100%" : undefined,
                minWidth: 0,
                justifyContent: twoByTwo() ? "space-between" : "flex-start",
              }}
            >
              <Each of={team}>
                {(person, index) => (
                  <View testID={`forms-team-${index()}`} style={{ alignItems: "center", gap: 6, width: twoByTwo() ? "47%" : compactFaces() ? 60 : 72 }}>
                    <View
                      role="button"
                      accessibilityLabel={tr("forms.person.status", { name: t(person().nameKey), status: presenceLabel(presence()[index()]) })}
                      hoverStyle={{ opacity: 0.86 }}
                      activeStyle={{ opacity: 0.7 }}
                      onPress={() => cyclePresence(index())}
                      style={{ ...motion(MOTION.fast, MOTION.ease, "opacity") }}
                    >
                      <Avatar
                        name={t(person().nameKey)}
                        style={{ width: 44, height: 44, ...corners(22) }}
                        fallbackClass="rounded-full overflow-hidden items-center justify-center font-semibold text-[15px] text-foreground corner-squircle"
                        fallbackStyle={{ backgroundColor: token("glass-control"), borderWidth: 1, borderColor: token("field-edge") }}
                      >
                        <View
                          style={{
                            position: "absolute",
                            right: -1,
                            bottom: -1,
                            width: 12,
                            height: 12,
                            ...corners(6),
                            borderWidth: 2,
                            borderColor: token("card"),
                            backgroundColor: presenceColor(presence()[index()]),
                            ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
                          }}
                        />
                      </Avatar>
                    </View>
                    <Text style={{ numberOfLines: 1, fontSize: 11, color: token("muted-foreground") }}>{t(person().shortKey)}</Text>
                  </View>
                )}
              </Each>
            </View>
            <If when={!compactFaces()}>
              <View style={{ width: 1, height: 54, backgroundColor: token("border") }} />
            </If>
            <View style={{ flexBasis: compactFaces() ? "100%" : 260, flexGrow: 1, minWidth: 0, gap: 8 }}>
              <AvatarGroup
                limit={3}
                total={9}
                accessibilityLabel={t("forms.more.reviewersNine")}
                class="flex-row items-center"
                overflowClass="items-center justify-center rounded-full corner-squircle"
                overflowStyle={{ width: 30, height: 30, marginLeft: -8, borderWidth: 2, borderColor: token("card"), backgroundColor: token("glass-control") }}
                overflowAccessibilityLabel={t("forms.more.reviewersMore")}
                overflow={<Text style={{ fontSize: 10, fontWeight: "600", color: token("muted-foreground") }}>+6</Text>}
              >
                <Each of={reviewers}>
                  {(key, index) => (
                    <View style={{ marginLeft: index() === 0 ? 0 : -8 }}>
                      <Avatar
                        name={t(key())}
                        style={{ width: 30, height: 30, ...corners(15) }}
                        fallbackClass="rounded-full overflow-hidden items-center justify-center font-semibold text-[11px] text-foreground corner-squircle"
                        fallbackStyle={{ backgroundColor: token("glass-control"), borderWidth: 1, borderColor: token("field-edge") }}
                      />
                    </View>
                  )}
                </Each>
              </AvatarGroup>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                <Dot tone="ok" />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ flex: 1, minWidth: 0, fontSize: 11.5, color: token("muted-foreground") }}>{tr("forms.more.online", { online: online() })}</Text>
                </View>
              </View>
              <Text style={{ fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>{t("forms.more.initialsNote")}</Text>
            </View>
          </View>
        </Demo>
      </Section>
    </View>
  );
}
