// The kit's motion specimens: a rolling number, a focus reveal, a gliding
// highlight and the morph switch. The tests drive the same controls a user
// would. This is a fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { BlurReveal, FluidHighlight, MorphSwitch, NumberFlow, type FluidItem } from "./motion-extras";

const value = signal(41);
const revealed = signal(false);
const fluid = signal("alpha");
const theme = signal(false);

const fluidItems: FluidItem[] = [
  { id: "alpha", label: "Alpha", icon: "star" },
  { id: "beta", label: "Beta", icon: "circle-check" },
  { id: "gamma", label: "Gamma", icon: "info" },
];

function Harness() {
  return (
    <View style={{ padding: 20, gap: 18, backgroundColor: token("background") }}>
      <NumberFlow value={value()} prefix="$" suffix=" USD" fontSize={30} testID="number-flow" />
      <View
        role="button"
        accessibilityLabel="Increment"
        onPress={() => value.set(value() + 1)}
        style={{ alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 8, backgroundColor: token("field") }}
      >
        <Text>Increment</Text>
      </View>

      <BlurReveal visible={revealed()} testID="blur-reveal">
        <Text>Revealed content</Text>
      </BlurReveal>
      <View
        role="button"
        accessibilityLabel="Reveal"
        onPress={() => revealed.set(!revealed())}
        style={{ alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 8, backgroundColor: token("field") }}
      >
        <Text>Reveal</Text>
      </View>

      <FluidHighlight items={fluidItems} value={fluid()} onChange={(id) => fluid.set(id)} accessibilityLabel="Lenses" testID="fluid" />
      <Text testID="fluid-readout">Fluid: {fluid()}</Text>

      <MorphSwitch checked={theme()} onChange={(checked) => theme.set(checked)} accessibilityLabel="Theme" onIcon="sun" offIcon="moon" testID="morph" />
      <Text testID="theme-readout">Theme: {theme() ? "on" : "off"}</Text>
    </View>
  );
}

mount(Harness);
