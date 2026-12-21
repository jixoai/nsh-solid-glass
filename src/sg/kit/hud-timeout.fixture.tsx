// The InlineConfirm timeout/guarded-key fixture: one short-countdown card that
// mounts with a forbidden Enter confirmKey, so a single test covers the manual
// clock timeout, disabled-after-outcome and the refusal to bind Enter. A test
// fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { InlineConfirm } from "./hud";

const outcomes = signal("");

function TimeoutGallery() {
  return (
    <View style={{ width: 560, padding: 20, gap: 12, backgroundColor: token("background") }}>
      <InlineConfirm
        testID="timeout-confirm"
        title="Send this message?"
        summary="This action will send the message."
        countdown={2}
        countdownLabel={(seconds) => `${seconds} s until cancel`}
        confirmKey="enter"
        // The timeout assertions run on a manual clock; a live Waveform's rAF
        // loop would keep the clock settling at open and eat the countdown.
        showWaveform={false}
        onConfirm={() => outcomes.update((value) => `${value}<allow>`)}
        onDeny={(reason) => outcomes.update((value) => `${value}<deny:${reason ?? "deny"}>`)}
      />
      <Text testID="timeout-outcomes">{`outcomes=${outcomes()}`}</Text>
    </View>
  );
}

mount(TimeoutGallery);
