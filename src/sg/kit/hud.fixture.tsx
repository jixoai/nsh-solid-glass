// The HUD fixture: a live Waveform strip, a streaming LiveTranscript and the
// default InlineConfirm card with readouts. It imports only nsh, the kit and
// its own components — a test fixture, not an export.

import { effect, keymap, mount, signal, Text, token, View, type ViewRef } from "nsh";
import { Button } from "nsh/base";
import { corners } from "../materials";
import { InlineConfirm, LiveTranscript, Waveform } from "./hud";

const showWave = signal(true);
const reactiveWidth = signal(100);
const reactiveHeight = signal(40);
const transcriptText = signal("hello world");
const transcriptPartial = signal(true);
const expandedCount = signal(0);
const outcomes = signal("");
const outsideFocus = signal("none");
let outsideRef: ViewRef | null = null;
// Parent signals the tests bump (mod+u / mod+i) to force a real parent
// re-render without moving keyboard focus; the initial-focus effect must not
// steal focus back from a button the user moved to.
const rerenders = signal(0);
const focusMode = signal<"deny" | "confirm">("deny");

const cjkText =
  "这是一段很长的实时转写文本，用来测试两行截断、增量更新与布局稳定性，确保超过两行时可以展开查看完整内容。这是一段很长的实时转写文本，用来测试两行截断与换行。";

function FixtureButton(props: { label: string; onPress: () => void; testID?: string }) {
  return (
    <Button testID={props.testID} accessibilityLabel={props.label} onPress={props.onPress}>
      <Text style={{ fontSize: 12, color: token("foreground") }}>{props.label}</Text>
    </Button>
  );
}

function HudGallery() {
  effect(() => keymap.bind("mod+u", () => rerenders.update((value) => value + 1)));
  effect(() => keymap.bind("mod+i", () => focusMode.set(focusMode() === "deny" ? "confirm" : "deny")));
  return (
    <View style={{ width: 720, padding: 20, gap: 18, backgroundColor: token("background") }}>
      <FixtureButton label="Toggle waveform" testID="toggle-waveform" onPress={() => showWave.set(!showWave())} />
      <If when={showWave()}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <FixtureButton
              label="Toggle wave size"
              testID="toggle-wave-size"
              onPress={() => {
                reactiveWidth.set(reactiveWidth() === 100 ? 200 : 100);
                reactiveHeight.set(reactiveHeight() === 40 ? 80 : 40);
              }}
            />
            <Waveform
              testID="wave-reactive"
              state="listening"
              bars={8}
              width={reactiveWidth()}
              height={reactiveHeight()}
              barWidth={2}
              gap={1.5}
              accessibilityLabel="Reactive voice level"
            />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Waveform testID="wave-primary" state="listening" bars={20} width={160} height={40} accessibilityLabel="Voice level" />
            <Waveform testID="wave-warning" state="permission" bars={9} width={32} height={16} barWidth={2} gap={1.5} />
            <Waveform
              testID="wave-nan"
              state="listening"
              bars={Number.NaN}
              width={Number.NaN}
              height={Number.NaN}
              barWidth={Number.NaN}
              gap={Number.NaN}
              level={Number.NaN}
            />
          </View>
        </View>
      </If>

      <View style={{ width: 320, gap: 8 }}>
        <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>LiveTranscript</Text>
        <LiveTranscript
          testID="transcript"
          text={transcriptText()}
          partial={transcriptPartial()}
          label="Live transcript"
          expandLabel="Show full transcript"
          collapseLabel="Show less"
          onExpandedChange={(expanded) => expandedCount.update((count) => count + (expanded ? 1 : -1))}
        />
        <View style={{ flexDirection: "row", gap: 4, flexWrap: "wrap" }}>
          <FixtureButton label="Append text" testID="transcript-append" onPress={() => transcriptText.update((text) => `${text} more`)} />
          <FixtureButton label="CJK long" testID="transcript-cjk" onPress={() => transcriptText.set(cjkText)} />
          <FixtureButton
            label="Long word"
            testID="transcript-word"
            onPress={() => transcriptText.set("supercalifragilisticexpialidocious-supercalifragilisticexpialidocious-supercalifragilisticexpialidocious")}
          />
          <FixtureButton label="Empty text" testID="transcript-empty" onPress={() => transcriptText.set("")} />
          <FixtureButton label="Toggle partial" testID="transcript-partial" onPress={() => transcriptPartial.set(!transcriptPartial())} />
        </View>
      </View>
      <Text testID="transcript-expanded-count">{`expanded toggles=${expandedCount()}`}</Text>
      <LiveTranscript testID="transcript-blank" text="   " label="Blank transcript" />

      <View style={{ width: 560, gap: 8 }}>
        <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>InlineConfirm</Text>
        <InlineConfirm
          testID="confirm"
          title="Waiting for your confirmation"
          summary="Send this message to Alex Rivera: Quarterly report ready"
          // A long countdown keeps the Tab/focus tests independent of the
          // manual clock (the live Waveform rAF loop advances it while opening).
          countdown={600}
          countdownLabel={(seconds) => `${seconds} s until cancel`}
          confirmLabel="Allow"
          denyLabel="Cancel"
          denyKeyHint="esc"
          initialFocus={focusMode()}
          showWaveform={showWave()}
          onConfirm={() => outcomes.update((value) => `${value}<allow>`)}
          onDeny={(reason) => outcomes.update((value) => `${value}<deny:${reason ?? "deny"}>`)}
        />
        <View
          ref={(node) => {
            outsideRef = node;
          }}
          testID="outside-focus"
          focusable
          onFocusIn={() => outsideFocus.set("outside")}
          onFocusOut={() => outsideFocus.set("none")}
          style={{ width: 60, height: 20, backgroundColor: token("field"), ...corners(4) }}
        >
          <Text style={{ fontSize: 10, color: token("foreground") }}>outside</Text>
        </View>
        <FixtureButton label="Focus outside" testID="focus-outside" onPress={() => outsideRef?.focus()} />
      </View>
      <Text testID="confirm-outcomes">{`outcomes=${outcomes()}`}</Text>
      <Text testID="outside-focus-readout">{`outside focus=${outsideFocus()}`}</Text>
      <Text testID="rerender-readout">{`rerenders=${rerenders()}`}</Text>
      <Text testID="focus-mode-readout">{`initial focus mode=${focusMode()}`}</Text>
    </View>
  );
}

mount(HudGallery);
