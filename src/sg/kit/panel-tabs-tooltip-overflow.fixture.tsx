// Overflow fixture for a tooltip tab: the strip holds more tabs than its 320 pt
// viewport, and selecting the last tooltip-bearing tab must reveal it rather
// than trusting a wrong (host-relative) measurement.

import { mount, signal, Text, View } from "nsh";
import { Btn } from "../ui";
import { PanelTabs, type PanelTab } from "./navigation";

const tabs: PanelTab[] = Array.from({ length: 10 }, (_, index) => ({
  id: `doc-${index + 1}`,
  label: `Document ${index + 1}`,
  tooltip: index === 9 ? "Last document tooltip" : undefined,
}));

const active = signal("doc-1");

function Harness() {
  return (
    <View style={{ width: 320, height: 200, gap: 8 }}>
      <PanelTabs
        parts="strip"
        tabs={tabs}
        value={active()}
        onChange={(id) => active.set(id)}
        tooltipDelay={40}
        labels={{ list: "Documents", add: "New document" }}
        testID="ov-strip"
      />
      <Btn label="Select last" onPress={() => active.set("doc-10")} />
      <Text testID="ov-readout">Active: {active()}</Text>
    </View>
  );
}

mount(Harness);
