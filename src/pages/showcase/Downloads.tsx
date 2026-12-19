import { signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { Icon } from "../../sg/Icon";
import { GlassProgress } from "../../sg/controls";
import { Btn, Chip, Dot, Pane, Panel } from "../../sg/ui";
import { corners, ink } from "../../sg/materials";
import { containerQuery } from "../../sg/container";
import { downloadList, downloadQueue, type DownloadItem } from "./data";

type DownState = DownloadItem["state"];

const stateKeys: Record<DownState, "showcase.downloads.state.downloading" | "showcase.downloads.state.verifying" | "showcase.downloads.state.installing" | "showcase.downloads.state.done" | "showcase.downloads.state.failed" | "showcase.downloads.state.paused"> = {
  downloading: "showcase.downloads.state.downloading",
  verifying: "showcase.downloads.state.verifying",
  installing: "showcase.downloads.state.installing",
  done: "showcase.downloads.state.done",
  failed: "showcase.downloads.state.failed",
  paused: "showcase.downloads.state.paused",
};

function Row(props: { item: DownloadItem; phase: DownState; progress: number; stacked?: boolean; act: (next: DownState) => void; retry: () => void }) {
  const item = props.item;
  const active = props.phase === "downloading" || props.phase === "verifying" || props.phase === "installing";
  return (
    <View style={{ paddingHorizontal: 14, paddingVertical: 12, gap: 8, borderTopWidth: 1, borderTopColor: token("border") }}>
      <View style={{ flexDirection: props.stacked ? "column" : "row", alignItems: props.stacked ? "stretch" : "center", gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: props.stacked ? undefined : 1, minWidth: 0 }}>
          <View style={{ width: 32, height: 32, ...corners(9), alignItems: "center", justifyContent: "center", ...ink() }}>
            <Icon name={props.phase === "failed" ? "triangle-alert" : props.phase === "done" ? "check" : "download"} size={15} tint={token("primary-foreground")} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
              <Text style={{ fontSize: 13.5, fontWeight: "600", color: token("foreground") }}>{item.name}</Text>
              <Chip label={`v${item.version}`} tone="outline" />
              <Chip label={t(stateKeys[props.phase])} tone={props.phase === "failed" ? "destructive" : props.phase === "done" ? "default" : "secondary"} />
            </View>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{item.size} · {active ? item.speed : props.phase === "failed" ? t("showcase.downloads.breakpointKept") : "—"}</Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          <If when={active}>
            <Btn kind="secondary" size="sm" icon="pause" label={t("showcase.downloads.pause")} onPress={() => props.act("paused")} />
          </If>
          <If when={props.phase === "paused"}>
            <Btn kind="secondary" size="sm" icon="play" label={t("showcase.downloads.resume")} onPress={() => props.act("downloading")} />
          </If>
          <If when={props.phase === "failed"}>
            <Btn kind="primary" size="sm" icon="refresh-cw" label={t("showcase.downloads.retry")} onPress={props.retry} />
          </If>
          <Btn kind="ghost" size="sm" icon="x" label={t("showcase.downloads.remove")} onPress={() => props.act("done")} />
        </View>
      </View>
      <If when={props.phase !== "done"}>
        <GlassProgress value={props.progress} label={t("showcase.common.installProgress", { name: item.name })} height={6} />
      </If>
      <If when={props.phase === "failed"}>
        <Text style={{ fontSize: 11.5, color: token("destructive") }}>{item.error}</Text>
      </If>
    </View>
  );
}

export function DownloadsPage() {
  const q = containerQuery();
  const stacked = () => q.narrow(760);
  const phases = signal<Record<string, DownState>>(Object.fromEntries(downloadQueue.map((d) => [d.id, d.state])));
  const progress = signal<Record<string, number>>(Object.fromEntries(downloadQueue.map((d) => [d.id, d.progress])));
  const toast = signal("");

  const setPhase = (id: string, p: DownState) => phases.set({ ...phases(), [id]: p });
  const setProgress = (id: string, n: number) => progress.set({ ...progress(), [id]: n });

  const retry = (item: DownloadItem) => {
    setPhase(item.id, "downloading");
    setProgress(item.id, 4);
    setTimeout(() => setProgress(item.id, 46), 350);
    setTimeout(() => {
      setProgress(item.id, 100);
      setPhase(item.id, "verifying");
    }, 850);
    setTimeout(() => {
      setPhase(item.id, "done");
      toast.set(t("showcase.downloads.retryDone", { name: item.name }));
    }, 1400);
  };

  return (
    <View style={{ gap: 16 }} onLayout={q.onLayout}>
      <View style={{ flexDirection: stacked() ? "column" : "row", alignItems: stacked() ? "stretch" : "flex-end", gap: 10, flexWrap: "wrap" }}>
        <View style={{ flex: stacked() ? undefined : 1, minWidth: 0, gap: 4 }}>
          <Text style={{ fontSize: 24, fontWeight: "750", letterSpacing: -0.4, color: token("foreground") }}>{t("showcase.downloads.title")}</Text>
          <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{t("showcase.downloads.subtitle")}</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <Chip label={t("showcase.downloads.activeCount")} />
          <Chip label={t("showcase.downloads.failedCount")} tone="destructive" />
          <Btn kind="ghost" size="sm" label={t("showcase.downloads.pauseAll")} icon="pause" />
        </View>
      </View>

      <Panel style={{ padding: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10, flexWrap: "wrap" }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t("showcase.downloads.queue")}</Text>
          <View style={{ flex: 1 }} />
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("showcase.downloads.queueSummary", { count: String(downloadQueue.length), size: "203.8" })}</Text>
        </View>
        <Each of={downloadList()}>
          {(item) => (
            <Row
              item={item()}
              stacked={stacked()}
              phase={phases()[item().id] ?? "done"}
              progress={progress()[item().id] ?? 0}
              act={(next) => {
                setPhase(item().id, next);
                if (next === "downloading") setProgress(item().id, Math.max(progress()[item().id] ?? 0, 20));
              }}
              retry={() => retry(item())}
            />
          )}
        </Each>
      </Panel>

      <View style={{ flexDirection: stacked() ? "column" : "row", gap: 14 }}>
        <Pane style={{ flex: 1, minWidth: 0, padding: 16, gap: 6 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: token("card-foreground") }}>{t("showcase.downloads.diskTitle")}</Text>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("showcase.downloads.diskDetail")}</Text>
          <GlassProgress value={38} label={t("showcase.downloads.diskTitle")} height={8} trackStyle={{ marginTop: 4 }} />
          <View style={{ flexDirection: "row", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
            <Btn kind="secondary" size="sm" label={t("showcase.downloads.clearCompleted")} icon="trash" />
            <Btn kind="ghost" size="sm" label={t("showcase.downloads.openCache")} icon="folder-input" />
          </View>
        </Pane>
        <Pane style={{ flex: 1, minWidth: 0, padding: 16, gap: 6 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: token("card-foreground") }}>{t("showcase.downloads.integrityTitle")}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Dot tone="ok" />
            <Text style={{ flex: 1, minWidth: 0, fontSize: 12, color: token("muted-foreground") }}>{t("showcase.downloads.integrityOk")}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Dot tone="warn" />
            <Text style={{ flex: 1, minWidth: 0, fontSize: 12, color: token("muted-foreground") }}>{t("showcase.downloads.integrityWarn")}</Text>
          </View>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground"), marginTop: 4 }}>{t("showcase.downloads.integrityNote")}</Text>
        </Pane>
      </View>

      <If when={toast() !== ""}>
        <Panel style={{ paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap", alignSelf: "flex-start" }}>
          <Icon name="circle-check" size={15} tint={token("success")} />
          <Text style={{ fontSize: 12.5, color: token("foreground") }}>{toast()}</Text>
          <View role="button" accessibilityLabel={t("shell.close")} onPress={() => toast.set("")} style={{ padding: 3 }}>
            <Icon name="x" size={13} tint={token("muted-foreground")} />
          </View>
        </Panel>
      </If>
    </View>
  );
}
