// IME / CJK composition gating for the composer inputs, driven through nsh
// 0.11.0's real composition API (`app.compose`). These tests pin the measured
// nsh behaviour and the kit's gate on it: an active composition reports
// `onCompositionChange(true)` without changing the value; a programmatic
// submit or a send-button press while composing is refused; once the
// composition ends (or on the Enter the input consumes as the IME's commit),
// sending works normally.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 960, height: 900, platform: "macos" as const };

test("Composer: submit and send press are refused during IME composition; after the composition ends it sends", async () => {
  const app = await open("./composer-ime.fixture.tsx", VIEWPORT);

  await app.type("id:ime-composer-input", "Hello");
  expect(app.shows("text:composer submitted=none composing=false")).toBe(true);

  // Starting a composition shows the marked text and reports composing; no
  // change and no submit.
  await app.compose("id:ime-composer-input", "ni");
  expect(app.shows("text:composer submitted=none composing=true")).toBe(true);
  expect(app.value("id:ime-composer-input")).toBe("Hello");

  // A programmatic submit (nsh's return key / submitBehavior path) while
  // composing never sends: nsh 0.11 ends the composition and fires onSubmit
  // in the same turn (the kit gate refuses it); nsh 0.12 commits the
  // composition like Enter and fires no onSubmit at all (nsh #7553).
  await app.submit("id:ime-composer-input");
  expect(app.shows("text:composer submitted=none composing=false")).toBe(true);
  const draft = app.value("id:ime-composer-input") ?? "";
  expect(["Hello", "Helloni"]).toContain(draft);

  // A send-button press while composing is refused too and leaves the
  // composition active.
  await app.compose("id:ime-composer-input", "hao");
  expect(app.shows("text:composer submitted=none composing=true")).toBe(true);
  await app.press("id:ime-composer >> label:Send message");
  expect(app.shows("text:composer submitted=none composing=true")).toBe(true);
  expect(app.value("id:ime-composer-input")).toBe(draft);

  // Ending the composition clears the gate; the next send delivers the text.
  await app.compose("id:ime-composer-input", "");
  expect(app.shows("text:composer submitted=none composing=false")).toBe(true);
  await app.press("id:ime-composer >> label:Send message");
  expect(app.shows(`text:composer submitted=${draft} composing=false`)).toBe(true);
  expect(app.value("id:ime-composer-input")).toBe("");
});

test("Composer: Enter during a composition commits natively without sending; a CJK composition is gated the same way", async () => {
  const app = await open("./composer-ime.fixture.tsx", VIEWPORT);

  await app.type("id:ime-composer-input", "World");
  await app.compose("id:ime-composer-input", "你好");
  expect(app.shows("text:composer submitted=none composing=true")).toBe(true);

  // nsh 0.11.0 consumes a keyboard Enter during an active composition as the
  // IME's commit gesture: the composed text reaches onChange, the composition
  // ends, and onSubmit does not fire at all.
  await app.keyboard.press("enter");
  expect(app.shows("text:composer submitted=none composing=false")).toBe(true);
  expect(app.value("id:ime-composer-input")).toBe("World你好");

  // The committed text sends normally on the next Enter / send press.
  await app.press("id:ime-composer >> label:Send message");
  expect(app.shows("text:composer submitted=World你好 composing=false")).toBe(true);
  expect(app.value("id:ime-composer-input")).toBe("");
});

test("PromptInput: submit and send press are refused during IME composition; after the composition ends it sends", async () => {
  const app = await open("./composer-ime.fixture.tsx", VIEWPORT);

  await app.type("id:ime-prompt-input", "Prompt");
  expect(app.shows("text:prompt submitted=none composing=false")).toBe(true);

  await app.compose("id:ime-prompt-input", "ni");
  expect(app.shows("text:prompt submitted=none composing=true")).toBe(true);

  // nsh 0.11: the composition ends and onSubmit fires in the same turn (the
  // kit gate refuses it); nsh 0.12: the composition commits like Enter and no
  // onSubmit fires (nsh #7553). Either way nothing is sent.
  await app.submit("id:ime-prompt-input");
  expect(app.shows("text:prompt submitted=none composing=false")).toBe(true);
  const draft = app.value("id:ime-prompt-input") ?? "";
  expect(["Prompt", "Promptni"]).toContain(draft);

  await app.compose("id:ime-prompt-input", "hao");
  await app.press("id:ime-prompt >> label:Send prompt");
  expect(app.shows("text:prompt submitted=none composing=true")).toBe(true);

  await app.compose("id:ime-prompt-input", "");
  expect(app.shows("text:prompt submitted=none composing=false")).toBe(true);
  await app.press("id:ime-prompt >> label:Send prompt");
  expect(app.shows(`text:prompt submitted=${draft} composing=false`)).toBe(true);
  expect(app.value("id:ime-prompt-input")).toBe("");
});
