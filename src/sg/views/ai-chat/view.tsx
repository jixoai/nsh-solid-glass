// The AI Chat View's minimal skeleton: context-reading primitives and the
// default composition of them. UNEXPORTED from the public barrel for this
// design spike (no Preview entry, no INTEGRATION catalog change).
//
// Layering (mirrors assistant-ui's runtime → primitives → elements):
// - the controller (`./controller.ts`) is the runtime: signals + actions +
//   transport + capabilities; it owns no rendering;
// - the context (`AIChatContext`) and the primitives here read the controller
//   from nsh `context`, so every UX wiring (draft binding, streaming → Stop,
//   pending approval → Approve/Deny, error → Retry) lives in one place and a
//   slot swap keeps the binding;
// - `AIChatView` is a default composition of those primitives, never a
//   feature-switch matrix. Customization is named slots (`header`, `empty`,
//   `composerLeading`, `composerActions`, `error`, `footer`) and render props
//   (`renderMessage`, `renderMessagePart`, `renderToolStep`, `renderApproval`,
//   `renderAttachment`, `renderData`), replacing a primitive rather than
//   forking the view.
//
// Feature visibility follows the controller's capabilities and state: tools
// render only when `capabilities.tools`; attachments only when
// `capabilities.attachments`; models only when `capabilities.models`; a
// streaming assistant shows Stop; a pending approval renders Approve/Deny.
//
// Rules kept here: tokens only via `token()`, radii through `corners()`,
// motion through `motion()`/`MOTION`, copy prop-driven with English defaults
// from `labels`.

import { computed, context as createContext, effect, type JSX, type TextStyle, type ViewStyle, Text, token, View } from "nsh";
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
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
  ModelSelector,
  Reasoning,
  type AttachmentStatus,
  type ConfirmationStatus,
  type ModelOption,
  type PromptAttachment,
} from "../../kit/ai";
import { Composer, StepGroup, type Step } from "../../kit/solid-ai";
import { createAIChat as createAIChatInternal, type AIChatApprovalPart,
  AIChatAttachment,
  AIChatController,
  AIChatDataPart,
  AIChatMessage,
  AIChatMessagePart,
  AIChatToolPart,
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

export type AIChatRenderers = {
  /** Replace the whole message row (default: `AIChatMessageRow`). */
  renderMessage?: (message: AIChatMessage) => JSX.Element;
  /** Replace one part (text, reasoning, tool, approval, data, notice, attachment). */
  renderMessagePart?: (part: AIChatMessagePart, message: AIChatMessage) => JSX.Element;
  /** Replace one tool step; defaults to the `StepGroup` default. */
  renderToolStep?: (part: AIChatToolPart) => JSX.Element;
  /** Replace the approval card; the default binds Approve/Deny to the controller. */
  renderApproval?: (part: AIChatApprovalPart) => JSX.Element;
  /** Replace one attachment chip/card. */
  renderAttachment?: (attachment: AIChatAttachment) => JSX.Element;
  /** Replace a generative `data` part. */
  renderData?: (part: AIChatDataPart) => JSX.Element;
};

export interface AIChatViewSlots {
  /** Content above the scroller (a title row or a toolbar). */
  header?: JSX.Element;
  /** Shown when the transcript is empty. */
  empty?: JSX.Element;
  /** Content before the composer input (an attach button). */
  composerLeading?: JSX.Element;
  /** Content after the composer's model pick (send options, hints). */
  composerActions?: JSX.Element;
  /** Content below the composer (a hint, a note). */
  footer?: JSX.Element;
  /** Replace the default error banner. */
  error?: JSX.Element;
}

export interface AIChatViewProps extends AIChatRenderers {
  /** The controller to render. The CALLER owns it and must call `release()`
   *  when it unmounts (the view does not release a passed controller). */
  controller?: AIChatController;
  /** Create and own a controller inside the view (`createAIChat(options)`);
   *  an `effect` cleanup calls `release()` on unmount. Exactly one of
   *  `controller` / `options` (or a surrounding `AIChatProvider`) is used. */
  options?: Parameters<typeof import("./controller").createAIChat>[0];
  /** Structural density: `compact` drops the name rows; `full` (default) shows
   *  them. Never a feature switch — capabilities still come from the controller. */
  layout?: "full" | "compact";
  slots?: AIChatViewSlots;
  testID?: string;
  style?: ViewStyle;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function textStyle(compact: boolean): TextStyle {
  return compact
    ? { fontSize: 13.5, lineHeight: 20.5, color: token("foreground") }
    : { fontSize: 14, lineHeight: 22.75, color: token("foreground") };
}

function stepStatus(status: AIChatToolPart["status"]): Step["status"] {
  return status === "running" || status === "error" ? status : "done";
}

function attachmentStatus(attachment: AIChatAttachment): AttachmentStatus {
  return attachment.status ?? "done";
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
  const owned = props.options && !props.controller && !parentController ? createOwnedController(props.options) : null;
  if (owned) {
    effect(() => () => owned.release());
  }
  const controller = () => props.controller ?? owned ?? parentController;
  const labels = () => controller()?.labels() ?? null;
  const messages = () => controller()?.messages() ?? [];
  const layout = () => props.layout ?? "full";
  const slots = () => props.slots ?? {};
  const testID = () => props.testID;
  const prefix = () => testID() ?? "ai-chat";
  const renderers = (): AIChatRenderers => renderersOf(props);
  if (!controller()) {
    return <View testID={testID()} style={{ flex: 1, minHeight: 0, ...(props.style ?? {}) }} />;
  }
  return (
    <AIChatContext.Provider value={controller()!}>
      <View
        testID={testID()}
        role="region"
        accessibilityLabel={labels()?.transcript ?? "Conversation"}
        style={{ flex: 1, minHeight: 0, gap: 10, ...(props.style ?? {}) }}
      >
        {slots().header}
        <MessageScroller style={{ flex: 1 }}>
          <MessageScrollerViewport
            testID={`${prefix()}-viewport`}
            accessibilityLabel={labels()?.transcript ?? "Conversation"}
          >
            <MessageScrollerContent>
              <If when={controller()!.hasOlder()}>
                <View style={{ flexDirection: "row", justifyContent: "center", paddingVertical: 8 }}>
                  <Button
                    label={labels()?.loadEarlier ?? "Load earlier messages"}
                    size="sm"
                    variant="ghost"
                    loading={controller()!.loading() === "older"}
                    testID={`${prefix()}-load-earlier`}
                    onPress={() => {
                      void controller()!.ensureLoaded("older");
                    }}
                  />
                </View>
              </If>
              <If
                when={messages().length === 0}
                else={
                  <Each of={messages()} key={(message) => message.id}>
                    {(message) => (
                      <MessageScrollerItem>
                        <AIChatMessageSlot message={message()} renderers={renderers} layout={layout()} />
                      </MessageScrollerItem>
                    )}
                  </Each>
                }
              >
                <If when={Boolean(slots().empty)} else={<AIChatEmptyDefault labels={() => labels()!} testID={`${prefix()}-empty`} />}>
                  {slots().empty ?? <AIChatEmptyDefault labels={() => labels()!} testID={`${prefix()}-empty`} />}
                </If>
              </If>
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton label={labels()?.jumpToLatest ?? "Jump to latest"} />
        </MessageScroller>
        <AIChatErrorSlot slot={slots().error} testID={`${prefix()}-error`} />
        <AIChatComposerSlot slots={slots()} testID={`${prefix()}-composer`} />
        <View
          testID={`${prefix()}-status`}
          accessibilityLiveRegion="polite"
          style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0 }}
        >
          <Text>{`status=${controller()!.status()} model=${controller()!.model()} messages=${messages().length}`}</Text>
        </View>
      </View>
    </AIChatContext.Provider>
  );
}

/** One row slot: the consumer's `renderMessage` wins, invoked once per
 *  message change through a computed accessor. */
function AIChatMessageSlot(props: { message: AIChatMessage; renderers: () => AIChatRenderers; layout: "full" | "compact" }) {
  const custom = computed<JSX.Element | null>(() => {
    const render = props.renderers().renderMessage;
    return render ? render(props.message) : null;
  });
  return (
    <If
      when={custom() !== null}
      else={<AIChatMessageRow message={props.message} renderers={props.renderers} layout={props.layout} />}
    >
      {custom() ?? <AIChatMessageRow message={props.message} renderers={props.renderers} layout={props.layout} />}
    </If>
  );
}

// Owned controller: created once per view mount; `effect` cleanup releases it.
function createOwnedController(options: NonNullable<AIChatViewProps["options"]>): AIChatController {
  // Imported lazily to keep the controller/view import graph acyclic at call
  // time (the view already imports controller types).
  return createAIChatInternal(options);
}

function renderersOf(props: AIChatViewProps): AIChatRenderers {
  return {
    renderMessage: props.renderMessage,
    renderMessagePart: props.renderMessagePart,
    renderToolStep: props.renderToolStep,
    renderApproval: props.renderApproval,
    renderAttachment: props.renderAttachment,
    renderData: props.renderData,
  };
}

function AIChatEmptyDefault(props: { labels: () => ReturnType<AIChatController["labels"]>; testID: string }) {
  return (
    <Empty
      testID={props.testID}
      icon="inbox"
      title={props.labels().emptyTitle}
      description={props.labels().emptyDescription}
      style={{ flex: 1 }}
    />
  );
}

// ---------------------------------------------------------------------------
// Message rows and parts
// ---------------------------------------------------------------------------

/** One message row: the parts in order, with the speaker header in `full`. */
export function AIChatMessageRow(props: {
  message: AIChatMessage;
  renderers: () => AIChatRenderers;
  layout: "full" | "compact";
}) {
  const controller = AIChatContext();
  const message = () => props.message;
  const labels = () => controller?.labels() ?? null;
  const end = () => message().role === "user";
  const compact = () => props.layout === "compact" || end();
  const label = (key: "assistant" | "you" | "thinking" | "stopped", fallback: string) => labels()?.[key] ?? fallback;
  return (
    <Message align={end() ? "end" : "start"} testID={`ai-chat-message-${message().id}`}>
      <If when={!end() && !compact()}>
        <MessageAvatar name={label("assistant", "Assistant")} icon="sparkles" accessibilityLabel={label("assistant", "Assistant")} />
      </If>
      <MessageContent align={end() ? "end" : "start"}>
        <If when={!compact()}>
          <MessageHeader align="start" name={label("assistant", "Assistant")} icon="sparkles" />
        </If>
        <View style={{ gap: 8, alignItems: end() ? "flex-end" : "flex-start", width: "100%" }}>
          <Each of={message().parts} key={(part) => part.id}>
            {(part) => (
              <AIChatMessagePartView part={part()} message={message()} renderers={props.renderers} compact={compact()} />
            )}
          </Each>
          <If when={message().role === "assistant" && message().status === "streaming" && message().parts.length === 0}>
            <Text testID={`ai-chat-streaming-${message().id}`} style={{ fontSize: 11.5, color: token("muted-foreground") }}>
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
}) {
  const custom = computed<JSX.Element | null>(() => {
    const render = props.renderers().renderMessagePart;
    return render ? render(props.part, props.message) : null;
  });
  return (
    <If
      when={custom() !== null}
      else={<AIChatMessagePartDefault part={props.part} message={props.message} renderers={props.renderers} compact={props.compact} />}
    >
      {custom() ?? <AIChatMessagePartDefault part={props.part} message={props.message} renderers={props.renderers} compact={props.compact} />}
    </If>
  );
}

function AIChatMessagePartDefault(props: {
  part: AIChatMessagePart;
  message: AIChatMessage;
  renderers: () => AIChatRenderers;
  compact: boolean;
}): JSX.Element {
  const controller = AIChatContext();
  const part = () => props.part;
  const renderers = () => props.renderers();
  const labels = () => controller?.labels();
  const end = () => props.message.role === "user";
  const streaming = () => props.message.status === "streaming";
  const kind = part().kind;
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
  const attachmentOf = () => (part().kind === "attachment" ? (part() as { attachment: AIChatAttachment }).attachment : null);
  const textOf = () => (part().kind === "text" || part().kind === "reasoning" ? (part() as { text: string }).text : "");
  if (kind === "text") {
    return (
      <Bubble align={end() ? "end" : "start"}>
        <BubbleContent variant={end() ? "secondary" : "default"} align={end() ? "end" : "start"}>
          <Text style={textStyle(props.compact)}>{textOf()}</Text>
        </BubbleContent>
      </Bubble>
    );
  }
  if (kind === "reasoning") {
    return (
      <Reasoning streaming={streaming()} title={labels()?.reasoning ?? "Thought process"} defaultOpen={streaming()}>
        <Text style={{ fontSize: 13, lineHeight: 21.125, color: token("foreground") }}>{textOf()}</Text>
      </Reasoning>
    );
  }
  if (kind === "attachment") {
    const custom = computed<JSX.Element | null>(() => {
      const render = renderers().renderAttachment;
      const current = attachmentOf();
      return render && current ? render(current) : null;
    });
    return (
      <If
        when={custom() !== null}
        else={<AIChatAttachmentCard attachment={attachmentOf()!} removeLabel={labels()?.removeAttachment} />}
      >
        {custom() ?? <AIChatAttachmentCard attachment={attachmentOf()!} removeLabel={labels()?.removeAttachment} />}
      </If>
    );
  }
  if (kind === "tool") {
    const custom = computed<JSX.Element | null>(() => {
      const render = renderers().renderToolStep;
      const current = toolOf();
      return render && current ? render(current) : null;
    });
    // StepGroup captures `defaultOpen` and its single-step branch once; a
    // keyed row remounts the group when the step's status changes so a
    // running → done transition renders the finished row (phase 2 uses the
    // controlled `Tool` instead).
    const rowKey = () => {
      const current = toolOf();
      return current ? `${current.id}:${current.status}` : "empty";
    };
    return (
      <If
        when={custom() !== null}
        else={
          <Each of={[rowKey()]} key={(key) => key}>
            {(key) => {
              const current = toolOf();
              return (
                <StepGroup
                  testID={current ? `ai-chat-tool-${current.id}` : undefined}
                  steps={
                    current
                      ? [
                          {
                            id: current.id,
                            label: current.label,
                            status: stepStatus(current.status),
                            detail: current.input,
                            output: current.output,
                            error: current.error,
                            patch: current.patch,
                          },
                        ]
                      : []
                  }
                  defaultOpen={current?.status === "running"}
                />
              );
            }}
          </Each>
        }
      >
        {custom() ?? <AIChatMessagePartDefault part={part()} message={props.message} renderers={props.renderers} compact={props.compact} />}
      </If>
    );
  }
  if (kind === "approval") {
    const custom = computed<JSX.Element | null>(() => {
      const render = renderers().renderApproval;
      const current = approvalOf();
      return render && current ? render(current) : null;
    });
    return (
      <If
        when={custom() !== null}
        else={<AIChatApprovalDefault part={approvalOf() ?? (part() as AIChatApprovalPart)} />}
      >
        {custom() ?? <AIChatApprovalDefault part={approvalOf() ?? (part() as AIChatApprovalPart)} />}
      </If>
    );
  }
  if (kind === "data") {
    const custom = computed<JSX.Element | null>(() => {
      const render = renderers().renderData;
      const current = dataOf();
      return render && current ? render(current) : null;
    });
    return (
      <If
        when={custom() !== null}
        else={
          <Text testID={`ai-chat-data-${part().id}`} style={{ fontSize: 12, color: token("muted-foreground") }}>
            {dataOf()?.dataType ?? ""}
          </Text>
        }
      >
        {custom() ?? null}
      </If>
    );
  }
  if (kind === "notice") {
    const notice = () => {
      const current = part();
      return current.kind === "notice" ? current : null;
    };
    const tone = () => {
      const current = notice();
      const value = current?.tone ?? "info";
      return value === "error" ? "destructive" : value === "warning" ? "warning" : value === "success" ? "success" : "info";
    };
    return <Alert testID={`ai-chat-notice-${part().id}`} tone={tone()} title={notice()?.text ?? ""} />;
  }
  return null;
}

/** The approval card: default deny is the controller's rule; the card only
 *  reflects the part's status and calls `approveTool`/`denyTool`. */
function AIChatApprovalDefault(props: { part: AIChatApprovalPart }) {
  const controller = AIChatContext();
  const part = () => props.part;
  const labels = () => controller?.labels();
  const status = (): ConfirmationStatus => part().status;
  return (
    <Confirmation
      testID={`ai-chat-approval-${part().id}`}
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

/** The default composer: draft, send/stop, attachments and model, all read
 *  from the controller. While a turn runs (streaming or awaiting approval) the
 *  send control is the controller's Stop. */
export function AIChatComposerSlot(props: { slots?: AIChatViewSlots; testID?: string }) {
  const controller = AIChatContext();
  if (!controller) return null;
  return <AIChatComposerDefault controller={controller} slots={props.slots} testID={props.testID ?? "ai-chat-composer"} />;
}

/** The default attachment chip: the kit attachment bound to `removeAttachment`. */
export function AIChatAttachmentCard(props: { attachment: AIChatAttachment; onRemove?: (id: string) => void; removeLabel?: (name: string) => string }) {
  const attachment = () => props.attachment;
  return (
    <View
      testID={`ai-chat-attachment-${attachment().id}`}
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
      <AttachmentMedia size="xs" state={attachmentStatus(attachment())} icon={attachment().icon} />
      <AttachmentContent>
        <AttachmentTitle size="xs">{attachment().name}</AttachmentTitle>
      </AttachmentContent>
      <AttachmentActions>
        <AttachmentAction
          icon="x"
          label={props.removeLabel ? props.removeLabel(attachment().name) : attachment().name}
          onPress={() => props.onRemove?.(attachment().id)}
          testID={`ai-chat-attachment-${attachment().id}-remove`}
        />
      </AttachmentActions>
    </View>
  );
}

function AIChatComposerDefault(props: { controller: AIChatController; slots?: AIChatViewSlots; testID: string }) {
  const controller = () => props.controller;
  const labels = () => controller().labels();
  const caps = () => controller().capabilities();
  const running = () => controller().status() === "streaming" || controller().status() === "awaiting-approval";
  const attachments = (): PromptAttachment[] => controller().attachments();
  const models = (): ModelOption[] => controller().models();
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
        leading={props.slots?.composerLeading}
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
                  />
                )}
              </Each>
            </View>
          </If>
        }
      />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 10, paddingRight: 9, flexWrap: "wrap" }}>
        <If when={caps().models && models().length > 0}>
          <ModelSelector
            testID={`${props.testID}-model`}
            models={models()}
            value={controller().model()}
            onChange={(id) => controller().setModel(id)}
            label={labels().model}
            compact
          />
        </If>
        <View style={{ flexGrow: 1 }} />
        {props.slots?.composerActions}
      </View>
      {props.slots?.footer}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Error primitive (reads the controller from context)
// ---------------------------------------------------------------------------

/** The error banner: message + Retry (when retryable) + Dismiss. `slot`
 *  replaces the default banner as-is: the consumer's node is rendered
 *  untouched (bind retry/dismiss to `useAIChat()` itself). */
export function AIChatErrorSlot(props: { slot?: JSX.Element; testID?: string }) {
  const controller = AIChatContext();
  if (!controller) return null;
  if (props.slot) return props.slot;
  return <AIChatErrorDefault controller={controller} testID={props.testID ?? "ai-chat-error"} />;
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
