// The AI Chat Command View live fixture `command-view.test.tsx` drives:
// controllers over scripted fake transports rendered by `AIChatCommandView`
// (empty state, send/stream/stop, error + retry, tool row + default-deny
// approval, bounded latest-exchange result, slots and renderer seams) plus one
// owned-`options` view whose `release()` runs on unmount. It imports only nsh,
// the kit and the module — a test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { corners, R } from "../../materials";
import { AIChatCommandView } from "./command-view";
import { useAIChat } from "./view";
import type { AIChatRun, AIChatTransport } from "./controller";
import { createAIChat } from "./controller";

// The scripted transport: each send queues a run the fixture's buttons drive
// (stream chunks, settle, fail, emit a tool, ask approval). Deterministic with
// no clock.
const script: { runs: AIChatRun[]; pending: Array<{ resolve: () => void; reject: (reason: unknown) => void }> } = {
  runs: [],
  pending: [],
};

const transport: AIChatTransport = {
  capabilities: { tools: true, approvals: true, attachments: true },
  send(_request, run) {
    script.runs.push(run);
    return new Promise<void>((resolve, reject) => {
      script.pending.push({ resolve, reject });
    });
  },
};

const chat = createAIChat({
  transport,
  labels: { send: "Send", stop: "Stop", retry: "Retry", dismiss: "Dismiss" },
});

const currentRun = () => script.runs[script.runs.length - 1];
const currentPending = () => script.pending[script.pending.length - 1];

// An owned controller created by `AIChatCommandView` through `options` (no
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

// A seed controller with two exchanges: only the latest exchange renders in the
// result pane (the older rows stay in the controller's window).
const seeded = createAIChat({
  transport: {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "seed reply" });
      return Promise.resolve();
    },
  },
  initialMessages: [
    { id: "s1", role: "user", status: "done", createdAt: 1, parts: [{ kind: "text", id: "s1t", text: "Older prompt" }] },
    { id: "s2", role: "assistant", status: "done", createdAt: 2, parts: [{ kind: "text", id: "s2t", text: "Older reply" }] },
    { id: "s3", role: "user", status: "done", createdAt: 3, parts: [{ kind: "text", id: "s3t", text: "Latest prompt" }] },
    { id: "s4", role: "assistant", status: "done", createdAt: 4, parts: [{ kind: "text", id: "s4t", text: "Latest reply" }] },
  ],
});

// A controller whose transport replies at once (no pending promise held by the
// script): used for the IME gate, the bounded-slice send and the default prefix.
const emitterChat = createAIChat({
  transport: {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "instant reply" });
      return Promise.resolve();
    },
  },
});

// Reactive slot host: toggles the header/footer/result slots after mount.
const reactiveShowHeader = signal(true);
const reactiveShowFooter = signal(false);
const reactiveShowResult = signal(false);
const reactiveChat = createAIChat({
  transport: {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "reactive reply" });
      return Promise.resolve();
    },
  },
});

function ReactiveResult() {
  const controller = useAIChat();
  return (
    <Text testID="cmd-reactive-result-slot" style={{ fontSize: 12, color: token("foreground") }}>
      {`custom result: ${controller?.messages().length ?? 0}`}
    </Text>
  );
}

function reactiveSlots() {
  const header = reactiveShowHeader()
    ? (
      <Text testID="cmd-reactive-header" style={{ fontSize: 12, color: token("muted-foreground") }}>
        Reactive header
      </Text>
    )
    : undefined;
  const footer = reactiveShowFooter()
    ? (
      <Text testID="cmd-reactive-footer" style={{ fontSize: 12, color: token("muted-foreground") }}>
        Reactive footer
      </Text>
    )
    : undefined;
  const result = reactiveShowResult() ? <ReactiveResult /> : undefined;
  return { header, footer, result };
}

// A lean controller: no capabilities at all.
const lean = createAIChat({
  transport: {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "lean reply" });
      return Promise.resolve();
    },
  },
});

function Harness() {
  return (
    <View style={{ width: 1040, height: 1100, padding: 10, gap: 8, backgroundColor: token("background") }}>
      <View style={{ height: 420 }}>
        <AIChatCommandView
          testID="cmd"
          controller={chat}
          slots={{
            header: (
              <Text testID="cmd-header-slot" style={{ fontSize: 12, color: token("muted-foreground") }}>
                Header slot
              </Text>
            ),
            leading: (
              <Text testID="cmd-leading-slot" style={{ fontSize: 12, color: token("muted-foreground") }}>
                run
              </Text>
            ),
            trailing: (
              <Text testID="cmd-trailing-slot" style={{ fontSize: 12, color: token("muted-foreground") }}>
                ↵
              </Text>
            ),
          }}
        />
      </View>
      <View style={{ flexDirection: "row", gap: 8, height: 260 }}>
        <View style={{ flex: 1, minHeight: 0 }}>
          <AIChatCommandView testID="emitter" controller={emitterChat} />
        </View>
        <View style={{ flex: 1, minHeight: 0 }}>
          <AIChatCommandView
            testID="seeded-cmd"
            controller={seeded}
            renderMessage={(message) =>
              message.id === "s3"
                ? (
                  <Text testID="seeded-custom-s3" style={{ fontSize: 12, color: token("foreground") }}>
                    {`custom: ${message.id}`}
                  </Text>
                )
                : undefined as never
            }
          />
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8, height: 200 }}>
        <View style={{ flex: 1, minHeight: 0 }}>
          <If when={ownedOpen()}>
            <AIChatCommandView testID="owned-command" options={{ transport: ownedTransport }} />
          </If>
        </View>
        <View style={{ flex: 1, minHeight: 0 }}>
          <AIChatCommandView
            testID="reactive-cmd"
            controller={reactiveChat}
            slots={reactiveSlots()}
            renderMessagePart={(part, message) => {
              if (part.kind === "text" && message.role === "assistant") {
                return (
                  <Text testID="cmd-custom-part" style={{ fontSize: 12, color: token("foreground") }}>
                    {`part: ${part.text} (${message.role})`}
                  </Text>
                );
              }
              return undefined as never;
            }}
          />
        </View>
        <View style={{ flex: 1, minHeight: 0 }}>
          <AIChatCommandView
            testID="lean-cmd"
            controller={lean}
            slots={{ empty: <Text testID="lean-cmd-empty">Custom empty slot</Text> }}
          />
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
        <SmallStep testID="emit-chunk" label="Emit chunk" onPress={() => currentRun()?.emit({ type: "text-delta", delta: " streamed" })} />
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
            });
          }}
        />
        <SmallStep
          testID="emit-tool"
          label="Emit tool"
          onPress={() => currentRun()?.emit({ type: "tool-start", id: "call-1", toolName: "write_file", label: "Write a file", input: "theme.json" })}
        />
        <SmallStep
          testID="finish-tool"
          label="Finish tool"
          onPress={() => currentRun()?.emit({ type: "tool-end", id: "call-1", output: "wrote theme.json" })}
        />
        <SmallStep testID="toggle-owned" label="Toggle owned view" onPress={() => ownedOpen.set(!ownedOpen())} />
        <SmallStep testID="toggle-header" label="Toggle header" onPress={() => reactiveShowHeader.set(!reactiveShowHeader())} />
        <SmallStep testID="toggle-footer" label="Toggle footer" onPress={() => reactiveShowFooter.set(!reactiveShowFooter())} />
        <SmallStep testID="toggle-result" label="Toggle result" onPress={() => reactiveShowResult.set(!reactiveShowResult())} />
        <SmallStep
          testID="send-seeded"
          label="Send seeded"
          onPress={() => {
            seeded.setDraft("new prompt");
            seeded.submit();
          }}
        />
      </View>
      <Text testID="owned-cancel" style={{ fontSize: 11, color: token("muted-foreground") }}>{`owned cancel: ${ownedCancel()}`}</Text>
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
