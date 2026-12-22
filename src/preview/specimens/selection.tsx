// Selection specimens: the normalized Glass rows over nsh/base parts.

import { type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { GlassCheckbox, GlassRadio, GlassRadioGroup, GlassSlider, GlassSwitch } from "../../sg/controls";
import { Icon } from "../../sg/Icon";
import { Listbox, type ListboxItem } from "../../sg/kit/consumer";
import { ErrorLine, LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function SwitchSpecimen(props: PreviewRendererProps): JSX.Element {
  const on = signal(props.variantId === "on");
  const disabled = props.state === "disabled";
  return (
    <View style={{ gap: 14 }}>
      <GlassSwitch
        label={t("preview.spec.switch.label")}
        detail={t("preview.spec.switch.detail")}
        checked={on()}
        disabled={disabled}
        onChange={(checked) => on.set(checked)}
        first
      />
      <LiveNote text={disabled ? t("preview.spec.switch.noteDisabled") : on() ? t("preview.spec.switch.noteOn") : t("preview.spec.switch.noteOff")} />
    </View>
  );
}

function CheckboxSpecimen(props: PreviewRendererProps): JSX.Element {
  const indeterminate = props.variantId === "indeterminate";
  const checked = signal(props.variantId === "checked");
  const disabled = props.state === "disabled";
  const error = props.state === "error";
  return (
    <View style={{ gap: 12 }}>
      <GlassCheckbox
        label={t("preview.spec.checkbox.label")}
        detail={t("preview.spec.checkbox.detail")}
        checked={checked()}
        indeterminate={indeterminate}
        disabled={disabled}
        onChange={(next) => checked.set(next)}
        first
      />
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

type RadioOption = { readonly id: string; readonly titleKey: "preview.spec.radio.personal" | "preview.spec.radio.professional" | "preview.spec.radio.team"; readonly detailKey: "preview.spec.radio.personalDetail" | "preview.spec.radio.professionalDetail" | "preview.spec.radio.teamDetail" };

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
      <GlassRadioGroup accessibilityLabel={t("preview.spec.radio.groupLabel")}>
        <Each of={radioOptions}>
          {(option) => (
            <GlassRadio
              label={t(option().titleKey)}
              detail={t(option().detailKey)}
              checked={picked() === option().id}
              disabled={disabled}
              onChange={() => picked.set(option().id)}
            />
          )}
        </Each>
      </GlassRadioGroup>
      <LiveNote text={disabled ? t("preview.spec.radio.noteDisabled") : picked() ? t("preview.spec.radio.noteSelected", { name: pickedTitle() }) : t("preview.spec.radio.noteNone")} />
    </View>
  );
}

function SliderSpecimen(props: PreviewRendererProps): JSX.Element {
  const value = signal(42);
  const disabled = props.state === "disabled";
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Icon name="play" size={16} tint={token("muted-foreground")} />
        <View style={{ flex: 1 }}>
          <GlassSlider label={t("catalog.spec.slider.label")} value={value()} onChange={(next) => value.set(next)} disabled={disabled} />
        </View>
        <Text style={{ width: 32, textAlign: "right", fontSize: 13, fontWeight: "600", color: token("foreground") }}>{value()}</Text>
      </View>
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : t("catalog.spec.slider.note", { value: String(value()) })} />
    </View>
  );
}

function ListboxSpecimen(props: PreviewRendererProps): JSX.Element {
  const multiple = props.variantId === "multiple";
  const disabled = props.state === "disabled";
  const empty = props.state === "empty";
  const single = signal<string | string[] | null>("metrics");
  const multi = signal<string | string[] | null>(["logs"]);
  const groups: ListboxItem[] = [
    { id: "overview", label: t("catalog.spec.listbox.overview"), description: t("catalog.spec.listbox.overviewDetail"), icon: "layers", group: t("catalog.spec.listbox.groupGeneral") },
    { id: "metrics", label: t("catalog.spec.listbox.metrics"), description: t("catalog.spec.listbox.metricsDetail"), icon: "activity", group: t("catalog.spec.listbox.groupGeneral") },
    { id: "billing", label: t("catalog.spec.listbox.billing"), description: t("catalog.spec.listbox.billingDetail"), icon: "circle-check", disabled: true, group: t("catalog.spec.listbox.groupAccount") },
    { id: "members", label: t("catalog.spec.listbox.members"), description: t("catalog.spec.listbox.membersDetail"), icon: "sparkles", group: t("catalog.spec.listbox.groupAccount") },
  ];
  const columns: ListboxItem[] = [
    { id: "logs", label: t("catalog.spec.listbox.logs"), icon: "file-text" },
    { id: "traces", label: t("catalog.spec.listbox.traces"), icon: "activity" },
    { id: "metrics", label: t("catalog.spec.listbox.metrics"), icon: "layers", disabled: true },
    { id: "alerts", label: t("catalog.spec.listbox.alerts"), icon: "bell" },
  ];
  const label = (value: string | string[] | null) => (Array.isArray(value) ? value.join(", ") || t("catalog.spec.common.empty") : value ?? t("catalog.spec.common.empty"));
  return (
    <View style={{ gap: 12, width: "100%", maxWidth: 380, alignItems: "flex-start" }}>
      <Listbox
        testID="preview-listbox"
        items={empty ? [] : multiple ? columns : groups}
        value={multiple ? multi() : single()}
        onChange={(next) => (multiple ? multi.set(next) : single.set(next))}
        multiple={multiple}
        disabled={disabled}
        accessibilityLabel={multiple ? t("catalog.spec.listbox.multiLabel") : t("catalog.spec.listbox.label")}
        empty={<Text style={{ paddingHorizontal: 9, paddingVertical: 10, fontSize: 12.5, color: token("muted-foreground") }}>{t("catalog.spec.common.empty")}</Text>}
      />
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : multiple ? t("catalog.spec.listbox.multiNote", { value: label(multi()) }) : t("catalog.spec.listbox.note", { value: label(single()) })} />
    </View>
  );
}

export const selectionRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Switch: SwitchSpecimen,
  Checkbox: CheckboxSpecimen,
  Radio: RadioSpecimen,
  Slider: SliderSpecimen,
  Listbox: ListboxSpecimen,
};
