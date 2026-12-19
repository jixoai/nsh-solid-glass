// One overflowing horizontal PanelTabs, alone so the first Tab step lands on
// its tab list. The test presses End to select the last tab and checks that
// the strip scrolled it into view.
import { mount, signal, Text, token, View } from "nsh";
import { PanelTabs, type PanelTab } from "./navigation";

const tabs: PanelTab[] = Array.from({ length: 12 }, (_, index) => ({ id: `o${index}`, label: `Tab ${index + 1}` }));
const active = signal("o0");

function Harness() {
  return (
    <View style={{ padding: 12, gap: 8, width: 240, backgroundColor: token("background") }}>
      <Text testID="overflow-readout">Overflow: {active()} · horizontal</Text>
      <PanelTabs
        tabs={tabs}
        value={active()}
        onChange={(id) => active.set(id)}
        renderPanel={(tab) => <Text testID={`overflow-body-${tab.id}`}>{tab.label}</Text>}
        labels={{ list: "Overflow panels" }}
        testID="overflow"
        style={{ height: 260 }}
      />
    </View>
  );
}

mount(Harness);
