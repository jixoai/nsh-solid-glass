// Keyboard, accessibility and disclosure fixture for the AI family: each
// section has an onFocusIn tracker and a plain-text readout, so
// `ai-a11y.test.tsx` walks the real Tab order and presses real keys. It is a
// test fixture, not an export.

import { mount, signal, Text, token, View, type JSX } from "nsh";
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
  Checkpoint,
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
  Confirmation,
  Context,
  FileTree,
  InlineCitation,
  ModelSelector,
  PromptInput,
  Reasoning,
  Sources,
  StackTrace,
  Subagent,
  Suggestion,
  TestResults,
  Tool,
  Trace,
  type ConfirmationStatus,
} from "./ai";
import {
  AskCard,
  Composer,
  ComposerPick,
  Questionnaire,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  StepGroup,
  StepRow,
  Tag,
  TurnStatus,
} from "./solid-ai";

const focus = signal("none");
const log = signal<string[]>([]);

const composerText = signal("");
const composerRunning = signal(false);
const composerSent = signal("none");
const composerStops = signal(0);

const promptText = signal("");
const promptLoading = signal(false);
const promptSent = signal("none");
const promptStops = signal(0);

const confirmation = signal<ConfirmationStatus>("pending");
const model = signal("nova-fast");
const effort = signal("low");
const pick = signal("b");
const file = signal<string | null>(null);
const choice = signal("alpha");
const suggestion = signal("none");
const restored = signal("no");

const codeCopy = signal("no");
const bubbleReaction = signal("none");
const sourceOpen = signal("none");

const stepDone = { id: "s1", label: "Read the config", status: "done" as const, detail: "cat theme/solid-glass.json", output: "82 tokens" };
const groupSteps = [
  { id: "g1", label: "Read one", status: "done" as const, detail: "one detail" },
  { id: "g2", label: "Read two", status: "done" as const, detail: "two detail", patch: "diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-const a = 1;\n+const a = 2;\n" },
];
const labelledGroupSteps = [
  { id: "l1", label: "Read alpha", status: "done" as const },
  { id: "l2", label: "Read beta", status: "done" as const },
];
const singleGroupSteps = [{ id: "o1", label: "Single read", status: "done" as const, detail: "one detail" }];
const subagentSteps = [{ id: "sa1", title: "Read the test", detail: "test detail", status: "success" as const }];
const inlineSource = { id: "s1", title: "Native notes", snippet: "Keep the transcript anchored." };
const citationSource = { id: "s2", title: "Inline source", url: "https://docs.example.test/inline", snippet: "Inline snippet text." };

function Section(props: { id: string; title: string; children?: JSX.Element }) {
  return (
    <View testID={`a11y-${props.id}-section`} onFocusIn={() => focus.set(props.id)} style={{ gap: 4 }}>
      <Text style={{ fontSize: 10.5, fontWeight: "600", color: token("muted-foreground") }}>{props.title}</Text>
      {props.children}
    </View>
  );
}

function Gallery() {
  return (
    <View style={{ width: 780, padding: 16, gap: 10, backgroundColor: token("background") }}>
      <Text testID="a11y-focus">{`Focus: ${focus()}`}</Text>
      <Text testID="a11y-log">{`log=${log().join(",")}`}</Text>
      <Text testID="a11y-composer-out">{`composer sent=${composerSent()} stops=${composerStops()}`}</Text>
      <Text testID="a11y-prompt-out">{`prompt sent=${promptSent()} stops=${promptStops()}`}</Text>
      <Text testID="a11y-state-out">{`confirm=${confirmation()} model=${model()} effort=${effort()} pick=${pick()} file=${file() ?? "none"} choice=${choice()} suggestion=${suggestion()} restored=${restored()} copy=${codeCopy()} reaction=${bubbleReaction()} source=${sourceOpen()}`}</Text>

      <Section id="composer" title="COMPOSER">
        <Composer
          testID="a11y-composer"
          value={composerText()}
          onValueChange={composerText.set}
          onSubmit={(value) => {
            composerSent.set(value);
            composerText.set("");
            log.update((entries) => [...entries, `composer-send:${value}`]);
          }}
          onStop={() => composerStops.update((count) => count + 1)}
          running={composerRunning()}
          placeholder="Ask a question"
          textareaProps={{ id: "a11y-composer-input", accessibilityLabel: "Composer input" }}
          sendLabel="Send message"
          stopLabel="Stop message"
          style={{ width: 360 }}
        />
        <View role="button" accessibilityLabel="Arm composer" onPress={() => { composerRunning.set(true); composerText.set(""); focus.set("none"); }} style={{ padding: 4 }}>
          <Text style={{ fontSize: 11, color: token("foreground") }}>Arm composer</Text>
        </View>
        <View role="button" accessibilityLabel="Reset composer" onPress={() => { composerRunning.set(false); composerText.set(""); focus.set("none"); }} style={{ padding: 4 }}>
          <Text style={{ fontSize: 11, color: token("foreground") }}>Reset composer</Text>
        </View>
      </Section>

      <Section id="prompt" title="PROMPT INPUT">
        <PromptInput
          testID="a11y-prompt"
          inputTestID="a11y-prompt-input"
          value={promptText()}
          onChange={promptText.set}
          onSubmit={(payload) => {
            promptSent.set(payload.text);
            promptText.set("");
            log.update((entries) => [...entries, `prompt-send:${payload.text}`]);
          }}
          loading={promptLoading()}
          onStop={() => promptStops.update((count) => count + 1)}
          placeholder="Send a message"
          submitLabel="Send prompt"
          stopLabel="Stop generation"
          style={{ width: 360 }}
        />
        <View role="button" accessibilityLabel="Arm prompt" onPress={() => { promptLoading.set(true); promptText.set(""); focus.set("none"); }} style={{ padding: 4 }}>
          <Text style={{ fontSize: 11, color: token("foreground") }}>Arm prompt</Text>
        </View>
        <View role="button" accessibilityLabel="Reset prompt" onPress={() => { promptLoading.set(false); promptText.set(""); focus.set("none"); }} style={{ padding: 4 }}>
          <Text style={{ fontSize: 11, color: token("foreground") }}>Reset prompt</Text>
        </View>
      </Section>

      <PromptInput
        testID="a11y-prompt-disabled"
        inputTestID="a11y-prompt-disabled-input"
        disabled
        placeholder="Disabled prompt"
        submitLabel="Send disabled"
        stopLabel="Stop disabled"
        style={{ width: 360 }}
      />

      <Section id="reasoning" title="REASONING">
        <Reasoning testID="a11y-reasoning" title="Reasoning" onOpenChange={(open) => log.update((entries) => [...entries, `reasoning:${open}`])}>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>Reasoning body text</Text>
        </Reasoning>
      </Section>

      <Section id="tool" title="TOOL">
        <Tool testID="a11y-tool" title="run_tests" status="running" input="suite: ai" output="12 passed" />
      </Section>

      <Section id="step" title="STEP">
        <StepRow testID="a11y-step" step={stepDone} />
      </Section>

      <Section id="group" title="STEP GROUP">
        <StepGroup testID="a11y-group" steps={groupSteps} summary="Ran two steps" />
        <StepGroup testID="a11y-group-labelled" steps={labelledGroupSteps} summary="Ran two steps" accessibilityLabel="Summary of reads" />
        <StepGroup testID="a11y-group-single" steps={singleGroupSteps} accessibilityLabel="One read" />
      </Section>

      <Section id="trace" title="TRACE">
        <Trace testID="a11y-trace" title="Loaded context" description="4 files" status="success">
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>Trace content text</Text>
        </Trace>
      </Section>

      <Section id="stack" title="STACK TRACE">
        <StackTrace testID="a11y-stack" frames={[{ file: "src/sg/kit/ai.tsx", line: 410, column: 9, code: "submit();", current: true }]} />
      </Section>

      <Section id="tests" title="TEST RESULTS">
        <TestResults testID="a11y-tests" results={[{ id: "r1", name: "prompt input sends", status: "passed" }, { id: "r2", name: "confirmation denies", status: "failed", message: "expected Denied" }]} />
      </Section>

      <Section id="subagent" title="SUBAGENT">
        <Subagent testID="a11y-subagent" name="Research agent" status="running" steps={subagentSteps} />
      </Section>

      <Section id="turn" title="TURN STATUS">
        <TurnStatus activity="thinking" label="Thinking" tokens={10} tokensLabel="tokens" testID="a11y-turn">
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>Turn hidden step</Text>
        </TurnStatus>
        <TurnStatus activity="thinking" label="Quiet status" tokens={10} tokensLabel="tokens" testID="a11y-quiet-turn" />
      </Section>

      <Section id="confirm" title="CONFIRMATION">
        <Confirmation
          testID="a11y-confirm"
          title="Write the generated files?"
          description="Three files change."
          status={confirmation()}
          onStatusChange={(next) => {
            confirmation.set(next);
            log.update((entries) => [...entries, `confirm:${next}`]);
          }}
        />
        <View role="button" accessibilityLabel="Reset confirmation" onPress={() => { confirmation.set("pending"); focus.set("none"); }} style={{ padding: 4 }}>
          <Text style={{ fontSize: 11, color: token("foreground") }}>Reset confirmation</Text>
        </View>
      </Section>

      <Section id="ask" title="ASK CARD">
        <AskCard testID="a11y-ask" question="Ship the change?" options={["Ship it", "Wait"]} onAnswer={(option) => log.update((entries) => [...entries, `ask:${option}`])} />
        <AskCard testID="a11y-ask-record" question="Record only?" options={["Yes"]} />
      </Section>

      <Section id="checkpoint" title="CHECKPOINT">
        <Checkpoint testID="a11y-checkpoint" title="Before the refactor" description="12 messages" onRestore={() => restored.set("yes")} />
      </Section>

      <Section id="suggestion" title="SUGGESTION">
        <Suggestion testID="a11y-suggestion" title="Try asking" suggestions={["Summarize the thread", "Explain the last step"]} value={suggestion()} onSelect={(option) => suggestion.set(option.id)} />
      </Section>

      <Section id="tree" title="FILE TREE">
        <FileTree testID="a11y-tree" files={[{ path: "src/sg/kit/ai.tsx", status: "modified" }, { path: "src/sg/kit/ai.test.tsx", status: "added" }]} selected={file()} onSelect={(entry) => file.set(entry.path)} />
      </Section>

      <Section id="sources" title="SOURCES">
        <Sources testID="a11y-sources" sources={[inlineSource]} onOpen={(entry) => sourceOpen.set(entry.id)} />
      </Section>

      <Section id="context" title="CONTEXT">
        <Context testID="a11y-context" used={48200} total={128000} breakdown={[{ label: "Conversation", value: 31200 }]} />
      </Section>

      <Section id="citation" title="INLINE CITATION">
        <InlineCitation testID="a11y-citation" source={citationSource} index={1} label="Source one" openLabel="Open source" onOpenSource={() => sourceOpen.set("citation-open")} />
      </Section>

      <Section id="questionnaire" title="QUESTIONNAIRE">
        <Questionnaire testID="a11y-questionnaire">
          <QuestionnaireChoices role="radiogroup" accessibilityLabel="Answer choices">
            <QuestionnaireChoice testID="a11y-choice-alpha" type="radio" checked={choice() === "alpha"} onPress={() => choice.set("alpha")}>
              Alpha
            </QuestionnaireChoice>
            <QuestionnaireChoice testID="a11y-choice-beta" type="radio" checked={choice() === "beta"} onPress={() => choice.set("beta")}>
              Beta
            </QuestionnaireChoice>
            <QuestionnaireChoice testID="a11y-choice-locked" type="radio" checked={choice() === "gamma"} disabled onPress={() => choice.set("gamma")}>
              Gamma
            </QuestionnaireChoice>
            <QuestionnaireChoice
              testID="a11y-choice-element"
              type="radio"
              accessibilityLabel="Clean element choice"
              checked={choice() === "element"}
              onPress={() => choice.set("element")}
            >
              <Text style={{ fontSize: 14, color: token("foreground") }}>Element title</Text>
              <QuestionnaireChoiceDescription>Element detail</QuestionnaireChoiceDescription>
            </QuestionnaireChoice>
            <QuestionnaireChoice testID="a11y-choice-plain" type="radio" checked={choice() === "plain"} onPress={() => choice.set("plain")}>
              <Text style={{ fontSize: 14, color: token("foreground") }}>Plain title</Text>
              <QuestionnaireChoiceDescription>Plain detail</QuestionnaireChoiceDescription>
            </QuestionnaireChoice>
          </QuestionnaireChoices>
        </Questionnaire>
      </Section>

      <Section id="model" title="MODEL SELECTOR">
        <ModelSelector
          testID="a11y-model"
          label="Model choice"
          models={[
            { id: "nova-pro", title: "Nova Pro" },
            { id: "nova-fast", title: "Nova Fast", detail: "Low latency" },
            { id: "nova-mini", title: "Nova Mini", disabled: true },
            { id: "nova-lab", title: "Nova Lab" },
          ]}
          value={model()}
          onChange={(id) => {
            model.set(id);
            log.update((entries) => [...entries, `model:${id}`]);
          }}
          efforts={["low", "high"]}
          effort={effort()}
          onEffortChange={(next) => {
            effort.set(next);
            log.update((entries) => [...entries, `effort:${next}`]);
          }}
        />
        <ComposerPick
          testID="a11y-pick"
          label="Mode"
          value={pick()}
          options={[{ value: "alpha", label: "Alpha", hint: "Alpha hint" }, { value: "beta", label: "Beta" }, { value: "gamma", label: "Gamma", disabled: true }, { value: "delta", label: "Delta" }]}
          onValueChange={(value) => {
            pick.set(value);
            log.update((entries) => [...entries, `pick:${value}`]);
          }}
        />
      </Section>

      <Section id="copy" title="CODE COPY">
        <CodeBlock testID="a11y-code" code="const answer = 42;">
          <CodeBlockHeader>
            <CodeBlockTitle>answer.ts</CodeBlockTitle>
            <CodeBlockActions>
              <CodeBlockCopyButton testID="a11y-copy" onCopy={() => codeCopy.set("yes")} />
            </CodeBlockActions>
          </CodeBlockHeader>
          <CodeBlockContent />
        </CodeBlock>
      </Section>

      <Section id="attachment" title="ATTACHMENT">
        <Attachment testID="a11y-attachment" state="done">
          <AttachmentMedia icon="file-text" state="done" />
          <AttachmentContent>
            <AttachmentTitle>spec.md</AttachmentTitle>
            <AttachmentDescription state="uploading">Uploading spec</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction icon="x" label="Remove spec" onPress={() => log.update((entries) => [...entries, "remove-spec"])} />
          </AttachmentActions>
        </Attachment>
        <Tag testID="a11y-tag" icon="file-text" error="Upload failed" onRemove={() => log.update((entries) => [...entries, "tag-remove"])} removeLabel="Remove tag">
          Broken
        </Tag>
      </Section>

      <Section id="bubble" title="BUBBLE">
        <Bubble align="start">
          <BubbleContent testID="a11y-bubble" variant="default" onPress={() => log.update((entries) => [...entries, "bubble"])} accessibilityLabel="Selectable bubble">
            <Text style={{ fontSize: 12, color: token("foreground") }}>Bubble text</Text>
          </BubbleContent>
          <BubbleReactions reactions={[{ id: "up", label: "Helpful", count: 2, active: true }]} onToggle={(id) => bubbleReaction.set(id)} />
        </Bubble>
      </Section>
    </View>
  );
}

mount(Gallery);
