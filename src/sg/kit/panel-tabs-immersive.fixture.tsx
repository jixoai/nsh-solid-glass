// Immersive PanelTabs fixture: a strip and a panel area rendered from two
// controlled PanelTabs instances (`parts="strip"` / `parts="panels"`), with
// status signals, rich hover tooltips and trailing actions. Used by the kit
// tests and the AppShell immersive integration fixture.

import { mount, signal, Text, token, View } from "nsh";
import { PanelTabs, type PanelTab, type TabOrientation } from "./navigation";

const tabs = signal<PanelTab[]>([
  {
    id: "browser",
    label: "Browser",
    icon: "globe",
    status: "ok",
    tooltip: (
      <View testID="imm-tip-browser" style={{ gap: 4 }}>
        <Text style={{ fontSize: 12, fontWeight: "600", color: token("popover-foreground") }}>https://example.test</Text>
        <Text style={{ fontSize: 11, color: token("muted-foreground") }}>60 fps · lease: studio</Text>
      </View>
    ),
    tooltipLabel: "Browser connected at example.test",
  },
  { id: "craft", label: "Craft", icon: "palette", status: "busy", dirty: true, tooltip: "Rendering frame 12" },
  { id: "logs", label: "Logs", icon: "terminal", status: "error", tooltipLabel: "Offline reason" },
]);

const active = signal("browser");
const orientation = signal<TabOrientation>("horizontal");
const added = signal(0);

export const immersiveTabs = tabs;
export const immersiveActive = active;
export const immersiveOrientation = orientation;
export const immersedAdd = added;

function Harness() {
  return (
    <View style={{ width: 860, height: 420, gap: 8 }}>
      <PanelTabs
        parts="strip"
        tabs={tabs()}
        value={active()}
        onChange={(id) => active.set(id)}
        orientation={orientation()}
        onOrientationChange={(next) => orientation.set(next)}
        onAddTab={() => added.set(added() + 1)}
        actions={<Text testID="imm-action">tools</Text>}
        tooltipDelay={40}
        labels={{
          list: "Immersive tabs",
          add: "New panel",
          status: { ok: "Online", busy: "Rendering", error: "Disconnected" },
        }}
        testID="imm-strip"
      />
      <View style={{ flex: 1, minHeight: 0 }}>
        <PanelTabs
          parts="panels"
          tabs={tabs()}
          value={active()}
          onChange={(id) => active.set(id)}
          renderPanel={(tab) => (
            <View testID={`imm-panel-${tab.id}`} style={{ flex: 1, minHeight: 0 }}>
              <Text>{tab.label} panel</Text>
            </View>
          )}
          testID="imm-panels"
        />
      </View>
      <Text testID="imm-readout">
        Active: {active()} · {orientation()} · added {added()}
      </Text>
    </View>
  );
}

mount(Harness);
