// The AI Chat View skeleton's contract, driven through the live fixture: the
// controller binds draft/input, send, stop, error retry, tool step and
// approval, the composer capability gates (models/attachments), the header
// slot, the `renderMessagePart` override and the lean transcript.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 820, height: 900, platform: "macos" as const };

test("AIChatView: header slot, empty state, send and a streamed reply", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);
  expect(app.shows("id:chat-header-slot")).toBe(true);
  expect(app.shows("text:Header slot")).toBe(true);
  expect(app.shows("id:chat-empty")).toBe(true);
  expect(app.shows("text:No messages yet")).toBe(true);

  // The composer is bound to the controller draft.
  await app.type("id:chat-composer-input", "Hello view");
  expect(app.value("id:chat-composer-input")).toBe("Hello view");
  expect(app.shows("id:ai-chat-message-m1")).toBe(false);
  expect(app.shows("label:Send")).toBe(true);

  await app.press("label:Send");
  await app.waitUntil(() => app.shows("id:ai-chat-message-m1"));
  expect(app.shows("text:Hello view")).toBe(true);
  expect(app.shows("id:ai-chat-message-m2")).toBe(true);
  expect(app.shows("text:Responding…")).toBe(true);
  // While streaming the composer shows Stop; a new submit is refused.
  expect(app.shows("label:Stop")).toBe(true);

  await app.press("id:emit-chunk");
  await app.waitFor("text:streamed");
  await app.wait(60);
  expect(app.shows("text:streamed")).toBe(true);
  await app.press("id:settle");
  await app.waitUntil(() => !app.shows("text:Responding…"));
  expect(app.shows("text:streamed")).toBe(true);
  expect(app.shows("id:chat-status")).toBe(true);
  // The hidden status region reports idle after the settle.
  expect(app.texts()).toContain("status=idle model=nova-pro messages=2");
});

test("AIChatView: stop, error + retry, and the custom renderMessagePart", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);

  await app.type("id:chat-composer-input", "Hello");
  await app.press("label:Send");
  await app.waitUntil(() => app.shows("id:ai-chat-message-m2"));
  await app.press("id:emit-notice");
  await app.waitUntil(() => app.shows("id:custom-notice-n2"));
  expect(app.shows("text:notice: Heads up (assistant)")).toBe(true);
  expect(app.shows("text:Heads up")).toBe(false);
  // The default notice Alert is replaced by the render prop (testID differs).
  expect(app.shows("id:ai-chat-notice-n1")).toBe(false);
  // A streamed chunk keeps the assistant turn so Stop leaves a stopped message.
  await app.press("id:emit-chunk");
  await app.waitFor("text:streamed");
  await app.wait(60);
  expect(app.shows("text:streamed")).toBe(true);

  await app.press("label:Stop");
  await app.waitUntil(() => !app.shows("text:Responding…"));
  expect(app.shows("text:Stopped")).toBe(true);
  expect(app.texts()).toContain("status=idle model=nova-pro messages=2");

  // A failed turn shows the error banner with Retry and Dismiss.
  await app.type("id:chat-composer-input", "Hello again");
  await app.press("label:Send");
  await app.waitUntil(() => app.shows("id:ai-chat-message-m4"));
  await app.press("id:fail");
  await app.waitUntil(() => app.shows("id:chat-error"));
  expect(app.shows("text:The response failed")).toBe(true);
  expect(app.shows("text:Boom")).toBe(true);
  expect(app.shows("id:chat-error-retry")).toBe(true);

  await app.press("id:chat-error-retry");
  await app.waitUntil(() => !app.shows("id:chat-error"));
  expect(app.shows("id:chat-error")).toBe(false);
  // Retry asked the transport again; the transcript did not duplicate the user turn.
  expect(app.shows("text:Hello again")).toBe(true);
  expect(app.texts()).toContain("status=streaming model=nova-pro messages=4");

  await app.press("label:Stop");
  await app.waitUntil(() => !app.shows("label:Stop"));
  expect(app.texts()).toContain("status=idle model=nova-pro messages=3");
});

test("AIChatView: model switch, attachments capability and the tool + approval flow", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);

  // Models appear from the controller's model list and update it.
  expect(app.shows("id:chat-composer-model")).toBe(true);
  await app.press("id:chat-composer-model");
  await app.waitUntil(() => app.shows("id:chat-composer-model-model-nova-fast"));
  await app.press("id:chat-composer-model-model-nova-fast");
  await app.waitUntil(() => !app.shows("id:chat-composer-model-model-nova-fast"));
  expect(app.texts()).toContain("status=idle model=nova-fast messages=0");

  // The lean controller has no capabilities: empty state only, no model picker.
  expect(app.shows("id:lean-chat")).toBe(true);
  expect(app.shows("text:No messages yet")).toBe(true);

  // Send and ask approval: the approval card shows Approve/Deny; denying updates.
  await app.type("id:chat-composer-input", "write it");
  await app.press("label:Send");
  await app.waitUntil(() => app.shows("id:ai-chat-message-m1"));
  await app.press("id:emit-tool");
  await app.waitUntil(() => app.shows("id:ai-chat-tool-call-1"));
  await app.press("id:ask-approval");
  await app.waitUntil(() => app.shows("id:ai-chat-approval-a2"));
  expect(app.shows("text:Write the file?")).toBe(true);
  expect(app.shows("label:Approve")).toBe(true);
  expect(app.shows("label:Deny")).toBe(true);
  await app.press("label:Deny");
  await app.waitUntil(() => app.shows("text:Denied"));
  expect(app.shows("text:Denied")).toBe(true);
  await app.press("id:settle");
  await app.waitUntil(() => app.texts().includes("status=idle model=nova-fast messages=2"));
});

test("AIChatView with options owns its controller and releases it on unmount", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);
  // The view created its own controller: empty state, composer, send works.
  expect(app.shows("id:owned-chat-empty")).toBe(true);
  await app.type("id:owned-chat-composer-input", "owned hello");
  await app.press("label:Send");
  await app.waitUntil(() => app.shows("id:ai-chat-message-m1"));
  expect(app.shows("text:owned hello")).toBe(true);
  expect(app.texts()).toContain("owned cancel: no");
  // Unmount the owned view: the effect cleanup calls release(), which aborts
  // the active run and calls transport.cancel.
  await app.press("id:toggle-owned");
  await app.waitUntil(() => app.texts().includes("owned cancel: cancelled"));
  expect(app.texts()).toContain("owned cancel: cancelled");
  expect(app.shows("id:owned-chat")).toBe(false);
  // Remount: a fresh owned controller starts empty and is usable again.
  await app.press("id:toggle-owned");
  await app.waitUntil(() => app.shows("id:owned-chat-empty"));
  expect(app.shows("id:owned-chat-empty")).toBe(true);
  await app.type("id:owned-chat-composer-input", "again");
  await app.press("label:Send");
  await app.waitUntil(() => app.shows("id:ai-chat-message-m1"));
  expect(app.shows("text:again")).toBe(true);
});
