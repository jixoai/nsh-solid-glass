// SmallWindow with a custom `header` slot and a footer press counter: used to
// prove slots replace the default brand/title/kind row and the footer stays
// interactive. Test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { SmallWindow } from "./small-window";

const presses = signal(0);
const closed = signal(0);

function Harness() {
  return (
    <SmallWindow
      variant="top"
      testID="sw"
      onClose={() => closed.set(closed() + 1)}
      header={
        <View testID="sw-custom-header" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text testID="sw-custom-title" style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>
            Custom header
          </Text>
        </View>
      }
      footer={<Button testID="sw-action" label="Continue" variant="secondary" size="sm" onPress={() => presses.set(presses() + 1)} />}
    >
      <Text testID="sw-presses" style={{ fontSize: 13, color: token("foreground") }}>
        Presses: {presses()}
      </Text>
      <Text testID="sw-closed" style={{ fontSize: 13, color: token("foreground") }}>
        Closed: {closed()}
      </Text>
    </SmallWindow>
  );
}

import { Button } from "./kit/base";
mount(Harness);
