// Two probes in one wide window: the same component in a narrow card and in a
// wide column. Each probe answers its own width, not the window's.
import { mount, Text, View } from "nsh";
import { containerQuery } from "./container";

function Probe(props: { id: string }) {
  const query = containerQuery();
  return (
    <View
      testID={`probe-${props.id}`}
      onLayout={query.onLayout}
      style={{ flexDirection: query.narrow(320) ? "column" : "row", gap: 6, padding: 4 }}
    >
      <View testID={`probe-${props.id}-a`} style={{ width: 40, height: 20, backgroundColor: "transparent" }} />
      <View testID={`probe-${props.id}-b`} style={{ width: 40, height: 20, backgroundColor: "transparent" }} />
      <Text testID={`probe-${props.id}-mode`}>{query.narrow(320) ? "narrow" : "wide"}</Text>
    </View>
  );
}

export function ContainerFixture() {
  return (
    <View style={{ flexDirection: "row", gap: 20, width: "100%", padding: 10 }}>
      <View testID="narrow-slot" style={{ width: 240 }}>
        <Probe id="narrow" />
      </View>
      <View testID="wide-slot" style={{ flex: 1 }}>
        <Probe id="wide" />
      </View>
    </View>
  );
}

mount(ContainerFixture);
