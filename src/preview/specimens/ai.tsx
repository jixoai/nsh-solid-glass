// AI Elements specimens: the shadcn/ui AI Elements base and patterns built
// natively in the Solid Glass kit.

import { type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  Bubble,
  BubbleContent,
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
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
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
import { Btn } from "../../sg/ui";
import { LiveNote, type PreviewRenderer } from "./shared";

const EXAMPLE_URL = "https://docs.example.test/glass-edge";

function BubbleSpecimen(): JSX.Element {
  const helpful = signal(2);
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Bubble align="start">
        <BubbleContent variant="default" align="start">
          <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>{t("catalog.spec.ai.reply")}</Text>
        </BubbleContent>
        <BubbleReactions
          reactions={[
            { id: "up", label: t("catalog.spec.ai.helpful"), count: helpful(), active: true },
            { id: "down", label: t("catalog.spec.ai.notQuite"), count: 0 },
          ]}
          onToggle={(id) => helpful.set(id === "up" ? helpful() + 1 : helpful())}
        />
      </Bubble>
      <Bubble align="end">
        <BubbleContent variant="secondary" align="end">
          <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>{t("catalog.spec.ai.followUp")}</Text>
        </BubbleContent>
      </Bubble>
      <LiveNote text={t("catalog.spec.ai.suggestionTitle")} />
    </View>
  );
}

function MessageSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 12, width: "100%" }}>
      <Message align="start">
        <MessageAvatar name="Nova" icon="sparkles" />
        <MessageContent align="start">
          <MessageHeader name="Nova" detail={t("catalog.spec.ai.edited")} icon="sparkles" />
          <Bubble align="start">
            <BubbleContent variant="default">
              <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>{t("catalog.spec.ai.reply")}</Text>
            </BubbleContent>
          </Bubble>
          <MessageFooter>
            <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("catalog.spec.ai.edited")}</Text>
          </MessageFooter>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageAvatar name="Ada" />
        <MessageContent align="end">
          <MessageHeader name="Ada" detail={t("catalog.spec.ai.edited")} align="end" />
          <Bubble align="end">
            <BubbleContent variant="secondary" align="end">
              <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>{t("catalog.spec.ai.userMessage")}</Text>
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </View>
  );
}

function MessageScrollerSpecimen(): JSX.Element {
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

function AttachmentSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 8, alignItems: "flex-start" }}>
      <Attachment status="done" style={{ width: 300 }}>
        <AttachmentMedia icon="file-text" status="done" />
        <AttachmentContent>
          <AttachmentTitle>{t("catalog.spec.ai.attachmentName")}</AttachmentTitle>
          <AttachmentDescription>{t("catalog.spec.ai.attachmentDetail")}</AttachmentDescription>
        </AttachmentContent>
        <AttachmentActions>
          <AttachmentAction icon="download" label={t("catalog.spec.ai.attachmentDownload")} />
          <AttachmentAction icon="x" label={t("catalog.spec.ai.attachmentRemove")} />
        </AttachmentActions>
      </Attachment>
      <LiveNote text={t("catalog.spec.ai.attachmentDone")} />
    </View>
  );
}

function InputGroupSpecimen(): JSX.Element {
  const value = signal("");
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <InputGroup>
        <InputGroupAddon align="block-start">
          <InputGroupText>{t("catalog.spec.ai.inputLabel")}</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput value={value()} onChange={(next) => value.set(next)} placeholder={t("catalog.spec.ai.inputPlaceholder")} accessibilityLabel={t("catalog.spec.ai.inputLabel")} />
        <InputGroupAddon align="block-end">
          <InputGroupButton icon="search" label={t("catalog.spec.ai.inputSearch")} />
          <View style={{ flex: 1 }} />
          <InputGroupText>{t("catalog.spec.ai.inputCounter")}</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
      <LiveNote text={value() || t("catalog.spec.ai.inputPlaceholder")} />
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
  return <Marker label={t("catalog.spec.ai.markerEarlier")} icon="clock" />;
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
      <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>{t("catalog.spec.ai.reply")}</Text>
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

function ModelSelectorSpecimen(): JSX.Element {
  const picked = signal("nova-pro");
  const effort = signal("high");
  return (
    <View style={{ gap: 8, alignItems: "flex-start" }}>
      <ModelSelector
        models={[
          { id: "nova-pro", title: t("catalog.spec.ai.modelPro"), detail: t("catalog.spec.ai.modelProDetail"), icon: "sparkles" },
          { id: "nova-fast", title: t("catalog.spec.ai.modelFast"), detail: t("catalog.spec.ai.modelFastDetail"), icon: "activity" },
          { id: "nova-mini", title: t("catalog.spec.ai.modelMini"), detail: t("catalog.spec.ai.modelMiniDetail"), icon: "atom" },
        ]}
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
      <LiveNote text={`${picked()} · ${t("catalog.spec.ai.effortLabel")}: ${effort() === "high" ? t("catalog.spec.ai.effortHigh") : t("catalog.spec.ai.effortLow")}`} />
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

function SuggestionSpecimen(): JSX.Element {
  const selected = signal("");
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
        ]}
      />
      <LiveNote text={selected() ?? t("catalog.spec.ai.fileNone")} />
    </View>
  );
}

function PromptInputSpecimen(): JSX.Element {
  const text = signal("");
  const sent = signal("");
  const attachments = signal<PromptAttachment[]>([{ id: "a1", name: t("catalog.spec.ai.promptAttachment"), detail: t("catalog.spec.ai.promptAttachmentDetail"), icon: "file-text" }]);
  return (
    <View style={{ gap: 8, width: "100%" }}>
      <PromptInput
        value={text()}
        onChange={text.set}
        onSubmit={(payload) => {
          sent.set(payload.text);
          text.set("");
        }}
        attachments={attachments()}
        onRemoveAttachment={() => attachments.set([])}
        placeholder={t("catalog.spec.ai.promptPlaceholder")}
        submitLabel={t("catalog.spec.ai.promptSubmit")}
        stopLabel={t("catalog.spec.ai.promptStop")}
        removeAttachmentLabel={(name) => t("ai.removeAttachment", { name })}
        hint={t("catalog.spec.ai.promptHint")}
        accessibilityLabel={t("catalog.spec.ai.promptPlaceholder")}
      />
      <LiveNote text={sent() ? t("catalog.spec.ai.promptSent", { value: sent() }) : t("catalog.spec.ai.promptHint")} />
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
          <MessageAvatar name="Nova" icon="sparkles" />
          <MessageContent align="start">
            <MessageHeader name="Nova" detail={t("catalog.spec.ai.edited")} icon="sparkles" />
            <Bubble align="start">
              <BubbleContent variant="default">
                <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>{t("catalog.spec.ai.reply")}</Text>
              </BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
        <Message align="end">
          <MessageContent align="end">
            <Bubble align="end">
              <BubbleContent variant="secondary" align="end">
                <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>{t("catalog.spec.ai.userMessage")}</Text>
              </BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
      </Chat>
    </View>
  );
}

export const aiRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Bubble: BubbleSpecimen,
  Message: MessageSpecimen,
  MessageScroller: MessageScrollerSpecimen,
  Attachment: AttachmentSpecimen,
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
};
