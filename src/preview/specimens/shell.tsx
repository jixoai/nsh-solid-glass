// Primitive and shell specimens: the twelve UI primitives, Lucide icons, the
// progressive ramp, the brand mark, the language switch, both public layouts
// and the page stack.

import { type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { Icon, type IconName } from "../../sg/Icon";
import { buildRows, ProgressiveBlur } from "../../sg/progressive-blur";
import { GlassMark } from "../../sg/brand";
import { LanguageSwitcher } from "../../sg/language";
import { AppShell, type ShellItem } from "../../sg/layout";
import { NativeShell } from "../../sg/native-shell";
import { UnifiedShell } from "../../sg/unified-shell";
import { PageStack } from "../../sg/page-transition";
import { Btn, Chip, Demo, Divider, Dot, Field, Pane, Panel, PopoverPane, Row, Section, Swatch } from "../../sg/ui";
import { corners, R } from "../../sg/materials";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function PrimitivesSpecimen(): JSX.Element {
  const value = signal("solid-glass");
  return (
    <View style={{ gap: 12, width: "100%" }}>
      <Section title={t("catalog.spec.primitives.section")} detail={t("catalog.spec.primitives.sectionDetail")}>
        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
          <Pane style={{ padding: 12, minWidth: 120 }}>
            <Text style={{ fontSize: 12.5, color: token("card-foreground") }}>{t("catalog.spec.primitives.pane")}</Text>
          </Pane>
          <Panel style={{ padding: 12, minWidth: 120 }}>
            <Text style={{ fontSize: 12.5, color: token("foreground") }}>{t("catalog.spec.primitives.panel")}</Text>
          </Panel>
          <PopoverPane style={{ padding: 12, minWidth: 140 }}>
            <Text style={{ fontSize: 12.5, color: token("popover-foreground") }}>{t("catalog.spec.primitives.popoverPane")}</Text>
          </PopoverPane>
        </View>
      </Section>
      <Demo title={t("catalog.spec.primitives.demo")} detail={t("catalog.spec.primitives.demoDetail")}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Btn label={t("catalog.spec.primitives.pane")} kind="primary" size="sm" />
          <Btn label={t("catalog.spec.primitives.panel")} kind="secondary" size="sm" />
          <Btn label={t("catalog.spec.primitives.popoverPane")} kind="ghost" size="sm" />
          <Chip label={t("catalog.spec.primitives.chip")} tone="default" />
          <Chip label={t("catalog.spec.primitives.chip")} tone="outline" />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Dot tone="ok" />
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.primitives.dot")}</Text>
          </View>
        </View>
        <Field value={value()} onChange={(next) => value.set(next)} placeholder={t("catalog.spec.primitives.field")} icon="search" />
        <Divider />
        <Row label={t("catalog.spec.primitives.row")} detail={t("catalog.spec.primitives.sectionDetail")}>
          <Chip label={t("catalog.spec.primitives.chip")} tone="secondary" />
        </Row>
        <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
          <Swatch label={t("catalog.spec.primitives.swatch")} style={{ backgroundColor: token("brand"), ...corners(10) }} />
          <Swatch label={t("catalog.spec.primitives.swatch")} style={{ backgroundColor: token("primary"), ...corners(10) }} />
          <Swatch label={t("catalog.spec.primitives.swatch")} style={{ backgroundColor: token("field"), ...corners(10) }} />
        </View>
      </Demo>
      <LiveNote text={t("catalog.spec.primitives.note")} />
    </View>
  );
}

type IconCell = { readonly name: IconName; readonly key: "catalog.spec.icon.sparkles" | "catalog.spec.icon.blocks" | "catalog.spec.icon.bell" | "catalog.spec.icon.search" | "catalog.spec.icon.settings" | "catalog.spec.icon.download" };

const iconCells: readonly IconCell[] = [
  { name: "sparkles", key: "catalog.spec.icon.sparkles" },
  { name: "blocks", key: "catalog.spec.icon.blocks" },
  { name: "bell", key: "catalog.spec.icon.bell" },
  { name: "search", key: "catalog.spec.icon.search" },
  { name: "settings", key: "catalog.spec.icon.settings" },
  { name: "download", key: "catalog.spec.icon.download" },
];

function IconSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
        <Each of={iconCells}>
          {(cell) => (
            <View style={{ alignItems: "center", gap: 5 }}>
              <View style={{ ...corners(R.control), width: 38, height: 38, alignItems: "center", justifyContent: "center", backgroundColor: token("hover-faint") }}>
                <Icon name={cell().name} size={18} tint={token("foreground")} />
              </View>
              <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t(cell().key)}</Text>
            </View>
          )}
        </Each>
      </View>
      <LiveNote text={t("catalog.spec.icon.note", { count: String(iconCells.length) })} />
    </View>
  );
}

function ProgressiveBlurSpecimen(props: PreviewRendererProps): JSX.Element {
  const dir = signal<"top" | "bottom">(props.variantId === "top" ? "top" : "bottom");
  const rows = () => buildRows({ dir: dir(), count: 5, maxBlur: 16 });
  return (
    <View style={{ gap: 12, width: "100%" }}>
      <View style={{ position: "relative", height: 170, ...corners(R.card), overflow: "hidden", backgroundColor: token("field") }}>
        <View style={{ padding: 16, gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.progressiveBlur.label")}</Text>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.progressiveBlur.under")}</Text>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.progressiveBlur.under")}</Text>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.progressiveBlur.under")}</Text>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.progressiveBlur.under")}</Text>
        </View>
        <ProgressiveBlur rows={rows} style={{ left: 0, right: 0, bottom: 0, height: "55%" }} />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Btn label={t("catalog.spec.progressiveBlur.label")} kind={dir() === "top" ? "primary" : "secondary"} size="sm" onPress={() => dir.set("top")} />
        <Btn label={t("catalog.spec.progressiveBlur.label")} kind={dir() === "bottom" ? "primary" : "secondary"} size="sm" onPress={() => dir.set("bottom")} />
      </View>
      <LiveNote text={t("catalog.spec.progressiveBlur.note")} />
    </View>
  );
}

function GlassMarkSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <GlassMark size={64} />
        <GlassMark size={40} />
        <GlassMark size={28} />
      </View>
      <LiveNote text={t("catalog.spec.glassMark.note")} />
    </View>
  );
}

function LanguageSwitcherSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <LanguageSwitcher />
      <LanguageSwitcher compact />
      <LiveNote text={t("catalog.spec.languageSwitcher.note")} />
    </View>
  );
}

/** The items both embedded shells show; local state keeps them live. */
function shellItems(): ShellItem[] {
  return [
    { id: "start", title: t("catalog.spec.appShell.start"), icon: "sparkles", group: t("catalog.spec.appShell.start") },
    { id: "components", title: t("catalog.spec.appShell.components"), icon: "blocks", group: t("catalog.spec.appShell.start") },
    { id: "overview", title: t("catalog.spec.appShell.overview"), icon: "panel-left", group: t("catalog.spec.appShell.components") },
    { id: "settings", title: t("catalog.spec.appShell.settings"), icon: "settings", group: t("catalog.spec.appShell.components") },
  ];
}

const shellLabels = () => ({
  collapseSidebar: t("shell.collapseSidebar"),
  expandSidebar: t("shell.expandSidebar"),
  openMenu: t("shell.openMenu"),
  closeMenu: t("shell.closeMenu"),
  light: t("shell.light"),
  dark: t("shell.dark"),
  switchToLight: t("shell.switchToLight"),
  switchToDark: t("shell.switchToDark"),
  more: t("shell.more"),
  moreToolbarActions: t("shell.moreToolbarActions"),
  allPages: t("shell.allPages"),
  close: t("shell.close"),
});

function AppShellSpecimen(props: PreviewRendererProps): JSX.Element {
  const active = signal("components");
  const immersive = props.variantId === "immersive";
  const floating = props.variantId === "floating" || props.variantId === "floating-panels";
  const panelText = () => (
    <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.appShell.body")}</Text>
  );
  return (
    <View style={{ gap: 10 }}>
      <View style={{ height: 360, ...corners(R.card), overflow: "hidden", backgroundColor: token("background") }}>
        <AppShell
          items={shellItems()}
          activeId={active()}
          onNavigate={(id) => active.set(id)}
          brand={{ name: t("brand.name"), subtitle: t("brand.demoSubtitle") }}
          title={t("catalog.spec.appShell.title")}
          subtitle={t("catalog.spec.appShell.detail")}
          labels={shellLabels()}
          languageControl={<LanguageSwitcher compact />}
          headerMeta={<Chip label="NSH 0.10.1" tone="outline" />}
          floatingCanvas={floating}
          contentMode={immersive ? "fill" : "padded"}
          showStatusBar={!immersive}
          statusLeft={immersive ? undefined : <Chip label={t("catalog.spec.appShell.status")} tone="secondary" />}
          topBarPlacement="replaceTitle"
          topBar={
            immersive
              ? () => (
                  <View testID="preview-immersive-topbar" style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center" }}>
                    <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.appShell.topbar")}</Text>
                  </View>
                )
              : undefined
          }
          floatingPanels={
            props.variantId === "floating-panels"
              ? {
                  bottom: panelText(),
                  right: panelText(),
                  bottomHeight: 84,
                  rightWidth: 150,
                  collapseBelow: 760,
                }
              : undefined
          }
        >
          <View style={immersive ? { flex: 1, gap: 8, padding: 16 } : { gap: 8, paddingBottom: 20 }}>
            <Text style={{ fontSize: 20, fontWeight: "700", color: token("foreground") }}>{t("catalog.spec.appShell.title")}</Text>
            <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.appShell.body")}</Text>
          </View>
        </AppShell>
      </View>
      <LiveNote text={t("catalog.spec.appShell.note")} />
    </View>
  );
}

function NativeShellSpecimen(props: PreviewRendererProps): JSX.Element {
  const active = signal("components");
  const floating = props.variantId === "floating" || props.variantId === "floating-panels";
  const panelText = () => (
    <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.nativeShell.body")}</Text>
  );
  return (
    <View style={{ gap: 10 }}>
      <View style={{ height: 380, ...corners(R.card), overflow: "hidden", backgroundColor: token("background") }}>
        <NativeShell
          items={shellItems()}
          activeId={active()}
          onNavigate={(id) => active.set(id)}
          brand={{ name: t("brand.name"), subtitle: t("brand.demoSubtitle") }}
          title={t("catalog.spec.nativeShell.title")}
          subtitle={t("catalog.spec.nativeShell.detail")}
          labels={shellLabels()}
          languageControl={<LanguageSwitcher compact />}
          statusLeft={<Chip label={t("catalog.spec.nativeShell.status")} tone="secondary" />}
          floatingCanvas={floating}
          floatingPanels={
            props.variantId === "floating-panels"
              ? {
                  bottom: panelText(),
                  right: panelText(),
                  bottomHeight: 84,
                  rightWidth: 150,
                  collapseBelow: 760,
                }
              : undefined
          }
        >
          <View style={{ gap: 8, paddingBottom: 20 }}>
            <Text style={{ fontSize: 20, fontWeight: "700", color: token("foreground") }}>{t("catalog.spec.nativeShell.title")}</Text>
            <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.nativeShell.body")}</Text>
          </View>
        </NativeShell>
      </View>
      <LiveNote text={t("catalog.spec.nativeShell.note")} />
    </View>
  );
}

function PageStackSpecimen(): JSX.Element {
  const active = signal("first");
  return (
    <View style={{ gap: 10 }}>
      <View style={{ height: 190, ...corners(R.card), overflow: "hidden", backgroundColor: token("field") }}>
        <PageStack
          activeId={active()}
          renderPage={(id) => (
            <View style={{ padding: 16, gap: 8 }}>
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground") }}>{id === "first" ? t("catalog.spec.pageStack.first") : t("catalog.spec.pageStack.second")}</Text>
              <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.pageStack.body")}</Text>
            </View>
          )}
        />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Btn label={t("catalog.spec.pageStack.switch")} kind="secondary" size="sm" onPress={() => active.set(active() === "first" ? "second" : "first")} />
      </View>
      <LiveNote text={t("catalog.spec.pageStack.note", { value: active() === "first" ? t("catalog.spec.pageStack.first") : t("catalog.spec.pageStack.second") })} />
    </View>
  );
}

function UnifiedShellSpecimen(props: PreviewRendererProps): JSX.Element {
  const active = signal("components");
  const current = () => shellItems().find((item) => item.id === active()) ?? shellItems()[0];
  const floating = props.variantId === "floating" || props.variantId === "floating-panels";
  const panelText = () => (
    <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.unifiedShell.body")}</Text>
  );
  return (
    <View style={{ gap: 10 }}>
      <View style={{ height: 360, ...corners(R.card), overflow: "hidden", backgroundColor: token("background") }}>
        <UnifiedShell
          items={shellItems()}
          activeId={active()}
          onNavigate={(id) => active.set(id)}
          brand={{ name: t("brand.name"), subtitle: t("brand.demoSubtitle") }}
          title={current().title}
          subtitle={t("catalog.spec.unifiedShell.detail")}
          labels={shellLabels()}
          languageControl={<LanguageSwitcher compact />}
          headerMeta={<Chip label="NSH 0.10.1" tone="outline" />}
          statusLeft={<Chip label={t("catalog.spec.unifiedShell.status")} tone="secondary" />}
          floatingCanvas={floating}
          floatingPanels={
            props.variantId === "floating-panels"
              ? {
                  bottom: panelText(),
                  right: panelText(),
                  bottomHeight: 84,
                  rightWidth: 150,
                  collapseBelow: 760,
                }
              : undefined
          }
          defaultCollapsed={props.variantId === "collapsed"}
        >
          <View style={{ gap: 8, paddingBottom: 20 }}>
            <Text style={{ fontSize: 20, fontWeight: "700", color: token("foreground") }}>{current().title}</Text>
            <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.unifiedShell.body")}</Text>
          </View>
        </UnifiedShell>
      </View>
      <LiveNote text={t("catalog.spec.unifiedShell.note")} />
    </View>
  );
}

export const shellRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Primitives: PrimitivesSpecimen,
  Icon: IconSpecimen,
  ProgressiveBlur: ProgressiveBlurSpecimen,
  GlassMark: GlassMarkSpecimen,
  LanguageSwitcher: LanguageSwitcherSpecimen,
  AppShell: AppShellSpecimen,
  NativeShell: NativeShellSpecimen,
  UnifiedShell: UnifiedShellSpecimen,
  PageStack: PageStackSpecimen,
};
