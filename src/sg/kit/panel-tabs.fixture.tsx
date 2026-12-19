// PanelTabs specimens for the kit tests: real tabs, real add/close, and one
// independent panel per tab (keyed by the tab id) so a test can prove that a
// hidden panel kept its own state.

import { mount, signal, Text, token, View } from "nsh";
import { PanelTabs, type PanelTab, type TabOrientation } from "./navigation";

function PanelBody(props: { id: string; label: string }) {
  const count = signal(0);
  return (
    <View testID={`body-${props.id}`} style={{ gap: 8, padding: 10, backgroundColor: token("panel") }}>
      <Text testID={`body-${props.id}-readout`}>
        {props.label} count: {count()}
      </Text>
      <View
        role="button"
        focusable
        accessibilityLabel={`Bump ${props.label}`}
        onPress={() => count.update((value) => value + 1)}
        style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("hover-faint") }}
      >
        <Text>Bump {props.label}</Text>
      </View>
    </View>
  );
}

const initialTabs: PanelTab[] = [
  { id: "overview", label: "Overview", icon: "circle-check" },
  { id: "notes", label: "Notes", dirty: true, count: 2 },
  { id: "chat", label: "Chat" },
  { id: "locked", label: "Locked", disabled: true },
];

const overflowTabs: PanelTab[] = Array.from({ length: 12 }, (_, index) => ({ id: `o${index}`, label: `Tab ${index + 1}` }));

function MainPanelTabs() {
  const tabs = signal<PanelTab[]>([...initialTabs]);
  const active = signal("overview");
  const orientation = signal<TabOrientation>("horizontal");
  let created = 0;

  const add = () => {
    created += 1;
    const id = `new-${created}`;
    tabs.update((list) => [...list, { id, label: `Panel ${created}`, dirty: true }]);
    active.set(id);
  };
  const close = (id: string) => {
    const list = tabs();
    const index = list.findIndex((tab) => tab.id === id);
    const next = list.filter((tab) => tab.id !== id);
    tabs.set(next);
    if (active() === id && next.length > 0) {
      active.set(next[Math.min(index, next.length - 1)].id);
    }
  };

  return (
    <View style={{ gap: 6 }}>
      <Text testID="main-readout">
        Active: {active()} · {orientation()}
      </Text>
      <PanelTabs
        tabs={tabs()}
        value={active()}
        onChange={(id) => active.set(id)}
        orientation={orientation()}
        onOrientationChange={(next) => orientation.set(next)}
        onAddTab={add}
        onCloseTab={close}
        renderPanel={(tab) => <PanelBody id={tab.id} label={tab.label} />}
        labels={{ list: "Workspace panels", add: "New panel", orientation: "Panel orientation" }}
        testID="main"
        style={{ height: 320 }}
        panelStyle={{ padding: 8 }}
      />
    </View>
  );
}

function TransientPanelTabs() {
  const tabs = signal<PanelTab[]>([
    { id: "one", label: "One" },
    { id: "two", label: "Two" },
  ]);
  const active = signal("one");
  return (
    <View style={{ gap: 6 }}>
      <Text testID="transient-readout">Transient: {active()}</Text>
      <PanelTabs
        tabs={tabs()}
        value={active()}
        onChange={(id) => active.set(id)}
        keepMounted={false}
        renderPanel={(tab) => <PanelBody id={`t-${tab.id}`} label={tab.label} />}
        labels={{ list: "Transient panels" }}
        testID="transient"
        style={{ height: 220 }}
      />
    </View>
  );
}

function OverflowPanelTabs() {
  const tabs = signal<PanelTab[]>([...overflowTabs]);
  const active = signal("o0");
  const orientation = signal<TabOrientation>("horizontal");
  return (
    <View style={{ gap: 6, width: 240 }}>
      <Text testID="overflow-readout">
        Overflow: {active()} · {orientation()}
      </Text>
      <PanelTabs
        tabs={tabs()}
        value={active()}
        onChange={(id) => active.set(id)}
        orientation={orientation()}
        onOrientationChange={(next) => orientation.set(next)}
        renderPanel={(tab) => <Text testID={`overflow-body-${tab.id}`}>{tab.label}</Text>}
        labels={{ list: "Overflow panels" }}
        testID="overflow"
        style={{ height: 260 }}
      />
    </View>
  );
}

function Harness() {
  return (
    <View style={{ padding: 12, gap: 18, backgroundColor: token("background") }}>
      <MainPanelTabs />
      <TransientPanelTabs />
      <OverflowPanelTabs />
    </View>
  );
}

mount(Harness);
