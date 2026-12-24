// HUD specimens: the voice waveform, live transcript, default-deny inline
// consent bar and the RingMeter dial, mounted live from the public kit. Every
// label is a catalog.spec.hud.* key read at render time.

import { type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { InlineConfirm, LiveTranscript, RingMeter, Waveform, type RingMeterCore, type WaveformState } from "../../sg/kit/hud";
import { corners } from "../../sg/materials";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function WaveformSpecimen(props: PreviewRendererProps): JSX.Element {
  const variant = props.variantId;
  const error = props.state === "error";
  // The error state is the real WaveformState "error"; the other states follow
  // the selected variant. Loading/disabled are refused in the manifest.
  const state: WaveformState = error
    ? "error"
    : variant === "idle" || variant === "speaking" || variant === "permission" || variant === "listening"
      ? variant
      : "listening";
  const bars = state === "idle" || state === "permission" ? 9 : 20;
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
      <LiveNote text={t("catalog.spec.hud.waveformNote")} />
    </View>
  );
}

function LiveTranscriptSpecimen(props: PreviewRendererProps): JSX.Element {
  const partial = props.variantId !== "final";
  const empty = props.state === "empty";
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
        }}
      >
        <If when={!empty}>
          <LiveTranscript
            testID="preview-live-transcript"
            text={text()}
            partial={partial}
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
        text={empty ? t("catalog.spec.hud.transcriptEmptyNote") : t("catalog.spec.hud.transcriptNote")}
      />
    </View>
  );
}

function InlineConfirmSpecimen(props: PreviewRendererProps): JSX.Element {
  const outcomes = signal("");
  // One countdown for every declared state; the panel remounts the specimen
  // when the variant or state changes so a resolved card can be re-run.
  const countdown = 10;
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
        onConfirm={() => outcomes.set(t("catalog.spec.hud.outcomeAllow"))}
        onDeny={(reason) => outcomes.set(t("catalog.spec.hud.outcomeDeny", { reason: reason ?? "deny" }))}
      />
      <LiveNote
        tone={outcomes().includes(t("catalog.spec.hud.allow")) ? "ok" : outcomes() ? "bad" : "muted"}
        text={outcomes() ? t("catalog.spec.hud.confirmOutcome", { value: outcomes() }) : focused ? t("catalog.spec.hud.confirmFocusNote") : t("catalog.spec.hud.confirmNote")}
      />
    </View>
  );
}

function RingMeterSpecimen(props: PreviewRendererProps): JSX.Element {
  const core: RingMeterCore = props.variantId === "icon" || props.variantId === "count" ? props.variantId : "dot";
  const error = props.state === "error";
  const valueLabel = (percent: number) => t("catalog.spec.hud.ringValue", { value: String(percent) });
  const ringState: WaveformState = error ? "error" : core === "dot" ? "listening" : "idle";
  const ringProgress = error ? 0.18 : core === "dot" ? 0.62 : 0.42;
  const ringTone = error ? "destructive" : undefined;
  return (
    <View style={{ gap: 12, alignItems: "center" }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 20,
          paddingHorizontal: 18,
          paddingVertical: 16,
          backgroundColor: token("hud-fill"),
          ...corners(18),
        }}
      >
        <RingMeter
          testID="preview-ring-large"
          size={196}
          state={ringState}
          progress={ringProgress}
          core={core}
          icon="activity"
          tone={ringTone}
          valueLabel={valueLabel}
          accessibilityLabel={t("catalog.spec.hud.ringLabel")}
        />
        <RingMeter
          testID="preview-ring-small"
          size={96}
          state={ringState}
          progress={error ? 0.18 : core === "dot" ? 0.62 : 0.42}
          core={core}
          icon="activity"
          tone={ringTone}
          valueLabel={valueLabel}
          accessibilityLabel={t("catalog.spec.hud.ringLabel")}
        />
      </View>
      <LiveNote text={error ? t("catalog.spec.hud.ringErrorNote") : t(`catalog.spec.hud.ringNote.${core}`)} />
    </View>
  );
}

export const hudRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Waveform: WaveformSpecimen,
  LiveTranscript: LiveTranscriptSpecimen,
  InlineConfirm: InlineConfirmSpecimen,
  RingMeter: RingMeterSpecimen,
};
