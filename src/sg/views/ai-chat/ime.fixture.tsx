// The AIChatView default composer under IME composition:
// `composer-ime.test.tsx` drives nsh 0.11.0's `app.compose` against the
// view's own Composer and proves the gate applies where the controller is
// bound (`onSubmit={() => controller().submit()}`). A test fixture, not an
// export.

import { mount, signal, Text, token, View } from "nsh";
import { AIChatView } from "./view";
import type { AIChatTransport } from "./controller";
import { createAIChat } from "./controller";

const sends = signal<string[]>([]);
const transport: AIChatTransport = {
  send(request, run) {
    sends.update((entries) => [...entries, request.message.parts.map((part) => (part.kind === "text" ? part.text : "")).join("")]);
    run.emit({ type: "text-delta", delta: "ok" });
    return Promise.resolve();
  },
};
const chat = createAIChat({ transport, labels: { send: "Send message", stop: "Stop" } });

function Harness() {
  return (
    <View style={{ width: 900, height: 700, padding: 10, gap: 8, backgroundColor: token("background") }}>
      <View style={{ flex: 1, minHeight: 0 }}>
        <AIChatView testID="ime-chat" controller={chat} />
      </View>
      <Text testID="ime-sends">{`sends=${sends().join(",")}`}</Text>
    </View>
  );
}

mount(Harness);
