// Action specimens: the kit's press targets.

import { type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { Button as BaseButton } from "nsh/base";
import { Icon } from "../../sg/Icon";
import { Button, IconButton, Link, Toggle, ToggleGroup } from "../../sg/kit/base";
import { control, corners, hovered, primary, R, toneInk } from "../../sg/materials";
import { MOTION, motion } from "../../sg/motion";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function ButtonSpecimen(props: PreviewRendererProps): JSX.Element {
  const presses = signal(0);
  const disabled = props.state === "disabled";
  const loading = props.state === "loading";
  // The two slot variants use the real kit Button so the custom icon boxes
  // and the pill shape's optical end padding are what a consumer gets.
  if (props.variantId === "pill" || props.variantId === "custom-icon") {
    const pill = props.variantId === "pill";
    return (
      <View style={{ gap: 14, alignItems: "flex-start" }}>
        <Button
          testID="preview-button-slot"
          variant={pill ? "primary" : "secondary"}
          shape={pill ? "pill" : "control"}
          label={pill ? t("preview.spec.button.install") : t("preview.spec.button.checkUpdates")}
          icon={pill ? "download" : <View testID="preview-button-head-mark" style={{ width: 10, height: 10, backgroundColor: token("brand") }} />}
          iconRight={
            pill
              ? "chevron-right"
              : <View testID="preview-button-tail-mark" style={{ width: 10, height: 10, backgroundColor: token("brand") }} />
          }
          loading={loading}
          disabled={disabled}
          onPress={() => presses.set(presses() + 1)}
        />
        <LiveNote
          tone={disabled || loading ? "muted" : "ok"}
          text={
            disabled
              ? t("preview.spec.button.noteDisabled")
              : loading
                ? t("preview.spec.button.noteBusy")
                : t("preview.spec.button.notePresses", { count: String(presses()) })
          }
        />
      </View>
    );
  }
  const kind = props.variantId === "primary" || props.variantId === "outline" || props.variantId === "ghost" || props.variantId === "destructive" ? props.variantId : "secondary";
  const buttonBase = () =>
    kind === "primary"
      ? { ...primary(), ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity") }
      : kind === "secondary"
        ? control()
        : kind === "outline"
          ? { ...corners(R.control), boxShadow: `inset 0 0 0 1px ${token("border")}`, ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow") }
          : kind === "destructive"
            ? {
                ...corners(R.control),
                backgroundColor: `color-mix(in oklab, ${token("destructive")} 12%, transparent)`,
                boxShadow: `inset 0 1px 0 color-mix(in oklab, ${token("destructive")} 26%, transparent), inset 0 0 0 1px color-mix(in oklab, ${token("destructive")} 18%, transparent)`,
                ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
              }
            : { ...corners(R.control), ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor") };
  const buttonHover = () =>
    props.state === "hover"
      ? kind === "primary"
        ? { opacity: 0.94 }
        : kind === "destructive"
          ? { backgroundColor: `color-mix(in oklab, ${token("destructive")} 18%, transparent)` }
          : { backgroundColor: token("hover") }
      : {};
  const buttonRing = () =>
    props.state === "focus"
      ? { padding: 2, ...corners(R.control + 2), boxShadow: `0 0 0 1px ${token("focus-line")}` }
      : { padding: 2, ...corners(R.control + 2) };
  const label = () => (loading ? t("preview.spec.button.installing") : kind === "primary" ? t("preview.spec.button.install") : kind === "destructive" ? t("preview.spec.button.remove") : t("preview.spec.button.checkUpdates"));
  const icon = loading ? "loader-circle" : kind === "primary" ? "download" : kind === "destructive" ? "trash" : "refresh-cw";
  const ink = () => (kind === "primary" ? token("primary-foreground") : kind === "destructive" ? toneInk("destructive") : token("foreground"));

  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <View testID="preview-button-ring" style={buttonRing()}>
        <BaseButton
          disabled={disabled || loading}
          busy={loading}
          testID="preview-button"
          onPress={() => presses.set(presses() + 1)}
          accessibilityLabel={label()}
          style={[
            buttonBase(),
            buttonHover(),
            { paddingHorizontal: 14, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 6 },
            disabled ? { opacity: 0.4 } : {},
          ]}
        >
          <Icon name={icon} size={16} tint={ink()} />
          <Text style={{ fontSize: 14, fontWeight: "500", color: ink() }}>{label()}</Text>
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

function IconButtonSpecimen(props: PreviewRendererProps): JSX.Element {
  const presses = signal(0);
  const disabled = props.state === "disabled";
  const loading = props.state === "loading";
  const circle = props.variantId === "circle";
  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <IconButton icon="refresh-cw" accessibilityLabel={t("catalog.spec.iconButton.refresh")} shape={circle ? "circle" : "square"} loading={loading} disabled={disabled} onPress={() => presses.set(presses() + 1)} />
        <IconButton icon="share-2" accessibilityLabel={t("catalog.spec.iconButton.share")} variant="secondary" shape={circle ? "circle" : "square"} disabled={disabled} onPress={() => presses.set(presses() + 1)} />
      </View>
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : t("catalog.spec.common.press", { count: String(presses()) })} />
      <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.iconButton.note")}</Text>
    </View>
  );
}

function LinkSpecimen(props: PreviewRendererProps): JSX.Element {
  const tone = props.variantId === "brand" || props.variantId === "muted" ? props.variantId : "default";
  const disabled = props.state === "disabled";
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Link href="https://example.test/docs" label={t("catalog.spec.link.docs")} tone={tone} disabled={disabled} />
      <Link href="https://example.test/settings" label={t("catalog.spec.link.docs")} tone="muted" disabled={disabled} />
      <LiveNote text={disabled ? t("catalog.spec.link.noteDisabled") : t("catalog.spec.link.note")} />
    </View>
  );
}

function ToggleSpecimen(props: PreviewRendererProps): JSX.Element {
  const pressed = signal(false);
  const group = signal("list");
  const disabled = props.state === "disabled";
  if (props.variantId === "group") {
    return (
      <View style={{ gap: 12, alignItems: "flex-start" }}>
        <ToggleGroup
          options={[
            { value: "list", label: t("catalog.spec.toggle.list"), icon: "list" },
            { value: "grid", label: t("catalog.spec.toggle.grid"), icon: "table" },
            { value: "board", label: t("catalog.spec.toggle.board"), icon: "table-cells-split" },
          ]}
          value={group()}
          onChange={(value) => group.set(value)}
          disabled={disabled}
          accessibilityLabel={t("catalog.spec.toggle.view")}
        />
        <LiveNote text={t("catalog.spec.common.selected", { value: group() })} />
      </View>
    );
  }
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Toggle pressed={pressed()} onChange={(next) => pressed.set(next)} label={t("catalog.spec.toggle.bold")} icon="bold" disabled={disabled} />
        <Toggle pressed={false} onChange={() => {}} label={t("catalog.spec.toggle.italic")} icon="italic" disabled={disabled} />
      </View>
      <LiveNote text={pressed() ? t("catalog.spec.common.selected", { value: t("catalog.spec.toggle.bold") }) : t("catalog.spec.common.live")} />
    </View>
  );
}

export const actionRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Button: ButtonSpecimen,
  IconButton: IconButtonSpecimen,
  Link: LinkSpecimen,
  Toggle: ToggleSpecimen,
};
