// A PanelTabs with its close, add and orientation controls, alone so Tab order
// is deterministic: the tab list, then the selected tab's close button, then
// the add button, then the orientation toggle.
import { mount, signal, Text, token, View } from "nsh";
import { PanelTabs, type PanelTab, type TabOrientation } from "./navigation";

const initial: PanelTab[] = [
  { id: "alpha", label: "Alpha" },
  { id: "beta", label: "Beta" },
];
const tabs = signal<PanelTab[]>([...initial]);
const active = signal("alpha");
const orientation = signal<TabOrientation>("horizontal");
let created = 0;

function Harness() {
  const add = () => {
    created += 1;
    const id = `new-${created}`;
    tabs.update((list) => [...list, { id, label: `Panel ${created}` }]);
    active.set(id);
  };
  const close = (id: string) => {
    const list = tabs();
    const index = list.findIndex((tab) => tab.id === id);
    const next = list.filter((tab) => tab.id !== id);
    tabs.set(next);
    if (active() === id && next.length > 0) active.set(next[Math.min(index, next.length - 1)].id);
  };
  return (
    <View style={{ padding: 12, gap: 8, width: 520, backgroundColor: token("background") }}>
      <Text testID="actions-readout">
        Actions: {active()} · {orientation()}
      </Text>
      <PanelTabs
        tabs={tabs()}
        value={active()}
        onChange={(id) => active.set(id)}
        orientation={orientation()}
        onOrientationChange={(next) => orientation.set(next)}
        onAddTab={add}
        onCloseTab={close}
        renderPanel={(tab) => <Text testID={`actions-body-${tab.id}`}>{tab.label}</Text>}
        labels={{ list: "Actions panels", add: "Add panel", close: (label) => `Close ${label}`, orientation: "Actions orientation" }}
        testID="actions"
      />
    </View>
  );
}

mount(Harness);
