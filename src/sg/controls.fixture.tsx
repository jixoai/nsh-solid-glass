import { mount, signal, View, token } from "nsh";
import { GlassProgress } from "./controls";

const value = signal(25);
function Harness() {
  return (
    <View style={{ width: 300, padding: 20, gap: 12, backgroundColor: token("background") }}>
      <GlassProgress value={value()} label="Probe" height={8} testID="probe-progress" />
      <View role="button" accessibilityLabel="Advance" onPress={() => value.set(75)} style={{ width: 80, height: 24 }}>
        <View style={{ width: 80, height: 24 }} />
      </View>
    </View>
  );
}
mount(Harness);
