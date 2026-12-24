// The AIChatCommandView IME fixture: a single command view over an instant
// transport. `command-view.ime.test.tsx` drives nsh 0.11.0's `app.compose`
// against the view's own single-line InputGroup row and proves the composition
// gate refusals and the post-composition send.
import { mount, signal, Text, token, View } from "nsh";
import { AIChatCommandView } from "./command-view";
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
        <AIChatCommandView testID="ime-cmd" controller={chat} />
      </View>
      <Text testID="ime-sends">{`sends=${sends().join(",")}`}</Text>
    </View>
  );
}

mount(Harness);
