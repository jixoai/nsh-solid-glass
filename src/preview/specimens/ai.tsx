// AI Elements specimens: the shadcn/ui AI Elements base and patterns built
// natively in the Solid Glass kit.

import { effect, type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { AIChatCommandView, AIChatView, createAIChat } from "../../sg/views/ai-chat";
import type { AIChatController, AIChatLabels, AIChatMessage, AIChatMessagePage, AIChatRequest, AIChatRun, AIChatTransport } from "../../sg/views/ai-chat";
import { DecisionCard } from "../../sg/kit/decision";
import type { DecisionAnswer, DecisionAnswerRecord, DecisionCardLabels, DecisionCardStatus, DecisionOption, DecisionQuestion } from "../../sg/kit/decision";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
  Bubble,
  BubbleContent,
  BubbleGroup,
  BubbleReactions,
  ChainOfThought,
  Chat,
  Checkpoint,
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockTitle,
  Confirmation,
  Context,
  FileTree,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InlineCitation,
  Marker,
  MarkerContent,
  MarkerIcon,
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
  ModelSelector,
  Plan,
  PromptInput,
  Queue,
  Reasoning,
  Sources,
  StackTrace,
  Subagent,
  Suggestion,
  Task,
  Terminal,
  TestResults,
  Tool,
  Trace,
  type ConfirmationStatus,
  type PromptAttachment,
  type ToolStatus,
} from "../../sg/kit/ai";
import {
  AgentPanel,
  AskCard,
  Composer,
  ComposerFooter,
  ComposerFooterEnd,
  ComposerPick,
  ContextRing,
  DiffStats,
  DiffView,
  DotLoader,
  OutputBlock,
  PanelRow,
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  RollingNumber,
  StatusGlyph,
  StepGroup,
  StepList,
  StepRow,
  Tag,
  TaskNotice,
  TurnStatus,
  type Step,
} from "../../sg/kit/solid-ai";
import { Btn } from "../../sg/ui";
import { toneInk } from "../../sg/materials";
import { Icon } from "../../sg/Icon";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

const EXAMPLE_URL = "https://docs.example.test/glass-edge";

function BubbleSpecimen(): JSX.Element {
  const helpful = signal(2);
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Bubble align="start" testID="preview-bubble">
        <BubbleContent variant="default" align="start" testID="preview-bubble-content">
          <Text style={{ fontSize: 14, lineHeight: 22.75, color: token("foreground") }}>{t("catalog.spec.ai.reply")}</Text>
        </BubbleContent>
        <BubbleReactions
          testID="preview-bubble-reactions"
          reactions={[
            { id: "up", label: t("catalog.spec.ai.helpful"), count: helpful(), active: true },
            { id: "down", label: t("catalog.spec.ai.notQuite"), count: 0 },
          ]}
          onToggle={(id) => helpful.set(id === "up" ? helpful() + 1 : helpful())}
        />
      </Bubble>
      <Bubble align="end" testID="preview-bubble-follow-up">
        <BubbleContent variant="secondary" align="end">
          <Text style={{ fontSize: 14, lineHeight: 22.75, color: token("foreground") }}>{t("catalog.spec.ai.followUp")}</Text>
        </BubbleContent>
      </Bubble>
      <View testID="preview-bubble-note">
        <LiveNote text={t("catalog.spec.ai.suggestionTitle")} />
      </View>
    </View>
  );
}

function MessageSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 12, width: "100%" }}>
      <Message align="start">
        <MessageAvatar name={t("catalog.spec.ai.assistantName")} icon="sparkles" />
        <MessageContent align="start">
          <MessageHeader name={t("catalog.spec.ai.assistantName")} detail={t("catalog.spec.ai.edited")} icon="sparkles" />
          <Bubble align="start">
            <BubbleContent variant="default">
              <Text style={{ fontSize: 14, lineHeight: 22.75, color: token("foreground") }}>{t("catalog.spec.ai.reply")}</Text>
            </BubbleContent>
          </Bubble>
          <MessageFooter>
            <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("catalog.spec.ai.edited")}</Text>
          </MessageFooter>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageAvatar name={t("catalog.spec.ai.userName")} />
        <MessageContent align="end">
          <MessageHeader name={t("catalog.spec.ai.userName")} detail={t("catalog.spec.ai.edited")} align="end" />
          <Bubble align="end">
            <BubbleContent variant="secondary" align="end">
              <Text style={{ fontSize: 14, lineHeight: 22.75, color: token("foreground") }}>{t("catalog.spec.ai.userMessage")}</Text>
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </View>
  );
}

const VIRTUAL_SCROLLER_ROWS = 240;

function VirtualMessageScrollerSpecimen(): JSX.Element {
  const viewable = signal(0);
  const rows = Array.from({ length: VIRTUAL_SCROLLER_ROWS }, (_, index) => ({
    id: `v${index + 1}`,
    text: t("catalog.spec.ai.virtualRow", { value: String(index + 1) }),
  }));
  return (
    <View style={{ gap: 8, width: "100%" }}>
      <View style={{ height: 230, width: "100%" }}>
        <MessageScroller
          testID="preview-ai-scroller"
          accessibilityLabel={t("catalog.spec.ai.chatLabel")}
          items={rows}
          keyExtractor={(row) => row.id}
          estimatedItemSize={36}
          contentStyle={{ gap: 24 }}
          header={
            <Text testID="preview-ai-scroller-header" style={{ fontSize: 11, color: token("muted-foreground") }}>
              {t("catalog.spec.ai.virtualHeader")}
            </Text>
          }
          footer={
            <Text testID="preview-ai-scroller-footer" style={{ fontSize: 11, color: token("muted-foreground") }}>
              {t("catalog.spec.ai.virtualFooter")}
            </Text>
          }
          onViewableItemsChange={(info) => viewable.set(info.viewableItems.length)}
          renderItem={(item) => (
            <MessageScrollerItem>
              <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("foreground") }}>{item().text}</Text>
            </MessageScrollerItem>
          )}
        >
          <MessageScrollerButton label={t("catalog.spec.ai.jumpLatest")} />
        </MessageScroller>
      </View>
      <LiveNote text={t("catalog.spec.ai.scrollerVisible", { value: String(viewable()) })} />
    </View>
  );
}

function MessageScrollerSpecimen(props: PreviewRendererProps): JSX.Element {
  if (props.variantId === "virtual") return <VirtualMessageScrollerSpecimen />;
  const rows = [0, 1, 2, 3, 4, 5];
  return (
    <View style={{ height: 230, width: "100%" }}>
      <MessageScroller testID="preview-ai-scroller">
        <MessageScrollerViewport testID="preview-ai-viewport" accessibilityLabel={t("catalog.spec.ai.chatLabel")}>
          <MessageScrollerContent>
            <Marker label={t("catalog.spec.ai.markerEarlier")} />
            <Each of={rows}>
              {(index) => (
                <MessageScrollerItem>
                  <Message align={index() % 2 === 0 ? "start" : "end"}>
                    <MessageContent align={index() % 2 === 0 ? "start" : "end"}>
                      <Bubble align={index() % 2 === 0 ? "start" : "end"}>
                        <BubbleContent variant={index() % 2 === 0 ? "default" : "secondary"} align={index() % 2 === 0 ? "start" : "end"}>
                          <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("foreground") }}>
                            {index() % 2 === 0 ? t("catalog.spec.ai.reply") : t("catalog.spec.ai.userMessage")}
                          </Text>
                        </BubbleContent>
                      </Bubble>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              )}
            </Each>
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton label={t("catalog.spec.ai.jumpLatest")} />
      </MessageScroller>
    </View>
  );
}

function AttachmentSpecimen(props: PreviewRendererProps): JSX.Element {
  const failed = props.state === "error";
  const status = failed ? "error" : "done";
  return (
    <View style={{ gap: 8, alignItems: "flex-start" }}>
      <Attachment status={status} style={{ width: 300 }}>
        <AttachmentMedia icon="file-text" status={status} />
        <AttachmentContent>
          <AttachmentTitle>{t("catalog.spec.ai.attachmentName")}</AttachmentTitle>
          <AttachmentDescription state={status}>{failed ? t("catalog.spec.ai.attachmentError") : t("catalog.spec.ai.attachmentDetail")}</AttachmentDescription>
        </AttachmentContent>
        <AttachmentActions>
          <AttachmentAction icon="download" label={t("catalog.spec.ai.attachmentDownload")} />
          <AttachmentAction icon="x" label={t("catalog.spec.ai.attachmentRemove")} />
        </AttachmentActions>
      </Attachment>
      <LiveNote text={failed ? t("catalog.spec.ai.attachmentErrorNote") : t("catalog.spec.ai.attachmentDone")} />
    </View>
  );
}

function InputGroupSpecimen(props: PreviewRendererProps): JSX.Element {
  const value = signal("");
  const inline = props.variantId === "singleLine";
  const disabled = props.state === "disabled";
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <If
        when={inline}
        else={
          <InputGroup disabled={disabled} testID={props.variantId === "stacked" ? "preview-input-group-stacked" : "preview-input-group"}>
            <InputGroupAddon align="block-start">
              <InputGroupText>{t("catalog.spec.ai.inputLabel")}</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              value={value()}
              onChange={(next) => value.set(next)}
              placeholder={t("catalog.spec.ai.inputPlaceholder")}
              accessibilityLabel={t("catalog.spec.ai.inputLabel")}
              disabled={disabled}
            />
            <InputGroupAddon align="block-end">
              <InputGroupButton icon="search" label={t("catalog.spec.ai.inputSearch")} disabled={disabled} />
              <View style={{ flex: 1 }} />
              <InputGroupText>{t("catalog.spec.ai.inputCounter")}</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        }
      >
        <InputGroup orientation="inline" disabled={disabled} testID="preview-input-group-inline">
          <InputGroupAddon align="inline-start">
            <InputGroupText>{t("catalog.spec.ai.inputProtocol")}</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            value={value()}
            onChange={(next) => value.set(next)}
            placeholder={t("catalog.spec.ai.inputHostPlaceholder")}
            accessibilityLabel={t("catalog.spec.ai.inputHostLabel")}
            disabled={disabled}
            testID="preview-input-group-inline-field"
          />
          <InputGroupAddon align="inline-end">
            <InputGroupText>{t("catalog.spec.ai.inputCounter")}</InputGroupText>
            <InputGroupButton icon="search" label={t("catalog.spec.ai.inputSearch")} disabled={disabled} />
          </InputGroupAddon>
        </InputGroup>
      </If>
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : value() || (inline ? t("catalog.spec.ai.inputHostLabel") : t("catalog.spec.ai.inputPlaceholder"))} />
    </View>
  );
}

function CodeBlockSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 8, width: "100%" }}>
      <CodeBlock lines={[t("catalog.spec.ai.codeLineOne"), t("catalog.spec.ai.codeLineTwo")]} showLineNumbers>
        <CodeBlockHeader>
          <CodeBlockTitle language="ts">{t("catalog.spec.ai.codeTitle")}</CodeBlockTitle>
          <CodeBlockActions>
            <CodeBlockCopyButton label={t("catalog.spec.ai.codeCopy")} copiedLabel={t("catalog.spec.ai.codeCopied")} />
          </CodeBlockActions>
        </CodeBlockHeader>
        <CodeBlockContent />
        <CodeBlockFooter>
          <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("catalog.spec.ai.codeFooter")}</Text>
        </CodeBlockFooter>
      </CodeBlock>
      <LiveNote text={t("catalog.spec.ai.codeCopy")} />
    </View>
  );
}

function TraceSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 8, width: "100%" }}>
      <Trace title={t("catalog.spec.ai.traceTitle")} description={t("catalog.spec.ai.traceDescription")} status="success" defaultOpen>
        <View style={{ paddingHorizontal: 10, paddingBottom: 9 }}>
          <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{t("catalog.spec.ai.traceBody")}</Text>
        </View>
      </Trace>
    </View>
  );
}

function MarkerSpecimen(): JSX.Element {
  return <Marker label={t("catalog.spec.ai.markerEarlier")} icon="clock" variant="default" />;
}

function ReasoningSpecimen(): JSX.Element {
  const streaming = signal(true);
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <Reasoning
        streaming={streaming()}
        duration={4200}
        title={t("catalog.spec.ai.reasoningTitle")}
        streamingDescription={t("ai.reasoningStreamingDescription")}
        streamingStatusLabel={t("ai.reasoningStatusStreaming")}
        durationLabel={streaming() ? undefined : t("catalog.spec.ai.reasoningDone")}
      >
        <View style={{ paddingHorizontal: 10, paddingBottom: 9 }}>
          <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{t("catalog.spec.ai.reasoning")}</Text>
        </View>
      </Reasoning>
      <Btn label={t("catalog.spec.ai.reasoningTitle")} kind="secondary" size="sm" onPress={() => streaming.set(!streaming())} />
    </View>
  );
}

function ToolSpecimen(): JSX.Element {
  const status = signal<ToolStatus>("running");
  const next = (): ToolStatus => (status() === "running" ? "done" : status() === "done" ? "error" : status() === "error" ? "denied" : "running");
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <Tool
        title={t("catalog.spec.ai.toolTitle")}
        status={status()}
        input={t("catalog.spec.ai.toolInput")}
        output={t("catalog.spec.ai.toolOutput")}
        inputLabel={t("catalog.spec.ai.toolInputLabel")}
        outputLabel={t("catalog.spec.ai.toolOutputLabel")}
        copyLabel={t("catalog.spec.ai.codeCopy")}
        copiedLabel={t("catalog.spec.ai.codeCopied")}
        statusLabels={{ running: t("ai.toolRunning"), done: t("ai.toolDone"), error: t("ai.statusError"), denied: t("ai.statusDenied") }}
        defaultOpen
      />
      <Btn label={t("catalog.spec.ai.toolTitle")} kind="secondary" size="sm" onPress={() => status.set(next())} />
    </View>
  );
}

function ChainOfThoughtSpecimen(): JSX.Element {
  return (
    <ChainOfThought
      title={t("catalog.spec.ai.cotTitle")}
      progressLabel={(done, total) => t("ai.stepsCount", { done, total })}
      defaultOpen
      steps={[
        { id: "c1", title: t("catalog.spec.ai.cotStep1"), detail: t("catalog.spec.ai.cotStep1Detail"), status: "success" },
        { id: "c2", title: t("catalog.spec.ai.cotStep2"), detail: t("catalog.spec.ai.cotStep2Detail"), status: "success" },
        { id: "c3", title: t("catalog.spec.ai.cotStep3"), status: "running" },
      ]}
    />
  );
}

function PlanSpecimen(): JSX.Element {
  return (
    <Plan
      title={t("catalog.spec.ai.planTitle")}
      progressLabel={(done, total) => t("ai.stepsCount", { done, total })}
      steps={[
        { id: "p1", title: t("catalog.spec.ai.stepRead"), status: "done" },
        { id: "p2", title: t("catalog.spec.ai.stepMap"), status: "running" },
        { id: "p3", title: t("catalog.spec.ai.stepWrite"), status: "pending" },
        { id: "p4", title: t("catalog.spec.ai.stepBuild"), status: "pending" },
      ]}
    />
  );
}

function TaskSpecimen(): JSX.Element {
  return (
    <Task
      title={t("catalog.spec.ai.planTitle")}
      description={t("catalog.spec.ai.cotStep1Detail")}
      status="running"
      items={[
        { id: "t1", title: t("catalog.spec.ai.stepRead"), status: "done" },
        { id: "t2", title: t("catalog.spec.ai.stepMap"), status: "running" },
        { id: "t3", title: t("catalog.spec.ai.stepWrite"), status: "pending" },
      ]}
    />
  );
}

function QueueSpecimen(): JSX.Element {
  return (
    <Queue
      title={t("catalog.spec.ai.queueTitle")}
      progressLabel={(done, total) => t("ai.queueProgress", { done, total })}
      items={[
        { id: "q1", title: t("catalog.spec.ai.queueIndex"), status: "done" },
        { id: "q2", title: t("catalog.spec.ai.queueTests"), status: "running", detail: t("catalog.spec.ai.queueDetail") },
        { id: "q3", title: t("catalog.spec.ai.queueBuild"), status: "pending" },
      ]}
    />
  );
}

function SourcesSpecimen(): JSX.Element {
  const opened = signal("none");
  return (
    <View style={{ gap: 8, width: "100%" }}>
      <Sources
        title={t("catalog.spec.ai.citationLabel")}
        defaultExpanded="s1"
        onOpen={(source) => opened.set(source.title)}
        sources={[
          { id: "s1", title: t("catalog.spec.ai.sourceOne"), url: EXAMPLE_URL, snippet: t("catalog.spec.ai.sourceOneSnippet"), icon: "layers" },
          { id: "s2", title: t("catalog.spec.ai.sourceTwo"), url: EXAMPLE_URL, snippet: t("catalog.spec.ai.sourceTwoSnippet"), icon: "palette" },
        ]}
      />
      <LiveNote text={opened()} />
    </View>
  );
}

function InlineCitationSpecimen(): JSX.Element {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
      <Text style={{ fontSize: 14, lineHeight: 22.75, color: token("foreground") }}>{t("catalog.spec.ai.reply")}</Text>
      <InlineCitation
        index={1}
        source={{ id: "s1", title: t("catalog.spec.ai.sourceOne"), url: EXAMPLE_URL, snippet: t("catalog.spec.ai.sourceOneSnippet") }}
        label={t("catalog.spec.ai.citation")}
      />
    </View>
  );
}

function ContextSpecimen(): JSX.Element {
  return (
    <Context
      used={4200}
      total={8192}
      label={t("catalog.spec.ai.contextLabel")}
      usageLabel={(used, total) => t("ai.contextTokens", { used, total })}
      breakdown={[
        { label: t("catalog.spec.ai.contextConversation"), value: 3200 },
        { label: t("catalog.spec.ai.contextAttachments"), value: 600 },
        { label: t("catalog.spec.ai.contextSystem"), value: 400 },
      ]}
    />
  );
}

function ConfirmationSpecimen(): JSX.Element {
  const status = signal<ConfirmationStatus>("pending");
  const statusLabel = () => (status() === "approved" ? t("catalog.spec.ai.approved") : status() === "denied" ? t("catalog.spec.ai.denied") : t("catalog.spec.ai.pending"));
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <Confirmation
        title={t("catalog.spec.ai.confirmTitle")}
        description={t("catalog.spec.ai.confirmBody")}
        status={status()}
        approveLabel={t("catalog.spec.ai.approve")}
        denyLabel={t("catalog.spec.ai.deny")}
        approvedLabel={t("catalog.spec.ai.approved")}
        deniedLabel={t("catalog.spec.ai.denied")}
        onStatusChange={(next) => status.set(next)}
      />
      <LiveNote text={t("catalog.spec.ai.decision", { value: statusLabel() })} />
    </View>
  );
}

function ModelSelectorSpecimen(props: PreviewRendererProps): JSX.Element {
  const picked = signal("nova-pro");
  const effort = signal("high");
  const open = signal(false);
  const models = [
    { id: "nova-pro", title: t("catalog.spec.ai.modelPro"), detail: t("catalog.spec.ai.modelProDetail"), icon: "sparkles" as const },
    { id: "nova-fast", title: t("catalog.spec.ai.modelFast"), detail: t("catalog.spec.ai.modelFastDetail"), icon: "activity" as const },
    { id: "nova-mini", title: t("catalog.spec.ai.modelMini"), detail: t("catalog.spec.ai.modelMiniDetail"), icon: "atom" as const },
  ];
  const note = `${picked()} · ${t("catalog.spec.ai.effortLabel")}: ${effort() === "high" ? t("catalog.spec.ai.effortHigh") : t("catalog.spec.ai.effortLow")}`;
  if (props.variantId === "slots") {
    return (
      <View style={{ gap: 8, alignItems: "flex-start" }}>
        <ModelSelector
          testID="preview-model-slots"
          models={models}
          value={picked()}
          onChange={(id) => picked.set(id)}
          effort={effort()}
          onEffortChange={(next) => effort.set(next)}
          efforts={["high", "low"]}
          label={t("catalog.spec.ai.modelLabel")}
          modelLabel={t("catalog.spec.ai.modelLabel")}
          effortLabel={t("catalog.spec.ai.effortLabel")}
          effortLabels={{ high: t("catalog.spec.ai.effortHigh"), low: t("catalog.spec.ai.effortLow") }}
          open={open()}
          onOpenChange={(next) => open.set(next)}
          slots={{
            header: (
              <Text style={{ fontSize: 10.5, fontWeight: "600", color: token("muted-foreground") }}>{t("catalog.spec.ai.modelScope")}</Text>
            ),
            note: (
              <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("catalog.spec.ai.modelRegistryNote")}</Text>
            ),
            footer: (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingTop: 4 }}>
                <Text style={{ flex: 1, fontSize: 10.5, color: token("muted-foreground") }}>{t("catalog.spec.ai.modelFooterFacts")}</Text>
                <Btn
                  label={t("catalog.spec.ai.modelReset")}
                  size="sm"
                  onPress={() => {
                    picked.set("nova-pro");
                    effort.set("high");
                  }}
                />
              </View>
            ),
          }}
        />
        <LiveNote text={note} />
      </View>
    );
  }
  if (props.variantId === "custom") {
    return (
      <View style={{ gap: 8, alignItems: "flex-start" }}>
        <ModelSelector
          testID="preview-model-custom"
          models={models}
          value={picked()}
          onChange={(id) => picked.set(id)}
          effort={effort()}
          onEffortChange={(next) => effort.set(next)}
          efforts={["high", "low"]}
          label={t("catalog.spec.ai.modelLabel")}
          modelLabel={t("catalog.spec.ai.modelLabel")}
          effortLabel={t("catalog.spec.ai.effortLabel")}
          effortLabels={{ high: t("catalog.spec.ai.effortHigh"), low: t("catalog.spec.ai.effortLow") }}
          renderOption={(option, state) => (
            <View style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Icon name={option.icon ?? "sparkles"} size={13} tint={token("muted-foreground")} />
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <Text style={{ fontSize: 11.5, fontWeight: "500", color: token("popover-foreground") }}>{option.title}</Text>
                <Text style={{ fontSize: 10, color: token("muted-foreground") }}>
                  {state.selected() ? t("catalog.spec.ai.modelCurrent") : (option.detail ?? "")}
                </Text>
              </View>
              <If when={state.selected()}>
                <Text style={{ fontSize: 9.5, fontWeight: "600", color: token("muted-foreground") }}>{t("catalog.spec.ai.modelSelectedTag")}</Text>
              </If>
            </View>
          )}
        />
        <LiveNote text={note} />
      </View>
    );
  }
  return (
    <View style={{ gap: 8, alignItems: "flex-start" }}>
      <ModelSelector
        models={models}
        value={picked()}
        onChange={(id) => picked.set(id)}
        effort={effort()}
        onEffortChange={(next) => effort.set(next)}
        efforts={["high", "low"]}
        label={t("catalog.spec.ai.modelLabel")}
        modelLabel={t("catalog.spec.ai.modelLabel")}
        effortLabel={t("catalog.spec.ai.effortLabel")}
        effortLabels={{ high: t("catalog.spec.ai.effortHigh"), low: t("catalog.spec.ai.effortLow") }}
      />
      <LiveNote text={note} />
    </View>
  );
}

function CheckpointSpecimen(): JSX.Element {
  const restored = signal(false);
  return (
    <View style={{ gap: 8, width: "100%" }}>
      <Checkpoint
        title={t("catalog.spec.ai.checkpointTitle")}
        description={t("catalog.spec.ai.checkpointBody")}
        time={t("catalog.spec.ai.checkpointTime")}
        status={restored() ? "restored" : "ready"}
        restoreLabel={t("catalog.spec.ai.restore")}
        restoredLabel={t("catalog.spec.ai.restored")}
        onRestore={() => restored.set(true)}
      />
      <LiveNote text={restored() ? t("catalog.spec.ai.restored") : t("catalog.spec.ai.ready")} />
    </View>
  );
}

function SuggestionSpecimen(props: PreviewRendererProps): JSX.Element {
  const selected = signal("");
  if (props.variantId === "rows") {
    return (
      <View style={{ gap: 8, width: "100%" }}>
        <Suggestion
          title={t("catalog.spec.ai.suggestionRowTitle")}
          layout="rows"
          rowMinHeight={56}
          suggestions={[
            { id: "row-one", label: t("catalog.spec.ai.suggestionRowOne"), icon: "list", description: t("catalog.spec.ai.suggestionRowOneDetail") },
            { id: "row-two", label: t("catalog.spec.ai.suggestionRowTwo") },
          ]}
          onSelect={(option) => selected.set(option.label)}
        />
        <LiveNote text={selected() ? t("catalog.spec.ai.selectedSuggestion", { value: selected() }) : t("catalog.spec.ai.suggestionRowTitle")} />
      </View>
    );
  }
  return (
    <View style={{ gap: 8, width: "100%" }}>
      <Suggestion
        title={t("catalog.spec.ai.suggestionTitle")}
        suggestions={[t("catalog.spec.ai.suggestionOne"), t("catalog.spec.ai.suggestionTwo"), t("catalog.spec.ai.suggestionThree")]}
        onSelect={(option) => selected.set(option.label)}
      />
      <LiveNote text={selected() ? t("catalog.spec.ai.selectedSuggestion", { value: selected() }) : t("catalog.spec.ai.suggestionTitle")} />
    </View>
  );
}

function StackTraceSpecimen(): JSX.Element {
  return (
    <StackTrace
      title={t("catalog.spec.ai.stackTitle")}
      framesLabel={(count) => t("ai.stackFrames", { count })}
      defaultOpen
      frames={[
        { file: "src/sg/kit/ai.tsx", line: 410, column: 9, functionName: "PromptInput", code: t("catalog.spec.ai.stackFrameCode"), current: true },
        { file: "src/sg/kit/overlays.tsx", line: 198, functionName: "Popover" },
        { file: "src/sg/materials.ts", line: 33, functionName: "pane" },
      ]}
    />
  );
}

function SubagentSpecimen(): JSX.Element {
  return (
    <Subagent
      name={t("catalog.spec.ai.subagentName")}
      description={t("catalog.spec.ai.subagentBody")}
      status="running"
      statusLabels={{ running: t("ai.toolRunning"), done: t("ai.toolDone"), error: t("ai.statusError"), denied: t("ai.statusDenied") }}
      defaultOpen
      steps={[
        { id: "sa1", title: t("catalog.spec.ai.subagentStepOne"), status: "success" },
        { id: "sa2", title: t("catalog.spec.ai.subagentStepTwo"), status: "running" },
      ]}
    />
  );
}

function TerminalSpecimen(): JSX.Element {
  return (
    <Terminal
      title={t("catalog.spec.ai.terminalTitle")}
      status="done"
      statusLabels={{ running: t("ai.toolRunning"), done: t("ai.toolDone"), error: t("ai.terminalFailed"), idle: t("ai.terminalIdle") }}
      lines={[
        { id: "l1", kind: "command", text: t("catalog.spec.ai.terminalCommand") },
        { id: "l2", kind: "output", text: t("catalog.spec.ai.terminalOutput") },
        { id: "l3", kind: "success", text: t("catalog.spec.ai.terminalDone") },
      ]}
    />
  );
}

function TestResultsSpecimen(): JSX.Element {
  return (
    <TestResults
      title={t("catalog.spec.ai.testsTitle")}
      summaryLabel={(passed, failed, skipped) => t("ai.testsSummary", { passed, failed, skipped })}
      passedLabel={t("ai.testsPassed")}
      failedLabel={t("ai.testsFailed")}
      defaultOpen
      results={[
        { id: "r1", name: t("catalog.spec.ai.testPass"), status: "passed", duration: 12 },
        { id: "r2", name: t("catalog.spec.ai.testFail"), status: "failed", duration: 31, message: t("catalog.spec.ai.testFailure") },
        { id: "r3", name: t("catalog.spec.ai.testSkip"), status: "skipped" },
      ]}
    />
  );
}

function FileTreeSpecimen(): JSX.Element {
  const selected = signal<string | null>(null);
  return (
    <View style={{ gap: 8, width: "100%" }}>
      <FileTree
        title={t("catalog.spec.ai.fileTreeTitle")}
        selected={selected()}
        onSelect={(file) => selected.set(file.path)}
        files={[
          { path: "src/sg/kit/ai.tsx", status: "added" },
          { path: "src/sg/kit/ai.test.tsx", status: "added" },
          { path: "src/sg/index.ts", status: "modified" },
          { path: "src/pages/old.tsx", status: "deleted" },
          { path: "src/pages/settings.tsx", status: "renamed" },
        ]}
      />
      <LiveNote text={selected() ?? t("catalog.spec.ai.fileNone")} />
    </View>
  );
}

function PromptInputSpecimen(props: PreviewRendererProps): JSX.Element {
  const text = signal("");
  const sent = signal("");
  const stopped = signal(false);
  const attachments = signal<PromptAttachment[]>([{ id: "a1", name: t("catalog.spec.ai.promptAttachment"), detail: t("catalog.spec.ai.promptAttachmentDetail"), icon: "file-text" }]);
  const disabled = props.state === "disabled";
  const loading = props.state === "loading";
  const note = () =>
    disabled
      ? t("catalog.spec.common.disabled")
      : loading
        ? stopped()
          ? t("catalog.spec.ai.promptStopped")
          : t("catalog.spec.ai.promptLoading")
        : sent()
          ? t("catalog.spec.ai.promptSent", { value: sent() })
          : t("catalog.spec.ai.promptHint");
  return (
    <View style={{ gap: 8, width: "100%" }}>
      <PromptInput
        testID="preview-prompt-input"
        inputTestID="preview-prompt-input-field"
        value={text()}
        onChange={text.set}
        onSubmit={(payload) => {
          sent.set(payload.text);
          text.set("");
        }}
        onStop={() => stopped.set(true)}
        disabled={disabled}
        loading={loading}
        attachments={disabled ? [] : attachments()}
        onRemoveAttachment={() => attachments.set([])}
        placeholder={t("catalog.spec.ai.promptPlaceholder")}
        submitLabel={t("catalog.spec.ai.promptSubmit")}
        stopLabel={t("catalog.spec.ai.promptStop")}
        removeAttachmentLabel={(name) => t("ai.removeAttachment", { name })}
        hint={t("catalog.spec.ai.promptHint")}
        accessibilityLabel={t("catalog.spec.ai.promptPlaceholder")}
      />
      <LiveNote text={note()} />
    </View>
  );
}

function ChatSpecimen(): JSX.Element {
  return (
    <View style={{ height: 290, width: "100%" }}>
      <Chat
        accessibilityLabel={t("catalog.spec.ai.chatLabel")}
        conversationLabel={t("catalog.spec.ai.chatLabel")}
        jumpLabel={t("catalog.spec.ai.jumpLatest")}
        composer={<PromptInput placeholder={t("catalog.spec.ai.promptPlaceholder")} submitLabel={t("catalog.spec.ai.promptSubmit")} accessibilityLabel={t("catalog.spec.ai.promptPlaceholder")} />}
      >
        <Message align="start">
          <MessageAvatar name={t("catalog.spec.ai.assistantName")} icon="sparkles" />
          <MessageContent align="start">
            <MessageHeader name={t("catalog.spec.ai.assistantName")} detail={t("catalog.spec.ai.edited")} icon="sparkles" />
            <Bubble align="start">
              <BubbleContent variant="default">
                <Text style={{ fontSize: 14, lineHeight: 22.75, color: token("foreground") }}>{t("catalog.spec.ai.reply")}</Text>
              </BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
        <Message align="end">
          <MessageContent align="end">
            <Bubble align="end">
              <BubbleContent variant="secondary" align="end">
                <Text style={{ fontSize: 14, lineHeight: 22.75, color: token("foreground") }}>{t("catalog.spec.ai.userMessage")}</Text>
              </BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
      </Chat>
    </View>
  );
}

function ComposerSpecimen(props: PreviewRendererProps): JSX.Element {
  const loading = props.state === "loading";
  const text = signal(loading ? "" : t("catalog.spec.ai.followUp"));
  const sent = signal("");
  const stopped = signal(false);
  const model = signal("balanced");
  return (
    <View style={{ gap: 8, width: "100%" }}>
      <Composer
        value={text()}
        onValueChange={text.set}
        onSubmit={(value) => {
          sent.set(value);
          text.set("");
        }}
        onStop={() => stopped.set(true)}
        running={loading}
        placeholder={t("catalog.spec.ai.composerPlaceholder")}
        sendLabel={t("catalog.spec.ai.composerSend")}
        stopLabel={t("catalog.spec.ai.composerStop")}
        tags={<Tag icon="file-text">{t("catalog.spec.ai.composerTag")}</Tag>}
      />
      <ComposerFooter>
        <ComposerPick
          label={t("catalog.spec.ai.composerMode")}
          value={model()}
          options={[
            { value: "balanced", label: t("catalog.spec.ai.composerBalanced"), hint: t("catalog.spec.ai.composerHint") },
            { value: "fast", label: t("catalog.spec.ai.composerFast") },
          ]}
          onValueChange={(value) => model.set(value)}
        />
        <ComposerFooterEnd />
      </ComposerFooter>
      <Text style={{ numberOfLines: 1, flexShrink: 1, minWidth: 0, fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>
        {loading ? (stopped() ? t("catalog.spec.ai.composerStopped") : t("catalog.spec.ai.composerStop")) : sent() || t("catalog.spec.ai.composerHint")}
      </Text>
    </View>
  );
}

function StatusGlyphSpecimen(): JSX.Element {
  const tokens = signal(482);
  return (
    <View style={{ gap: 14, width: "100%" }}>
      <TurnStatus activity="thinking" label={t("catalog.spec.ai.statusThinking")} since={Date.now() - 8400} tokens={tokens()} tokensLabel={t("catalog.spec.ai.statusTokens")} />
      <TurnStatus activity="writing" label={t("catalog.spec.ai.statusWriting")} tokens={tokens()} tokensLabel={t("catalog.spec.ai.statusTokens")}>
        <OutputBlock label={t("catalog.spec.ai.statusStep")} text={t("catalog.spec.ai.stepOutput")} />
      </TurnStatus>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <StatusGlyph activity="searching" />
        <StatusGlyph activity="running" />
        <StatusGlyph activity="compacting" />
        <RollingNumber value={tokens()} style={{ fontSize: 12.5, color: token("muted-foreground") }} />
      </View>
      <LiveNote text={t("catalog.spec.ai.statusNote")} />
    </View>
  );
}

const PREVIEW_PATCH = "diff --git a/src/sg/materials.ts b/src/sg/materials.ts\n--- a/src/sg/materials.ts\n+++ b/src/sg/materials.ts\n@@ -14,3 +14,4 @@\n-export const R = { card: 12, control: 9, pill: 999 };\n+export const R = { card: 14, control: 11, pill: 999 };\n+// continuous corners\n";

function ToolStepsSpecimen(): JSX.Element {
  const stats = { added: 2, removed: 1 };
  const steps: Step[] = [
    { id: "s1", label: t("catalog.spec.ai.stepReadFile"), status: "done", detail: t("catalog.spec.ai.stepReadDetail"), output: t("catalog.spec.ai.stepOutput") },
    { id: "s2", label: t("catalog.spec.ai.stepSearch"), status: "done", detail: t("catalog.spec.ai.stepSearchDetail"), output: t("catalog.spec.ai.stepOutput") },
    { id: "s3", label: t("catalog.spec.ai.stepPatch"), status: "done", patch: PREVIEW_PATCH },
    { id: "s4", label: t("catalog.spec.ai.stepRunning"), status: "running", output: t("catalog.spec.ai.stepOutput") },
  ];
  return (
    <View style={{ gap: 12, width: "100%" }}>
      <StepGroup
        steps={steps}
        defaultOpen
        ranLabel={(count) => t("catalog.spec.ai.stepsRan", { count })}
        runningLabel={(count) => t("catalog.spec.ai.stepsRunning", { count })}
        labels={{ detail: t("catalog.spec.ai.stepInput"), output: t("catalog.spec.ai.stepOutput"), error: t("catalog.spec.ai.stepError") }}
      />
      <StepList steps={steps.slice(0, 2)} labels={{ detail: t("catalog.spec.ai.stepInput"), output: t("catalog.spec.ai.stepOutput"), error: t("catalog.spec.ai.stepError") }} />
      <StepRow step={steps[2]} labels={{ detail: t("catalog.spec.ai.stepInput"), output: t("catalog.spec.ai.stepOutput"), error: t("catalog.spec.ai.stepError") }} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <DiffStats added={stats.added} removed={stats.removed} />
        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.ai.stepDiffNote")}</Text>
      </View>
      <DiffView patch={PREVIEW_PATCH} />
      <OutputBlock label={t("catalog.spec.ai.stepOutput")} text={t("catalog.spec.ai.reply")} />
    </View>
  );
}

function AskCardSpecimen(): JSX.Element {
  const answered = signal("");
  return (
    <View style={{ gap: 8, width: "100%" }}>
      <AskCard
        eyebrow={t("catalog.spec.ai.askEyebrow")}
        question={t("catalog.spec.ai.askQuestion")}
        options={[t("catalog.spec.ai.askOptionOne"), t("catalog.spec.ai.askOptionTwo")]}
        onAnswer={(option) => answered.set(option)}
      />
      <LiveNote text={answered() ? t("catalog.spec.ai.askAnswered", { value: answered() }) : t("catalog.spec.ai.askEyebrow")} />
    </View>
  );
}

function ContextRingSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 8, flexDirection: "row", alignItems: "center" }}>
      <ContextRing
        used={48200}
        window={128000}
        title={t("catalog.spec.ai.contextWindow")}
        freeLabel={t("catalog.spec.ai.contextFree")}
        note={t("catalog.spec.ai.contextNote")}
        parts={[
          { key: "conversation", label: t("catalog.spec.ai.contextConversation"), tokens: 31200, tint: toneInk("brand") },
          { key: "attachments", label: t("catalog.spec.ai.contextAttachments"), tokens: 12000, tint: token("status-done") },
          { key: "system", label: t("catalog.spec.ai.contextSystem"), tokens: 5000, tint: token("status-interrupted") },
        ]}
      />
      <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{t("catalog.spec.ai.contextNote")}</Text>
    </View>
  );
}

function TaskNoticeSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <TaskNotice
        notices={[
          { id: "n1", title: t("catalog.spec.ai.noticesCompleted"), status: "completed", note: t("catalog.spec.ai.noticesNote") },
          { id: "n2", title: t("catalog.spec.ai.noticesFailed"), status: "failed" },
          { id: "n3", title: t("catalog.spec.ai.noticesStopped"), status: "stopped" },
        ]}
      />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <DotLoader />
        <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("catalog.spec.ai.dotLoaderLabel")}</Text>
      </View>
    </View>
  );
}

function TagSpecimen(): JSX.Element {
  const progress = signal(0.42);
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Tag icon="file-text" onRemove={() => undefined} removeLabel={t("catalog.spec.ai.tagRemove")}>{t("catalog.spec.ai.tagName")}</Tag>
        <Tag icon="file-text" progress={progress()} onRemove={() => undefined} removeLabel={t("catalog.spec.ai.tagRemove")}>{t("catalog.spec.ai.tagName")}</Tag>
        <Tag icon="file-text" armed onRemove={() => undefined} removeLabel={t("catalog.spec.ai.tagRemove")}>{t("catalog.spec.ai.tagName")}</Tag>
        <Tag icon="file-text" error={t("catalog.spec.ai.tagError")}>{t("catalog.spec.ai.tagError")}</Tag>
      </View>
      <Btn label={t("catalog.spec.ai.tagName")} kind="secondary" size="sm" onPress={() => progress.set(progress() >= 0.9 ? 0.1 : progress() + 0.2)} />
    </View>
  );
}

function AgentPanelSpecimen(): JSX.Element {
  const chosen = signal("row-1");
  return (
    <View style={{ gap: 8, width: "100%" }}>
      <AgentPanel title={t("catalog.spec.ai.panelTitle")} style={{ maxHeight: 180 }}>
        <View style={{ padding: 4, gap: 2 }}>
          <PanelRow chosen={chosen() === "row-1"} onPress={() => chosen.set("row-1")}>
            <Icon name="file-text" tint={token("muted-foreground")} />
            <Text style={{ fontSize: 12.5, color: token("foreground") }}>{t("catalog.spec.ai.panelRowOne")}</Text>
          </PanelRow>
          <PanelRow chosen={chosen() === "row-2"} onPress={() => chosen.set("row-2")}>
            <Icon name="layers" tint={token("muted-foreground")} />
            <Text style={{ fontSize: 12.5, color: token("foreground") }}>{t("catalog.spec.ai.panelRowTwo")}</Text>
          </PanelRow>
        </View>
      </AgentPanel>
      <LiveNote text={t("catalog.spec.ai.panelRowChosen", { value: chosen() })} />
    </View>
  );
}

function QuestionnaireSpecimen(): JSX.Element {
  const checked = signal("clear");
  const answered = signal("");
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <Questionnaire>
        <QuestionnaireProgress>{t("catalog.spec.ai.questionnaireProgress")}</QuestionnaireProgress>
        <QuestionnaireItem>
          <QuestionnaireTitle>{t("catalog.spec.ai.questionnaireTitle")}</QuestionnaireTitle>
          <QuestionnaireDescription>{t("catalog.spec.ai.questionnaireDescription")}</QuestionnaireDescription>
          <QuestionnaireChoices role="radiogroup" accessibilityLabel={t("catalog.spec.ai.questionGroup")}>
            <QuestionnaireChoice type="radio" accessibilityLabel={t("catalog.spec.ai.questionnaireChoiceOne")} checked={checked() === "clear"} onPress={() => checked.set("clear")}>
              <Text style={{ fontSize: 14, lineHeight: 18.2, color: token("foreground") }}>{t("catalog.spec.ai.questionnaireChoiceOne")}</Text>
              <QuestionnaireChoiceDescription>{t("catalog.spec.ai.questionnaireChoiceOneDetail")}</QuestionnaireChoiceDescription>
            </QuestionnaireChoice>
            <QuestionnaireChoice type="radio" accessibilityLabel={t("catalog.spec.ai.questionnaireChoiceTwo")} checked={checked() === "ink"} onPress={() => checked.set("ink")} shortcut="2">
              <Text style={{ fontSize: 14, lineHeight: 18.2, color: token("foreground") }}>{t("catalog.spec.ai.questionnaireChoiceTwo")}</Text>
              <QuestionnaireChoiceDescription>{t("catalog.spec.ai.questionnaireChoiceTwoDetail")}</QuestionnaireChoiceDescription>
            </QuestionnaireChoice>
          </QuestionnaireChoices>
          <QuestionnaireInput placeholder={t("catalog.spec.ai.questionnaireInputPlaceholder")} accessibilityLabel={t("catalog.spec.ai.questionnaireInputPlaceholder")} />
          <QuestionnaireError>{t("catalog.spec.ai.questionnaireError")}</QuestionnaireError>
          <QuestionnaireActions>
            <QuestionnairePrevious label={t("catalog.spec.ai.questionnairePrevious")} />
            <QuestionnaireSkip label={t("catalog.spec.ai.questionnaireSkip")} />
            <QuestionnaireNext label={t("catalog.spec.ai.questionnaireNext")} onPress={() => answered.set(checked())} />
            <QuestionnaireSubmit label={t("catalog.spec.ai.questionnaireSubmit")} onPress={() => answered.set(checked())} />
          </QuestionnaireActions>
        </QuestionnaireItem>
      </Questionnaire>
      <LiveNote text={answered() ? t("catalog.spec.ai.questionnaireAnswer", { value: answered() }) : t("catalog.spec.ai.questionnaireProgress")} />
    </View>
  );
}


// ---------------------------------------------------------------------------
// AI Chat View: the full controller + slot view over a deterministic fake
// transport (`.test` hosts only, no network; one deferred 0 ms action for the
// scripted streaming/error turn and an `effect` cleanup that clears it and
// releases the controller on unmount).
// ---------------------------------------------------------------------------

function chatViewLabels(): AIChatLabels {
  return {
    transcript: t("catalog.spec.aiChat.transcript"),
    messageInput: t("catalog.spec.aiChat.messageInput"),
    placeholder: t("catalog.spec.aiChat.placeholder"),
    send: t("catalog.spec.aiChat.send"),
    stop: t("catalog.spec.aiChat.stop"),
    retry: t("catalog.spec.aiChat.retry"),
    dismiss: t("catalog.spec.aiChat.dismiss"),
    jumpToLatest: t("catalog.spec.aiChat.jumpToLatest"),
    loadEarlier: t("catalog.spec.aiChat.loadEarlier"),
    emptyTitle: t("catalog.spec.aiChat.emptyTitle"),
    emptyDescription: t("catalog.spec.aiChat.emptyDescription"),
    assistant: t("catalog.spec.aiChat.assistant"),
    thinking: t("catalog.spec.aiChat.thinking"),
    stopped: t("catalog.spec.aiChat.stopped"),
    errorTitle: t("catalog.spec.aiChat.errorTitle"),
    approve: t("catalog.spec.aiChat.approve"),
    deny: t("catalog.spec.aiChat.deny"),
    approved: t("catalog.spec.aiChat.approved"),
    denied: t("catalog.spec.aiChat.denied"),
    model: t("catalog.spec.aiChat.model"),
    reasoning: t("catalog.spec.aiChat.reasoning"),
    removeAttachment: (name) => t("catalog.spec.aiChat.removeAttachment", { name }),
    statusIdle: t("catalog.spec.aiChat.statusIdle"),
    statusStreaming: t("catalog.spec.aiChat.statusStreaming"),
    statusAwaitingApproval: t("catalog.spec.aiChat.statusAwaitingApproval"),
    statusError: t("catalog.spec.aiChat.statusError"),
    messageCount: (count) =>
      count === 1 ? t("catalog.spec.aiChat.messageCountOne") : t("catalog.spec.aiChat.messageCount", { count }),
    loadingEarlier: t("catalog.spec.aiChat.loadingEarlier"),
    toolInput: t("catalog.spec.aiChat.toolInput"),
    toolOutput: t("catalog.spec.aiChat.toolOutput"),
    toolRunning: t("catalog.spec.aiChat.toolRunning"),
    toolDone: t("catalog.spec.aiChat.toolDone"),
    toolFailed: t("catalog.spec.aiChat.toolFailed"),
    toolDenied: t("catalog.spec.aiChat.toolDenied"),
  };
}

// A tiny inline SVG thumbnail as a data URI: the Preview stays offline (no
// network, no file asset under src/sg) while still exercising the default
// attachment card's host-uri thumbnail path.
const PREVIEW_THUMBNAIL_URI =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1NiI+PHJlY3Qgd2lkdGg9IjU2IiBoZWlnaHQ9IjU2IiBmaWxsPSJyZ2IoMTIwLDE2MCwxNDQpIi8+PGNpcmNsZSBjeD0iMjgiIGN5PSIyOCIgcj0iMTQiIGZpbGw9InJnYigyMjUsMjM1LDIzMCkiLz48L3N2Zz4=";

function AIChatViewSpecimen(props: PreviewRendererProps): JSX.Element {
  const variant = props.variantId;
  const compact = variant === "compact";
  const empty = variant === "empty" || props.state === "empty";
  const failed = props.state === "error";
  // A deterministic scripted transport: a normal send settles at once, the
  // streaming variant stays pending so Stop is shown, and the error state
  // throws so Retry/Dismiss appear (no network, no `.test` hosts). The paged
  // variant serves older history from a fixed local list; the view auto-loads
  // the newest page once for it (`autoLoadInitialPage`).
  const history = (offset: number): AIChatMessage[] =>
    Array.from({ length: 6 }, (_, index) => {
      const id = `chat-h${offset + index}`;
      return {
        id,
        role: index % 2 === 0 ? "user" : "assistant",
        status: "done" as const,
        createdAt: offset + index,
        parts: [{ kind: "text" as const, id: `${id}-t`, text: t("catalog.spec.aiChat.historyLine", { index: String(offset + index) }) }],
      };
    });
  const transport: AIChatTransport = {
    capabilities: { tools: true, approvals: true, attachments: true },
    send(_request: AIChatRequest, run: AIChatRun) {
      if (failed) return Promise.reject(new Error(t("catalog.spec.aiChat.errorBody")));
      if (variant === "streaming") return new Promise<void>(() => {});
      run.emit({ type: "reasoning-delta", delta: t("catalog.spec.aiChat.reasoningLine") });
      run.emit({ type: "text-delta", delta: t("catalog.spec.aiChat.replyLine") });
      return Promise.resolve();
    },
    loadPage(request) {
      const offset = request.cursor === undefined ? 24 : Math.max(0, Number(request.cursor) - 6);
      const page: AIChatMessagePage = {
        items: history(offset),
        prevCursor: offset > 0 ? String(offset) : undefined,
      };
      return Promise.resolve(page);
    },
  };
  const initialMessages: AIChatMessage[] =
    empty || variant === "paged" || failed
      ? []
      : variant === "tools"
          ? [
              { id: "chat-m1", role: "user", status: "done", createdAt: 1, parts: [{ kind: "text", id: "chat-m1-t", text: t("catalog.spec.aiChat.userLine") }] },
              {
                id: "chat-m2",
                role: "assistant",
                status: "done",
                createdAt: 2,
                parts: [
                  { kind: "tool", id: "call-1", toolName: "read_file", label: t("catalog.spec.aiChat.toolLabel"), status: "done", input: "theme/solid-glass.json", output: t("catalog.spec.aiChat.toolOutputLine") },
                  { kind: "text", id: "chat-m2-t", text: t("catalog.spec.aiChat.replyLine") },
                ],
              },
            ]
          : variant === "approval"
            ? [
                { id: "chat-m1", role: "user", status: "done", createdAt: 1, parts: [{ kind: "text", id: "chat-m1-t", text: t("catalog.spec.aiChat.userLine") }] },
                {
                  id: "chat-m2",
                  role: "assistant",
                  status: "streaming",
                  createdAt: 2,
                  parts: [
                    { kind: "tool", id: "call-1", toolName: "write_file", label: t("catalog.spec.aiChat.approvalTool"), status: "running", input: "theme/solid-glass.json" },
                    {
                      kind: "approval",
                      id: "a1",
                      toolCallId: "call-1",
                      toolName: "write_file",
                      title: t("catalog.spec.aiChat.approvalTitle"),
                      description: t("catalog.spec.aiChat.approvalBody"),
                      status: "pending",
                      details: { deadline: "2026-12-24T12:00:00Z" },
                    },
                  ],
                },
              ]
            : [
                {
                  id: "chat-m1",
                  role: "user",
                  status: "done",
                  createdAt: 1,
                  parts: compact
                    ? [{ kind: "text", id: "chat-m1-t", text: t("catalog.spec.aiChat.userLine") }]
                    : [
                        { kind: "text", id: "chat-m1-t", text: t("catalog.spec.aiChat.userLine") },
                        {
                          kind: "attachment",
                          id: "chat-m1-f1",
                          attachment: {
                            id: "shot",
                            name: t("catalog.spec.aiChat.thumbnailName"),
                            thumbnailUri: PREVIEW_THUMBNAIL_URI,
                            mimeType: "image/svg+xml",
                            icon: "image",
                          },
                        },
                        {
                          kind: "attachment",
                          id: "chat-m1-f2",
                          attachment: {
                            id: "doc",
                            name: t("catalog.spec.ai.attachmentName"),
                            mimeType: "text/plain",
                            icon: "file-text",
                          },
                        },
                      ],
                },
                { id: "chat-m2", role: "assistant", status: "done", createdAt: 2, parts: [{ kind: "text", id: "chat-m2-t", text: t("catalog.spec.aiChat.replyLine") }] },
              ];
  const controller: AIChatController = createAIChat({
    transport,
    models: [
      { id: "nova-pro", title: t("catalog.spec.ai.modelPro"), data: { provider: "test-lab" } },
      { id: "nova-fast", title: t("catalog.spec.ai.modelFast"), data: { provider: "test-lab-fast" } },
    ],
    defaultModel: "nova-pro",
    initialMessages,
    pageSize: 6,
    // The paged variant starts empty and lets the view auto-load the newest
    // page once; the empty and error states stay empty until the host acts.
    autoLoadInitialPage: variant === "paged" && !empty && !failed,
    capabilities: variant === "compact" ? { attachments: false } : undefined,
    labels: chatViewLabels(),
  });
  // Drive the scripted state through the controller's own actions (the same
  // calls a host makes): a pending turn shows Stop; a failed turn shows the
  // error banner. Deferred by one 0 ms task so the first commit (and any sync
  // throw from the scripted transport's rejection) is handled by the run's own
  // rejection path rather than during mount. Unmount clears the task and
  // releases the controller.
  effect(() => {
    const timer = setTimeout(() => {
      if (variant === "streaming" || failed) {
        controller.setDraft(t("catalog.spec.aiChat.userLine"));
        controller.submit();
      }
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.release();
    };
  });
  return (
    <View testID="preview-ai-chat-view" style={{ width: 560, height: 460, backgroundColor: token("background") }}>
      <AIChatView testID="preview-ai-chat" controller={controller} layout={compact ? "compact" : "full"} />
    </View>
  );
}

function AIChatCommandViewSpecimen(props: PreviewRendererProps): JSX.Element {
  const variant = props.variantId;
  const empty = variant === "empty" || props.state === "empty";
  const failed = props.state === "error";
  // A deterministic scripted transport: a normal send settles at once, the
  // streaming variant stays pending so Stop is shown, and the error state
  // throws so Retry/Dismiss appear (no network, no `.test` hosts). The tools
  // and approval variants seed the latest exchange with a tool row or a
  // pending approval; the result pane shows the latest exchange only.
  const transport: AIChatTransport = {
    capabilities: { tools: true, approvals: true, attachments: true },
    send(_request: AIChatRequest, run: AIChatRun) {
      if (failed) return Promise.reject(new Error(t("catalog.spec.aiChat.errorBody")));
      if (variant === "streaming") return new Promise<void>(() => {});
      run.emit({ type: "reasoning-delta", delta: t("catalog.spec.aiChat.reasoningLine") });
      run.emit({ type: "text-delta", delta: t("catalog.spec.aiChat.replyLine") });
      return Promise.resolve();
    },
  };
  const initialMessages: AIChatMessage[] =
    empty || failed
      ? []
      : variant === "tools"
        ? [
            { id: "cmd-m1", role: "user", status: "done", createdAt: 1, parts: [{ kind: "text", id: "cmd-m1-t", text: t("catalog.spec.aiChat.userLine") }] },
            {
              id: "cmd-m2",
              role: "assistant",
              status: "done",
              createdAt: 2,
              parts: [
                { kind: "tool", id: "call-1", toolName: "read_file", label: t("catalog.spec.aiChat.toolLabel"), status: "done", input: "theme/solid-glass.json", output: t("catalog.spec.aiChat.toolOutputLine") },
                { kind: "text", id: "cmd-m2-t", text: t("catalog.spec.aiChat.replyLine") },
              ],
            },
          ]
        : variant === "approval"
          ? [
              { id: "cmd-m1", role: "user", status: "done", createdAt: 1, parts: [{ kind: "text", id: "cmd-m1-t", text: t("catalog.spec.aiChat.userLine") }] },
              {
                id: "cmd-m2",
                role: "assistant",
                status: "streaming",
                createdAt: 2,
                parts: [
                  { kind: "tool", id: "call-1", toolName: "write_file", label: t("catalog.spec.aiChat.approvalTool"), status: "running", input: "theme/solid-glass.json" },
                  {
                    kind: "approval",
                    id: "a1",
                    toolCallId: "call-1",
                    toolName: "write_file",
                    title: t("catalog.spec.aiChat.approvalTitle"),
                    description: t("catalog.spec.aiChat.approvalBody"),
                    status: "pending",
                    details: { deadline: "2026-12-24T12:00:00Z" },
                  },
                ],
              },
            ]
          : [
              { id: "cmd-m1", role: "user", status: "done", createdAt: 1, parts: [{ kind: "text", id: "cmd-m1-t", text: t("catalog.spec.aiChat.userLine") }] },
              { id: "cmd-m2", role: "assistant", status: "done", createdAt: 2, parts: [{ kind: "text", id: "cmd-m2-t", text: t("catalog.spec.aiChat.replyLine") }] },
            ];
  const controller: AIChatController = createAIChat({
    transport,
    initialMessages,
    labels: chatViewLabels(),
  });
  // Drive the scripted state through the controller's own actions: a pending
  // turn shows Stop; a failed turn shows the error banner. Deferred by one
  // 0 ms task so the first commit (and any sync throw from the scripted
  // transport's rejection) is handled by the run's own rejection path rather
  // than during mount. Unmount clears the task and releases the controller.
  effect(() => {
    const timer = setTimeout(() => {
      if (variant === "streaming" || failed) {
        controller.setDraft(t("catalog.spec.aiChat.userLine"));
        controller.submit();
      }
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.release();
    };
  });
  return (
    <View testID="preview-ai-chat-command-view" style={{ width: 560, height: 420, backgroundColor: token("background") }}>
      <AIChatCommandView testID="preview-ai-chat-command" controller={controller} />
    </View>
  );
}

function DecisionCardSpecimen(props: PreviewRendererProps): JSX.Element {
  const variant = props.variantId;
  const state = props.state;
  const deadlineStart = 60_000;
  // Each scenario mounts fresh (the panel remounts on a variant/state change).
  const status = signal<DecisionCardStatus>("open");
  const answers = signal<Record<string, DecisionAnswerRecord>>(
    variant === "batch" ? { canary: { kind: "option", optionId: "staging" } } : {},
  );
  const paused = signal(false);
  const pausedAt = signal<number | undefined>(undefined);
  const deadline = signal<number | undefined>(variant === "deadline" ? Date.now() + deadlineStart : undefined);
  const lastAction = signal("none");

  const decisionLabels = (): Partial<DecisionCardLabels> => ({
    pause: t("catalog.spec.ai.decisionPause"),
    resume: t("catalog.spec.ai.decisionResume"),
    paused: t("catalog.spec.ai.decisionPaused"),
    timeLeft: (seconds) => t("catalog.spec.ai.decisionTimeLeft", { seconds }),
    recommended: t("catalog.spec.ai.decisionRecommended"),
    skip: t("catalog.spec.ai.decisionSkip"),
    submit: t("catalog.spec.ai.decisionSubmit"),
    freeTextPlaceholder: t("catalog.spec.ai.decisionFreeTextPlaceholder"),
    freeTextLabel: t("catalog.spec.ai.decisionFreeTextLabel"),
    showSensitive: t("catalog.spec.ai.decisionShowSensitive"),
    hideSensitive: t("catalog.spec.ai.decisionHideSensitive"),
    sensitiveHint: t("catalog.spec.ai.decisionSensitiveHint"),
    submitting: t("catalog.spec.ai.decisionSubmitting"),
    readOnly: t("catalog.spec.ai.decisionReadOnly"),
    skipped: t("catalog.spec.ai.decisionSkipped"),
    answered: t("catalog.spec.ai.decisionAnswered"),
    timedOut: t("catalog.spec.ai.decisionTimedOut"),
    cancelled: t("catalog.spec.ai.decisionCancelled"),
    remaining: (count) => t("catalog.spec.ai.decisionRemaining", { count }),
    receipt: t("catalog.spec.ai.decisionReceipt"),
    answer: t("catalog.spec.ai.decisionAnswer"),
    answeredBy: t("catalog.spec.ai.decisionAnsweredBy"),
    answeredAt: t("catalog.spec.ai.decisionAnsweredAt"),
  });

  const optionRows: DecisionOption[] = [
    {
      optionId: "staging",
      label: t("catalog.spec.ai.decisionOptionStaging"),
      description: t("catalog.spec.ai.decisionOptionStagingDetail"),
      recommended: true,
    },
    {
      optionId: "production",
      label: t("catalog.spec.ai.decisionOptionProduction"),
      description: t("catalog.spec.ai.decisionOptionProductionDetail"),
    },
    {
      optionId: "hold",
      label: t("catalog.spec.ai.decisionOptionPaused"),
      description: t("catalog.spec.ai.decisionOptionPausedDetail"),
      disabled: true,
    },
  ];

  const batchQuestions: DecisionQuestion[] = [
    {
      questionId: "canary",
      prompt: t("catalog.spec.ai.decisionQuestionOnePrompt"),
      description: t("catalog.spec.ai.decisionQuestionOne"),
      options: optionRows.slice(0, 2),
      skipAllowed: true,
    },
    {
      questionId: "note",
      prompt: t("catalog.spec.ai.decisionQuestionTwoPrompt"),
      allowFreeText: true,
      sensitive: true,
    },
    {
      questionId: "oncall",
      prompt: t("catalog.spec.ai.decisionQuestionThreePrompt"),
      options: [
        { optionId: "page", label: t("catalog.spec.ai.decisionQuestionThree") },
        { optionId: "wait", label: t("catalog.spec.ai.decisionQuestionOne") },
      ],
      allowFreeText: false,
      skipAllowed: true,
    },
  ];

  const lockedCount = () => (variant === "batch" ? Object.keys(answers()).length : 0);
  const remaining = () => (variant === "batch" ? batchQuestions.length - lockedCount() : 0);
  const recordAnswer = (questionId: string | null, record: DecisionAnswerRecord, action: string) => {
    if (questionId === null) {
      status.set("answered");
      lastAction.set(action);
      return;
    }
    const next = { ...answers(), [questionId]: record };
    answers.set(next);
    if (batchQuestions.every((question) => next[question.questionId] !== undefined)) status.set("answered");
    lastAction.set(action);
  };
  const onSelectOption = (optionId: string, questionId: string | null) => {
    recordAnswer(questionId, { kind: "option", optionId }, `${questionId ?? "single"}:${optionId}`);
  };
  const onSubmit = (answer: DecisionAnswer) => {
    recordAnswer(answer.questionId, { kind: "text", text: answer.text }, `${answer.questionId ?? "single"}:text`);
  };
  const onSkip = (questionId: string | null) => {
    recordAnswer(questionId, { kind: "skip" }, `${questionId ?? "single"}:skip`);
  };

  // The honest preview states map onto the card's real protocol faces:
  // disabled -> readOnly with a reason, loading -> submitting, error -> conflict.
  const stateProps = () => {
    if (state === "disabled") return { readOnly: true, readOnlyReason: t("catalog.spec.ai.decisionReadOnlyReason") };
    if (state === "loading") return { submitting: true };
    if (state === "error") return { conflict: t("catalog.spec.ai.decisionConflict") };
    return {};
  };

  // Read through an accessor so the receipt follows the live status (a
  // one-shot const evaluated at mount would stay undefined while open).
  const receipt = () =>
    status() === "answered"
      ? {
          answerSummary: t("catalog.spec.ai.decisionReceiptSummary"),
          answeredBy: t("catalog.spec.ai.decisionReceiptBy"),
          answeredAt: t("catalog.spec.ai.decisionReceiptAt"),
          irreversibleNote: t("catalog.spec.ai.decisionIrreversible"),
        }
      : undefined;

  if (variant === "batch") {
    return (
      <View testID="preview-decision-batch" style={{ gap: 8, width: "100%", maxWidth: 560 }}>
        <DecisionCard
          testID="preview-decision-card-batch"
          title={t("catalog.spec.ai.decisionBatchTitle")}
          description={t("catalog.spec.ai.decisionBody")}
          status={status()}
          questions={batchQuestions}
          answers={answers()}
          receipt={receipt()}
          canSkip
          onSelectOption={onSelectOption}
          onSubmit={onSubmit}
          onSkip={onSkip}
          labels={decisionLabels()}
          {...stateProps()}
        />
        <LiveNote
          text={t("catalog.spec.ai.decisionBatchNote", {
            value: lastAction(),
            remaining: String(remaining()),
          })}
        />
      </View>
    );
  }

  if (variant === "deadline") {
    return (
      <View testID="preview-decision-deadline" style={{ gap: 8, width: "100%", maxWidth: 560 }}>
        <DecisionCard
          testID="preview-decision-card-deadline"
          title={t("catalog.spec.ai.decisionTitle")}
          description={t("catalog.spec.ai.decisionBody")}
          status={status()}
          prompt={t("catalog.spec.ai.decisionPrompt")}
          options={optionRows}
          allowFreeText
          skipAllowed
          deadline={deadline()}
          paused={paused()}
          pausedAt={pausedAt()}
          canAdjust
          pauseOnTyping
          onAdjustDeadline={(mode) => {
            if (mode === "pause") {
              paused.set(true);
              pausedAt.set(Date.now());
            } else {
              const resumeAt = Date.now();
              const wasPausedAt = pausedAt();
              if (wasPausedAt !== undefined) deadline.set((deadline() ?? resumeAt) + (resumeAt - wasPausedAt));
              paused.set(false);
              pausedAt.set(undefined);
            }
            lastAction.set(mode);
          }}
          onExpire={() => {
            status.set("timeout");
            lastAction.set("expire");
          }}
          receipt={receipt()}
          canSkip
          onSelectOption={onSelectOption}
          onSubmit={onSubmit}
          onSkip={onSkip}
          labels={decisionLabels()}
          {...stateProps()}
        />
        <LiveNote text={t("catalog.spec.ai.decisionNote", { value: lastAction() })} />
      </View>
    );
  }

  if (variant === "sensitive") {
    return (
      <View testID="preview-decision-sensitive" style={{ gap: 8, width: "100%", maxWidth: 560 }}>
        <DecisionCard
          testID="preview-decision-card-sensitive"
          title={t("catalog.spec.ai.decisionTitle")}
          description={t("catalog.spec.ai.decisionBody")}
          status={status()}
          prompt={t("catalog.spec.ai.decisionPrompt")}
          allowFreeText
          sensitive
          skipAllowed
          canSkip
          receipt={receipt()}
          onSelectOption={onSelectOption}
          onSubmit={onSubmit}
          onSkip={onSkip}
          labels={decisionLabels()}
          {...stateProps()}
        />
        <LiveNote text={t("catalog.spec.ai.decisionNote", { value: lastAction() })} />
      </View>
    );
  }

  return (
    <View testID="preview-decision-default" style={{ gap: 8, width: "100%", maxWidth: 560 }}>
      <DecisionCard
        testID="preview-decision-card"
        title={t("catalog.spec.ai.decisionTitle")}
        description={t("catalog.spec.ai.decisionBody")}
        status={status()}
        prompt={t("catalog.spec.ai.decisionPrompt")}
        options={optionRows}
        allowFreeText
        skipAllowed
        canSkip
        receipt={receipt()}
        onSelectOption={onSelectOption}
        onSubmit={onSubmit}
        onSkip={onSkip}
        labels={decisionLabels()}
        {...stateProps()}
      />
      <LiveNote text={t("catalog.spec.ai.decisionNote", { value: lastAction() })} />
    </View>
  );
}


export const aiRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Bubble: BubbleSpecimen,
  Message: MessageSpecimen,
  MessageScroller: MessageScrollerSpecimen,
  Attachment: AttachmentSpecimen,
  Composer: ComposerSpecimen,
  StatusGlyph: StatusGlyphSpecimen,
  ToolSteps: ToolStepsSpecimen,
  AskCard: AskCardSpecimen,
  ContextRing: ContextRingSpecimen,
  TaskNotice: TaskNoticeSpecimen,
  Tag: TagSpecimen,
  AgentPanel: AgentPanelSpecimen,
  Questionnaire: QuestionnaireSpecimen,
  InputGroup: InputGroupSpecimen,
  CodeBlock: CodeBlockSpecimen,
  Trace: TraceSpecimen,
  Marker: MarkerSpecimen,
  Reasoning: ReasoningSpecimen,
  Tool: ToolSpecimen,
  ChainOfThought: ChainOfThoughtSpecimen,
  Plan: PlanSpecimen,
  Task: TaskSpecimen,
  Queue: QueueSpecimen,
  Sources: SourcesSpecimen,
  InlineCitation: InlineCitationSpecimen,
  Context: ContextSpecimen,
  Confirmation: ConfirmationSpecimen,
  DecisionCard: DecisionCardSpecimen,
  ModelSelector: ModelSelectorSpecimen,
  Checkpoint: CheckpointSpecimen,
  Suggestion: SuggestionSpecimen,
  StackTrace: StackTraceSpecimen,
  Subagent: SubagentSpecimen,
  Terminal: TerminalSpecimen,
  TestResults: TestResultsSpecimen,
  FileTree: FileTreeSpecimen,
  PromptInput: PromptInputSpecimen,
  Chat: ChatSpecimen,
  AIChatView: AIChatViewSpecimen,
  AIChatCommandView: AIChatCommandViewSpecimen,
};
