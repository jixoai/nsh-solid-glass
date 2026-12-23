// The headless AI Chat controller's contract: streaming append + finalize,
// stop/abort, error + retry, tool steps with default-deny approvals, the
// attachment queue, the model switch, capability gating, labels, determinism
// and the bounded-memory / infinite-context invariants (paging, eviction,
// re-fetch, coalescing, truncation, lazy parts, release). Pure: a fake
// transport, an injected clock (`now`) and an injectable coalescing scheduler,
// no renderer.

import { expect, test } from "nsh/test";
import {
  DEFAULT_AI_CHAT_LABELS,
  createAIChat,
  messageChars,
  resolveAIChatCapabilities,
  resolveAIChatLabels,
  type AIChatController,
  type AIChatMessage,
  type AIChatMessagePage,
  type AIChatPageRequest,
  type AIChatRequest,
  type AIChatRun,
  type AIChatTelemetryEvent,
  type AIChatTransport,
} from "./controller";

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** A manual coalescing scheduler: deltas sit in the pending buffer until the
 *  test calls `flush()`. */
function manualCoalesce() {
  let pending: (() => void) | null = null;
  let scheduled = 0;
  let cancelled = 0;
  const schedule = (flush: () => void) => {
    scheduled += 1;
    pending = flush;
    return 1;
  };
  const cancel = () => {
    cancelled += 1;
    pending = null;
  };
  const flush = () => {
    const run = pending;
    pending = null;
    if (run) run();
  };
  return { schedule, cancel, flush, stats: () => ({ scheduled, cancelled }) };
}

/** A transport that hands each run to the test and settles it on demand. */
function fakeTransport(capabilities?: AIChatTransport["capabilities"]) {
  const requests: AIChatRequest[] = [];
  const runs: AIChatRun[] = [];
  const settled: Deferred<void>[] = [];
  const cancelled: AIChatRequest[] = [];
  const transport: AIChatTransport = {
    capabilities,
    send(request, run) {
      requests.push(request);
      runs.push(run);
      const done = deferred<void>();
      settled.push(done);
      return done.promise;
    },
    cancel(request) {
      cancelled.push(request);
    },
  };
  return { transport, requests, runs, settled, cancelled };
}

const tick = () => Promise.resolve();

function make(transport: AIChatTransport, extra: Partial<Parameters<typeof createAIChat>[0]> = {}): AIChatController {
  let clock = 1000;
  return createAIChat({ transport, coalesce: manualCoalesce(), now: () => (clock += 10), ...extra });
}

test("send: optimistic user message, streamed chunks append, finalize on settle", async () => {
  const fake = fakeTransport();
  const coalesce = manualCoalesce();
  const chat = make(fake.transport, { coalesce });
  expect(chat.status()).toBe("idle");
  expect(chat.messages()).toEqual([]);

  chat.setDraft("  Hello  ");
  expect(chat.canSubmit()).toBe(true);
  expect(chat.submit()).toBe(true);
  expect(chat.messages().length).toBe(2);
  expect(chat.messages()[0]).toMatchObject({ id: "m1", role: "user", status: "done" });
  expect(chat.messages()[0].parts).toMatchObject([{ kind: "text", text: "Hello" }]);
  expect(chat.messages()[1]).toMatchObject({ id: "m2", role: "assistant", status: "streaming", parts: [] });
  expect(chat.cacheStats().streamingChars).toBeGreaterThan(0);
  expect(chat.status()).toBe("streaming");
  expect(chat.draft()).toBe("");
  expect(chat.canSubmit()).toBe(false);

  const run = fake.runs[0];
  run.emit({ type: "text-delta", delta: "Hel" });
  run.emit({ type: "text-delta", delta: "lo " });
  // Coalesced: nothing lands in the signal until the scheduled flush.
  expect(chat.messages()[1].parts).toEqual([]);
  expect(chat.cacheStats().pendingChars).toBe(6);
  coalesce.flush();
  run.emit({ type: "reasoning-delta", delta: "plan" });
  coalesce.flush();
  run.emit({ type: "text-delta", delta: "there" });
  coalesce.flush();
  const assistant = chat.messages()[1];
  expect(assistant.parts).toMatchObject([
    { kind: "text", text: "Hello " },
    { kind: "reasoning", text: "plan" },
    { kind: "text", text: "there" },
  ]);
  // The transport sees the user message and bounded context, not a transcript.
  expect(fake.requests[0].message.id).toBe("m1");
  expect(fake.requests[0].context).toEqual([]);
  expect(fake.requests[0].turn).toBe(1);

  fake.settled[0].resolve();
  await tick();
  expect(chat.status()).toBe("idle");
  expect(chat.messages()[1].status).toBe("done");
  expect(chat.messages()[1].parts[0]).toMatchObject({ kind: "text", text: "Hello " });
  expect(chat.cacheStats().streamingChars).toBe(0);
  expect(chat.cacheStats().pendingChars).toBe(0);

  chat.setDraft("Again");
  expect(chat.submit()).toBe(true);
  expect(fake.requests[1].turn).toBe(2);
  expect(fake.requests[1].message.role).toBe("user");
  expect(fake.requests[1].context.map((message) => message.id)).toEqual(["m1", "m2"]);
  fake.runs[1].emit({ type: "text-delta", delta: "ok" });
  coalesce.flush();
  fake.settled[1].resolve();
  await tick();
  expect(chat.messages().length).toBe(4);
  expect(chat.messages()[3].parts).toMatchObject([{ kind: "text", text: "ok" }]);
});

test("an empty draft and an empty assistant turn are refused or dropped", async () => {
  const fake = fakeTransport();
  const chat = make(fake.transport);
  chat.setDraft("   ");
  expect(chat.canSubmit()).toBe(false);
  expect(chat.submit()).toBe(false);
  expect(fake.requests.length).toBe(0);

  chat.setDraft("hi");
  expect(chat.submit()).toBe(true);
  fake.settled[0].resolve();
  await tick();
  expect(chat.messages().length).toBe(1);
  expect(chat.status()).toBe("idle");
});

test("stop aborts the run, calls transport.cancel and marks the assistant stopped", async () => {
  const fake = fakeTransport();
  const coalesce = manualCoalesce();
  const chat = make(fake.transport, { coalesce });
  chat.setDraft("stream");
  chat.submit();
  const run = fake.runs[0];
  run.emit({ type: "text-delta", delta: "partial" });
  coalesce.flush();
  expect(chat.stop()).toBe(true);
  expect(run.signal.aborted).toBe(true);
  expect(fake.cancelled.length).toBe(1);
  expect(fake.cancelled[0].turn).toBe(1);
  expect(chat.status()).toBe("idle");
  expect(chat.messages()[1]).toMatchObject({ status: "stopped" });
  expect(chat.messages()[1].parts).toMatchObject([{ kind: "text", text: "partial" }]);
  run.emit({ type: "text-delta", delta: "late" });
  coalesce.flush();
  expect(chat.messages()[1].parts[0]).toMatchObject({ text: "partial" });
  fake.settled[0].resolve();
  await tick();
  expect(chat.messages()[1].status).toBe("stopped");
  expect(chat.stop()).toBe(false);
});

test("error + retry: the failure is retryable and the user turn is not duplicated", async () => {
  const fake = fakeTransport();
  const chat = make(fake.transport);
  chat.setDraft("ask");
  chat.submit();
  fake.settled[0].reject(new Error("Upstream unavailable"));
  await tick();
  expect(chat.status()).toBe("error");
  expect(chat.error()).toMatchObject({ message: "Upstream unavailable", retryable: true, turn: 1 });
  expect(chat.messages().length).toBe(1);
  expect(chat.messages()[0].role).toBe("user");
  expect(chat.canSubmit()).toBe(false);

  expect(chat.retry()).toBe(true);
  expect(chat.error()).toBeNull();
  expect(chat.status()).toBe("streaming");
  expect(fake.requests.length).toBe(2);
  expect(fake.requests[1].turn).toBe(2);
  expect(fake.requests[1].message.id).toBe("m1");
  expect(chat.messages().length).toBe(2);
  expect(chat.messages()[1]).toMatchObject({ role: "assistant", status: "streaming" });

  fake.runs[1].emit({ type: "text-delta", delta: "recovered" });
  fake.settled[1].resolve();
  await tick();
  expect(chat.status()).toBe("idle");
  expect(chat.error()).toBeNull();
  expect(chat.messages()[1].parts).toMatchObject([{ kind: "text", text: "recovered" }]);
});

test("a non-retryable error cannot retry; dismiss clears it", async () => {
  const fake = fakeTransport();
  const chat = make(fake.transport);
  chat.setDraft("ask");
  chat.submit();
  fake.settled[0].reject({ message: "Quota exhausted", code: "quota", retryable: false });
  await tick();
  expect(chat.error()).toMatchObject({ message: "Quota exhausted", code: "quota", retryable: false });
  expect(chat.retry()).toBe(false);
  expect(chat.error()).not.toBeNull();
  expect(chat.dismissError()).toBe(true);
  expect(chat.error()).toBeNull();
  expect(chat.dismissError()).toBe(false);
  chat.setDraft("different");
  expect(chat.submit()).toBe(true);
  expect(chat.error()).toBeNull();
  expect(fake.requests[1].turn).toBe(2);
});

test("a synchronous transport throw fails the run instead of escaping submit", async () => {
  const transport: AIChatTransport = {
    send() {
      throw new Error("no network");
    },
  };
  const chat = make(transport);
  chat.setDraft("ask");
  expect(chat.submit()).toBe(true);
  expect(chat.status()).toBe("error");
  expect(chat.error()).toMatchObject({ message: "no network", retryable: true });
  expect(chat.messages().length).toBe(1);
});

test("tools and approvals: tool steps evolve and approvals are default-deny", async () => {
  const fake = fakeTransport({ tools: true, approvals: true });
  const chat = make(fake.transport);
  expect(chat.capabilities()).toEqual({ tools: true, approvals: true, attachments: false, models: false });
  chat.setDraft("run the tool");
  chat.submit();
  const run = fake.runs[0];
  run.emit({ type: "tool-start", id: "call-1", toolName: "read_file", label: "Read theme/solid-glass.json", input: "path=theme" });
  expect(chat.messages()[1].parts).toMatchObject([
    { kind: "tool", id: "call-1", toolName: "read_file", label: "Read theme/solid-glass.json", status: "running" },
  ]);

  let decision: Promise<boolean> | null = null;
  decision = run.requestApproval({ toolCallId: "call-1", toolName: "read_file", title: "Read a file?", description: "theme/solid-glass.json" });
  expect(chat.status()).toBe("awaiting-approval");
  expect(chat.pendingApproval()).toMatchObject({ kind: "approval", toolName: "read_file", status: "pending" });
  expect(chat.canSubmit()).toBe(false);
  chat.setDraft("cannot send yet");
  expect(chat.submit()).toBe(false);

  const approvalId = chat.pendingApproval()!.id;
  expect(chat.denyTool(approvalId)).toBe(true);
  expect(await decision).toBe(false);
  expect(chat.pendingApproval()).toBeNull();
  expect(chat.messages()[1].parts).toMatchObject([
    { kind: "tool", id: "call-1", status: "denied" },
    { kind: "approval", id: approvalId, status: "denied" },
  ]);
  expect(chat.approveTool(approvalId)).toBe(false);

  run.emit({ type: "tool-start", id: "call-2", toolName: "write_file", label: "Write a file" });
  // Host protocol fields ride the approval request onto the part's `details`
  // by reference (deadline/questions/receipts for a host renderApproval).
  const protocol = { deadline: "2026-12-24T12:00:00Z", questions: ["overwrite"], receipt: { id: "r1" } };
  const ask = run.requestApproval({ toolCallId: "call-2", toolName: "write_file", title: "Write the file?", details: protocol });
  const secondId = chat.pendingApproval()!.id;
  expect(chat.pendingApproval()!.details).toBe(protocol);
  expect(chat.approveTool(secondId)).toBe(true);
  expect(await ask).toBe(true);
  expect(chat.status()).toBe("streaming");
  expect(chat.messages()[1].parts.find((part) => part.kind === "approval" && part.id === secondId)).toMatchObject({
    kind: "approval",
    status: "approved",
    details: protocol,
  });
  run.emit({ type: "tool-end", id: "call-2", output: "written" });
  run.emit({ type: "text-delta", delta: "Done." });
  fake.settled[0].resolve();
  await tick();
  expect(chat.status()).toBe("idle");
  expect(chat.messages()[1].status).toBe("done");
  const parts = chat.messages()[1].parts;
  expect(parts[parts.length - 1]).toMatchObject({ kind: "text", text: "Done." });
  expect(parts.some((part) => part.kind === "tool" && part.id === "call-2" && part.status === "done" && part.output === "written")).toBe(true);

  chat.setDraft("next");
  expect(chat.submit()).toBe(true);
});

test("a stopped or failed run denies its pending approval (default deny)", async () => {
  const fake = fakeTransport({ tools: true, approvals: true });
  const chat = make(fake.transport);
  chat.setDraft("run");
  chat.submit();
  const run = fake.runs[0];
  run.emit({ type: "tool-start", id: "c1", toolName: "run_command", label: "Run a command" });
  const decision = run.requestApproval({ toolCallId: "c1", toolName: "run_command", title: "Run it?" });
  expect(chat.status()).toBe("awaiting-approval");
  expect(chat.stop()).toBe(true);
  expect(await decision).toBe(false);
  expect(chat.status()).toBe("idle");
  expect(chat.pendingApproval()).toBeNull();
  expect(chat.messages()[1].parts).toMatchObject([
    { kind: "tool", id: "c1", status: "denied" },
    { kind: "approval", status: "denied" },
  ]);
  fake.settled[0].resolve();
  await tick();
  expect(chat.messages()[1].status).toBe("stopped");

  chat.setDraft("run again");
  chat.submit();
  const second = fake.runs[1];
  second.emit({ type: "tool-start", id: "c2", toolName: "run_command" });
  const secondDecision = second.requestApproval({ toolCallId: "c2", toolName: "run_command", title: "Run again?" });
  fake.settled[1].reject(new Error("network"));
  expect(await secondDecision).toBe(false);
  await tick();
  expect(chat.status()).toBe("error");
  expect(chat.pendingApproval()).toBeNull();
});

test("approvals without the approvals capability resolve false and add no state", async () => {
  const fake = fakeTransport({ tools: true });
  const chat = make(fake.transport);
  expect(chat.capabilities()).toEqual({ tools: true, approvals: false, attachments: false, models: false });
  chat.setDraft("run");
  chat.submit();
  const run = fake.runs[0];
  run.emit({ type: "tool-start", id: "c1", toolName: "read_file" });
  expect(await run.requestApproval({ toolCallId: "c1", toolName: "read_file", title: "Read?" })).toBe(false);
  expect(chat.pendingApproval()).toBeNull();
  expect(chat.status()).toBe("streaming");
  expect(chat.messages()[1].parts.some((part) => part.kind === "approval")).toBe(false);
  expect(chat.approveTool("a1")).toBe(false);
  fake.settled[0].resolve();
  await tick();
});

test("without the tools capability tool events are ignored and no tool state exists", async () => {
  const fake = fakeTransport();
  const chat = make(fake.transport);
  expect(chat.capabilities()).toEqual({ tools: false, approvals: false, attachments: false, models: false });
  chat.setDraft("hello");
  chat.submit();
  const run = fake.runs[0];
  run.emit({ type: "tool-start", id: "c1", toolName: "read_file" });
  run.emit({ type: "tool-end", id: "c1", output: "ignored" });
  expect(await run.requestApproval({ toolCallId: "c1", toolName: "read_file", title: "x" })).toBe(false);
  expect(chat.messages()[1].parts).toEqual([]);
  expect(chat.pendingApproval()).toBeNull();
  expect(chat.approveTool("c1")).toBe(false);
  expect(chat.denyTool("c1")).toBe(false);
  run.emit({ type: "text-delta", delta: "hi" });
  fake.settled[0].resolve();
  await tick();
  expect(chat.messages()[1].parts).toMatchObject([{ kind: "text", text: "hi" }]);
  expect(resolveAIChatCapabilities(fake.transport, { capabilities: { tools: true } })).toEqual({
    tools: true,
    approvals: false,
    attachments: false,
    models: false,
  });
  expect(resolveAIChatCapabilities(fake.transport, { capabilities: { approvals: true } }).approvals).toBe(false);
});

test("attachments: a capability-gated queue rides the user turn and clears on send", async () => {
  const fake = fakeTransport({ attachments: true });
  const chat = make(fake.transport);
  expect(chat.capabilities().attachments).toBe(true);
  expect(chat.attach({ id: "f1", name: "notes.md", detail: "2 KB", assetId: "asset-1", uri: "asset://notes.md" })).toBe(true);
  expect(chat.attach({ id: "f1", name: "duplicate.md" })).toBe(false);
  expect(chat.attach({ id: "f2", name: "spec.txt" })).toBe(true);
  expect(chat.attachments().map((entry) => entry.id)).toEqual(["f1", "f2"]);
  expect(chat.canSubmit()).toBe(true);
  expect(chat.removeAttachment("f2")).toBe(true);
  expect(chat.removeAttachment("missing")).toBe(false);
  expect(chat.attachments().map((entry) => entry.id)).toEqual(["f1"]);
  chat.setDraft("read this");
  expect(chat.submit()).toBe(true);
  expect(chat.attachments()).toEqual([]);
  expect(fake.requests[0].attachments.map((entry) => entry.id)).toEqual(["f1"]);
  expect(chat.messages()[0].parts).toMatchObject([
    { kind: "text", text: "read this" },
    { kind: "attachment", attachment: { id: "f1", name: "notes.md", assetId: "asset-1" } },
  ]);
  fake.settled[0].resolve();
  await tick();

  expect(chat.submit("again", [{ id: "f9", name: "explicit.txt" }])).toBe(true);
  expect(fake.requests[1].attachments.map((entry) => entry.id)).toEqual(["f9"]);
  fake.settled[1].resolve();
  await tick();
  const plainFake = fakeTransport();
  const plain = make(plainFake.transport);
  expect(plain.attach({ id: "f1", name: "no.md" })).toBe(false);
  expect(plain.attachments()).toEqual([]);
  expect(plain.submit("hello", [{ id: "f1", name: "no.md" }])).toBe(true);
  expect(plainFake.requests[0].attachments).toEqual([]);
  expect(plain.messages()[0].parts.some((part) => part.kind === "attachment")).toBe(false);
  plainFake.settled[0].resolve();
  await tick();
});

test("model switch: capability-gated, validated against the model list and sent on the next turn", async () => {
  const fake = fakeTransport();
  const hostData = { provider: "test-lab", context: 128000 };
  const chat = make(fake.transport, {
    models: [
      { id: "nova-pro", title: "Nova Pro", data: hostData },
      { id: "nova-fast", title: "Nova Fast" },
    ],
    defaultModel: "nova-pro",
  });
  expect(chat.capabilities().models).toBe(true);
  // Opaque host data rides the model descriptor untouched (by reference).
  expect(chat.models()[0].data).toBe(hostData);
  expect(chat.models()[1].data).toBeUndefined();
  expect(chat.model()).toBe("nova-pro");
  expect(chat.setModel("nova-fast")).toBe(true);
  expect(chat.model()).toBe("nova-fast");
  expect(chat.setModel("unknown")).toBe(false);
  expect(chat.model()).toBe("nova-fast");
  expect(resolveAIChatCapabilities(fake.transport, { models: [{ id: "only", title: "Only" }] }).models).toBe(true);
  expect(resolveAIChatCapabilities({ ...fake.transport, capabilities: { models: false } }, { models: [{ id: "x", title: "X" }] }).models).toBe(false);
  expect(
    resolveAIChatCapabilities(
      { ...fake.transport, capabilities: { models: false } },
      { models: [{ id: "x", title: "X" }], capabilities: { models: true } },
    ).models,
  ).toBe(true);

  chat.setDraft("which model?");
  chat.submit();
  expect(fake.requests[0].model).toBe("nova-fast");
  fake.runs[0].emit({ type: "text-delta", delta: "fast" });
  fake.settled[0].resolve();
  await tick();

  const plain = fakeTransport();
  const noModels = make(plain.transport);
  expect(noModels.capabilities().models).toBe(false);
  expect(noModels.models()).toEqual([]);
  expect(noModels.setModel("nova-fast")).toBe(false);
  expect(noModels.model()).toBe("");
});

test("labels: English defaults overridable per key without an i18n import", () => {
  expect(DEFAULT_AI_CHAT_LABELS.send).toBe("Send");
  expect(DEFAULT_AI_CHAT_LABELS.transcript).toBe("Conversation");
  expect(DEFAULT_AI_CHAT_LABELS.loadEarlier).toBe("Load earlier messages");
  expect(DEFAULT_AI_CHAT_LABELS.removeAttachment("a.txt")).toBe("Remove a.txt");
  // Status / skeleton / tool-step words and their override round-trip.
  expect(DEFAULT_AI_CHAT_LABELS.statusIdle).toBe("Ready");
  expect(DEFAULT_AI_CHAT_LABELS.statusStreaming).toBe("Responding");
  expect(DEFAULT_AI_CHAT_LABELS.statusAwaitingApproval).toBe("Waiting for approval");
  expect(DEFAULT_AI_CHAT_LABELS.statusError).toBe("Error");
  expect(DEFAULT_AI_CHAT_LABELS.messageCount(3)).toBe("3 messages");
  expect(DEFAULT_AI_CHAT_LABELS.messageCount(1)).toBe("1 message");
  expect(DEFAULT_AI_CHAT_LABELS.messageCount(0)).toBe("0 messages");
  // No unused `you` key: the default labels carry only keys the view renders.
  expect("you" in DEFAULT_AI_CHAT_LABELS).toBe(false);
  expect(DEFAULT_AI_CHAT_LABELS.loadingEarlier).toBe("Loading earlier messages…");
  expect(DEFAULT_AI_CHAT_LABELS.toolRunning).toBe("Running");
  expect(DEFAULT_AI_CHAT_LABELS.toolDone).toBe("Done");
  expect(DEFAULT_AI_CHAT_LABELS.toolFailed).toBe("Failed");
  expect(DEFAULT_AI_CHAT_LABELS.toolDenied).toBe("Denied");
  expect(resolveAIChatLabels({ messageCount: (count) => `${count} 条消息`, toolDone: "完成" }).messageCount(2)).toBe("2 条消息");
  expect(resolveAIChatLabels({ toolDone: "完成" }).toolRunning).toBe("Running");
  const labels = resolveAIChatLabels({ send: "发送", placeholder: "写点什么", removeAttachment: (name) => `移除 ${name}` });
  expect(labels.send).toBe("发送");
  expect(labels.placeholder).toBe("写点什么");
  expect(labels.stop).toBe("Stop");
  expect(labels.removeAttachment("a.txt")).toBe("移除 a.txt");
  const fake = fakeTransport();
  const chat = make(fake.transport, { labels });
  expect(chat.labels().send).toBe("发送");
  expect(chat.labels().retry).toBe("Retry");
});

test("determinism: identical scripting gives identical transcripts and timestamps", async () => {
  const script = async (chat: AIChatController, fake: ReturnType<typeof fakeTransport>, coalesce: ReturnType<typeof manualCoalesce>) => {
    chat.setDraft("first");
    chat.submit();
    fake.runs[0].emit({ type: "text-delta", delta: "a" });
    fake.runs[0].emit({ type: "text-delta", delta: "b" });
    coalesce.flush();
    fake.settled[0].resolve();
    await tick();
    chat.setDraft("second");
    chat.submit();
    fake.settled[1].reject(new Error("fail"));
    await tick();
    chat.retry();
    fake.runs[2].emit({ type: "text-delta", delta: "fixed" });
    coalesce.flush();
    fake.settled[2].resolve();
    await tick();
  };
  const first = fakeTransport();
  const second = fakeTransport();
  const coalesceA = manualCoalesce();
  const coalesceB = manualCoalesce();
  let c1 = 0;
  let c2 = 0;
  const chatA = createAIChat({ transport: first.transport, coalesce: coalesceA, now: () => (c1 += 10) });
  const chatB = createAIChat({ transport: second.transport, coalesce: coalesceB, now: () => (c2 += 10) });
  await script(chatA, first, coalesceA);
  await script(chatB, second, coalesceB);
  expect(chatA.messages()).toEqual(chatB.messages());
  expect(chatA.messages().map((message) => message.id)).toEqual(["m1", "m2", "m3", "m5"]);
});

test("telemetry: optional events report send, ttft, stop, tool, approval, error and retry in a bounded ring", async () => {
  const fake = fakeTransport({ tools: true, approvals: true });
  const events: AIChatTelemetryEvent[] = [];
  const coalesce = manualCoalesce();
  let clock = 0;
  const chat = make(fake.transport, { coalesce, events: (event) => events.push(event), now: () => (clock += 5), maxEvents: 5 });
  chat.setDraft("hello");
  chat.submit();
  const run = fake.runs[0];
  run.emit({ type: "text-delta", delta: "x" });
  coalesce.flush();
  run.emit({ type: "tool-start", id: "c1", toolName: "read_file" });
  const ask = run.requestApproval({ toolCallId: "c1", toolName: "read_file", title: "Read?" });
  chat.approveTool(chat.pendingApproval()!.id);
  await ask;
  run.emit({ type: "tool-end", id: "c1" });
  fake.settled[0].reject(new Error("boom"));
  await tick();
  chat.retry();
  fake.settled[1].reject(new Error("again"));
  await tick();
  chat.setDraft("stop");
  chat.submit();
  fake.runs[2].emit({ type: "text-delta", delta: "y" });
  chat.stop();
  expect(events.map((event) => event.kind)).toEqual([
    "send",
    "ttft",
    "tool",
    "approval",
    "tool",
    "error",
    "retry",
    "error",
    "send",
    "ttft",
    "stop",
  ]);
  expect(events[0]).toMatchObject({ kind: "send", turn: 1, textLength: 5, attachments: 0 });
  expect(events.find((event) => event.kind === "approval")).toMatchObject({ kind: "approval", approved: true, toolName: "read_file" });
  expect(chat.recentEvents().length).toBe(5);
  expect(chat.recentEvents().map((event) => event.kind)).toEqual(["retry", "error", "send", "ttft", "stop"]);
});

// ---------------------------------------------------------------------------
// Bounded memory / infinite context
// ---------------------------------------------------------------------------

function historyMessages(total: number): AIChatMessage[] {
  const out: AIChatMessage[] = [];
  for (let index = 0; index < total; index += 1) {
    out.push({
      id: `h${index}`,
      role: index % 2 === 0 ? "user" : "assistant",
      status: "done",
      createdAt: index,
      parts: [{ kind: "text", id: `ht${index}`, text: `message ${index} ${"x".repeat(40)}` }],
    });
  }
  return out;
}

/** A cursor-paged history transport: `cursor` is the index of the page edge;
 *  `older` loads the page before, `newer` the page after. */
function pagedTransport(total: number) {
  const all = historyMessages(total);
  const pageSize = 10;
  const calls: AIChatPageRequest[] = [];
  const pages = Math.ceil(total / pageSize);
  const transport: AIChatTransport = {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "ack" });
      return Promise.resolve();
    },
    loadPage(request) {
      calls.push({ ...request });
      // Cursors are page edges: `prevCursor` = the earlier page's start offset,
      // `nextCursor` = the later page's start offset.
      let offset: number;
      if (request.cursor === undefined) {
        offset = (pages - 1) * pageSize;
      } else {
        const edge = Number(request.cursor);
        offset = request.direction === "older" ? edge - pageSize : edge;
      }
      if (offset < 0 || offset >= total) return Promise.resolve({ items: [] });
      const items = all.slice(offset, offset + pageSize);
      const prevCursor = offset > 0 ? String(offset) : undefined;
      const nextCursor = offset + pageSize < total ? String(offset + pageSize) : undefined;
      return Promise.resolve({ items, prevCursor, nextCursor });
    },
  };
  return { transport, calls, all, pages, pageSize };
}

test("infinite context: the retained window stays within the message budget and evicted pages re-fetch", async () => {
  const paged = pagedTransport(10_000);
  const chat = createAIChat({
    transport: paged.transport,
    maxMessages: 35,
    maxChars: 1_000_000,
    pageSize: 10,
    coalesce: manualCoalesce(),
  });
  expect(chat.messages().length).toBe(0);
  expect(chat.hasOlder()).toBe(false);
  expect(await chat.ensureLoaded("older")).toBe(true);
  expect(chat.messages().length).toBe(10);
  expect(chat.hasOlder()).toBe(true);
  expect(chat.hasNewer()).toBe(false);
  expect(chat.messages()[0].id).toBe("h9990");

  await chat.ensureLoaded("older");
  expect(chat.messages().length).toBe(20);
  // Newer pages are still retained; nothing exists beyond the newest edge.
  expect(chat.hasNewer()).toBe(false);

  // Scroll up: after each older page the viewport anchor sits at the oldest
  // loaded message, so eviction drops the newest pages instead.
  for (let index = 0; index < 5; index += 1) {
    chat.setAnchor(chat.messages()[0].id);
    expect(await chat.ensureLoaded("older")).toBe(true);
    chat.setAnchor(chat.messages()[0].id);
    expect(chat.cacheStats().messages).toBeLessThanOrEqual(35);
    expect(chat.messages().length).toBeLessThanOrEqual(35);
  }
  const stats = chat.cacheStats();
  expect(stats.messages).toBeLessThanOrEqual(35);
  expect(stats.pages).toBeLessThanOrEqual(4);
  expect(stats.pages).toBeGreaterThanOrEqual(1);
  // The newest pages were evicted, so a newer edge exists again.
  expect(chat.hasNewer()).toBe(true);
  expect(chat.messages().some((message) => message.id === "h9990")).toBe(false);
  const callsBefore = paged.calls.length;
  // The viewport has scrolled to the newest retained edge before asking for
  // the evicted newer page: the anchor moves with the viewport.
  chat.setAnchor(chat.messages()[chat.messages().length - 1].id);
  expect(await chat.ensureLoaded("newer")).toBe(true);
  expect(paged.calls.length).toBe(callsBefore + 1);
  expect(paged.calls[paged.calls.length - 1].direction).toBe("newer");
  expect(chat.cacheStats().messages).toBeLessThanOrEqual(35);
  const fetchedCursor = paged.calls[paged.calls.length - 1].cursor!;
  expect(chat.messages().some((message) => message.id === `h${fetchedCursor}`)).toBe(true);

  // Every page request asked for the configured page size.
  expect(paged.calls.every((call) => call.limit === 10)).toBe(true);
  // Release: every cache empties and the footprint is zero.
  chat.release();
  expect(chat.cacheStats()).toMatchObject({ messages: 0, chars: 0, pages: 0, streamingChars: 0, pendingChars: 0, parts: 0, partChars: 0, events: 0 });
  expect(chat.messages()).toEqual([]);
});

test("infinite context: the char budget bounds retained messages and send carries bounded context", async () => {
  const fake = fakeTransport();
  const chat = createAIChat({ transport: fake.transport, maxMessages: 1000, maxChars: 1200, maxContextMessages: 3, coalesce: manualCoalesce(), now: () => 1 });
  for (let index = 0; index < 40; index += 1) {
    chat.setDraft(`turn ${index} ${"y".repeat(20)}`);
    expect(chat.submit()).toBe(true);
    fake.runs[index].emit({ type: "text-delta", delta: `reply ${index} ${"z".repeat(20)}` });
    fake.settled[index].resolve();
    await tick();
    expect(chat.cacheStats().chars).toBeLessThanOrEqual(1200);
    expect(chat.cacheStats().messages).toBeLessThanOrEqual(1000);
  }
  expect(fake.requests.length).toBe(40);
  expect(fake.requests[39].context.length).toBeLessThanOrEqual(3);
  expect(fake.requests[39].context.every((message) => chat.messages().some((retained) => retained.id === message.id))).toBe(true);
  expect(chat.cacheStats().chars).toBe(chat.messages().reduce((sum, message) => sum + messageChars(message), 0));
});

test("streaming: deltas coalesce under the frame scheduler and the part text is capped with a lazy ref", async () => {
  const fake = fakeTransport();
  const coalesce = manualCoalesce();
  const chat = createAIChat({ transport: fake.transport, coalesce, maxPartChars: 50 });
  chat.setDraft("stream big");
  chat.submit();
  const run = fake.runs[0];
  for (let index = 0; index < 1000; index += 1) run.emit({ type: "text-delta", delta: "a" });
  expect(coalesce.stats().scheduled).toBe(1);
  expect(chat.cacheStats().pendingChars).toBe(1000);
  coalesce.flush();
  const part = chat.messages()[1].parts[0];
  expect(part.kind).toBe("text");
  const textPart = part as { text: string; truncated?: boolean; ref?: string };
  expect(textPart.text.length).toBe(50);
  expect(textPart.text.endsWith("…")).toBe(true);
  expect(textPart.truncated).toBe(true);
  expect(textPart.ref).toBeDefined();
  run.emit({ type: "text-delta", delta: "more" });
  coalesce.flush();
  expect(chat.messages()[1].parts.length).toBe(1);
  expect((chat.messages()[1].parts[0] as { text: string }).text.length).toBe(50);
  fake.settled[0].resolve();
  await tick();

  const second = fakeTransport();
  const secondCoalesce = manualCoalesce();
  const bounded = createAIChat({
    transport: second.transport,
    coalesce: { schedule: secondCoalesce.schedule, cancel: secondCoalesce.cancel, maxPendingChars: 10 },
  });
  bounded.setDraft("go");
  bounded.submit();
  second.runs[0].emit({ type: "text-delta", delta: "12345678901" });
  expect(bounded.cacheStats().pendingChars).toBe(0);
  expect((bounded.messages()[1].parts[0] as { text: string }).text).toBe("12345678901");
  second.settled[0].resolve();
  await tick();
});

test("lazy parts: truncated tool output and text load on demand through a bounded LRU", async () => {
  const fake = fakeTransport({ tools: true });
  const loaded: string[] = [];
  const transport: AIChatTransport = {
    ...fake.transport,
    loadPart(ref) {
      loaded.push(ref);
      return Promise.resolve(`${ref}:` + "Z".repeat(400));
    },
  };
  const chat = createAIChat({
    transport,
    coalesce: manualCoalesce(),
    maxPartChars: 20,
    maxLoadedParts: 2,
    maxLoadedPartChars: 500,
  });
  chat.setDraft("run tool");
  chat.submit();
  const run = fake.runs[0];
  run.emit({ type: "tool-start", id: "c1", toolName: "read_file", label: "Read", input: "input-" + "i".repeat(40) });
  run.emit({ type: "tool-end", id: "c1", output: "output-" + "o".repeat(100) });
  fake.settled[0].resolve();
  await tick();
  const tool = chat.messages()[1].parts.find((part) => part.kind === "tool") as {
    input?: string;
    output?: string;
    truncated?: boolean;
    refs?: { input?: string; output?: string };
  };
  expect(tool.input?.endsWith("…")).toBe(true);
  expect(tool.output?.endsWith("…")).toBe(true);
  expect(tool.truncated).toBe(true);
  expect(tool.input!.length).toBe(20);
  expect(tool.output!.length).toBe(20);
  expect(tool.refs?.input).toBe("c1:input");
  expect(tool.refs?.output).toBe("c1:output");

  expect(await chat.loadPart("c1:output")).toBe("c1:output:" + "Z".repeat(400));
  expect(loaded).toEqual(["c1:output"]);
  expect(await chat.loadPart("c1:output")).toBe("c1:output:" + "Z".repeat(400));
  expect(loaded.length).toBe(1);
  await chat.loadPart("c1:error");
  await chat.loadPart("other:output");
  expect(chat.cacheStats().parts).toBeLessThanOrEqual(2);
  const noLoader = createAIChat({ transport: fakeTransport().transport, coalesce: manualCoalesce() });
  expect(await noLoader.loadPart("nope")).toBeNull();
});

test("paging: loadAround replaces the window around a message and dedupes ids", async () => {
  const all = historyMessages(100);
  const transport: AIChatTransport = {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "ok" });
      return Promise.resolve();
    },
    loadAround(messageId) {
      const index = all.findIndex((message) => message.id === messageId);
      const start = Math.max(0, index - 2);
      const items = all.slice(start, start + 5);
      return Promise.resolve({
        items,
        prevCursor: start > 0 ? `around:${start}` : undefined,
        nextCursor: start + 5 < all.length ? `around:${start + 5}` : undefined,
      });
    },
  };
  const chat = createAIChat({ transport, maxMessages: 50, pageSize: 5, coalesce: manualCoalesce() });
  expect(await chat.ensureLoaded({ aroundId: "h50" })).toBe(true);
  expect(chat.messages().map((message) => message.id)).toEqual(["h48", "h49", "h50", "h51", "h52"]);
  expect(chat.hasOlder()).toBe(true);
  expect(chat.hasNewer()).toBe(true);
  expect(chat.loading()).toBeNull();
});

test("optimistic ids reconcile with server ids and duplicate ids collapse", async () => {
  const fake = fakeTransport();
  const coalesce = manualCoalesce();
  const chat = createAIChat({ transport: fake.transport, coalesce });
  chat.setDraft("hello");
  chat.submit();
  expect(chat.messages()[0].id).toBe("m1");
  const run = fake.runs[0];
  run.emit({ type: "adopt-id", messageId: "m1", serverId: "server-u1" });
  expect(chat.messages()[0].id).toBe("server-u1");
  run.emit({ type: "adopt-id", messageId: "m1", serverId: "server-u1" });
  expect(chat.messages().length).toBe(2);
  run.emit({ type: "adopt-id", messageId: "m2", serverId: "server-a1" });
  run.emit({ type: "text-delta", delta: "fine" });
  coalesce.flush();
  fake.settled[0].resolve();
  await tick();
  expect(chat.messages().map((message) => message.id)).toEqual(["server-u1", "server-a1"]);
  chat.setDraft("next");
  chat.submit();
  expect(fake.requests[1].message.id).toBe("m3");
  expect(fake.requests[1].context.map((message) => message.id)).toEqual(["server-u1", "server-a1"]);
});

test("release stops streams, cancels the flush timer and empties every cache", async () => {
  const fake = fakeTransport();
  const coalesce = manualCoalesce();
  const chat = createAIChat({ transport: fake.transport, coalesce, maxEvents: 10 });
  chat.setDraft("work");
  chat.submit();
  const run = fake.runs[0];
  run.emit({ type: "text-delta", delta: "pending" });
  expect(chat.cacheStats().pendingChars).toBe(7);
  chat.release();
  expect(run.signal.aborted).toBe(true);
  expect(fake.cancelled.length).toBe(1);
  expect(coalesce.stats().cancelled).toBeGreaterThanOrEqual(1);
  expect(chat.cacheStats()).toMatchObject({ messages: 0, chars: 0, pages: 0, streamingChars: 0, pendingChars: 0, parts: 0, partChars: 0, events: 0 });
  expect(chat.messages()).toEqual([]);
  expect(chat.status()).toBe("idle");
  run.emit({ type: "text-delta", delta: "after" });
  expect(chat.messages()).toEqual([]);

  const keepFake = fakeTransport();
  const keep = createAIChat({ transport: keepFake.transport, coalesce: manualCoalesce() });
  keep.setDraft("a");
  keep.submit();
  keepFake.runs[0].emit({ type: "text-delta", delta: "one" });
  keepFake.settled[0].resolve();
  await tick();
  keep.clearCache({ keep: 1 });
  expect(keep.messages().length).toBe(1);
  expect(keep.messages()[0].role).toBe("assistant");
  keep.clearCache();
  expect(keep.messages()).toEqual([]);
});

// ---------------------------------------------------------------------------
// Review follow-ups: bounded streaming, terminal caches, trimmed pages
// ---------------------------------------------------------------------------

test("streaming cap: a flood of data, notice, tool and approval parts stays within the part and char budgets", async () => {
  const fake = fakeTransport({ tools: true, approvals: true });
  const coalesce = manualCoalesce();
  const chat = createAIChat({
    transport: fake.transport,
    coalesce,
    maxPartChars: 100,
    maxStreamingParts: 12,
    maxStreamingChars: 600,
  });
  chat.setDraft("flood");
  chat.submit();
  const run = fake.runs[0];
  // 500 data parts with large payloads: capped to the streaming budget.
  for (let index = 0; index < 500; index += 1) {
    run.emit({ type: "data", id: `d${index}`, dataType: "blob", payload: { text: "D".repeat(200) } });
  }
  let streaming = chat.messages()[1];
  expect(streaming.parts.length).toBeLessThanOrEqual(12);
  expect(messageChars(streaming)).toBeLessThanOrEqual(600);
  expect(streaming.truncated).toBe(true);
  expect(streaming.droppedParts).toBeGreaterThan(0);
  expect(chat.cacheStats().streamingChars).toBeLessThanOrEqual(600);
  // Each data part's payload is capped (large payloads become lazy refs).
  run.emit({ type: "data", id: "big", dataType: "blob", payload: { text: "B".repeat(4000) } });
  run.emit({ type: "notice", text: "N".repeat(500) });
  run.emit({ type: "tool-start", id: "tool-1", toolName: "x".repeat(500), label: "L".repeat(500), input: "I".repeat(500) });
  const tool = run.requestApproval({ toolCallId: "tool-1", toolName: "t".repeat(500), title: "T".repeat(500), description: "E".repeat(500) });
  streaming = chat.messages()[1];
  expect(streaming.parts.length).toBeLessThanOrEqual(12);
  expect(messageChars(streaming)).toBeLessThanOrEqual(600);
  const parts = streaming.parts;
  for (const part of parts) {
    if (part.kind === "data") {
      expect(part.dataType.length).toBeLessThanOrEqual(100);
      if (part.truncated) expect(part.payload).toBeUndefined();
      if (part.payload !== undefined) expect(serializeLen(part.payload)).toBeLessThanOrEqual(100);
    }
    if (part.kind === "notice") expect(part.text.length).toBeLessThanOrEqual(100);
    if (part.kind === "approval") {
      expect(part.title.length).toBeLessThanOrEqual(100);
      expect((part.description ?? "").length).toBeLessThanOrEqual(100);
      expect(part.toolName.length).toBeLessThanOrEqual(100);
    }
    if (part.kind === "tool") {
      expect(part.label.length).toBeLessThanOrEqual(100);
      expect(part.toolName.length).toBeLessThanOrEqual(100);
      expect((part.input ?? "").length).toBeLessThanOrEqual(100);
    }
  }
  // Approvals are default-deny (false) when the streaming budget cannot hold one.
  const toolOutcome = await Promise.race([tool, Promise.resolve("pending")]);
  expect(toolOutcome === false || toolOutcome === "pending").toBe(true);
  // Settling enforces the same cap on the finalized message.
  coalesce.flush();
  fake.settled[0].resolve();
  await tick();
  const finalized = chat.messages()[1];
  expect(finalized.parts.length).toBeLessThanOrEqual(12);
  // The user turn is capped too.
  expect(chat.messages()[0].parts[0].kind).toBe("text");
  const long = "U".repeat(500);
  chat.setDraft(long);
  chat.submit();
  const userPart = chat.messages()[2].parts[0] as { text: string; truncated?: boolean; ref?: string };
  expect(userPart.text.length).toBe(100);
  expect(userPart.truncated).toBe(true);
  expect(userPart.ref).toBeDefined();
  fake.settled[1].resolve();
  await tick();
});

function serializeLen(value: unknown): number {
  try {
    const serialized = JSON.stringify(value);
    return typeof serialized === "string" ? serialized.length : 0;
  } catch {
    return 0;
  }
}

test("approval flood: repeated requestApproval calls keep the streaming message bounded", async () => {
  const fake = fakeTransport({ tools: true, approvals: true });
  const chat = createAIChat({
    transport: fake.transport,
    coalesce: manualCoalesce(),
    maxPartChars: 50,
    maxStreamingParts: 3,
    maxStreamingChars: 200,
  });
  chat.setDraft("approvals");
  chat.submit();
  const run = fake.runs[0];
  const decisions: Promise<boolean>[] = [];
  for (let index = 0; index < 40; index += 1) {
    decisions.push(run.requestApproval({ toolName: "t", title: `Approval ${index}`, description: "d".repeat(300) }));
  }
  const streaming = chat.messages()[1];
  expect(streaming.parts.length).toBeLessThanOrEqual(3);
  expect(messageChars(streaming)).toBeLessThanOrEqual(200);
  // At least one refusal resolved false (default deny, budget full).
  let refused = false;
  for (const decision of decisions) {
    const outcome = await Promise.race([decision, Promise.resolve("pending")]);
    if (outcome === false) refused = true;
  }
  expect(refused).toBe(true);
  // Pending approvals still resolve from the UI; stop default-denies the rest.
  const pending = chat.pendingApproval();
  if (pending) {
    expect(chat.approveTool(pending.id)).toBe(true);
  }
  chat.stop();
  // Every accepted approval is now resolved (the approval flood hangs otherwise).
  const outcomes = await Promise.all(decisions);
  expect(outcomes.filter((value) => value === true).length).toBeLessThanOrEqual(3);
  expect(chat.cacheStats().streamingChars).toBe(0);
});

test("release/clearCache are terminal: in-flight loadPage and loadAround resolved later are ignored", async () => {
  const pendingPages: Array<{ resolve: (page: AIChatMessagePage) => void }> = [];
  const page: AIChatMessagePage = {
    items: historyMessages(2).map((message) => ({ ...message, id: `late-${message.id}` })),
    prevCursor: "late-prev",
    nextCursor: "late-next",
  };
  const loadTransport: AIChatTransport = {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "ok" });
      return Promise.resolve();
    },
    loadPage() {
      return new Promise<AIChatMessagePage>((resolve) => pendingPages.push({ resolve }));
    },
    loadAround() {
      return new Promise<AIChatMessagePage>((resolve) => pendingPages.push({ resolve }));
    },
  };
  const chat = createAIChat({ transport: loadTransport, coalesce: manualCoalesce() });
  const inFlight = chat.ensureLoaded("older");
  chat.release();
  pendingPages[0].resolve(page);
  expect(await inFlight).toBe(false);
  expect(chat.cacheStats()).toMatchObject({ messages: 0, chars: 0, pages: 0, parts: 0, events: 0 });
  expect(chat.messages()).toEqual([]);
  // The same guard applies to clearCache while a load is in flight.
  const second = createAIChat({ transport: loadTransport, coalesce: manualCoalesce() });
  const load2 = second.ensureLoaded("older");
  second.clearCache();
  pendingPages[1].resolve(page);
  expect(await load2).toBe(false);
  expect(second.messages()).toEqual([]);
  // loadAround too.
  const third = createAIChat({ transport: loadTransport, coalesce: manualCoalesce() });
  const around = third.ensureLoaded({ aroundId: "late-h0" });
  third.release();
  pendingPages[2].resolve(page);
  expect(await around).toBe(false);
  expect(third.messages()).toEqual([]);
});

test("loadPart: concurrent resolves for one ref do not double-count and the LRU stays within maxLoadedPartChars", async () => {
  const resolvers = new Map<string, Array<(value: string) => void>>();
  const fake = fakeTransport();
  const transport: AIChatTransport = {
    ...fake.transport,
    loadPart(ref) {
      return new Promise<string>((resolve) => {
        const list = resolvers.get(ref) ?? [];
        list.push(resolve);
        resolvers.set(ref, list);
      });
    },
  };
  const chat = createAIChat({ transport, coalesce: manualCoalesce(), maxLoadedParts: 4, maxLoadedPartChars: 50 });
  const a = chat.loadPart("r1");
  const b = chat.loadPart("r1");
  const c = chat.loadPart("r1");
  expect(resolvers.get("r1")!.length).toBe(1);
  resolvers.get("r1")![0]("A".repeat(40));
  expect(await Promise.all([a, b, c])).toEqual(["A".repeat(40), "A".repeat(40), "A".repeat(40)]);
  expect(chat.cacheStats().partChars).toBe(40);
  const d = chat.loadPart("r2");
  resolvers.get("r2")![0]("B".repeat(40));
  await d;
  expect(chat.cacheStats().partChars).toBeLessThanOrEqual(50);
  expect(chat.cacheStats().parts).toBeLessThanOrEqual(4);
  // A late resolve after release is ignored.
  const e = chat.loadPart("r3");
  chat.release();
  resolvers.get("r3")![0]("C".repeat(40));
  expect(await e).toBeNull();
  expect(chat.cacheStats().partChars).toBe(0);
});

/** A history transport that serves pages and loadAround over one array, with
 *  `pageSize` pages keyed by start offset. */
function pagedAroundTransport(total: number) {
  const all = historyMessages(total);
  const pageSize = 10;
  const transport: AIChatTransport = {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "ack" });
      return Promise.resolve();
    },
    loadPage(request) {
      let offset: number;
      if (request.cursor === undefined) offset = Math.floor((total - 1) / pageSize) * pageSize;
      else offset = request.direction === "older" ? Number(request.cursor) - pageSize : Number(request.cursor);
      if (offset < 0 || offset >= total) return Promise.resolve({ items: [] });
      const items = all.slice(offset, offset + pageSize);
      return Promise.resolve({
        items,
        prevCursor: offset > 0 ? String(offset) : undefined,
        nextCursor: offset + pageSize < total ? String(offset + pageSize) : undefined,
      });
    },
    loadAround(messageId) {
      const index = all.findIndex((message) => message.id === messageId);
      if (index < 0) return Promise.resolve({ items: [] });
      const start = Math.max(0, Math.floor(index / pageSize) * pageSize);
      const items = all.slice(start, start + pageSize);
      return Promise.resolve({
        items,
        prevCursor: start > 0 ? String(start) : undefined,
        nextCursor: start + pageSize < total ? String(start + pageSize) : undefined,
      });
    },
  };
  return { transport, all };
}

test("clearCache({ keep }): respects the budget, keeps cursors and older/newer history reachable", async () => {
  const paged = pagedAroundTransport(100);
  const chat = createAIChat({
    transport: paged.transport,
    maxMessages: 12,
    maxChars: 1_000_000,
    pageSize: 10,
    coalesce: manualCoalesce(),
  });
  await chat.ensureLoaded("older");
  expect(chat.messages().length).toBe(10);
  expect(chat.messages()[0].id).toBe("h90");
  expect(chat.hasOlder()).toBe(true);
  chat.clearCache({ keep: 5 });
  expect(chat.messages().length).toBe(5);
  // Older history stays reachable through the dropped neighbour.
  expect(chat.hasOlder()).toBe(true);
  expect(await chat.ensureLoaded("older")).toBe(true);
  expect(chat.messages().length).toBeLessThanOrEqual(12);
  expect(chat.messages()[0].id < "h95").toBe(true);
  // keep 500 exceeds the budget: trims to it.
  chat.clearCache({ keep: 500 });
  expect(chat.cacheStats().messages).toBeLessThanOrEqual(12);
  expect(chat.cacheStats().chars).toBeLessThanOrEqual(1_000_000);
  // Cursors remain valid after clearCache(0).
  chat.clearCache({ keep: 0 });
  expect(chat.hasOlder()).toBe(true);
  expect(await chat.ensureLoaded("older")).toBe(true);
  expect(chat.messages().length).toBeGreaterThan(0);
});

test("single oversized page: trimming keeps the anchor/newest and the dropped side re-loads without a gap", async () => {
  const all = historyMessages(500);
  const aroundTransport: AIChatTransport = {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "ack" });
      return Promise.resolve();
    },
    loadPage() {
      return Promise.resolve({ items: [...all], prevCursor: "big-prev", nextCursor: "big-next" });
    },
    loadAround(messageId) {
      const index = all.findIndex((message) => message.id === messageId);
      if (index < 0) return Promise.resolve({ items: [] });
      const start = Math.max(0, index - 4);
      const items = all.slice(start, start + 9);
      return Promise.resolve({
        items,
        prevCursor: start > 0 ? String(start) : undefined,
        nextCursor: start + 9 < all.length ? String(start + 9) : undefined,
      });
    },
  };
  const contiguous = (ids: string[]) => {
    const numbers = ids.map((id) => Number(id.slice(1)));
    for (let index = 0; index < numbers.length; index += 1) {
      if (index > 0 && numbers[index] !== numbers[index - 1] + 1) return false;
    }
    return true;
  };
  // Newest anchor (null): the newest message is kept; older items are trimmed
  // from the far side and stay reloadable through the trimmed handle.
  const chat = createAIChat({ transport: aroundTransport, maxMessages: 500, maxChars: 1500, coalesce: manualCoalesce() });
  await chat.ensureLoaded("older"); // no cursor: loads the 500-item newest page
  expect(chat.messages()[chat.messages().length - 1].id).toBe("h499");
  expect(chat.messages()[0].id).not.toBe("h0");
  expect(chat.cacheStats().chars).toBeLessThanOrEqual(1500);
  expect(chat.messages().length).toBeLessThan(500);
  expect(chat.hasOlder()).toBe(true);
  // Scrolling up: reload the dropped older side; the window stays contiguous.
  expect(await chat.ensureLoaded("older")).toBe(true);
  expect(chat.cacheStats().chars).toBeLessThanOrEqual(1500);
  expect(contiguous(chat.messages().map((message) => message.id))).toBe(true);
  // A concrete anchor: h0 is kept and the dropped newer side is reloadable.
  const anchored = createAIChat({ transport: aroundTransport, maxMessages: 500, maxChars: 1500, coalesce: manualCoalesce() });
  anchored.setAnchor("h0");
  await anchored.ensureLoaded({ aroundId: "h0" });
  expect(anchored.messages()[0].id).toBe("h0");
  expect(anchored.cacheStats().chars).toBeLessThanOrEqual(1500);
  expect(anchored.hasNewer()).toBe(true);
  expect(await anchored.ensureLoaded("newer")).toBe(true);
  expect(anchored.messages()[0].id).toBe("h0");
  expect(contiguous(anchored.messages().map((message) => message.id))).toBe(true);
  expect(anchored.cacheStats().chars).toBeLessThanOrEqual(1500);
});

test("loadAround dedupes ids and keeps a bounded window", async () => {
  const all = historyMessages(100);
  const duplicated = historyMessages(5); // the same ids h0..h4 as the head of `all`
  const transport: AIChatTransport = {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "ok" });
      return Promise.resolve();
    },
    loadAround() {
      const items = [...all.slice(48, 53), ...duplicated, ...all.slice(48, 50)];
      return Promise.resolve({ items, prevCursor: "p", nextCursor: "n" });
    },
  };
  const chat = createAIChat({ transport, maxMessages: 20, pageSize: 5, coalesce: manualCoalesce() });
  expect(await chat.ensureLoaded({ aroundId: "h50" })).toBe(true);
  const ids = chat.messages().map((message) => message.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(chat.cacheStats().messages).toBe(ids.length);
  expect(ids.length).toBeLessThanOrEqual(20);
});

test("paging guarded while streaming: loadAround is refused during an active turn", async () => {
  const fake = fakeTransport();
  let aroundCalls = 0;
  const transport: AIChatTransport = {
    ...fake.transport,
    loadAround() {
      aroundCalls += 1;
      return Promise.resolve({ items: historyMessages(3) });
    },
  };
  const chat = createAIChat({ transport, coalesce: manualCoalesce() });
  chat.setDraft("busy");
  chat.submit();
  expect(await chat.ensureLoaded({ aroundId: "h0" })).toBe(false);
  expect(aroundCalls).toBe(0);
  expect(chat.messages().length).toBe(2);
  fake.settled[0].resolve();
  await tick();
  expect(await chat.ensureLoaded({ aroundId: "h0" })).toBe(true);
  expect(aroundCalls).toBe(1);
});

test("streaming ceiling: tool-end with huge fields is shrunk to the streaming char budget", async () => {
  const fake = fakeTransport({ tools: true });
  const coalesce = manualCoalesce();
  const chat = createAIChat({
    transport: fake.transport,
    coalesce,
    maxPartChars: 8000,
    maxStreamingChars: 400,
    maxStreamingParts: 8,
  });
  chat.setDraft("tool");
  chat.submit();
  const run = fake.runs[0];
  run.emit({ type: "tool-start", id: "c1", toolName: "T".repeat(800), label: "L".repeat(800), input: "I".repeat(800) });
  run.emit({
    type: "tool-end",
    id: "c1",
    output: "O".repeat(800),
    error: "E".repeat(800),
    patch: "P".repeat(800),
  });
  const streaming = chat.messages()[1];
  expect(messageChars(streaming)).toBeLessThanOrEqual(400);
  expect(chat.cacheStats().streamingChars).toBeLessThanOrEqual(400);
  const tool = streaming.parts.find((part) => part.kind === "tool") as {
    label: string;
    toolName: string;
    input?: string;
    output?: string;
    error?: string;
    patch?: string;
    truncated?: boolean;
    refs?: Record<string, string | undefined>;
  };
  expect(tool).toBeDefined();
  expect(tool.truncated).toBe(true);
  expect(tool.label.length).toBeLessThanOrEqual(400);
  expect((tool.output ?? "").length).toBeLessThanOrEqual(400);
  // Every shortened field keeps a lazy ref for loadPart.
  expect(Object.keys(tool.refs ?? {}).length).toBeGreaterThan(0);
  coalesce.flush();
  fake.settled[0].resolve();
  await tick();
  const finalized = chat.messages()[1];
  expect(messageChars(finalized)).toBeLessThanOrEqual(400);
});

test("streaming ceiling: flushDeltas after an approval-heavy message never exceeds maxStreamingChars", async () => {
  const fake = fakeTransport({ tools: true, approvals: true });
  const coalesce = manualCoalesce();
  const chat = createAIChat({
    transport: fake.transport,
    coalesce,
    maxPartChars: 8000,
    maxStreamingChars: 300,
    maxStreamingParts: 16,
  });
  chat.setDraft("approval then text");
  chat.submit();
  const run = fake.runs[0];
  // A pending approval occupying nearly the whole ceiling (protected).
  const decision = run.requestApproval({ toolName: "write_file", title: "T".repeat(120), description: "D".repeat(120) });
  let streaming = chat.messages()[1];
  expect(messageChars(streaming)).toBeLessThanOrEqual(300);
  expect(chat.pendingApproval()).not.toBeNull();
  // Append deltas repeatedly: the cap shrinks/drops text around the approval
  // and the invariant holds at every flush.
  for (let index = 0; index < 20; index += 1) {
    run.emit({ type: "text-delta", delta: "x".repeat(40) });
    coalesce.flush();
    streaming = chat.messages()[1];
    expect(messageChars(streaming)).toBeLessThanOrEqual(300);
    expect(chat.cacheStats().streamingChars).toBeLessThanOrEqual(300);
  }
  // The approval is still pending (protected) and resolvable.
  const firstPending = chat.pendingApproval();
  expect(firstPending).not.toBeNull();
  chat.denyTool(firstPending!.id);
  expect(await decision).toBe(false);
  // A second approval either fits (shrunk) or resolves false (default deny);
  // whichever way, the ceiling holds and no approval is left dangling.
  const second = run.requestApproval({ toolName: "other", title: "A".repeat(200), description: "B".repeat(200) });
  expect(messageChars(chat.messages()[1])).toBeLessThanOrEqual(300);
  let secondOutcome: boolean | "pending" = "pending";
  const raced = await Promise.race([second, Promise.resolve("pending" as const)]);
  if (raced === "pending") {
    let pending = chat.pendingApproval();
    while (pending) {
      chat.denyTool(pending.id);
      pending = chat.pendingApproval();
    }
    secondOutcome = await second;
  } else {
    secondOutcome = raced;
  }
  expect(secondOutcome === false || secondOutcome === true).toBe(true);
  expect(messageChars(chat.messages()[1])).toBeLessThanOrEqual(300);
  fake.settled[0].resolve();
  await tick();
  expect(messageChars(chat.messages()[1])).toBeLessThanOrEqual(300);
});

test("streaming ceiling: an approval that cannot fit the part budget resolves false (default deny)", async () => {
  const fake = fakeTransport({ tools: true, approvals: true });
  const flow = manualCoalesce();
  const chat = createAIChat({
    transport: fake.transport,
    coalesce: flow,
    maxStreamingParts: 1,
    maxStreamingChars: 500,
  });
  chat.setDraft("one approval only");
  chat.submit();
  const run = fake.runs[0];
  const first = run.requestApproval({ toolName: "a", title: "First", description: "one" });
  expect(chat.pendingApproval()).not.toBeNull();
  // The part budget is full: a second approval is refused (false), and the
  // first is untouched.
  expect(await run.requestApproval({ toolName: "b", title: "Second", description: "two" })).toBe(false);
  expect(chat.pendingApproval()?.title).toBe("First");
  chat.approveTool(chat.pendingApproval()!.id);
  expect(await first).toBe(true);
  expect(messageChars(chat.messages()[1])).toBeLessThanOrEqual(500);
  expect(chat.messages()[1].parts.length).toBeLessThanOrEqual(1);
  fake.settled[0].resolve();
  await tick();
});

test("streaming ceiling: tool-start plus many deltas stays under maxStreamingChars throughout", async () => {
  const fake = fakeTransport({ tools: true, approvals: true });
  const coalesce = manualCoalesce();
  const chat = createAIChat({
    transport: fake.transport,
    coalesce,
    maxPartChars: 8000,
    maxStreamingChars: 250,
    maxStreamingParts: 8,
  });
  chat.setDraft("mixed");
  chat.submit();
  const run = fake.runs[0];
  run.emit({ type: "tool-start", id: "c1", toolName: "run", label: "Run", input: "args ".repeat(200) });
  expect(messageChars(chat.messages()[1])).toBeLessThanOrEqual(250);
  for (let index = 0; index < 50; index += 1) {
    run.emit({ type: "text-delta", delta: "chunk".repeat(10) });
    coalesce.flush();
    expect(messageChars(chat.messages()[1])).toBeLessThanOrEqual(250);
  }
  run.emit({ type: "tool-end", id: "c1", output: "out".repeat(500) });
  expect(messageChars(chat.messages()[1])).toBeLessThanOrEqual(250);
  run.emit({ type: "notice", text: "note ".repeat(200) });
  expect(messageChars(chat.messages()[1])).toBeLessThanOrEqual(250);
  run.emit({ type: "data", dataType: "blob", payload: "z".repeat(5000) });
  expect(messageChars(chat.messages()[1])).toBeLessThanOrEqual(250);
  expect(chat.cacheStats().streamingChars).toBeLessThanOrEqual(250);
  fake.settled[0].resolve();
  await tick();
  expect(messageChars(chat.messages()[1])).toBeLessThanOrEqual(250);
});

test("clearCache clears a stuck loading state and a later ensureLoaded succeeds", async () => {
  let resolvePending: ((page: AIChatMessagePage) => void) | null = null;
  let calls = 0;
  const all = historyMessages(30);
  const pageOf = (start: number): AIChatMessagePage => {
    const items = all.slice(start, start + 10);
    return {
      items,
      prevCursor: start > 0 ? String(start) : undefined,
      nextCursor: start + 10 < 30 ? String(start + 10) : undefined,
    };
  };
  const transport: AIChatTransport = {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "ok" });
      return Promise.resolve();
    },
    loadPage(request) {
      calls += 1;
      if (request.cursor === undefined && calls === 1) {
        return new Promise<AIChatMessagePage>((resolve) => {
          resolvePending = resolve;
        });
      }
      const start = request.cursor === undefined ? 20 : request.direction === "older" ? Number(request.cursor) - 10 : Number(request.cursor);
      if (start < 0 || start >= 30) return Promise.resolve({ items: [] });
      return Promise.resolve(pageOf(start));
    },
    loadAround(messageId) {
      const index = all.findIndex((message) => message.id === messageId);
      if (index < 0) return Promise.resolve({ items: [] });
      const start = Math.max(0, Math.floor(index / 10) * 10);
      return Promise.resolve(pageOf(start));
    },
  };
  const chat = createAIChat({ transport, maxMessages: 12, pageSize: 10, coalesce: manualCoalesce() });
  const first = chat.ensureLoaded("older");
  expect(chat.loading()).toBe("older");
  chat.clearCache();
  expect(chat.loading()).toBeNull();
  // The stale load resolves after clearCache: ignored, loading stays clear.
  resolvePending!({ items: historyMessages(10).map((message) => ({ ...message, id: `stale-${message.id}` })) });
  expect(await first).toBe(false);
  expect(chat.loading()).toBeNull();
  expect(chat.cacheStats().messages).toBe(0);
  // A subsequent ensureLoaded works (not stuck behind the stale load).
  expect(await chat.ensureLoaded("older")).toBe(true);
  expect(chat.loading()).toBeNull();
  expect(chat.messages().length).toBe(10);
  expect(chat.messages().some((message) => message.id.startsWith("stale-"))).toBe(false);
  expect(chat.cacheStats().messages).toBeLessThanOrEqual(12);
  // Repeat with a kept tail: budget stays respected and edges stay truthful.
  expect(await chat.ensureLoaded("older")).toBe(true);
  chat.clearCache({ keep: 3 });
  expect(chat.loading()).toBeNull();
  expect(chat.cacheStats().messages).toBeLessThanOrEqual(12);
  expect(chat.hasOlder()).toBe(true);
  expect(await chat.ensureLoaded("older")).toBe(true);
  expect(chat.cacheStats().messages).toBeLessThanOrEqual(12);
});

test("autoLoadInitialPage defaults true and can be disabled; an empty server page is the end of history (no looping)", async () => {
  const paged = pagedTransport(10);
  const automatic = createAIChat({ transport: paged.transport, pageSize: 10, coalesce: manualCoalesce() });
  expect(automatic.autoLoadInitialPage()).toBe(true);
  // The view's first-page load: ensureLoaded("older") with no cursor on an
  // empty window requests the newest page once.
  expect(await automatic.ensureLoaded("older")).toBe(true);
  expect(paged.calls.length).toBe(1);
  expect(paged.calls[0]).toMatchObject({ cursor: undefined, direction: "older", limit: 10 });
  expect(automatic.messages().map((message) => message.id)).toEqual(historyMessages(10).map((message) => message.id));

  const manual = createAIChat({ transport: paged.transport, pageSize: 10, autoLoadInitialPage: false, coalesce: manualCoalesce() });
  expect(manual.autoLoadInitialPage()).toBe(false);

  // An empty page (even with cursors) is the end of history: ensureLoaded
  // reports false and keeps the window and cursors as they were, so a loader
  // calling it from the start edge cannot loop.
  let emptyCalls = 0;
  const emptyTransport: AIChatTransport = {
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "ok" });
      return Promise.resolve();
    },
    loadPage() {
      emptyCalls += 1;
      return Promise.resolve({ items: [], prevCursor: "should-not-loop" });
    },
  };
  const empty = createAIChat({ transport: emptyTransport, pageSize: 10, coalesce: manualCoalesce() });
  expect(await empty.ensureLoaded("older")).toBe(false);
  expect(empty.messages()).toEqual([]);
  expect(empty.hasOlder()).toBe(false);
  expect(empty.hasNewer()).toBe(false);
  expect(empty.loading()).toBeNull();
  expect(await empty.ensureLoaded("older")).toBe(false);
  expect(emptyCalls).toBe(2);
  // With existing history, an empty older page leaves the window and cursor
  // untouched (hasOlder stays truthful, no phantom page is appended).
  const keep = pagedAroundTransport(20);
  let olderCalls = 0;
  const halfTransport: AIChatTransport = {
    ...keep.transport,
    loadPage(request) {
      olderCalls += 1;
      if (request.cursor !== undefined) return Promise.resolve({ items: [], prevCursor: "stale" });
      return keep.transport.loadPage!(request);
    },
  };
  const half = createAIChat({ transport: halfTransport, pageSize: 10, coalesce: manualCoalesce() });
  expect(await half.ensureLoaded("older")).toBe(true);
  expect(half.messages().length).toBe(10);
  expect(half.hasOlder()).toBe(true);
  expect(await half.ensureLoaded("older")).toBe(false);
  expect(half.messages().length).toBe(10);
  expect(half.hasOlder()).toBe(true);
  expect(olderCalls).toBe(2);
});
