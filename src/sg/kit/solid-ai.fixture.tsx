// The live gallery `solid-ai.test.tsx` drives. Every upstream-parity component
// is mounted and its interactions write plain text, so the tests assert what a
// person sees rather than a style object.

import { mount, signal, Text, token, View } from "nsh";
import {
  Attachment,
  AttachmentContent,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "./ai";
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
} from "./solid-ai";

const PATCH = "diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1,2 +1,2 @@\n-const a = 1;\n+const a = 2;\n+const b = 3;\n";

const text = signal("");
const submitted = signal("nothing");
const mode = signal("balanced");
const tokens = signal(482);
const answered = signal("none");
const tag = signal(true);
const chosen = signal("row-1");
const checked = signal("clear");
const questionnaireAnswer = signal("none");

const steps: Step[] = [
  { id: "s1", label: "Read theme/solid-glass.json", status: "done", detail: "cat theme/solid-glass.json", output: "82 tokens" },
  { id: "s2", label: "Edited src/sg/materials.ts", status: "done", patch: PATCH },
  { id: "s3", label: "Running the gates", status: "running", output: "nsh check" },
];

function Gallery() {
  return (
    <View style={{ width: 1180, padding: 14, gap: 14, flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start" }}>
      <View style={{ width: 520, gap: 8 }}>
        <Text style={{ fontSize: 11, fontWeight: "600", color: token("muted-foreground") }}>COMPOSER</Text>
        <Composer
          testID="composer"
          value={text()}
          onValueChange={(value) => text.set(value)}
          onSubmit={(value) => {
            submitted.set(value);
            text.set("");
          }}
          placeholder="Ask about the glass edge"
          textareaProps={{ id: "composer-input", accessibilityLabel: "Composer input" }}
          sendLabel="Send message"
          stopLabel="Stop message"
          tags={<Tag icon="file-text">{mode()}</Tag>}
        />
        <ComposerFooter>
          <ComposerPick
            testID="mode-pick"
            label="Mode"
            value={mode()}
            options={[
              { value: "balanced", label: "Balanced", hint: "Thoughtful" },
              { value: "fast", label: "Fast" },
            ]}
            onValueChange={(value) => mode.set(value)}
          />
          <ComposerFooterEnd>
            <Text testID="composer-submitted" style={{ fontSize: 11, color: token("muted-foreground") }}>{`Submitted: ${submitted()}`}</Text>
          </ComposerFooterEnd>
        </ComposerFooter>

        <Text style={{ fontSize: 11, fontWeight: "600", color: token("muted-foreground") }}>TURN STATUS</Text>
        <TurnStatus activity="thinking" label="Thinking" since={Date.now() - 4200} tokens={tokens()} tokensLabel="tokens" testID="turn-status">
          <OutputBlock label="Output" text="A live step" />
        </TurnStatus>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <StatusGlyph activity="searching" testID="glyph" />
          <RollingNumber value={tokens()} testID="rolling" style={{ fontSize: 12, color: token("muted-foreground") }} />
        </View>

        <Text style={{ fontSize: 11, fontWeight: "600", color: token("muted-foreground") }}>STEPS</Text>
        <StepGroup steps={steps} defaultOpen testID="step-group" />
        <StepList steps={steps.slice(0, 2)} testID="step-list" />
        <StepRow step={steps[0]} testID="step-row" />
        <DiffStats added={2} removed={1} />
        <DiffView patch={PATCH} maxHeight={120} testID="diff-view" />
        <OutputBlock label="Output" text="12 passed" testID="output-block" />

        <Text style={{ fontSize: 11, fontWeight: "600", color: token("muted-foreground") }}>ASK AND CONTEXT</Text>
        <AskCard testID="ask-card" question="Ship the parity change?" options={["Ship it", "Wait"]} onAnswer={(option) => answered.set(option)} />
        <Text testID="ask-answer" style={{ fontSize: 11, color: token("muted-foreground") }}>{`Answered: ${answered()}`}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <ContextRing
            testID="context-ring"
            used={48200}
            window={128000}
            title="Context window"
            parts={[
              { key: "conversation", label: "Conversation", tokens: 31200, tint: token("brand") },
              { key: "files", label: "Files", tokens: 12000, tint: token("status-done") },
            ]}
          />
          <Text style={{ fontSize: 11, color: token("muted-foreground") }}>Context ring</Text>
        </View>
      </View>

      <View style={{ width: 420, gap: 8 }}>
        <Text style={{ fontSize: 11, fontWeight: "600", color: token("muted-foreground") }}>NOTICES AND TAGS</Text>
        <TaskNotice
          testID="task-notice"
          notices={[
            { id: "n1", title: "Tests finished", status: "completed", note: "4.2 s" },
            { id: "n2", title: "Build failed", status: "failed" },
            { id: "n3", title: "Subagent stopped", status: "stopped" },
          ]}
        />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <DotLoader testID="dot-loader" />
          <Text style={{ fontSize: 11, color: token("muted-foreground") }}>Still running</Text>
        </View>
        <If when={tag()}>
          <Tag icon="file-text" onRemove={() => tag.set(false)} removeLabel="Remove tag">
            tokens.json
          </Tag>
        </If>
        <Tag icon="file-text" progress={0.42}>
          Uploading
        </Tag>
        <Tag icon="file-text" error="Upload failed">
          Broken
        </Tag>

        <Text style={{ fontSize: 11, fontWeight: "600", color: token("muted-foreground") }}>PANEL</Text>
        <AgentPanel title="Agent activity" onClose={() => undefined} testID="agent-panel">
          <View style={{ padding: 4, gap: 2 }}>
            <PanelRow testID="panel-row-1" chosen={chosen() === "row-1"} onPress={() => chosen.set("row-1")}>
              <Text style={{ fontSize: 12.5, color: token("foreground") }}>Read the request</Text>
            </PanelRow>
            <PanelRow testID="panel-row-2" chosen={chosen() === "row-2"} onPress={() => chosen.set("row-2")}>
              <Text style={{ fontSize: 12.5, color: token("foreground") }}>Map the components</Text>
            </PanelRow>
          </View>
        </AgentPanel>
        <Text testID="panel-chosen" style={{ fontSize: 11, color: token("muted-foreground") }}>{`Chosen: ${chosen()}`}</Text>

        <Text style={{ fontSize: 11, fontWeight: "600", color: token("muted-foreground") }}>ATTACHMENTS</Text>
        <AttachmentGroup>
          <Attachment size="sm" state="done">
            <AttachmentMedia icon="file-text" state="done" />
            <AttachmentContent>
              <AttachmentTitle>tokens.json</AttachmentTitle>
            </AttachmentContent>
            <AttachmentTrigger label="Open tokens" onPress={() => answered.set("opened")} />
          </Attachment>
        </AttachmentGroup>
        <Text testID="attachment-answer" style={{ fontSize: 11, color: token("muted-foreground") }}>{`Opened: ${answered()}`}</Text>

        <Text style={{ fontSize: 11, fontWeight: "600", color: token("muted-foreground") }}>QUESTIONNAIRE</Text>
        <Questionnaire testID="questionnaire">
          <QuestionnaireProgress>Question 1 of 2</QuestionnaireProgress>
          <QuestionnaireItem>
            <QuestionnaireTitle>Which surface?</QuestionnaireTitle>
            <QuestionnaireDescription>Choose the finish.</QuestionnaireDescription>
            <QuestionnaireChoices>
              <QuestionnaireChoice testID="q-clear" type="radio" checked={checked() === "clear"} onPress={() => checked.set("clear")}>
                <Text style={{ fontSize: 14, color: token("foreground") }}>Clear glass</Text>
                <QuestionnaireChoiceDescription>The default pane</QuestionnaireChoiceDescription>
              </QuestionnaireChoice>
              <QuestionnaireChoice testID="q-ink" type="radio" checked={checked() === "ink"} onPress={() => checked.set("ink")} shortcut="2">
                <Text style={{ fontSize: 14, color: token("foreground") }}>Solid ink</Text>
              </QuestionnaireChoice>
            </QuestionnaireChoices>
            <QuestionnaireInput testID="q-input" placeholder="Add a note" accessibilityLabel="Add a note" />
            <QuestionnaireError>Choose one to continue</QuestionnaireError>
            <QuestionnaireActions>
              <QuestionnairePrevious testID="q-previous" label="Previous" />
              <QuestionnaireSkip testID="q-skip" label="Skip" />
              <QuestionnaireNext testID="q-next" label="Next" onPress={() => questionnaireAnswer.set(checked())} />
              <QuestionnaireSubmit testID="q-submit" label="Submit" onPress={() => questionnaireAnswer.set(checked())} />
            </QuestionnaireActions>
          </QuestionnaireItem>
        </Questionnaire>
        <Text testID="q-answer" style={{ fontSize: 11, color: token("muted-foreground") }}>{`Answer: ${questionnaireAnswer()}`}</Text>

        <View role="button" accessibilityLabel="Advance tokens" onPress={() => tokens.set(tokens() + 100)} style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state"), borderRadius: 999, borderCurve: "continuous" }}>
          <Text style={{ fontSize: 10.5, color: token("foreground") }}>Advance tokens</Text>
        </View>
      </View>
    </View>
  );
}

mount(Gallery);
