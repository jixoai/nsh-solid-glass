// The Solid Glass AI Elements kit.
//
// shadcn/ui's current AI Elements define the vocabulary of a chat and agent
// interface: a transcript that follows the reader, messages and bubbles,
// attachments, a prompt composer, reasoning/tool/plan traces, sources and
// citations, context use, confirmations, model selection, checkpoints,
// suggestions, stack traces, subagents, terminals, test results and a changed
// file tree. This module rebuilds that vocabulary natively: nsh/base owns the
// behaviour, nsh draws the views, and every surface comes from the Solid Glass
// materials.
//
// Rules kept here, as in the rest of the kit:
// - colours come from `token()`, surfaces from `../materials`; no hex;
// - every radius is a superellipse through `corners()`, and a radius nested in
//   a pane goes through `concentric()`;
// - state changes carry `motion()`, popups `popupMotion()` with the native
//   starting/ending styles;
// - no label is imported from an i18n module: every visible string is a prop
//   with an English default that the page overrides.

import {
  Clipboard,
  List,
  Scroll,
  Text,
  cleanup,
  computed,
  context as createContext,
  effect,
  keymap,
  reduceMotion,
  signal,
  token,
  View,
  type Accessor,
  type InputStyle,
  type JSX,
  type ListContentStyle,
  type ListRef,
  type ScrollEvent,
  type ScrollRef,
  type TextStyle,
  type ViewRef,
  type ViewStyle,
  type ViewToken,
} from "nsh";
import { Input as BaseTextInput } from "nsh/base";
import { Avatar, Button, GradientText, IconButton, Progress, Spinner } from "./base";
import { compositionGate } from "./composition";
import { Icon, type IconName } from "../Icon";
import { BLUR, corners, hovered, pane, R, selected, toneInk } from "../materials";
import { concentric, MOTION, motion } from "../motion";
import { Popover } from "./overlays";

// ---------------------------------------------------------------------------
// Shared vocabulary
// ---------------------------------------------------------------------------

/** The lifecycle a trace, tool, queue row or step can be in. */
export type AIStatus = "pending" | "running" | "success" | "done" | "error" | "denied";

/** The four states a trace line shows. */
export type TraceStatus = "pending" | "running" | "success" | "error";

/** The statuses a tool call reports. */
export type ToolStatus = "running" | "done" | "error" | "denied";

/** The tone a status paints its icon and label with. */
function statusTone(status: AIStatus | TraceStatus | ToolStatus): string {
  if (status === "running") return toneInk("running");
  if (status === "success" || status === "done") return toneInk("success");
  if (status === "error") return toneInk("destructive");
  if (status === "denied") return toneInk("warning");
  return token("muted-foreground");
}

/** The Lucide mark a status uses when the caller gives none. */
function statusIcon(status: AIStatus | TraceStatus | ToolStatus): IconName {
  if (status === "running") return "loader-circle";
  if (status === "success" || status === "done") return "circle-check";
  if (status === "error") return "circle-x";
  if (status === "denied") return "x";
  return "clock";
}

/** The English word a status reports, overridable per component. */
function statusWord(status: AIStatus | TraceStatus | ToolStatus, labels?: Partial<Record<AIStatus | TraceStatus | ToolStatus, string>>): string {
  if (labels?.[status]) return labels[status] as string;
  if (status === "running") return "Running";
  if (status === "success" || status === "done") return "Done";
  if (status === "error") return "Failed";
  if (status === "denied") return "Denied";
  return "Pending";
}

/** A short duration, as a reasoning line writes it. */
function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const seconds = ms / 1000;
  const rounded = seconds >= 10 ? Math.round(seconds) : Math.round(seconds * 10) / 10;
  return `${rounded}s`;
}

/** A quiet pane for traces and inline cards: one hairline, no elevation. */
function quietSurface(style?: ViewStyle): ViewStyle {
  return {
    backgroundColor: token("muted"),
    ...corners(R.control),
    boxShadow: `inset 0 1px 0 ${token("glass-control-rim")}, inset 0 0 0 1px ${token("border")}`,
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
    ...(style ?? {}),
  };
}

/** The focus edge shared by pressable rows and fields. */
function focusRing(): ViewStyle {
  return { outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 };
}

/** A chevron that turns with the disclosure it belongs to. */
function Chevron(props: { open: boolean; tint?: string }) {
  return (
    <View style={{ rotate: props.open ? 90 : 0, ...motion(MOTION.base, MOTION.float, "transform") }}>
      <Icon name="chevron-right" size={13} tint={props.tint ?? token("muted-foreground")} />
    </View>
  );
}

/** The status mark of a trace: a spinner while running, an icon otherwise. */
export function TraceIcon(props: { status?: AIStatus | TraceStatus | ToolStatus; name?: IconName; icon?: IconName; size?: number }) {
  const size = () => props.size ?? 15;
  const running = () => (props.status ?? "pending") === "running";
  return (
    <View style={{ width: size(), height: size(), alignItems: "center", justifyContent: "center" }}>
      <If when={running()}>
        <Spinner size="sm" tint={statusTone(props.status ?? "pending")} decorative />
      </If>
      <If when={!running()}>
        <Icon name={props.name ?? props.icon ?? statusIcon(props.status ?? "pending")} size={size()} tint={statusTone(props.status ?? "pending")} />
      </If>
    </View>
  );
}

/** The title of a trace line. */
export function TraceTitle(props: { children?: JSX.Element; style?: TextStyle }) {
  return <Text style={{ flex: 1, fontSize: 13, fontWeight: "500", color: token("foreground"), ...(props.style ?? {}) }}>{props.children}</Text>;
}

/** The description under a trace line. */
export function TraceDescription(props: { children?: JSX.Element; style?: TextStyle }) {
  return <Text style={{ fontSize: 11.5, lineHeight: 16, color: token("muted-foreground"), ...(props.style ?? {}) }}>{props.children}</Text>;
}

// ---------------------------------------------------------------------------
// Message, Bubble, MessageScroller
// ---------------------------------------------------------------------------

/** Which side a message sits on. */
export type BubbleAlign = "start" | "end";

/** Which edge the in-flow reaction row marks: `bottom` (default) after the
 * bubble content; `top` marks the upper-edge row (render it as the Bubble's
 * first child to sit above the bubble content). Flow order decides where the
 * row sits; `side` never changes alignment. */
export type BubbleReactionSide = "top" | "bottom";

/** The Solid Glass surfaces a bubble can wear. The names and their paints are
 * the pinned upstream set (`default`, `secondary`, `muted`, `tinted`, `outline`,
 * `ghost`, `destructive`); `accent` remains as a legacy alias of `tinted` so
 * pages written against the earlier kit keep working. */
export type BubbleVariant = "default" | "secondary" | "muted" | "tinted" | "accent" | "outline" | "ghost" | "destructive";

/** `--radius-xl`: upstream's `rounded-xl`, 1.4 × the 14 px theme radius. */
const BUBBLE_RADIUS = 19.6;

/** The upstream `.glass-control` edge shared by the bubble's clear panes. */
const bubbleEdge = `inset 0 1px 0 ${token("glass-control-rim")}, inset 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}`;

/** The surface of a bubble, before layout. Mirrors upstream `bubble.tsx`
 * plus `solid-glass.css`: the default bubble is clear glass over the
 * secondary fill (not a block of ink), and every kind keeps the finish at its
 * edge. */
function bubbleSurface(variant: BubbleVariant): ViewStyle {
  if (variant === "ghost") {
    return { backgroundColor: "transparent", ...corners(0), ...motion(MOTION.base, MOTION.ease, "backgroundColor") };
  }
  if (variant === "destructive") {
    return {
      backgroundColor: `color-mix(in oklch, ${token("destructive")} 10%, transparent)`,
      ...corners(BUBBLE_RADIUS),
      boxShadow: `inset 0 1px 0 color-mix(in oklch, ${token("destructive")} 30%, transparent), inset 0 0 0 1px color-mix(in oklch, ${token("destructive")} 16%, transparent)`,
      ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
    };
  }
  if (variant === "muted" || variant === "outline") {
    // Upstream paints both kinds with `--panel`; `outline`'s own border is
    // cancelled by the glass pane rules (`border-width: 0`).
    return {
      backgroundColor: token("panel"),
      backdropFilter: BLUR.pane,
      ...corners(BUBBLE_RADIUS),
      boxShadow: bubbleEdge,
      ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
    };
  }
  if (variant === "tinted" || variant === "accent") {
    return {
      backgroundColor: token("bubble-tinted"),
      ...corners(BUBBLE_RADIUS),
      boxShadow: bubbleEdge,
      ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
    };
  }
  // `default` and `secondary`: a small pane of clear glass over the secondary
  // fill. Upstream's CSS turns the default's primary ink back into this pane.
  return {
    backgroundColor: token("secondary"),
    backdropFilter: BLUR.control,
    ...corners(BUBBLE_RADIUS),
    boxShadow: bubbleEdge,
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
  };
}

/** The column a run of bubbles shares: `flex flex-col gap-2`. */
export function BubbleGroup(props: { children?: JSX.Element; style?: ViewStyle; testID?: string }) {
  return (
    <View testID={props.testID} style={{ flexDirection: "column", gap: 8, minWidth: 0, ...(props.style ?? {}) }}>
      {props.children}
    </View>
  );
}

/** A row of quick reactions under a bubble. */
export interface BubbleReaction {
  id: string;
  label: string;
  icon?: IconName;
  count?: number;
  active?: boolean;
}

export interface BubbleReactionsProps {
  reactions: BubbleReaction[];
  onToggle?: (id: string) => void;
  align?: BubbleAlign;
  /** The bubble edge the row marks, in flow: `bottom` (default) renders after
   * the bubble content; `top` marks the upper-edge row (render it as the
   * Bubble's first child to sit above the bubble content). `side` only
   * documents that placement — alignment follows `align` or the Bubble. */
  side?: BubbleReactionSide;
  testID?: string;
}

/** The reaction pills as one flat pane of popover glass that fits its pills.
 * The row is in flow inside the Bubble column (no absolute positioning and no
 * translate), so the bubble's measured height includes it and a following
 * sibling (`Sources`, `MessageFooter`) starts below it instead of sitting
 * under the pills. The outer pane is the `popover()` fill and blur with the
 * flat edge recipe (rim, under-rim, edge, contact — no floating drop shade)
 * at `corners(R.pill)`, with 2 pt of padding so the pills sit inside one thin
 * ring. `align` pins the row to the start or end of the column; omitted, the
 * row follows the Bubble's own alignment exactly like a `side="bottom"` row
 * (no asymmetric default). `side` is kept for API compatibility and only
 * marks the edge: `side="top"` is the upper-edge row — render it as the
 * Bubble's first child and it sits above the bubble content; `side="bottom"`
 * (default) renders after the bubble content. A `side="top"` row placed after
 * the content stays in flow below it (flow order wins; the row never leaves
 * the flow to overlap the bubble or a sibling).
 *
 * Because the row is in flow, a row wider than the bubble content widens the
 * Bubble column (up to its 80% max width); a short end-aligned bubble should
 * pass the same `align` to `BubbleContent` — `BubbleContent` now defaults its
 * own `align` to the Bubble's `align` through `BubbleAlignContext`, so its
 * pane stays at the bubble's end when the reactions row is wider. The pills
 * wrap inside the pane (`flexWrap: "wrap"`, buttons `maxWidth: "100%"` with
 * `minWidth: 0`/`flexShrink: 1`) so a long reaction set stays inside the
 * clamped pane instead of running past it; a pill whose label is longer than
 * the pane can become multi-line (acceptable: it is contained, not clipped).
 * Each reaction button owns its padding (8 pt horizontal, 4 pt vertical,
 * 28 pt minimum height, a 13 pt label and a tabular muted count); the active
 * vote wears the shared `selected()` pane inside the row's 2 pt inset, and
 * hover, press and the focus ring stay as they were. */
export function BubbleReactions(props: BubbleReactionsProps) {
  const align = () => props.align;
  return (
    <View
      testID={props.testID}
      style={{
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 4,
        padding: 2,
        width: "fit-content",
        maxWidth: "100%",
        alignSelf: align() === "end" ? "flex-end" : align() === "start" ? "flex-start" : undefined,
        ...corners(R.pill),
        backgroundColor: token("popover"),
        backdropFilter: BLUR.pane,
        boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 -1px 0 ${token("popover-under")}, 0 0 0 1px ${token("popover-edge")}, 0 1px 2px ${token("glass-contact")}`,
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
      }}
    >
      <Each of={props.reactions}>
        {(reaction) => (
          <View
            role="button"
            accessibilityLabel={`${reaction().label}${reaction().count !== undefined ? `, ${reaction().count}` : ""}`}
            accessibilityState={{ selected: Boolean(reaction().active) }}
            hoverStyle={hovered()}
            activeStyle={{ opacity: 0.72 }}
            focusVisibleStyle={focusRing()}
            onPress={() => props.onToggle?.(reaction().id)}
            style={[
              {
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                minHeight: 28,
                paddingHorizontal: 8,
                paddingVertical: 4,
                maxWidth: "100%",
                minWidth: 0,
                flexShrink: 1,
                ...corners(R.pill),
                ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
              },
              reaction().active ? selected() : {},
            ]}
          >
            <If when={Boolean(reaction().icon)}>
              <Icon name={reaction().icon ?? "sparkles"} size={13} tint={token("muted-foreground")} />
            </If>
            <Text style={{ fontSize: 13, lineHeight: 18, color: token("foreground") }}>{reaction().label}</Text>
            <If when={reaction().count !== undefined}>
              <Text style={{ fontSize: 13, lineHeight: 18, fontVariant: ["tabular-nums"], color: token("muted-foreground") }}>{String(reaction().count ?? 0)}</Text>
            </If>
          </View>
        )}
      </Each>
    </View>
  );
}

export interface BubbleProps {
  align?: BubbleAlign;
  variant?: BubbleVariant;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** The column alignment of the enclosing `Bubble`, read by `BubbleContent`
 * so a content pane without its own `align` follows the Bubble's align. */
const BubbleAlignContext = createContext<() => BubbleAlign>(() => "start");

/** The column a bubble and its reactions sit in: upstream's
 * `relative flex w-fit max-w-[80%] min-w-0 flex-col gap-1`, self-aligned by
 * `align`; a ghost bubble may use the full width. The Bubble provides its
 * `align` to `BubbleContent` through `BubbleAlignContext`. */
export function Bubble(props: BubbleProps) {
  const align = () => props.align ?? "start";
  const ghost = () => props.variant === "ghost";
  return (
    <BubbleAlignContext.Provider value={align}>
      <View
        testID={props.testID}
        style={{
          position: "relative",
          flexDirection: "column",
          alignItems: align() === "end" ? "flex-end" : "flex-start",
          alignSelf: align() === "end" ? "flex-end" : "flex-start",
          gap: 4,
          minWidth: 0,
          width: "fit-content",
          maxWidth: ghost() ? "100%" : "80%",
          ...(props.style ?? {}),
        }}
      >
        {props.children}
      </View>
    </BubbleAlignContext.Provider>
  );
}

export interface BubbleContentProps {
  variant?: BubbleVariant;
  align?: BubbleAlign;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
}

/** The pane of a message: upstream's `w-fit max-w-full min-w-0
 * rounded-xl px-3 py-2 text-sm leading-relaxed`; the page supplies the 14 px
 * text through its own `Text` so both languages share one role. `align`
 * defaults to the enclosing `Bubble`'s `align` (via `BubbleAlignContext`), so
 * a short end-aligned bubble keeps its pane at the end even when an in-flow
 * reactions row is wider than the content; pass `align` explicitly to
 * override it. */
export function BubbleContent(props: BubbleContentProps) {
  const variant = () => props.variant ?? "default";
  const parentAlign = BubbleAlignContext();
  const align = () => props.align ?? parentAlign();
  return (
    <View
      testID={props.testID}
      accessible={Boolean(props.accessibilityLabel)}
      accessibilityLabel={props.accessibilityLabel}
      role={props.onPress ? "button" : undefined}
      hoverStyle={props.onPress ? { backgroundColor: `color-mix(in oklch, ${token("foreground")} 14%, transparent)` } : undefined}
      onPress={props.onPress}
      style={[
        bubbleSurface(variant()),
        {
          minWidth: 0,
          maxWidth: "100%",
          width: "fit-content",
          alignSelf: align() === "end" ? "flex-end" : "flex-start",
          paddingHorizontal: variant() === "ghost" ? 0 : 12,
          paddingVertical: variant() === "ghost" ? 0 : 8,
          ...(props.style ?? {}),
        },
      ]}
    >
      {props.children}
    </View>
  );
}

export interface MessageProps {
  align?: BubbleAlign;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** A run of messages sharing one speaker: upstream `flex flex-col gap-2`. */
export function MessageGroup(props: { children?: JSX.Element; style?: ViewStyle; testID?: string }) {
  return (
    <View testID={props.testID} style={{ flexDirection: "column", gap: 8, minWidth: 0, ...(props.style ?? {}) }}>
      {props.children}
    </View>
  );
}

/** A row of the transcript: an avatar and the message column. Upstream's
 * `group/message relative flex w-full min-w-0 gap-2 text-sm`; an end message
 * reverses the row. */
export function Message(props: MessageProps) {
  const align = () => props.align ?? "start";
  return (
    <View
      testID={props.testID}
      style={{
        position: "relative",
        flexDirection: align() === "end" ? "row-reverse" : "row",
        alignItems: "flex-start",
        gap: 8,
        width: "100%",
        minWidth: 0,
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export interface MessageAvatarProps {
  name?: string;
  src?: string;
  size?: "sm" | "md" | "lg";
  icon?: IconName;
  /** The message has a footer: upstream lifts the avatar by 32 px so it sits
   * level with the last line of text rather than the header. */
  footer?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

/** The speaker's face, or a product mark for the assistant. Upstream:
 * `min-w-8 self-end rounded-full bg-muted`, shifted up when a footer exists. */
export function MessageAvatar(props: MessageAvatarProps) {
  const box = () => (props.size === "lg" ? 40 : props.size === "md" ? 32 : 32);
  return (
    <View
      testID={props.testID}
      style={{
        width: box(),
        minWidth: box(),
        height: box(),
        alignItems: "center",
        justifyContent: "center",
        alignSelf: "flex-end",
        transform: [{ translateY: props.footer ? -32 : 0 }],
        ...motion(MOTION.base, MOTION.float, "transform"),
      }}
    >
      <If when={Boolean(props.icon)}>
        <View
          accessible
          accessibilityLabel={props.accessibilityLabel ?? props.name}
          style={{
            width: box(),
            height: box(),
            alignItems: "center",
            justifyContent: "center",
            ...corners(box() / 2),
            backgroundColor: token("muted"),
            boxShadow: `inset 0 0 0 1px ${token("glass-edge")}`,
          }}
        >
          <Icon name={props.icon ?? "sparkles"} size={Math.round(box() * 0.46)} tint={token("muted-foreground")} />
        </View>
      </If>
      <If when={!props.icon}>
        <Avatar name={props.name} src={props.src} size={props.size ?? "sm"} accessibilityLabel={props.accessibilityLabel ?? props.name} />
      </If>
    </View>
  );
}

export interface MessageContentProps {
  align?: BubbleAlign;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** The column holding a message's header, bubble and footer:
 * `flex w-full min-w-0 flex-col gap-2.5`. */
export function MessageContent(props: MessageContentProps) {
  const align = () => props.align ?? "start";
  return (
    <View
      testID={props.testID}
      style={{
        flex: 1,
        minWidth: 0,
        gap: 10,
        alignItems: align() === "end" ? "flex-end" : "flex-start",
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export interface MessageHeaderProps {
  name?: string;
  detail?: string;
  icon?: IconName;
  align?: BubbleAlign;
  /** A ghost message drops the 12 px inset, as upstream's group rule does. */
  ghost?: boolean;
  children?: JSX.Element;
  testID?: string;
  style?: ViewStyle;
}

/** The speaker's name and the time of the message: `px-3 text-xs
 * font-medium text-muted-foreground`. */
export function MessageHeader(props: MessageHeaderProps) {
  const align = () => props.align ?? "start";
  return (
    <View
      testID={props.testID}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: props.ghost ? 0 : 12,
        minWidth: 0,
        maxWidth: "100%",
        justifyContent: align() === "end" ? "flex-end" : "flex-start",
        ...(props.style ?? {}),
      }}
    >
      <If when={Boolean(props.icon)}>
        <Icon name={props.icon ?? "sparkles"} size={12} tint={token("muted-foreground")} />
      </If>
      {props.children}
      <If when={Boolean(props.name)}>
        <Text style={{ fontSize: 12, fontWeight: "500", color: token("muted-foreground") }}>{props.name ?? ""}</Text>
      </If>
      <If when={Boolean(props.detail)}>
        <Text style={{ fontSize: 12, fontWeight: "500", color: token("muted-foreground") }}>{props.detail ?? ""}</Text>
      </If>
    </View>
  );
}

export interface MessageFooterProps {
  align?: BubbleAlign;
  /** A ghost message drops the 12 px inset, as upstream's group rule does. */
  ghost?: boolean;
  children?: JSX.Element;
  testID?: string;
  style?: ViewStyle;
}

/** The actions under a message: `px-3 text-xs font-medium
 * text-muted-foreground`, justified to the end for an end message. */
export function MessageFooter(props: MessageFooterProps) {
  const align = () => props.align ?? "start";
  return (
    <View
      testID={props.testID}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: props.ghost ? 0 : 12,
        minWidth: 0,
        maxWidth: "100%",
        justifyContent: align() === "end" ? "flex-end" : "flex-start",
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

/** Scroll facts reported by a `MessageScroller` body (both the raw viewport
 *  and the virtualized List): the content offset, the viewport height and the
 *  laid-out content height, in points. A host reads them for a top veil, a
 *  scroll-position restore, or a scroll-linked control. */
export interface MessageScrollerScrollFacts {
  offsetY: number;
  viewportHeight: number;
  contentHeight: number;
}

/** What the scroller shares with its viewport, List body and jump button. */
interface ScrollerValue {
  atEnd: Accessor<boolean>;
  setAtEnd: (atEnd: boolean) => void;
  setViewport: (ref: ScrollRef | null) => void;
  setList: (ref: ListRef | null) => void;
  threshold: Accessor<number | undefined>;
  followToEnd: () => void;
  jumpToLatest: () => void;
  reportScroll: (facts: MessageScrollerScrollFacts) => void;
}

const ScrollerContext = createContext<ScrollerValue | null>(null);

export interface MessageScrollerProps<T = unknown> {
  children?: JSX.Element;
  /** How far from the end still counts as following it; 32 pt by default. */
  threshold?: number;
  style?: ViewStyle;
  testID?: string;
  /**
   * Virtualized body (additive): when `items` is provided the scroller drives
   * an `nsh` recycling `List` instead of the raw `MessageScrollerViewport`
   * composition, so only rows near the viewport mount. Omit it to mount every
   * child as before. `renderItem` is the row renderer for each recycled cell.
   */
  items?: readonly T[];
  /** Renders one row of the virtualized List (called once per recycled cell;
   *  `item` and `index` are accessors that follow the reused cell). Required
   *  with `items`. */
  renderItem?: (item: () => T, index: () => number) => JSX.Element;
  /** The List row key (default: the item's identity). */
  keyExtractor?: (item: T, index: number) => string;
  /** Estimated height of rows not measured yet, in points (default 96). */
  estimatedItemSize?: number;
  /** Padding and gap of the virtualized List content (default `{ gap: 24 }`,
   *  matching `MessageScrollerContent`). */
  contentStyle?: ListContentStyle;
  /** Slot above the virtualized List rows, scrolling with them. */
  header?: JSX.Element;
  /** Slot below the virtualized List rows, scrolling with them. */
  footer?: JSX.Element;
  /** Slot shown instead of the rows while `items` is empty. */
  empty?: JSX.Element;
  /** Accessible name of the virtualized List landmark; defaults to
   *  "Conversation" (the raw viewport's default). */
  accessibilityLabel?: string;
  /** Fires when the follow state changes (paused when the reader scrolls away,
   *  resumed at the end, or set by the jump control); also reported once on
   *  mount with the initial state. */
  onAtEndChange?: (atEnd: boolean) => void;
  /** Reports the body's scroll facts: on every List scroll and when the List's
   *  laid-out content height changes (with the latest offset and viewport
   *  height). */
  onScroll?: (facts: MessageScrollerScrollFacts) => void;
  /** Forwarded to the virtualized List: viewability tokens for the mounted
   *  rows (`viewableItems` / `changed`, each with key, index and item). */
  onViewableItemsChange?: (info: { viewableItems: ViewToken<T>[]; changed: ViewToken<T>[] }) => void;
  /** Forwarded to the virtualized List: fires as rows near the end. */
  onLoadMore?: () => void;
  /** Forwarded to the virtualized List: fires as the start comes near. */
  onLoadMoreAtStart?: () => void;
}

/**
 * A transcript that follows the end until the reader scrolls away, then shows
 * a jump-to-latest control. The viewport reports its offset, so the behaviour
 * is the same with a mouse, a wheel, a trackpad or a finger.
 *
 * With `items` and `renderItem` the body is an `nsh` recycling `List`
 * (`initialScrollAtEnd`, `alignment="bottom"`,
 * `maintainVisibleContentPosition` at the follow threshold, `role="region"`
 * with `accessibilityLabel`), so a thousand-message transcript mounts only the
 * rows near the viewport. `MessageScrollerButton` (as a child) jumps through
 * `ListRef.scrollToEnd`, `atEnd` is derived from the List's scroll and
 * content-size facts, and `onAtEndChange` / `onScroll` report the state a host
 * needs for a veil and per-session restore. The raw composition
 * (`MessageScrollerViewport` + `MessageScrollerContent` + `MessageScrollerItem`)
 * is unchanged when `items` is absent.
 */
export function MessageScroller<T = unknown>(props: MessageScrollerProps<T>) {
  const atEnd = signal(true);
  const viewport = signal<ScrollRef | null>(null);
  const list = signal<ListRef | null>(null);
  let reportedAtEnd: boolean | null = null;
  const reportAtEnd = (next: boolean) => {
    if (reportedAtEnd === next) return;
    reportedAtEnd = next;
    props.onAtEndChange?.(next);
  };
  effect(() => {
    reportAtEnd(atEnd());
  });
  const setAtEnd = (next: boolean) => {
    if (atEnd() === next) return;
    atEnd.set(next);
    reportAtEnd(next);
  };
  const value: ScrollerValue = {
    atEnd,
    setAtEnd,
    setViewport: (ref) => viewport.set(ref),
    setList: (ref) => list.set(ref),
    threshold: () => props.threshold,
    followToEnd: () => {
      const target = list();
      if (target) target.scrollToEnd({ animated: false });
      else viewport()?.scrollTo({ y: 1_000_000, animated: false });
      setAtEnd(true);
    },
    jumpToLatest: () => {
      const target = list();
      if (target) target.scrollToEnd({ animated: !reduceMotion() });
      else viewport()?.scrollTo({ y: 1_000_000, animated: true });
      setAtEnd(true);
    },
    reportScroll: (facts) => props.onScroll?.(facts),
  };
  return (
    <ScrollerContext.Provider value={value}>
      <View testID={props.testID} style={{ flex: 1, minHeight: 0, position: "relative", ...(props.style ?? {}) }}>
        <If when={props.items !== undefined}>
          <MessageScrollerList
            items={props.items ?? []}
            renderItem={props.renderItem}
            keyExtractor={props.keyExtractor}
            estimatedItemSize={props.estimatedItemSize}
            contentStyle={props.contentStyle}
            header={props.header}
            footer={props.footer}
            empty={props.empty}
            accessibilityLabel={props.accessibilityLabel}
            onViewableItemsChange={props.onViewableItemsChange}
            onLoadMore={props.onLoadMore}
            onLoadMoreAtStart={props.onLoadMoreAtStart}
            testID={props.testID}
          />
        </If>
        {props.children}
      </View>
    </ScrollerContext.Provider>
  );
}

/** The virtualized body: an `nsh` recycling List over `items`, sharing the
 *  scroller's at-end state, jump target and scroll facts. */
function MessageScrollerList<T = unknown>(props: {
  items: readonly T[];
  renderItem?: (item: () => T, index: () => number) => JSX.Element;
  keyExtractor?: (item: T, index: number) => string;
  estimatedItemSize?: number;
  contentStyle?: ListContentStyle;
  header?: JSX.Element;
  footer?: JSX.Element;
  empty?: JSX.Element;
  accessibilityLabel?: string;
  onViewableItemsChange?: (info: { viewableItems: ViewToken<T>[]; changed: ViewToken<T>[] }) => void;
  onLoadMore?: () => void;
  onLoadMoreAtStart?: () => void;
  testID?: string;
}) {
  const shared = ScrollerContext();
  const threshold = () => shared?.threshold() ?? 32;
  // Last scroll geometry, so a content shrink (e.g. a cleared window) can
  // re-evaluate `atEnd` without waiting for the next scroll event.
  let lastScroll: { offsetY: number; viewportHeight: number } | null = null;
  let lastContentHeight = 0;
  const nearBottom = (offsetY: number, viewportHeight: number, contentHeight: number) =>
    offsetY + viewportHeight >= contentHeight - threshold();
  cleanup(() => shared?.setList(null));
  const reportScroll = (offsetY: number, viewportHeight: number, contentHeight: number) => {
    shared?.reportScroll({ offsetY, viewportHeight, contentHeight });
  };
  const onScroll = (event: ScrollEvent) => {
    lastScroll = { offsetY: event.offset.y, viewportHeight: event.size.height };
    lastContentHeight = event.contentSize.height;
    if (!shared) return;
    shared.setAtEnd(nearBottom(event.offset.y, event.size.height, event.contentSize.height));
    reportScroll(event.offset.y, event.size.height, event.contentSize.height);
  };
  const onContentSize = (event: { size: { height: number } }) => {
    const height = event.size.height;
    if (lastScroll && shared) {
      if (height < lastContentHeight) shared.setAtEnd(nearBottom(lastScroll.offsetY, lastScroll.viewportHeight, height));
      reportScroll(lastScroll.offsetY, lastScroll.viewportHeight, height);
    }
    lastContentHeight = height;
  };
  return (
    <List
      testID={props.testID ? `${props.testID}-list` : undefined}
      style={{ flex: 1 }}
      role="region"
      accessibilityLabel={props.accessibilityLabel ?? "Conversation"}
      each={props.items}
      keyExtractor={props.keyExtractor}
      estimatedItemSize={props.estimatedItemSize ?? 96}
      initialScrollAtEnd
      alignment="bottom"
      maintainVisibleContentPosition={{ autoscrollToBottomThreshold: threshold() }}
      contentStyle={props.contentStyle ?? { gap: 24 }}
      onScroll={onScroll}
      onContentSizeChange={onContentSize}
      onViewableItemsChange={props.onViewableItemsChange}
      onLoadMore={props.onLoadMore}
      onLoadMoreAtStart={props.onLoadMoreAtStart}
      header={props.header}
      footer={props.footer}
      empty={props.empty}
      ref={(node) => shared?.setList(node)}
    >
      {(item, index) => (props.renderItem ? props.renderItem(item, index) : <View />)}
    </List>
  );
}

export interface MessageScrollerViewportProps {
  children?: JSX.Element;
  threshold?: number;
  style?: ViewStyle;
  testID?: string;
  accessibilityLabel?: string;
}

/** The scroller's viewport: the only region that scrolls. */
export function MessageScrollerViewport(props: MessageScrollerViewportProps) {
  const shared = ScrollerContext();
  const viewportHeight = signal(0);
  const contentHeight = signal(0);
  const offsetY = signal(0);
  let lastFollow = -1;
  let pending: ReturnType<typeof setTimeout> | null = null;
  cleanup(() => {
    if (pending !== null) clearTimeout(pending);
  });
  const scheduleFollow = () => {
    if (!shared || !shared.atEnd()) return;
    const height = viewportHeight();
    const content = contentHeight();
    if (height <= 0 || content <= 0) return;
    const y = Math.max(0, content - height);
    if (y === lastFollow) return;
    lastFollow = y;
    if (pending !== null) clearTimeout(pending);
    pending = setTimeout(() => {
      pending = null;
      if (!shared || !shared.atEnd()) return;
      shared.followToEnd();
    }, 0);
  };
  return (
    <Scroll
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? "Conversation"}
      scrollbar={false}
      onLayout={(event) => {
        viewportHeight.set(event.bounds.size.height);
        scheduleFollow();
      }}
      onScroll={(event) => {
        if (!shared) return;
        offsetY.set(event.offset.y);
        shared.setAtEnd(event.offset.y + event.size.height >= event.contentSize.height - (props.threshold ?? shared.threshold() ?? 32));
        shared.reportScroll({ offsetY: event.offset.y, viewportHeight: event.size.height, contentHeight: event.contentSize.height });
      }}
      ref={(node) => shared?.setViewport(node)}
      style={{ flex: 1, minHeight: 0, ...(props.style ?? {}) }}
      contentStyle={{ flexGrow: 1 }}
    >
      <View
        onLayout={(event) => {
          contentHeight.set(event.bounds.size.height);
          shared?.reportScroll({ offsetY: offsetY(), viewportHeight: viewportHeight(), contentHeight: event.bounds.size.height });
          scheduleFollow();
        }}
        style={{ flexDirection: "column", gap: 0, padding: 0 }}
      >
        {props.children}
      </View>
    </Scroll>
  );
}

export interface MessageScrollerContentProps {
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** The column of transcript rows: upstream `gap-6` (24 pt). */
export function MessageScrollerContent(props: MessageScrollerContentProps) {
  return (
    <View testID={props.testID} style={{ flexDirection: "column", gap: 24, ...(props.style ?? {}) }}>
      {props.children}
    </View>
  );
}

export interface MessageScrollerItemProps {
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** One row of the transcript. */
export function MessageScrollerItem(props: MessageScrollerItemProps) {
  return (
    <View testID={props.testID} style={{ width: "100%", ...(props.style ?? {}) }}>
      {props.children}
    </View>
  );
}

export interface MessageScrollerButtonProps {
  label?: string;
  onPress?: () => void;
  alwaysVisible?: boolean;
  style?: ViewStyle;
  testID?: string;
}

/** The jump-to-latest control, shown once the reader leaves the end. */
export function MessageScrollerButton(props: MessageScrollerButtonProps) {
  const shared = ScrollerContext();
  if (!shared) return null;
  return (
    <If when={Boolean(props.alwaysVisible) || !shared.atEnd()}>
      <View style={{ position: "absolute", bottom: 12, left: 0, right: 0, alignItems: "center" }}>
        <Button
          testID={props.testID}
          label={props.label ?? "Jump to latest"}
          icon="arrow-down"
          size="sm"
          variant="secondary"
          accessibilityLabel={props.label ?? "Jump to latest"}
          onPress={() => {
            shared.jumpToLatest();
            props.onPress?.();
          }}
          style={{ boxShadow: `0 8px 22px -10px ${token("glass-shade")}`, ...(props.style ?? {}) }}
        />
      </View>
    </If>
  );
}

// ---------------------------------------------------------------------------
// Attachment
// ---------------------------------------------------------------------------

/** The five states upstream's Attachment reports. `status` is kept as an
 * alias for the earlier kit's four-state prop. */
export type AttachmentStatus = "idle" | "uploading" | "processing" | "done" | "error";

export type AttachmentSize = "default" | "sm" | "xs";
export type AttachmentOrientation = "horizontal" | "vertical";

const ATTACHMENT_METRICS: Record<AttachmentSize, { gap: number; fontSize: number; media: number; mediaRadius: number; cardRadius: number }> = {
  default: { gap: 8, fontSize: 14, media: 40, mediaRadius: 14, cardRadius: 19.6 },
  sm: { gap: 10, fontSize: 12, media: 32, mediaRadius: 14, cardRadius: 19.6 },
  xs: { gap: 6, fontSize: 12, media: 28, mediaRadius: 11.2, cardRadius: 14 },
};

export interface AttachmentProps {
  children?: JSX.Element;
  /** The earlier kit's prop; `state` wins when both are given. */
  status?: AttachmentStatus;
  state?: AttachmentStatus;
  size?: AttachmentSize;
  orientation?: AttachmentOrientation;
  onPress?: () => void;
  onRemove?: () => void;
  style?: ViewStyle;
  testID?: string;
}

/** A file attached to a prompt or a message. Upstream's card pane: a `bg-card`
 * surface, a 19.6 pt card radius (14 pt at `xs`), and the state's edge. */
export function Attachment(props: AttachmentProps) {
  const size = () => props.size ?? "default";
  const metrics = () => ATTACHMENT_METRICS[size()];
  const orientation = () => props.orientation ?? "horizontal";
  const state = () => props.state ?? props.status ?? "done";
  return (
    <View
      testID={props.testID}
      hoverStyle={props.onPress ? { backgroundColor: token("hover-faint") } : undefined}
      activeStyle={props.onPress ? { opacity: 0.8 } : undefined}
      onPress={props.onPress}
      style={[
        {
          ...pane(),
          ...corners(metrics().cardRadius),
          flexDirection: orientation() === "vertical" ? "column" : "row",
          alignItems: orientation() === "vertical" ? "flex-start" : "center",
          flexWrap: "wrap",
          width: orientation() === "vertical" ? 96 : "fit-content",
          minWidth: orientation() === "vertical" ? 0 : 160,
          maxWidth: "100%",
          padding: 8,
          gap: metrics().gap,
          ...(state() === "idle" ? { borderWidth: 1, borderStyle: "dashed", borderColor: token("border") } : {}),
          ...(state() === "error" ? { borderWidth: 1, borderColor: `color-mix(in oklch, ${token("destructive")} 30%, transparent)`, backgroundColor: token("card") } : {}),
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
        },
        props.style ?? {},
      ]}
    >
      {props.children}
    </View>
  );
}

export interface AttachmentMediaProps {
  icon?: IconName;
  status?: AttachmentStatus;
  state?: AttachmentStatus;
  /** Named size, or the earlier kit's numeric box in points (legacy). */
  size?: AttachmentSize | number;
  orientation?: AttachmentOrientation;
  /** `image` lets an `Image` child fill the square, as upstream's media does. */
  variant?: "icon" | "image";
  /** The image or thumbnail that fills the square when `variant` is `image`;
   * ignored without `variant="image"` or while uploading. */
  children?: JSX.Element;
  /** Overrides the size's box (the earlier kit exposed this). */
  boxSize?: number;
  style?: ViewStyle;
}

/** The file's mark: a 40 pt (32 sm / 28 xs) square of clear glass, full width
 * in a vertical attachment, holding its type icon, an `image` child when
 * `variant="image"`, or a spinner while it uploads. */
export function AttachmentMedia(props: AttachmentMediaProps) {
  const numeric = () => typeof props.size === "number";
  const size = () => (typeof props.size === "number" ? "default" : props.size ?? "default");
  const metrics = () => ATTACHMENT_METRICS[size()];
  const orientation = () => props.orientation ?? "horizontal";
  const state = () => props.state ?? props.status ?? "done";
  const box = () => props.boxSize ?? (numeric() ? (props.size as number) : metrics().media);
  const vertical = () => orientation() === "vertical";
  const uploading = () => state() === "uploading" || state() === "processing";
  return (
    <View
      style={{
        width: vertical() ? "100%" : box(),
        height: vertical() ? box() : box(),
        aspectRatio: 1,
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        ...corners(metrics().mediaRadius),
        backgroundColor: state() === "error" ? `color-mix(in oklch, ${token("destructive")} 10%, transparent)` : token("muted"),
        boxShadow: `inset 0 1px 0 ${token("glass-inner")}, inset 0 0 0 1px ${token("glass-edge")}`,
        opacity: props.variant === "image" && !uploading() ? 1 : undefined,
        ...(props.style ?? {}),
      }}
    >
      <If when={uploading()}>
        <Spinner size="sm" decorative tint={state() === "error" ? toneInk("destructive") : undefined} />
      </If>
      <If when={!uploading()}>
        <If when={props.variant === "image" && Boolean(props.children)}>
          <View style={{ width: "100%", height: "100%" }}>{props.children}</View>
        </If>
        <If when={props.variant !== "image" || !props.children}>
          <Icon
            name={props.icon ?? "file-text"}
            size={vertical() ? 24 : numeric() ? Math.round(box() * 0.48) : size() === "xs" ? 14 : 16}
            tint={state() === "error" ? toneInk("destructive") : token("foreground")}
          />
        </If>
      </If>
    </View>
  );
}

export interface AttachmentContentProps {
  children?: JSX.Element;
  orientation?: AttachmentOrientation;
  style?: ViewStyle;
}

/** The text column: `flex-1 min-w-0 leading-tight`, inset 4 pt in a vertical
 * attachment. */
export function AttachmentContent(props: AttachmentContentProps) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        maxWidth: "100%",
        gap: 0,
        paddingHorizontal: props.orientation === "vertical" ? 4 : 0,
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

/** An attachment's name: 14 pt medium (12 pt at `sm`/`xs`), one line. */
export function AttachmentTitle(props: { children?: JSX.Element; size?: AttachmentSize; style?: TextStyle }) {
  return (
    <Text
      style={{
        numberOfLines: 1,
        fontSize: ATTACHMENT_METRICS[props.size ?? "default"].fontSize,
        lineHeight: ATTACHMENT_METRICS[props.size ?? "default"].fontSize * 1.35,
        fontWeight: "500",
        color: token("foreground"),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </Text>
  );
}

/** An attachment's size, type or upload state: 12 pt muted, 2 pt under the
 * title, destructive while the upload failed. */
export function AttachmentDescription(props: { children?: JSX.Element; state?: AttachmentStatus; style?: TextStyle }) {
  return (
    <Text
      style={{
        numberOfLines: 1,
        marginTop: 2,
        fontSize: 12,
        lineHeight: 16,
        color: props.state === "error" ? toneInk("destructive") : token("muted-foreground"),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </Text>
  );
}

/** The action row: inline at the end, or absolute over the media in a
 * vertical attachment. */
export function AttachmentActions(props: { children?: JSX.Element; orientation?: AttachmentOrientation; style?: ViewStyle }) {
  const vertical = () => props.orientation === "vertical";
  return (
    <View
      style={{
        zIndex: 20,
        flexDirection: "row",
        alignItems: "center",
        flexShrink: 0,
        gap: vertical() ? 4 : 4,
        ...(vertical() ? { position: "absolute", top: 12, right: 12 } : {}),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export interface AttachmentActionProps {
  icon: IconName;
  label: string;
  onPress?: () => void;
  testID?: string;
}

/** One icon action on an attachment (remove, open, retry), 24 pt at the
 * upstream `icon-xs` size. */
export function AttachmentAction(props: AttachmentActionProps) {
  return <IconButton icon={props.icon} accessibilityLabel={props.label} size="sm" onPress={props.onPress} testID={props.testID} />;
}

export interface AttachmentTriggerProps {
  label: string;
  onPress?: () => void;
  children?: JSX.Element;
  testID?: string;
}

/** An invisible button over the whole card, so a card that opens a file is
 * still one press target (upstream's `absolute inset-0 z-10`). */
export function AttachmentTrigger(props: AttachmentTriggerProps) {
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      focusVisibleStyle={focusRing()}
      style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}
    >
      {props.children}
    </View>
  );
}

/** A horizontal rail of attachments: `flex gap-3 overflow-x-auto py-1`, each
 * card a snap stop. */
export function AttachmentGroup(props: { children?: JSX.Element; style?: ViewStyle; testID?: string }) {
  return (
    <Scroll testID={props.testID} horizontal style={{ width: "100%", ...(props.style ?? {}) }} contentStyle={{ flexDirection: "row", gap: 12, paddingVertical: 4, paddingBottom: 10, alignItems: "center" }}>
      {props.children}
    </Scroll>
  );
}

// ---------------------------------------------------------------------------
// InputGroup
// ---------------------------------------------------------------------------

export interface InputGroupProps {
  children?: JSX.Element;
  /** Stacked is the composer frame (padding 8, gap 7, column); inline is the
   * single-line form frame (one row, height 36, horizontal padding 11). */
  orientation?: "stacked" | "inline";
  disabled?: boolean;
  style?: ViewStyle;
  testID?: string;
}

export type InputGroupOrientation = "stacked" | "inline";

interface InputGroupValue {
  orientation: () => InputGroupOrientation;
}

const InputGroupContext = createContext<InputGroupValue | null>(null);

/** The orientation of the InputGroup around a part, defaulting to stacked. */
function inputGroupOrientation(): () => InputGroupOrientation {
  const shared = InputGroupContext();
  return () => shared?.orientation() ?? "stacked";
}

/** A glass field that holds an input, a textarea and the controls around them.
 * `orientation="stacked"` (default) is the AI composer frame: padding 8, gap 7,
 * a column. `orientation="inline"` is the single-line form frame: one row,
 * height 36, horizontal padding 11, with inline-start/inline-end addons as
 * prefix and suffix attachments and the input borderless inside. */
export function InputGroup(props: InputGroupProps) {
  const orientation = () => props.orientation ?? "stacked";
  const inline = () => orientation() === "inline";
  const value: InputGroupValue = { orientation };
  return (
    <InputGroupContext.Provider value={value}>
      <View
        testID={props.testID}
        style={[
          {
            backgroundColor: token("field"),
            backdropFilter: BLUR.control,
            ...corners(R.control),
            boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("field-edge")}, 0 1px 2px ${token("glass-contact")}`,
            ...(inline()
              ? { flexDirection: "row", alignItems: "center", gap: 8, height: 36, paddingHorizontal: 11 }
              : { padding: 8, gap: 7 }),
            opacity: props.disabled ? 0.55 : 1,
            ...motion(MOTION.base, MOTION.ease, "boxShadow, opacity, backgroundColor"),
          },
          props.style ?? {},
        ]}
        focusWithinStyle={{ boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("focus-line")}, 0 1px 2px ${token("glass-contact")}` }}
      >
        {props.children}
      </View>
    </InputGroupContext.Provider>
  );
}

export interface InputGroupInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  onSubmit?: (text: string) => void;
  /** An IME composition started or ended (`true` while composing). */
  onCompositionChange?: (composing: boolean) => void;
  style?: ViewStyle;
}

/** A single-line input inside an input group. */
export function InputGroupInput(props: InputGroupInputProps) {
  return (
    <InputSurface
      value={props.value}
      onChange={props.onChange}
      placeholder={props.placeholder}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      onSubmit={props.onSubmit}
      onCompositionChange={props.onCompositionChange}
      multiline={false}
      style={props.style}
    />
  );
}

export interface InputGroupTextareaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  onSubmit?: (text: string) => void;
  /** An IME composition started or ended (`true` while composing). */
  onCompositionChange?: (composing: boolean) => void;
  maxHeight?: number;
  style?: ViewStyle;
}

/** A multiline input inside an input group; its frame grows with the text. */
export function InputGroupTextarea(props: InputGroupTextareaProps) {
  return (
    <InputSurface
      value={props.value}
      onChange={props.onChange}
      placeholder={props.placeholder}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      onSubmit={props.onSubmit}
      onCompositionChange={props.onCompositionChange}
      multiline
      maxHeight={props.maxHeight}
      style={props.style}
    />
  );
}

/** The native input both input-group orientations draw on. */
function InputSurface(props: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  onSubmit?: (text: string) => void;
  onCompositionChange?: (composing: boolean) => void;
  multiline: boolean;
  maxHeight?: number;
  style?: ViewStyle;
}) {
  const line = 19;
  const grown = signal(props.multiline ? line * 2 : 32);
  const inline = inputGroupOrientation();
  const inner = (): InputStyle => {
    if (props.multiline) {
      return {
        minHeight: grown(),
        maxHeight: props.maxHeight ?? 180,
        fontSize: 13.5,
        lineHeight: line,
        textAlignVertical: "top",
      };
    }
    if (inline() === "inline") {
      return {
        height: 34,
        maxHeight: props.maxHeight ?? 180,
        fontSize: 14,
        textAlignVertical: "center",
      };
    }
    return {
      minHeight: 30,
      maxHeight: props.maxHeight ?? 180,
      fontSize: 13.5,
      lineHeight: line,
      textAlignVertical: "center",
    };
  };
  return (
    <BaseTextInput
      testID={props.testID}
      multiline={props.multiline}
      value={props.value}
      onChange={({ value }) => props.onChange(value)}
      onSubmit={({ text }) => props.onSubmit?.(text)}
      onCompositionChange={({ composing }) => props.onCompositionChange?.(composing)}
      onContentSizeChange={({ size }) => {
        if (props.multiline) grown.set(Math.max(line * 2, Math.min(props.maxHeight ?? 180, size.height)));
      }}
      placeholder={props.placeholder}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      submitBehavior={props.multiline ? "submit" : "blurAndSubmit"}
      style={{
        flex: 1,
        minWidth: 0,
        ...inner(),
        color: token("foreground"),
        placeholderColor: token("muted-foreground"),
        caretColor: token("brand"),
        selectionColor: token("brand-muted"),
        ...(props.style ?? {}),
      }}
    />
  );
}

export type InputGroupAddonAlign = "inline-start" | "inline-end" | "block-start" | "block-end";

export interface InputGroupAddonProps {
  align?: InputGroupAddonAlign;
  children?: JSX.Element;
  style?: ViewStyle;
}

/** A slot around an input group's text (attachments, hints, actions). In an
 * inline group, `inline-start` and `inline-end` are prefix/suffix attachments
 * (no 26 pt strip, shrink-proof row); block alignments keep the stacked strip. */
export function InputGroupAddon(props: InputGroupAddonProps) {
  const align = () => props.align ?? "inline-start";
  const inline = inputGroupOrientation();
  const inlineSlot = () => inline() === "inline" && (align() === "inline-start" || align() === "inline-end");
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        flexWrap: align() === "block-start" ? "wrap" : "nowrap",
        gap: 6,
        ...(inlineSlot() ? { flexShrink: 0 } : { minHeight: 26 }),
        justifyContent: align() === "block-end" || align() === "inline-end" ? "flex-end" : "flex-start",
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export interface InputGroupButtonProps {
  icon: IconName;
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "secondary" | "ghost" | "outline" | "destructive";
  testID?: string;
}

/** A compact icon action in an input group. */
export function InputGroupButton(props: InputGroupButtonProps) {
  return (
    <IconButton
      icon={props.icon}
      accessibilityLabel={props.label}
      size="sm"
      variant={props.variant ?? "ghost"}
      disabled={props.disabled}
      loading={props.loading}
      onPress={props.onPress}
      testID={props.testID}
    />
  );
}

/** A muted hint or counter in an input group. */
export function InputGroupText(props: { children?: JSX.Element; style?: TextStyle }) {
  return <Text style={{ fontSize: 10.5, color: token("muted-foreground"), ...(props.style ?? {}) }}>{props.children}</Text>;
}

// ---------------------------------------------------------------------------
// CodeBlock
// ---------------------------------------------------------------------------

interface CodeBlockValue {
  code: () => string;
  lines: () => string[] | undefined;
  wrap: () => boolean;
  showLineNumbers: () => boolean;
  copied: Accessor<boolean>;
  setCopied: (copied: boolean) => void;
}

const CodeBlockContext = createContext<CodeBlockValue | null>(null);

export interface CodeBlockProps {
  code?: string;
  lines?: string[];
  language?: string;
  wrap?: boolean;
  showLineNumbers?: boolean;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** A monospaced block of code on a quiet pane. */
export function CodeBlock(props: CodeBlockProps) {
  const copied = signal(false);
  const value: CodeBlockValue = {
    code: () => props.code ?? (props.lines ?? []).join("\n"),
    lines: () => props.lines,
    wrap: () => props.wrap ?? true,
    showLineNumbers: () => Boolean(props.showLineNumbers),
    copied,
    setCopied: (next) => copied.set(next),
  };
  return (
    <CodeBlockContext.Provider value={value}>
      <View
        testID={props.testID}
        style={[
          {
            backgroundColor: token("muted"),
            ...corners(R.control),
            boxShadow: `inset 0 1px 0 ${token("glass-control-rim")}, inset 0 0 0 1px ${token("border")}`,
            overflow: "hidden",
            ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
          },
          props.style ?? {},
        ]}
      >
        {props.children}
      </View>
    </CodeBlockContext.Provider>
  );
}

/** The bar above a code block. */
export function CodeBlockHeader(props: { children?: JSX.Element; style?: ViewStyle }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderBottomWidth: 1,
        borderBottomColor: token("border"),
        backgroundColor: token("hover-faint"),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

/** A code block's file name or language. */
export function CodeBlockTitle(props: { children?: JSX.Element; language?: string; style?: TextStyle }) {
  return (
    <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 }}>
      <Text style={{ numberOfLines: 1, fontSize: 11.5, fontWeight: "500", color: token("foreground"), ...(props.style ?? {}) }}>
        {props.children}
      </Text>
      <If when={Boolean(props.language)}>
        <Text style={{ fontSize: 10, color: token("muted-foreground") }}>{props.language ?? ""}</Text>
      </If>
    </View>
  );
}

/** The action row on a code block's header. */
export function CodeBlockActions(props: { children?: JSX.Element; style?: ViewStyle }) {
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 4, ...(props.style ?? {}) }}>{props.children}</View>;
}

export interface CodeBlockCopyButtonProps {
  text?: string;
  label?: string;
  copiedLabel?: string;
  onCopy?: (text: string) => void;
  testID?: string;
}

/** Copies the block's text with nsh's clipboard, then says it copied. */
export function CodeBlockCopyButton(props: CodeBlockCopyButtonProps) {
  const shared = CodeBlockContext();
  const local = signal(false);
  const copied = () => (shared ? shared.copied() : local());
  const mark = (next: boolean) => {
    if (shared) shared.setCopied(next);
    else local.set(next);
  };
  const text = () => props.text ?? shared?.code() ?? "";
  let resetTimer: ReturnType<typeof setTimeout> | null = null;
  cleanup(() => {
    if (resetTimer !== null) clearTimeout(resetTimer);
  });
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={copied() ? props.copiedLabel ?? "Copied" : props.label ?? "Copy"}
      accessibilityState={{ selected: copied() }}
      hoverStyle={hovered()}
      activeStyle={{ opacity: 0.72 }}
      focusVisibleStyle={focusRing()}
      onPress={() => {
        const value = text();
        if (resetTimer !== null) clearTimeout(resetTimer);
        Clipboard.writeText(value).then((outcome) => {
          if (outcome === "failed") {
            mark(false);
            return;
          }
          mark(true);
          props.onCopy?.(value);
          resetTimer = setTimeout(() => {
            resetTimer = null;
            mark(false);
          }, 2000);
        }, () => mark(false));
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 6,
        paddingVertical: 3,
        ...corners(concentric(R.control, 3)),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
      }}
    >
      <Icon name={copied() ? "check" : "copy"} size={12} tint={copied() ? toneInk("success") : token("muted-foreground")} />
      <Text style={{ fontSize: 10.5, fontWeight: "500", color: copied() ? toneInk("success") : token("muted-foreground") }}>
        {copied() ? props.copiedLabel ?? "Copied" : props.label ?? "Copy"}
      </Text>
    </View>
  );
}

export interface CodeBlockLineProps {
  text?: string;
  number?: number;
  wrap?: boolean;
  children?: JSX.Element;
  style?: ViewStyle;
}

/** One line of a code block. */
export function CodeBlockLine(props: CodeBlockLineProps) {
  const children = computed(() => props.children);
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8, ...(props.style ?? {}) }}>
      <If when={props.number !== undefined}>
        <Text
          style={{
            width: 24,
            textAlign: "right",
            fontSize: 11,
            lineHeight: 18,
            fontFamily: "ui-monospace, Menlo, monospace",
            color: token("muted-foreground"),
          }}
        >
          {String(props.number ?? 0)}
        </Text>
      </If>
      <If when={children() === undefined}>
        <Text
          style={{
            numberOfLines: props.wrap === false ? 1 : 0,
            flex: 1,
            fontSize: 11.5,
            lineHeight: 18,
            fontFamily: "ui-monospace, Menlo, monospace",
            color: token("foreground"),
          }}
        >
          {props.text ?? ""}
        </Text>
      </If>
      {children()}
    </View>
  );
}

export interface CodeBlockContentProps {
  code?: string;
  lines?: string[];
  wrap?: boolean;
  showLineNumbers?: boolean;
  maxHeight?: number;
  children?: JSX.Element;
  style?: ViewStyle;
}

/** The code itself: one text per line, a gutter when asked. */
export function CodeBlockContent(props: CodeBlockContentProps) {
  const shared = CodeBlockContext();
  const raw = () => props.code ?? shared?.code() ?? "";
  const rows = () => {
    const explicit = props.lines ?? shared?.lines();
    return explicit ?? raw().split("\n");
  };
  const wrap = () => props.wrap ?? shared?.wrap() ?? true;
  const numbers = () => props.showLineNumbers ?? shared?.showLineNumbers() ?? false;
  const longest = () => rows().reduce((max, line) => Math.max(max, line.length), 0);
  return (
    <Scroll
      horizontal={!wrap()}
      scrollbar={false}
      style={{ maxHeight: props.maxHeight ?? 420 }}
      contentStyle={{ flexGrow: 1 }}
    >
      <View
        style={{
          minWidth: wrap() ? undefined : 24 + longest() * 7.2,
          paddingHorizontal: 10,
          paddingVertical: 8,
          gap: 1,
          ...(props.style ?? {}),
        }}
      >
        {props.children ?? (
          <Each of={rows()}>
            {(line, index) => <CodeBlockLine text={line()} number={numbers() ? index() + 1 : undefined} wrap={wrap()} />}
          </Each>
        )}
      </View>
    </Scroll>
  );
}

/** The bar below a code block: a caption or a run hint. */
export function CodeBlockFooter(props: { children?: JSX.Element; style?: ViewStyle }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderTopWidth: 1,
        borderTopColor: token("border"),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Trace (the accessible expandable status line)
// ---------------------------------------------------------------------------

export interface TraceCollapsibleTriggerProps {
  open: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** The pressable line that opens a trace; screen readers hear its state. */
export function TraceCollapsibleTrigger(props: TraceCollapsibleTriggerProps) {
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ expanded: props.open, disabled: Boolean(props.disabled) }}
      disabled={props.disabled}
      hoverStyle={hovered()}
      activeStyle={{ opacity: 0.78 }}
      focusVisibleStyle={focusRing()}
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 9,
        paddingVertical: 7,
        ...corners(R.control),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
      <Chevron open={props.open} />
    </View>
  );
}

/** The region a trace reveals; out of the tree while closed. */
export function TraceCollapsible(props: { open: boolean; children?: JSX.Element; style?: ViewStyle }) {
  return (
    <If when={props.open}>
      <View style={{ paddingHorizontal: 2, paddingBottom: 8, gap: 8, ...(props.style ?? {}) }}>
        <TraceCollapsibleContent>{props.children}</TraceCollapsibleContent>
      </View>
    </If>
  );
}

/** Kept as its own export: a named content slot for composition. */
export function TraceCollapsibleContent(props: { children?: JSX.Element; style?: ViewStyle }) {
  return <View style={{ gap: 8, ...(props.style ?? {}) }}>{props.children}</View>;
}

export interface TraceLineProps {
  status?: AIStatus | TraceStatus | ToolStatus;
  icon?: IconName;
  title: string;
  description?: string;
  statusText?: string;
  open?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: ViewStyle;
  testID?: string;
}

/** One status line: icon, title, description and an optional chevron. */
export function TraceLine(props: TraceLineProps) {
  return (
    <TraceCollapsibleTrigger
      open={Boolean(props.open)}
      onPress={props.onPress}
      accessibilityLabel={props.accessibilityLabel ?? props.title}
      testID={props.testID}
      style={props.style}
    >
      <TraceIcon status={props.status} name={props.icon} />
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <TraceTitle>{props.title}</TraceTitle>
        <If when={Boolean(props.description)}>
          <TraceDescription>{props.description ?? ""}</TraceDescription>
        </If>
      </View>
      <If when={Boolean(props.statusText)}>
        <Text style={{ fontSize: 10.5, fontWeight: "500", color: statusTone(props.status ?? "pending") }}>{props.statusText ?? ""}</Text>
      </If>
    </TraceCollapsibleTrigger>
  );
}

export interface TraceProps {
  title: string;
  description?: string;
  status?: AIStatus | TraceStatus | ToolStatus;
  icon?: IconName;
  statusText?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
  accessibilityLabel?: string;
}

/** An expandable status line with its content: reasoning, tools, steps. */
export function Trace(props: TraceProps) {
  const internal = signal(Boolean(props.defaultOpen));
  const isOpen = () => props.open ?? internal();
  const setOpen = (next: boolean) => {
    if (props.open === undefined) internal.set(next);
    props.onOpenChange?.(next);
  };
  return (
    <View style={[quietSurface({ padding: 0 }), props.style ?? {}]}>
      <TraceLine
        status={props.status}
        icon={props.icon}
        title={props.title}
        description={props.description}
        statusText={props.statusText}
        open={isOpen()}
        onPress={() => setOpen(!isOpen())}
        accessibilityLabel={props.accessibilityLabel ?? props.title}
        testID={props.testID}
      />
      <TraceCollapsible open={isOpen()}>
        <TraceCollapsibleContent>{props.children}</TraceCollapsibleContent>
      </TraceCollapsible>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Marker
// ---------------------------------------------------------------------------

export type MarkerViewant = "default" | "separator" | "border";

export interface MarkerProps {
  /** The earlier kit's one-string label; `children` may be used instead. */
  label?: string;
  icon?: IconName;
  /** The earlier kit's pill tone. Kept as a deprecated alias: when `variant` is
   * omitted the earlier divider/pill marker renders (using `tone` if given);
   * pass `variant` explicitly for the upstream row/separator/border forms. */
  tone?: "default" | "muted" | "outline";
  /** `default` is a plain row (upstream), `separator` rules both sides, and
   * `border` draws the 8 pt-underlined heading upstream uses. */
  variant?: MarkerViewant;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** The upstream marker's words. `children` is a lazy getter and component
 * bodies run untracked, so a computed memo constructs it once and keeps
 * signals inside it live; a plain local would freeze the first read and a
 * guard plus a render would build the child twice (issue 111). */
function MarkerRowContent(props: { label?: string; children?: JSX.Element }) {
  const children = computed(() => props.children);
  return (
    <If when={Boolean(children()) || Boolean(props.label)}>
      <MarkerContent>{children() ?? <Text style={{ fontSize: 14, lineHeight: 20, color: token("muted-foreground") }}>{props.label ?? ""}</Text>}</MarkerContent>
    </If>
  );
}

/** One line that marks a point in the transcript. With no `variant` it keeps
 * the earlier divider/pill marker for existing consumers; `variant` selects
 * upstream's row (`default`), ruled separator or underlined heading. */
export function Marker(props: MarkerProps) {
  const legacy = () => props.variant === undefined;
  const variant = () => props.variant ?? "default";
  const label = () => props.label ?? "";
  return (
    <View
      testID={props.testID}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: legacy() ? 10 : 8,
        width: "100%",
        ...(legacy()
          ? {}
          : {
              minHeight: 16,
              paddingBottom: variant() === "border" ? 8 : 0,
              ...(variant() === "border" ? { borderBottomWidth: 1, borderBottomColor: token("border") } : {}),
            }),
        ...(props.style ?? {}),
      }}
    >
      <If when={legacy()}>
        <View style={{ flex: 1, height: 1, backgroundColor: token("border") }} />
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            paddingHorizontal: 8,
            paddingVertical: 2,
            ...corners(R.pill),
            backgroundColor: props.tone === "default" ? token("glass-state") : props.tone === "outline" ? "transparent" : token("background"),
            boxShadow: props.tone === "outline" ? `inset 0 0 0 1px ${token("border")}` : `inset 0 1px 0 ${token("glass-control-rim")}`,
          }}
        >
          <If when={Boolean(props.icon)}>
            <Icon name={props.icon ?? "clock"} size={10} tint={token("muted-foreground")} />
          </If>
          <Text style={{ fontSize: 10.5, fontWeight: "500", color: token("muted-foreground") }}>{label()}</Text>
        </View>
        <View style={{ flex: 1, height: 1, backgroundColor: token("border") }} />
      </If>
      <If when={!legacy()}>
        <If when={variant() === "separator"}>
          <View style={{ flex: 1, height: 1, minWidth: 0, marginRight: 4, backgroundColor: token("border") }} />
        </If>
        <If when={Boolean(props.icon)}>
          <MarkerIcon icon={props.icon ?? "clock"} />
        </If>
        <MarkerRowContent label={props.label}>{props.children}</MarkerRowContent>
        <If when={variant() === "separator"}>
          <View style={{ flex: 1, height: 1, minWidth: 0, marginLeft: 4, backgroundColor: token("border") }} />
        </If>
      </If>
    </View>
  );
}

/** The 16 pt slot a marker's glyph sits in. */
export function MarkerIcon(props: { icon: IconName; tint?: string; style?: ViewStyle }) {
  return (
    <View style={{ width: 16, height: 16, flexShrink: 0, alignItems: "center", justifyContent: "center", ...(props.style ?? {}) }}>
      <Icon name={props.icon} size={16} tint={props.tint ?? token("muted-foreground")} />
    </View>
  );
}

/** The marker's words: `min-w-0 wrap-break-word`, centred when ruled. */
export function MarkerContent(props: { children?: JSX.Element; centered?: boolean; style?: ViewStyle }) {
  const children = computed(() => props.children);
  return (
    <View style={{ minWidth: 0, flexShrink: props.centered ? 0 : 1, ...(props.style ?? {}) }}>
      <If when={typeof children() === "string"}>
        <Text style={{ fontSize: 14, lineHeight: 20, color: token("muted-foreground"), textAlign: props.centered ? "center" : "start" }}>{children()}</Text>
      </If>
      <If when={typeof children() !== "string"}>{children()}</If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Reasoning
// ---------------------------------------------------------------------------

export interface ReasoningProps {
  streaming?: boolean;
  duration?: number;
  durationLabel?: string;
  title?: string;
  streamingLabel?: string;
  streamingDescription?: string;
  streamingStatusLabel?: string;
  thoughtForLabel?: string;
  children?: JSX.Element;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  testID?: string;
  accessibilityLabel?: string;
}

/**
 * The open reasoning trace. Rendered only inside `Reasoning`'s `isOpen()`
 * branch, so a closed trace builds no children and keeps their effects off;
 * one computed memo constructs the children once per opening and disposes
 * them when the branch closes (issue 111).
 */
function ReasoningBody(props: { children?: JSX.Element }) {
  const children = computed(() => props.children);
  return (
    <View
      style={{
        marginTop: 8,
        paddingLeft: 12,
        borderLeftWidth: 2,
        borderLeftColor: token("border"),
      }}
    >
      <If when={typeof children() === "string"}>
        <Text style={{ fontSize: 13, lineHeight: 21.125, color: token("muted-foreground") }}>{children()}</Text>
      </If>
      <If when={typeof children() !== "string"}>{children()}</If>
    </View>
  );
}

/**
 * A reasoning trace: it opens while the model streams, closes when the stream
 * ends, and stays where the reader put it if they toggled it themselves.
 */
export function Reasoning(props: ReasoningProps) {
  const internal = signal(Boolean(props.defaultOpen) || Boolean(props.streaming));
  const userToggled = signal(false);
  const seenStreaming = signal(Boolean(props.streaming));
  effect(() => {
    const streaming = Boolean(props.streaming);
    if (streaming) seenStreaming.set(true);
    if (props.open !== undefined || userToggled()) return;
    if (streaming) internal.set(true);
    else if (seenStreaming()) internal.set(false);
  });
  const isOpen = () => props.open ?? internal();
  const setOpen = (next: boolean) => {
    if (props.open === undefined) internal.set(next);
    props.onOpenChange?.(next);
  };
  const streaming = () => Boolean(props.streaming);
  const summary = () => (streaming() ? props.title ?? props.streamingLabel ?? "Thinking…" : props.title ?? "Thought process");
  const detail = () => {
    if (streaming()) return props.streamingDescription;
    return props.durationLabel ?? (props.duration !== undefined ? `${props.thoughtForLabel ?? "Thought for"} ${formatDuration(props.duration)}` : undefined);
  };
  return (
    <View style={{ gap: 0 }}>
      <View
        testID={props.testID}
        role="button"
        accessibilityLabel={props.accessibilityLabel ?? summary()}
        accessibilityState={{ expanded: isOpen() }}
        focusVisibleStyle={focusRing()}
        hoverStyle={{ opacity: 0.86 }}
        onPress={() => {
          userToggled.set(true);
          setOpen(!isOpen());
        }}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          width: "fit-content",
          maxWidth: "100%",
          cursor: "pointer",
          ...motion(MOTION.base, MOTION.ease, "opacity, transform"),
        }}
      >
        <If when={streaming()}>
          <GradientText label={summary()} tone="shimmer" fontSize={12.5} lineHeight={18} />
        </If>
        <If when={!streaming()}>
          <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{summary()}</Text>
        </If>
        <If when={streaming() && Boolean(props.streamingStatusLabel)}>
          <Text style={{ fontSize: 11.5, lineHeight: 16, color: token("muted-foreground") }}>{props.streamingStatusLabel ?? ""}</Text>
        </If>
        <View style={{ rotate: isOpen() ? 90 : 0, ...motion(MOTION.base, MOTION.float, "transform") }}>
          <Icon name="chevron-right" size={14} tint={token("muted-foreground")} />
        </View>
      </View>
      <If when={Boolean(detail())}>
        <Text style={{ marginTop: 2, fontSize: 11.5, lineHeight: 16, color: token("muted-foreground") }}>{detail() ?? ""}</Text>
      </If>
      <If when={isOpen()}>
        <ReasoningBody>{props.children}</ReasoningBody>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Tool
// ---------------------------------------------------------------------------

export interface ToolProps {
  title: string;
  status?: ToolStatus;
  description?: string;
  input?: string;
  output?: string;
  inputLabel?: string;
  outputLabel?: string;
  copyLabel?: string;
  copiedLabel?: string;
  language?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: JSX.Element;
  statusLabels?: Partial<Record<ToolStatus, string>>;
  testID?: string;
  accessibilityLabel?: string;
}

/** A tool call: its status, its input and its output. */
export function Tool(props: ToolProps) {
  const internal = signal(Boolean(props.defaultOpen));
  const isOpen = () => props.open ?? internal();
  const setOpen = (next: boolean) => {
    if (props.open === undefined) internal.set(next);
    props.onOpenChange?.(next);
  };
  const status = () => props.status ?? "running";
  const word = () => statusWord(status(), props.statusLabels);
  return (
    <Trace
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.title}
      status={status()}
      icon="sliders-horizontal"
      statusText={word()}
      title={props.title}
      description={props.description}
      open={isOpen()}
      onOpenChange={setOpen}
    >
      <View style={{ paddingHorizontal: 9, gap: 8 }}>
        <If when={Boolean(props.input)}>
          <CodeBlock code={props.input ?? ""} language={props.language} style={{ ...corners(concentric(R.control, 4)) }}>
            <CodeBlockHeader>
              <CodeBlockTitle language={props.language}>{props.inputLabel ?? "Input"}</CodeBlockTitle>
              <CodeBlockActions>
                <CodeBlockCopyButton label={props.copyLabel} copiedLabel={props.copiedLabel} />
              </CodeBlockActions>
            </CodeBlockHeader>
            <CodeBlockContent maxHeight={180} />
          </CodeBlock>
        </If>
        <If when={Boolean(props.output)}>
          <CodeBlock code={props.output ?? ""} language={props.language} style={{ ...corners(concentric(R.control, 4)) }}>
            <CodeBlockHeader>
              <CodeBlockTitle language={props.language}>{props.outputLabel ?? "Output"}</CodeBlockTitle>
              <CodeBlockActions>
                <CodeBlockCopyButton label={props.copyLabel} copiedLabel={props.copiedLabel} />
              </CodeBlockActions>
            </CodeBlockHeader>
            <CodeBlockContent maxHeight={240} />
          </CodeBlock>
        </If>
        {props.children}
      </View>
    </Trace>
  );
}

// ---------------------------------------------------------------------------
// ChainOfThought, Plan, Task, Queue
// ---------------------------------------------------------------------------

export interface ChainOfThoughtStep {
  id: string;
  title: string;
  detail?: string;
  status?: TraceStatus;
  content?: JSX.Element;
}

export interface ChainOfThoughtProps {
  steps: ChainOfThoughtStep[];
  title?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  progressLabel?: (done: number, total: number) => string;
  testID?: string;
}

/** A sequence of reasoning steps behind one disclosure. */
export function ChainOfThought(props: ChainOfThoughtProps) {
  const internal = signal(Boolean(props.defaultOpen));
  const isOpen = () => props.open ?? internal();
  const setOpen = (next: boolean) => {
    if (props.open === undefined) internal.set(next);
    props.onOpenChange?.(next);
  };
  const done = () => props.steps.filter((step) => step.status === "success").length;
  return (
    <Trace
      testID={props.testID}
      status={done() === props.steps.length ? "success" : "running"}
      icon="sparkles"
      title={props.title ?? "Chain of thought"}
      description={props.progressLabel ? props.progressLabel(done(), props.steps.length) : `${done()} of ${props.steps.length} steps`}
      open={isOpen()}
      onOpenChange={setOpen}
    >
      <View style={{ paddingHorizontal: 9, gap: 7 }}>
        <Each of={props.steps}>
          {(step) => (
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
              <View style={{ paddingTop: 1 }}>
                <TraceIcon status={step().status ?? "pending"} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={{ fontSize: 12.5, fontWeight: "500", color: token("foreground") }}>{step().title}</Text>
                <If when={Boolean(step().detail)}>
                  <Text style={{ fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>{step().detail ?? ""}</Text>
                </If>
                {step().content}
              </View>
            </View>
          )}
        </Each>
      </View>
    </Trace>
  );
}

export interface PlanStep {
  id: string;
  title: string;
  detail?: string;
  status: "pending" | "running" | "done" | "error";
}

export interface PlanProps {
  steps: PlanStep[];
  title?: string;
  progressLabel?: (done: number, total: number) => string;
  testID?: string;
  style?: ViewStyle;
}

/** A plan with its step statuses and a progress bar. */
export function Plan(props: PlanProps) {
  const done = () => props.steps.filter((step) => step.status === "done").length;
  const percent = () => (props.steps.length === 0 ? 0 : Math.round((done() / props.steps.length) * 100));
  return (
    <View testID={props.testID} style={[quietSurface({ padding: 9, gap: 8 }), props.style ?? {}]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon name="list-todo" size={14} tint={token("muted-foreground")} />
        <Text style={{ flex: 1, fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{props.title ?? "Plan"}</Text>
        <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{props.progressLabel ? props.progressLabel(done(), props.steps.length) : `${done()} of ${props.steps.length} steps`}</Text>
      </View>
      <Progress value={percent()} label={props.title ?? "Plan progress"} height={8} />
      <View style={{ gap: 6 }}>
        <Each of={props.steps}>
          {(step) => (
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
              <View style={{ paddingTop: 1 }}>
                <TraceIcon status={step().status} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: "500", color: token("foreground") }}>{step().title}</Text>
                <If when={Boolean(step().detail)}>
                  <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{step().detail ?? ""}</Text>
                </If>
              </View>
            </View>
          )}
        </Each>
      </View>
    </View>
  );
}

export interface TaskItem {
  id: string;
  title: string;
  status: "pending" | "running" | "done" | "error";
}

export interface TaskProps {
  title: string;
  description?: string;
  status?: "pending" | "running" | "done" | "error";
  items: TaskItem[];
  testID?: string;
  style?: ViewStyle;
}

/** A task card: its state and its checklist. */
export function Task(props: TaskProps) {
  const done = () => props.items.filter((item) => item.status === "done").length;
  return (
    <View testID={props.testID} style={[quietSurface({ padding: 9, gap: 7 }), props.style ?? {}]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <TraceIcon status={props.status ?? "pending"} icon="list" />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{props.title}</Text>
          <If when={Boolean(props.description)}>
            <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{props.description ?? ""}</Text>
          </If>
        </View>
        <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`${done()}/${props.items.length}`}</Text>
      </View>
      <View style={{ gap: 5 }}>
        <Each of={props.items}>
          {(item) => (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
              <TraceIcon status={item().status === "done" ? "success" : item().status} size={12} />
              <Text style={{ flex: 1, fontSize: 11.5, color: item().status === "done" ? token("muted-foreground") : token("foreground") }}>{item().title}</Text>
            </View>
          )}
        </Each>
      </View>
    </View>
  );
}

export interface QueueItem {
  id: string;
  title: string;
  detail?: string;
  status: "pending" | "running" | "done" | "error";
}

export interface QueueProps {
  items: QueueItem[];
  title?: string;
  progressLabel?: (done: number, total: number) => string;
  testID?: string;
  style?: ViewStyle;
}

/** Queued work, in order, with the one running called out. */
export function Queue(props: QueueProps) {
  const done = () => props.items.filter((item) => item.status === "done").length;
  return (
    <View testID={props.testID} style={[quietSurface({ padding: 9, gap: 7 }), props.style ?? {}]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon name="list-ordered" size={14} tint={token("muted-foreground")} />
        <Text style={{ flex: 1, fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{props.title ?? "Queue"}</Text>
        <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{props.progressLabel ? props.progressLabel(done(), props.items.length) : `${done()} of ${props.items.length} complete`}</Text>
      </View>
      <View style={{ gap: 5 }}>
        <Each of={props.items}>
          {(item, index) => (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                paddingHorizontal: 7,
                paddingVertical: 5,
                ...corners(concentric(R.control, 3)),
                backgroundColor: item().status === "running" ? token("glass-state") : "transparent",
                ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
              }}
            >
              <Text style={{ width: 16, fontSize: 10.5, color: token("muted-foreground") }}>{String(index() + 1)}</Text>
              <TraceIcon status={item().status === "done" ? "success" : item().status} size={12} />
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <Text style={{ fontSize: 11.5, color: token("foreground") }}>{item().title}</Text>
                <If when={Boolean(item().detail)}>
                  <Text style={{ fontSize: 10, color: token("muted-foreground") }}>{item().detail ?? ""}</Text>
                </If>
              </View>
            </View>
          )}
        </Each>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Sources and InlineCitation
// ---------------------------------------------------------------------------

export interface Source {
  id: string;
  title: string;
  url?: string;
  snippet?: string;
  icon?: IconName;
}

/** The host a source URL names, for the small line under its title. */
function sourceHost(url?: string): string {
  if (!url) return "";
  return url.replace(/^[a-z]+:\/\//i, "").split("/")[0] ?? "";
}

export interface SourcesProps {
  sources: Source[];
  onOpen?: (source: Source) => void;
  title?: string;
  defaultExpanded?: string;
  testID?: string;
  style?: ViewStyle;
}

/** The sources a reply used, each card opening its snippet. */
export function Sources(props: SourcesProps) {
  const expanded = signal<string | null>(props.defaultExpanded ?? null);
  return (
    <View testID={props.testID} style={{ gap: 6, ...(props.style ?? {}) }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Icon name="link" size={12} tint={token("muted-foreground")} />
        <Text style={{ fontSize: 10.5, fontWeight: "600", color: token("muted-foreground") }}>{props.title ?? "Sources"}</Text>
      </View>
      <Each of={props.sources}>
        {(source) => {
          const open = () => expanded() === source().id;
          return (
            <View
              role="button"
              accessibilityLabel={source().title}
              accessibilityState={{ expanded: open() }}
              hoverStyle={hovered()}
              activeStyle={{ opacity: 0.82 }}
              focusVisibleStyle={focusRing()}
              onPress={() => {
                expanded.set(open() ? null : source().id);
                props.onOpen?.(source());
              }}
              style={quietSurface({ padding: 8, gap: 4 })}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Icon name={source().icon ?? "globe"} size={12} tint={token("muted-foreground")} />
                <Text style={{ numberOfLines: 1, flex: 1, fontSize: 11.5, fontWeight: "500", color: token("foreground") }}>{source().title}</Text>
                <Chevron open={open()} />
              </View>
              <If when={Boolean(source().url)}>
                <Text style={{ numberOfLines: 1, fontSize: 10, color: token("muted-foreground") }}>{sourceHost(source().url)}</Text>
              </If>
              <If when={open() && Boolean(source().snippet)}>
                <Text style={{ fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>{source().snippet ?? ""}</Text>
              </If>
            </View>
          );
        }}
      </Each>
    </View>
  );
}

export interface InlineCitationProps {
  source: Source;
  index?: number;
  label?: string;
  openLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onOpenSource?: (source: Source) => void;
  testID?: string;
}

/** The numbered chip that opens one source beside the sentence it supports. */
export function InlineCitation(props: InlineCitationProps) {
  const index = () => props.index ?? 1;
  return (
    <Popover
      open={props.open}
      defaultOpen={props.defaultOpen}
      onOpenChange={(open) => props.onOpenChange?.(open)}
      placement="top"
      align="center"
      offset={6}
      accessibilityLabel={props.label ?? `Source ${index()}`}
      trigger={
        <View
          testID={props.testID}
          role="button"
          accessibilityLabel={props.label ?? `Source ${index()}`}
          hoverStyle={hovered()}
          activeStyle={{ opacity: 0.7 }}
          focusVisibleStyle={focusRing()}
          style={{
            alignItems: "center",
            justifyContent: "center",
            minWidth: 18,
            height: 18,
            paddingHorizontal: 4,
            ...corners(R.pill),
            backgroundColor: token("glass-state"),
            boxShadow: `inset 0 0 0 1px ${token("glass-state-edge")}`,
            ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
          }}
        >
          <Text style={{ fontSize: 9.5, fontWeight: "600", color: token("foreground") }}>{String(index())}</Text>
        </View>
      }
      popupStyle={{ width: 286 }}
    >
      <View style={{ gap: 5 }}>
        <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("popover-foreground") }}>{props.source.title}</Text>
        <If when={Boolean(props.source.url)}>
          <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{sourceHost(props.source.url)}</Text>
        </If>
        <If when={Boolean(props.source.snippet)}>
          <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{props.source.snippet ?? ""}</Text>
        </If>
        <If when={Boolean(props.onOpenSource)}>
          <View
            role="button"
            accessibilityLabel={props.openLabel ?? "Open source"}
            hoverStyle={hovered()}
            activeStyle={{ opacity: 0.7 }}
            focusVisibleStyle={focusRing()}
            onPress={() => props.onOpenSource?.(props.source)}
            style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingTop: 3 }}
          >
            <Icon name="external-link" size={11} tint={toneInk("brand")} />
            <Text style={{ fontSize: 11, fontWeight: "500", color: toneInk("brand") }}>{props.openLabel ?? "Open source"}</Text>
          </View>
        </If>
      </View>
    </Popover>
  );
}

// ---------------------------------------------------------------------------
// Context (token use)
// ---------------------------------------------------------------------------

export interface ContextUsage {
  label: string;
  value: number;
}

export interface ContextProps {
  used: number;
  total: number;
  label?: string;
  usageLabel?: (used: number, total: number) => string;
  breakdown?: ContextUsage[];
  testID?: string;
  style?: ViewStyle;
}

/** How much of the context window the conversation uses, with its breakdown. */
export function Context(props: ContextProps) {
  const percent = () => (props.total <= 0 ? 0 : Math.min(100, Math.round((props.used / props.total) * 100)));
  return (
    <Popover
      placement="top"
      align="start"
      offset={6}
      accessibilityLabel={props.label ?? "Context usage"}
      trigger={
        <View
          testID={props.testID}
          role="button"
          accessibilityLabel={props.label ?? "Context usage"}
          accessibilityValue={{ min: 0, max: 100, now: percent(), text: `${percent()}%` }}
          hoverStyle={hovered()}
          activeStyle={{ opacity: 0.8 }}
          focusVisibleStyle={focusRing()}
          style={{
            gap: 5,
            paddingHorizontal: 8,
            paddingVertical: 6,
            minWidth: 150,
            ...corners(R.control),
            ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Icon name="layers" size={11} tint={token("muted-foreground")} />
            <Text style={{ flex: 1, fontSize: 10.5, fontWeight: "500", color: token("foreground") }}>{props.label ?? "Context"}</Text>
            <Text style={{ fontSize: 10, color: token("muted-foreground") }}>{`${percent()}%`}</Text>
          </View>
          <Progress value={percent()} label={props.label ?? "Context usage"} height={5} />
        </View>
      }
      popupStyle={{ width: 260 }}
    >
      <View style={{ gap: 7 }}>
        <Text style={{ fontSize: 12, fontWeight: "600", color: token("popover-foreground") }}>{props.label ?? "Context window"}</Text>
        <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{props.usageLabel ? props.usageLabel(props.used, props.total) : `${props.used.toLocaleString()} of ${props.total.toLocaleString()} tokens used`}</Text>
        <Each of={props.breakdown ?? []}>
          {(entry) => (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 11, color: token("muted-foreground") }}>{entry().label}</Text>
              <Text style={{ fontSize: 11, color: token("popover-foreground") }}>{entry().value.toLocaleString()}</Text>
            </View>
          )}
        </Each>
      </View>
    </Popover>
  );
}

// ---------------------------------------------------------------------------
// Confirmation
// ---------------------------------------------------------------------------

export type ConfirmationStatus = "pending" | "approved" | "denied";

export interface ConfirmationProps {
  title: string;
  description?: string;
  status?: ConfirmationStatus;
  defaultStatus?: ConfirmationStatus;
  approveLabel?: string;
  denyLabel?: string;
  approvedLabel?: string;
  deniedLabel?: string;
  onApprove?: () => void;
  onDeny?: () => void;
  onStatusChange?: (status: ConfirmationStatus) => void;
  testID?: string;
  style?: ViewStyle;
}

/** An ask before the agent acts, with approve and deny decisions. */
export function Confirmation(props: ConfirmationProps) {
  const internal = signal<ConfirmationStatus>(props.defaultStatus ?? "pending");
  const status = () => props.status ?? internal();
  const decide = (next: ConfirmationStatus) => {
    if (status() !== "pending") return;
    if (props.status === undefined) internal.set(next);
    props.onStatusChange?.(next);
    if (next === "approved") props.onApprove?.();
    else props.onDeny?.();
  };
  const decided = () => status() !== "pending";
  return (
    <View
      testID={props.testID}
      role="alert"
      accessibilityLabel={props.title}
      style={[quietSurface({ padding: 10, gap: 8 }), props.style ?? {}]}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
        <View style={{ paddingTop: 1 }}>
          <TraceIcon status={status() === "pending" ? "pending" : status() === "approved" ? "success" : "denied"} icon={status() === "pending" ? "info" : undefined} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{props.title}</Text>
          <If when={Boolean(props.description)}>
            <Text style={{ fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>{props.description ?? ""}</Text>
          </If>
        </View>
      </View>
      <If when={!decided()}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7, justifyContent: "flex-end" }}>
          <Button testID={props.testID ? `${props.testID}-deny` : "ai-confirm-deny"} label={props.denyLabel ?? "Deny"} size="sm" variant="ghost" onPress={() => decide("denied")} />
          <Button testID={props.testID ? `${props.testID}-approve` : "ai-confirm-approve"} label={props.approveLabel ?? "Approve"} size="sm" variant="primary" onPress={() => decide("approved")} />
        </View>
      </If>
      <If when={decided()}>
        <Text
          testID={props.testID ? `${props.testID}-status` : "ai-confirm-status"}
          style={{ alignSelf: "flex-end", fontSize: 10.5, fontWeight: "600", color: status() === "approved" ? toneInk("success") : toneInk("destructive") }}
        >
          {status() === "approved" ? props.approvedLabel ?? "Approved" : props.deniedLabel ?? "Denied"}
        </Text>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// ModelSelector
// ---------------------------------------------------------------------------

export interface ModelOption {
  id: string;
  title: string;
  detail?: string;
  icon?: IconName;
  /** The model refuses presses; keyboard roving skips it. */
  disabled?: boolean;
}

/** Content slots inside the model selector popup. Each slot is read through a
 * computed memo so a host may swap it while the selector is mounted. */
export interface ModelSelectorSlots {
  /** Content above the model section (a scope row or a title). */
  header?: JSX.Element;
  /** Shown under the model heading when `models` is empty. */
  empty?: JSX.Element;
  /** Content after the model list and before the effort row (a registry note
   *  or an error line); the effort row stays below it. */
  note?: JSX.Element;
  /** Content below the effort row (reset actions, facts, a footer). */
  footer?: JSX.Element;
}

/** The live state a `renderOption` row content may read. The accessors are
 * reactive: read them inside the returned JSX so a selection change updates
 * the row without a stale capture. The row itself keeps the selected/active
 * styling, role, testID, press and accessibility state. */
export interface ModelSelectorOptionState {
  selected: () => boolean;
  active: () => boolean;
  disabled: boolean;
}

export interface ModelSelectorProps {
  models: ModelOption[];
  value?: string;
  onChange?: (id: string) => void;
  efforts?: string[];
  effort?: string;
  onEffortChange?: (effort: string) => void;
  label?: string;
  modelLabel?: string;
  effortLabel?: string;
  effortLabels?: Record<string, string>;
  compact?: boolean;
  /** Controlled open, with `onOpenChange`. Omit both to let the selector own it. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Content slots inside the popup; see `ModelSelectorSlots`. */
  slots?: ModelSelectorSlots;
  /** Draw each model row's content. The row keeps its `role="menuitem"`,
   *  testID, press, focus/hover/selected styling and accessibility state;
   *  read `state`'s accessors inside the returned JSX to stay reactive. */
  renderOption?: (option: ModelOption, state: ModelSelectorOptionState) => JSX.Element;
  testID?: string;
  style?: ViewStyle;
}

/** The default model row content: icon, title, detail and the selected check. */
function ModelOptionContent(props: { option: ModelOption; selected: () => boolean }) {
  const option = () => props.option;
  return (
    <>
      <Icon name={option().icon ?? "sparkles"} size={13} tint={token("muted-foreground")} />
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <Text style={{ fontSize: 11.5, fontWeight: "500", color: token("popover-foreground") }}>{option().title}</Text>
        <If when={Boolean(option().detail)}>
          <Text style={{ fontSize: 10, color: token("muted-foreground") }}>{option().detail ?? ""}</Text>
        </If>
      </View>
      <If when={props.selected()}>
        <Icon name="check" size={12} tint={token("foreground")} />
      </If>
    </>
  );
}

/** The model and reasoning effort, chosen from one glass popup. While the
 * popup has focus, ArrowDown/ArrowUp and Home/End move between the enabled
 * model rows (clamped at the ends), Enter/Space choose the focused model and
 * Escape closes it back to the trigger. `open`/`onOpenChange` control the
 * popup, `slots` adds header/empty/note/footer content, and `renderOption`
 * replaces each row's content while the row keeps its state styling. */
export function ModelSelector(props: ModelSelectorProps) {
  const internalModel = signal(props.models[0]?.id ?? "");
  const internalEffort = signal(props.effort ?? props.efforts?.[0] ?? "");
  const internalOpen = signal(false);
  const open = () => props.open ?? internalOpen();
  const active = signal<string | null>(null);
  const triggerFocused = signal(false);
  const inside = signal(false);
  const refs = new Map<string, ViewRef>();
  const slots = (): ModelSelectorSlots => props.slots ?? {};
  const headerSlot = computed<JSX.Element | null>(() => slots().header ?? null);
  const emptySlot = computed<JSX.Element | null>(() => slots().empty ?? null);
  const noteSlot = computed<JSX.Element | null>(() => slots().note ?? null);
  const footerSlot = computed<JSX.Element | null>(() => slots().footer ?? null);
  const model = () => props.value ?? internalModel();
  const effort = () => props.effort ?? internalEffort();
  const effortText = (value: string) => props.effortLabels?.[value] ?? value;
  const current = () => props.models.find((candidate) => candidate.id === model());
  const enabledIds = () => props.models.filter((candidate) => !candidate.disabled).map((candidate) => candidate.id);
  const focusId = (id: string | undefined) => {
    if (id === undefined) return;
    active.set(id);
    refs.get(id)?.focus();
  };
  const move = (step: 1 | -1) => {
    const ids = enabledIds();
    if (ids.length === 0) return;
    const at = active();
    const index = at === null ? -1 : ids.indexOf(at);
    if (index < 0) {
      focusId(step > 0 ? ids[0] : ids[ids.length - 1]);
      return;
    }
    focusId(ids[Math.max(0, Math.min(ids.length - 1, index + step))]);
  };
  const setOpen = (next: boolean) => {
    if (!next) {
      active.set(null);
      inside.set(false);
    }
    if (props.open === undefined) internalOpen.set(next);
    props.onOpenChange?.(next);
  };
  const choose = (candidate: ModelOption) => {
    if (candidate.disabled) return;
    if (props.value === undefined) internalModel.set(candidate.id);
    props.onChange?.(candidate.id);
    setOpen(false);
  };
  const chooseActive = () => {
    const id = active();
    if (id === null) return;
    const candidate = props.models.find((entry) => entry.id === id);
    if (candidate) choose(candidate);
  };
  // A controlled `open` turning false clears the roving/focus state, so a
  // later reopen starts from the first row.
  effect(() => {
    if (open()) return;
    if (active() !== null) active.set(null);
    if (inside()) inside.set(false);
  });
  // Roving keys follow Listbox's keymap pattern: bound while the popup is
  // open and the trigger or a model row has the focus. `forFocus` lets Enter
  // and Space choose the focused model once, before its own press.
  effect(() => {
    if (!open() || (!triggerFocused() && !inside())) return;
    const off: Array<() => void> = [];
    try {
      off.push(keymap.bind("down", () => move(1), { when: "always", forFocus: true }));
      off.push(keymap.bind("up", () => move(-1), { when: "always", forFocus: true }));
      off.push(keymap.bind("home", () => focusId(enabledIds()[0]), { when: "always", forFocus: true }));
      off.push(keymap.bind("end", () => focusId(enabledIds()[enabledIds().length - 1]), { when: "always", forFocus: true }));
    } catch {
      // Invalid bindings leave the popup press-only; nothing else breaks.
    }
    return () => {
      for (const stop of off) stop();
    };
  });
  effect(() => {
    if (!open() || active() === null) return;
    const off: Array<() => void> = [];
    try {
      off.push(keymap.bind("enter", chooseActive, { when: "always", forFocus: true }));
      off.push(keymap.bind("space", chooseActive, { when: "always", forFocus: true }));
    } catch {
      // Invalid bindings leave the row press-only; nothing else breaks.
    }
    return () => {
      for (const stop of off) stop();
    };
  });
  return (
    <Popover
      open={open()}
      onOpenChange={setOpen}
      placement="bottom"
      align="end"
      offset={6}
      accessibilityLabel={props.label ?? "Model"}
      trigger={
        <View
          testID={props.testID}
          role="button"
          accessibilityLabel={props.label ?? "Model"}
          accessibilityState={{ expanded: open() }}
          onFocus={() => triggerFocused.set(true)}
          onBlur={() => triggerFocused.set(false)}
          hoverStyle={hovered()}
          activeStyle={{ opacity: 0.8 }}
          focusVisibleStyle={focusRing()}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            height: 26,
            paddingHorizontal: 8,
            ...corners(concentric(R.control, 3)),
            backgroundColor: token("glass-state"),
            boxShadow: `inset 0 0 0 1px ${token("glass-state-edge")}`,
            ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
          }}
        >
          <Icon name={current()?.icon ?? "sparkles"} size={12} tint={token("muted-foreground")} />
          <Text style={{ numberOfLines: 1, maxWidth: props.compact ? 110 : 170, fontSize: 11, fontWeight: "500", color: token("foreground") }}>
            {current()?.title ?? props.models[0]?.title ?? "Model"}
          </Text>
          <If when={Boolean(effort())}>
            <Text style={{ fontSize: 9.5, color: token("muted-foreground") }}>{effortText(effort())}</Text>
          </If>
          <Chevron open={open()} />
        </View>
      }
      popupStyle={{ width: 268 }}
    >
      <View
        onFocusIn={() => inside.set(true)}
        onFocusOut={() => {
          inside.set(false);
          active.set(null);
        }}
        style={{ gap: 10 }}
      >
        {headerSlot()}
        <View style={{ gap: 5 }}>
          <Text style={{ fontSize: 10.5, fontWeight: "600", color: token("muted-foreground") }}>{props.modelLabel ?? "Model"}</Text>
          <If
            when={props.models.length === 0 && emptySlot() !== null}
            else={
              <Each of={props.models}>
                {(candidate) => {
                  const entry = candidate();
                  const chosen = () => entry.id === model();
                  const optionState: ModelSelectorOptionState = {
                    selected: chosen,
                    active: () => active() === entry.id,
                    disabled: Boolean(entry.disabled),
                  };
                  return (
                    <View
                      ref={(node) => {
                        if (node) refs.set(entry.id, node);
                        else refs.delete(entry.id);
                      }}
                      role="menuitem"
                      testID={props.testID ? `${props.testID}-model-${entry.id}` : undefined}
                      focusable={!entry.disabled}
                      disabled={entry.disabled}
                      accessibilityLabel={entry.title}
                      accessibilityState={{ selected: chosen(), disabled: Boolean(entry.disabled) }}
                      hoverStyle={entry.disabled ? undefined : hovered()}
                      activeStyle={entry.disabled ? undefined : { opacity: 0.75 }}
                      focusVisibleStyle={focusRing()}
                      onFocus={() => active.set(entry.id)}
                      onBlur={() => {
                        if (active() === entry.id) active.set(null);
                      }}
                      onPress={() => choose(entry)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        paddingHorizontal: 8,
                        paddingVertical: 6,
                        ...corners(concentric(R.card, 5)),
                        ...(entry.disabled ? { opacity: 0.55 } : {}),
                        ...(chosen() || active() === entry.id ? selected() : {}),
                        ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
                      }}
                    >
                      <If
                        when={Boolean(props.renderOption)}
                        else={<ModelOptionContent option={entry} selected={chosen} />}
                      >
                        {props.renderOption ? props.renderOption(entry, optionState) : <ModelOptionContent option={entry} selected={chosen} />}
                      </If>
                    </View>
                  );
                }}
              </Each>
            }
          >
            {emptySlot()}
          </If>
        </View>
        {noteSlot()}
        <If when={(props.efforts ?? []).length > 0}>
          <View style={{ gap: 5, paddingTop: 3 }}>
            <Text style={{ fontSize: 10.5, fontWeight: "600", color: token("muted-foreground") }}>{props.effortLabel ?? "Effort"}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}>
              <Each of={props.efforts ?? []}>
                {(option) => {
                  const chosen = () => option() === effort();
                  return (
                    <View
                      role="radio"
                      testID={props.testID ? `${props.testID}-effort-${option()}` : undefined}
                      accessibilityLabel={effortText(option())}
                      accessibilityState={{ checked: chosen() }}
                      hoverStyle={hovered()}
                      activeStyle={{ opacity: 0.75 }}
                      focusVisibleStyle={focusRing()}
                      onPress={() => {
                        if (props.effort === undefined) internalEffort.set(option());
                        props.onEffortChange?.(option());
                      }}
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        ...corners(R.pill),
                        backgroundColor: chosen() ? token("glass-state") : "transparent",
                        boxShadow: `inset 0 0 0 1px ${chosen() ? token("glass-state-edge") : token("border")}`,
                        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
                      }}
                    >
                      <Text style={{ fontSize: 10.5, fontWeight: "500", color: token("foreground"), textTransform: "capitalize" }}>{effortText(option())}</Text>
                    </View>
                  );
                }}
              </Each>
            </View>
          </View>
        </If>
        {footerSlot()}
      </View>
    </Popover>
  );
}

// ---------------------------------------------------------------------------
// Checkpoint, Suggestion
// ---------------------------------------------------------------------------

export type CheckpointStatus = "ready" | "restored" | "pending";

export interface CheckpointProps {
  title: string;
  description?: string;
  time?: string;
  status?: CheckpointStatus;
  defaultStatus?: CheckpointStatus;
  restoreLabel?: string;
  restoredLabel?: string;
  onRestore?: () => void;
  testID?: string;
  style?: ViewStyle;
}

/** A saved point in the conversation, with a restore action. */
export function Checkpoint(props: CheckpointProps) {
  const internal = signal<CheckpointStatus>(props.defaultStatus ?? "ready");
  const status = () => props.status ?? internal();
  return (
    <View testID={props.testID} style={[quietSurface({ padding: 9, flexDirection: "row", alignItems: "center", gap: 8 }), props.style ?? {}]}>
      <Icon name="rotate-ccw" size={14} tint={status() === "restored" ? toneInk("success") : token("muted-foreground")} />
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <Text style={{ fontSize: 12, fontWeight: "600", color: token("foreground") }}>{props.title}</Text>
        <If when={Boolean(props.description) || Boolean(props.time)}>
          <Text style={{ numberOfLines: 1, fontSize: 10.5, color: token("muted-foreground") }}>
            {props.description ?? props.time ?? ""}
          </Text>
        </If>
      </View>
      <Button
        label={status() === "restored" ? props.restoredLabel ?? "Restored" : props.restoreLabel ?? "Restore"}
        size="sm"
        variant={status() === "restored" ? "ghost" : "secondary"}
        disabled={status() === "restored"}
        onPress={() => {
          if (status() === "restored") return;
          if (props.status === undefined) internal.set("restored");
          props.onRestore?.();
        }}
      />
    </View>
  );
}

export interface SuggestionOption {
  id: string;
  label: string;
  icon?: IconName;
  /** An optional second line, shown only in `rows` layout. */
  description?: string;
  /** Lands on the option's pressable view in both layouts. */
  testID?: string;
}

export interface SuggestionProps {
  suggestions: (string | SuggestionOption)[];
  onSelect?: (option: SuggestionOption) => void;
  value?: string;
  title?: string;
  /** `pills` (default) wraps compact chips in a row; `rows` stacks full-width
   * touch rows. */
  layout?: "pills" | "rows";
  /** The minimum height of a row in `rows` layout: 44 by default (the touch
   * floor); pass 56 for taller welcome rows. */
  rowMinHeight?: number;
  testID?: string;
  style?: ViewStyle;
}

/** A row of prompts the reader can pick instead of typing. Pills wrap as
 * compact chips; `rows` stacks full-width touch rows with an optional second
 * line. */
export function Suggestion(props: SuggestionProps) {
  const normalized = () =>
    props.suggestions.map((entry, index) => (typeof entry === "string" ? { id: `suggestion-${index}`, label: entry } : entry));
  const rows = () => props.layout === "rows";
  const rowMinHeight = () => props.rowMinHeight ?? 44;
  return (
    <View testID={props.testID} style={{ gap: 6, ...(props.style ?? {}) }}>
      <If when={Boolean(props.title)}>
        <Text style={{ fontSize: 10.5, fontWeight: "600", color: token("muted-foreground") }}>{props.title ?? ""}</Text>
      </If>
      <If when={!rows()}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each of={normalized()}>
            {(option) => {
              const chosen = () => props.value === option().id || props.value === option().label;
              return (
                <View
                  testID={option().testID}
                  role="button"
                  accessibilityLabel={option().label}
                  accessibilityState={{ selected: chosen() }}
                  hoverStyle={hovered()}
                  activeStyle={{ opacity: 0.78 }}
                  focusVisibleStyle={focusRing()}
                  onPress={() => props.onSelect?.(option())}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 5,
                    paddingHorizontal: 9,
                    paddingVertical: 5,
                    ...corners(R.pill),
                    backgroundColor: chosen() ? token("glass-state") : token("glass-control"),
                    boxShadow: `inset 0 1px 0 ${token("glass-control-rim")}, inset 0 0 0 1px ${chosen() ? token("glass-state-edge") : token("glass-edge")}`,
                    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
                  }}
                >
                  <If when={Boolean(option().icon)}>
                    <Icon name={option().icon ?? "sparkles"} size={11} tint={token("muted-foreground")} />
                  </If>
                  <Text style={{ fontSize: 11, fontWeight: "500", color: token("foreground") }}>{option().label}</Text>
                </View>
              );
            }}
          </Each>
        </View>
      </If>
      <If when={rows()}>
        <View style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
          <Each of={normalized()}>
            {(option) => {
              const chosen = () => props.value === option().id || props.value === option().label;
              return (
                <View
                  testID={option().testID}
                  role="button"
                  accessibilityLabel={option().label}
                  accessibilityState={{ selected: chosen() }}
                  hoverStyle={hovered()}
                  activeStyle={{ opacity: 0.78 }}
                  focusVisibleStyle={focusRing()}
                  onPress={() => props.onSelect?.(option())}
                  style={{
                    minHeight: rowMinHeight(),
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    ...corners(R.control),
                    backgroundColor: chosen() ? token("glass-state") : token("glass-control"),
                    boxShadow: `inset 0 1px 0 ${token("glass-control-rim")}, inset 0 0 0 1px ${chosen() ? token("glass-state-edge") : token("glass-edge")}`,
                    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
                  }}
                >
                  <If when={Boolean(option().icon)}>
                    <Icon name={option().icon ?? "sparkles"} size={14} tint={token("muted-foreground")} />
                  </If>
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Text style={{ fontSize: 13, fontWeight: "500", color: token("foreground") }}>{option().label}</Text>
                    <If when={Boolean(option().description)}>
                      <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{option().description ?? ""}</Text>
                    </If>
                  </View>
                </View>
              );
            }}
          </Each>
        </View>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// StackTrace
// ---------------------------------------------------------------------------

export interface StackFrame {
  file: string;
  line?: number;
  column?: number;
  functionName?: string;
  code?: string;
  current?: boolean;
}

export interface StackTraceProps {
  frames: StackFrame[];
  title?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  framesLabel?: (count: number) => string;
  testID?: string;
  style?: ViewStyle;
}

/** An error's frames; the current one is called out. */
export function StackTrace(props: StackTraceProps) {
  const internal = signal(Boolean(props.defaultOpen));
  const isOpen = () => props.open ?? internal();
  const setOpen = (next: boolean) => {
    if (props.open === undefined) internal.set(next);
    props.onOpenChange?.(next);
  };
  return (
    <Trace
      testID={props.testID}
      status="error"
      icon="triangle-alert"
      statusText={props.framesLabel ? props.framesLabel(props.frames.length) : `${props.frames.length} frames`}
      title={props.title ?? "Stack trace"}
      open={isOpen()}
      onOpenChange={setOpen}
      style={props.style}
    >
      <View style={{ paddingHorizontal: 9, gap: 3 }}>
        <Each of={props.frames}>
          {(frame) => (
            <View
              style={{
                gap: 1,
                paddingHorizontal: 6,
                paddingVertical: 4,
                ...corners(concentric(R.control, 3)),
                backgroundColor: frame().current ? token("glass-state") : "transparent",
                ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={{ numberOfLines: 1, flex: 1, fontSize: 11, fontFamily: "ui-monospace, Menlo, monospace", color: token("foreground") }}>
                  {`${frame().file}${frame().line !== undefined ? `:${frame().line}` : ""}${frame().column !== undefined ? `:${frame().column}` : ""}`}
                </Text>
                <If when={Boolean(frame().functionName)}>
                  <Text style={{ fontSize: 9.5, color: token("muted-foreground") }}>{frame().functionName ?? ""}</Text>
                </If>
              </View>
              <If when={Boolean(frame().code)}>
                <Text style={{ fontSize: 10.5, fontFamily: "ui-monospace, Menlo, monospace", color: token("muted-foreground") }}>{frame().code ?? ""}</Text>
              </If>
            </View>
          )}
        </Each>
      </View>
    </Trace>
  );
}

// ---------------------------------------------------------------------------
// Subagent
// ---------------------------------------------------------------------------

export interface SubagentStep {
  id: string;
  title: string;
  detail?: string;
  status?: TraceStatus;
}

export interface SubagentProps {
  name: string;
  description?: string;
  status?: ToolStatus;
  steps?: SubagentStep[];
  children?: JSX.Element;
  defaultOpen?: boolean;
  statusLabels?: Partial<Record<ToolStatus, string>>;
  testID?: string;
  style?: ViewStyle;
}

/** A child agent's work, nested in the parent trace. */
export function Subagent(props: SubagentProps) {
  return (
    <Trace
      testID={props.testID}
      status={props.status}
      icon="user-plus"
      statusText={statusWord(props.status ?? "running", props.statusLabels)}
      title={props.name}
      description={props.description}
      defaultOpen={props.defaultOpen}
      style={props.style}
    >
      <View style={{ paddingHorizontal: 9, gap: 7 }}>
        <Each of={props.steps ?? []}>
          {(step) => (
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
              <View style={{ paddingTop: 1 }}>
                <TraceIcon status={step().status ?? "pending"} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <Text style={{ fontSize: 11.5, fontWeight: "500", color: token("foreground") }}>{step().title}</Text>
                <If when={Boolean(step().detail)}>
                  <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{step().detail ?? ""}</Text>
                </If>
              </View>
            </View>
          )}
        </Each>
        {props.children}
      </View>
    </Trace>
  );
}

// ---------------------------------------------------------------------------
// Terminal
// ---------------------------------------------------------------------------

export type TerminalLineKind = "command" | "output" | "error" | "success" | "muted";

export interface TerminalLine {
  id?: string;
  kind?: TerminalLineKind;
  text: string;
}

export interface TerminalProps {
  lines: TerminalLine[];
  title?: string;
  status?: "running" | "done" | "error" | "idle";
  statusLabels?: Partial<Record<"running" | "done" | "error" | "idle", string>>;
  cwd?: string;
  testID?: string;
  style?: ViewStyle;
}

/** A command and its output, on a monospaced pane. */
export function Terminal(props: TerminalProps) {
  const status = () => props.status ?? "idle";
  return (
    <View
      testID={props.testID}
      style={{
        backgroundColor: token("panel"),
        ...corners(R.control),
        boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("border")}`,
        overflow: "hidden",
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
        ...(props.style ?? {}),
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderBottomWidth: 1,
          borderBottomColor: token("border"),
        }}
      >
        <Icon name="square-code" size={12} tint={token("muted-foreground")} />
        <Text style={{ numberOfLines: 1, flex: 1, fontSize: 10.5, fontWeight: "500", color: token("foreground") }}>{props.title ?? "Terminal"}</Text>
        <If when={Boolean(props.cwd)}>
          <Text style={{ numberOfLines: 1, fontSize: 9.5, fontFamily: "ui-monospace, Menlo, monospace", color: token("muted-foreground") }}>{props.cwd ?? ""}</Text>
        </If>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <If when={status() === "running"}>
            <Spinner size="sm" decorative />
          </If>
          <If when={status() !== "running"}>
            <View
              style={{
                width: 6,
                height: 6,
                ...corners(3),
                backgroundColor: status() === "error" ? toneInk("destructive") : status() === "done" ? toneInk("success") : token("muted-foreground"),
                ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
              }}
            />
          </If>
          <Text style={{ fontSize: 9.5, fontWeight: "500", color: status() === "error" ? toneInk("destructive") : token("muted-foreground") }}>
            {props.statusLabels?.[status()] ?? (status() === "running" ? "Running" : status() === "error" ? "Failed" : status() === "done" ? "Done" : "Idle")}
          </Text>
        </View>
      </View>
      <View style={{ paddingHorizontal: 10, paddingVertical: 8, gap: 2 }}>
        <Each of={props.lines}>
          {(line) => (
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 6 }}>
              <If when={line().kind === "command"}>
                <Text style={{ fontSize: 10.5, fontFamily: "ui-monospace, Menlo, monospace", color: toneInk("brand") }}>$</Text>
              </If>
              <Text
                style={{
                  flex: 1,
                  fontSize: 10.5,
                  lineHeight: 16,
                  fontFamily: "ui-monospace, Menlo, monospace",
                  color:
                    line().kind === "error"
                      ? toneInk("destructive")
                      : line().kind === "success"
                        ? toneInk("success")
                        : line().kind === "muted"
                          ? token("muted-foreground")
                          : line().kind === "command"
                            ? token("foreground")
                            : token("muted-foreground"),
                }}
              >
                {line().text}
              </Text>
            </View>
          )}
        </Each>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// TestResults
// ---------------------------------------------------------------------------

export type TestStatus = "passed" | "failed" | "skipped" | "running";

export interface TestCase {
  id: string;
  name: string;
  status: TestStatus;
  duration?: number;
  message?: string;
}

export interface TestResultsProps {
  results: TestCase[];
  title?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  summaryLabel?: (passed: number, failed: number, skipped: number) => string;
  passedLabel?: string;
  failedLabel?: string;
  testID?: string;
  style?: ViewStyle;
}

/** A test run's summary, with each case behind a disclosure. */
export function TestResults(props: TestResultsProps) {
  const internal = signal(Boolean(props.defaultOpen));
  const isOpen = () => props.open ?? internal();
  const setOpen = (next: boolean) => {
    if (props.open === undefined) internal.set(next);
    props.onOpenChange?.(next);
  };
  const count = (status: TestStatus) => props.results.filter((result) => result.status === status).length;
  const failed = () => count("failed") > 0;
  return (
    <View testID={props.testID} style={[quietSurface({ padding: 0 }), props.style ?? {}]}>
      <TraceCollapsibleTrigger
        open={isOpen()}
        onPress={() => setOpen(!isOpen())}
        accessibilityLabel={props.title ?? "Test results"}
        testID={props.testID ? `${props.testID}-trigger` : undefined}
      >
        <TraceIcon status={failed() ? "error" : count("running") > 0 ? "running" : "success"} icon="circle-check" />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <TraceTitle>{props.title ?? "Test results"}</TraceTitle>
          <TraceDescription>
            {props.summaryLabel ? props.summaryLabel(count("passed"), count("failed"), count("skipped")) : `${count("passed")} passed, ${count("failed")} failed, ${count("skipped")} skipped`}
          </TraceDescription>
        </View>
        <Text style={{ fontSize: 10.5, fontWeight: "600", color: failed() ? toneInk("destructive") : toneInk("success") }}>
          {failed() ? props.failedLabel ?? "Failed" : props.passedLabel ?? "Passed"}
        </Text>
      </TraceCollapsibleTrigger>
      <TraceCollapsible open={isOpen()}>
        <View style={{ paddingHorizontal: 9, gap: 3 }}>
          <Each of={props.results}>
            {(result) => (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: 7,
                  paddingHorizontal: 6,
                  paddingVertical: 4,
                  ...corners(concentric(R.control, 3)),
                  backgroundColor: result().status === "failed" ? `color-mix(in oklch, ${token("destructive")} 8%, transparent)` : "transparent",
                }}
              >
                <View style={{ paddingTop: 1 }}>
                  <TraceIcon status={result().status === "passed" ? "success" : result().status === "failed" ? "error" : result().status === "running" ? "running" : "pending"} size={12} />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                  <Text style={{ fontSize: 11, color: token("foreground") }}>{result().name}</Text>
                  <If when={Boolean(result().message)}>
                    <Text style={{ fontSize: 10, color: toneInk("destructive") }}>{result().message ?? ""}</Text>
                  </If>
                </View>
                <If when={result().duration !== undefined}>
                  <Text style={{ fontSize: 9.5, color: token("muted-foreground") }}>{`${result().duration ?? 0} ms`}</Text>
                </If>
              </View>
            )}
          </Each>
        </View>
      </TraceCollapsible>
    </View>
  );
}

// ---------------------------------------------------------------------------
// FileTree
// ---------------------------------------------------------------------------

export type FileStatus = "added" | "modified" | "deleted" | "renamed";

export interface ChangedFile {
  path: string;
  status: FileStatus;
}

interface TreeDir {
  name: string;
  path: string;
  dirs: TreeDir[];
  files: ChangedFile[];
}

function emptyTree(name: string, path: string): TreeDir {
  return { name, path, dirs: [], files: [] };
}

/** Builds the folder tree the changed paths imply. */
function buildTree(files: ChangedFile[]): TreeDir {
  const root = emptyTree("", "");
  for (const file of files) {
    const parts = file.path.split("/").filter(Boolean);
    let node = root;
    for (let index = 0; index < parts.length - 1; index += 1) {
      const name = parts[index];
      const existing = node.dirs.find((dir) => dir.name === name);
      if (existing) node = existing;
      else {
        const next = emptyTree(name, node.path ? `${node.path}/${name}` : name);
        node.dirs.push(next);
        node = next;
      }
    }
    node.files.push(file);
  }
  return root;
}

function fileLetter(status: FileStatus): string {
  if (status === "added") return "A";
  if (status === "deleted") return "D";
  if (status === "renamed") return "R";
  return "M";
}

function fileTone(status: FileStatus): string {
  if (status === "added") return toneInk("success");
  if (status === "deleted") return toneInk("destructive");
  if (status === "renamed") return toneInk("brand");
  return toneInk("warning");
}

function fileName(path: string): string {
  const parts = path.split("/").filter(Boolean);
  return parts[parts.length - 1] ?? path;
}

interface FileTreeRowProps {
  file: ChangedFile;
  depth: number;
  isSelected: () => boolean;
  onSelect?: (file: ChangedFile) => void;
}

function FileTreeRow(props: FileTreeRowProps) {
  return (
    <View
      role="treeitem"
      accessibilityLabel={props.file.path}
      accessibilityState={{ selected: props.isSelected() }}
      hoverStyle={hovered()}
      activeStyle={{ opacity: 0.75 }}
      focusVisibleStyle={focusRing()}
      onPress={() => props.onSelect?.(props.file)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingVertical: 4,
        paddingLeft: 7 + props.depth * 12,
        paddingRight: 7,
        ...corners(concentric(R.control, 3)),
        ...(props.isSelected() ? selected() : {}),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
      }}
    >
      <Icon name="file-text" size={12} tint={token("muted-foreground")} />
      <Text style={{ numberOfLines: 1, flex: 1, fontSize: 11.5, color: token("foreground") }}>{fileName(props.file.path)}</Text>
      <Text style={{ fontSize: 10, fontWeight: "600", color: fileTone(props.file.status) }}>{fileLetter(props.file.status)}</Text>
    </View>
  );
}

interface TreeDirRowsProps {
  node: TreeDir;
  depth: number;
  selected: () => string | null;
  onSelect?: (file: ChangedFile) => void;
}

function TreeDirRows(props: TreeDirRowsProps) {
  return (
    <View style={{ gap: 1 }}>
      <Each of={props.node.dirs}>
        {(dir) => (
          <View style={{ gap: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 3, paddingLeft: 7 + props.depth * 12 }}>
              <Icon name="folder-input" size={12} tint={token("muted-foreground")} />
              <Text style={{ numberOfLines: 1, flex: 1, fontSize: 11, fontWeight: "500", color: token("muted-foreground") }}>{dir().name}</Text>
            </View>
            <TreeDirRows node={dir()} depth={props.depth + 1} selected={props.selected} onSelect={props.onSelect} />
          </View>
        )}
      </Each>
      <Each of={props.node.files}>
        {(file) => (
          <FileTreeRow
            file={file()}
            depth={props.depth}
            isSelected={() => props.selected() === file().path}
            onSelect={props.onSelect}
          />
        )}
      </Each>
    </View>
  );
}

export interface FileTreeProps {
  files: ChangedFile[];
  selected?: string | null;
  onSelect?: (file: ChangedFile) => void;
  title?: string;
  testID?: string;
  style?: ViewStyle;
}

/** The files a change touched, as a tree with their statuses. */
export function FileTree(props: FileTreeProps) {
  const tree = () => buildTree(props.files);
  const selected = () => props.selected ?? null;
  return (
    <View testID={props.testID} style={[quietSurface({ padding: 2 }), props.style ?? {}]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 9, paddingVertical: 7 }}>
        <Icon name="folder-input" size={13} tint={token("muted-foreground")} />
        <Text style={{ flex: 1, fontSize: 12, fontWeight: "600", color: token("foreground") }}>{props.title ?? "Changed files"}</Text>
        <Text style={{ fontSize: 10, color: token("muted-foreground") }}>{String(props.files.length)}</Text>
      </View>
      <View style={{ paddingHorizontal: 4, paddingBottom: 5 }}>
        <TreeDirRows node={tree()} depth={0} selected={selected} onSelect={props.onSelect} />
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// PromptInput
// ---------------------------------------------------------------------------

export interface PromptAttachment {
  id: string;
  name: string;
  detail?: string;
  icon?: IconName;
}

export interface PromptSubmitPayload {
  text: string;
  attachments?: PromptAttachment[];
}

export interface PromptInputProps {
  value?: string;
  onChange?: (text: string) => void;
  onSubmit?: (payload: PromptSubmitPayload) => void;
  onStop?: () => void;
  /** An IME composition started or ended: `true` while composing, `false`
   *  once the composition ends (committed or cancelled). */
  onCompositionChange?: (composing: boolean) => void;
  attachments?: PromptAttachment[];
  onRemoveAttachment?: (id: string) => void;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  maxHeight?: number;
  submitLabel?: string;
  stopLabel?: string;
  removeAttachmentLabel?: (name: string) => string;
  modelSlot?: JSX.Element;
  header?: JSX.Element;
  footer?: JSX.Element;
  hint?: string;
  accessibilityLabel?: string;
  testID?: string;
  inputTestID?: string;
  style?: ViewStyle;
}

/** The composer: text, attachments, a model slot and a send/stop action.
 *  A submit that arrives while an IME composition is active (or in the turn
 *  the composition ends) is refused; see `composition.ts` for the nsh 0.11.0
 *  measurements. */
export function PromptInput(props: PromptInputProps) {
  const internal = signal("");
  const text = () => props.value ?? internal();
  const setText = (next: string) => {
    if (props.value === undefined) internal.set(next);
    props.onChange?.(next);
  };
  const composition = compositionGate((composing) => props.onCompositionChange?.(composing));
  const canSend = () => !props.disabled && !props.loading && text().trim().length > 0;
  const submit = () => {
    if (composition.blocked()) return;
    if (!canSend()) return;
    props.onSubmit?.({ text: text().trim(), attachments: props.attachments });
    if (props.value === undefined) internal.set("");
  };
  return (
    <View testID={props.testID} style={{ gap: 7, ...(props.style ?? {}) }}>
      {props.header}
      <InputGroup disabled={props.disabled}>
        <If when={(props.attachments ?? []).length > 0}>
          <InputGroupAddon align="block-start">
            <Each of={props.attachments ?? []}>
              {(attachment) => (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 5,
                    paddingLeft: 7,
                    paddingRight: 2,
                    paddingVertical: 2,
                    ...corners(R.pill),
                    backgroundColor: token("glass-control"),
                    boxShadow: `inset 0 1px 0 ${token("glass-control-rim")}, inset 0 0 0 1px ${token("glass-edge")}`,
                  }}
                >
                  <Icon name={attachment().icon ?? "file-text"} size={10} tint={token("muted-foreground")} />
                  <Text style={{ numberOfLines: 1, maxWidth: 150, fontSize: 10.5, color: token("foreground") }}>{attachment().name}</Text>
                  <IconButton
                    icon="x"
                    accessibilityLabel={props.removeAttachmentLabel ? props.removeAttachmentLabel(attachment().name) : `Remove ${attachment().name}`}
                    size="sm"
                    onPress={() => props.onRemoveAttachment?.(attachment().id)}
                  />
                </View>
              )}
            </Each>
          </InputGroupAddon>
        </If>
        <InputGroupTextarea
          testID={props.inputTestID}
          value={text()}
          onChange={setText}
          placeholder={props.placeholder ?? "Send a message"}
          disabled={props.disabled}
          accessibilityLabel={props.accessibilityLabel ?? props.placeholder ?? "Message"}
          maxHeight={props.maxHeight ?? 160}
          onSubmit={submit}
          onCompositionChange={composition.handler}
        />
        <InputGroupAddon align="block-end">
          {props.modelSlot}
          <View style={{ flex: 1 }} />
          <If when={Boolean(props.hint)}>
            <InputGroupText>{props.hint ?? ""}</InputGroupText>
          </If>
          <If when={props.loading}>
            <InputGroupButton icon="pause" label={props.stopLabel ?? "Stop"} variant="secondary" onPress={props.onStop} testID={props.testID ? `${props.testID}-stop` : "prompt-stop"} />
          </If>
          <If when={!props.loading}>
            <IconButton
              icon="send"
              accessibilityLabel={props.submitLabel ?? "Send"}
              size="sm"
              variant="primary"
              disabled={!canSend()}
              onPress={submit}
              testID={props.testID ? `${props.testID}-send` : "prompt-send"}
            />
          </If>
        </InputGroupAddon>
      </InputGroup>
      {props.footer}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Chat
// ---------------------------------------------------------------------------

export interface ChatProps {
  children?: JSX.Element;
  composer?: JSX.Element;
  header?: JSX.Element;
  accessibilityLabel?: string;
  conversationLabel?: string;
  jumpLabel?: string;
  style?: ViewStyle;
  testID?: string;
}

/** A transcript and its composer: the common chat composition. */
export function Chat(props: ChatProps) {
  return (
    <View
      testID={props.testID}
      role="region"
      accessibilityLabel={props.accessibilityLabel ?? "Chat"}
      style={{ flex: 1, minHeight: 0, gap: 10, ...(props.style ?? {}) }}
    >
      {props.header}
      <MessageScroller style={{ flex: 1 }}>
        <MessageScrollerViewport testID={props.testID ? `${props.testID}-viewport` : "chat-viewport"} accessibilityLabel={props.conversationLabel}>
          <MessageScrollerContent>{props.children}</MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton label={props.jumpLabel} />
      </MessageScroller>
      {props.composer}
    </View>
  );
}
