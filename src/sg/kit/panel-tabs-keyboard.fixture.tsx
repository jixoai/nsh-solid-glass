// A keyboard-only PanelTabs: no close buttons, no add button, no toggle, so
// the tab list is the page's first focus stop and arrow/Home/End semantics can
// be tested without another control taking the first Tab.
import { mount, signal, Text, token, View } from "nsh";
import { PanelTabs, type PanelTab } from "./navigation";

const tabs: PanelTab[] = [
  { id: "alpha", label: "Alpha" },
  { id: "beta", label: "Beta" },
  { id: "gamma", label: "Gamma" },
];
const active = signal("alpha");

function Harness() {
  return (
    <View style={{ padding: 12, gap: 8, width: 420, backgroundColor: token("background") }}>
      <Text testID="keyboard-readout">Keyboard: {active()}</Text>
      <PanelTabs
        tabs={tabs}
        value={active()}
        onChange={(id) => active.set(id)}
        renderPanel={(tab) => <Text testID={`keyboard-body-${tab.id}`}>{tab.label}</Text>}
        labels={{ list: "Keyboard panels" }}
        testID="keyboard"
      />
    </View>
  );
}

mount(Harness);
