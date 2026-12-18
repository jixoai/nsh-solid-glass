import { signal, Text, token, View } from "nsh";
import { Icon } from "../../sg/Icon";
import { Btn, Chip, Dot, Pane, Panel } from "../../sg/ui";
import { ink, well } from "../../sg/materials";
import { downloads, type DownloadItem } from "./data";

const stateLabel: Record<DownloadItem["state"], string> = {
  downloading: "下载中",
  verifying: "校验中",
  installing: "安装中",
  done: "已完成",
  failed: "失败",
  paused: "已暂停",
};

function Row(props: { item: DownloadItem; phase: DownloadItem["state"]; progress: number; act: (next: DownloadItem["state"]) => void; retry: () => void }) {
  const item = props.item;
  const active = props.phase === "downloading" || props.phase === "verifying" || props.phase === "installing";
  return (
    <View style={{ paddingHorizontal: 14, paddingVertical: 12, gap: 8, borderTopWidth: 1, borderTopColor: token("border") }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center", ...ink() }}>
          <Icon name={props.phase === "failed" ? "triangle-alert" : props.phase === "done" ? "check" : "download"} size={15} tint={token("primary-foreground")} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Text style={{ fontSize: 13.5, fontWeight: "600", color: token("foreground") }}>{item.name}</Text>
            <Chip label={`v${item.version}`} tone="outline" />
            <Chip label={stateLabel[props.phase]} tone={props.phase === "failed" ? "destructive" : props.phase === "done" ? "default" : "secondary"} />
          </View>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{item.size} · {active ? item.speed : props.phase === "failed" ? "断点已保留" : "—"}</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <If when={active}>
            <Btn kind="secondary" size="sm" icon="pause" label="暂停" onPress={() => props.act("paused")} />
          </If>
          <If when={props.phase === "paused"}>
            <Btn kind="secondary" size="sm" icon="play" label="继续" onPress={() => props.act("downloading")} />
          </If>
          <If when={props.phase === "failed"}>
            <Btn kind="primary" size="sm" icon="refresh-cw" label="重试" onPress={props.retry} />
          </If>
          <Btn kind="ghost" size="sm" icon="x" label="移除" onPress={() => props.act("done")} />
        </View>
      </View>
      <If when={props.phase !== "done"}>
        <View style={{ height: 6, borderRadius: 999, ...well() }}>
          <View style={{ width: `${props.progress}%`, height: 6, borderRadius: 999, ...ink() }} />
        </View>
      </If>
      <If when={props.phase === "failed"}>
        <Text style={{ fontSize: 11.5, color: token("destructive") }}>{item.error}</Text>
      </If>
    </View>
  );
}

export function DownloadsPage() {
  const phases = signal<Record<string, DownloadItem["state"]>>(Object.fromEntries(downloads.map((d) => [d.id, d.state])));
  const progress = signal<Record<string, number>>(Object.fromEntries(downloads.map((d) => [d.id, d.progress])));
  const toast = signal("");

  const setPhase = (id: string, p: DownloadItem["state"]) => phases.set({ ...phases(), [id]: p });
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
      toast.set(`${item.name} 重试成功`);
    }, 1400);
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: 24, fontWeight: "750", letterSpacing: -0.4, color: token("foreground") }}>下载与安装</Text>
          <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>单任务队列，断点续传；失败批次保留分片，重试不重下。</Text>
        </View>
        <Chip label="1 进行中" />
        <Chip label="1 失败" tone="destructive" />
        <Btn kind="ghost" size="sm" label="全部暂停" icon="pause" />
      </View>

      <Panel style={{ padding: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>队列</Text>
          <View style={{ flex: 1 }} />
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{downloads.length} 项 · 总计 203.8 MB</Text>
        </View>
        <Each of={downloads}>
          {(item) => (
            <Row
              item={item()}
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

      <View style={{ flexDirection: "row", gap: 14 }}>
        <Pane style={{ flex: 1, padding: 16, gap: 6 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: token("card-foreground") }}>磁盘与缓存</Text>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>下载缓存 412 MB · 已安装组件 1.2 GB · 可用空间 84 GB</Text>
          <View style={{ height: 8, borderRadius: 999, ...well(), marginTop: 4 }}>
            <View style={{ width: "38%", height: 8, borderRadius: 999, ...ink() }} />
          </View>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
            <Btn kind="secondary" size="sm" label="清理已完成" icon="trash" />
            <Btn kind="ghost" size="sm" label="打开缓存目录" icon="folder-input" />
          </View>
        </Pane>
        <Pane style={{ flex: 1, padding: 16, gap: 6 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: token("card-foreground") }}>完整性</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Dot tone="ok" />
            <Text style={{ fontSize: 12, color: token("muted-foreground") }}>已安装组件全部通过 SHA-256 校验</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Dot tone="warn" />
            <Text style={{ fontSize: 12, color: token("muted-foreground") }}>1 个失败任务保留断点，等待重试</Text>
          </View>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground"), marginTop: 4 }}>签名校验在安装前执行；失败即整批不写。</Text>
        </Pane>
      </View>

      <If when={toast() !== ""}>
        <Panel style={{ paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start" }}>
          <Icon name="circle-check" size={15} tint={token("success")} />
          <Text style={{ fontSize: 12.5, color: token("foreground") }}>{toast()}</Text>
          <View role="button" onPress={() => toast.set("")} style={{ padding: 3 }}>
            <Icon name="x" size={13} tint={token("muted-foreground")} />
          </View>
        </Panel>
      </If>
    </View>
  );
}
