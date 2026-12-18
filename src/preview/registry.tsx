// Live specimens for the ComponentsPreview manifest.
//
// Every renderer mounts the real nsh/base control (or, for Badge/Textarea, the
// runtime-equivalent composition the manifest documents) and dresses it with
// Solid Glass materials from src/sg. No screenshots, no static boxes, no hex
// literals: colours come from token() and every surface from materials.ts.
// Copy comes from preview.* locale keys read through t() at render time.
//
// The panel remounts the selected renderer when the scenario changes, so a
// renderer reads `variantId` / `state` once at mount and owns its signals from
// there.

import { type JSX, signal, Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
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
import { control, corners, field, hovered, ink, knob, popover, pressed, primary, R, selected, well } from "../sg/materials";
import { concentric, MOTION, motion, POPUP_EXIT, POPUP_START, popupMotion } from "../sg/motion";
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
          ? { ...corners(R.control), boxShadow: `inset 0 0 0 1px ${token("border")}`, ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow") }
          : { ...corners(R.control), ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor") };
  const buttonHover = () =>
    props.state === "hover" ? (kind === "primary" ? { filter: "brightness(1.18)" } : { backgroundColor: token("hover") }) : {};
  const buttonRing = () =>
    props.state === "focus"
      ? { padding: 2, ...corners(R.control + 2), boxShadow: `0 0 0 1px ${token("focus-line")}` }
      : { padding: 2, ...corners(R.control + 2) };
  const label = loading ? t("preview.spec.button.installing") : kind === "primary" ? t("preview.spec.button.install") : t("preview.spec.button.checkUpdates");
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
            ? t("preview.spec.button.noteDisabled")
            : loading
              ? t("preview.spec.button.noteBusy")
              : props.state === "hover"
                ? t("preview.spec.button.noteHover", { count: String(presses()) })
                : props.state === "focus"
                  ? t("preview.spec.button.noteFocus", { count: String(presses()) })
                  : t("preview.spec.button.notePresses", { count: String(presses()) })
        }
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Badge (composed: nsh 0.10 has no Badge primitive)

function BadgeSpecimen(props: PreviewRendererProps): JSX.Element {
  const tone = props.variantId === "default" || props.variantId === "outline" || props.variantId === "destructive" ? props.variantId : "secondary";
  const label =
    tone === "default"
      ? t("preview.spec.badge.signed")
      : tone === "destructive"
        ? t("preview.spec.badge.failed")
        : tone === "outline"
          ? t("preview.spec.badge.preview")
          : t("preview.spec.badge.stable");
  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Chip label={label} tone={tone} />
        <Chip label={t("preview.spec.badge.runtimeGap")} tone="outline" />
      </View>
      <LiveNote text={t("preview.spec.badge.note")} />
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
          <Text style={{ fontSize: 14, fontWeight: "500", color: token("foreground") }}>{t("preview.spec.switch.label")}</Text>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("preview.spec.switch.detail")}</Text>
        </View>
        <Switch
          checked={on()}
          disabled={disabled}
          onChange={({ checked }) => on.set(checked)}
          accessibilityLabel={t("preview.spec.switch.label")}
          style={{ opacity: disabled ? 0.45 : 1, ...motion(MOTION.base, MOTION.ease, "opacity") }}
          trackStyle={{
            width: 34,
            height: 20,
            ...corners(10),
            padding: 2,
            borderWidth: 1,
            borderColor: on() ? token("primary-edge") : token("field-edge"),
            backgroundColor: on() ? token("primary") : token("field"),
            boxShadow: trackShadow(),
            ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
          }}
          thumbStyle={{ width: 14, height: 14, ...corners(concentric(10, 3)), ...knob(), translate: [on() ? 13 : 0, 0], ...motion(MOTION.base, MOTION.float, "transform, boxShadow") }}
        />
      </View>
      <LiveNote text={disabled ? t("preview.spec.switch.noteDisabled") : on() ? t("preview.spec.switch.noteOn") : t("preview.spec.switch.noteOff")} />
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
        accessibilityLabel={t("preview.spec.checkbox.label")}
        style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4, opacity: disabled ? 0.45 : 1, ...motion(MOTION.base, MOTION.ease, "opacity") }}
        indicatorStyle={{
          width: 17,
          height: 17,
          ...corners(concentric(5, 1)),
          alignItems: "center",
          justifyContent: "center",
          ...(on() ? ink() : { backgroundColor: token("field") }),
          boxShadow: indentShadow(),
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
        }}
        indicator={on() ? <Icon name={mark()} size={11} tint={token("primary-foreground")} stroke={3} /> : <View />}
      >
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={{ fontSize: 13.5, color: token("foreground") }}>{t("preview.spec.checkbox.label")}</Text>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("preview.spec.checkbox.detail")}</Text>
        </View>
      </Checkbox>
      {error ? <ErrorLine text={t("preview.spec.checkbox.error")} /> : null}
      <LiveNote
        tone={error ? "bad" : "muted"}
        text={
          disabled
            ? t("preview.spec.checkbox.noteDisabled")
            : indeterminate
              ? t("preview.spec.checkbox.noteMixed")
              : checked()
                ? t("preview.spec.checkbox.noteChecked")
                : t("preview.spec.checkbox.noteUnchecked")
        }
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Radio

type RadioOption = { readonly id: string; readonly titleKey: TranslationKey; readonly detailKey: TranslationKey };

const radioOptions: readonly RadioOption[] = [
  { id: "personal", titleKey: "preview.spec.radio.personal", detailKey: "preview.spec.radio.personalDetail" },
  { id: "pro", titleKey: "preview.spec.radio.professional", detailKey: "preview.spec.radio.professionalDetail" },
  { id: "team", titleKey: "preview.spec.radio.team", detailKey: "preview.spec.radio.teamDetail" },
];

function RadioSpecimen(props: PreviewRendererProps): JSX.Element {
  const picked = signal(props.variantId === "selected" ? "pro" : "");
  const disabled = props.state === "disabled";
  const pickedTitle = () => {
    const row = radioOptions.find((option) => option.id === picked());
    return row ? t(row.titleKey) : "";
  };
  return (
    <View style={{ gap: 12 }}>
      <RadioGroup style={{ gap: 2 }} accessibilityLabel={t("preview.spec.radio.groupLabel")}>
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
                accessibilityLabel={t(row.titleKey)}
                hoverStyle={on ? undefined : hovered()}
                activeStyle={pressed}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  paddingHorizontal: 8,
                  paddingVertical: 7,
                  ...corners(9),
                  opacity: disabled ? 0.45 : 1,
                  ...(on ? selected() : {}),
                  ...(lockedHover ? { backgroundColor: token("hover") } : {}),
                  ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
                }}
              >
                <View style={{ width: 17, height: 17, ...corners(999), alignItems: "center", justifyContent: "center", ...(on ? ink() : field()), ...(props.state === "focus" && on ? { boxShadow: `0 0 0 2px ${token("focus-line")}` } : {}) }}>
                  {on ? <View style={{ width: 6, height: 6, ...corners(concentric(8.5, 5.5)), backgroundColor: token("primary-foreground") }} /> : null}
                </View>
                <View style={{ flex: 1, gap: 0 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: "500", color: token("foreground") }}>{t(row.titleKey)}</Text>
                  <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t(row.detailKey)}</Text>
                </View>
              </Radio>
            );
          }}
        </Each>
      </RadioGroup>
      <LiveNote text={disabled ? t("preview.spec.radio.noteDisabled") : picked() ? t("preview.spec.radio.noteSelected", { name: pickedTitle() }) : t("preview.spec.radio.noteNone")} />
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
      <View style={{ ...field(), boxShadow: edge(), flexDirection: "row", alignItems: "center", gap: 8, height: 36, paddingHorizontal: 12, opacity: disabled ? 0.5 : 1, ...motion(MOTION.base, MOTION.ease, "boxShadow, opacity") }}>
        {icon ? <Icon name={icon} size={15} tint={token("muted-foreground")} /> : null}
        <Input
          value={value()}
          onChange={({ value: next }) => value.set(next)}
          masked={props.variantId === "password"}
          disabled={disabled}
          accessibilityLabel={t("preview.spec.input.placeholder")}
          placeholder={props.variantId === "search" ? t("preview.spec.input.searchPlaceholder") : t("preview.spec.input.placeholder")}
          style={{ flex: 1, height: 34, fontSize: 14, color: token("foreground"), placeholderColor: token("muted-foreground"), caretColor: token("brand"), selectionColor: token("brand-muted") }}
        />
        {props.variantId === "password" ? <Icon name="lock" size={13} tint={token("muted-foreground")} /> : null}
      </View>
      {error ? <ErrorLine text={t("preview.spec.input.error")} /> : null}
      <LiveNote
        text={
          disabled
            ? t("preview.spec.input.noteDisabled")
            : error
              ? t("preview.spec.input.noteError")
              : t("preview.spec.input.noteValue", { value: value() || t("preview.spec.input.empty") })
        }
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Textarea (Input multiline; nsh 0.10 has no Textarea primitive)

function TextareaSpecimen(props: PreviewRendererProps): JSX.Element {
  const initial = props.state === "empty" ? "" : props.variantId === "filled" ? t("preview.spec.textarea.filled") : "";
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
      <View style={{ ...field(), boxShadow: edge(), height: 96, paddingHorizontal: 10, paddingVertical: 8, opacity: disabled ? 0.5 : 1, ...motion(MOTION.base, MOTION.ease, "boxShadow, opacity") }}>
        <Input
          multiline
          value={value()}
          onChange={({ value: next }) => value.set(next)}
          disabled={disabled}
          accessibilityLabel={t("preview.spec.textarea.placeholder")}
          placeholder={t("preview.spec.textarea.placeholder")}
          style={{ flex: 1, fontSize: 13.5, lineHeight: 20, color: token("foreground"), placeholderColor: token("muted-foreground"), caretColor: token("brand"), selectionColor: token("brand-muted") }}
        />
      </View>
      {error ? <ErrorLine text={t("preview.spec.textarea.error")} /> : null}
      <LiveNote
        text={
          disabled
            ? t("preview.spec.textarea.noteDisabled")
            : error
              ? t("preview.spec.textarea.noteError")
              : t("preview.spec.textarea.noteCount", { count: String(value().length) })
        }
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Select

type SelectOption = { readonly value: string; readonly titleKey: TranslationKey; readonly detailKey: TranslationKey; readonly icon: IconName };

const selectOptions: readonly SelectOption[] = [
  { value: "stable", titleKey: "preview.spec.select.stable", detailKey: "preview.spec.select.stableDetail", icon: "circle-check" },
  { value: "beta", titleKey: "preview.spec.select.beta", detailKey: "preview.spec.select.betaDetail", icon: "activity" },
  { value: "nightly", titleKey: "preview.spec.select.nightly", detailKey: "preview.spec.select.nightlyDetail", icon: "moon" },
  { value: "pinned", titleKey: "preview.spec.select.pinned", detailKey: "preview.spec.select.pinnedDetail", icon: "lock" },
];

const optionClass = "group rounded-[8px] border border-transparent active:opacity-70 focus:bg-hover focus:border-border selected:bg-glass-state corner-squircle";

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
      activeStyle={pressed}
      style={{ ...field(), boxShadow: edge(), flexDirection: "row", alignItems: "center", gap: 8, height: 36, paddingHorizontal: 12, opacity: disabled ? 0.5 : 1 }}
    >
      <Icon name={value() ? currentRow().icon : "layers"} size={15} tint={token("muted-foreground")} />
      <Text style={{ flex: 1, numberOfLines: 1, fontSize: 14, color: value() ? token("foreground") : token("muted-foreground") }}>{value() ? t(currentRow().titleKey) : t("preview.spec.select.choose")}</Text>
      <Icon name="arrow-down" size={14} tint={token("muted-foreground")} />
    </View>
  );
  return (
    <View style={{ gap: 8 }}>
      <Select
        items={selectOptions.map((item) => ({ value: item.value, title: t(item.titleKey) }))}
        value={value()}
        open={open()}
        onOpenChange={({ open: next }) => open.set(next)}
        onChange={({ value: next }) => {
          if (next) value.set(next);
        }}
        disabled={disabled}
        accessibilityLabel={t("preview.spec.select.label")}
        placement="bottom"
        align="start"
        offset={6}
        popupStyle={{ ...popover(), padding: 5, width: 300, ...popupMotion() }}
        popupStartingStyle={POPUP_START}
        popupEndingStyle={POPUP_EXIT}
        itemClass={optionClass}
        itemStyle={{ fontSize: 13.5, color: token("foreground") }}
        renderItem={(item) => {
          const option = selectOptions.find((candidate) => candidate.value === item.value) ?? selectOptions[0];
          return <SelectRow title={t(option.titleKey)} detail={t(option.detailKey)} icon={option.icon} />;
        }}
        trigger={selectTrigger()}
      />
      {error ? <ErrorLine text={t("preview.spec.select.error")} /> : null}
      <LiveNote
        text={
          disabled
            ? t("preview.spec.select.noteDisabled")
            : error
              ? t("preview.spec.select.noteError")
              : value()
                ? t("preview.spec.select.noteValue", { value: t(currentRow().titleKey) })
                : t("preview.spec.select.noteEmpty")
        }
      />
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
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
  });
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Popover
        open={open()}
        onOpenChange={({ open: next }) => open.set(next)}
        placement={placement}
        align="start"
        offset={8}
        popupStyle={{ ...popover(), width: 290, padding: 14, gap: 10, ...popupMotion() }}
        popupStartingStyle={POPUP_START}
        popupEndingStyle={POPUP_EXIT}
        trigger={
          <View
            testID="preview-popover-trigger"
            role="button"
            accessibilityLabel={t("preview.spec.popover.label")}
            accessibilityState={{ expanded: open() }}
            focusable={!disabled}
            hoverStyle={disabled || open() ? undefined : hovered()}
            activeStyle={disabled ? undefined : pressed}
            style={{ ...popoverTrigger(), ...(disabled ? { pointerEvents: "none" as const } : {}) }}
          >
            <Icon name="bell" size={16} tint={token("foreground")} />
            <Text style={{ fontSize: 14, fontWeight: "500", color: token("foreground") }}>{t("preview.spec.popover.label")}</Text>
          </View>
        }
      >
        {props.state === "empty" ? (
          <View style={{ gap: 10, alignItems: "center", paddingVertical: 16 }}>
            <Icon name="bell" size={22} tint={token("muted-foreground")} />
            <Text style={{ fontSize: 13.5, fontWeight: "600", color: token("popover-foreground") }}>{t("preview.spec.popover.emptyTitle")}</Text>
            <Text style={{ fontSize: 12, color: token("muted-foreground"), textAlign: "center" }}>{t("preview.spec.popover.emptyDetail")}</Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 15, fontWeight: "600", color: token("popover-foreground") }}>{t("preview.spec.popover.heading")}</Text>
              <Chip label={t("preview.spec.popover.thisDevice")} tone="secondary" />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 9, paddingVertical: 8, ...corners(8), ...selected() }}>
              <Icon name="check" size={13} tint={token("foreground")} stroke={2.6} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t("preview.spec.popover.catalog")}</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("preview.spec.popover.catalogDetail")}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 9, paddingVertical: 8, ...corners(8) }}>
              <View style={{ width: 14 }} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 13, color: token("foreground") }}>{t("preview.spec.popover.failures")}</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("preview.spec.popover.failuresDetail")}</Text>
              </View>
            </View>
            <Divider />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{t("preview.spec.popover.closeHint")}</Text>
              <Btn label={t("preview.spec.popover.done")} kind="primary" size="sm" onPress={() => open.set(false)} />
            </View>
          </View>
        )}
      </Popover>
      <LiveNote text={disabled ? t("preview.spec.popover.noteDisabled") : open() ? t("preview.spec.popover.noteOpen") : t("preview.spec.popover.noteClosed")} />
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
  const title = error
    ? t("preview.spec.dialog.installFailed")
    : empty
      ? t("preview.spec.dialog.nothingToConfirm")
      : form
        ? t("preview.spec.dialog.editProfileTitle")
        : t("preview.spec.dialog.deleteTitle");
  const dialogTrigger = () =>
    props.state === "focus"
      ? { ...corners(R.control), padding: 2, boxShadow: `0 0 0 1px ${token("focus-line")}`, ...motion(MOTION.base, MOTION.ease, "boxShadow, backgroundColor") }
      : props.state === "hover"
        ? { ...corners(R.control), padding: 2, backgroundColor: token("hover"), ...motion(MOTION.base, MOTION.ease, "boxShadow, backgroundColor") }
        : { ...corners(R.control), padding: 2, ...motion(MOTION.base, MOTION.ease, "boxShadow, backgroundColor") };
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <View testID="preview-dialog-trigger" style={dialogTrigger()}>
        <Btn
          label={form ? t("preview.spec.dialog.editProfile") : t("preview.spec.dialog.deleteWorkspace")}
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
        animation="fade"
        accessibilityLabel={title}
        backdropStyle={{ backgroundColor: token("glass-shade") }}
        style={{ ...popover(), width: 380, margin: "auto", padding: 20, gap: 14 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
          <Icon
            name={error ? "triangle-alert" : empty ? "inbox" : form ? "pencil" : "trash"}
            size={18}
            tint={error ? token("destructive") : token("popover-foreground")}
          />
          <Text style={{ flex: 1, fontSize: 17, fontWeight: "600", color: token("popover-foreground") }}>{title}</Text>
          <Btn kind="ghost" size="sm" icon="x" label={t("preview.spec.dialog.close")} onPress={() => open.set(false)} />
        </View>
        {error ? (
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("destructive") }}>{t("preview.spec.dialog.errorBody")}</Text>
        ) : empty ? (
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{t("preview.spec.dialog.emptyBody")}</Text>
        ) : form ? (
          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{t("preview.spec.dialog.displayName")}</Text>
            <View style={{ ...field(), flexDirection: "row", alignItems: "center", height: 36, paddingHorizontal: 12 }}>
              <Input value={displayName()} onChange={({ value }) => displayName.set(value)} style={{ flex: 1, height: 34, fontSize: 14, color: token("foreground"), placeholderColor: token("muted-foreground") }} />
            </View>
          </View>
        ) : (
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{t("preview.spec.dialog.deleteBody")}</Text>
        )}
        <Divider />
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          <Btn label={t("preview.spec.dialog.cancel")} kind="secondary" size="sm" onPress={() => open.set(false)} />
          <Btn
            label={error ? t("preview.spec.dialog.retry") : empty ? t("preview.spec.dialog.close") : form ? t("preview.spec.dialog.save") : t("preview.spec.dialog.delete")}
            kind={form || empty ? "primary" : "secondary"}
            size="sm"
            icon={error ? "refresh-cw" : form ? "check" : empty ? "x" : "trash"}
            onPress={() => open.set(false)}
          />
        </View>
      </Dialog>
      <LiveNote text={disabled ? t("preview.spec.dialog.noteDisabled") : open() ? t("preview.spec.dialog.noteOpen") : t("preview.spec.dialog.noteClosed")} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Tabs

type TabOption = { readonly id: string; readonly labelKey: TranslationKey; readonly icon: IconName; readonly bodyKey: TranslationKey };

const tabOptions: readonly TabOption[] = [
  { id: "details", labelKey: "preview.spec.tabs.details", icon: "file-text", bodyKey: "preview.spec.tabs.detailsBody" },
  { id: "activity", labelKey: "preview.spec.tabs.activity", icon: "activity", bodyKey: "preview.spec.tabs.activityBody" },
  { id: "settings", labelKey: "preview.spec.tabs.settings", icon: "settings", bodyKey: "preview.spec.tabs.settingsBody" },
  { id: "archived", labelKey: "preview.spec.tabs.archived", icon: "archive", bodyKey: "preview.spec.tabs.archivedBody" },
];

function TabsSpecimen(props: PreviewRendererProps): JSX.Element {
  const picked = signal("details");
  const pill = props.variantId === "pill";
  const disabled = props.state === "disabled";
  const current = () => tabOptions.find((tab) => tab.id === picked()) ?? tabOptions[0];
  const tabStyle = (id: string) => ({
    height: 32,
    paddingHorizontal: 12,
    ...corners(9),
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    ...(props.state === "hover" && id === "activity" && picked() !== id ? { backgroundColor: token("hover") } : {}),
    ...(props.state === "focus" && picked() === id ? { boxShadow: `0 0 0 2px ${token("focus-line")}` } : {}),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
  });
  return (
    <View style={{ gap: 12 }}>
      {pill ? (
        <View style={{ flexDirection: "row" }}>
          <Tabs style={{ flexDirection: "row", gap: 2, padding: 3, ...corners(12), ...well() }} indicatorStyle={{ top: 3, bottom: 3, ...corners(concentric(12, 3)), ...selected() }}>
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
                  <Text style={{ fontSize: 13, fontWeight: picked() === tab().id ? "600" : "450", color: picked() === tab().id ? token("foreground") : token("muted-foreground") }}>{t(tab().labelKey)}</Text>
                </Tab>
              )}
            </Each>
          </Tabs>
        </View>
      ) : (
        <View>
          <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, backgroundColor: token("border") }} />
          <Tabs style={{ flexDirection: "row", gap: 6 }} indicatorStyle={{ bottom: 0, height: 2, ...corners(999), backgroundColor: token("brand"), ...motion(MOTION.base, MOTION.float, "transform") }}>
            <Each of={tabOptions}>
              {(tab) => (
                <Tab
                  selected={picked() === tab().id}
                  disabled={disabled && tab().id === "archived"}
                  onPress={() => picked.set(tab().id)}
                  hoverStyle={picked() === tab().id ? undefined : hovered()}
                  activeStyle={pressed}
                  style={{ ...tabStyle(tab().id), marginBottom: 6, ...corners(7), justifyContent: "center" }}
                >
                  <Icon name={tab().icon} size={13} tint={picked() === tab().id ? token("brand") : token("muted-foreground")} />
                  <Text style={{ fontSize: 13, fontWeight: picked() === tab().id ? "600" : "450", color: picked() === tab().id ? token("foreground") : token("muted-foreground") }}>{t(tab().labelKey)}</Text>
                </Tab>
              )}
            </Each>
          </Tabs>
        </View>
      )}
      <View style={{ ...field(), padding: 12, minHeight: 62 }}>
        <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t(current().bodyKey)}</Text>
      </View>
      <LiveNote text={disabled ? t("preview.spec.tabs.noteDisabled") : t("preview.spec.tabs.noteSelected", { name: t(current().labelKey) })} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Progress

function ProgressSpecimen(props: PreviewRendererProps): JSX.Element {
  const indeterminate = props.variantId === "indeterminate" || props.state === "loading";
  const value = signal(props.state === "empty" ? 0 : props.state === "error" ? 68 : 42);
  const error = props.state === "error";
  const label = indeterminate
    ? t("preview.spec.progress.verifying")
    : error
      ? t("preview.spec.progress.failed")
      : props.state === "empty"
        ? t("preview.spec.progress.empty")
        : t("preview.spec.progress.readiness");
  const indicator = () => (error ? { ...ink(), backgroundColor: token("destructive") } : ink());
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon name={error ? "triangle-alert" : indeterminate ? "loader-circle" : "download"} size={14} tint={error ? token("destructive") : token("muted-foreground")} />
        <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>{label}</Text>
        <Text style={{ fontSize: 13, color: token("muted-foreground") }}>{indeterminate ? t("preview.spec.progress.working") : `${value()}%`}</Text>
      </View>
      <Progress
        indeterminate={indeterminate}
        value={value()}
        accessibilityLabel={label}
        style={{ height: 8 }}
        trackStyle={{ height: 8, ...corners(999), ...well() }}
        indicatorStyle={indeterminate ? { height: 8, ...corners(999), width: "38%", ...indicator() } : { height: 8, ...corners(999), ...indicator() }}
      />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Btn label={t("preview.spec.progress.advance")} kind="secondary" size="sm" disabled={indeterminate} onPress={() => value.set(Math.min(100, value() + 9))} />
        <Btn label={t("preview.spec.progress.reset")} kind="ghost" size="sm" disabled={indeterminate} onPress={() => value.set(0)} />
        <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{indeterminate ? t("preview.spec.progress.noteUnknown") : t("preview.spec.progress.noteValue", { value: String(value()) })}</Text>
      </View>
      {error ? <ErrorLine text={t("preview.spec.progress.error")} /> : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Toast

type PreviewToast = { id: number; titleKey: TranslationKey; detailKey: TranslationKey; tone: "success" | "info" | "error" | "loading" };

function ToastSpecimen(props: PreviewRendererProps): JSX.Element {
  const tone = props.variantId === "info" ? "info" : "success";
  const initial: PreviewToast[] =
    props.state === "empty"
      ? []
      : props.state === "error"
        ? [{ id: 1, titleKey: "preview.spec.toast.installFailedTitle", detailKey: "preview.spec.toast.installFailedDetail", tone: "error" }]
        : props.state === "loading"
          ? [{ id: 1, titleKey: "preview.spec.toast.installingTitle", detailKey: "preview.spec.toast.installingDetail", tone: "loading" }]
          : [
              {
                id: 1,
                titleKey: tone === "info" ? "preview.spec.toast.updateReadyTitle" : "preview.spec.toast.verifiedTitle",
                detailKey: tone === "info" ? "preview.spec.toast.updateReadyDetail" : "preview.spec.toast.verifiedDetail",
                tone,
              },
            ];
  const toasts = signal<PreviewToast[]>(initial);
  let seq = 1;
  const add = () => {
    seq += 1;
    const next: PreviewToast =
      tone === "info"
        ? { id: seq, titleKey: "preview.spec.toast.catalogTitle", detailKey: "preview.spec.toast.catalogDetail", tone: "info" }
        : { id: seq, titleKey: "preview.spec.toast.snapshotTitle", detailKey: "preview.spec.toast.snapshotDetail", tone: "success" };
    toasts.set([...toasts(), next].slice(-3));
  };
  const dismiss = (id: number) => toasts.set(toasts().filter((item) => item.id !== id));
  const iconOf = (item: PreviewToast) => (item.tone === "error" ? "triangle-alert" : item.tone === "loading" ? "loader-circle" : item.tone === "info" ? "info" : "circle-check");
  const tintOf = (item: PreviewToast) => (item.tone === "error" ? token("destructive") : item.tone === "loading" ? token("brand") : item.tone === "info" ? token("brand") : token("success"));
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Btn label={t("preview.spec.toast.show")} icon="bell-ring" kind="primary" size="sm" onPress={add} />
        <Btn label={t("preview.spec.toast.clear")} kind="ghost" size="sm" onPress={() => toasts.set([])} />
        <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{t("preview.spec.toast.stack", { count: String(toasts().length) })}</Text>
      </View>
      <View style={{ ...well(), height: 190, ...corners(R.card), padding: 12, justifyContent: "flex-end", alignItems: "flex-end", overflow: "hidden" }}>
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
                  <Toast transitionStatus="present" accessibilityLabel={`${t(item.titleKey)}. ${t(item.detailKey)}`} onDismissRequest={() => dismiss(item.id)}>
                    <View style={{ ...popover(), flexDirection: "row", alignItems: "center", gap: 11, padding: 12 }}>
                      <Icon name={iconOf(item)} size={18} tint={tintOf(item)} />
                      <View style={{ flex: 1, gap: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: "600", color: token("popover-foreground") }}>{t(item.titleKey)}</Text>
                        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t(item.detailKey)}</Text>
                      </View>
                      <View
                        role="button"
                        accessibilityLabel={t("preview.spec.toast.dismiss", { title: t(item.titleKey) })}
                        onPress={() => dismiss(item.id)}
                        hoverStyle={hovered()}
                        style={{ width: 24, height: 24, ...corners(12), alignItems: "center", justifyContent: "center", ...motion(MOTION.base, MOTION.ease, "backgroundColor") }}
                      >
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
      <LiveNote text={toasts().length === 0 ? t("preview.spec.toast.noteEmpty") : t("preview.spec.toast.noteLive")} />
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
