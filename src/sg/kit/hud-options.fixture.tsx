// The InlineConfirm options fixture: one card whose props (initial focus,
// countdown, confirmKey) are selected by controls, with an outcomes readout.
// Used to prove the explicit allow paths and the refused shortcuts. A test
// fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { Button } from "nsh/base";
import { InlineConfirm } from "./hud";

const mode = signal("initial-confirm");
const outcomes = signal("");

function OptionButton(props: { label: string; value: string }) {
  return (
    <Button testID={`option-${props.value}`} accessibilityLabel={props.label} onPress={() => mode.set(props.value)}>
      <Text style={{ fontSize: 12, color: token("foreground") }}>{props.label}</Text>
    </Button>
  );
}

function OptionsGallery() {
  const initialFocus = () => (mode() === "initial-confirm" ? "confirm" : "deny");
  const countdown = () => (mode() === "no-countdown" ? 0 : 10);
  const confirmKey = () =>
    mode() === "allowed-key" ? "mod+y" : mode() === "forbidden-tab" ? "tab" : mode() === "forbidden-escape" ? "escape" : null;
  return (
    <View style={{ width: 560, padding: 20, gap: 12, backgroundColor: token("background") }}>
      <Each of={[`${mode()}`]}>
        {() => (
          <InlineConfirm
            testID="option-confirm"
            title="Send this message?"
            summary="This action will send the message."
            countdown={countdown()}
            countdownLabel={(seconds) => `${seconds} s until cancel`}
            initialFocus={initialFocus()}
            confirmKey={confirmKey()}
            showWaveform={false}
            onConfirm={() => outcomes.update((value) => `${value}<allow>`)}
            onDeny={(reason) => outcomes.update((value) => `${value}<deny:${reason ?? "deny"}>`)}
          />
        )}
      </Each>
      <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
        <OptionButton label="Initial confirm" value="initial-confirm" />
        <OptionButton label="Countdown zero" value="no-countdown" />
        <OptionButton label="Allowed key" value="allowed-key" />
        <OptionButton label="Forbidden tab" value="forbidden-tab" />
        <OptionButton label="Forbidden escape" value="forbidden-escape" />
      </View>
      <Text testID="option-outcomes">{`outcomes=${outcomes()}`}</Text>
    </View>
  );
}

mount(OptionsGallery);
