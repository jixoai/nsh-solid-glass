// The Solid Glass picker kit: nsh/base's EmojiPicker under the shared
// materials, corners and motion.
//
// nsh/base owns the picker: the virtualized list, group headers, keyword
// search, keyboard highlight and selection, skin tone and screen-reader roles.
// This wrapper only dresses its parts — search bar and field, list, rows and
// cells, group headings, the empty and loading slots — and forwards every
// behavioural, label, ref and host prop untouched. Caller slots (searchPrefix,
// searchSuffix, header, footer, empty, loading, renderItem, renderGroup) win
// over the wrapper's defaults.

import {
  EmojiPicker as BaseEmojiPicker,
  type EmojiAnnotation,
  type EmojiEntry,
  type EmojiGroup,
  type EmojiGroupId,
  type EmojiGroupLabels,
  type EmojiPickerProps as BaseEmojiPickerProps,
  type EmojiPickerRef,
  type EmojiSkinTone,
} from "nsh/base";
import { Text, token, View, type InputStyle, type JSX, type TextStyle, type ViewStyle } from "nsh";
import { Icon } from "../Icon";
import { corners, pane, R } from "../materials";
import { concentric, MOTION, motion } from "../motion";
import { Spinner } from "./base";

/** What the wrapper accepts: every EmojiPicker prop, host props included, plus
 * the overridable default copy of the built-in empty/loading slots. */
export interface EmojiPickerProps extends BaseEmojiPickerProps {
  /** The built-in empty slot's copy; defaults to English. */
  emptyLabel?: string;
  /** The built-in loading slot's copy; defaults to English. */
  loadingLabel?: string;
}

/** The emoji types consumers need when driving the picker. */
export type {
  EmojiAnnotation,
  EmojiEntry,
  EmojiGroup,
  EmojiGroupId,
  EmojiGroupLabels,
  EmojiPickerRef,
  EmojiSkinTone,
};

/** A cell carries its own highlight: the shared small pane of clear glass. */
const ITEM_CLASS =
  "group flex-1 border border-transparent rounded-[8px] hover:bg-hover focus:bg-glass-state focus:border-glass-state-edge active:opacity-70 corner-squircle";

/** The card the picker sits in: the Solid Glass pane with continuous corners. */
const pickerSurface = (): ViewStyle => ({
  ...pane(),
  flexDirection: "column",
  overflow: "hidden",
  minHeight: 0,
});

/** The search band above the list: a field tint with the theme hairline. */
const searchBarSurface = (): ViewStyle => ({
  flexDirection: "row",
  alignItems: "center",
  gap: 8,
  height: 46,
  paddingHorizontal: 12,
  backgroundColor: token("field"),
  borderBottomWidth: 1,
  borderBottomColor: token("border"),
  ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
});

/** The search input itself: transparent over the band, themed ink and caret. */
const searchInputSurface = (): InputStyle => ({
  flex: 1,
  minWidth: 0,
  height: 34,
  fontSize: 13.5,
  color: token("foreground"),
  placeholderColor: token("muted-foreground"),
  caretColor: token("brand"),
  selectionColor: token("brand-muted"),
});

/** The scrolling list of rows, inset from the card's edge. */
const listSurface = (): ViewStyle => ({
  paddingHorizontal: 6,
  paddingVertical: 6,
  gap: 2,
});

/** A row of cells. */
const rowSurface = (): ViewStyle => ({
  flexDirection: "row",
  alignItems: "center",
  gap: 4,
  paddingVertical: 1,
});

/** One emoji cell: a square touch target whose radius is concentric with the card. */
const itemSurface = (): TextStyle => ({
  flex: 1,
  height: 36,
  alignItems: "center",
  justifyContent: "center",
  fontSize: 22,
  lineHeight: 28,
  color: token("foreground"),
  ...corners(concentric(R.card, 6)),
  ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity, transform"),
});

/** A group heading: small, muted and spaced from its row. */
const groupHeaderSurface = (): TextStyle => ({
  fontSize: 11,
  fontWeight: "600",
  letterSpacing: 0.5,
  color: token("muted-foreground"),
  paddingHorizontal: 8,
  paddingTop: 10,
  paddingBottom: 4,
});

function PickerEmpty(props: { label: string }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 30, paddingHorizontal: 16 }}>
      <Icon name="search" size={18} tint={token("muted-foreground")} />
      <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{props.label}</Text>
    </View>
  );
}

function PickerLoading(props: { label: string }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 30, paddingHorizontal: 16 }}>
      <Spinner tint={token("muted-foreground")} decorative />
      <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{props.label}</Text>
    </View>
  );
}

/**
 * The emoji picker in Solid Glass: the native virtualized, keyboard-driven
 * `nsh/base` picker styled as a glass pane, with a glass search band, muted
 * group headings and clear-glass hover/focus cells. Every behaviour (query
 * filtering, groups, annotations, skin tone, selection, highlight, focus and
 * cancel) stays native; slots and labels are forwarded so pages own the copy.
 */
export function EmojiPicker(props: EmojiPickerProps) {
  const searchPrefix = () =>
    props.searchPrefix !== undefined ? props.searchPrefix : <Icon name="search" size={15} tint={token("muted-foreground")} />;
  const empty = () =>
    props.empty !== undefined ? props.empty : <PickerEmpty label={props.emptyLabel ?? "No matching emoji"} />;
  const loading = () =>
    props.loading !== undefined ? props.loading : <PickerLoading label={props.loadingLabel ?? "Loading emoji…"} />;
  return (
    <BaseEmojiPicker
      {...props}
      ref={props.ref}
      accessibilityLabel={props.accessibilityLabel ?? "Emoji picker"}
      searchAccessibilityLabel={props.searchAccessibilityLabel ?? props.accessibilityLabel ?? "Search emoji"}
      style={[pickerSurface(), props.style ?? {}]}
      searchBarStyle={[searchBarSurface(), props.searchBarStyle ?? {}]}
      searchStyle={[searchInputSurface(), props.searchStyle ?? {}]}
      listStyle={[listSurface(), props.listStyle ?? {}]}
      rowStyle={[rowSurface(), props.rowStyle ?? {}]}
      itemClass={props.itemClass ?? ITEM_CLASS}
      itemStyle={[itemSurface(), props.itemStyle ?? {}]}
      groupStyle={[groupHeaderSurface(), props.groupStyle ?? {}]}
      searchPrefix={searchPrefix()}
      empty={empty()}
      loading={loading()}
    />
  );
}
