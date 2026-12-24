// The AI Chat View: context-reading primitives and the default composition of
// them, built as the recommended architecture of headless controller/runtime
// (`./controller.ts`) + primitives that read it from `context` + a slot view
// with defaults (`AIChatView`).
//
// Phase 2 completion:
// - the transcript is a virtualized `nsh` `List` over the controller's bounded
//   window (only visible + overscan rows mounted, rows keyed by message id,
//   `initialScrollAtEnd`, auto-follow near the bottom via
//   `maintainVisibleContentPosition`, scroll anchoring via
//   `onViewableItemsChange` -> `controller.setAnchor` from the lowest-index
//   viewable item, scroll near the start -> `ensureLoaded("older")` plus a
//   load-earlier control in the list header at the start edge (it scrolls
//   with the content; scroll to the start to reach it) and a static loading
//   skeleton, and a jump-to-latest control via `ListRef.scrollToEnd`);
// - when the window starts empty and the transport has `loadPage`, the view
//   auto-loads the newest page once (`AIChatOptions.autoLoadInitialPage`,
//   default true; one request, no loop on an empty server page);
// - a `renderTranscript` override lets a host plug its own virtualized list
//   while keeping the view's renderers (`AIChatTranscriptApi`);
// - `renderModelPicker` and the `composer` slot let a host keep its own model
//   picker and rich editor while the controller owns draft/attachments/
//   submit/stop/capability gating;
// - `renderApproval` receives `AIChatApprovalPart.details` and models carry
//   `AIChatModel.data`, both opaque host fields;
// - tool steps use the controlled kit `Tool` (no keyed remount) so a
//   `running -> done` update renders in place;
// - a polite status live region renders a real small muted status line
//   (status + message count) instead of an empty 1x1 node; it carries no
//   `opacity: 0`, which Apple platforms can drop from the accessibility tree;
// - transcript rows key each part on `kind` + `id` and dispatch on the current
//   part's kind through reactive branches, so a recycled cell whose part id
//   collides with another message's part renders the right branch; message ids
//   are the host's contract (unique per window; the controller mints its own
//   `mN` ids), while part ids are tolerated when they collide.
//
// Feature visibility follows the controller's capabilities and state: tools
// render only when `capabilities.tools`; attachments only when
// `capabilities.attachments`; models only when `capabilities.models`; a
// streaming assistant shows Stop; a pending approval renders Approve/Deny.
//
// Rules kept here: tokens only via `token()`, radii through `corners()`,
// motion through `motion()`/`MOTION`, copy prop-driven with English defaults
// from `labels`, no i18n import.

import {
  Image,
  List,
  Text,
  View,
  computed,
  context as createContext,
  effect,
  reduceMotion,
  signal,
  token,
  type JSX,
  type ListRef,
  type ScrollEvent,
  type TextStyle,
  type ViewToken,
  type ViewStyle,
} from "nsh";
import { corners, R } from "../../materials";
import { MOTION, motion } from "../../motion";
import { Alert, Button, Empty } from "../../kit/base";
import {
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentMedia,
  AttachmentTitle,
  Bubble,
  BubbleContent,
  Confirmation,
  Message,
  MessageAvatar,
  MessageContent,
  MessageHeader,
  ModelSelector,
  Reasoning,
  Tool,
  type AttachmentStatus,
  type ConfirmationStatus,
  type PromptAttachment,
} from "../../kit/ai";
import { Composer, DiffView, OutputBlock } from "../../kit/solid-ai";
import {
  createAIChat,
  type AIChatApprovalPart,
  type AIChatAttachment,
  type AIChatCapabilities,
  type AIChatController,
  type AIChatDataPart,
  type AIChatLabels,
  type AIChatMessage,
  type AIChatMessagePart,
  type AIChatModel,
  type AIChatOptions,
  type AIChatStatus,
  type AIChatToolPart,
} from "./controller";

// ---------------------------------------------------------------------------
// Context: the controller every primitive reads
// ---------------------------------------------------------------------------

const AIChatContext = createContext<AIChatController | null>(null);

/** The controller of the nearest `AIChatProvider`, or null outside one. */
export function useAIChat(): AIChatController | null {
  return AIChatContext();
}

/** Provides one controller to the view and its primitives. The caller owns
 *  the controller and releases it. */
export function AIChatProvider(props: { controller: AIChatController; children?: JSX.Element }) {
  return <AIChatContext.Provider value={props.controller}>{props.children}</AIChatContext.Provider>;
}

// ---------------------------------------------------------------------------
// Customization surface
// ---------------------------------------------------------------------------

/** The model picker seam: a host can replace the default `ModelSelector`
 *  while keeping the controller's model list, selection and capabilities. */
export interface AIChatModelPickerApi {
  models: () => AIChatModel[];
  model: () => string;
  setModel: (id: string) => void;
  labels: () => AIChatLabels;
  capabilities: () => AIChatCapabilities;
  /** The default picker's testID (`<composer testID>-model`), a suggestion
   *  for the host's own control. */
  testID: string;
}

/** The transcript seam: a host can replace the default virtualized `List`
 *  with its own list/scroller while keeping the view's message renderers and
 *  the controller. State is read through accessors so host rows stay live. */
export interface AIChatTranscriptApi {
  /** The bounded retained window plus the active streaming assistant. */
  messages: () => AIChatMessage[];
  hasOlder: () => boolean;
  hasNewer: () => boolean;
  loading: () => "older" | "newer" | "around" | null;
  ensureLoaded: (target: "older" | "newer" | { aroundId: string }) => Promise<boolean>;
  setAnchor: (messageId: string | null) => void;
  /** The view's message slot for one message (applies `renderMessage`,
   *  `renderMessagePart`, `renderToolStep`, `renderApproval`,
   *  `renderAttachment`, `renderData` and the layout). Call it from a host
   *  row cell with the row's current message snapshot. */
  renderMessage: (message: AIChatMessage) => JSX.Element;
  labels: () => AIChatLabels;
  /** The default list's testID (`<view testID>-list`), a suggestion for the
   *  host's own list. */
  testID: string;
}

export type AIChatRenderers = {
  /** Replace the whole message row (default: `AIChatMessageRow`). */
  renderMessage?: (message: AIChatMessage) => JSX.Element;
  /** Replace one part (text, reasoning, tool, approval, data, notice, attachment). */
  renderMessagePart?: (part: AIChatMessagePart, message: AIChatMessage) => JSX.Element;
  /** Replace one tool step; defaults to the controlled kit `Tool`. */
  renderToolStep?: (part: AIChatToolPart) => JSX.Element;
  /** Replace the approval card; the default binds Approve/Deny to the controller.
   *  The part carries the host's `details` from `AIChatApprovalRequest`. */
  renderApproval?: (part: AIChatApprovalPart) => JSX.Element;
  /** Replace one attachment chip/card. */
  renderAttachment?: (attachment: AIChatAttachment) => JSX.Element;
  /** Replace a generative `data` part. */
  renderData?: (part: AIChatDataPart) => JSX.Element;
  /** Replace the default `ModelSelector` while keeping models/model/setModel
   *  bound to the controller (shown only when `capabilities.models` and a
   *  model list are present). */
  renderModelPicker?: (api: AIChatModelPickerApi) => JSX.Element;
};

export interface AIChatViewSlots {
  /** Content above the transcript (a title row or a toolbar). */
  header?: JSX.Element;
  /** Shown when the transcript is empty. */
  empty?: JSX.Element;
  /** Replaces the whole default composer (input, send/stop, model row,
   *  attachments) while the host binds draft/attachments/submit/stop through
   *  `useAIChat()`. `composerLeading`/`composerActions` apply to the default
   *  composer only; `footer` still renders below this slot. */
  composer?: JSX.Element;
  /** Content before the default composer input (an attach button). */
  composerLeading?: JSX.Element;
  /** Content after the default composer's model pick (send options, hints). */
  composerActions?: JSX.Element;
  /** Content below the composer (a hint, a note). */
  footer?: JSX.Element;
  /** Replace the default error banner (render your node as-is and bind
   *  `retry`/`dismiss` through `useAIChat()`). */
  error?: JSX.Element;
}

export interface AIChatViewProps extends AIChatRenderers {
  /** The controller to render. The CALLER owns it and must call `release()`
   *  when it unmounts (the view does not release a passed controller). */
  controller?: AIChatController;
  /** Create and own a controller inside the view (`createAIChat(options)`);
   *  an `effect` cleanup calls `release()` on unmount. Exactly one of
   *  `controller` / `options` (or a surrounding `AIChatProvider`) is used. */
  options?: AIChatOptions;
  /** Structural density: `compact` drops the name rows; `full` (default) shows
   *  them. Never a feature switch — capabilities still come from the controller. */
  layout?: "full" | "compact";
  /** Replaces the default virtualized transcript list/scroller. The view still
   *  renders the header slot, error slot, composer slot and status live region
   *  around it. */
  renderTranscript?: (api: AIChatTranscriptApi) => JSX.Element;
  slots?: AIChatViewSlots;
  testID?: string;
  style?: ViewStyle;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** How close to the bottom still counts as following the newest message. */
const FOLLOW_THRESHOLD = 48;

function textStyle(compact: boolean): TextStyle {
  return compact
    ? { fontSize: 13.5, lineHeight: 20.5, color: token("foreground") }
    : { fontSize: 14, lineHeight: 22.75, color: token("foreground") };
}

function attachmentStatus(attachment: AIChatAttachment): AttachmentStatus {
  return attachment.status ?? "done";
}

/** What the default attachment card shows in its media square. Uploading and
 *  processing win (the kit `AttachmentMedia` spinner); otherwise a host
 *  `thumbnailUri` is used, else `uri` only when `mimeType` is `image/*`
 *  (never fetch a non-image URI into an `Image`), else the type icon. URIs
 *  are host strings (no bytes are read by the controller or the view). */
export type AttachmentThumbnailSource = { kind: "thumb"; src: string } | { kind: "icon" } | { kind: "spinner" };

export function attachmentThumbnailSource(attachment: AIChatAttachment): AttachmentThumbnailSource {
  const status = attachment.status ?? "done";
  if (status === "uploading" || status === "processing") return { kind: "spinner" };
  const thumbnail = (attachment.thumbnailUri ?? "").trim();
  if (thumbnail) return { kind: "thumb", src: thumbnail };
  const uri = (attachment.uri ?? "").trim();
  const mime = (attachment.mimeType ?? "").trim().toLowerCase();
  if (uri && mime.startsWith("image/")) return { kind: "thumb", src: uri };
  return { kind: "icon" };
}

// Controllers whose first-page auto-load already ran. Keyed by controller
// (WeakSet), so a view remount or a repeated effect never issues a second
// request for the same controller; a fresh controller starts its own once.
const autoLoadedControllers = new WeakSet<AIChatController>();

/** The live region's words: status plus message count, from labels. */
export function aiChatStatusText(labels: AIChatLabels, status: AIChatStatus, messageCount: number): string {
  const word =
    status === "streaming"
      ? labels.statusStreaming
      : status === "awaiting-approval"
        ? labels.statusAwaitingApproval
        : status === "error"
          ? labels.statusError
          : labels.statusIdle;
  return `${word} · ${labels.messageCount(messageCount)}`;
}

// ---------------------------------------------------------------------------
// The view: a default composition of the primitives below
// ---------------------------------------------------------------------------

/** Renders one controller as a chat surface. The body runs once; every read
 *  goes through the controller's accessors or `props.*` getters.
 *
 *  Controller ownership:
 *  - `controller` prop or `AIChatProvider`: the caller owns the controller
 *    and calls `release()` when it unmounts;
 *  - `options`: the view creates one controller once, provides it to the
 *    primitives and calls `release()` in an `effect` cleanup on unmount. */
export function AIChatView(props: AIChatViewProps): JSX.Element {
  const parentController = AIChatContext();
  const owned = props.options && !props.controller && !parentController ? createAIChat(props.options) : null;
  if (owned) {
    effect(() => () => owned.release());
  }
  const controller = () => props.controller ?? owned ?? parentController;
  const labels = () => controller()?.labels() ?? null;
  const messages = () => controller()?.messages() ?? [];
  const layout = () => props.layout ?? "full";
  const slots = (): AIChatViewSlots => props.slots ?? {};
  const testID = () => props.testID;
  const prefix = () => testID() ?? "ai-chat";
  const renderers = (): AIChatRenderers => renderersOf(props);
  // A host may set or clear a slot after mount: read the slot through a
  // computed accessor so the header slot follows a reactive prop getter.
  const headerSlot = computed<JSX.Element | null>(() => slots().header ?? null);
  if (!controller()) {
    return <View testID={testID()} style={{ flex: 1, minHeight: 0, ...(props.style ?? {}) }} />;
  }
  return (
    <AIChatContext.Provider value={controller()!}>
      <View
        testID={testID()}
        style={{ flex: 1, minHeight: 0, gap: 10, ...(props.style ?? {}) }}
      >
        {headerSlot()}
        <AIChatTranscriptSlot
          controller={controller()!}
          renderers={renderers}
          layout={layout}
          slots={slots}
          renderTranscript={props.renderTranscript}
          testID={prefix()}
        />
        <AIChatErrorSlot slot={() => slots().error} testID={`${prefix()}-error`} />
        <AIChatComposerSlot slots={slots} renderers={renderers} testID={`${prefix()}-composer`} prefix={prefix()} />
        <View
          testID={`${prefix()}-status`}
          role="status"
          accessibilityLiveRegion="polite"
          style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 2 }}
        >
          <Text style={{ fontSize: 11.5, lineHeight: 16, color: token("muted-foreground") }}>
            {aiChatStatusText(controller()!.labels(), controller()!.status(), messages().length)}
          </Text>
        </View>
      </View>
    </AIChatContext.Provider>
  );
}

/** Owned controller: created once per view mount; `effect` cleanup releases it. */
function createOwnedController(options: NonNullable<AIChatViewProps["options"]>): AIChatController {
  return createAIChat(options);
}

function renderersOf(props: AIChatViewProps): AIChatRenderers {
  return {
    renderMessage: props.renderMessage,
    renderMessagePart: props.renderMessagePart,
    renderToolStep: props.renderToolStep,
    renderApproval: props.renderApproval,
    renderAttachment: props.renderAttachment,
    renderData: props.renderData,
    renderModelPicker: props.renderModelPicker,
  };
}

// ---------------------------------------------------------------------------
// Transcript: the default virtualized List and the renderTranscript seam
// ---------------------------------------------------------------------------

function AIChatTranscriptSlot(props: {
  controller: AIChatController;
  renderers: () => AIChatRenderers;
  layout: () => "full" | "compact";
  slots: () => AIChatViewSlots;
  renderTranscript?: (api: AIChatTranscriptApi) => JSX.Element;
  testID: string;
}) {
  const api: AIChatTranscriptApi = {
    messages: () => props.controller.messages(),
    hasOlder: () => props.controller.hasOlder(),
    hasNewer: () => props.controller.hasNewer(),
    loading: () => props.controller.loading(),
    ensureLoaded: (target) => props.controller.ensureLoaded(target),
    setAnchor: (messageId) => props.controller.setAnchor(messageId),
    renderMessage: (message) => (
      <AIChatMessageSlot message={message} renderers={props.renderers} layout={props.layout()} prefix={props.testID} />
    ),
    labels: () => props.controller.labels(),
    testID: `${props.testID}-list`,
  };
  // Auto-load the newest page once for an empty paged window: only when the
  // controller asks for it (`autoLoadInitialPage`, default true) and the
  // window starts with no messages. Tracked per controller (WeakSet) so it
  // runs once per controller, never fights an explicit `ensureLoaded`, and
  // never loops on an empty page (the controller returns false and leaves
  // the window unchanged).
  effect(() => {
    const current = props.controller;
    if (autoLoadedControllers.has(current)) return;
    if (!current.autoLoadInitialPage()) return;
    if (current.messages().length > 0) return;
    autoLoadedControllers.add(current);
    void current.ensureLoaded("older");
  });
  const custom = computed<JSX.Element | null>(() => (props.renderTranscript ? props.renderTranscript(api) : null));
  return (
    <If
      when={custom() !== null}
      else={
        <AIChatTranscriptDefault
          controller={props.controller}
          renderers={props.renderers}
          layout={props.layout}
          slots={props.slots}
          testID={props.testID}
        />
      }
    >
      {custom() ?? (
        <AIChatTranscriptDefault
          controller={props.controller}
          renderers={props.renderers}
          layout={props.layout}
          slots={props.slots}
          testID={props.testID}
        />
      )}
    </If>
  );
}

/** The default transcript: a virtualized recycling `nsh` `List` over the
 *  controller's bounded message window. Only rows near the viewport exist.
 *  Auto-follows the end only while the reader is near it; reports the
 *  lowest-index viewable message to `controller.setAnchor` (null at the newest
 *  edge so the controller keeps the newest content); loads older history near
 *  the start (`onLoadMoreAtStart`) and through the load-earlier control in the
 *  list header at the start edge (it scrolls with the content; scroll to the
 *  start to reach it), with a static skeleton while `loading() === "older"`. */
function AIChatTranscriptDefault(props: {
  controller: AIChatController;
  renderers: () => AIChatRenderers;
  layout: () => "full" | "compact";
  slots: () => AIChatViewSlots;
  testID: string;
}) {
  const controller = () => props.controller;
  const messages = () => controller().messages();
  const labels = () => controller().labels();
  const prefix = () => props.testID;
  const listRef = signal<ListRef | null>(null);
  const atEnd = signal(true);
  // Last scroll geometry, so a content shrink (e.g. a cleared window) can
  // re-evaluate `atEnd` without waiting for the next scroll event.
  let lastScroll: { offsetY: number; viewportHeight: number } | null = null;
  let lastContentHeight = 0;
  const nearBottom = (offsetY: number, viewportHeight: number, contentHeight: number) =>
    offsetY + viewportHeight >= contentHeight - FOLLOW_THRESHOLD;

  const jumpToLatest = () => {
    listRef()?.scrollToEnd({ animated: !reduceMotion() });
    atEnd.set(true);
  };

  const onScroll = (event: ScrollEvent) => {
    lastScroll = { offsetY: event.offset.y, viewportHeight: event.size.height };
    lastContentHeight = event.contentSize.height;
    const near = nearBottom(event.offset.y, event.size.height, event.contentSize.height);
    if (near !== atEnd()) atEnd.set(near);
  };

  const onContentSize = (event: { size: { height: number } }) => {
    const height = event.size.height;
    if (lastScroll && height < lastContentHeight) {
      const near = nearBottom(lastScroll.offsetY, lastScroll.viewportHeight, height);
      if (near !== atEnd()) atEnd.set(near);
    }
    lastContentHeight = height;
  };

  const onViewable = (info: { viewableItems: ViewToken<AIChatMessage>[]; changed: ViewToken<AIChatMessage>[] }) => {
    const items = info.viewableItems;
    if (items.length === 0) {
      controller().setAnchor(null);
      return;
    }
    const all = messages();
    const lastId = all.length > 0 ? all[all.length - 1].id : undefined;
    // At the newest edge (the last message is viewable) the anchor returns to
    // null so eviction favours the newest side; scrolled up, the viewable
    // message with the lowest index (not the first in array order) anchors
    // the window.
    const atNewest = lastId !== undefined && items.some((tokenItem) => tokenItem.key === lastId);
    const first = items.reduce((a, b) => (a.index < b.index ? a : b));
    controller().setAnchor(atNewest ? null : first.key);
  };

  const loadOlder = () => {
    const current = controller();
    if (current.hasOlder() && current.loading() === null) void current.ensureLoaded("older");
  };

  return (
    <View style={{ flex: 1, minHeight: 0, position: "relative" }}>
      <List
        testID={`${prefix()}-list`}
        style={{ flex: 1 }}
        accessibilityLabel={labels().transcript}
        role="region"
        each={messages()}
        keyExtractor={(message) => message.id}
        estimatedItemSize={96}
        initialScrollAtEnd
        alignment="bottom"
        maintainVisibleContentPosition={{ autoscrollToBottomThreshold: FOLLOW_THRESHOLD }}
        contentStyle={{ paddingHorizontal: 12, paddingVertical: 10, gap: 12 }}
        onScroll={onScroll}
        onContentSizeChange={onContentSize}
        onViewableItemsChange={onViewable}
        onLoadMoreAtStart={loadOlder}
        ref={(node) => listRef.set(node)}
        header={
          <View style={{ width: "100%", gap: 6, paddingTop: 2 }}>
            <If when={controller().hasOlder()}>
              <View style={{ flexDirection: "row", justifyContent: "center", paddingVertical: 6 }}>
                <Button
                  label={labels().loadEarlier}
                  size="sm"
                  variant="ghost"
                  loading={controller().loading() === "older"}
                  testID={`${prefix()}-load-earlier`}
                  onPress={() => {
                    void controller().ensureLoaded("older");
                  }}
                />
              </View>
            </If>
            <If when={controller().loading() === "older"}>
              <AIChatLoadingSkeleton testID={`${prefix()}-loading-older`} label={labels().loadingEarlier} />
            </If>
          </View>
        }
        empty={
          props.slots().empty ?? (
            <AIChatEmptyDefault labels={labels} testID={`${prefix()}-empty`} />
          )
        }
      >
        {(item) => (
          <View style={{ width: "100%" }}>
            <AIChatMessageSlot message={item()} renderers={props.renderers} layout={props.layout()} prefix={prefix()} />
          </View>
        )}
      </List>
      <If when={!atEnd()}>
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 12,
            alignItems: "center",
            pointerEvents: "box-none",
          }}
        >
          <Button
            testID={`${prefix()}-jump-latest`}
            label={labels().jumpToLatest}
            icon="arrow-down"
            size="sm"
            variant="secondary"
            accessibilityLabel={labels().jumpToLatest}
            onPress={jumpToLatest}
            style={{ boxShadow: `0 8px 22px -10px ${token("glass-shade")}` }}
          />
        </View>
      </If>
    </View>
  );
}

/** The static older-history placeholder: muted token bars, no animation loop
 *  (safe under reduced motion and in headless tests). */
function AIChatLoadingSkeleton(props: { testID: string; label: string }) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.label}
      accessibilityState={{ busy: true }}
      style={{ width: "100%", gap: 6, paddingHorizontal: 12, paddingVertical: 8 }}
    >
      <View style={{ height: 10, width: "58%", ...corners(5), backgroundColor: token("hover-faint") }} />
      <View style={{ height: 10, width: "82%", ...corners(5), backgroundColor: token("hover-faint") }} />
      <View style={{ height: 10, width: "36%", ...corners(5), backgroundColor: token("hover-faint") }} />
    </View>
  );
}

/** One row slot: the consumer's `renderMessage` wins, invoked once per
 *  message change through a computed accessor. */
function AIChatMessageSlot(props: {
  message: AIChatMessage;
  renderers: () => AIChatRenderers;
  layout: "full" | "compact";
  prefix: string;
}) {
  const custom = computed<JSX.Element | null>(() => {
    const render = props.renderers().renderMessage;
    return render ? render(props.message) : null;
  });
  return (
    <If
      when={custom() !== null}
      else={
        <AIChatMessageRow
          message={props.message}
          renderers={props.renderers}
          layout={props.layout}
          prefix={props.prefix}
        />
      }
    >
      {custom() ?? (
        <AIChatMessageRow
          message={props.message}
          renderers={props.renderers}
          layout={props.layout}
          prefix={props.prefix}
        />
      )}
    </If>
  );
}

function AIChatEmptyDefault(props: { labels: () => AIChatLabels; testID: string }) {
  return (
    <Empty
      testID={props.testID}
      icon="inbox"
      title={props.labels().emptyTitle}
      description={props.labels().emptyDescription}
      style={{ paddingVertical: 36 }}
    />
  );
}

// ---------------------------------------------------------------------------
// Message rows and parts
// ---------------------------------------------------------------------------

/** One message row: the parts in order, with the speaker header in `full`.
 *  `prefix` is the view's testID (default `ai-chat`), so row/part testIDs are
 *  `${prefix}-message-${id}`, `${prefix}-tool-${id}`, ... */
export function AIChatMessageRow(props: {
  message: AIChatMessage;
  renderers: () => AIChatRenderers;
  layout: "full" | "compact";
  prefix: string;
}) {
  const controller = AIChatContext();
  const message = () => props.message;
  const labels = () => controller?.labels() ?? null;
  const end = () => message().role === "user";
  const compact = () => props.layout === "compact" || end();
  const label = (key: "assistant" | "thinking" | "stopped", fallback: string) => labels()?.[key] ?? fallback;
  return (
    <Message align={end() ? "end" : "start"} testID={`${props.prefix}-message-${message().id}`}>
      <If when={!end() && !compact()}>
        <MessageAvatar name={label("assistant", "Assistant")} icon="sparkles" accessibilityLabel={label("assistant", "Assistant")} />
      </If>
      <MessageContent align={end() ? "end" : "start"}>
        <If when={!compact()}>
          <MessageHeader align="start" name={label("assistant", "Assistant")} icon="sparkles" />
        </If>
        <View style={{ gap: 8, alignItems: end() ? "flex-end" : "flex-start", width: "100%" }}>
          <Each of={message().parts} key={(part) => `${part.kind}:${part.id}`}>
            {(part) => (
              <AIChatMessagePartView
                part={part()}
                message={message()}
                renderers={props.renderers}
                compact={compact()}
                prefix={props.prefix}
              />
            )}
          </Each>
          <If when={message().role === "assistant" && message().status === "streaming" && message().parts.length === 0}>
            <Text testID={`${props.prefix}-streaming-${message().id}`} style={{ fontSize: 11.5, color: token("muted-foreground") }}>
              {label("thinking", "Responding…")}
            </Text>
          </If>
          <If when={message().status === "stopped"}>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{label("stopped", "Stopped")}</Text>
          </If>
        </View>
      </MessageContent>
    </Message>
  );
}

/** One part: the consumer's `renderMessagePart` wins, else the default. The
 *  render prop is invoked once per part change through a computed accessor. */
export function AIChatMessagePartView(props: {
  part: AIChatMessagePart;
  message: AIChatMessage;
  renderers: () => AIChatRenderers;
  compact: boolean;
  prefix: string;
}) {
  const custom = computed<JSX.Element | null>(() => {
    const render = props.renderers().renderMessagePart;
    return render ? render(props.part, props.message) : null;
  });
  return (
    <If
      when={custom() !== null}
      else={
        <AIChatMessagePartDefault
          part={props.part}
          message={props.message}
          renderers={props.renderers}
          compact={props.compact}
          prefix={props.prefix}
        />
      }
    >
      {custom() ?? (
        <AIChatMessagePartDefault
          part={props.part}
          message={props.message}
          renderers={props.renderers}
          compact={props.compact}
          prefix={props.prefix}
        />
      )}
    </If>
  );
}

/** One part's default branch. Every branch test reads `part().kind` live
 *  inside an `If`/accessor (never a captured `const kind`), and the row's
 *  `Each` key includes the kind, so a recycled cell whose part id collides
 *  with another message's part still selects the right branch: the kind
 *  selector is an accessor read at each branch test and as the `If` key. */
function AIChatMessagePartDefault(props: {
  part: AIChatMessagePart;
  message: AIChatMessage;
  renderers: () => AIChatRenderers;
  compact: boolean;
  prefix: string;
}): JSX.Element {
  const controller = AIChatContext();
  const part = () => props.part;
  const renderers = () => props.renderers();
  const labels = () => controller?.labels();
  const end = () => props.message.role === "user";
  const streaming = () => props.message.status === "streaming";
  const kind = () => part().kind;
  const prefix = () => props.prefix;
  const id = () => part().id;
  const toolOf = () => {
    const current = part();
    return current.kind === "tool" ? current : null;
  };
  const approvalOf = () => {
    const current = part();
    return current.kind === "approval" ? current : null;
  };
  const dataOf = () => {
    const current = part();
    return current.kind === "data" ? current : null;
  };
  const attachmentOf = () => {
    const current = part();
    return current.kind === "attachment" ? current.attachment : null;
  };
  const textOf = () => {
    const current = part();
    return current.kind === "text" || current.kind === "reasoning" ? current.text : "";
  };
  const noticeOf = () => {
    const current = part();
    return current.kind === "notice" ? current : null;
  };
  const noticeTone = () => {
    const value = noticeOf()?.tone ?? "info";
    return value === "error" ? "destructive" : value === "warning" ? "warning" : value === "success" ? "success" : "info";
  };
  const customAttachment = computed<JSX.Element | null>(() => {
    const render = renderers().renderAttachment;
    const current = attachmentOf();
    return render && current ? render(current) : null;
  });
  const customTool = computed<JSX.Element | null>(() => {
    const render = renderers().renderToolStep;
    const current = toolOf();
    return render && current ? render(current) : null;
  });
  const customApproval = computed<JSX.Element | null>(() => {
    const render = renderers().renderApproval;
    const current = approvalOf();
    return render && current ? render(current) : null;
  });
  const customData = computed<JSX.Element | null>(() => {
    const render = renderers().renderData;
    const current = dataOf();
    return render && current ? render(current) : null;
  });
  return (
    <>
      <If when={kind() === "text"}>
        <Bubble align={end() ? "end" : "start"}>
          <BubbleContent variant={end() ? "secondary" : "default"} align={end() ? "end" : "start"}>
            <Text style={textStyle(props.compact)}>{textOf()}</Text>
          </BubbleContent>
        </Bubble>
      </If>
      <If when={kind() === "reasoning"}>
        <Reasoning streaming={streaming()} title={labels()?.reasoning ?? "Thought process"} defaultOpen={streaming()}>
          <Text style={{ fontSize: 13, lineHeight: 21.125, color: token("foreground") }}>{textOf()}</Text>
        </Reasoning>
      </If>
      <If when={kind() === "attachment"}>
        <If
          when={customAttachment() !== null}
          else={<AIChatAttachmentCard attachment={attachmentOf()!} removeLabel={labels()?.removeAttachment} prefix={prefix()} />}
        >
          {customAttachment() ?? (
            <AIChatAttachmentCard attachment={attachmentOf()!} removeLabel={labels()?.removeAttachment} prefix={prefix()} />
          )}
        </If>
      </If>
      <If when={kind() === "tool"}>
        <If
          when={customTool() !== null}
          else={<AIChatToolDefault part={toolOf() ?? (part() as AIChatToolPart)} prefix={prefix()} />}
        >
          {customTool() ?? <AIChatToolDefault part={toolOf() ?? (part() as AIChatToolPart)} prefix={prefix()} />}
        </If>
      </If>
      <If when={kind() === "approval"}>
        <If
          when={customApproval() !== null}
          else={<AIChatApprovalDefault part={approvalOf() ?? (part() as AIChatApprovalPart)} prefix={prefix()} />}
        >
          {customApproval() ?? (
            <AIChatApprovalDefault part={approvalOf() ?? (part() as AIChatApprovalPart)} prefix={prefix()} />
          )}
        </If>
      </If>
      <If when={kind() === "data"}>
        <If
          when={customData() !== null}
          else={
            <Text testID={`${prefix()}-data-${id()}`} style={{ fontSize: 12, color: token("muted-foreground") }}>
              {dataOf()?.dataType ?? ""}
            </Text>
          }
        >
          {customData() ?? null}
        </If>
      </If>
      <If when={kind() === "notice"}>
        <Alert testID={`${prefix()}-notice-${id()}`} tone={noticeTone()} title={noticeOf()?.text ?? ""} />
      </If>
    </>
  );
}

/** The default tool step: the kit `Tool` (controlled open, reactive status,
 *  input and output) with a localised status word and input/output heads. */
function AIChatToolDefault(props: { part: AIChatToolPart; prefix: string }) {
  const controller = AIChatContext();
  const part = () => props.part;
  const labels = () => controller?.labels();
  const testID = () => `${props.prefix}-tool-${part().id}`;
  return (
    <Tool
      testID={testID()}
      title={part().label}
      status={part().status}
      input={part().input}
      output={part().output}
      inputLabel={labels()?.toolInput ?? "Input"}
      outputLabel={labels()?.toolOutput ?? "Output"}
      statusLabels={{
        running: labels()?.toolRunning ?? "Running",
        done: labels()?.toolDone ?? "Done",
        error: labels()?.toolFailed ?? "Failed",
        denied: labels()?.toolDenied ?? "Denied",
      }}
      defaultOpen={part().status === "running"}
    >
      <If when={Boolean(part().error)}>
        <OutputBlock label={labels()?.toolFailed ?? "Failed"} text={part().error ?? ""} tone="error" />
      </If>
      <If when={Boolean(part().patch)}>
        <DiffView patch={part().patch ?? ""} />
      </If>
    </Tool>
  );
}

/** The approval card: default deny is the controller's rule; the card only
 *  reflects the part's status and calls `approveTool`/`denyTool`. */
function AIChatApprovalDefault(props: { part: AIChatApprovalPart; prefix: string }) {
  const controller = AIChatContext();
  const part = () => props.part;
  const labels = () => controller?.labels();
  const status = (): ConfirmationStatus => part().status;
  const testID = () => `${props.prefix}-approval-${part().id}`;
  return (
    <Confirmation
      testID={testID()}
      title={part().title}
      description={part().description}
      status={status()}
      approveLabel={labels()?.approve ?? "Approve"}
      denyLabel={labels()?.deny ?? "Deny"}
      approvedLabel={labels()?.approved ?? "Approved"}
      deniedLabel={labels()?.denied ?? "Denied"}
      onApprove={() => controller?.approveTool(part().id)}
      onDeny={() => controller?.denyTool(part().id)}
    />
  );
}

// ---------------------------------------------------------------------------
// Composer primitive (reads the controller from context)
// ---------------------------------------------------------------------------

/** The composer slot: `slots.composer` replaces the whole default composer
 *  (bind through `useAIChat()`); otherwise the default draft/send/stop/
 *  attachment/model composer renders. `footer` stays below either form.
 *  `slots` is an accessor read inside `computed`/`If`/closures so a host can
 *  swap the slot after mount. `prefix` defaults to `ai-chat`. */
export function AIChatComposerSlot(props: {
  slots?: () => AIChatViewSlots;
  renderers?: () => AIChatRenderers;
  testID?: string;
  prefix?: string;
}) {
  const controller = AIChatContext();
  if (!controller) return null;
  const testID = () => props.testID ?? "ai-chat-composer";
  const slots = () => props.slots?.() ?? {};
  const prefix = () => props.prefix ?? "ai-chat";
  const composer = computed<JSX.Element | null>(() => slots().composer ?? null);
  const defaultComposer = (
    <AIChatComposerDefault
      controller={controller}
      slots={slots}
      renderers={props.renderers ?? (() => ({}))}
      testID={testID()}
      prefix={prefix()}
    />
  );
  return (
    <If when={composer() !== null} else={defaultComposer}>
      <View testID={testID()} style={{ gap: 6 }}>
        {composer() ?? null}
        {slots().footer}
      </View>
    </If>
  );
}

/** The default attachment chip: the kit attachment bound to `removeAttachment`.
 *  `prefix` defaults to `ai-chat` (`<prefix>-attachment-<id>`). The media
 *  square shows a host thumbnail (kit `AttachmentMedia variant="image"` + nsh
 *  `Image`, `objectFit: "cover"` filling the 28 pt square) when
 *  `attachmentThumbnailSource` returns a URI; a failed image load (`onError`)
 *  is recorded by its exact URI so the card falls back to the type icon and
 *  never keeps a broken image box (a changed URI tries again). Uploading /
 *  processing keeps the kit spinner regardless of any URI. */
export function AIChatAttachmentCard(props: {
  attachment: AIChatAttachment;
  onRemove?: (id: string) => void;
  removeLabel?: (name: string) => string;
  prefix?: string;
}) {
  const attachment = () => props.attachment;
  const prefix = () => props.prefix ?? "ai-chat";
  const source = () => attachmentThumbnailSource(attachment());
  // The URI that failed to load, keyed by the exact src. A changed URI on a
  // reused card tries again, and returning to a previously failed URI after a
  // different one also retries: an effect clears the record whenever the
  // candidate src changes, so only the current src can stay remembered.
  const failedSrc = signal<string | null>(null);
  const candidateSrc = (): string | null => {
    const current = source();
    return current.kind === "thumb" ? current.src : null;
  };
  let lastCandidate: string | null = candidateSrc();
  effect(() => {
    // Track the candidate src; moving to a different URI clears an old
    // failure, including when a card later returns to a URI that once failed.
    const next = candidateSrc();
    if (next !== lastCandidate) {
      lastCandidate = next;
      failedSrc.set(null);
    }
  });
  const thumbSrc = (): string | null => {
    const current = candidateSrc();
    return current !== null && failedSrc() !== current ? current : null;
  };
  // Record the exact URI the Image was loading when it failed, not whatever
  // the attachment holds by callback time (a late error must not mask a
  // different, working src).
  const onThumbError = (attempted: string) => {
    if (attempted) failedSrc.set(attempted);
  };
  return (
    <View
      testID={`${prefix()}-attachment-${attachment().id}`}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingLeft: 6,
        paddingRight: 2,
        paddingVertical: 2,
        ...corners(R.pill),
        backgroundColor: token("glass-control"),
        boxShadow: `inset 0 1px 0 ${token("glass-control-rim")}, inset 0 0 0 1px ${token("glass-edge")}`,
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
      }}
    >
      <AttachmentMedia
        size="xs"
        state={attachmentStatus(attachment())}
        icon={attachment().icon}
        variant={thumbSrc() !== null ? "image" : "icon"}
      >
        <If when={thumbSrc() !== null}>
          <Each of={[thumbSrc()]}>
            {(src) => (
              <Image
                testID={`${prefix()}-attachment-${attachment().id}-thumb`}
                src={src() ?? ""}
                accessible={false}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                onError={() => onThumbError(src() ?? "")}
              />
            )}
          </Each>
        </If>
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle size="xs">{attachment().name}</AttachmentTitle>
      </AttachmentContent>
      <AttachmentActions>
        <AttachmentAction
          icon="x"
          label={props.removeLabel ? props.removeLabel(attachment().name) : attachment().name}
          onPress={() => props.onRemove?.(attachment().id)}
          testID={`${prefix()}-attachment-${attachment().id}-remove`}
        />
      </AttachmentActions>
    </View>
  );
}

/** The default model selector bound to the controller. */
function AIChatModelSelectorDefault(props: { controller: AIChatController; testID: string }) {
  const controller = () => props.controller;
  const models = () => controller().models();
  return (
    <ModelSelector
      testID={props.testID}
      models={models()}
      value={controller().model()}
      onChange={(id) => controller().setModel(id)}
      label={controller().labels().model}
      compact
    />
  );
}

/** The model picker seam: `renderModelPicker` wins, else the kit selector. */
function AIChatModelPickerSlot(props: {
  controller: AIChatController;
  render?: (api: AIChatModelPickerApi) => JSX.Element;
  testID: string;
}) {
  const api: AIChatModelPickerApi = {
    models: () => props.controller.models(),
    model: () => props.controller.model(),
    setModel: (id) => props.controller.setModel(id),
    labels: () => props.controller.labels(),
    capabilities: () => props.controller.capabilities(),
    testID: props.testID,
  };
  const custom = computed<JSX.Element | null>(() => (props.render ? props.render(api) : null));
  return (
    <If
      when={custom() !== null}
      else={<AIChatModelSelectorDefault controller={props.controller} testID={props.testID} />}
    >
      {custom() ?? <AIChatModelSelectorDefault controller={props.controller} testID={props.testID} />}
    </If>
  );
}

function AIChatComposerDefault(props: {
  controller: AIChatController;
  slots: () => AIChatViewSlots;
  renderers: () => AIChatRenderers;
  testID: string;
  prefix: string;
}) {
  const controller = () => props.controller;
  const labels = () => controller().labels();
  const caps = () => controller().capabilities();
  const running = () => controller().status() === "streaming" || controller().status() === "awaiting-approval";
  const attachments = (): PromptAttachment[] => controller().attachments();
  const models = (): AIChatModel[] => controller().models();
  return (
    <View testID={props.testID} style={{ gap: 6 }}>
      <Composer
        value={controller().draft()}
        onValueChange={(value) => controller().setDraft(value)}
        onSubmit={() => controller().submit()}
        onStop={() => controller().stop()}
        running={running()}
        placeholder={labels().placeholder}
        sendLabel={labels().send}
        stopLabel={labels().stop}
        canSubmit={controller().canSubmit()}
        leading={props.slots().composerLeading}
        textareaProps={{ id: `${props.testID}-input`, accessibilityLabel: labels().messageInput }}
        above={
          <If when={caps().attachments && attachments().length > 0}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              <Each of={attachments()} key={(attachment) => attachment.id}>
                {(attachment) => (
                  <AIChatAttachmentCard
                    attachment={attachment()}
                    onRemove={(id) => controller().removeAttachment(id)}
                    removeLabel={labels().removeAttachment}
                    prefix={props.prefix}
                  />
                )}
              </Each>
            </View>
          </If>
        }
      />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 10, paddingRight: 9, flexWrap: "wrap" }}>
        <If when={caps().models && models().length > 0}>
          <AIChatModelPickerSlot
            controller={props.controller}
            render={props.renderers().renderModelPicker}
            testID={`${props.testID}-model`}
          />
        </If>
        <View style={{ flexGrow: 1 }} />
        {props.slots().composerActions}
      </View>
      {props.slots().footer}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Error primitive (reads the controller from context)
// ---------------------------------------------------------------------------

/** The error banner: message + Retry (when retryable) + Dismiss. `slot`
 * replaces the default banner as-is: the consumer's node is rendered
 * untouched (bind retry/dismiss to `useAIChat()` itself). `slot` is applied
 * through `computed`/`If`, so a host can toggle it after mount. */
export function AIChatErrorSlot(props: { slot?: () => JSX.Element | undefined; testID?: string }) {
  const controller = AIChatContext();
  if (!controller) return null;
  const slot = computed<JSX.Element | null>(() => props.slot?.() ?? null);
  const defaultError = <AIChatErrorDefault controller={controller} testID={props.testID ?? "ai-chat-error"} />;
  return <If when={slot() !== null} else={defaultError}>{slot() ?? defaultError}</If>;
}

function AIChatErrorDefault(props: { controller: AIChatController; testID: string }) {
  const controller = () => props.controller;
  const error = () => controller().error();
  const labels = () => controller().labels();
  return (
    <If when={error() !== null}>
      <View testID={props.testID} accessibilityLiveRegion="polite" style={{ width: "100%" }}>
        <Alert
          tone="destructive"
          title={labels().errorTitle}
          description={error()?.message ?? ""}
          action={
            <View style={{ flexDirection: "row", gap: 6 }}>
              <If when={Boolean(error()?.retryable)}>
                <Button
                  label={labels().retry}
                  icon="refresh-cw"
                  size="sm"
                  variant="secondary"
                  testID={`${props.testID}-retry`}
                  onPress={() => controller().retry()}
                />
              </If>
              <Button label={labels().dismiss} size="sm" variant="ghost" testID={`${props.testID}-dismiss`} onPress={() => controller().dismissError()} />
            </View>
          }
        />
      </View>
    </If>
  );
}
