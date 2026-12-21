// The InlineConfirm options fixture: one card whose props (initial focus,
// countdown, confirmKey) are selected by controls, with an outcomes readout.
// Used to prove the explicit allow paths and the refused shortcuts. A test
// fixture, not an export.

import { mount, signal, Text, token, View, type ViewRef } from "nsh";
import { Button } from "nsh/base";
import { InlineConfirm } from "./hud";

const mode = signal("initial-confirm");
const outcomes = signal("");
const outsideFocus = signal("none");
let outsideRef: ViewRef | null = null;

function OptionButton(props: { label: string; value: string; onPress?: () => void }) {
  return (
    <Button
      testID={`option-${props.value}`}
      accessibilityLabel={props.label}
      onPress={() => (props.onPress ? props.onPress() : mode.set(props.value))}
    >
      <Text style={{ fontSize: 12, color: token("foreground") }}>{props.label}</Text>
    </Button>
  );
}

function OptionsGallery() {
  const initialFocus = () => (mode() === "initial-confirm" ? "confirm" : "deny");
  const countdown = () => (mode() === "no-countdown" ? 0 : 10);
  const confirmKey = () =>
    mode() === "allowed-key"
      ? "mod+y"
      : mode() === "forbidden-tab"
        ? "tab"
        : mode() === "forbidden-escape"
          ? "escape"
          : mode() === "forbidden-enter"
            ? "enter"
            : null;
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
        <OptionButton label="Countdown zero" value="no-countdown" />
        <OptionButton label="Allowed key" value="allowed-key" />
        <OptionButton label="Forbidden tab" value="forbidden-tab" />
        <OptionButton label="Forbidden escape" value="forbidden-escape" />
        <OptionButton label="Forbidden enter" value="forbidden-enter" />
      </View>
      <View
        ref={(node) => {
          outsideRef = node;
        }}
        testID="option-outside"
        focusable
        onFocusIn={() => outsideFocus.set("outside")}
        onFocusOut={() => outsideFocus.set("none")}
        style={{ width: 60, height: 20, backgroundColor: token("field") }}
      >
        <Text style={{ fontSize: 10, color: token("foreground") }}>outside</Text>
      </View>
      <OptionButton label="Focus outside" value="focus-outside" onPress={() => outsideRef?.focus()} />
      <Text testID="option-outcomes">{`outcomes=${outcomes()}`}</Text>
      <Text testID="option-outside-readout">{`outside focus=${outsideFocus()}`}</Text>
    </View>
  );
}

mount(OptionsGallery);
