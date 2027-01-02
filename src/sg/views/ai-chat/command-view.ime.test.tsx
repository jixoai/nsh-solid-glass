// The AI Chat Command View's single-line command input under IME composition:
// a programmatic submit or Send press while composing must not reach the
// controller, and a send after the composition ends works. Driven through nsh
// 0.11.0's `app.compose`; the gate is the shared `compositionGate()` over the
// `InputGroupInput`'s `onCompositionChange`.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 960, height: 800, platform: "macos" as const };

test("AIChatCommandView: the command input gates submit and Send on IME composition", async () => {
  const app = await open("./command-view.ime.fixture.tsx", VIEWPORT);

  await app.type("id:ime-cmd-input", "Hello view");
  expect(app.shows("text:sends=")).toBe(true);

  // Start a composition: no send, the draft stays intact.
  await app.compose("id:ime-cmd-input", "ni");
  expect(app.value("id:ime-cmd-input")).toBe("Hello view");
  // A programmatic submit while composing never sends: nsh 0.11 fires
  // onSubmit in the same turn (the gate refuses it); nsh 0.12 commits the
  // composition like Enter and fires no onSubmit at all (nsh #7553).
  await app.submit("id:ime-cmd-input");
  expect(app.shows("text:sends=")).toBe(true);
  expect(app.shows("id:ime-cmd-result-message-m1")).toBe(false);
  const draft = app.value("id:ime-cmd-input") ?? "";
  expect(["Hello view", "Hello viewni"]).toContain(draft);

  // A Send-mark press while composing is refused too.
  await app.compose("id:ime-cmd-input", "hao");
  await app.press("id:ime-cmd-send");
  expect(app.shows("text:sends=")).toBe(true);
  expect(app.shows("id:ime-cmd-result-message-m1")).toBe(false);

  // End the composition and send: the controller (and transport) receives it.
  await app.compose("id:ime-cmd-input", "");
  await app.press("id:ime-cmd-send");
  await app.waitUntil(() => app.shows("id:ime-cmd-result-message-m1"));
  expect(app.shows(`text:sends=${draft}`)).toBe(true);
  expect(app.shows(`text:${draft}`)).toBe(true);
});
