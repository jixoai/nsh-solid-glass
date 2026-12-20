// The live gallery `pickers.test.tsx` drives: the real nsh/base EmojiPicker
// wrapper, mounted from nsh and nothing else. It is a test fixture, not an
// export.

import { mount, signal, Text, token, View } from "nsh";
import { corners } from "../materials";
import {
  EmojiPicker,
  type EmojiAnnotation,
  type EmojiGroupId,
  type EmojiGroupLabels,
  type EmojiPickerRef,
  type EmojiSkinTone,
} from "./pickers";

const query = signal("");
const skinTone = signal<EmojiSkinTone>("none");
const onlySmileys = signal(false);
const customLabels = signal(false);
const selectedEmoji = signal("none");
const selectedBase = signal("none");
const selectedLabel = signal("none");
const selectedSkin = signal("none");
const highlighted = signal("none");
const cancelled = signal(0);
const matches = signal("unknown");

let pickerRef: EmojiPickerRef | null = null;

const skinOrder: EmojiSkinTone[] = ["none", "medium", "dark"];

const groupLabels: EmojiGroupLabels = {
  smileysEmotion: "Smileys & emotion",
  peopleBody: "People & body",
};

// Deterministic names and unique keywords for the first-row faces and a
// skin-tone-capable gesture, so a test never depends on CLDR wording.
const annotations: EmojiAnnotation[] = [
  { emoji: "😀", label: "Alpha face", keywords: ["zebrafruit"] },
  { emoji: "😃", label: "Beta face", keywords: ["moonbeam"] },
  { emoji: "👋", label: "Wave hand", keywords: ["handwave"] },
];

const groups = (): EmojiGroupId[] => (onlySmileys() ? ["smileysEmotion"] : ["smileysEmotion", "peopleBody"]);

function ChipButton(props: { label: string; accessibilityLabel: string; onPress: () => void }) {
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      style={{
        alignSelf: "flex-start",
        paddingHorizontal: 9,
        paddingVertical: 5,
        backgroundColor: token("glass-control"),
        boxShadow: `inset 0 1px 0 ${token("glass-rim")}, 0 0 0 1px ${token("glass-edge")}`,
        ...corners(8),
      }}
    >
      <Text style={{ fontSize: 11.5, fontWeight: "500", color: token("foreground") }}>{props.label}</Text>
    </View>
  );
}

function Readout(props: { label: string; value: string; testID: string }) {
  return (
    <Text testID={props.testID} style={{ fontSize: 12.5, color: token("muted-foreground") }}>
      {props.label}: {props.value}
    </Text>
  );
}

function Gallery() {
  const header = (
    <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 7, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 2 }}>
      <ChipButton
        label={`Skin: ${skinTone()}`}
        accessibilityLabel="Cycle skin tone"
        onPress={() => {
          const next = (skinOrder.indexOf(skinTone()) + 1) % skinOrder.length;
          skinTone.set(skinOrder[next] ?? "none");
        }}
      />
      <ChipButton
        label={onlySmileys() ? "Groups: Smileys" : "Groups: both"}
        accessibilityLabel="Toggle groups"
        onPress={() => onlySmileys.set(!onlySmileys())}
      />
      <ChipButton
        label={customLabels() ? "Labels: custom" : "Labels: default"}
        accessibilityLabel="Toggle labels"
        onPress={() => customLabels.set(!customLabels())}
      />
      <ChipButton
        label="Focus search"
        accessibilityLabel="Focus search"
        onPress={() => pickerRef?.focus()}
      />
      <ChipButton
        label="Count matches"
        accessibilityLabel="Count matches"
        onPress={() => {
          void pickerRef?.matchedCount().then((count) => matches.set(String(count)));
        }}
      />
    </View>
  );

  return (
    <View style={{ width: 440, padding: 20, gap: 12, backgroundColor: token("background") }}>
      <View style={{ width: 380, height: 430 }}>
        <EmojiPicker
          ref={(ref) => {
            pickerRef = ref;
          }}
          testID="emoji-picker"
          style={{ flex: 1 }}
          placeholder="Search emoji"
          emptyLabel={customLabels() ? "Nothing here" : undefined}
          loadingLabel={customLabels() ? "Loading now…" : undefined}
          query={query()}
          onQueryChange={(event) => query.set(event.query)}
          skinTone={skinTone()}
          groups={groups()}
          groupLabels={groupLabels}
          annotations={annotations}
          header={header}
          onSelect={(event) => {
            selectedEmoji.set(event.emoji);
            selectedBase.set(event.base);
            selectedLabel.set(event.label);
            selectedSkin.set(event.skinTone);
          }}
          onHighlightChange={(event) => highlighted.set(event.highlighted?.emoji ?? "none")}
          onCancel={() => cancelled.set(cancelled() + 1)}
        />
      </View>

      <View style={{ gap: 3 }}>
        <Readout label="Query" value={query() || "empty"} testID="query-value" />
        <Readout label="Highlighted" value={highlighted()} testID="highlighted-value" />
        <Readout label="Selected emoji" value={selectedEmoji()} testID="selected-emoji" />
        <Readout label="Selected base" value={selectedBase()} testID="selected-base" />
        <Readout label="Selected label" value={selectedLabel()} testID="selected-label" />
        <Readout label="Selected skin" value={selectedSkin()} testID="selected-skin" />
        <Readout label="Cancelled" value={String(cancelled())} testID="cancelled-count" />
        <Readout label="Matches" value={matches()} testID="match-count" />
      </View>
    </View>
  );
}

mount(Gallery);
