// HUD specimens: the voice waveform, live transcript and default-deny inline
// consent bar, mounted live from the public kit. Every label is a
// catalog.spec.hud.* key read at render time.

import { type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { InlineConfirm, LiveTranscript, Waveform, type WaveformState } from "../../sg/kit/hud";
import { corners } from "../../sg/materials";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function WaveformSpecimen(props: PreviewRendererProps): JSX.Element {
  const variant = props.variantId;
  const state: WaveformState =
    variant === "idle" || variant === "speaking" || variant === "permission" || variant === "listening"
      ? variant
      : "listening";
  const bars = state === "idle" || state === "permission" ? 9 : 20;
  const disabled = props.state === "disabled";
  const loading = props.state === "loading";
  const error = props.state === "error";
  const width = state === "idle" || state === "permission" ? 44 : 94;
  const height = state === "idle" || state === "permission" ? 20 : 28;
  return (
    <View style={{ gap: 12, alignItems: "center" }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingHorizontal: 14,
          paddingVertical: 10,
          backgroundColor: token("hud-fill"),
          ...corners(12),
          opacity: disabled ? 0.48 : 1,
        }}
      >
        <Waveform
          testID="preview-waveform"
          state={state}
          bars={bars}
          width={width}
          height={height}
          barWidth={state === "idle" || state === "permission" ? 2 : 2.5}
          gap={2}
          tone={error ? "destructive" : undefined}
          accessibilityLabel={t("catalog.spec.hud.waveformLabel")}
        />
        <Text style={{ fontSize: 12, color: token("muted-foreground"), letterSpacing: 0.18 }}>{error ? t("catalog.spec.hud.waveform.error") : t(`catalog.spec.hud.waveform.${state}`)}</Text>
      </View>
      <LiveNote text={loading ? t("catalog.spec.common.live") : disabled ? t("catalog.spec.common.disabled") : t("catalog.spec.hud.waveformNote")} />
    </View>
  );
}

function LiveTranscriptSpecimen(props: PreviewRendererProps): JSX.Element {
  const partial = props.variantId !== "final";
  const empty = props.state === "empty";
  const loading = props.state === "loading";
  const disabled = props.state === "disabled";
  const text = () =>
    empty
      ? ""
      : partial
        ? t("catalog.spec.hud.transcriptPartial")
        : t("catalog.spec.hud.transcriptFinal");
  return (
    <View style={{ gap: 10, width: "100%", maxWidth: 360, alignItems: "flex-start" }}>
      <View
        style={{
          width: "100%",
          paddingHorizontal: 14,
          paddingVertical: 12,
          backgroundColor: token("hud-fill"),
          ...corners(14),
          opacity: disabled ? 0.48 : 1,
        }}
      >
        <If when={!empty}>
          <LiveTranscript
            testID="preview-live-transcript"
            text={text()}
            partial={partial || loading}
            maxLines={2}
            label={t("catalog.spec.hud.transcriptLabel")}
            expandLabel={t("catalog.spec.hud.expand")}
            collapseLabel={t("catalog.spec.hud.collapse")}
          />
        </If>
        <If when={empty}>
          <Text testID="preview-live-transcript-empty" style={{ fontSize: 13, color: token("muted-foreground") }}>
            {t("catalog.spec.common.empty")}
          </Text>
        </If>
      </View>
      <LiveNote
        text={
          empty
            ? t("catalog.spec.hud.transcriptEmptyNote")
            : disabled
              ? t("catalog.spec.common.disabled")
              : t("catalog.spec.hud.transcriptNote")
        }
      />
    </View>
  );
}

function InlineConfirmSpecimen(props: PreviewRendererProps): JSX.Element {
  const outcomes = signal("");
  // One countdown for every declared state; the panel remounts the specimen
  // when the variant or state changes so a resolved card can be re-run.
  const countdown = 10;
  const disabled = props.state === "disabled";
  const focused = props.state === "focus";
  return (
    <View style={{ gap: 10, width: "100%", maxWidth: 520, alignItems: "flex-start" }}>
      <InlineConfirm
        testID="preview-inline-confirm"
        title={t("catalog.spec.hud.confirmTitle")}
        summary={t("catalog.spec.hud.confirmSummary")}
        countdown={countdown}
        countdownLabel={(seconds) => t("catalog.spec.hud.countdown", { value: String(seconds) })}
        confirmLabel={t("catalog.spec.hud.allow")}
        denyLabel={t("catalog.spec.hud.deny")}
        denyKeyHint="esc"
        initialFocus={focused ? "confirm" : "deny"}
        surfaceOptions={disabled ? { opaque: true } : undefined}
        onConfirm={() => outcomes.set(t("catalog.spec.hud.outcomeAllow"))}
        onDeny={(reason) => outcomes.set(t("catalog.spec.hud.outcomeDeny", { reason: reason ?? "deny" }))}
        style={{ opacity: disabled ? 0.6 : 1 }}
      />
      <LiveNote
        tone={outcomes().includes(t("catalog.spec.hud.allow")) ? "ok" : outcomes() ? "bad" : "muted"}
        text={outcomes() ? t("catalog.spec.hud.confirmOutcome", { value: outcomes() }) : t("catalog.spec.hud.confirmNote")}
      />
    </View>
  );
}

export const hudRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Waveform: WaveformSpecimen,
  LiveTranscript: LiveTranscriptSpecimen,
  InlineConfirm: InlineConfirmSpecimen,
};
