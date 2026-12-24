// The AI Chat View's default composer (kit `Composer`) under IME composition:
// a submit or send press while composing must not reach the controller, and a
// send after the composition ends works. Driven through nsh 0.11.0's
// `app.compose`.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 960, height: 800, platform: "macos" as const };

test("AIChatView: the default composer gates submit on IME composition", async () => {
  const app = await open("./ime.fixture.tsx", VIEWPORT);

  await app.type("id:ime-chat-composer-input", "Hello view");
  expect(app.shows("text:sends=")).toBe(true);

  // Start a composition: no send, the draft stays intact.
  await app.compose("id:ime-chat-composer-input", "ni");
  expect(app.value("id:ime-chat-composer-input")).toBe("Hello view");
  await app.submit("id:ime-chat-composer-input");
  expect(app.shows("text:sends=")).toBe(true);
  expect(app.shows("id:ime-chat-message-m1")).toBe(false);

  // A send-button press while composing is refused too.
  await app.compose("id:ime-chat-composer-input", "hao");
  await app.press("id:ime-chat-composer >> label:Send message");
  expect(app.shows("text:sends=")).toBe(true);
  expect(app.shows("id:ime-chat-message-m1")).toBe(false);

  // End the composition and send: the controller (and transport) receives it.
  await app.compose("id:ime-chat-composer-input", "");
  await app.press("id:ime-chat-composer >> label:Send message");
  await app.waitUntil(() => app.shows("id:ime-chat-message-m1"));
  expect(app.shows("text:sends=Hello view")).toBe(true);
  expect(app.shows("text:Hello view")).toBe(true);
});
