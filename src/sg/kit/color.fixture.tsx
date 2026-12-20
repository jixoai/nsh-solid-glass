// The live gallery `color.test.tsx` drives: one ColorPicker with every part,
// wired to signals. It is a test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { Icon } from "../Icon";
import { ColorArea, ColorEyeDropper, ColorField, ColorPicker, ColorSlider, ColorSwatch } from "./color";

const color = signal("#ff0000");
const formatted = signal("#ff0000");
const ended = signal("none");
const events = signal(0);

function Gallery() {
  return (
    <View style={{ width: 640, padding: 20, gap: 14, flexDirection: "column" }}>
      <Text style={{ fontSize: 11, fontWeight: "600", color: token("muted-foreground") }}>COLOR</Text>
      <ColorPicker
        testID="picker"
        value={color()}
        format="hex"
        onChange={({ value, formatted: next }) => {
          color.set(value);
          formatted.set(next);
          events.set(events() + 1);
        }}
        onChangeEnd={({ formatted: next }) => ended.set(next)}
        style={{ width: 320, gap: 10 }}
      >
        <ColorArea
          testID="area"
          accessibilityLabel="Saturation and brightness"
          style={{ width: 320, height: 150 }}
        />

        <ColorSlider testID="hue-slider" channel="hue" accessibilityLabel="Hue" />
        <ColorSlider testID="alpha-slider" channel="alpha" accessibilityLabel="Alpha" />
        <ColorSlider testID="vertical-slider" channel="hue" axis="vertical" accessibilityLabel="Hue vertical" style={{ height: 120 }} />

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <ColorSwatch testID="swatch-green" color="#00ff00" accessibilityLabel="Pick green" />
          <ColorSwatch testID="swatch-blue" color="#0000ff" accessibilityLabel="Pick blue" />
          <ColorSwatch testID="preview" accessibilityLabel="Current color" />
          <ColorField
            testID="color-field"
            accessibilityLabel="Color value"
            placeholder="#000000"
            style={{ flex: 1 }}
          />
          <ColorEyeDropper testID="eyedropper" accessibilityLabel="Sample color">
            <Icon name="palette" size={15} tint={token("foreground")} />
          </ColorEyeDropper>
        </View>

        <Text testID="color-readout" style={{ fontSize: 12, color: token("foreground") }}>Value: {formatted()}</Text>
        <Text testID="color-events" style={{ fontSize: 11, color: token("muted-foreground") }}>Events: {events()}</Text>
        <Text testID="color-ended" style={{ fontSize: 11, color: token("muted-foreground") }}>Ended: {ended()}</Text>
      </ColorPicker>
    </View>
  );
}

mount(Gallery);
