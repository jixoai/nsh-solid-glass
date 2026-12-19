// The existing Tabs, extended: a vertical rail and a horizontally scrolling
// strip. Kept apart from nav.fixture so the core navigation specimens keep
// their original viewport.
import { mount, signal, Text, token, View } from "nsh";
import { Tabs, type NavItem } from "./navigation";

const vertical = signal("top");
const long = signal("s1");

const verticalItems: NavItem[] = [
  { id: "top", label: "Top" },
  { id: "bottom", label: "Bottom" },
];

const longItems: NavItem[] = Array.from({ length: 10 }, (_, index) => ({ id: `s${index + 1}`, label: `Section ${index + 1}` }));

function Harness() {
  return (
    <View style={{ padding: 20, gap: 18, backgroundColor: token("background") }}>
      <Tabs items={verticalItems} value={vertical()} onChange={(id) => vertical.set(id)} orientation="vertical" accessibilityLabel="Vertical views" testID="tabs-vertical" />
      <Text testID="vertical-readout">Vertical: {vertical()}</Text>
      <Tabs items={longItems} value={long()} onChange={(id) => long.set(id)} variant="underline" scrollable accessibilityLabel="Long views" testID="tabs-scroll" style={{ width: 180 }} />
      <Text testID="long-readout">Long: {long()}</Text>
    </View>
  );
}

mount(Harness);
