// The live AI Elements gallery `ai.test.tsx` drives. It mounts every exported
// component from the kit and writes what each interaction did into plain text,
// so the tests assert the app a person sees, never a style object.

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
  type PromptSubmitPayload,
  type ToolStatus,
} from "./ai";

const reactionCount = signal(2);
const autoStreaming = signal(true);
const manualStreaming = signal(true);
const toolStatus = signal<ToolStatus>("running");
const confirmation = signal<ConfirmationStatus>("pending");
const model = signal("nova-pro");
const effort = signal("high");
const selectedSource = signal("none");
const selectedSuggestion = signal("none");
const selectedRowSuggestion = signal("none");
const restored = signal("not restored");
const selectedFile = signal("none");
const codeCopied = signal("no");
const terminalStatus = signal<"running" | "done" | "error" | "idle">("running");
const promptSubmitted = signal("nothing");
const promptLoading = signal(false);
const promptStopped = signal("no");
const promptAttachments = signal([{ id: "a1", name: "notes.md", detail: "12 KB" }]);
const promptText = signal("");

const modelOptions = [
  { id: "nova-pro", title: "Nova Pro", detail: "Long context, best reasoning", icon: "sparkles" as const },
  { id: "nova-fast", title: "Nova Fast", detail: "Low latency", icon: "activity" as const },
  { id: "nova-mini", title: "Nova Mini", detail: "Cheapest", icon: "atom" as const },
];

const source = {
  id: "s1",
  title: "Designing native AI interfaces",
  url: "https://docs.example.test/native-ai",
  snippet: "A transcript should follow the reader until they scroll away, then offer a way back.",
};

const planSteps = [
  { id: "p1", title: "Read the requested files", status: "done" as const },
  { id: "p2", title: "Draft the component map", status: "running" as const },
  { id: "p3", title: "Write the tests", status: "pending" as const },
];

const taskItems = [
  { id: "t1", title: "A transcript that follows the end", status: "done" as const },
  { id: "t2", title: "A composer with attachments", status: "running" as const },
  { id: "t3", title: "Approval before a write", status: "pending" as const },
];

const queued = [
  { id: "q1", title: "Index the repository", status: "done" as const },
  { id: "q2", title: "Run the test suite", status: "running" as const, detail: "3 of 9 files" },
  { id: "q3", title: "Build the native app", status: "pending" as const },
];

const cotSteps = [
  { id: "c1", title: "Read the issue", detail: "Base, patterns and tests", status: "success" as const },
  { id: "c2", title: "Map it to the kit", detail: "Reuse materials and motion", status: "success" as const },
  { id: "c3", title: "Write the fixture", status: "running" as const },
];

const frames = [
  { file: "src/sg/kit/ai.tsx", line: 410, column: 9, functionName: "PromptInput", code: "submit();", current: true },
  { file: "src/sg/kit/overlays.tsx", line: 198, functionName: "Popover" },
  { file: "src/sg/materials.ts", line: 33, functionName: "pane" },
];

const subagentSteps = [
  { id: "sa1", title: "Read the failing test", status: "success" as const },
  { id: "sa2", title: "Patch the composer", status: "running" as const },
];

const terminalLines = [
  { id: "l1", kind: "command" as const, text: "nsh test src/sg/kit/ai.test.tsx" },
  { id: "l2", kind: "output" as const, text: "12 tests, 12 passed" },
  { id: "l3", kind: "success" as const, text: "build: ok" },
];

const testResults = [
  { id: "r1", name: "prompt input sends", status: "passed" as const, duration: 12 },
  { id: "r2", name: "confirmation denies", status: "failed" as const, duration: 31, message: "expected Denied" },
  { id: "r3", name: "scroller jumps", status: "skipped" as const },
];

const files = [
  { path: "src/sg/kit/ai.tsx", status: "added" as const },
  { path: "src/sg/kit/ai.test.tsx", status: "added" as const },
  { path: "src/sg/index.ts", status: "modified" as const },
  { path: "src/pages/old.tsx", status: "deleted" as const },
];

function Block(props: { title: string; children?: JSX.Element; width?: number }) {
  return (
    <View
      style={{
        width: props.width ?? 372,
        gap: 8,
        padding: 10,
        backgroundColor: token("panel"),
        borderRadius: 14,
        borderCurve: "continuous",
      }}
    >
      <Text style={{ fontSize: 10.5, fontWeight: "600", color: token("muted-foreground") }}>{props.title}</Text>
      {props.children}
    </View>
  );
}

function ScrollerDemo() {
  return (
    <Chat testID="chat" accessibilityLabel="Chat" style={{ height: 300, borderWidth: 1, borderColor: token("border"), borderRadius: 14, borderCurve: "continuous", padding: 4 }}>
      <Marker label="Earlier" />
      <Message align="start">
        <MessageAvatar name="Nova" icon="sparkles" />
        <MessageContent>
          <MessageHeader testID="message-header" name="Nova" detail="now" icon="sparkles" />
          <Bubble align="start">
            <BubbleContent variant="default" testID="bubble-assistant">
              <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>
                Here is the transcript. Scroll up and a jump control appears.
              </Text>
            </BubbleContent>
            <BubbleReactions
              testID="bubble-reactions"
              reactions={[
                { id: "up", label: "Helpful", count: reactionCount(), active: true },
                { id: "down", label: "Not quite", count: 0 },
              ]}
              onToggle={(id) => reactionCount.set(id === "up" ? reactionCount() + 1 : reactionCount())}
            />
          </Bubble>
          <MessageFooter testID="message-footer">
            <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>Edited a moment ago</Text>
          </MessageFooter>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageAvatar name="Ada Lovelace" />
        <MessageContent align="end">
          <MessageHeader name="Ada Lovelace" detail="now" align="end" />
          <Bubble align="end">
            <BubbleContent variant="secondary" align="end" testID="bubble-user">
              <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>Show me the whole conversation.</Text>
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Each of={[1, 2, 3, 4, 5, 6]}>
        {(index) => (
          <Message align={index() % 2 === 0 ? "start" : "end"}>
            <MessageContent align={index() % 2 === 0 ? "start" : "end"}>
              <Bubble align={index() % 2 === 0 ? "start" : "end"}>
                <BubbleContent variant={index() % 2 === 0 ? "muted" : "secondary"} align={index() % 2 === 0 ? "start" : "end"}>
                  <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>
                    {`Message ${index() + 1}: a longer line so the transcript has somewhere to scroll.`}
                  </Text>
                </BubbleContent>
              </Bubble>
            </MessageContent>
          </Message>
        )}
      </Each>
    </Chat>
  );
}

function Gallery() {
  return (
    <View style={{ width: 1220, padding: 14, gap: 12, flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start" }}>
      <Block title="MESSAGE + SCROLLER">
        <ScrollerDemo />
        <Text testID="reaction-count" style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`Reactions: ${reactionCount()}`}</Text>
      </Block>

      <Block title="BUBBLE REACTIONS LAYOUT">
        <Bubble align="start" testID="bubble-top-reactions">
          <BubbleReactions
            testID="bubble-reactions-top"
            side="top"
            align="start"
            reactions={[{ id: "top", label: "Top vote", count: 1, active: true }]}
          />
          <BubbleContent variant="default" align="start" testID="bubble-top-content">
            <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>Reactions above the content, still in flow.</Text>
          </BubbleContent>
        </Bubble>
        <Text testID="bubble-top-sibling" style={{ fontSize: 10.5, color: token("muted-foreground") }}>Next sibling after the bubble</Text>
        <Bubble align="end" testID="bubble-top-end">
          <BubbleReactions
            testID="bubble-reactions-top-end"
            side="top"
            reactions={[{ id: "top-end", label: "Top end vote", count: 2 }]}
          />
          <BubbleContent variant="secondary" testID="bubble-top-end-content">
            <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>A side top row without align inside an end-aligned bubble.</Text>
          </BubbleContent>
        </Bubble>
        <Bubble align="end" testID="bubble-end-reactions">
          <BubbleContent variant="secondary" align="end" testID="bubble-end-content">
            <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>An end bubble with an end-aligned row.</Text>
          </BubbleContent>
          <BubbleReactions
            testID="bubble-reactions-end"
            align="end"
            reactions={[{ id: "end", label: "End vote", count: 0 }]}
          />
        </Bubble>
        <Bubble align="end" testID="bubble-short-end">
          <BubbleContent variant="secondary" testID="bubble-short-content">
            <Text style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>Short</Text>
          </BubbleContent>
          <BubbleReactions
            testID="bubble-reactions-short"
            reactions={[
              { id: "wide-a", label: "A much wider reaction label", count: 12 },
              { id: "wide-b", label: "Second wider reaction", count: 4 },
            ]}
          />
        </Bubble>
        <View testID="bubble-narrow" style={{ width: 120, alignSelf: "flex-start", flexDirection: "column", alignItems: "flex-start" }}>
          <BubbleReactions
            testID="bubble-reactions-narrow"
            reactions={[
              { id: "narrow-a", label: "Very helpful reaction", count: 12 },
              { id: "narrow-b", label: "Not quite reaction", count: 3 },
            ]}
          />
        </View>
      </Block>

      <Block title="REASONING + TRACE">
        <Reasoning testID="reasoning-auto" streaming={autoStreaming()} duration={4200}>
          The model read the issue and split the work into base components and patterns.
        </Reasoning>
        <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>Auto reasoning is {autoStreaming() ? "streaming" : "done"}.</Text>
        <Reasoning testID="reasoning-manual" title="Reasoning" streaming={manualStreaming()}>
          A trace the reader opened by hand.
        </Reasoning>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          <View role="button" accessibilityLabel="Finish auto reasoning" onPress={() => autoStreaming.set(false)} style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state"), borderRadius: 999, borderCurve: "continuous" }}>
            <Text style={{ fontSize: 10.5, color: token("foreground") }}>Finish auto</Text>
          </View>
          <View role="button" accessibilityLabel="Finish manual reasoning" onPress={() => manualStreaming.set(false)} style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state"), borderRadius: 999, borderCurve: "continuous" }}>
            <Text style={{ fontSize: 10.5, color: token("foreground") }}>Finish manual</Text>
          </View>
        </View>
        <Trace testID="trace-basic" title="Loaded context" description="4 files, 812 tokens" status="success" defaultOpen>
          <View style={{ paddingHorizontal: 9 }}>
            <Text style={{ fontSize: 11, color: token("muted-foreground") }}>Trace content is visible.</Text>
          </View>
        </Trace>
      </Block>

      <Block title="TOOL + CHAIN + CODE">
        <Tool
          testID="tool"
          title="run_tests"
          status={toolStatus()}
          input={'{\n  "suite": "ai",\n  "watch": false\n}'}
          output={'12 passed\n0 failed'}
          language="json"
          defaultOpen
        />
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          <View role="button" accessibilityLabel="Set tool done" onPress={() => toolStatus.set("done")} style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state"), borderRadius: 999, borderCurve: "continuous" }}>
            <Text style={{ fontSize: 10.5, color: token("foreground") }}>Done</Text>
          </View>
          <View role="button" accessibilityLabel="Set tool error" onPress={() => toolStatus.set("error")} style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state"), borderRadius: 999, borderCurve: "continuous" }}>
            <Text style={{ fontSize: 10.5, color: token("foreground") }}>Error</Text>
          </View>
          <View role="button" accessibilityLabel="Set tool denied" onPress={() => toolStatus.set("denied")} style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state"), borderRadius: 999, borderCurve: "continuous" }}>
            <Text style={{ fontSize: 10.5, color: token("foreground") }}>Denied</Text>
          </View>
        </View>
        <ChainOfThought testID="chain" steps={cotSteps} defaultOpen />
        <CodeBlock testID="code-block" code={'const answer = 42;\nconsole.log(answer);'} language="ts" showLineNumbers>
          <CodeBlockHeader>
            <CodeBlockTitle language="ts">answer.ts</CodeBlockTitle>
            <CodeBlockActions>
              <CodeBlockCopyButton testID="code-copy" onCopy={() => codeCopied.set("yes")} />
            </CodeBlockActions>
          </CodeBlockHeader>
          <CodeBlockContent />
          <CodeBlockFooter>
            <Text style={{ fontSize: 10, color: token("muted-foreground") }}>2 lines</Text>
          </CodeBlockFooter>
        </CodeBlock>
        <Text testID="code-copied" style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`Copied: ${codeCopied()}`}</Text>
      </Block>

      <Block title="PROMPT INPUT">
        <PromptInput
          testID="prompt"
          inputTestID="prompt-input"
          value={promptText()}
          onChange={promptText.set}
          attachments={promptAttachments()}
          onRemoveAttachment={(id) => promptAttachments.set(promptAttachments().filter((entry) => entry.id !== id))}
          loading={promptLoading()}
          onStop={() => promptStopped.set("yes")}
          onSubmit={(payload: PromptSubmitPayload) => {
            promptSubmitted.set(`${payload.text} / ${(payload.attachments ?? []).length} attachments`);
            promptText.set("");
          }}
          hint="Enter sends"
          modelSlot={
            <ModelSelector
              label="Composer model"
              models={modelOptions}
              efforts={["low", "medium", "high"]}
              compact
            />
          }
        />
        <Text testID="prompt-submitted" style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`Submitted: ${promptSubmitted()}`}</Text>
        <Text testID="prompt-stopped" style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`Stopped: ${promptStopped()}`}</Text>
        <View role="button" accessibilityLabel="Set prompt loading" testID="set-loading" onPress={() => promptLoading.set(!promptLoading())} style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state"), borderRadius: 999, borderCurve: "continuous" }}>
          <Text style={{ fontSize: 10.5, color: token("foreground") }}>Toggle loading</Text>
        </View>
        <Attachment testID="attachment" status="idle" onRemove={() => undefined}>
          <AttachmentMedia icon="file-text" />
          <AttachmentContent>
            <AttachmentTitle>spec.md</AttachmentTitle>
            <AttachmentDescription>18 KB, markdown</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction icon="x" label="Remove spec" />
          </AttachmentActions>
        </Attachment>
        <InputGroup testID="input-group">
          <InputGroupInput value="" onChange={() => undefined} placeholder="Single line" accessibilityLabel="Single line" testID="single-line" />
          <InputGroupAddon align="block-end">
            <InputGroupText>Hint text</InputGroupText>
            <View style={{ flex: 1 }} />
            <InputGroupButton icon="plus" label="Add" />
          </InputGroupAddon>
        </InputGroup>
      </Block>

      <Block title="CONFIRMATION + MODEL">
        <Confirmation
          testID="confirm"
          title="Write the generated files?"
          description="The agent wants to change three files."
          status={confirmation()}
          onStatusChange={confirmation.set}
          onApprove={() => undefined}
          onDeny={() => undefined}
        />
        <Text testID="confirm-value" style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`Decision: ${confirmation()}`}</Text>
        <View role="button" accessibilityLabel="Reset confirmation" onPress={() => confirmation.set("pending")} style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state"), borderRadius: 999, borderCurve: "continuous" }}>
          <Text style={{ fontSize: 10.5, color: token("foreground") }}>Reset</Text>
        </View>
        <ModelSelector
          testID="model-selector"
          models={modelOptions}
          value={model()}
          onChange={model.set}
          efforts={["low", "medium", "high"]}
          effort={effort()}
          onEffortChange={effort.set}
        />
        <Text testID="model-value" style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`Model: ${model()} / ${effort()}`}</Text>
        <Checkpoint
          testID="checkpoint"
          title="Before the refactor"
          description="12 messages, 2 files"
          onRestore={() => restored.set("restored")}
        />
        <Text testID="restored" style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`Checkpoint: ${restored()}`}</Text>
        <Suggestion
          testID="suggestion"
          title="Try asking"
          suggestions={["Summarize the thread", "Explain the last step"]}
          value={selectedSuggestion()}
          onSelect={(option) => selectedSuggestion.set(option.id)}
        />
        <Text testID="suggestion-value" style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`Suggestion: ${selectedSuggestion()}`}</Text>
        <Suggestion
          testID="suggestion-pills-objects"
          suggestions={[
            { id: "pill-object", label: "Explain the row layout", icon: "list", description: "Pills never show the description", testID: "suggestion-pill-0" },
          ]}
          value={selectedSuggestion()}
          onSelect={(option) => selectedSuggestion.set(option.id)}
        />
        <Suggestion
          testID="suggestion-rows"
          title="Welcome rows"
          layout="rows"
          rowMinHeight={56}
          suggestions={[
            { id: "row-summarize", label: "Recap this conversation", icon: "list", description: "A short recap of the conversation", testID: "suggestion-row-0" },
            { id: "row-plan", label: "Draft a plan", testID: "suggestion-row-1" },
          ]}
          value={selectedRowSuggestion()}
          onSelect={(option) => selectedRowSuggestion.set(option.id)}
        />
        <Suggestion
          testID="suggestion-rows-default"
          layout="rows"
          suggestions={[{ id: "default-row", label: "Default touch row", testID: "suggestion-default-row" }]}
          value={selectedRowSuggestion()}
          onSelect={(option) => selectedRowSuggestion.set(option.id)}
        />
        <Text testID="suggestion-rows-value" style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`Row suggestion: ${selectedRowSuggestion()}`}</Text>
      </Block>

      <Block title="SOURCES + CONTEXT">
        <Sources
          testID="sources"
          sources={[
            { id: "s1", title: "Native interface notes", url: "https://docs.example.test/native", snippet: "Keep the transcript anchored at the end." },
            { id: "s2", title: "Glass materials", url: "https://docs.example.test/glass", snippet: "Depth is thickness." },
          ]}
          onOpen={(entry) => selectedSource.set(entry.id)}
        />
        <Text testID="source-value" style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`Source: ${selectedSource()}`}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text style={{ fontSize: 12, color: token("foreground") }}>A sentence supported by a source</Text>
          <InlineCitation testID="citation" source={source} index={1} />
        </View>
        <Context
          testID="context"
          used={48200}
          total={128000}
          breakdown={[
            { label: "Conversation", value: 31200 },
            { label: "Files", value: 12000 },
            { label: "System", value: 5000 },
          ]}
        />
      </Block>

      <Block title="PLAN + TASK + QUEUE">
        <Plan testID="plan" steps={planSteps} />
        <Task testID="task" title="Ship the AI kit" description="Base, patterns and tests" status="running" items={taskItems} />
        <Queue testID="queue" title="Agent queue" items={queued} />
      </Block>

      <Block title="ERRORS + AGENTS">
        <StackTrace testID="stack-trace" frames={frames} />
        <Subagent testID="subagent" name="Test subagent" description="Reading the failing composer" status="running" steps={subagentSteps} />
        <Terminal testID="terminal" title="nsh test" cwd="~/nsh-solid-glass" status={terminalStatus()} lines={terminalLines} />
        <View role="button" accessibilityLabel="Finish terminal" onPress={() => terminalStatus.set("done")} style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state"), borderRadius: 999, borderCurve: "continuous" }}>
          <Text style={{ fontSize: 10.5, color: token("foreground") }}>Finish terminal</Text>
        </View>
        <TestResults testID="test-results" results={testResults} />
        <FileTree testID="file-tree" files={files} selected={selectedFile() === "none" ? null : selectedFile()} onSelect={(file) => selectedFile.set(file.path)} />
        <Text testID="file-value" style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`File: ${selectedFile()}`}</Text>
      </Block>

      <Block title="COMPAT (v1.3.x)">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <AttachmentMedia size={30} />
          <View testID="attachment-image-box">
            <AttachmentMedia variant="image">
              <View testID="attachment-thumb" style={{ width: "100%", height: "100%", backgroundColor: token("signal-soft") }} />
            </AttachmentMedia>
          </View>
          <View testID="attachment-uploading-box">
            <AttachmentMedia variant="image" state="uploading">
              <View testID="attachment-uploading-thumb" style={{ width: "100%", height: "100%" }} />
            </AttachmentMedia>
          </View>
          <View testID="attachment-icon-box">
            <AttachmentMedia variant="image" />
          </View>
          <View testID="attachment-icon-only-box">
            <AttachmentMedia variant="icon">
              <View testID="attachment-icon-only-thumb" style={{ width: "100%", height: "100%" }} />
            </AttachmentMedia>
          </View>
          <Marker label="Legacy marker" tone="outline" />
          <Marker label="Row marker" variant="default" />
        </View>
      </Block>

      <Block title="SCROLLER (RAW)">
        <View style={{ height: 180 }}>
          <MessageScroller testID="raw-scroller">
            <MessageScrollerViewport testID="raw-viewport">
              <MessageScrollerContent>
                <Each of={[1, 2, 3, 4, 5, 6, 7, 8]}>
                  {(index) => (
                    <MessageScrollerItem>
                      <Text style={{ fontSize: 12, lineHeight: 18, color: token("foreground") }}>{`Raw row ${index() + 1}`}</Text>
                    </MessageScrollerItem>
                  )}
                </Each>
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </View>
      </Block>
    </View>
  );
}

mount(Gallery);
