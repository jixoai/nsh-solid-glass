import { signal, Text, token, View } from "nsh";
import { Icon } from "../../sg/Icon";
import { Btn, Chip, Dot, Field, Pane, PopoverPane } from "../../sg/ui";
import { control, ink, hovered, panel, R, selected, well } from "../../sg/materials";
import { categories, components, kindLabel, type ComponentItem } from "./data";

type Phase = "idle" | "downloading" | "verifying" | "done" | "failed";

function Card(props: { item: ComponentItem; phase: Phase; progress: number; install: () => void; open: () => void }) {
  const item = props.item;
  const busy = props.phase === "downloading" || props.phase === "verifying";
  const status = !item.online ? "未上线" : item.installed ? (item.version !== item.latest ? `可更新 → ${item.latest}` : `已安装 v${item.version}`) : "未安装";
  return (
    <Pane style={{ padding: 16, gap: 12, flexBasis: "48%", flexGrow: 1, minWidth: 340, opacity: item.online ? 1 : 0.55 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 11 }}>
        <View style={{ width: 40, height: 40, borderRadius: R.control, alignItems: "center", justifyContent: "center", ...control() }}>
          <Icon name={item.icon} size={19} tint={token("foreground")} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Text style={{ fontSize: 16, fontWeight: "600", color: token("card-foreground") }}>{item.name}</Text>
            <Chip label={kindLabel[item.kind]} tone="outline" />
          </View>
          <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap" }}>
            <Each of={item.categories}>{(c) => <Chip label={c()} />}</Each>
          </View>
        </View>
        <View role="button" accessibilityLabel="More actions" style={{ padding: 5, borderRadius: 7 }} hoverStyle={hovered()}>
          <Icon name="ellipsis" size={16} tint={token("muted-foreground")} />
        </View>
      </View>

      <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground"), minHeight: 38 }}>{item.description}</Text>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
        <Dot tone={!item.online ? "muted" : item.installed ? "ok" : "muted"} />
        <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{status}</Text>
        <View style={{ flex: 1 }} />
        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{item.size}</Text>
      </View>

      <If when={busy}>
        <View style={{ gap: 5 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{props.phase === "verifying" ? "校验签名" : "下载中"}</Text>
            <Text style={{ fontSize: 11.5, color: token("foreground") }}>{props.progress}%</Text>
          </View>
          <View style={{ height: 6, borderRadius: 999, ...well() }}>
            <View style={{ width: `${props.progress}%`, height: 6, borderRadius: 999, ...ink() }} />
          </View>
        </View>
      </If>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
        <If when={item.online && !item.installed}>
          <Btn kind="primary" size="sm" icon="download" label={props.phase === "downloading" ? "下载中" : "安装"} disabled={busy} onPress={props.install} />
          <Btn kind="secondary" size="sm" icon="refresh-cw" label="检查更新" disabled={busy} onPress={props.install} />
        </If>
        <If when={item.installed}>
          <Btn kind="primary" size="sm" icon="play" label="打开" onPress={props.open} />
          <If when={item.version !== item.latest}>
            <Btn kind="secondary" size="sm" icon="arrow-up" label={`更新到 ${item.latest}`} disabled={busy} onPress={props.install} />
          </If>
          <If when={item.version === item.latest}>
            <Btn kind="secondary" size="sm" icon="refresh-cw" label="检查更新" onPress={props.install} />
          </If>
        </If>
        <If when={!item.online}>
          <Chip label="该组件尚未上线，敬请期待" tone="outline" />
        </If>
        <View style={{ flex: 1 }} />
        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>latest {item.latest}</Text>
      </View>
    </Pane>
  );
}

export function StorePage() {
  const cat = signal("全部");
  const query = signal("");
  const phases = signal<Record<string, Phase>>({});
  const progress = signal<Record<string, number>>({});
  const toast = signal("");

  const matches = () =>
    components.filter(
      (c) =>
        (cat() === "全部" || c.categories.includes(cat())) &&
        (query().trim() === "" || c.name.toLowerCase().includes(query().trim().toLowerCase()) || c.description.includes(query().trim())),
    );

  const setPhase = (id: string, p: Phase) => phases.set({ ...phases(), [id]: p });
  const setProgress = (id: string, n: number) => progress.set({ ...progress(), [id]: n });

  const install = (item: ComponentItem) => {
    if (phases()[item.id] === "downloading") return;
    setPhase(item.id, "downloading");
    setProgress(item.id, 12);
    toast.set(`开始安装 ${item.name} ${item.latest}`);
    setTimeout(() => setProgress(item.id, 58), 450);
    setTimeout(() => {
      setProgress(item.id, 100);
      setPhase(item.id, "verifying");
    }, 900);
    setTimeout(() => {
      setPhase(item.id, "done");
      toast.set(`${item.name} 已安装 · 签名校验通过`);
    }, 1600);
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 2 }}>
        <View style={{ width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: token("primary"), boxShadow: `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}` }}>
          <Text style={{ fontSize: 14, fontWeight: "800", color: token("primary-foreground") }}>F</Text>
        </View>
        <View style={{ gap: 0 }}>
          <Text style={{ fontSize: 17, fontWeight: "700", color: token("foreground") }}>FDE2E 中心</Text>
          <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>v0.1.12 · FDE2E™ · 本机软件工具中心</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Chip label="6 个组件" tone="outline" />
        <View role="button" style={{ ...control(), padding: 7 }} accessibilityLabel="Downloads">
          <Icon name="download" size={16} tint={token("foreground")} />
        </View>
        <View role="button" style={{ ...control(), padding: 7 }} accessibilityLabel="Settings">
          <Icon name="settings" size={16} tint={token("foreground")} />
        </View>
      </View>

      <View style={{ ...panel(), flexDirection: "row", alignItems: "center", gap: 8, padding: 8, borderRadius: 13 }}>
        <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap", flex: 1 }}>
          <Each of={categories}>
            {(c) => {
              const active = () => cat() === c();
              return (
                <View role="button" onPress={() => cat.set(c())} activeStyle={{ opacity: 0.75 }} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, ...(active() ? selected() : {}) }}>
                  <Text style={{ fontSize: 12.5, fontWeight: active() ? "600" : "450", color: active() ? token("foreground") : token("muted-foreground") }}>
                    {c()}
                    {c() !== "全部" ? ` ${components.filter((x) => x.categories.includes(c())).length}` : ""}
                  </Text>
                </View>
              );
            }}
          </Each>
        </View>
        <View style={{ width: 280 }}>
          <Field value={query()} onChange={(v) => query.set(v)} placeholder="搜索组件 / 关键词" icon="search" />
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap" }}>
        <Each of={matches()}>{(item) => <Card item={item()} phase={phases()[item().id] ?? "idle"} progress={progress()[item().id] ?? 0} install={() => install(item())} open={() => toast.set(`打开 ${item().name}`)} />}</Each>
      </View>

      <If when={matches().length === 0}>
        <Pane style={{ padding: 28, alignItems: "center", gap: 8 }}>
          <Icon name="inbox" size={26} tint={token("muted-foreground")} />
          <Text style={{ fontSize: 14, fontWeight: "600", color: token("foreground") }}>没有匹配的组件</Text>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>换个关键词，或选择「全部」分类。</Text>
        </Pane>
      </If>

      <View style={{ ...panel(), flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 13, borderWidth: 1, borderColor: token("border"), borderStyle: "dashed" }}>
        <Icon name="folder-input" size={17} tint={token("muted-foreground")} />
        <Text style={{ fontSize: 12.5, color: token("muted-foreground"), flex: 1 }}>拖入任意 FDE2E 组件 zip 到窗口任意位置，即可离线导入</Text>
        <Btn kind="secondary" size="sm" label="选择文件" icon="folder-input" />
      </View>

      <If when={toast() !== ""}>
        <View style={{ position: "absolute", right: 18, bottom: 18 }}>
          <PopoverPane style={{ paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Icon name="circle-check" size={15} tint={token("success")} />
            <Text style={{ fontSize: 12.5, color: token("popover-foreground") }}>{toast()}</Text>
            <View role="button" onPress={() => toast.set("")} style={{ padding: 3 }}>
              <Icon name="x" size={13} tint={token("muted-foreground")} />
            </View>
          </PopoverPane>
        </View>
      </If>
    </View>
  );
}
