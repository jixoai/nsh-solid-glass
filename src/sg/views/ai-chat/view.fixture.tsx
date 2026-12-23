// The AI Chat View live fixture `view.test.tsx` drives: controllers over
// scripted fake transports rendered by `AIChatView` with the slots and seams
// (header, empty, custom empty, renderMessagePart, renderTranscript,
// renderModelPicker, renderApproval, renderMessage, composer), a paged
// history controller (load-earlier, scroll load-more, anchor spy, deferred
// page for the loading skeleton), and an owned-`options` view whose
// `release()` runs on unmount. It imports only nsh, the kit and the view — a
// test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { Button } from "../../kit/base";
import { corners, R } from "../../materials";
import { AIChatProvider, AIChatView, useAIChat } from "./view";
import type { AIChatController, AIChatMessage, AIChatMessagePage, AIChatRequest, AIChatRun, AIChatTransport } from "./controller";
import { createAIChat } from "./controller";

// The scripted transport: each send queues a run the fixture's buttons drive
// (stream chunks, settle, fail, or ask approval). Deterministic with no clock.
const script: { runs: AIChatRun[]; requests: AIChatRequest[]; pending: Array<{ resolve: () => void; reject: (reason: unknown) => void }> } = {
  runs: [],
  requests: [],
  pending: [],
};

const transport: AIChatTransport = {
  capabilities: { tools: true, approvals: true, attachments: true },
  send(request, run) {
    script.requests.push(request);
    script.runs.push(run);
    return new Promise<void>((resolve, reject) => {
      script.pending.push({ resolve, reject });
    });
  },
};

const chat = createAIChat({
  transport,
  models: [
    { id: "nova-pro", title: "Nova Pro", data: { provider: "test-lab", context: 128000 } },
    { id: "nova-fast", title: "Nova Fast" },
  ],
  labels: { send: "Send", stop: "Stop", retry: "Retry", dismiss: "Dismiss" },
});

const currentRun = () => script.runs[script.runs.length - 1];
const currentPending = () => script.pending[script.pending.length - 1];

// A lean controller: no capabilities at all.
const leanTransport: AIChatTransport = {
  send(_request, run) {
    run.emit({ type: "text-delta", delta: "lean reply" });
    return Promise.resolve();
  },
};
const lean = createAIChat({ transport: leanTransport });
const leanOpen = signal(true);

// An owned controller created by `AIChatView` through `options` (no
// `controller` prop). The transport's `cancel` spy proves the view's effect
// cleanup called `release()` when the view unmounted.
const ownedCancel = signal("no");
const ownedOpen = signal(true);
const ownedTransport: AIChatTransport = {
  send(_request, run) {
    return new Promise<void>(() => {
      void run;
    });
  },
  cancel() {
    ownedCancel.set("cancelled");
  },
};

// --- paged history (older pages + anchor + deferred page) -----------------

function historyMessage(index: number): AIChatMessage {
  return {
    id: `h${index}`,
    role: index % 2 === 0 ? "user" : "assistant",
    status: "done",
    createdAt: index,
    parts: [{ kind: "text", id: `ht${index}`, text: `History ${index}` }],
  };
}

const HISTORY_TOTAL = 60;
const HISTORY_PAGE = 10;
const pageCalls: Array<{ cursor?: string; direction: string }> = [];
const anchorCalls = signal<string[]>([]);
const ensureCalls = signal<string[]>([]);
const holdPages = signal(false);
let pendingPage: (() => void) | null = null;

const pagedTransport: AIChatTransport = {
  capabilities: { tools: false, approvals: false, attachments: false, models: false },
  send(_request, run) {
    run.emit({ type: "text-delta", delta: "paged reply" });
    return Promise.resolve();
  },
  loadPage(request): Promise<AIChatMessagePage> {
    pageCalls.push({ cursor: request.cursor, direction: request.direction });
    let offset: number;
    if (request.cursor === undefined) offset = HISTORY_TOTAL - HISTORY_PAGE;
    else {
      const edge = Number(request.cursor);
      offset = request.direction === "older" ? edge - HISTORY_PAGE : edge;
    }
    if (offset < 0 || offset >= HISTORY_TOTAL) return Promise.resolve({ items: [] });
    const items: AIChatMessage[] = [];
    for (let index = offset; index < Math.min(HISTORY_TOTAL, offset + HISTORY_PAGE); index += 1) items.push(historyMessage(index));
    const page: AIChatMessagePage = {
      items,
      prevCursor: offset > 0 ? String(offset) : undefined,
      nextCursor: offset + HISTORY_PAGE < HISTORY_TOTAL ? String(offset + HISTORY_PAGE) : undefined,
    };
    if (!holdPages()) return Promise.resolve(page);
    return new Promise<AIChatMessagePage>((resolve) => {
      pendingPage = () => resolve(page);
    });
  },
};
const pagedBase = createAIChat({
  transport: pagedTransport,
  pageSize: HISTORY_PAGE,
  // This fixture drives history loading manually (load-paged button); the
  // default auto-load path is covered by view.features.test.tsx.
  autoLoadInitialPage: false,
});
/** The controller the view sees: a proxy that records `setAnchor` and
 *  `ensureLoaded` calls while forwarding to the real controller. */
const paged: AIChatController = {
  ...pagedBase,
  setAnchor: (messageId) => {
    anchorCalls.set([...anchorCalls(), messageId === null ? "null" : messageId]);
    pagedBase.setAnchor(messageId);
  },
  ensureLoaded: (target) => {
    ensureCalls.set([...ensureCalls(), typeof target === "string" ? target : `around:${target.aroundId}`]);
    return pagedBase.ensureLoaded(target);
  },
};

// --- seams: renderTranscript, renderModelPicker, composer slot, renderMessage, empty ---

const customTranscript = createAIChat({
  transport: leanTransport,
  initialMessages: [
    { id: "c1", role: "user", status: "done", createdAt: 1, parts: [{ kind: "text", id: "ct1", text: "Custom row one" }] },
    { id: "c2", role: "assistant", status: "done", createdAt: 2, parts: [{ kind: "text", id: "ct2", text: "Custom row two" }] },
  ],
  labels: { assistant: "Nova" },
});

const pickerChat = createAIChat({
  transport: leanTransport,
  models: [
    { id: "nova-pro", title: "Nova Pro", data: { provider: "test-lab" } },
    { id: "nova-fast", title: "Nova Fast", data: { provider: "test-lab-fast" } },
  ],
  labels: { model: "Model" },
});
const pickerPicked = signal("none");

const messageOverrideChat = createAIChat({
  transport: leanTransport,
  initialMessages: [
    { id: "r1", role: "assistant", status: "done", createdAt: 1, parts: [{ kind: "text", id: "rt1", text: "Override body" }] },
  ],
});

const composerSlotChat = createAIChat({
  transport: {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "slot reply" });
      return Promise.resolve();
    },
  },
  labels: { send: "Send", stop: "Stop" },
});
const composerEmits = signal(0);

// A standalone provider: a host can provide a controller and render its own
// primitives reading it through useAIChat().
const providerChat = createAIChat({ transport: leanTransport, labels: { assistant: "Nova" } });

function ProviderProbe() {
  const controller = useAIChat();
  return (
    <View testID="provider-probe" style={{ gap: 2 }}>
      <Text testID="provider-draft">{`provider draft: ${controller?.draft() ?? "none"}`}</Text>
      <Text testID="provider-messages">{`provider messages: ${controller?.messages().length ?? 0}`}</Text>
    </View>
  );
}

function SlotComposer() {
  const controller = useAIChat();
  const labels = () => controller?.labels();
  return (
    <View testID="slot-composer" style={{ gap: 4 }}>
      <Text testID="slot-draft">{`slot draft: ${controller?.draft() ?? ""}`}</Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Button testID="slot-prefill" label="Prefill slot" size="sm" onPress={() => controller?.setDraft("from slot")} />
        <Button
          testID="slot-send"
          label={labels()?.send ?? "Send"}
          size="sm"
          variant="primary"
          disabled={!controller?.canSubmit()}
          onPress={() => {
            composerEmits.set(composerEmits() + 1);
            controller?.submit();
          }}
        />
        <Button testID="slot-stop" label={labels()?.stop ?? "Stop"} size="sm" onPress={() => controller?.stop()} />
      </View>
    </View>
  );
}

function CustomApproval(props: { part: { id: string; title: string; status: string; details?: unknown } }) {
  const controller = useAIChat();
  const part = () => props.part;
  const deadline = () => (part().details as { deadline?: string } | undefined)?.deadline ?? "none";
  return (
    <View testID={`custom-approval-${part().id}`} style={{ gap: 2 }}>
      <Text testID={`custom-approval-title-${part().id}`}>{part().title}</Text>
      <Text testID={`custom-approval-deadline-${part().id}`}>{`deadline: ${deadline()}`}</Text>
      <Text testID={`custom-approval-status-${part().id}`}>{`status: ${part().status}`}</Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Button testID={`custom-approval-approve-${part().id}`} label="Approve" size="sm" variant="secondary" onPress={() => controller?.approveTool(part().id)} />
        <Button testID={`custom-approval-deny-${part().id}`} label="Deny" size="sm" variant="ghost" onPress={() => controller?.denyTool(part().id)} />
      </View>
    </View>
  );
}

function Harness() {
  return (
    <View style={{ width: 900, height: 1040, padding: 10, gap: 8, backgroundColor: token("background") }}>
      <View style={{ flex: 1, minHeight: 0, flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1, minHeight: 0 }}>
          <AIChatView
            testID="chat"
            controller={chat}
            slots={{
              header: (
                <Text testID="chat-header-slot" style={{ fontSize: 12, color: token("muted-foreground") }}>
                  Header slot
                </Text>
              ),
            }}
            renderMessagePart={(part, message) => {
              if (part.kind === "notice") {
                return (
                  <Text testID={`custom-notice-${part.id}`} style={{ fontSize: 12, color: token("muted-foreground") }}>
                    {`notice: ${part.text} (${message.role})`}
                  </Text>
                );
              }
              return undefined as never;
            }}
            renderApproval={(part) => <CustomApproval part={part} />}
          />
        </View>
        <View style={{ width: 360, gap: 6 }}>
          <View style={{ height: 130 }}>
            <AIChatView testID="paged-chat" controller={paged} />
          </View>
          <View style={{ height: 200 }}>
            <AIChatView
              testID="custom-transcript-chat"
              controller={customTranscript}
              renderTranscript={(api) => (
                <View testID="custom-transcript" style={{ flex: 1, minHeight: 0 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text testID="custom-transcript-count">{`custom rows: ${api.messages().length}`}</Text>
                    <Button testID="custom-transcript-anchor" label="Anchor first" size="sm" onPress={() => api.setAnchor(api.messages()[0]?.id ?? null)} />
                  </View>
                  <Each of={api.messages()} key={(message) => message.id}>
                    {(message) => (
                      <View testID={`custom-slot-${message().id}`} style={{ paddingVertical: 2 }}>
                        {api.renderMessage(message())}
                      </View>
                    )}
                  </Each>
                </View>
              )}
            />
          </View>
          <AIChatProvider controller={providerChat}>
            <ProviderProbe />
          </AIChatProvider>
          <View style={{ height: 200 }}>
            <AIChatView
              testID="picker-chat"
              controller={pickerChat}
              renderModelPicker={(api) => (
                <View style={{ gap: 4 }}>
                  <Text testID="picker-models">{`picker models: ${api.models().map((model) => model.id).join(",")}`}</Text>
                  <Text testID="picker-picked">{`picker picked: ${pickerPicked()} / ${api.model()}`}</Text>
                  <Each of={api.models()} key={(model) => model.id}>
                    {(model) => (
                      <Button
                        testID={`picker-choose-${model().id}`}
                        label={`Choose ${model().id}`}
                        size="sm"
                        onPress={() => {
                          pickerPicked.set(String((model().data as { provider?: string } | undefined)?.provider ?? "none"));
                          api.setModel(model().id);
                        }}
                      />
                    )}
                  </Each>
                </View>
              )}
            />
          </View>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 6, height: 180 }}>
        <View style={{ flex: 1, minHeight: 0 }}>
          <If when={ownedOpen()}>
            <AIChatView testID="owned-chat" options={{ transport: ownedTransport }} />
          </If>
        </View>
        <View style={{ flex: 1, minHeight: 0 }}>
          <If when={leanOpen()}>
            <AIChatView
              testID="lean-chat"
              controller={lean}
              slots={{ empty: <Text testID="lean-empty-slot">Custom empty slot</Text> }}
            />
          </If>
        </View>
        <View style={{ flex: 1, minHeight: 0 }}>
          <AIChatView
            testID="composer-slot-chat"
            controller={composerSlotChat}
            slots={{ composer: <SlotComposer /> }}
          />
        </View>
        <View style={{ flex: 1, minHeight: 0 }}>
          <AIChatView
            testID="message-chat"
            controller={messageOverrideChat}
            renderMessage={(message) => (
              <Text testID={`override-message-${message.id}`} style={{ fontSize: 12, color: token("foreground") }}>
                {`override: ${message.id}`}
              </Text>
            )}
          />
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
        <SmallStep testID="emit-chunk" label="Emit chunk" onPress={() => currentRun()?.emit({ type: "text-delta", delta: " streamed" })} />
        <SmallStep testID="emit-notice" label="Emit notice" onPress={() => currentRun()?.emit({ type: "notice", text: "Heads up" })} />
        <SmallStep testID="settle" label="Settle" onPress={() => currentPending()?.resolve()} />
        <SmallStep testID="fail" label="Fail" onPress={() => currentPending()?.reject(new Error("Boom"))} />
        <SmallStep
          testID="ask-approval"
          label="Ask approval"
          onPress={() => {
            void currentRun()?.requestApproval({
              toolCallId: "call-1",
              toolName: "write_file",
              title: "Write the file?",
              description: "theme.json",
              details: { deadline: "2026-12-24T12:00:00Z", questions: ["overwrite"] },
            });
          }}
        />
        <SmallStep testID="emit-tool" label="Emit tool" onPress={() => currentRun()?.emit({ type: "tool-start", id: "call-1", toolName: "write_file", label: "Write a file", input: "theme.json" })} />
        <SmallStep testID="finish-tool" label="Finish tool" onPress={() => currentRun()?.emit({ type: "tool-end", id: "call-1", output: "wrote theme.json" })} />
        <SmallStep testID="fail-tool" label="Fail tool" onPress={() => currentRun()?.emit({ type: "tool-end", id: "call-1", status: "error", error: "denied path" })} />
        <SmallStep testID="toggle-owned" label="Toggle owned view" onPress={() => ownedOpen.set(!ownedOpen())} />
        <SmallStep testID="toggle-lean" label="Toggle lean view" onPress={() => leanOpen.set(!leanOpen())} />
        <SmallStep testID="load-paged" label="Load paged" onPress={() => void pagedBase.ensureLoaded("older")} />
        <SmallStep testID="hold-pages" label="Hold pages" onPress={() => holdPages.set(true)} />
        <SmallStep
          testID="release-page"
          label="Release page"
          onPress={() => {
            const resolve = pendingPage;
            pendingPage = null;
            if (resolve) resolve();
          }}
        />
        <SmallStep testID="provider-prefill" label="Prefill provider" onPress={() => providerChat.setDraft("provider text")} />
        <SmallStep testID="provider-send" label="Send provider" onPress={() => providerChat.submit()} />
        <SmallStep
          testID="send-custom"
          label="Send custom"
          onPress={() => {
            customTranscript.setDraft("custom sent");
            customTranscript.submit();
          }}
        />
      </View>
      <Text testID="owned-cancel" style={{ fontSize: 11, color: token("muted-foreground") }}>{`owned cancel: ${ownedCancel()}`}</Text>
      <Text testID="composer-emits" style={{ fontSize: 11, color: token("muted-foreground") }}>{`composer emits: ${composerEmits()}`}</Text>
      <Text testID="page-calls" style={{ fontSize: 11, color: token("muted-foreground") }}>{`page calls: ${pageCalls.length}`}</Text>
      <Text testID="anchor-calls" style={{ fontSize: 11, color: token("muted-foreground") }}>{`anchors: ${anchorCalls().join(",")}`}</Text>
      <Text testID="ensure-calls" style={{ fontSize: 11, color: token("muted-foreground") }}>{`ensure: ${ensureCalls().join(",")}`}</Text>
    </View>
  );
}

function SmallStep(props: { label: string; onPress: () => void; testID: string }) {
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state"), ...corners(R.pill) }}
    >
      <Text style={{ fontSize: 11, color: token("foreground") }}>{props.label}</Text>
    </View>
  );
}

mount(Harness);
