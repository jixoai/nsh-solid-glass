// Liquid Glass specimens: the real public controls on this host. The tier
// readout is the same helper the component uses, so the bay never claims a
// material the platform does not have. On web the default is the Solid Glass
// fallback; the entry states that instead of showing a fake lens.

import { platform, signal, Text, token, View, type JSX } from "nsh";
import { t } from "nsh/i18n";
import { LiquidButton, LiquidMenu, liquidTier, type LiquidMaterial } from "../../sg/kit/liquid";
import type { MenuAction } from "../../sg/kit/overlays";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function tierNow(): string {
  return liquidTier({ terminal: platform.idiom === "terminal" });
}

function LiquidButtonSpecimen(props: PreviewRendererProps): JSX.Element {
  const presses = signal(0);
  const tone: "glass" | "primary" | "destructive" = props.variantId === "primary" || props.variantId === "destructive" ? props.variantId : "glass";
  const material: LiquidMaterial = props.variantId === "clear" ? "clear" : "regular";
  const shape: "capsule" | "rounded" = props.variantId === "rounded" ? "rounded" : "capsule";
  const disabled = props.state === "disabled";
  const loading = props.state === "loading";
  const label = () =>
    loading
      ? t("catalog.spec.liquid.buttonSaving")
      : tone === "destructive"
        ? t("catalog.spec.liquid.buttonDelete")
        : tone === "primary"
          ? t("catalog.spec.liquid.buttonContinue")
          : t("catalog.spec.liquid.buttonSave");
  return (
    <View style={{ gap: 12, alignItems: "center" }}>
      <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("catalog.spec.liquid.tier", { tier: tierNow() })}</Text>
      <LiquidButton
        testID="preview-liquid-button"
        label={label()}
        icon={loading ? "loader-circle" : tone === "destructive" ? "trash" : tone === "primary" ? "chevron-right" : "sparkles"}
        tone={tone}
        material={material}
        shape={shape}
        size="md"
        loading={loading}
        disabled={disabled}
        onPress={() => presses.set(presses() + 1)}
      />
      <LiveNote text={disabled ? t("catalog.spec.liquid.noteDisabled") : loading ? t("catalog.spec.liquid.noteBusy") : t("catalog.spec.liquid.notePress", { count: String(presses()) })} />
    </View>
  );
}

function LiquidMenuSpecimen(props: PreviewRendererProps): JSX.Element {
  const open = signal(false);
  const last = signal("");
  const placement = props.variantId === "top" ? "top" : "bottom";
  const items: MenuAction[] = [
    { id: "rename", label: t("catalog.spec.liquid.rename"), icon: "pencil", shortcut: "⌘R", onSelect: () => last.set(t("catalog.spec.liquid.rename")) },
    { id: "duplicate", label: t("catalog.spec.liquid.duplicate"), icon: "copy", separatorBefore: true, onSelect: () => last.set(t("catalog.spec.liquid.duplicate")) },
    { id: "delete", label: t("catalog.spec.liquid.delete"), icon: "trash", destructive: true, separatorBefore: true, onSelect: () => last.set(t("catalog.spec.liquid.delete")) },
  ];
  return (
    <View style={{ gap: 12, alignItems: "center" }}>
      <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("catalog.spec.liquid.tier", { tier: tierNow() })}</Text>
      <LiquidMenu
        testID="preview-liquid-menu"
        open={open()}
        onOpenChange={(next) => open.set(next)}
        placement={placement}
        align="start"
        expand={props.variantId !== "instant"}
        items={items}
        trigger={<LiquidButton testID="preview-liquid-menu-trigger" label={t("catalog.spec.liquid.menuTrigger")} icon="ellipsis" />}
      />
      <LiveNote text={last() ? t("catalog.spec.liquid.menuNote", { value: last() }) : open() ? t("catalog.spec.liquid.menuOpen") : t("catalog.spec.liquid.menuClosed")} />
      <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("catalog.spec.liquid.menuNoteLimit")}</Text>
    </View>
  );
}

export const liquidRenderers: Readonly<Record<string, PreviewRenderer>> = {
  LiquidButton: LiquidButtonSpecimen,
  LiquidMenu: LiquidMenuSpecimen,
};
