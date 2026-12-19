// Shared harness for the immersive AppShell fixtures: fullBleed content, no
// dock, a topBar function hosting a PanelTabs strip, and a PanelTabs panel area
// filling the body. Classic, floating and center-placement fixtures mount it.

import { signal, Text, token, View } from "nsh";
import { PanelTabs, type PanelTab } from "./kit/navigation";
import { AppShell, type ShellItem } from "./layout";

const items: ShellItem[] = [
  { id: "alpha", title: "Alpha", icon: "check", group: "First", detail: "Alpha detail" },
  { id: "beta", title: "Beta", icon: "x", group: "Second" },
];

const route = signal("alpha");
const activeTab = signal("canvas");
const added = signal(0);
const tabs = signal<PanelTab[]>([
  { id: "canvas", label: "Canvas", icon: "palette", status: "ok" },
  { id: "browser", label: "Browser", icon: "globe", status: "busy" },
]);

export function ImmersiveHarness(props: { floating?: boolean; placement?: "center" | "replaceTitle" }) {
  return (
    <AppShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      contentMode="fullBleed"
      showStatusDock={false}
      floatingCanvas={props.floating === true}
      topBarPlacement={props.placement ?? "replaceTitle"}
      topBar={(activeId) => (
        <View testID="imm-topbar" style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text testID="imm-topbar-active">Top {activeId}</Text>
          <PanelTabs
            parts="strip"
            tabs={tabs()}
            value={activeTab()}
            onChange={(id) => activeTab.set(id)}
            onAddTab={() => added.set(added() + 1)}
            actions={<Text testID="imm-top-action">tools</Text>}
            tooltipDelay={30}
            testID="imm-top-tabs"
          />
        </View>
      )}
    >
      <PanelTabs
        parts="panels"
        tabs={tabs()}
        value={activeTab()}
        onChange={(id) => activeTab.set(id)}
        renderPanel={(tab) => (
          <View testID={`imm-surface-${tab.id}`} style={{ flex: 1, minWidth: 0, minHeight: 0, backgroundColor: token("panel") }}>
            <Text>Canvas of {tab.id} · added {added()}</Text>
          </View>
        )}
        panelStyle={{ flex: 1, minHeight: 0 }}
        testID="imm-panels"
      />
    </AppShell>
  );
}
