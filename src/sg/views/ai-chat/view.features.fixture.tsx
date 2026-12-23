// Feature fixtures for `view.test.tsx`: the recycled-cell collision case
// (30 alternating text/tool messages all sharing one part id), the paged
// auto-load case (no `initialMessages`), the empty-page non-loop case, the
// disabled auto-load option and a reactive-slots host. A test fixture, not an
// export.

import { mount, signal, Text, token, View } from "nsh";
import { AIChatView } from "./view";
import type { AIChatMessage, AIChatMessagePage, AIChatMessagePart, AIChatPageRequest, AIChatTransport } from "./controller";
import { createAIChat } from "./controller";

// --- recycled cells: colliding part ids across alternating kinds -----------

const RECYCLE_ROWS = 30;
const recycleParts: AIChatMessagePart[] = [];
for (let index = 0; index < RECYCLE_ROWS; index += 1) {
  recycleParts.push(
    index % 2 === 0
      ? { kind: "text", id: "same", text: `Text row ${index}` }
      : { kind: "tool", id: "same", toolName: "read_file", label: `Tool row ${index}`, status: "done", input: "a.txt", output: "ok" },
  );
}
const recycleMessages: AIChatMessage[] = recycleParts.map((part, index) => ({
  id: `r${index}`,
  role: index % 2 === 0 ? "user" : "assistant",
  status: "done",
  createdAt: index,
  parts: [part],
}));
const recycleChat = createAIChat({
  transport: {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "ok" });
      return Promise.resolve();
    },
  },
  initialMessages: recycleMessages,
  maxMessages: 40,
  maxChars: 200_000,
});

// --- paged auto-load: no initialMessages, default autoLoadInitialPage ------

function pagedMessages(offset: number, count: number): AIChatMessage[] {
  return Array.from({ length: count }, (_, index) => {
    const id = `p${offset + index}`;
    return {
      id,
      role: index % 2 === 0 ? "user" : "assistant",
      status: "done" as const,
      createdAt: offset + index,
      parts: [{ kind: "text" as const, id: `${id}-t`, text: `Auto ${offset + index}` }],
    };
  });
}
const autoCalls: AIChatPageRequest[] = [];
const autoCallCount = signal(0);
const autoTransport: AIChatTransport = {
  send(_request, run) {
    run.emit({ type: "text-delta", delta: "ok" });
    return Promise.resolve();
  },
  loadPage(request) {
    autoCalls.push({ ...request });
    autoCallCount.set(autoCalls.length);
    if (request.cursor === undefined) {
      return Promise.resolve<AIChatMessagePage>({ items: pagedMessages(10, 5), prevCursor: "10" });
    }
    const offset = Number(request.cursor) - 5;
    if (offset < 0) return Promise.resolve({ items: [] });
    return Promise.resolve({ items: pagedMessages(offset, 5), prevCursor: offset > 0 ? String(offset) : undefined });
  },
};
// The paged controller is owned by the view through `options`: the
// out-of-the-box first-page auto-load path with no manual ensureLoaded.
const autoOptions = { transport: autoTransport, pageSize: 5 };

// --- empty server page: one request, no loop ------------------------------

const emptyPageCalls = signal(0);
const emptyPageTransport: AIChatTransport = {
  send(_request, run) {
    run.emit({ type: "text-delta", delta: "ok" });
    return Promise.resolve();
  },
  loadPage() {
    emptyPageCalls.set(emptyPageCalls() + 1);
    return Promise.resolve<AIChatMessagePage>({ items: [] });
  },
};
const emptyPageChat = createAIChat({ transport: emptyPageTransport, pageSize: 5 });

// --- auto-load disabled ----------------------------------------------------

const noAutoCalls = signal(0);
const noAutoTransport: AIChatTransport = {
  send(_request, run) {
    run.emit({ type: "text-delta", delta: "ok" });
    return Promise.resolve();
  },
  loadPage() {
    noAutoCalls.set(noAutoCalls() + 1);
    return Promise.resolve<AIChatMessagePage>({ items: pagedMessages(0, 5) });
  },
};
const noAutoChat = createAIChat({ transport: noAutoTransport, pageSize: 5, autoLoadInitialPage: false });

// --- reactive slots --------------------------------------------------------

const reactiveShowHeader = signal(true);
const reactiveShowComposer = signal(false);
const reactiveChat = createAIChat({
  transport: {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "ok" });
      return Promise.resolve();
    },
  },
  labels: { send: "Send" },
});
function reactiveSlots() {
  const header = reactiveShowHeader() ? (
    <Text testID="reactive-header-slot" style={{ fontSize: 12, color: token("muted-foreground") }}>
      Reactive header
    </Text>
  ) : undefined;
  const composer = reactiveShowComposer() ? (
    <View testID="reactive-composer-slot" style={{ height: 20 }} />
  ) : undefined;
  return { header, composer };
}

function Harness() {
  return (
    <View style={{ width: 900, height: 900, padding: 10, gap: 8, backgroundColor: token("background") }}>
      <View style={{ flexDirection: "row", gap: 8, height: 260 }}>
        <View style={{ flex: 1, minHeight: 0 }}>
          <AIChatView testID="recycle-chat" controller={recycleChat} />
        </View>
        <View style={{ width: 320, height: 220 }}>
          <AIChatView testID="auto-chat" options={autoOptions} />
        </View>
        <View style={{ width: 140 }}>
          <Text testID="auto-calls">{`auto calls: ${autoCallCount()}`}</Text>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8, height: 220 }}>
        <View style={{ width: 260, height: 160 }}>
          <AIChatView testID="empty-page-chat" controller={emptyPageChat} />
        </View>
        <View style={{ width: 260, height: 160 }}>
          <AIChatView testID="no-auto-chat" controller={noAutoChat} />
        </View>
        <View style={{ width: 260, height: 160 }}>
          <AIChatView testID="reactive-chat" controller={reactiveChat} slots={reactiveSlots()} />
        </View>
        <View style={{ width: 120, gap: 4 }}>
          <View
            testID="toggle-reactive-header"
            role="button"
            accessibilityLabel="Toggle reactive header"
            onPress={() => reactiveShowHeader.set(!reactiveShowHeader())}
            style={{ padding: 4, height: 24, backgroundColor: token("glass-state") }}
          >
            <Text style={{ fontSize: 11, color: token("foreground") }}>Header</Text>
          </View>
          <View
            testID="toggle-reactive-composer"
            role="button"
            accessibilityLabel="Toggle reactive composer"
            onPress={() => reactiveShowComposer.set(!reactiveShowComposer())}
            style={{ padding: 4, height: 24, backgroundColor: token("glass-state") }}
          >
            <Text style={{ fontSize: 11, color: token("foreground") }}>Composer</Text>
          </View>
        </View>
      </View>
      <Text testID="empty-page-calls">{`empty page calls: ${emptyPageCalls()}`}</Text>
      <Text testID="no-auto-calls">{`no auto calls: ${noAutoCalls()}`}</Text>
    </View>
  );
}

mount(Harness);
