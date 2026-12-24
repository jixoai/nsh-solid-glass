// The AI Chat Command View's contract, driven through the live fixture: the
// single-line command row (Enter sends, Stop while streaming, Send/Stop marks),
// the bounded latest-exchange result pane (shared message/part primitives,
// tool rows, default-deny approvals, notices), the visible status live region,
// the error banner's Retry/Dismiss, the slots/renderer seams, and controller
// ownership (owned `options` released on unmount).

import { expect, open, test } from "nsh/test";
import { aiChatCommandSlice } from "./command-view";

const VIEWPORT = { width: 1100, height: 1300, platform: "macos" as const };

const statusOf = (app: Awaited<ReturnType<typeof open>>, id: string): string =>
  app.texts(`id:${id}-status`).join("") || "";

test("AIChatCommandView: empty state, input row slots and typed IME-gated send with a visible status live region", async () => {
  const app = await open("./command-view.fixture.tsx", VIEWPORT);

  // Slots around the command row and the empty state.
  expect(app.shows("id:cmd-header-slot")).toBe(true);
  expect(app.shows("id:cmd-leading-slot")).toBe(true);
  expect(app.shows("id:cmd-trailing-slot")).toBe(true);
  expect(app.shows("id:cmd-empty")).toBe(true);
  expect(app.shows("text:No messages yet")).toBe(true);
  expect(app.shows("id:cmd-result")).toBe(true);
  // The status line is a visible small polite live region with real words.
  expect(statusOf(app, "cmd")).toBe("Ready · 0 messages");
  expect(app.accessibility("id:cmd-status")?.role).toBe("status");
  expect(app.accessibility("id:cmd-status")?.name).toBe("Ready · 0 messages");
  const idleStatus = app.viewStyle("id:cmd-status");
  expect(idleStatus?.effectiveOpacity).toBe(1);
  expect(app.layout("id:cmd-status")?.height ?? 0).toBeGreaterThan(0);

  // The command input is a real single-line field bound to the controller
  // draft; the Send mark is disabled while the draft is empty.
  await app.type("id:cmd-input", "Hello command");
  expect(app.value("id:cmd-input")).toBe("Hello command");
  expect(app.accessibility("id:cmd-send")?.disabled).toBe(false);
  expect(app.shows("id:cmd-message-m1")).toBe(false);
  expect(app.shows("id:cmd-stop")).toBe(false);

  // Enter sends through the field's submit: the optimistic user turn lands and
  // the streaming assistant turn appears in the result pane.
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("id:cmd-result-message-m1"));
  expect(app.shows("text:Hello command")).toBe(true);
  expect(app.shows("id:cmd-result-message-m2")).toBe(true);
  expect(statusOf(app, "cmd")).toBe("Responding · 2 messages");
  // While streaming the Send mark is swapped for Stop; a submit is refused.
  expect(app.shows("id:cmd-stop")).toBe(true);
  expect(app.shows("id:cmd-send")).toBe(false);

  // A streamed chunk lands in the result pane, then the turn settles.
  await app.press("id:emit-chunk");
  await app.waitUntil(() => app.shows("text:streamed"));
  await app.wait(60);
  expect(app.shows("text:streamed")).toBe(true);
  await app.press("id:settle");
  await app.waitUntil(() => statusOf(app, "cmd") === "Ready · 2 messages");
  expect(app.shows("text:streamed")).toBe(true);
  expect(app.shows("id:cmd-empty")).toBe(false);
  // After the settle the Send mark returns.
  expect(app.shows("id:cmd-send")).toBe(true);
  expect(app.shows("id:cmd-stop")).toBe(false);
});

test("AIChatCommandView: Stop aborts the streaming turn, error shows Retry/Dismiss and retry re-runs the turn", async () => {
  const app = await open("./command-view.fixture.tsx", VIEWPORT);

  // A streamed chunk keeps the assistant turn so Stop leaves a stopped message.
  await app.type("id:cmd-input", "Hello");
  await app.press("id:cmd-send");
  await app.waitUntil(() => app.shows("id:cmd-result-message-m2"));
  await app.press("id:emit-chunk");
  await app.waitUntil(() => app.shows("text:streamed"));
  await app.wait(60);
  expect(app.shows("text:streamed")).toBe(true);

  await app.press("id:cmd-stop");
  await app.waitUntil(() => statusOf(app, "cmd") === "Ready · 2 messages");
  expect(app.shows("text:Stopped")).toBe(true);
  expect(statusOf(app, "cmd")).toBe("Ready · 2 messages");
  expect(app.shows("id:cmd-send")).toBe(true);

  // A failed turn shows the error banner with Retry and Dismiss, and the
  // status line reports the error words.
  await app.type("id:cmd-input", "Hello again");
  await app.press("id:cmd-send");
  await app.waitUntil(() => app.shows("id:cmd-result-message-m4"));
  await app.press("id:fail");
  await app.waitUntil(() => app.shows("id:cmd-error"));
  expect(app.shows("text:The response failed")).toBe(true);
  expect(app.shows("text:Boom")).toBe(true);
  expect(app.shows("id:cmd-error-retry")).toBe(true);
  expect(statusOf(app, "cmd")).toBe("Error · 3 messages");

  await app.press("id:cmd-error-retry");
  await app.waitUntil(() => !app.shows("id:cmd-error"));
  expect(app.shows("id:cmd-error")).toBe(false);
  expect(statusOf(app, "cmd")).toBe("Responding · 4 messages");
  // Retry asked the transport again; the result pane shows the retried turn.
  expect(app.shows("text:Hello again")).toBe(true);

  await app.press("id:cmd-stop");
  await app.waitUntil(() => statusOf(app, "cmd") === "Ready · 3 messages");
  expect(statusOf(app, "cmd")).toBe("Ready · 3 messages");
});

test("AIChatCommandView: tool running -> done and approval default-deny render through the shared primitives", async () => {
  const app = await open("./command-view.fixture.tsx", VIEWPORT);

  // A tool turn renders the controlled kit Tool in the result pane.
  await app.type("id:cmd-input", "write it");
  await app.press("id:cmd-send");
  await app.waitUntil(() => app.shows("id:cmd-result-message-m1"));
  await app.press("id:emit-tool");
  await app.waitUntil(() => app.shows("id:cmd-tool-call-1"));
  expect(app.shows("text:Running")).toBe(true);
  await app.press("id:finish-tool");
  await app.waitUntil(() => app.shows("text:Done"));
  expect(app.shows("text:Running")).toBe(false);
  expect(app.shows("id:cmd-tool-call-1")).toBe(true);

  // A pending approval renders the kit Confirmation; deny is the card's
  // action, so denying resolves the part to Denied and the turn continues.
  await app.press("id:ask-approval");
  await app.waitUntil(() => app.shows("id:cmd-approval-a2"));
  expect(app.shows("text:Write the file?")).toBe(true);
  expect(statusOf(app, "cmd")).toBe("Waiting for approval · 2 messages");
  expect(app.shows("id:cmd-approval-a2-deny")).toBe(true);
  expect(app.shows("id:cmd-approval-a2-approve")).toBe(true);
  await app.press("id:cmd-approval-a2-deny");
  await app.waitUntil(() => app.shows("id:cmd-approval-a2-status"));
  expect(app.shows("text:Denied")).toBe(true);
  await app.press("id:settle");
  await app.waitUntil(() => statusOf(app, "cmd") === "Ready · 2 messages");
});

test("AIChatCommandView: the result pane shows the latest exchange only (bounded slice, never older history)", async () => {
  const app = await open("./command-view.fixture.tsx", VIEWPORT);
  // The seeded controller has two exchanges (s1/s2 older, s3/s4 latest). Only
  // the latest exchange renders in the result pane; the older rows stay in the
  // controller's window (AIChatView's job), not here.
  expect(app.shows("id:seeded-cmd-result-message-s3")).toBe(true);
  expect(app.shows("id:seeded-cmd-result-message-s4")).toBe(true);
  expect(app.shows("text:Latest reply")).toBe(true);
  expect(app.shows("id:seeded-cmd-result-message-s1")).toBe(false);
  expect(app.shows("id:seeded-cmd-result-message-s2")).toBe(false);
  expect(app.shows("text:Older prompt")).toBe(false);
  expect(app.shows("text:Older reply")).toBe(false);
  // The status line still counts the whole retained window.
  expect(statusOf(app, "seeded-cmd")).toBe("Ready · 4 messages");
  // renderMessage overrides one row in the result (the latest user turn) while
  // the rest keep the default rows.
  expect(app.shows("id:seeded-custom-s3")).toBe(true);
  expect(app.shows("text:custom: s3")).toBe(true);
  expect(app.shows("text:Latest prompt")).toBe(false);

  // Sending a new command in the seeded chat moves the slice to the new turn:
  // the previous latest exchange leaves the result pane.
  await app.press("id:send-seeded");
  // The controller mints its own ids for the new turn (m1/m2); the seeded
  // s1..s4 rows stay in the window behind them.
  await app.waitUntil(() => app.shows("id:seeded-cmd-result-message-m1"));
  expect(app.shows("text:Latest prompt")).toBe(false);
  expect(app.shows("id:seeded-cmd-result-message-s3")).toBe(false);
  await app.waitUntil(() => app.shows("id:seeded-cmd-result-message-m2"));
  expect(app.shows("text:new prompt")).toBe(true);
  expect(statusOf(app, "seeded-cmd")).toBe("Ready · 6 messages");
});

test("AIChatCommandView: the slice is pure and bounded to the latest exchange (unit)", () => {
  const message = (id: string, role: "user" | "assistant"): { id: string; role: "user" | "assistant"; status: "done"; createdAt: number; parts: Array<{ kind: "text"; id: string; text: string }> } => ({
    id,
    role,
    status: "done",
    createdAt: 0,
    parts: [{ kind: "text", id: `${id}-t`, text: id }],
  });
  // Empty stays empty.
  expect(aiChatCommandSlice([]).length).toBe(0);
  // Only assistant rows (no user message in the window): the newest row only.
  expect(aiChatCommandSlice([message("a1", "assistant"), message("a2", "assistant")]).map((item) => item.id).join(",")).toBe("a2");
  // User + assistant: the whole exchange.
  expect(aiChatCommandSlice([message("u1", "user"), message("a1", "assistant")]).map((item) => item.id).join(",")).toBe("u1,a1");
  // Two exchanges: only the last user turn onward.
  expect(
    aiChatCommandSlice([message("u0", "user"), message("a0", "assistant"), message("u1", "user"), message("a1", "assistant")])
      .map((item) => item.id)
      .join(","),
  ).toBe("u1,a1");
  // A trailing run of assistant rows after the last user is capped at 4.
  expect(
    aiChatCommandSlice([
      message("u1", "user"),
      message("a1", "assistant"),
      message("a2", "assistant"),
      message("a3", "assistant"),
      message("a4", "assistant"),
      message("a5", "assistant"),
    ])
      .map((item) => item.id)
      .join(","),
  ).toBe("u1,a1,a2,a3");
});

test("AIChatCommandView: slots header/footer/result stay reactive, the empty slot replaces Empty, and renderMessagePart overrides a part", async () => {
  const app = await open("./command-view.fixture.tsx", VIEWPORT);

  // The lean controller's custom empty slot replaces the default Empty.
  expect(app.shows("id:lean-cmd-empty")).toBe(true);
  expect(app.shows("text:Custom empty slot")).toBe(true);

  // Reactive slots: header/footer/result toggle live after mount.
  expect(app.shows("id:cmd-reactive-header")).toBe(true);
  expect(app.shows("id:cmd-reactive-footer")).toBe(false);
  expect(app.shows("id:cmd-reactive-result-slot")).toBe(false);
  expect(app.shows("id:reactive-cmd-result-pane")).toBe(true);

  await app.press("id:toggle-header");
  await app.waitUntil(() => !app.shows("id:cmd-reactive-header"));
  await app.press("id:toggle-footer");
  await app.waitUntil(() => app.shows("id:cmd-reactive-footer"));
  await app.press("id:toggle-result");
  await app.waitUntil(() => app.shows("id:cmd-reactive-result-slot"));
  // The custom result replaces the whole default result pane; the outer
  // `<prefix>-result` surface and its testID stay (the slot renders inside it).
  expect(app.shows("id:reactive-cmd-result-pane")).toBe(false);
  expect(app.shows("id:reactive-cmd-result-scroller")).toBe(false);
  expect(app.shows("text:custom result: 0")).toBe(true);

  // Toggle the result off and send through the reactive chat: the default pane
  // returns (its empty state while no exchange exists), and renderMessagePart
  // replaces the assistant text part once the reply lands.
  await app.press("id:toggle-result");
  await app.waitUntil(() => app.shows("id:reactive-cmd-result-pane"));
  await app.type("id:reactive-cmd-input", "part check");
  await app.press("id:reactive-cmd-send");
  await app.waitUntil(() => app.shows("id:cmd-custom-part"));
  expect(app.shows("id:reactive-cmd-result-scroller")).toBe(true);
  expect(app.shows("text:part: reactive reply (assistant)")).toBe(true);
  expect(app.shows("text:reactive reply")).toBe(false);
});

test("AIChatCommandView with options owns its controller and releases it on unmount", async () => {
  const app = await open("./command-view.fixture.tsx", VIEWPORT);
  // The view created its own controller: empty state, input, send works.
  expect(app.shows("id:owned-command-empty")).toBe(true);
  await app.type("id:owned-command-input", "owned hello");
  await app.press("id:owned-command-send");
  await app.waitUntil(() => app.shows("id:owned-command-result-message-m1"));
  expect(app.shows("text:owned hello")).toBe(true);
  expect(app.texts("id:owned-cancel").join("")).toBe("owned cancel: no");
  // Unmount the owned view: the effect cleanup calls release(), which aborts
  // the active run and calls transport.cancel.
  await app.press("id:toggle-owned");
  await app.waitUntil(() => app.texts("id:owned-cancel").join("") === "owned cancel: cancelled");
  expect(app.shows("id:owned-command")).toBe(false);
  // Remount: a fresh owned controller starts empty and is usable again.
  await app.press("id:toggle-owned");
  await app.waitUntil(() => app.shows("id:owned-command-empty"));
  await app.type("id:owned-command-input", "again");
  await app.press("id:owned-command-send");
  await app.waitUntil(() => app.shows("id:owned-command-result-message-m1"));
  expect(app.shows("text:again")).toBe(true);
});
