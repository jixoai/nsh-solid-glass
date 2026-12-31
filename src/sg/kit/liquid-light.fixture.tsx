// Liquid Glass in the light scheme: the guide's edge has no inset light line in
// light and its own hairline + soft shadow; the dark default is covered by
// liquid.fixture.tsx. Headless opens in dark (nsh.json appearance), so this
// fixture switches the scheme at mount. Test fixture, not an export.

import { colorScheme, mount, setColorScheme, Text, View } from "nsh";
import { LiquidButton } from "./liquid";

setColorScheme("light");

function LightGallery() {
  return (
    <View style={{ padding: 40, gap: 14, alignItems: "flex-start" }}>
      <Text testID="liquid-light-scheme">{colorScheme()}</Text>
      <LiquidButton testID="liquid-light-quiet" label="Quiet" />
      <LiquidButton testID="liquid-light-primary" label="Primary" tone="primary" />
      <LiquidButton testID="liquid-light-disabled" label="Disabled" disabled />
    </View>
  );
}

mount(LightGallery);
