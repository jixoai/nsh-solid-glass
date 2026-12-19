import { signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { Icon } from "../../sg/Icon";
import { GlassField, GlassProgress } from "../../sg/controls";
import { Btn, Chip, Dot, Pane, PopoverPane } from "../../sg/ui";
import { control, corners, hovered, panel, pressed, selected } from "../../sg/materials";
import { MOTION, motion, popupMotion } from "../../sg/motion";
import { containerQuery } from "../../sg/container";
import { categoryIds, categoryLabel, componentCount, componentList, kindLabel, type CategoryId, type ComponentItem } from "./data";

type Phase = "idle" | "downloading" | "verifying" | "done" | "failed";

function Card(props: { item: ComponentItem; phase: Phase; progress: number; install: () => void; open: () => void; stacked?: boolean }) {
  const item = props.item;
  const busy = props.phase === "downloading" || props.phase === "verifying";
  const status = () =>
    !item.online
      ? t("showcase.common.offline")
      : item.installed
        ? item.version !== item.latest
          ? t("showcase.common.updateAvailable", { version: item.latest })
          : t("showcase.common.installed", { version: item.version })
        : t("showcase.common.notInstalled");
  return (
    <Pane style={{ padding: 16, gap: 12, flexBasis: props.stacked ? "100%" : "48%", flexGrow: 1, minWidth: props.stacked ? 0 : 340, opacity: item.online ? 1 : 0.55, ...motion(MOTION.base, MOTION.ease, "opacity") }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 11 }}>
        <View style={{ ...control(), width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
          <Icon name={item.icon} size={19} tint={token("foreground")} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Text style={{ fontSize: 16, fontWeight: "600", color: token("card-foreground") }}>{item.name}</Text>
            <Chip label={kindLabel(item.kind)} tone="outline" />
          </View>
          <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap" }}>
            <Each of={item.categories}>{(c) => <Chip label={c()} />}</Each>
          </View>
        </View>
        <View role="button" accessibilityLabel={t("showcase.common.moreActions")} style={{ padding: 5, ...corners(7) }} hoverStyle={hovered()} activeStyle={pressed}>
          <Icon name="ellipsis" size={16} tint={token("muted-foreground")} />
        </View>
      </View>

      <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground"), minHeight: 38 }}>{item.description}</Text>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
        <Dot tone={!item.online ? "muted" : item.installed ? "ok" : "muted"} />
        <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{status()}</Text>
        <View style={{ flex: 1 }} />
        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{item.size}</Text>
      </View>

      <If when={busy}>
        <View style={{ gap: 5 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{props.phase === "verifying" ? t("showcase.common.verifying") : t("showcase.common.downloading")}</Text>
            <Text style={{ fontSize: 11.5, color: token("foreground") }}>{props.progress}%</Text>
          </View>
          <GlassProgress value={props.progress} label={t("showcase.common.installProgress", { name: item.name })} height={6} />
        </View>
      </If>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
        <If when={item.online && !item.installed}>
          <Btn kind="primary" size="sm" icon="download" label={props.phase === "downloading" ? t("showcase.common.downloading") : t("showcase.common.install")} disabled={busy} onPress={props.install} />
          <Btn kind="secondary" size="sm" icon="refresh-cw" label={t("showcase.common.checkUpdates")} disabled={busy} onPress={props.install} />
        </If>
        <If when={item.installed}>
          <Btn kind="primary" size="sm" icon="play" label={t("showcase.common.open")} onPress={props.open} />
          <If when={item.version !== item.latest}>
            <Btn kind="secondary" size="sm" icon="arrow-up" label={t("showcase.common.updateTo", { version: item.latest })} disabled={busy} onPress={props.install} />
          </If>
          <If when={item.version === item.latest}>
            <Btn kind="secondary" size="sm" icon="refresh-cw" label={t("showcase.common.checkUpdates")} onPress={props.install} />
          </If>
        </If>
        <If when={!item.online}>
          <Chip label={t("showcase.common.offlineHint")} tone="outline" />
        </If>
        <View style={{ flex: 1 }} />
        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("showcase.store.latest", { version: item.latest })}</Text>
      </View>
    </Pane>
  );
}

export function StorePage() {
  const q = containerQuery();
  const stacked = () => q.narrow(720);
  const cat = signal<CategoryId>("all");
  const query = signal("");
  const phases = signal<Record<string, Phase>>({});
  const progress = signal<Record<string, number>>({});
  const toast = signal("");

  const matches = () =>
    componentList().filter(
      (c) =>
        (cat() === "all" || c.categoryIds.includes(cat())) &&
        (query().trim() === "" || c.name.toLowerCase().includes(query().trim().toLowerCase()) || c.description.includes(query().trim())),
    );

  const setPhase = (id: string, p: Phase) => phases.set({ ...phases(), [id]: p });
  const setProgress = (id: string, n: number) => progress.set({ ...progress(), [id]: n });

  const install = (item: ComponentItem) => {
    if (phases()[item.id] === "downloading") return;
    setPhase(item.id, "downloading");
    setProgress(item.id, 12);
    toast.set(t("showcase.common.installStarted", { name: item.name, version: item.latest }));
    setTimeout(() => setProgress(item.id, 58), 450);
    setTimeout(() => {
      setProgress(item.id, 100);
      setPhase(item.id, "verifying");
    }, 900);
    setTimeout(() => {
      setPhase(item.id, "done");
      toast.set(t("showcase.common.installDone", { name: item.name }));
    }, 1600);
  };

  return (
    <View style={{ gap: 16 }} onLayout={q.onLayout}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 2, flexWrap: "wrap" }}>
        <View style={{ width: 30, height: 30, ...corners(9), alignItems: "center", justifyContent: "center", backgroundColor: token("primary"), boxShadow: `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}` }}>
          <Text style={{ fontSize: 14, fontWeight: "800", color: token("primary-foreground") }}>{t("showcase.common.brandGlyph")}</Text>
        </View>
        <View style={{ gap: 0 }}>
          <Text style={{ fontSize: 17, fontWeight: "700", color: token("foreground") }}>{t("showcase.store.title")}</Text>
          <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("showcase.store.subtitle")}</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Chip label={t("showcase.store.count", { count: String(componentCount) })} tone="outline" />
        <View role="button" style={{ ...control(), padding: 7 }} accessibilityLabel={t("showcase.common.downloads")} hoverStyle={hovered()} activeStyle={pressed}>
          <Icon name="download" size={16} tint={token("foreground")} />
        </View>
        <View role="button" style={{ ...control(), padding: 7 }} accessibilityLabel={t("showcase.common.settings")} hoverStyle={hovered()} activeStyle={pressed}>
          <Icon name="settings" size={16} tint={token("foreground")} />
        </View>
      </View>

      <View style={{ ...panel(), flexDirection: stacked() ? "column" : "row", alignItems: "stretch", gap: 8, padding: 8, ...corners(13) }}>
        <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap", flex: 1 }}>
          <Each of={categoryIds}>
            {(id) => {
              const active = () => cat() === id();
              return (
                <View
                  role="button"
                  onPress={() => cat.set(id())}
                  hoverStyle={active() ? undefined : hovered()}
                  activeStyle={pressed}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    ...corners(999),
                    ...(active() ? selected() : {}),
                    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: active() ? "600" : "450", color: active() ? token("foreground") : token("muted-foreground") }}>
                    {categoryLabel(id())}
                    {id() !== "all" ? ` ${componentList().filter((x) => x.categoryIds.includes(id())).length}` : ""}
                  </Text>
                </View>
              );
            }}
          </Each>
        </View>
        <View style={{ width: stacked() ? "100%" : 280, minWidth: 0 }}>
          <GlassField value={query()} onChange={(v) => query.set(v)} placeholder={t("showcase.store.search")} icon="search" accessibilityLabel={t("showcase.store.search")} />
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap" }}>
        <Each of={matches()}>{(item) => <Card item={item()} stacked={stacked()} phase={phases()[item().id] ?? "idle"} progress={progress()[item().id] ?? 0} install={() => install(item())} open={() => toast.set(t("showcase.common.opening", { name: item().name }))} />}</Each>
      </View>

      <If when={matches().length === 0}>
        <Pane style={{ padding: 28, alignItems: "center", gap: 8 }}>
          <Icon name="inbox" size={26} tint={token("muted-foreground")} />
          <Text style={{ fontSize: 14, fontWeight: "600", color: token("foreground") }}>{t("showcase.store.emptyTitle")}</Text>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("showcase.store.emptyDetail")}</Text>
        </Pane>
      </If>

      <View style={{ ...panel(), flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 11, flexWrap: "wrap", ...corners(13), borderWidth: 1, borderColor: token("border"), borderStyle: "dashed" }}>
        <Icon name="folder-input" size={17} tint={token("muted-foreground")} />
        <Text style={{ fontSize: 12.5, color: token("muted-foreground"), flex: 1 }}>{t("showcase.store.dropHint")}</Text>
        <Btn kind="secondary" size="sm" label={t("showcase.store.chooseFile")} icon="folder-input" />
      </View>

      <If when={toast() !== ""}>
        <View style={{ position: "absolute", right: stacked() ? 12 : 18, bottom: 18, left: stacked() ? 12 : undefined }}>
          <PopoverPane style={{ paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 8, ...popupMotion() }}>
            <Icon name="circle-check" size={15} tint={token("success")} />
            <Text style={{ fontSize: 12.5, color: token("popover-foreground") }}>{toast()}</Text>
            <View role="button" accessibilityLabel={t("shell.close")} onPress={() => toast.set("")} style={{ padding: 3 }}>
              <Icon name="x" size={13} tint={token("muted-foreground")} />
            </View>
          </PopoverPane>
        </View>
      </If>
    </View>
  );
}
