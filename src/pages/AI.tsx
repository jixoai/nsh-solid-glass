import { signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { containerQuery } from "../sg/container";
import {
  AgentPanel,
  AskCard,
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
  Button,
  ChainOfThought,
  Chat,
  Checkpoint,
  Chip,
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockTitle,
  Composer,
  ComposerFooter,
  ComposerFooterEnd,
  ComposerPick,
  Confirmation,
  Context,
  ContextRing,
  DotLoader,
  FileTree,
  InlineCitation,
  Marker,
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
  ModelSelector,
  Pane,
  PanelRow,
  Plan,
  PromptInput,
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  Queue,
  Reasoning,
  Section,
  Sources,
  StackTrace,
  StatusGlyph,
  StepGroup,
  Subagent,
  Suggestion,
  Tag,
  Task,
  TaskNotice,
  Terminal,
  TestResults,
  Tool,
  Trace,
  TurnStatus,
  corners,
  toneInk,
  type ConfirmationStatus,
  type PromptAttachment,
  type Step,
  type ToolStatus,
} from "../sg";

const DOC_URL = "https://docs.example.test/glass-edge";

export function AIPage() {
  const q = containerQuery();
  const narrow = () => q.narrow(900);
  const streaming = signal(true);
  const prompt = signal("");
  const submitted = signal("");
  const model = signal("nova-pro");
  const effort = signal("high");
  const decision = signal<ConfirmationStatus>("pending");
  const helpful = signal(2);
  const selectedFile = signal<string | null>(null);
  const restored = signal(false);
  const solidText = signal("");
  const solidSent = signal("");
  const solidMode = signal("balanced");
  const solidAnswer = signal("none");
  const solidChoice = signal("clear");
  const solidRow = signal("row-1");
  const solidTokens = signal(482);
  const solidSteps = (): Step[] => [
    { id: "ss1", label: t("ai.solidStepRead"), status: "done", detail: "cat theme/solid-glass.json", output: t("ai.toolOutput") },
    { id: "ss2", label: t("ai.solidStepSearch"), status: streaming() ? "running" : "done", detail: t("ai.solidStepSearchDetail"), output: t("ai.solidSteps", { count: 211 }) },
    { id: "ss3", label: t("ai.solidStepEdit"), status: streaming() ? "running" : "done", detail: t("ai.solidStepEditDetail"), output: "19.6 · 11.2 · 8.4" },
  ];
  const attachments = signal<PromptAttachment[]>([
    { id: "a1", name: t("ai.attachmentName"), detail: t("ai.attachmentDetail"), icon: "file-text" },
  ]);

  const toolStatus = (): ToolStatus => (streaming() ? "running" : "done");
  const step = (n: number): "pending" | "running" | "done" => (streaming() ? (n === 1 ? "done" : n === 2 ? "running" : "pending") : "done");
  const decisionLabel = () => (decision() === "approved" ? t("ai.approved") : decision() === "denied" ? t("ai.denied") : t("ai.pending"));

  const models = () => [
    { id: "nova-pro", title: t("ai.modelPro"), detail: t("ai.modelProDetail"), icon: "sparkles" as const },
    { id: "nova-fast", title: t("ai.modelFast"), detail: t("ai.modelFastDetail"), icon: "activity" as const },
    { id: "nova-mini", title: t("ai.modelMini"), detail: t("ai.modelMiniDetail"), icon: "atom" as const },
  ];

  return (
    <View style={{ gap: 22 }} onLayout={q.onLayout}>
      <View style={{ gap: 10 }}>
        <Text style={{ fontSize: 34, fontWeight: "800", letterSpacing: -0.8, color: token("foreground") }}>{t("ai.title")}</Text>
        <Text style={{ fontSize: 15, lineHeight: 23, color: token("muted-foreground"), maxWidth: 860 }}>{t("ai.intro")}</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Chip label={t("ai.chips.patterns")} tone="outline" />
          <Chip label={t("ai.chips.runtime")} tone="default" />
          <Chip label={t("ai.chips.bilingual")} tone="secondary" />
          <Chip label={t("ai.chips.native")} tone="secondary" />
        </View>
      </View>

      <Section title={t("ai.solidTitle")} detail={t("ai.solidDetail")}>
        <View style={{ flexDirection: narrow() ? "column" : "row", flexWrap: "wrap", gap: 14, alignItems: "flex-start" }}>
          <Pane style={{ flexBasis: narrow() ? "auto" : 400, flexGrow: 1, minWidth: narrow() ? 0 : 320, width: narrow() ? "100%" : undefined, padding: 14, gap: 10 }}>
            <Composer
              testID="ai-solid-composer"
              value={solidText()}
              onValueChange={solidText.set}
              onSubmit={(value) => {
                solidSent.set(value);
                solidText.set("");
              }}
              placeholder={t("ai.promptPlaceholder")}
              textareaProps={{ id: "ai-solid-composer-input", accessibilityLabel: t("ai.promptPlaceholder") }}
              sendLabel={t("ai.promptSubmit")}
              stopLabel={t("ai.promptStop")}
              tags={<Tag icon="file-text" onRemove={() => undefined} removeLabel={t("ai.solidTagRemove")}>{t("ai.solidTag")}</Tag>}
            />
            <ComposerFooter>
              <ComposerPick
                label={t("ai.solidMode")}
                value={solidMode()}
                options={[
                  { value: "balanced", label: t("ai.solidBalanced"), hint: t("ai.solidComposerHint") },
                  { value: "fast", label: t("ai.solidFast") },
                ]}
                onValueChange={(value) => solidMode.set(value)}
              />
              <ComposerFooterEnd />
            </ComposerFooter>
            <Text testID="ai-solid-sent" style={{ numberOfLines: 1, flexShrink: 1, minWidth: 0, fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>
              {solidSent() ? t("ai.promptSent", { value: solidSent() }) : t("ai.solidComposerHint")}
            </Text>
            <TurnStatus defaultOpen activity={streaming() ? "thinking" : "writing"} label={t("ai.solidTurn")} since={Date.now() - 4200} tokens={solidTokens()} tokensLabel={t("ai.solidTokensLabel")}>
              <View style={{ paddingTop: 4 }}>
                <StepGroup
                  testID="ai-solid-steps"
                  steps={solidSteps()}
                  defaultOpen
                  ranLabel={(count) => t("ai.solidSteps", { count })}
                  runningLabel={(count) => t("ai.solidSteps", { count })}
                  labels={{ detail: t("ai.solidStepInput"), output: t("ai.solidStepOutput"), error: t("ai.solidStepError") }}
                />
              </View>
            </TurnStatus>
          </Pane>

          <Pane style={{ flexBasis: narrow() ? "auto" : 320, flexGrow: 1, minWidth: narrow() ? 0 : 280, width: narrow() ? "100%" : undefined, padding: 14, gap: 12 }}>
            <AskCard
              eyebrow={t("ai.solidAsk")}
              question={t("ai.solidAskQuestion")}
              options={[t("ai.solidAskOne"), t("ai.solidAskTwo")]}
              onAnswer={(option) => solidAnswer.set(option)}
            />
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{solidAnswer() ? t("ai.solidAskAnswered", { value: solidAnswer() }) : t("ai.solidAsk")}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <ContextRing
                used={solidTokens() * 100}
                window={128000}
                title={t("ai.solidContextTitle")}
                freeLabel={t("ai.solidContextFree")}
                note={t("ai.solidContextNote")}
                parts={[
                  { key: "conversation", label: t("ai.contextConversation"), tokens: 31200, tint: toneInk("brand") },
                  { key: "attachments", label: t("ai.contextAttachments"), tokens: 12000, tint: token("status-done") },
                  { key: "system", label: t("ai.contextSystem"), tokens: 5000, tint: token("status-interrupted") },
                ]}
              />
              <DotLoader />
              <StatusGlyph activity={streaming() ? "searching" : "compacting"} />
            </View>
            <TaskNotice
              notices={[
                { id: "sn1", title: t("ai.solidNoticeCompleted"), status: "completed", note: t("ai.solidNoticeNote") },
                { id: "sn2", title: t("ai.solidNoticeFailed"), status: "failed" },
                { id: "sn3", title: t("ai.solidNoticeStopped"), status: "stopped" },
              ]}
            />
            <Tag icon="file-text" progress={0.42} onRemove={() => undefined} removeLabel={t("ai.solidTagRemove")}>
              {t("ai.solidTag")}
            </Tag>
          </Pane>

          <Pane style={{ flexBasis: narrow() ? "auto" : 280, flexGrow: 1, minWidth: narrow() ? 0 : 260, width: narrow() ? "100%" : undefined, padding: 14, gap: 12 }}>
            <AgentPanel title={t("ai.solidPanel")} style={{ maxHeight: 190 }}>
              <View style={{ padding: 4, gap: 2 }}>
                <PanelRow chosen={solidRow() === "row-1"} onPress={() => solidRow.set("row-1")}>
                  <Text style={{ fontSize: 12.5, color: token("foreground") }}>{t("ai.solidPanelRow1")}</Text>
                </PanelRow>
                <PanelRow chosen={solidRow() === "row-2"} onPress={() => solidRow.set("row-2")}>
                  <Text style={{ fontSize: 12.5, color: token("foreground") }}>{t("ai.solidPanelRow2")}</Text>
                </PanelRow>
              </View>
            </AgentPanel>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("ai.solidPanelChosen", { value: solidRow() })}</Text>
            <Questionnaire>
              <QuestionnaireProgress>{t("ai.solidQuestionProgress")}</QuestionnaireProgress>
              <QuestionnaireItem>
                <QuestionnaireTitle>{t("ai.solidQuestionTitle")}</QuestionnaireTitle>
                <QuestionnaireDescription>{t("ai.solidQuestionBody")}</QuestionnaireDescription>
                <QuestionnaireChoices role="radiogroup" accessibilityLabel={t("ai.solidQuestionGroup")}>
                  <QuestionnaireChoice type="radio" accessibilityLabel={t("ai.solidChoiceOne")} checked={solidChoice() === "clear"} onPress={() => solidChoice.set("clear")}>
                    <Text style={{ fontSize: 14, color: token("foreground") }}>{t("ai.solidChoiceOne")}</Text>
                    <QuestionnaireChoiceDescription>{t("ai.solidChoiceOneDetail")}</QuestionnaireChoiceDescription>
                  </QuestionnaireChoice>
                  <QuestionnaireChoice type="radio" accessibilityLabel={t("ai.solidChoiceTwo")} checked={solidChoice() === "ink"} onPress={() => solidChoice.set("ink")} shortcut="2">
                    <Text style={{ fontSize: 14, color: token("foreground") }}>{t("ai.solidChoiceTwo")}</Text>
                    <QuestionnaireChoiceDescription>{t("ai.solidChoiceTwoDetail")}</QuestionnaireChoiceDescription>
                  </QuestionnaireChoice>
                </QuestionnaireChoices>
                <QuestionnaireActions>
                  <QuestionnairePrevious label={t("ai.solidPrevious")} />
                  <QuestionnaireNext label={t("ai.solidNext")} onPress={() => solidAnswer.set(solidChoice())} />
                  <QuestionnaireSubmit label={t("ai.solidSubmit")} onPress={() => solidAnswer.set(solidChoice())} />
                </QuestionnaireActions>
              </QuestionnaireItem>
            </Questionnaire>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{solidAnswer() ? t("ai.solidAnswer", { value: solidAnswer() }) : t("ai.solidAnswer", { value: "—" })}</Text>
          </Pane>
        </View>
      </Section>

      <Section
        title={t("ai.transcript.title")}
        detail={t("ai.transcript.detail")}
        right={
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{streaming() ? t("ai.streaming") : t("ai.ready")}</Text>
            <Button
              label={streaming() ? t("ai.finish") : t("ai.run")}
              variant={streaming() ? "primary" : "secondary"}
              size="sm"
              icon={streaming() ? "pause" : "play"}
              onPress={() => streaming.set(!streaming())}
              testID="ai-turn-button"
            />
          </View>
        }
      >
        <View style={{ flexDirection: narrow() ? "column" : "row", flexWrap: "wrap", gap: 14, alignItems: narrow() ? "stretch" : "flex-start" }}>
          <Pane style={{ flexBasis: narrow() ? "auto" : 620, flexGrow: narrow() ? 0 : 2, minWidth: narrow() ? 0 : 340, width: narrow() ? "100%" : undefined, padding: 14, gap: 12 }}>
            <View style={{ flexDirection: narrow() ? "column" : "row", flexWrap: "wrap", alignItems: narrow() ? "stretch" : "center", gap: 8 }}>
              <ModelSelector
                compact
                models={models()}
                value={model()}
                onChange={(id) => model.set(id)}
                effort={effort()}
                onEffortChange={(next) => effort.set(next)}
                efforts={["high", "low"]}
                label={t("ai.modelLabel")}
                modelLabel={t("ai.modelLabel")}
                effortLabel={t("ai.effortLabel")}
                effortLabels={{ high: t("ai.effortHigh"), low: t("ai.effortLow") }}
              />
              <View style={{ flex: 1 }} />
              <Context
                used={streaming() ? 4600 : 5120}
                total={8192}
                label={t("ai.contextLabel")}
                usageLabel={(used, total) => t("ai.contextTokens", { used, total })}
                breakdown={[
                  { label: t("ai.contextConversation"), value: 3800 },
                  { label: t("ai.contextAttachments"), value: 700 },
                  { label: t("ai.contextSystem"), value: 620 },
                ]}
              />
            </View>

            <View testID="ai-chat-wrap" style={{ height: narrow() ? 560 : 540 }}>
              <Chat
                testID="ai-chat"
                accessibilityLabel={t("ai.chatLabel")}
                conversationLabel={t("ai.conversation")}
                jumpLabel={t("ai.jumpToLatest")}
                composer={
                  <PromptInput
                    testID="ai-prompt"
                    inputTestID="ai-prompt-input"
                    value={prompt()}
                    onChange={prompt.set}
                    onSubmit={(payload) => {
                      submitted.set(payload.text);
                      prompt.set("");
                      attachments.set([]);
                    }}
                    attachments={attachments()}
                    onRemoveAttachment={() => attachments.set([])}
                    placeholder={t("ai.promptPlaceholder")}
                    submitLabel={t("ai.promptSubmit")}
                    stopLabel={t("ai.promptStop")}
                    removeAttachmentLabel={(name) => t("ai.removeAttachment", { name })}
                    hint={t("ai.promptHint")}
                    accessibilityLabel={t("ai.promptPlaceholder")}
                    footer={
                      <Suggestion
                        title={t("ai.suggestionTitle")}
                        suggestions={[t("ai.suggestionOne"), t("ai.suggestionTwo"), t("ai.suggestionThree")]}
                        onSelect={(option) => prompt.set(option.label)}
                      />
                    }
                  />
                }
              >
                <Marker label={t("ai.markerEarlier")} icon="clock" variant="default" />
                <Message align="end">
                  <MessageAvatar name={t("ai.userLabel")} />
                  <MessageContent align="end">
                    <MessageHeader name={t("ai.userLabel")} detail={t("ai.assistantDetail")} align="end" />
                    <Bubble align="end">
                      <BubbleContent variant="secondary" align="end">
                        <Text style={{ fontSize: 14, lineHeight: 22.75, color: token("foreground") }}>{t("ai.userMessage")}</Text>
                      </BubbleContent>
                    </Bubble>
                  </MessageContent>
                </Message>

                <Message align="start">
                  <MessageAvatar name={t("ai.assistantName")} icon="sparkles" />
                  <MessageContent align="start">
                    <MessageHeader name={t("ai.assistantName")} detail={t("ai.assistantDetail")} icon="sparkles" />
                    <Reasoning
                      streaming={streaming()}
                      duration={4200}
                      title={t("ai.reasoningTitle")}
                      streamingLabel={t("ai.reasoningStreaming")}
                      streamingDescription={t("ai.reasoningStreamingDescription")}
                      streamingStatusLabel={t("ai.reasoningStatusStreaming")}
                      durationLabel={streaming() ? undefined : t("ai.reasoningDone")}
                    >
                      <View style={{ paddingHorizontal: 10, paddingBottom: 9 }}>
                        <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{t("ai.reasoningBody")}</Text>
                      </View>
                    </Reasoning>
                    <Plan
                      title={t("ai.planTitle")}
                      progressLabel={(done, total) => t("ai.stepsCount", { done, total })}
                      steps={[
                        { id: "p1", title: t("ai.planStep1"), status: step(1) },
                        { id: "p2", title: t("ai.planStep2"), status: step(2) },
                        { id: "p3", title: t("ai.planStep3"), status: step(3) },
                      ]}
                    />
                    <Tool
                      title={t("ai.toolTitle")}
                      status={toolStatus()}
                      input={t("ai.toolInput")}
                      output={t("ai.toolOutput")}
                      inputLabel={t("ai.toolInputLabel")}
                      outputLabel={t("ai.toolOutputLabel")}
                      copyLabel={t("ai.codeCopy")}
                      copiedLabel={t("ai.codeCopied")}
                      statusLabels={{ running: t("ai.toolRunning"), done: t("ai.toolDone"), error: t("ai.statusError"), denied: t("ai.statusDenied") }}
                      defaultOpen
                    />
                    <ChainOfThought
                      title={t("ai.cotTitle")}
                      progressLabel={(done, total) => t("ai.stepsCount", { done, total })}
                      defaultOpen
                      steps={[
                        { id: "c1", title: t("ai.cotStep1"), detail: t("ai.cotStep1Detail"), status: "success" },
                        { id: "c2", title: t("ai.cotStep2"), detail: t("ai.cotStep2Detail"), status: streaming() ? "running" : "success" },
                        { id: "c3", title: t("ai.cotStep3"), status: streaming() ? "pending" : "success" },
                      ]}
                    />
                    <Task
                      title={t("ai.taskTitle")}
                      description={t("ai.taskBody")}
                      status={streaming() ? "running" : "done"}
                      items={[
                        { id: "t1", title: t("ai.taskItem1"), status: "done" },
                        { id: "t2", title: t("ai.taskItem2"), status: step(2) },
                        { id: "t3", title: t("ai.taskItem3"), status: step(3) },
                      ]}
                    />
                    <Queue
                      title={t("ai.queueTitle")}
                      progressLabel={(done, total) => t("ai.queueProgress", { done, total })}
                      items={[
                        { id: "q1", title: t("ai.queueItem1"), status: "done" },
                        { id: "q2", title: t("ai.queueItem2"), status: step(2), detail: t("ai.queueDetail") },
                        { id: "q3", title: t("ai.queueItem3"), status: step(3) },
                      ]}
                    />
                    <Bubble align="start">
                      <BubbleContent variant="default" align="start">
                        <View style={{ gap: 6 }}>
                          <Text style={{ fontSize: 14, lineHeight: 22.75, color: token("foreground") }}>{t("ai.reply")}</Text>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                            <InlineCitation
                              index={1}
                              source={{ id: "s1", title: t("ai.sourceOne"), url: DOC_URL, snippet: t("ai.sourceOneSnippet") }}
                              label={t("ai.citation")}
                            />
                            <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("ai.inlineNote")}</Text>
                          </View>
                        </View>
                      </BubbleContent>
                      <BubbleReactions
                        reactions={[
                          { id: "up", label: t("ai.helpful"), count: helpful(), active: true },
                          { id: "down", label: t("ai.notQuite"), count: 0 },
                        ]}
                        onToggle={(id) => helpful.set(id === "up" ? helpful() + 1 : helpful())}
                      />
                    </Bubble>
                    <Sources
                      title={t("ai.sourcesTitle")}
                      defaultExpanded="s1"
                      sources={[
                        { id: "s1", title: t("ai.sourceOne"), url: DOC_URL, snippet: t("ai.sourceOneSnippet"), icon: "layers" },
                        { id: "s2", title: t("ai.sourceTwo"), url: DOC_URL, snippet: t("ai.sourceTwoSnippet"), icon: "palette" },
                      ]}
                    />
                    <Confirmation
                      title={t("ai.confirmTitle")}
                      description={t("ai.confirmBody")}
                      status={decision()}
                      approveLabel={t("ai.approve")}
                      denyLabel={t("ai.deny")}
                      approvedLabel={t("ai.approved")}
                      deniedLabel={t("ai.denied")}
                      onStatusChange={(next) => decision.set(next)}
                    />
                    <Text testID="ai-decision" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("ai.decision", { value: decisionLabel() })}</Text>
                    <Subagent
                      name={t("ai.subagentName")}
                      description={t("ai.subagentBody")}
                      status={streaming() ? "running" : "done"}
                      statusLabels={{ running: t("ai.toolRunning"), done: t("ai.toolDone"), error: t("ai.statusError"), denied: t("ai.statusDenied") }}
                      defaultOpen
                      steps={[
                        { id: "sa1", title: t("ai.subagentStep1"), status: "success" },
                        { id: "sa2", title: t("ai.subagentStep2"), status: streaming() ? "running" : "success" },
                        { id: "sa3", title: t("ai.subagentStep3"), status: streaming() ? "pending" : "success" },
                      ]}
                    />
                    <MessageFooter>
                      <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("ai.edited")}</Text>
                    </MessageFooter>
                  </MessageContent>
                </Message>
              </Chat>
            </View>
            <Text testID="ai-submitted" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
              {submitted() ? t("ai.promptSent", { value: submitted() }) : t("ai.promptEmpty")}
            </Text>
          </Pane>

          <View style={{ flexBasis: narrow() ? "auto" : 330, flexGrow: narrow() ? 0 : 1, minWidth: narrow() ? 0 : 280, width: narrow() ? "100%" : undefined, gap: 14 }}>
            <Pane style={{ padding: 14, gap: 10 }}>
              <Text style={{ fontSize: 14, fontWeight: "600", color: token("card-foreground") }}>{t("ai.side.title")}</Text>
              <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{t("ai.side.detail")}</Text>
              <Trace title={t("ai.traceTitle")} description={t("ai.traceDescription")} status="success" defaultOpen>
                <View style={{ paddingHorizontal: 10, paddingBottom: 9 }}>
                  <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{t("ai.traceBody")}</Text>
                </View>
              </Trace>
              <CodeBlock
                lines={[t("ai.codeLineOne"), t("ai.codeLineTwo"), t("ai.codeLineThree")]}
                showLineNumbers
                testID="ai-code"
              >
                <CodeBlockHeader>
                  <CodeBlockTitle language="ts">{t("ai.codeTitle")}</CodeBlockTitle>
                  <CodeBlockActions>
                    <CodeBlockCopyButton label={t("ai.codeCopy")} copiedLabel={t("ai.codeCopied")} />
                  </CodeBlockActions>
                </CodeBlockHeader>
                <CodeBlockContent />
                <CodeBlockFooter>
                  <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("ai.codeFooter")}</Text>
                </CodeBlockFooter>
              </CodeBlock>
            </Pane>

            <Pane style={{ padding: 14, gap: 10 }}>
              <FileTree
                title={t("ai.fileTreeTitle")}
                selected={selectedFile()}
                onSelect={(file) => selectedFile.set(file.path)}
                files={[
                  { path: "src/sg/kit/ai.tsx", status: "added" },
                  { path: "src/sg/kit/ai.test.tsx", status: "added" },
                  { path: "src/sg/index.ts", status: "modified" },
                  { path: "src/pages/old.tsx", status: "deleted" },
                  { path: "src/pages/settings.tsx", status: "renamed" },
                ]}
              />
              <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>
                {selectedFile() ? t("ai.fileSelected", { value: selectedFile() ?? "" }) : t("ai.fileNone")}
              </Text>
              <TestResults
                title={t("ai.testsTitle")}
                summaryLabel={(passed, failed, skipped) => t("ai.testsSummary", { passed, failed, skipped })}
                passedLabel={t("ai.testsPassed")}
                failedLabel={t("ai.testsFailed")}
                defaultOpen
                results={[
                  { id: "r1", name: t("ai.testPass"), status: "passed", duration: 12 },
                  { id: "r2", name: t("ai.testFail"), status: "failed", duration: 31, message: t("ai.testFailure") },
                  { id: "r3", name: t("ai.testSkip"), status: "skipped" },
                ]}
              />
              <Terminal
                title={t("ai.terminalTitle")}
                status={streaming() ? "running" : "done"}
                statusLabels={{ running: t("ai.toolRunning"), done: t("ai.toolDone"), error: t("ai.terminalFailed"), idle: t("ai.terminalIdle") }}
                lines={[
                  { id: "l1", kind: "command", text: t("ai.terminalCommand") },
                  { id: "l2", kind: "output", text: t("ai.terminalOutput") },
                  { id: "l3", kind: "success", text: t("ai.terminalDone") },
                ]}
              />
              <StackTrace
                title={t("ai.stackTitle")}
                framesLabel={(count) => t("ai.stackFrames", { count })}
                defaultOpen
                frames={[
                  { file: "src/sg/kit/ai.tsx", line: 410, column: 9, functionName: "PromptInput", code: t("ai.stackFrameCode"), current: true },
                  { file: "src/sg/kit/overlays.tsx", line: 198, functionName: "Popover" },
                ]}
              />
              <Checkpoint
                title={t("ai.checkpointTitle")}
                description={t("ai.checkpointBody")}
                time={t("ai.checkpointTime")}
                status={restored() ? "restored" : "ready"}
                restoreLabel={t("ai.restore")}
                restoredLabel={t("ai.restored")}
                onRestore={() => restored.set(true)}
              />
              <Attachment status="done" style={{ width: "100%" }}>
                <AttachmentMedia icon="file-text" status="done" />
                <AttachmentContent>
                  <AttachmentTitle>{t("ai.attachmentName")}</AttachmentTitle>
                  <AttachmentDescription>{t("ai.attachmentDetail")}</AttachmentDescription>
                </AttachmentContent>
                <AttachmentActions>
                  <AttachmentAction icon="x" label={t("ai.attachmentRemove")} onPress={() => attachments.set([])} />
                </AttachmentActions>
              </Attachment>
            </Pane>
          </View>
        </View>
      </Section>
    </View>
  );
}
