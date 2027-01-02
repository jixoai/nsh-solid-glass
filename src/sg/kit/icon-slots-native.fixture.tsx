// The LiquidButton native-tier fixture: NO `glass="off"` on any button, so a
// macOS 27 host (the test passes the platform-27 module stub) reaches the
// real `glassEffect` interactive tier, not the kit Button fallback. A test
// fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { LiquidButton } from "./liquid";

const presses = signal(0);

function Mark(props: { testID: string }) {
  return <View testID={props.testID} style={{ width: 10, height: 10, backgroundColor: token("brand") }} />;
}

function Gallery() {
  return (
    <View style={{ width: 940, padding: 20, gap: 12, flexDirection: "column", alignItems: "flex-start" }}>
      <LiquidButton
        testID="native-liquid-custom"
        label="Native custom"
        icon={<Mark testID="native-mark-head" />}
        iconRight={<Mark testID="native-mark-tail" />}
        onPress={() => presses.set(presses() + 1)}
      />
      <LiquidButton testID="native-liquid-pill-label" label="Native pill" icon="check" />
      <LiquidButton testID="native-liquid-rounded" shape="rounded" label="Native rounded" icon="check" />
      <LiquidButton testID="native-liquid-icon-only" icon="check" accessibilityLabel="Native icon" />
      <LiquidButton testID="native-liquid-leading" label="Native lead" leading={<Mark testID="native-mark-leading" />} />
      <Text testID="native-presses">Presses: {presses()}</Text>
    </View>
  );
}

mount(Gallery);
