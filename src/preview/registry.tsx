// Live specimens for the ComponentsPreview manifest.
//
// Every renderer mounts the real nsh/base control (or, for Badge/Textarea, the
// runtime-equivalent composition the manifest documents) and dresses it with
// Solid Glass materials from src/sg. No screenshots, no static boxes, no hex
// literals: colours come from token() and every surface from materials.ts.
//
// The panel remounts the selected renderer when the scenario changes, so a
// renderer reads `variantId` / `state` once at mount and owns its signals from
// there.

import { type JSX, signal, Text, token, View } from "nsh";
import {
  Button as BaseButton,
  Checkbox,
  Dialog,
  Input,
  Popover,
  Progress,
  Radio,
  RadioGroup,
  Select,
  Switch,
  Tab,
  Tabs,
  Toast,
  ToastStack,
} from "nsh/base";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Divider, Dot } from "../sg/ui";
import { control, field, hovered, ink, knob, popover, pressed, primary, R, selected, well } from "../sg/materials";
import type { PreviewStateId } from "./manifest";

export type PreviewRendererProps = {
  readonly variantId: string;
  readonly state: PreviewStateId;
};

export type PreviewRenderer = (props: PreviewRendererProps) => JSX.Element;

/** A one-line live readout under a specimen, so an interaction is visible. */
function LiveNote(props: { text: string; tone?: "muted" | "ok" | "bad" }) {
  const tone = props.tone ?? "muted";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Dot tone={tone === "bad" ? "bad" : tone === "ok" ? "ok" : "muted"} />
      <Text style={{ fontSize: 11.5, lineHeight: 17, color: tone === "bad" ? token("destructive") : token("muted-foreground") }}>{props.text}</Text>
    </View>
  );
}

/** The error line under a field: a destructive dot and the reason. */
function ErrorLine(props: { text: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Icon name="circle-x" size={12} tint={token("destructive")} />
      <Text style={{ fontSize: 11.5, color: token("destructive") }}>{props.text}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Button

function ButtonSpecimen(props: PreviewRendererProps): JSX.Element {
  const presses = signal(0);
  const kind = props.variantId === "primary" || props.variantId === "outline" || props.variantId === "ghost" ? props.variantId : "secondary";
  const disabled = props.state === "disabled";
  const loading = props.state === "loading";
  // Theme-dependent styles are functions called inside JSX, never values read
  // once in the body: the body runs once, but a JSX expression re-reads tokens
  // when the appearance changes.
  const buttonBase = () =>
    kind === "primary"
      ? primary()
      : kind === "secondary"
        ? control()
        : kind === "outline"
          ? { borderRadius: R.control, boxShadow: `inset 0 0 0 1px ${token("border")}` }
          : { borderRadius: R.control };
  const buttonHover = () =>
    props.state === "hover" ? (kind === "primary" ? { filter: "brightness(1.18)" } : { backgroundColor: token("hover") }) : {};
  const buttonRing = () =>
    props.state === "focus"
      ? { padding: 2, borderRadius: R.control + 2, boxShadow: `0 0 0 1px ${token("focus-line")}` }
      : { padding: 2, borderRadius: R.control + 2 };
  const label = loading ? "Installing…" : kind === "primary" ? "Install component" : "Check updates";
  const icon: IconName = loading ? "loader-circle" : kind === "primary" ? "download" : "refresh-cw";

  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <View style={buttonRing()}>
        <BaseButton
          disabled={disabled || loading}
          busy={loading}
          testID="preview-button"
          onPress={() => presses.set(presses() + 1)}
          accessibilityLabel={label}
          style={[
            buttonBase(),
            buttonHover(),
            { paddingHorizontal: 14, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 6 },
            disabled ? { opacity: 0.4 } : {},
          ]}
        >
          <Icon name={icon} size={16} tint={kind === "primary" ? token("primary-foreground") : token("foreground")} />
          <Text style={{ fontSize: 14, fontWeight: "500", color: kind === "primary" ? token("primary-foreground") : token("foreground") }}>{label}</Text>
        </BaseButton>
      </View>
      <LiveNote
        tone={disabled || loading ? "muted" : "ok"}
        text={
          disabled
            ? "Disabled · the runtime refuses presses"
            : loading
              ? "Busy · the action is running; presses are refused"
              : props.state === "hover"
                ? `Hover fill held for inspection · ${presses()} presses still live`
                : props.state === "focus"
                  ? `Focus line held for inspection · ${presses()} presses still live`
                  : `Presses: ${presses()}`
        }
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Badge (composed: nsh 0.10 has no Badge primitive)

function BadgeSpecimen(props: PreviewRendererProps): JSX.Element {
  const tone = props.variantId === "default" || props.variantId === "outline" || props.variantId === "destructive" ? props.variantId : "secondary";
  const label = tone === "default" ? "Signed" : tone === "destructive" ? "Failed" : tone === "outline" ? "Preview" : "Stable";
  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Chip label={label} tone={tone} />
        <Chip label="nsh 0.10 · no Badge primitive" tone="outline" />
      </View>
      <LiveNote text="Composed from View + materials.badge(): a label, not a control; press nothing." />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Switch

function SwitchSpecimen(props: PreviewRendererProps): JSX.Element {
  const on = signal(props.variantId === "on");
  const disabled = props.state === "disabled";
  const trackShadow = () => {
    const base = on()
      ? `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}`
      : `inset 0 1px 2px ${token("well-shade")}`;
    if (props.state === "focus") return `${base}, 0 0 0 2px ${token("focus-line")}`;
    if (props.state === "hover") return `${base}, 0 0 0 1px ${token("field-edge")}`;
    return base;
  };
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 4 }}>
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: "500", color: token("foreground") }}>Wi-Fi</Text>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>Connected to home-lab</Text>
        </View>
        <Switch
          checked={on()}
          disabled={disabled}
          onChange={({ checked }) => on.set(checked)}
          accessibilityLabel="Wi-Fi"
          style={{ opacity: disabled ? 0.45 : 1 }}
          trackStyle={{
            width: 34,
            height: 20,
            borderRadius: 10,
            padding: 2,
            borderWidth: 1,
            borderColor: on() ? token("primary-edge") : token("field-edge"),
            backgroundColor: on() ? token("primary") : token("field"),
            boxShadow: trackShadow(),
            transitionProperty: "background-color, box-shadow",
            transitionDuration: 150,
          }}
          thumbStyle={{ width: 14, height: 14, borderRadius: 7, ...knob(), translate: [on() ? 13 : 0, 0] }}
        />
      </View>
      <LiveNote text={disabled ? "Disabled · the track dims and presses stop" : on() ? "On · press to turn it off" : "Off · press to turn it on"} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Checkbox

function CheckboxSpecimen(props: PreviewRendererProps): JSX.Element {
  const initialChecked = props.variantId === "checked";
  const indeterminate = props.variantId === "indeterminate";
  const checked = signal(initialChecked);
  const disabled = props.state === "disabled";
  const error = props.state === "error";
  const mark = () => (indeterminate ? "minus" : "check");
  const on = () => indeterminate || checked();
  const indentShadow = () => {
    const base = on() ? `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}` : `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("field-edge")}`;
    if (error) return `inset 0 0 0 1px ${token("destructive")}, 0 0 0 1px ${token("destructive")}`;
    if (props.state === "focus") return `${base}, 0 0 0 2px ${token("focus-line")}`;
    if (props.state === "hover") return `${base}, 0 0 0 1px ${token("border")}`;
    return base;
  };
  return (
    <View style={{ gap: 12 }}>
      <Checkbox
        checked={checked()}
        indeterminate={indeterminate}
        disabled={disabled}
        invalid={error}
        onChange={({ checked: next }) => checked.set(next)}
        accessibilityLabel="Send release notes"
        style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4, opacity: disabled ? 0.45 : 1 }}
        indicatorStyle={{ width: 17, height: 17, borderRadius: 4, alignItems: "center", justifyContent: "center", ...(on() ? ink() : { backgroundColor: token("field") }), ...{ boxShadow: indentShadow() } }}
        indicator={on() ? <Icon name={mark()} size={11} tint={token("primary-foreground")} stroke={3} /> : <View />}
      >
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={{ fontSize: 13.5, color: token("foreground") }}>Send release notes</Text>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>Only for components this machine installed</Text>
        </View>
      </Checkbox>
      {error ? <ErrorLine text="Choose at least one notification channel" /> : null}
      <LiveNote
        tone={error ? "bad" : "muted"}
        text={disabled ? "Disabled · the box keeps its value" : indeterminate ? "Mixed · a press asks for checked" : checked() ? "Checked · a press clears it" : "Unchecked · a press checks it"}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Radio

const radioOptions: readonly { id: string; title: string; detail: string }[] = [
  { id: "personal", title: "Personal", detail: "One machine, community feed" },
  { id: "pro", title: "Professional", detail: "Five machines, signed packages" },
  { id: "team", title: "Team", detail: "Seat management and audit log" },
];

function RadioSpecimen(props: PreviewRendererProps): JSX.Element {
  const picked = signal(props.variantId === "selected" ? "pro" : "");
  const disabled = props.state === "disabled";
  return (
    <View style={{ gap: 12 }}>
      <RadioGroup style={{ gap: 2 }} accessibilityLabel="Plan">
        <Each of={radioOptions}>
          {(option) => {
            const row = option();
            const on = picked() === row.id;
            const lockedHover = props.state === "hover" && row.id === "pro";
            return (
              <Radio
                checked={on}
                disabled={disabled}
                onChange={() => picked.set(row.id)}
                accessibilityLabel={row.title}
                hoverStyle={on ? undefined : hovered()}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  paddingHorizontal: 8,
                  paddingVertical: 7,
                  borderRadius: 9,
                  opacity: disabled ? 0.45 : 1,
                  ...(on ? selected() : {}),
                  ...(lockedHover ? { backgroundColor: token("hover") } : {}),
                }}
              >
                <View style={{ width: 17, height: 17, borderRadius: 999, alignItems: "center", justifyContent: "center", ...(on ? ink() : field()), ...(props.state === "focus" && on ? { boxShadow: `0 0 0 2px ${token("focus-line")}` } : {}) }}>
                  {on ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: token("primary-foreground") }} /> : null}
                </View>
                <View style={{ flex: 1, gap: 0 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: "500", color: token("foreground") }}>{row.title}</Text>
                  <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{row.detail}</Text>
                </View>
              </Radio>
            );
          }}
        </Each>
      </RadioGroup>
      <LiveNote text={disabled ? "Disabled · the group keeps its value" : picked() ? `Selected: ${picked()}` : "Nothing selected · press a row"} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Input

function InputSpecimen(props: PreviewRendererProps): JSX.Element {
  const initial = props.state === "empty" ? "" : props.variantId === "password" ? "correct-horse-battery" : "solid-glass";
  const value = signal(initial);
  const disabled = props.state === "disabled";
  const error = props.state === "error";
  const icon: IconName | undefined = props.variantId === "search" ? "search" : props.variantId === "password" ? "lock" : "text-cursor-input";
  const edge = () => {
    const light = `inset 0 1px 0 ${token("field-rim")}`;
    if (error) return `${light}, 0 0 0 1px ${token("destructive")}, 0 1px 2px ${token("glass-contact")}`;
    if (props.state === "focus") return `${light}, 0 0 0 2px ${token("focus-line")}, 0 1px 2px ${token("glass-contact")}`;
    if (props.state === "hover") return `${light}, 0 0 0 1px ${token("border")}, 0 1px 2px ${token("glass-contact")}`;
    return `${light}, 0 0 0 1px ${token("field-edge")}, 0 1px 2px ${token("glass-contact")}`;
  };
  return (
    <View style={{ gap: 8 }}>
      <View style={{ ...field(), boxShadow: edge(), flexDirection: "row", alignItems: "center", gap: 8, height: 36, paddingHorizontal: 12, opacity: disabled ? 0.5 : 1, transitionProperty: "box-shadow", transitionDuration: 150 }}>
        {icon ? <Icon name={icon} size={15} tint={token("muted-foreground")} /> : null}
        <Input
          value={value()}
          onChange={({ value: next }) => value.set(next)}
          masked={props.variantId === "password"}
          disabled={disabled}
          placeholder={props.variantId === "search" ? "Search components / keywords" : "Component name"}
          style={{ flex: 1, height: 34, fontSize: 14, color: token("foreground"), placeholderColor: token("muted-foreground"), caretColor: token("brand"), selectionColor: token("brand-muted") }}
        />
        {props.variantId === "password" ? <Icon name="lock" size={13} tint={token("muted-foreground")} /> : null}
      </View>
      {error ? <ErrorLine text="A component name is required" /> : null}
      <LiveNote text={disabled ? "Disabled · the field keeps its text" : error ? "Error · the value is still editable" : `Value: ${value() || "(empty)"}`} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Textarea (Input multiline; nsh 0.10 has no Textarea primitive)

function TextareaSpecimen(props: PreviewRendererProps): JSX.Element {
  const initial =
    props.state === "empty"
      ? ""
      : props.variantId === "filled"
        ? "A native text area for notes, changelogs and review comments."
        : "";
  const value = signal(initial);
  const disabled = props.state === "disabled";
  const error = props.state === "error";
  const edge = () => {
    const light = `inset 0 1px 0 ${token("field-rim")}`;
    if (error) return `${light}, 0 0 0 1px ${token("destructive")}`;
    if (props.state === "focus") return `${light}, 0 0 0 2px ${token("focus-line")}`;
    if (props.state === "hover") return `${light}, 0 0 0 1px ${token("border")}`;
    return `${light}, 0 0 0 1px ${token("field-edge")}, 0 1px 2px ${token("glass-contact")}`;
  };
  return (
    <View style={{ gap: 8 }}>
      <View style={{ ...field(), boxShadow: edge(), height: 96, paddingHorizontal: 10, paddingVertical: 8, opacity: disabled ? 0.5 : 1, transitionProperty: "box-shadow", transitionDuration: 150 }}>
        <Input
          multiline
          value={value()}
          onChange={({ value: next }) => value.set(next)}
          disabled={disabled}
          placeholder="Write a review note…"
          style={{ flex: 1, fontSize: 13.5, lineHeight: 20, color: token("foreground"), placeholderColor: token("muted-foreground"), caretColor: token("brand"), selectionColor: token("brand-muted") }}
        />
      </View>
      {error ? <ErrorLine text="A note is required before submitting" /> : null}
      <LiveNote text={disabled ? "Disabled · the text area keeps its text" : error ? "Error · the text area still accepts text" : `${value().length} characters · Input multiline is the 0.10 text area`} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Select

const selectOptions: readonly { value: string; title: string; detail: string; icon: IconName }[] = [
  { value: "stable", title: "Stable", detail: "Signed releases; what most fleets follow", icon: "circle-check" },
  { value: "beta", title: "Beta", detail: "Early builds, checked before stable", icon: "activity" },
  { value: "nightly", title: "Nightly", detail: "Built from main every night, unsigned", icon: "moon" },
  { value: "pinned", title: "Pinned", detail: "Hold at the current release", icon: "lock" },
];

const optionClass = "group rounded-[8px] border border-transparent active:opacity-70 focus:bg-hover focus:border-border selected:bg-glass-state";

function SelectRow(props: { title: string; detail: string; icon: IconName }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 9, paddingVertical: 8 }}>
      <Icon name={props.icon} size={15} tint={token("muted-foreground")} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ fontSize: 13.5, color: token("foreground") }}>{props.title}</Text>
        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{props.detail}</Text>
      </View>
      <View class="opacity-0 group-selected:opacity-100">
        <Icon name="check" size={14} tint={token("foreground")} />
      </View>
    </View>
  );
}

function SelectSpecimen(props: PreviewRendererProps): JSX.Element {
  const value = signal<string | null>(props.state === "empty" ? null : "stable");
  const open = signal(props.variantId === "open");
  const disabled = props.state === "disabled";
  const error = props.state === "error";
  const currentRow = () => selectOptions.find((item) => item.value === value()) ?? selectOptions[0];
  const edge = () => {
    const light = `inset 0 1px 0 ${token("field-rim")}`;
    if (error) return `${light}, 0 0 0 1px ${token("destructive")}, 0 1px 2px ${token("glass-contact")}`;
    if (open() || props.state === "focus") return `${light}, 0 0 0 2px ${token("focus-line")}, 0 1px 2px ${token("glass-contact")}`;
    if (props.state === "hover") return `${light}, 0 0 0 1px ${token("border")}, 0 1px 2px ${token("glass-contact")}`;
    return `${light}, 0 0 0 1px ${token("field-edge")}, 0 1px 2px ${token("glass-contact")}`;
  };
  const selectTrigger = () => (
    <View
      hoverStyle={disabled ? undefined : hovered()}
      style={{ ...field(), boxShadow: edge(), flexDirection: "row", alignItems: "center", gap: 8, height: 36, paddingHorizontal: 12, opacity: disabled ? 0.5 : 1 }}
    >
      <Icon name={value() ? currentRow().icon : "layers"} size={15} tint={token("muted-foreground")} />
      <Text style={{ flex: 1, numberOfLines: 1, fontSize: 14, color: value() ? token("foreground") : token("muted-foreground") }}>{value() ? currentRow().title : "Choose a channel"}</Text>
      <Icon name="arrow-down" size={14} tint={token("muted-foreground")} />
    </View>
  );
  return (
    <View style={{ gap: 8 }}>
      <Select
        items={selectOptions.map((item) => ({ value: item.value, title: item.title }))}
        value={value()}
        open={open()}
        onOpenChange={({ open: next }) => open.set(next)}
        onChange={({ value: next }) => {
          if (next) value.set(next);
        }}
        disabled={disabled}
        accessibilityLabel="Release channel"
        placement="bottom"
        align="start"
        offset={6}
        popupStyle={{ ...popover(), padding: 5, width: 300 }}
        itemClass={optionClass}
        itemStyle={{ fontSize: 13.5, color: token("foreground") }}
        renderItem={(item) => {
          const option = selectOptions.find((candidate) => candidate.value === item.value) ?? selectOptions[0];
          return <SelectRow title={option.title} detail={option.detail} icon={option.icon} />;
        }}
        trigger={selectTrigger()}
      />
      {error ? <ErrorLine text="Choose a channel before continuing" /> : null}
      <LiveNote text={disabled ? "Disabled · the list does not open" : error ? "Error · the trigger keeps the current value" : value() ? `Value: ${currentRow().title}` : "Empty · no value chosen"} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Popover

function PopoverSpecimen(props: PreviewRendererProps): JSX.Element {
  const open = signal(props.state === "empty");
  const disabled = props.state === "disabled";
  const placement = props.variantId === "right" ? "right" : "bottom";
  const popoverTrigger = () => ({
    ...control(),
    ...(open() ? selected() : {}),
    ...(props.state === "focus" ? { boxShadow: `inset 0 1px 0 ${token("glass-state-rim")}, inset 0 0 0 1px ${token("glass-state-edge")}, 0 0 0 2px ${token("focus-line")}` } : {}),
    ...(props.state === "hover" ? { backgroundColor: token("hover") } : {}),
    height: 34,
    paddingHorizontal: 14,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    opacity: disabled ? 0.4 : 1,
  });
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Popover
        open={open()}
        onOpenChange={({ open: next }) => open.set(next)}
        placement={placement}
        align="start"
        offset={8}
        popupStyle={{ ...popover(), width: 290, padding: 14, gap: 10, transitionProperty: "opacity, transform", transitionDuration: 140 }}
        popupStartingStyle={{ opacity: 0, translate: [0, -4] }}
        popupEndingStyle={{ opacity: 0 }}
        trigger={
          <View
            testID="preview-popover-trigger"
            role="button"
            accessibilityLabel="Notifications"
            accessibilityState={{ expanded: open() }}
            focusable={!disabled}
            hoverStyle={disabled || open() ? undefined : hovered()}
            activeStyle={disabled ? undefined : pressed}
            style={{ ...popoverTrigger(), ...(disabled ? { pointerEvents: "none" as const } : {}) }}
          >
            <Icon name="bell" size={16} tint={token("foreground")} />
            <Text style={{ fontSize: 14, fontWeight: "500", color: token("foreground") }}>Notifications</Text>
          </View>
        }
      >
        {props.state === "empty" ? (
          <View style={{ gap: 10, alignItems: "center", paddingVertical: 16 }}>
            <Icon name="bell" size={22} tint={token("muted-foreground")} />
            <Text style={{ fontSize: 13.5, fontWeight: "600", color: token("popover-foreground") }}>No notifications</Text>
            <Text style={{ fontSize: 12, color: token("muted-foreground"), textAlign: "center" }}>Finished installs and catalog changes appear here.</Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 15, fontWeight: "600", color: token("popover-foreground") }}>Notify me about</Text>
              <Chip label="this device" tone="secondary" />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 9, paddingVertical: 8, borderRadius: 8, ...selected() }}>
              <Icon name="check" size={13} tint={token("foreground")} stroke={2.6} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>Catalog changes</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>New components and signed releases</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 9, paddingVertical: 8, borderRadius: 8 }}>
              <View style={{ width: 14 }} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 13, color: token("foreground") }}>Download failures</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>Only when a transfer stops</Text>
              </View>
            </View>
            <Divider />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>Escape or a press outside closes it</Text>
              <Btn label="Done" kind="primary" size="sm" onPress={() => open.set(false)} />
            </View>
          </View>
        )}
      </Popover>
      <LiveNote text={disabled ? "Disabled · the trigger refuses presses" : open() ? "Open · the popup is the real Popover" : "Closed · press the trigger to open"} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Dialog

function DialogSpecimen(props: PreviewRendererProps): JSX.Element {
  const startsOpen = props.state === "empty" || props.state === "error";
  const open = signal(startsOpen);
  const displayName = signal("Ada Lovelace");
  const disabled = props.state === "disabled";
  const form = props.variantId === "form";
  const error = props.state === "error";
  const empty = props.state === "empty";
  const dialogTrigger = () =>
    props.state === "focus"
      ? { borderRadius: R.control, padding: 2, boxShadow: `0 0 0 1px ${token("focus-line")}` }
      : props.state === "hover"
        ? { borderRadius: R.control, padding: 2, backgroundColor: token("hover") }
        : { borderRadius: R.control, padding: 2 };
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <View testID="preview-dialog-trigger" style={dialogTrigger()}>
        <Btn
          label={form ? "Edit profile…" : "Delete workspace…"}
          icon={form ? "pencil" : "trash"}
          kind={form ? "secondary" : "primary"}
          disabled={disabled}
          onPress={() => {
            if (!disabled) open.set(true);
          }}
        />
      </View>
      <Dialog
        open={open()}
        onOpenChange={({ open: next }) => open.set(next)}
        accessibilityLabel={error ? "Install failed" : empty ? "Nothing to confirm" : form ? "Edit profile" : "Delete this workspace?"}
        backdropStyle={{ backgroundColor: token("glass-shade") }}
        style={{ ...popover(), width: 380, margin: "auto", padding: 20, gap: 14 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
          <Icon
            name={error ? "triangle-alert" : empty ? "inbox" : form ? "pencil" : "trash"}
            size={18}
            tint={error ? token("destructive") : token("popover-foreground")}
          />
          <Text style={{ flex: 1, fontSize: 17, fontWeight: "600", color: token("popover-foreground") }}>
            {error ? "Install failed" : empty ? "Nothing to confirm" : form ? "Edit profile" : "Delete this workspace?"}
          </Text>
          <Btn kind="ghost" size="sm" icon="x" label="Close" onPress={() => open.set(false)} />
        </View>
        {error ? (
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("destructive") }}>
            The package signature did not match. Nothing was installed; retry after the catalog refreshes.
          </Text>
        ) : empty ? (
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>
            There is no pending workspace action. This body exercises the dialog's empty content.
          </Text>
        ) : form ? (
          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>Display name</Text>
            <View style={{ ...field(), flexDirection: "row", alignItems: "center", height: 36, paddingHorizontal: 12 }}>
              <Input value={displayName()} onChange={({ value }) => displayName.set(value)} style={{ flex: 1, height: 34, fontSize: 14, color: token("foreground"), placeholderColor: token("muted-foreground") }} />
            </View>
          </View>
        ) : (
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>
            The workspace and its local history are removed. This cannot be undone.
          </Text>
        )}
        <Divider />
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          <Btn label="Cancel" kind="secondary" size="sm" onPress={() => open.set(false)} />
          <Btn
            label={error ? "Retry" : empty ? "Close" : form ? "Save" : "Delete"}
            kind={form || empty ? "primary" : "secondary"}
            size="sm"
            icon={error ? "refresh-cw" : form ? "check" : empty ? "x" : "trash"}
            onPress={() => open.set(false)}
          />
        </View>
      </Dialog>
      <LiveNote text={disabled ? "Disabled · the trigger refuses presses" : open() ? "Open · the real Dialog is showing" : "Closed · press the trigger"} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Tabs

const tabOptions: readonly { id: string; label: string; icon: IconName; body: string }[] = [
  { id: "details", label: "Details", icon: "file-text", body: "A native tab list: the app owns selection and the indicator travels in the core." },
  { id: "activity", label: "Activity", icon: "activity", body: "Each tab is a real Tab; a disabled tab is refused by the runtime." },
  { id: "settings", label: "Settings", icon: "settings", body: "The pill and underline variants share the same selection signal." },
  { id: "archived", label: "Archived", icon: "archive", body: "This tab is disabled in the disabled state." },
];

function TabsSpecimen(props: PreviewRendererProps): JSX.Element {
  const picked = signal("details");
  const pill = props.variantId === "pill";
  const disabled = props.state === "disabled";
  const current = () => tabOptions.find((tab) => tab.id === picked()) ?? tabOptions[0];
  const tabStyle = (id: string) => ({
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 9,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    ...(props.state === "hover" && id === "activity" && picked() !== id ? { backgroundColor: token("hover") } : {}),
    ...(props.state === "focus" && picked() === id ? { boxShadow: `0 0 0 2px ${token("focus-line")}` } : {}),
  });
  return (
    <View style={{ gap: 12 }}>
      {pill ? (
        <View style={{ flexDirection: "row" }}>
          <Tabs style={{ flexDirection: "row", gap: 2, padding: 3, borderRadius: 12, ...well() }} indicatorStyle={{ top: 3, bottom: 3, borderRadius: 9, ...selected() }}>
            <Each of={tabOptions}>
              {(tab) => (
                <Tab
                  selected={picked() === tab().id}
                  disabled={disabled && tab().id === "archived"}
                  onPress={() => picked.set(tab().id)}
                  hoverStyle={picked() === tab().id ? undefined : hovered()}
                  activeStyle={pressed}
                  style={tabStyle(tab().id)}
                >
                  <Icon name={tab().icon} size={14} tint={picked() === tab().id ? token("foreground") : token("muted-foreground")} />
                  <Text style={{ fontSize: 13, fontWeight: picked() === tab().id ? "600" : "450", color: picked() === tab().id ? token("foreground") : token("muted-foreground") }}>{tab().label}</Text>
                </Tab>
              )}
            </Each>
          </Tabs>
        </View>
      ) : (
        <View>
          <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, backgroundColor: token("border") }} />
          <Tabs style={{ flexDirection: "row", gap: 6 }} indicatorStyle={{ bottom: 0, height: 2, borderRadius: 1, backgroundColor: token("brand") }}>
            <Each of={tabOptions}>
              {(tab) => (
                <Tab
                  selected={picked() === tab().id}
                  disabled={disabled && tab().id === "archived"}
                  onPress={() => picked.set(tab().id)}
                  hoverStyle={picked() === tab().id ? undefined : hovered()}
                  activeStyle={pressed}
                  style={{ ...tabStyle(tab().id), marginBottom: 6, borderRadius: 7, justifyContent: "center" }}
                >
                  <Icon name={tab().icon} size={13} tint={picked() === tab().id ? token("brand") : token("muted-foreground")} />
                  <Text style={{ fontSize: 13, fontWeight: picked() === tab().id ? "600" : "450", color: picked() === tab().id ? token("foreground") : token("muted-foreground") }}>{tab().label}</Text>
                </Tab>
              )}
            </Each>
          </Tabs>
        </View>
      )}
      <View style={{ ...field(), padding: 12, minHeight: 62 }}>
        <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{current().body}</Text>
      </View>
      <LiveNote text={disabled ? "Archived is disabled · the selected tab still switches" : `Selected: ${current().label}`} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Progress

function ProgressSpecimen(props: PreviewRendererProps): JSX.Element {
  const indeterminate = props.variantId === "indeterminate" || props.state === "loading";
  const value = signal(props.state === "empty" ? 0 : props.state === "error" ? 68 : 42);
  const error = props.state === "error";
  const label = indeterminate ? "Verifying package" : error ? "Install failed" : props.state === "empty" ? "Nothing queued" : "Release readiness";
  const indicator = () => (error ? { ...ink(), backgroundColor: token("destructive") } : ink());
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon name={error ? "triangle-alert" : indeterminate ? "loader-circle" : "download"} size={14} tint={error ? token("destructive") : token("muted-foreground")} />
        <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>{label}</Text>
        <Text style={{ fontSize: 13, color: token("muted-foreground") }}>{indeterminate ? "working" : `${value()}%`}</Text>
      </View>
      <Progress
        indeterminate={indeterminate}
        value={value()}
        accessibilityLabel={label}
        style={{ height: 8 }}
        trackStyle={{ height: 8, borderRadius: 999, ...well() }}
        indicatorStyle={indeterminate ? { height: 8, borderRadius: 999, width: "38%", ...indicator() } : { height: 8, borderRadius: 999, ...indicator() }}
      />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Btn label="Advance" kind="secondary" size="sm" disabled={indeterminate} onPress={() => value.set(Math.min(100, value() + 9))} />
        <Btn label="Reset" kind="ghost" size="sm" disabled={indeterminate} onPress={() => value.set(0)} />
        <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{indeterminate ? "No value: the runtime reports an unknown extent" : `${value()} of 100`}</Text>
      </View>
      {error ? <ErrorLine text="The transfer stopped; the bar keeps its last value" /> : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Toast

type PreviewToast = { id: number; title: string; detail: string; tone: "success" | "info" | "error" | "loading" };

function ToastSpecimen(props: PreviewRendererProps): JSX.Element {
  const tone = props.variantId === "info" ? "info" : "success";
  const initial: PreviewToast[] =
    props.state === "empty"
      ? []
      : props.state === "error"
        ? [{ id: 1, title: "Install failed", detail: "Signature mismatch · nothing was written", tone: "error" }]
        : props.state === "loading"
          ? [{ id: 1, title: "Installing Solid Glass kit", detail: "Verifying the package signature…", tone: "loading" }]
          : [{ id: 1, title: tone === "info" ? "Update ready" : "Package verified", detail: tone === "info" ? "Version 2.4 can install" : "Signature matches the release key", tone }];
  const toasts = signal<PreviewToast[]>(initial);
  let seq = 1;
  const add = () => {
    seq += 1;
    const next: PreviewToast =
      tone === "info"
        ? { id: seq, title: "Catalog refreshed", detail: "Three components changed", tone: "info" }
        : { id: seq, title: "Snapshot saved", detail: "App · just now", tone: "success" };
    toasts.set([...toasts(), next].slice(-3));
  };
  const dismiss = (id: number) => toasts.set(toasts().filter((item) => item.id !== id));
  const iconOf = (item: PreviewToast) => (item.tone === "error" ? "triangle-alert" : item.tone === "loading" ? "loader-circle" : item.tone === "info" ? "info" : "circle-check");
  const tintOf = (item: PreviewToast) => (item.tone === "error" ? token("destructive") : item.tone === "loading" ? token("brand") : item.tone === "info" ? token("brand") : token("success"));
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Btn label="Show a toast" icon="bell-ring" kind="primary" size="sm" onPress={add} />
        <Btn label="Clear" kind="ghost" size="sm" onPress={() => toasts.set([])} />
        <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{toasts().length} in the stack · up to 3</Text>
      </View>
      <View style={{ ...well(), height: 190, borderRadius: R.card, padding: 12, justifyContent: "flex-end", alignItems: "flex-end", overflow: "hidden" }}>
        {toasts().length === 0 ? (
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
            <Icon name="bell" size={18} tint={token("muted-foreground")} />
          </View>
        ) : (
          <ToastStack placement="bottomRight" style={{ width: "100%", maxWidth: 320 }} onCancel={() => toasts.set([])}>
            <Each of={toasts()}>
              {(toast) => {
                const item = toast();
                return (
                  <Toast transitionStatus="present" accessibilityLabel={`${item.title}. ${item.detail}`} onDismissRequest={() => dismiss(item.id)}>
                    <View style={{ ...popover(), flexDirection: "row", alignItems: "center", gap: 11, padding: 12 }}>
                      <Icon name={iconOf(item)} size={18} tint={tintOf(item)} />
                      <View style={{ flex: 1, gap: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: "600", color: token("popover-foreground") }}>{item.title}</Text>
                        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{item.detail}</Text>
                      </View>
                      <View role="button" accessibilityLabel={`Dismiss ${item.title}`} onPress={() => dismiss(item.id)} hoverStyle={hovered()} style={{ width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" }}>
                        <Icon name="x" size={13} tint={token("muted-foreground")} />
                      </View>
                    </View>
                  </Toast>
                );
              }}
            </Each>
          </ToastStack>
        )}
      </View>
      <LiveNote text={toasts().length === 0 ? "Empty · the stack holds nothing" : "Live · dismiss one with its cross or a swipe"} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Inventory

export const previewRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Button: ButtonSpecimen,
  Badge: BadgeSpecimen,
  Switch: SwitchSpecimen,
  Checkbox: CheckboxSpecimen,
  Radio: RadioSpecimen,
  Input: InputSpecimen,
  Textarea: TextareaSpecimen,
  Select: SelectSpecimen,
  Popover: PopoverSpecimen,
  Dialog: DialogSpecimen,
  Tabs: TabsSpecimen,
  Progress: ProgressSpecimen,
  Toast: ToastSpecimen,
};

/** The renderer for a manifest entry, or undefined when the two inventories disagree. */
export function rendererFor(entryId: string): PreviewRenderer | undefined {
  return previewRenderers[entryId];
}
