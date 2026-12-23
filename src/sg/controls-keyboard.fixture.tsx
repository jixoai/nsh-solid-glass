// Keyboard and accessibility fixture for the normalized controls: each control
// is wired to a signal with a text readout, so tests press real keys and read
// what the app says rather than forcing a hover or focus look.

import { mount, signal, Text, token, View } from "nsh";
import { GlassCheckbox, GlassNumberInput, GlassProgress, GlassRadio, GlassRadioGroup, GlassSlider, GlassSwitch } from "./controls";

const sw = signal(false);
const cb = signal(false);
const picked = signal("personal");
const slider = signal(40);
const number = signal<number | null>(3);
const progress = signal(42);

function Harness() {
  return (
    <View style={{ width: 420, padding: 20, gap: 10, backgroundColor: token("background") }}>
      <GlassSwitch label="Keyboard switch" checked={sw()} onChange={(checked) => sw.set(checked)} />
      <GlassCheckbox label="Keyboard checkbox" checked={cb()} onChange={(checked) => cb.set(checked)} />
      <GlassRadioGroup accessibilityLabel="Keyboard radios">
        <GlassRadio label="Radio one" checked={picked() === "one"} onChange={() => picked.set("one")} />
        <GlassRadio label="Radio two" checked={picked() === "two"} onChange={() => picked.set("two")} />
      </GlassRadioGroup>
      <GlassNumberInput value={number()} onChange={(next) => number.set(next)} label="Keyboard number" min={0} max={10} decrementLabel="Decrease number" incrementLabel="Increase number" />
      <GlassSlider value={slider()} onChange={(next) => slider.set(next)} label="Keyboard slider" min={0} max={100} step={1} />
      <GlassProgress value={progress()} label="Keyboard progress" height={8} testID="keyboard-progress" />
      <Text testID="kb-switch">Switch: {sw() ? "on" : "off"}</Text>
      <Text testID="kb-checkbox">Checkbox: {cb() ? "checked" : "unchecked"}</Text>
      <Text testID="kb-radio">Radio: {picked()}</Text>
      <Text testID="kb-number">Number: {number() ?? "none"}</Text>
      <Text testID="kb-slider">Slider: {slider()}</Text>
    </View>
  );
}

mount(Harness);
