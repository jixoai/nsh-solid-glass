// The effects kit's contract: all six components mounted once, from nsh and
// nothing else. It is a test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { corners } from "../materials";
import { Aurora, BlurText, BorderBeam, CountUp, Particles, SpotlightCard } from "./effects";

const count = signal(120);
const replay = signal(0);
const duration = signal(300);
const mounted = signal(true);

function Button(props: { label: string; onPress: () => void }) {
  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={{
        alignSelf: "flex-start",
        paddingHorizontal: 12,
        paddingVertical: 7,
        backgroundColor: token("field"),
        borderWidth: 1,
        borderColor: token("border"),
        ...corners(9),
      }}
    >
      <Text style={{ fontSize: 12, color: token("foreground") }}>{props.label}</Text>
    </View>
  );
}

function Gallery() {
  return (
    <View style={{ width: 760, padding: 20, gap: 18, backgroundColor: token("background") }}>
      <Button label="Toggle effects" onPress={() => mounted.set(!mounted())} />
      <If when={mounted()}>
        <View style={{ gap: 18 }}>
          <Aurora paused style={{ height: 150 }} testID="aurora" />

          <Particles paused count={28} linkDistance={84} style={{ height: 150 }} testID="particles" />

          <BorderBeam paused radius={16} style={{ padding: 18, backgroundColor: token("card") }} testID="border-beam">
            <Text style={{ fontSize: 14, color: token("card-foreground") }}>Beam frame</Text>
          </BorderBeam>

          <CountUp value={count()} from={120} duration={duration()} separator="," suffix=" units" testID="count-up" />
          <Button label="Set count" onPress={() => count.set(1240)} />
          <Button label="Slow tween" onPress={() => duration.set(600)} />
          <Button label="Reset count" onPress={() => { count.set(120); duration.set(300); }} />

          <BlurText text="Glass resolves word by word" replayKey={replay()} delay={60} step={30} duration={180} testID="blur-text" />
          <Button label="Replay" onPress={() => replay.set(replay() + 1)} />

          <SpotlightCard testID="spotlight">
            <Text style={{ fontSize: 14, fontWeight: "600", color: token("card-foreground") }}>Spotlight content</Text>
            <Text style={{ fontSize: 12, color: token("muted-foreground") }}>Move the pointer across the card.</Text>
          </SpotlightCard>
        </View>
      </If>
    </View>
  );
}

mount(Gallery);
