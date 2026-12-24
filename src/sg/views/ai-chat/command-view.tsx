// AIChatCommandView: the second View over the same headless controller
// (`./controller.ts`). It validates the View convention — controller +
// context-reading primitives + a slot view — with a command-style, result-
// focused composition instead of the full transcript:
//
// - one single-line command input row at the top (the kit `InputGroup` in its
//   `inline` orientation + `InputGroupInput`, Enter sends, Stop while a turn
//   runs, IME composition gated through `compositionGate()`);
// - a bounded result pane below showing only the latest exchange (`user`
//   message + the assistant turn after it, normally two messages) rendered with
//   the same `AIChatMessageRow` / part primitives as `AIChatView`, so tool
//   steps, approvals (default deny), notices, data and attachment parts work
//   the same way. The full transcript and history paging stay `AIChatView`'s
//   job: this view never pages and never renders older exchanges;
// - slots: `header`, `leading`/`trailing` (input-row attachments), `result`
//   (replaces the default result pane), `empty`, `footer`, `error` (replaces
//   the default error banner) — each read through `computed`/accessors so a
//   host can swap a slot after mount;
// - renderers: `AIChatRenderers` minus `renderModelPicker` (`renderMessage`,
//   `renderMessagePart`, `renderToolStep`, `renderApproval`,
//   `renderAttachment`, `renderData`), the same seams `AIChatView` exposes.
//
// Rules kept here: tokens only via `token()`, radii/surfaces through
// materials, motion through `motion()`/`MOTION`, copy prop-driven with English
// defaults from `labels`, no i18n import, no literal hex.

import { computed, effect, Text, token, View, type JSX, type ViewStyle } from "nsh";
import { Empty, IconButton } from "../../kit/base";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerViewport,
} from "../../kit/ai";
import { compositionGate } from "../../kit/composition";
import { panel } from "../../materials";
import {
  AIChatErrorSlot,
  AIChatMessageRow,
  AIChatProvider,
  aiChatStatusText,
  useAIChat,
  type AIChatRenderers,
} from "./view";
import { createAIChat, type AIChatController, type AIChatLabels, type AIChatMessage, type AIChatOptions } from "./controller";

// ---------------------------------------------------------------------------
// Customization surface
// ---------------------------------------------------------------------------

/** The command view's renderer seams: the same renderers as `AIChatView`
 *  without `renderModelPicker` (the command row has no model picker). */
export type AIChatCommandRenderers = Omit<AIChatRenderers, "renderModelPicker">;

/** Slots around the command row and the result pane. Every slot is read
 *  through a `computed` memo (or the shared error slot accessor), so a host can
 *  swap or hide it after mount. */
export interface AIChatCommandViewSlots {
  /** Content above the command row (a title row or a toolbar). */
  header?: JSX.Element;
  /** Content before the command input (an icon or a scope label). */
  leading?: JSX.Element;
  /** Content after the command input and before Send/Stop (a hint, a picker). */
  trailing?: JSX.Element;
  /** Replaces the whole default result pane as-is. Bind the controller through
   *  `useAIChat()` (the slot renders inside the view's provider). The outer
   *  `<prefix>-result` pane keeps its surface and flex box. */
  result?: JSX.Element;
  /** Shown inside the default result pane when there is no exchange yet. */
  empty?: JSX.Element;
  /** Content below the status line (a hint, a footer note). */
  footer?: JSX.Element;
  /** Replaces the default error banner as-is; bind retry/dismiss through
   *  `useAIChat()` (the default banner binds them itself). */
  error?: JSX.Element;
}

export interface AIChatCommandViewProps extends AIChatCommandRenderers {
  /** The controller to render. The CALLER owns it and must call `release()`
   *  when it unmounts (the view does not release a passed controller). */
  controller?: AIChatController;
  /** Create and own a controller inside the view (`createAIChat(options)`);
   *  an `effect` cleanup calls `release()` on unmount. Exactly one of
   *  `controller` / `options` (or a surrounding `AIChatProvider`) is used. */
  options?: AIChatOptions;
  slots?: AIChatCommandViewSlots;
  testID?: string;
  style?: ViewStyle;
}

// ---------------------------------------------------------------------------
// Result slice: the latest exchange, bounded
// ---------------------------------------------------------------------------

/** The most messages one result pane shows: the last user command plus at
 *  most three following messages (a normal exchange is user + assistant). */
export const COMMAND_RESULT_LIMIT = 4;

/** Slice the controller's bounded window down to the latest exchange: from
 *  the last `user` message to the end, capped at `COMMAND_RESULT_LIMIT`. With
 *  no user message in the window (history-only pages, seeded assistant rows)
 *  only the newest message shows — the view never renders an older exchange
 *  and never pages history; that is `AIChatView`'s job. Pure, so tests and
 *  the contract gate can pin the bound. */
export function aiChatCommandSlice(messages: readonly AIChatMessage[]): AIChatMessage[] {
  if (messages.length === 0) return [];
  let start = -1;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === "user") {
      start = index;
      break;
    }
  }
  if (start < 0) return messages.slice(-1);
  return messages.slice(start, start + COMMAND_RESULT_LIMIT);
}

// ---------------------------------------------------------------------------
// The view
// ---------------------------------------------------------------------------

/** Renders one controller as a compact command / result surface. The body
 *  runs once; every read goes through the controller's accessors or `props.*`
 *  getters.
 *
 *  Controller ownership mirrors `AIChatView`: `controller` or a surrounding
 *  `AIChatProvider` is the caller's (the caller releases it); `options` is
 *  created once here and released in an `effect` cleanup on unmount. */
export function AIChatCommandView(props: AIChatCommandViewProps): JSX.Element {
  const parentController = useAIChat();
  const owned = props.options && !props.controller && !parentController ? createAIChat(props.options) : null;
  if (owned) {
    effect(() => () => owned.release());
  }
  const controller = () => props.controller ?? owned ?? parentController;
  const labels = () => controller()?.labels() ?? null;
  const messages = () => controller()?.messages() ?? [];
  const slots = (): AIChatCommandViewSlots => props.slots ?? {};
  const testID = () => props.testID;
  const prefix = () => testID() ?? "ai-chat-command";
  const renderers = (): AIChatRenderers => commandRenderersOf(props);
  // Slots are read through computed accessors so a host can set or clear them
  // after mount (a reactive prop getter or slot signal keeps working).
  const headerSlot = computed<JSX.Element | null>(() => slots().header ?? null);
  const resultSlot = computed<JSX.Element | null>(() => slots().result ?? null);
  const footerSlot = computed<JSX.Element | null>(() => slots().footer ?? null);
  if (!controller()) {
    return <View testID={testID()} style={{ flex: 1, minHeight: 0, ...(props.style ?? {}) }} />;
  }
  return (
    <AIChatProvider controller={controller()!}>
      <View testID={testID()} style={{ flex: 1, minHeight: 0, gap: 8, ...(props.style ?? {}) }}>
        {headerSlot()}
        <AIChatCommandInput controller={controller()!} labels={labels} slots={slots} prefix={prefix()} />
        <AIChatErrorSlot slot={() => slots().error} testID={`${prefix()}-error`} />
        <View testID={`${prefix()}-result`} style={{ ...panel(), flex: 1, minHeight: 0 }}>
          <If
            when={resultSlot() !== null}
            else={
              <AIChatCommandResultDefault
                controller={controller()!}
                labels={labels}
                renderers={renderers}
                slots={slots}
                prefix={prefix()}
              />
            }
          >
            {resultSlot() ??
              (
                <AIChatCommandResultDefault
                  controller={controller()!}
                  labels={labels}
                  renderers={renderers}
                  slots={slots}
                  prefix={prefix()}
                />
              )}
          </If>
        </View>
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
        {footerSlot()}
      </View>
    </AIChatProvider>
  );
}

function commandRenderersOf(props: AIChatCommandViewProps): AIChatCommandRenderers {
  return {
    renderMessage: props.renderMessage,
    renderMessagePart: props.renderMessagePart,
    renderToolStep: props.renderToolStep,
    renderApproval: props.renderApproval,
    renderAttachment: props.renderAttachment,
    renderData: props.renderData,
  };
}

// ---------------------------------------------------------------------------
// Command input: one single-line row, IME-gated
// ---------------------------------------------------------------------------

/** The command row: the kit inline `InputGroup` with the default field, optional
 *  leading/trailing slot attachments, and Send or Stop at the end. Enter sends
 *  through the field's submit; a submit or Send press while an IME composition
 *  is active (or in the turn it ends) is refused by `compositionGate()`. While
 *  a turn runs the Send mark swaps to Stop (`status()` streaming or awaiting
 *  approval) and calls `controller.stop()`. */
function AIChatCommandInput(props: {
  controller: AIChatController;
  labels: () => AIChatLabels | null;
  slots: () => AIChatCommandViewSlots;
  prefix: string;
}) {
  const controller = () => props.controller;
  const labels = () => props.labels();
  const running = () => controller().status() === "streaming" || controller().status() === "awaiting-approval";
  const composition = compositionGate();
  const send = (text?: string) => {
    if (composition.blocked()) return;
    const current = controller();
    if (!current.canSubmit()) return;
    current.submit(text);
  };
  const stop = () => {
    controller().stop();
  };
  const leadingSlot = computed<JSX.Element | null>(() => props.slots().leading ?? null);
  const trailingSlot = computed<JSX.Element | null>(() => props.slots().trailing ?? null);
  return (
    <InputGroup orientation="inline" testID={`${props.prefix}-input-row`}>
      <If when={leadingSlot() !== null}>
        <InputGroupAddon align="inline-start">{leadingSlot()}</InputGroupAddon>
      </If>
      <InputGroupInput
        testID={`${props.prefix}-input`}
        value={controller().draft()}
        onChange={(value) => controller().setDraft(value)}
        onSubmit={(text) => send(text)}
        onCompositionChange={composition.handler}
        placeholder={labels()?.placeholder ?? "Send a message"}
        accessibilityLabel={labels()?.messageInput ?? "Message"}
      />
      <InputGroupAddon align="inline-end">
        {trailingSlot()}
        <If when={running()}>
          <IconButton
            testID={`${props.prefix}-stop`}
            icon="square"
            accessibilityLabel={labels()?.stop ?? "Stop"}
            size="sm"
            variant="secondary"
            onPress={stop}
          />
        </If>
        <If when={!running()}>
          <IconButton
            testID={`${props.prefix}-send`}
            icon="arrow-up"
            accessibilityLabel={labels()?.send ?? "Send"}
            size="sm"
            variant="primary"
            disabled={!controller().canSubmit()}
            onPress={() => send()}
          />
        </If>
      </InputGroupAddon>
    </InputGroup>
  );
}

// ---------------------------------------------------------------------------
// Result pane: the latest exchange with the shared part primitives
// ---------------------------------------------------------------------------

/** The default result pane: the bounded latest exchange over a message
 *  scroller (auto-following the end while the reader is there), or the empty
 *  state / `slots.empty` when the slice is empty. */
function AIChatCommandResultDefault(props: {
  controller: AIChatController;
  labels: () => AIChatLabels | null;
  renderers: () => AIChatRenderers;
  slots: () => AIChatCommandViewSlots;
  prefix: string;
}) {
  const result = computed<AIChatMessage[]>(() => aiChatCommandSlice(props.controller.messages()));
  const labels = () => props.labels();
  const emptySlot = computed<JSX.Element | null>(() => props.slots().empty ?? null);
  const defaultEmpty = (
    <Empty
      testID={`${props.prefix}-empty`}
      icon="terminal"
      title={labels()?.emptyTitle ?? "No messages yet"}
      description={labels()?.emptyDescription ?? "Ask a question to start the conversation."}
      style={{ flex: 1, minHeight: 0 }}
    />
  );
  return (
    <View testID={`${props.prefix}-result-pane`} style={{ flex: 1, minHeight: 0 }}>
      <If when={result().length === 0}>
        <If when={emptySlot() !== null} else={defaultEmpty}>
          {emptySlot() ?? defaultEmpty}
        </If>
      </If>
      <If when={result().length > 0}>
        <MessageScroller testID={`${props.prefix}-result-scroller`} style={{ flex: 1, minHeight: 0 }}>
          <MessageScrollerViewport
            testID={`${props.prefix}-result-scroll`}
            accessibilityLabel={labels()?.transcript ?? "Conversation"}
          >
            <MessageScrollerContent style={{ gap: 12, paddingHorizontal: 10, paddingVertical: 8 }}>
              <Each of={result()} key={(message) => message.id}>
                {(message) => (
                  <View testID={`${props.prefix}-result-message-${message().id}`} style={{ width: "100%" }}>
                    <AIChatCommandMessageSlot
                      message={message()}
                      renderers={props.renderers}
                      prefix={props.prefix}
                    />
                  </View>
                )}
              </Each>
            </MessageScrollerContent>
          </MessageScrollerViewport>
        </MessageScroller>
      </If>
    </View>
  );
}

/** One result row: `renderMessage` wins, else the shared `AIChatMessageRow` in
 *  its compact density (rows/parts keep the same `AIChatMessageRow` /
 *  `AIChatMessagePartView` primitives, including the `renderMessagePart`,
 *  `renderToolStep`, `renderApproval`, `renderAttachment` and `renderData`
 *  seams). */
function AIChatCommandMessageSlot(props: {
  message: AIChatMessage;
  renderers: () => AIChatRenderers;
  prefix: string;
}) {
  const custom = computed<JSX.Element | null>(() => {
    const render = props.renderers().renderMessage;
    return render ? render(props.message) : null;
  });
  const fallback = (
    <AIChatMessageRow
      message={props.message}
      renderers={props.renderers}
      layout="compact"
      prefix={props.prefix}
    />
  );
  return (
    <If when={custom() !== null} else={fallback}>
      {custom() ?? fallback}
    </If>
  );
}
