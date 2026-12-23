// Feedback specimens: inline messages, empty states and progress.

import { type JSX, signal, Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { Alert, Empty } from "../../sg/kit/base";
import { GlassProgress } from "../../sg/controls";
import { Btn, Chip } from "../../sg/ui";
import { ErrorLine, LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function AlertSpecimen(props: PreviewRendererProps): JSX.Element {
  const error = props.state === "error";
  const baseTone = props.variantId === "success" || props.variantId === "warning" || props.variantId === "destructive" ? props.variantId : "info";
  // The error state is a destructive alert with its own failure copy.
  const tone = error ? "destructive" : baseTone;
  const retries = signal(0);
  return (
    <View style={{ gap: 12, width: "100%" }}>
      <Alert
        testID="preview-alert"
        tone={tone}
        icon={error ? "triangle-alert" : undefined}
        title={error ? t("catalog.spec.alert.errorTitle") : t("catalog.spec.alert.title")}
        description={error ? t("catalog.spec.alert.errorBody") : t("catalog.spec.alert.body")}
        action={<Btn label={t("catalog.spec.alert.action")} kind="secondary" size="sm" onPress={() => retries.set(retries() + 1)} />}
      />
      <LiveNote text={error ? t("catalog.spec.alert.noteError", { count: String(retries()) }) : t("catalog.spec.alert.note", { count: String(retries()) })} />
    </View>
  );
}

function EmptySpecimen(props: PreviewRendererProps): JSX.Element {
  const opened = signal(0);
  const empty = props.state === "empty";
  return (
    <View style={{ gap: 12, width: "100%" }}>
      <Empty
        testID="preview-empty"
        icon={empty ? undefined : "inbox"}
        title={t(empty ? "catalog.spec.empty.compactTitle" : "catalog.spec.empty.title")}
        description={t(empty ? "catalog.spec.empty.compactBody" : "catalog.spec.empty.body")}
        action={empty ? undefined : <Btn label={t("catalog.spec.empty.action")} kind="primary" size="sm" onPress={() => opened.set(opened() + 1)} />}
      />
      <LiveNote text={empty ? t("catalog.spec.empty.noteCompact") : opened() > 0 ? t("catalog.spec.common.press", { count: String(opened()) }) : t("catalog.spec.empty.note")} />
    </View>
  );
}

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
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>{label}</Text>
        <Chip label={indeterminate ? t("preview.spec.progress.working") : `${value()}%`} tone={error ? "destructive" : "secondary"} />
      </View>
      <GlassProgress
        indeterminate={indeterminate}
        value={value()}
        label={label}
        height={8}
        indicatorStyle={error ? { backgroundColor: token("destructive") } : undefined}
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

/** A small helper kept here so the file has one typed map. */
export type FeedbackKeys = TranslationKey;

export const feedbackRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Alert: AlertSpecimen,
  Empty: EmptySpecimen,
  Progress: ProgressSpecimen,
};
