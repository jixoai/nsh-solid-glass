import { cleanup, type JSX, signal, Text, token, View, type ViewStyle } from "nsh";
import {
  Avatar,
  AvatarGroup,
  Calendar,
  type CalendarEntry,
  Checkbox,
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
  Radio,
  RadioGroup,
  Select,
  TimeField,
} from "nsh/base";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Demo, Divider, Dot, Pane, Panel, Section } from "../sg/ui";
import { control, corners, field, hovered, ink, pane, popover, selected } from "../sg/materials";

type Channel = "stable" | "beta" | "nightly";
type SourceKind = "catalog" | "git" | "mirror";
type TestState = "idle" | "testing" | "ok";
type Saved = { name: string; feed: string; channel: Channel; kind: SourceKind; verify: boolean; pin: boolean };

const channels: [Channel, string, string][] = [
  ["stable", "Stable", "Signed releases; what most fleets follow"],
  ["beta", "Beta", "Early builds, checked before stable"],
  ["nightly", "Nightly", "Built from main every night, unsigned"],
];

const sourceKinds: [SourceKind, string, string, IconName][] = [
  ["catalog", "Catalog feed", "A signed JSON index of components", "list"],
  ["git", "Git repository", "Built from source at each release", "code"],
  ["mirror", "Static mirror", "Re-hosted tarballs, no index", "database"],
];

const channelLabel = (value: Channel) => (channels.find((row) => row[0] === value) ?? channels[0])[1];
const kindLabel = (value: SourceKind) => (sourceKinds.find((row) => row[0] === value) ?? sourceKinds[0])[1];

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
          <View style={{ width: 5, height: 5, ...corners(3), backgroundColor: token("destructive") }} />
          <Text style={{ fontSize: 12, color: token("destructive") }}>{props.error}</Text>
        </View>
      </If>
    </View>
  );
}

/**
 * The theme's field: a pane of clear glass with the light on its top edge.
 * Focus lights the outer line; an error replaces it with the destructive line.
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
  const edge = () => {
    const light = `inset 0 1px 0 ${token("field-rim")}`;
    if (props.error) return `${light}, 0 0 0 1px ${token("destructive")}, 0 1px 2px ${token("glass-contact")}`;
    if (focused()) return `${light}, 0 0 0 1px ${token("focus-line")}, 0 1px 2px ${token("glass-contact")}`;
    return `${light}, 0 0 0 1px ${token("field-edge")}, 0 1px 2px ${token("glass-contact")}`;
  };
  return (
    <View
      style={{
        ...field(),
        boxShadow: edge(),
        transitionProperty: "box-shadow",
        transitionDuration: 150,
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

/** A checkbox with the theme's ink tile and a two-line label. */
function Check(props: { checked: boolean; label: string; detail?: string; onPress: () => void }) {
  return (
    <Checkbox
      checked={props.checked}
      onChange={() => props.onPress()}
      accessibilityLabel={props.label}
      style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 }}
      indicatorStyle={{ ...(props.checked ? ink() : field()), width: 17, height: 17, ...corners(4), alignItems: "center", justifyContent: "center" }}
      indicator={props.checked ? <Icon name="check" size={11} tint={token("primary-foreground")} stroke={3} /> : <View />}
    >
      <View style={{ flex: 1, gap: 0 }}>
        <Text style={{ fontSize: 13.5, color: token("foreground") }}>{props.label}</Text>
        <If when={props.detail}>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{props.detail}</Text>
        </If>
      </View>
    </Checkbox>
  );
}

/**
 * Every row of a list: hover, the highlighted row, the chosen one and a press
 * live on the row's classes, so the runtime draws each row once and only the
 * state changes. `group` lets the row's content follow those states.
 */
const optionClass = "group rounded-[8px] border border-transparent active:opacity-70 focus:bg-hover focus:border-border selected:bg-glass-state corner-squircle";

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
      <View class="opacity-0 group-selected:opacity-100">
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
      <Icon name="arrow-down" size={14} tint={token("muted-foreground")} />
    </View>
  );
}

/** The months as the date labels spell them, and the helpers the date specimens share. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const dayPart = (value: string) => value.split("T")[0];

const shortDate = (value: string) => {
  const [year, month, day] = dayPart(value).split("-").map(Number);
  return `${MONTHS[month - 1] ?? ""} ${day}, ${year}`;
};

const shortDay = (value: string) => {
  const [, month, day] = dayPart(value).split("-").map(Number);
  return `${MONTHS[month - 1] ?? ""} ${day}`;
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
        class="text-foreground group-selected:text-brand"
        style={{ width: kind === "monthToggle" ? 84 : 52, paddingHorizontal: 3, textAlign: kind === "monthToggle" ? "right" : "left", fontSize: 12.5, fontWeight: "600" }}
      >
        {kind === "monthToggle" ? MONTHS[props.item.value - 1] : String(props.item.value)}
      </Text>
    );
  }
  if (kind === "weekday") {
    return <Text style={{ width: 30, paddingVertical: 4, textAlign: "center", fontSize: 10.5, fontWeight: "600", color: token("muted-foreground") }}>{WEEKDAYS[props.item.value]}</Text>;
  }
  if (kind === "month" || kind === "year") {
    return (
      <View class="items-center justify-center rounded-[7px] group-selected:bg-primary corner-squircle" style={{ width: kind === "month" ? 66 : 48, height: 30 }}>
        <Text class="text-foreground group-selected:text-primary-foreground" style={{ fontSize: 12 }}>
          {kind === "month" ? MONTHS[props.item.value - 1] : String(props.item.value)}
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
          "items-center justify-center border-[1.5px] border-transparent group-data-today:bg-glass-state group-selected:bg-primary " +
          "group-data-range-middle:bg-transparent group-focus:border-brand"
        }
        style={{ width: 26, height: 26, ...corners(13) }}
      >
        <Text class="text-foreground group-selected:text-primary-foreground group-data-range-middle:text-foreground" style={{ fontSize: 12 }}>
          {String(props.item.value)}
        </Text>
      </View>
    </View>
  );
}

type Presence = "online" | "busy" | "away" | "offline";

const presenceOrder: Presence[] = ["online", "busy", "away", "offline"];
const presenceColor = (value: Presence) =>
  value === "online" ? token("success") : value === "busy" ? token("destructive") : value === "away" ? token("status-interrupted") : token("muted-foreground");

const team: { name: string; short: string; role: string }[] = [
  { name: "Ada Lovelace", short: "Ada", role: "Design systems" },
  { name: "Grace Hopper", short: "Grace", role: "Compilers" },
  { name: "Alan Turing", short: "Alan", role: "Research" },
  { name: "Katherine Johnson", short: "Katherine", role: "Trajectories" },
];

const reviewers = ["Edsger Dijkstra", "Barbara Liskov", "Donald Knuth", "Frances Allen", "Margaret Hamilton", "Claude Shannon", "Radia Perlman", "Ken Thompson"];

/** The categories a Combobox offers: one value, its title, its detail and its glyph. */
const categories: [string, string, string, IconName][] = [
  ["catalog", "Catalog", "Feeds and installed components", "list"],
  ["installer", "Installer", "Versions, channels and downloads", "download"],
  ["themes", "Themes", "Colour tokens and materials", "palette"],
  ["icons", "Icons", "The Lucide set, single colour", "sparkles"],
  ["media", "Media", "Images, canvas and video", "image"],
  ["editor", "Editor", "Code, rich text and diffs", "square-code"],
  ["tables", "Tables", "Grids, sorting and selection", "table"],
  ["forms", "Forms", "Inputs, dates and choices", "text-cursor-input"],
];

const categoryTitle = (value: string) => (categories.find((row) => row[0] === value) ?? categories[0])[1];
const categoryDetail = (value: string) => (categories.find((row) => row[0] === value) ?? categories[0])[2];
const categoryIcon = (value: string) => (categories.find((row) => row[0] === value) ?? categories[0])[3];
const channelDetail = (value: Channel) => (channels.find((row) => row[0] === value) ?? channels[0])[2];

export function FormsPage() {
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
    { label: "Brand", color: token("brand") },
    { label: "Link", color: token("link") },
    { label: "Success", color: token("success") },
    { label: "Done", color: token("status-done") },
    { label: "Interrupted", color: token("status-interrupted") },
    { label: "Destructive", color: token("destructive") },
  ];

  const cyclePresence = (index: number) => {
    const next = presenceOrder[(presenceOrder.indexOf(presence()[index]) + 1) % presenceOrder.length];
    presence.set(presence().map((value, at) => (at === index ? next : value)));
  };

  const online = () => presence().filter((value) => value === "online").length;

  let timer: ReturnType<typeof setTimeout> | undefined;
  cleanup(() => clearTimeout(timer));

  const markTouched = (key: "name" | "feed") => () => touched.update((state) => ({ ...state, [key]: true }));

  const nameError = () => (touched().name && !name().trim() ? "Give the source a name" : "");
  const feedError = () => {
    if (!touched().feed) return "";
    const value = feed().trim();
    if (!value) return "A feed URL is required";
    if (!value.startsWith("https://")) return "The feed URL must start with https://";
    if (!/^https:\/\/[^\s/]+/.test(value)) return "Add a host after https://";
    return "";
  };
  const urlOk = () => /^https:\/\/[^\s/]+/.test(feed().trim());
  const formOk = () => !saved() && !!name().trim() && urlOk();

  const rules: [string, () => boolean][] = [
    ["Name is filled in", () => !!name().trim()],
    ["Starts with https://", () => feed().trim().startsWith("https://")],
    ["Has a host after https://", () => /^https:\/\/[^\s/]+/.test(feed().trim())],
  ];

  const kindIcon = () => (sourceKinds.find((row) => row[0] === kind()) ?? sourceKinds[0])[3];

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
    if (test() === "testing") return "Resolving the feed over TLS…";
    if (test() === "ok") return `Reachable · responded in ${testMs()} ms`;
    if (!urlOk()) return "Add an https:// feed first";
    return "Not tested yet";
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

  const anatomy: { label: string; style: ViewStyle; note: string }[] = [
    { label: "Field fill", style: { height: 30, ...corners(8), backgroundColor: token("field") }, note: "field() · translucent pane" },
    {
      label: "Light top edge",
      style: { height: 30, ...corners(8), backgroundColor: token("field"), boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("field-edge")}` },
      note: "inset 0 1px 0 field-rim",
    },
    {
      label: "Focus line",
      style: { height: 30, ...corners(8), backgroundColor: token("field"), boxShadow: `0 0 0 1px ${token("focus-line")}` },
      note: "0 0 0 1px focus-line",
    },
    {
      label: "Error line",
      style: { height: 30, ...corners(8), backgroundColor: token("field"), boxShadow: `0 0 0 1px ${token("destructive")}` },
      note: "0 0 0 1px destructive",
    },
  ];

  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Forms</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>
          A real form: every value is state, every rule runs live, and each control below is the native one wearing Solid Glass.
        </Text>
      </View>

      <Section title="Add a component source" detail="Required fields with inline errors, a masked token, a live disclosure and a connection test.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
          <Pane style={{ flex: 1.45, padding: 20, gap: 14 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ ...control(), width: 30, height: 30, ...corners(9), alignItems: "center", justifyContent: "center" }}>
                <Icon name="globe" size={15} tint={token("foreground")} />
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>New source</Text>
                <Text style={{ fontSize: 12, color: token("muted-foreground") }}>Register a feed the app can install from.</Text>
              </View>
              <If when={saved()} else={<Chip label="live" tone="outline" />}>
                <Chip label="added" tone="default" />
              </If>
            </View>

            <Labeled label="Name" hint="Required" error={nameError()}>
              <TextField
                value={name()}
                onChange={(value) => {
                  name.set(value);
                  edit();
                }}
                onBlur={markTouched("name")}
                placeholder="Acme design system"
                icon="blocks"
                error={nameError()}
              />
            </Labeled>

            <Labeled label="Feed URL" hint="https:// only" error={feedError()}>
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

            <Labeled label="Token" hint="Optional · kept in the keychain">
              <TextField
                value={secret()}
                onChange={(value) => secret.set(value)}
                placeholder="Paste a read-only token"
                icon="lock"
                masked={!reveal()}
                autoComplete="off"
                trailing={<Btn kind="ghost" size="sm" label={reveal() ? "Hide" : "Show"} onPress={() => reveal.set(!reveal())} style={{ paddingHorizontal: 8, paddingVertical: 2 }} />}
              />
            </Labeled>

            <Divider />

            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ flex: 1, fontSize: 13, fontWeight: "500", color: token("foreground") }}>Channel</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>Which ring this source follows</Text>
              </View>
              <RadioGroup style={{ gap: 2 }}>
                <Each of={channels}>
                  {(row) => (
                    <Radio
                      checked={channel() === row()[0]}
                      onChange={() => {
                        channel.set(row()[0]);
                        edit();
                      }}
                      accessibilityLabel={row()[1]}
                      hoverStyle={channel() === row()[0] ? undefined : hovered()}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 10,
                        paddingHorizontal: 8,
                        paddingVertical: 7,
                        ...corners(9),
                        ...(channel() === row()[0] ? selected() : {}),
                      }}
                    >
                      <View style={{ ...(channel() === row()[0] ? ink() : field()), width: 17, height: 17, ...corners(999), alignItems: "center", justifyContent: "center" }}>
                        <If when={channel() === row()[0]}>
                          <View style={{ width: 6, height: 6, ...corners(3), backgroundColor: token("primary-foreground") }} />
                        </If>
                      </View>
                      <View style={{ flex: 1, gap: 0 }}>
                        <Text style={{ fontSize: 13.5, fontWeight: "500", color: token("foreground") }}>{row()[1]}</Text>
                        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{row()[2]}</Text>
                      </View>
                      <If when={channel() === row()[0]}>
                        <Chip label="current" tone="default" />
                      </If>
                    </Radio>
                  )}
                </Each>
              </RadioGroup>
            </View>

            <Labeled label="Source type" hint="How the feed is fetched">
              <View style={{ gap: 6 }}>
                <Select
                  items={sourceKinds.map(([value, title]) => ({ value, title }))}
                  value={kind()}
                  open={pickerOpen()}
                  onOpenChange={({ open }) => pickerOpen.set(open)}
                  onChange={({ value }) => {
                    if (value) kind.set(value as SourceKind);
                    edit();
                  }}
                  accessibilityLabel="Source type"
                  placement="bottom"
                  align="start"
                  offset={6}
                  popupStyle={{ ...popover(), padding: 5, width: 312 }}
                  itemClass={optionClass}
                  itemStyle={{ fontSize: 13.5, color: token("foreground") }}
                  renderItem={(item) => {
                    const row = sourceKinds.find(([value]) => value === item.value) ?? sourceKinds[0];
                    return <OptionRow title={row[1]} detail={row[2]} icon={row[3]} />;
                  }}
                  trigger={<TriggerField label={kindLabel(kind())} icon={kindIcon()} open={pickerOpen()} />}
                />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                  <Chip label="nsh/base Select" tone="outline" />
                  <Text style={{ fontSize: 11, color: token("muted-foreground") }}>A glass trigger and the thickest pane for its popup.</Text>
                </View>
              </View>
            </Labeled>

            <View style={{ gap: 0 }}>
              <Check
                checked={verify()}
                label="Verify signature"
                detail="Reject a feed whose manifest signature does not match"
                onPress={() => {
                  verify.set(!verify());
                  edit();
                }}
              />
              <Check
                checked={pin()}
                label="Pin this version"
                detail="Hold at the current release until it is unpinned"
                onPress={() => {
                  pin.set(!pin());
                  edit();
                }}
              />
            </View>

            <View style={{ ...field(), flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 10 }}>
              <Dot tone={test() === "ok" ? "ok" : test() === "testing" ? "busy" : "muted"} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: "500", color: token("foreground") }}>Connection</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{testLabel()}</Text>
              </View>
              <If when={test() === "ok"}>
                <Chip label="reachable" tone="secondary" />
              </If>
              <Btn
                kind="secondary"
                size="sm"
                icon="refresh-cw"
                label={test() === "testing" ? "Testing…" : "Test"}
                disabled={!urlOk() || test() === "testing"}
                onPress={runTest}
              />
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 2 }}>
              <Btn kind="primary" icon={saved() ? "check" : "plus"} label={saved() ? "Source added" : "Add source"} disabled={!formOk()} onPress={submit} />
              <Btn kind="ghost" label="Clear" onPress={reset} />
              <View style={{ flex: 1 }} />
              <Text style={{ fontSize: 11.5, color: saved() ? token("success") : token("muted-foreground") }}>
                {saved() ? "Added to this app" : formOk() ? "Ready to add" : "Fill the required fields"}
              </Text>
            </View>

            <If when={saved()}>
              {(s) => (
                <View style={{ ...pane(), padding: 14, gap: 10 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Icon name="circle-check" size={16} tint={token("success")} />
                    <Text style={{ flex: 1, fontSize: 14, fontWeight: "600", color: token("card-foreground") }}>{s().name}</Text>
                    <Chip label="added" tone="default" />
                  </View>
                  <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>
                    {s().feed} · {channelLabel(s().channel)} · {kindLabel(s().kind)}
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    <Chip label={s().verify ? "signature verified" : "signature not checked"} tone={s().verify ? "secondary" : "outline"} />
                    <Chip label={s().pin ? "version pinned" : "follows channel"} tone="outline" />
                  </View>
                  <View style={{ flexDirection: "row" }}>
                    <Btn kind="ghost" size="sm" icon="plus" label="Add another" onPress={reset} />
                  </View>
                </View>
              )}
            </If>
          </Pane>

          <Panel style={{ flex: 1, padding: 18, gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 15, fontWeight: "600", color: token("foreground") }}>Live preview</Text>
              <Chip label={saved() ? "added" : "draft"} tone={saved() ? "default" : "secondary"} />
            </View>

            <View style={{ ...pane(), padding: 14, gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ ...control(), width: 34, height: 34, ...corners(10), alignItems: "center", justifyContent: "center" }}>
                  <Icon name={kindIcon()} size={17} tint={token("foreground")} />
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ numberOfLines: 1, fontSize: 14, fontWeight: "600", color: token("card-foreground") }}>{name().trim() || "Untitled source"}</Text>
                  <Text style={{ numberOfLines: 1, fontSize: 11.5, color: token("muted-foreground"), fontFamily: "monospace" }}>{feed().trim() || "https://…"}</Text>
                </View>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                <Chip label={channelLabel(channel())} tone="secondary" />
                <Chip label={kindLabel(kind())} tone="outline" />
                <If when={verify()}>
                  <Chip label="signed" tone="outline" />
                </If>
                <If when={pin()}>
                  <Chip label="pinned" tone="outline" />
                </If>
                <If when={secret().length > 0}>
                  <Chip label="token set" tone="default" />
                </If>
              </View>
            </View>

            <Divider />

            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: token("foreground") }}>Live checks</Text>
              <Each of={rules}>
                {(row) => (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                    <Icon name={row()[1]() ? "circle-check" : "circle-x"} size={13} tint={row()[1]() ? token("success") : token("muted-foreground")} />
                    <Text style={{ fontSize: 12, color: row()[1]() ? token("foreground") : token("muted-foreground") }}>{row()[0]}</Text>
                  </View>
                )}
              </Each>
            </View>

            <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>
              Nothing is sent until “Add source”; the preview reads only local state.
            </Text>
          </Panel>
        </View>
      </Section>

      <Section title="Field anatomy" detail="Four lines and a fill: the face is a flat pane, the finish sits at the edge.">
        <Demo title="What makes a field" detail="Seen live on every input above: focus lights the outer line, an error replaces it.">
          <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
            <Each of={anatomy}>
              {(row) => (
                <View style={{ flexBasis: "21%", flexGrow: 1, minWidth: 150, gap: 7 }}>
                  <View style={row().style} />
                  <Text style={{ fontSize: 12, fontWeight: "600", color: token("foreground") }}>{row().label}</Text>
                  <Text style={{ fontFamily: "monospace", fontSize: 10.5, color: token("muted-foreground") }}>{row().note}</Text>
                </View>
              )}
            </Each>
          </View>
          <Divider />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Chip label="focus line" tone="outline" />
            <Text style={{ flex: 1, fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>
              The fill is translucent and the light lies on the top edge; the border never carries a gradient.
            </Text>
          </View>
        </Demo>
      </Section>

      <Section title="More inputs" detail="The rest of the form set, each live: a real Select, a searchable multi-select, dates, a time, a month and a brand colour.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
          <Demo
            title="Select"
            detail="One value from a list: a glass trigger, the thickest pane for its popup, the chosen row filled."
            right={<Chip label="Select" tone="outline" />}
            style={{ flexBasis: 360, flexGrow: 1 }}
          >
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "500", color: token("foreground") }}>Release channel</Text>
                  <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>Which ring this app follows</Text>
                </View>
                <Select
                  items={channels.map(([value, title]) => ({ value, title }))}
                  value={ring()}
                  open={ringOpen()}
                  onOpenChange={({ open }) => ringOpen.set(open)}
                  onChange={({ value }) => {
                    if (value) ring.set(value as Channel);
                  }}
                  accessibilityLabel="Release channel"
                  placement="bottom"
                  align="end"
                  offset={6}
                  popupStyle={{ ...popover(), padding: 5, width: 262 }}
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

          <Demo
            title="Combobox"
            detail="Several categories at once; typing filters the list and the chosen ones stay as chips."
            right={<Chip label="Combobox" tone="outline" />}
            style={{ flexBasis: 400, flexGrow: 1.2 }}
          >
            <View style={{ gap: 10 }}>
              <Combobox
                items={categories.map(([value, title]) => ({ value, title }))}
                multiple
                value={picked()}
                open={pickedOpen()}
                onOpenChange={({ open }) => pickedOpen.set(open)}
                onChange={({ value }) => picked.set(value)}
                accessibilityLabel="Component categories"
                placeholder="Search categories"
                placement="bottom"
                align="start"
                offset={6}
                popupStyle={{ ...popover(), padding: 5, width: 300 }}
                itemClass={optionClass}
                itemStyle={{ fontSize: 13.5, color: token("foreground") }}
                renderItem={(item) => <OptionRow title={item.title} detail={categoryDetail(item.value)} icon={categoryIcon(item.value)} />}
                style={{ ...field(), flexDirection: "row", alignItems: "center", gap: 6, height: 38, paddingLeft: 10, paddingRight: 4 }}
                inputStyle={{ flex: 1, height: 34, fontSize: 13.5, color: token("foreground"), placeholderColor: token("muted-foreground") }}
                prefix={<Chip label={`${picked().length} picked`} tone="secondary" />}
                triggerButton={
                  <View style={{ ...control(), width: 26, height: 26, alignItems: "center", justifyContent: "center" }}>
                    <Icon name="arrow-down" size={13} tint={token("muted-foreground")} />
                  </View>
                }
                empty={<Text style={{ paddingVertical: 16, textAlign: "center", fontSize: 12.5, color: token("muted-foreground") }}>No category matches</Text>}
                footerStyle={{ marginTop: 6, paddingTop: 8, paddingHorizontal: 9, borderTopWidth: 1, borderTopColor: token("border") }}
                footer={<Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{`${picked().length} of ${categories.length} categories · Return toggles, Cmd+Return confirms`}</Text>}
              />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                <Each of={picked()}>{(value) => <Chip label={categoryTitle(value())} tone="outline" />}</Each>
                <If when={picked().length === 0}>
                  <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>No categories picked — type or press the arrow.</Text>
                </If>
              </View>
            </View>
          </Demo>
        </View>

        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
          <Demo
            title="Date and range"
            detail="A day from the glass calendar, or a start and an end that share one band."
            right={<Chip label="DatePicker" tone="outline" />}
            style={{ flexBasis: 440, flexGrow: 1.4 }}
          >
            <View style={{ flexDirection: "row", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
              <View style={{ flexBasis: 200, flexGrow: 1, gap: 7 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={{ flex: 1, fontSize: 12.5, fontWeight: "500", color: token("foreground") }}>Ship date</Text>
                  <Text style={{ fontSize: 11, color: token("muted-foreground") }}>Weekdays only</Text>
                </View>
                <DatePicker
                  value={ship()}
                  open={shipOpen()}
                  onOpenChange={({ open }) => shipOpen.set(open)}
                  onChange={({ value }) => ship.set(typeof value === "string" ? value : null)}
                  accessibilityLabel="Ship date"
                  disabledMatcher={[0, 6]}
                  numberOfMonths={1}
                  placement="bottom"
                  align="start"
                  offset={6}
                  margin={8}
                  popupStyle={{ ...popover(), padding: 8 }}
                  calendarStyle={{ padding: 2 }}
                  headerStyle={{ paddingHorizontal: 2, marginBottom: 2 }}
                  bodyStyle={{ gap: 1 }}
                  itemClass="group rounded-[8px] active:opacity-70 focus:bg-hover corner-squircle"
                  renderItem={(item) => <CalendarCell item={item} />}
                  trigger={<TriggerField label={typeof ship() === "string" ? shortDate(ship() as string) : "No date"} icon="calendar-days" open={shipOpen()} placeholder={!ship()} width={200} />}
                />
                <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{ship() ? shortDay(ship() as string) : "Nothing scheduled"}</Text>
              </View>
              <View style={{ flexBasis: 220, flexGrow: 1, gap: 7 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={{ flex: 1, fontSize: 12.5, fontWeight: "500", color: token("foreground") }}>Planning window</Text>
                  <Text style={{ fontSize: 11, color: token("muted-foreground") }}>Range</Text>
                </View>
                <DatePicker
                  range
                  value={window()}
                  open={windowOpen()}
                  onOpenChange={({ open }) => windowOpen.set(open)}
                  onChange={({ value }) => window.set(value)}
                  accessibilityLabel="Planning window"
                  numberOfMonths={1}
                  placement="bottom"
                  align="start"
                  offset={6}
                  margin={8}
                  popupStyle={{ ...popover(), padding: 8 }}
                  calendarStyle={{ padding: 2 }}
                  headerStyle={{ paddingHorizontal: 2, marginBottom: 2 }}
                  bodyStyle={{ gap: 1 }}
                  itemClass="group rounded-[8px] active:opacity-70 focus:bg-hover corner-squircle"
                  renderItem={(item) => <CalendarCell item={item} />}
                  trigger={<TriggerField label={rangeLabel(window()) || "Pick a range"} icon="calendar-days" open={windowOpen()} placeholder={!rangeLabel(window())} width={220} />}
                />
                <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{rangeLabel(window()) || "A press starts it, the next ends it"}</Text>
              </View>
            </View>
            <Divider />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
              <Chip label={ship() ? shortDate(ship() as string) : "no date"} tone={ship() ? "secondary" : "outline"} />
              <Chip label={rangeLabel(window()) || "no range"} tone={rangeLabel(window()) ? "secondary" : "outline"} />
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>Weekends are refused; a range fills its ends and bands the days between.</Text>
            </View>
          </Demo>

          <Demo title="Time field" detail="A time edited a segment at a time; the glass frame is the page's." right={<Chip label="TimeField" tone="outline" />} style={{ flexBasis: 300, flexGrow: 1 }}>
            <View style={{ gap: 10 }}>
              <View style={{ ...field(), flexDirection: "row", alignItems: "center", gap: 10, height: 40, paddingHorizontal: 12 }}>
                <Icon name="clock" size={15} tint={token("muted-foreground")} />
                <TimeField
                  value={startsAt()}
                  onChange={({ value }) => startsAt.set(value)}
                  precision="minute"
                  hourCycle="h23"
                  accessibilityLabel="Start time"
                  style={{ flexDirection: "row", alignItems: "center" }}
                  segmentClass="group rounded-[5px] active:opacity-70 focus:bg-brand-muted corner-squircle"
                  segmentStyle={{ fontSize: 14, color: token("foreground"), paddingHorizontal: 4, paddingVertical: 3 }}
                  separatorStyle={{ fontSize: 14, color: token("muted-foreground") }}
                />
                <View style={{ flex: 1 }} />
                <Chip label={startsAt()} tone="secondary" />
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                <Icon name="info" size={13} tint={token("muted-foreground")} />
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>Digits edit the hour; Tab moves to the minutes; Up and Down step.</Text>
              </View>
            </View>
          </Demo>
        </View>

        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
          <Demo title="Calendar" detail="A month on its own: today wears the quiet fill, the chosen day the ink." right={<Chip label="Calendar" tone="outline" />} style={{ flexBasis: 300, flexGrow: 1 }}>
            <View style={{ gap: 10 }}>
              <Calendar
                value={chosenDay()}
                onChange={({ value }) => chosenDay.set(typeof value === "string" ? value : null)}
                firstDayOfWeek={1}
                headerStyle={{ paddingHorizontal: 2, marginBottom: 2 }}
                bodyStyle={{ gap: 1 }}
                itemClass="group rounded-[8px] active:opacity-70 focus:bg-hover corner-squircle"
                renderItem={(item) => <CalendarCell item={item} />}
              />
              <Divider />
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Icon name="calendar-days" size={14} tint={token("muted-foreground")} />
                <Text style={{ flex: 1, fontSize: 12, color: token("foreground") }}>{chosenDay() ? shortDate(chosenDay()!) : "No day chosen"}</Text>
                <Chip label="ISO" tone="outline" />
              </View>
            </View>
          </Demo>

          <Demo
            title="Brand colour"
            detail="Area, hue, alpha and a field over one colour; the palette is the theme's roles."
            right={<Chip label="ColorPicker" tone="outline" />}
            style={{ flexBasis: 480, flexGrow: 1.5 }}
          >
            <View style={{ flexDirection: "row", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
              <ColorPicker
                value={brand() || token("brand")}
                format="hex"
                onChange={({ value, formatted }) => {
                  brand.set(value);
                  brandText.set(formatted);
                }}
                style={{ flexBasis: 280, flexGrow: 1, gap: 10 }}
              >
                <ColorArea
                  accessibilityLabel="Brand saturation and brightness"
                  style={{ height: 120 }}
                  panelClass="rounded-[10px] corner-squircle"
                  panelStyle={{ ...corners(10), boxShadow: `inset 0 0 0 1px ${token("field-edge")}` }}
                  thumbClass="w-[18px] h-[18px] rounded-full border-2 corner-squircle"
                  thumbStyle={{ borderColor: token("knob"), boxShadow: `0 1px 3px ${token("glass-shade")}` }}
                  fillThumb
                />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <ColorSwatch accessibilityLabel="Chosen brand colour" style={{ width: 30, height: 30, ...corners(8), borderWidth: 1, borderColor: token("border") }} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <ColorSlider
                      colorSpace="hsb"
                      channel="hue"
                      accessibilityLabel="Hue"
                      class="h-6 justify-center px-2"
                      style={{ flex: 1 }}
                      trackClass="h-3 rounded-full corner-squircle"
                      thumbClass="w-4 h-4 rounded-full border-2 corner-squircle"
                      thumbStyle={{ borderColor: token("knob"), boxShadow: `0 1px 3px ${token("glass-shade")}` }}
                      fillThumb
                    />
                    <ColorSlider
                      channel="alpha"
                      accessibilityLabel="Alpha"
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
                      accessibilityLabel="Brand colour value"
                      placeholder="#rrggbb, rgb(), hsl() or oklch()"
                      class="text-[13px] font-mono text-foreground placeholder:text-muted-foreground"
                      style={{
                        ...field(),
                        height: 34,
                        paddingHorizontal: 10,
                      }}
                    />
                  </View>
                  <ColorEyeDropper
                    accessibilityLabel="Pick a colour from the screen"
                    style={{ ...field(), width: 34, height: 34, alignItems: "center", justifyContent: "center" }}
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
                        style={{ width: 24, height: 24, ...corners(6), borderWidth: 1, borderColor: token("border") }}
                        selectedStyle={{ borderWidth: 2, borderColor: token("foreground") }}
                      />
                    )}
                  </Each>
                </View>
              </ColorPicker>
              <View style={{ flexBasis: 160, flexGrow: 1, gap: 8 }}>
                <View style={{ ...pane(), padding: 12, gap: 8 }}>
                  <View
                    style={{
                      height: 52,
                      ...corners(10),
                      backgroundColor: brand() || token("brand"),
                      boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("glass-inner")}, 0 0 0 1px ${token("glass-edge")}`,
                    }}
                  />
                  <Text style={{ fontFamily: "monospace", fontSize: 11, color: token("foreground") }}>{brand() ? brandText() || brand() : "theme · brand"}</Text>
                  <Text style={{ fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>Pick a role below, or mix one here; nothing leaves the page.</Text>
                </View>
                <Chip label={brand() ? "custom" : "theme role"} tone={brand() ? "default" : "outline"} />
              </View>
            </View>
          </Demo>
        </View>

        <Demo title="Avatar" detail="People with presence dots, and a group that shows the first few and stands for the rest." right={<Chip label="Avatar · AvatarGroup" tone="outline" />}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <Each of={team}>
                {(person, index) => (
                  <View style={{ alignItems: "center", gap: 6, width: 72 }}>
                    <View
                      role="button"
                      accessibilityLabel={`${person().name}, ${presence()[index()]}`}
                      hoverStyle={{ opacity: 0.86 }}
                      activeStyle={{ opacity: 0.7 }}
                      onPress={() => cyclePresence(index())}
                    >
                      <Avatar
                        name={person().name}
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
                          }}
                        />
                      </Avatar>
                    </View>
                    <Text style={{ numberOfLines: 1, fontSize: 11, color: token("muted-foreground") }}>{person().short}</Text>
                  </View>
                )}
              </Each>
            </View>
            <View style={{ width: 1, height: 54, backgroundColor: token("border") }} />
            <View style={{ flexBasis: 260, flexGrow: 1, gap: 8 }}>
              <AvatarGroup
                limit={3}
                total={9}
                accessibilityLabel="Nine reviewers"
                class="flex-row items-center"
                overflowClass="items-center justify-center rounded-full corner-squircle"
                overflowStyle={{ width: 30, height: 30, marginLeft: -8, borderWidth: 2, borderColor: token("card"), backgroundColor: token("glass-control") }}
                overflowAccessibilityLabel="Six more reviewers"
                overflow={<Text style={{ fontSize: 10, fontWeight: "600", color: token("muted-foreground") }}>+6</Text>}
              >
                <Each of={reviewers}>
                  {(name, index) => (
                    <View style={{ marginLeft: index() === 0 ? 0 : -8 }}>
                      <Avatar
                        name={name()}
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
                <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{`${online()} of 4 online · press a face to change its status`}</Text>
              </View>
              <Text style={{ fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>Initials stand in for pictures; the group keeps three in the tree and counts the rest.</Text>
            </View>
          </View>
        </Demo>
      </Section>
    </View>
  );
}
