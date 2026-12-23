// The AI Chat View skeleton's live fixture `view.test.tsx` drives: one
// controller over a scripted fake transport, rendered by `AIChatView` with a
// header slot, an empty slot and a `renderMessagePart` override, plus a
// second capability-lean controller. It imports only nsh, the kit and the
// view — a test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { AIChatView } from "./view";
import type { AIChatRequest, AIChatRun, AIChatTransport } from "./controller";
import { createAIChat } from "./controller";

// The scripted transport: each send queues a run the fixture's buttons drive
// (stream chunks, settle, fail, or ask approval). Deterministic with no clock.
interface Script {
  runs: AIChatRun[];
  requests: AIChatRequest[];
  pending: Array<{ resolve: () => void; reject: (reason: unknown) => void }>;
}

const script: Script = { runs: [], requests: [], pending: [] };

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
    { id: "nova-pro", title: "Nova Pro" },
    { id: "nova-fast", title: "Nova Fast" },
  ],
  labels: { send: "Send", stop: "Stop", retry: "Retry", dismiss: "Dismiss" },
});

const currentRun = () => script.runs[script.runs.length - 1];
const currentPending = () => script.pending[script.pending.length - 1];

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
// cleanup called `release()` when the view unmounted: release aborts the
// active run and calls `transport.cancel`.
const ownedCancel = signal("no");
const ownedOpen = signal(true);
const ownedTransport: AIChatTransport = {
  send(_request, run) {
    return new Promise<void>(() => {
      // Stays pending until release aborts it.
      void run;
    });
  },
  cancel() {
    ownedCancel.set("cancelled");
  },
};

function Step(props: { label: string; onPress: () => void; testID: string }) {
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state"), borderRadius: 999, borderCurve: "continuous" }}
    >
      <Text style={{ fontSize: 11, color: token("foreground") }}>{props.label}</Text>
    </View>
  );
}

function Harness() {
  return (
    <View style={{ width: 760, height: 640, padding: 12, gap: 12, backgroundColor: token("background") }}>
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
      />
      <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
        <Step testID="emit-chunk" label="Emit chunk" onPress={() => currentRun()?.emit({ type: "text-delta", delta: " streamed" })} />
        <Step testID="emit-notice" label="Emit notice" onPress={() => currentRun()?.emit({ type: "notice", text: "Heads up" })} />
        <Step testID="settle" label="Settle" onPress={() => currentPending()?.resolve()} />
        <Step testID="fail" label="Fail" onPress={() => currentPending()?.reject(new Error("Boom"))} />
        <Step
          testID="ask-approval"
          label="Ask approval"
          onPress={() => {
            void currentRun()?.requestApproval({ toolCallId: "call-1", toolName: "write_file", title: "Write the file?", description: "theme.json" });
          }}
        />
        <Step testID="emit-tool" label="Emit tool" onPress={() => currentRun()?.emit({ type: "tool-start", id: "call-1", toolName: "write_file", label: "Write a file" })} />
        <Step testID="toggle-owned" label="Toggle owned view" onPress={() => ownedOpen.set(!ownedOpen())} />
        <Text testID="owned-cancel" style={{ fontSize: 11, color: token("muted-foreground") }}>{`owned cancel: ${ownedCancel()}`}</Text>
      </View>
      <If when={ownedOpen()}>
        <View style={{ height: 220, width: 420 }}>
          <AIChatView testID="owned-chat" options={{ transport: ownedTransport }} />
        </View>
      </If>
      <If when={leanOpen()}>
        <View style={{ height: 220, width: 520 }}>
          <AIChatView testID="lean-chat" controller={lean} />
        </View>
      </If>
    </View>
  );
}

mount(Harness);
