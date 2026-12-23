// The upstream-parity Solid Glass AI components, driven through the live
// gallery. The tests assert the app a person sees: typed text, presses,
// disclosures, selected rows and readouts — never a React or CSS class.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 1280, height: 2400, platform: "macos" as const };

test("Composer types, sends; ComposerFooter, ComposerFooterEnd and ComposerPick wrap it", async () => {
  const app = await open("./solid-ai.fixture.tsx", VIEWPORT);

  expect(app.enabled("label:Send message")).toBe(false);
  await app.type("id:composer-input", "Hello parity");
  expect(app.value("id:composer-input")).toBe("Hello parity");

  await app.press("label:Send message");
  expect(app.shows("text:Submitted: Hello parity")).toBe(true);
  expect(app.value("id:composer-input")).toBe("");

  await app.press("label:Mode");
  expect(app.shows("text:Fast")).toBe(true);
  await app.press("label:Fast");
  await app.waitUntil(() => !app.shows("text:Thoughtful"));
  expect(app.shows("text:Fast")).toBe(true);
});

test("StatusGlyph, TurnStatus and RollingNumber report a live turn", async () => {
  const app = await open("./solid-ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Thinking")).toBe(true);
  expect(app.shows("text:482")).toBe(true);
  expect(app.shows("text:A live step")).toBe(false);
  expect(app.shows("id:glyph")).toBe(true);
  // The label is gradient-clipped (upstream `.status-shimmer`): transparent
  // ink with real text; the empty case has no label text at all.
  expect(app.spanStyle("text:Thinking")?.color).toBe("#00000000");

  await app.press("label:Thinking");
  expect(app.shows("text:A live step")).toBe(true);
  await app.press("label:Thinking");
  expect(app.shows("text:A live step")).toBe(false);

  await app.press("label:Advance tokens");
  await app.waitUntil(() => app.shows("text:582"));
  expect(app.shows("text:582")).toBe(true);
});

test("StepGroup, StepList, StepRow, OutputBlock, DiffStats and DiffView disclose their detail", async () => {
  const app = await open("./solid-ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Running the gates")).toBe(true);
  expect(app.shows("text:+2")).toBe(true);
  expect(app.shows("text:−1")).toBe(true);
  expect(app.shows("text:12 passed")).toBe(true);

  expect(app.shows("text:+const b = 3;")).toBe(true);
  expect(app.shows("text:diff --git a/a.ts b/a.ts")).toBe(true);

  expect(app.shows("text:cat theme/solid-glass.json")).toBe(false);
  await app.press("label:Read theme/solid-glass.json >> nth=2");
  expect(app.shows("text:cat theme/solid-glass.json")).toBe(true);
});

test("AskCard answers and ContextRing opens its parts and numbers", async () => {
  const app = await open("./solid-ai.fixture.tsx", VIEWPORT);

  await app.press("label:Ship it");
  expect(app.shows("text:Answered: Ship it")).toBe(true);

  expect(app.shows("text:Conversation")).toBe(false);
  await app.press("label:Context window 38%");
  expect(app.shows("text:48.2k / 128k (38%)")).toBe(true);
  await app.press("text:Context window");
  expect(app.shows("text:Conversation")).toBe(true);
  expect(app.shows("text:31.2k")).toBe(true);
  expect(app.shows("text:24.4%")).toBe(true);
});

test("TaskNotice, DotLoader and Tag show background work and remove a tag", async () => {
  const app = await open("./solid-ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Tests finished · 4.2 s")).toBe(true);
  expect(app.shows("text:Build failed")).toBe(true);
  expect(app.shows("text:Subagent stopped")).toBe(true);
  expect(app.shows("id:dot-loader")).toBe(true);

  expect(app.shows("text:42%")).toBe(true);
  expect(app.shows("text:Broken")).toBe(true);
  expect(app.count("label:Remove tag")).toBe(1);
  await app.press("label:Remove tag");
  expect(app.count("label:Remove tag")).toBe(0);
});

test("AgentPanel and PanelRow choose a row; AttachmentGroup and AttachmentTrigger open the card", async () => {
  const app = await open("./solid-ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Chosen: row-1")).toBe(true);
  await app.press("id:panel-row-2");
  expect(app.shows("text:Chosen: row-2")).toBe(true);
  expect(app.accessibility("id:panel-row-2")?.selected).toBe(true);

  await app.press("label:Open tokens");
  expect(app.shows("text:Opened: opened")).toBe(true);
});

test("Questionnaire, QuestionnaireProgress, QuestionnaireItem, QuestionnaireTitle, QuestionnaireDescription, QuestionnaireChoices, QuestionnaireChoice, QuestionnaireChoiceDescription, QuestionnaireInput, QuestionnaireError, QuestionnaireActions, QuestionnairePrevious, QuestionnaireSkip, QuestionnaireNext and QuestionnaireSubmit run", async () => {
  const app = await open("./solid-ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Question 1 of 2")).toBe(true);
  expect(app.shows("text:Choose one to continue")).toBe(true);
  expect(app.shows("id:q-previous")).toBe(true);
  expect(app.shows("id:q-skip")).toBe(true);

  await app.press("id:q-ink");
  expect(app.accessibility("id:q-ink")?.checked).toBe("true");
  await app.press("id:q-next");
  expect(app.shows("text:Answer: ink")).toBe(true);

  await app.press("id:q-previous");
  await app.press("id:q-clear");
  await app.press("id:q-submit");
  expect(app.shows("text:Answer: clear")).toBe(true);
  await app.type("id:q-input", "A note");
  expect(app.value("id:q-input")).toBe("A note");
});

test("StatusGlyph, RollingNumber and DotLoader hold static frames under reduced motion", async () => {
  const still = await open("./solid-ai.fixture.tsx", { width: 1280, height: 2400, platform: "macos", reducedMotion: true, clock: {} });
  const before = still.workCounts();
  await still.wait(20);
  // Advancing the injected clock too: a live rAF loop would tick here, while
  // under reduced motion the glyph and the loader hold one static frame.
  still.clock!.runFor(60);
  const after = still.workCounts();
  expect(after.ops - before.ops).toBe(0);
  expect(after.commits - before.commits).toBe(0);
  expect(still.shows("id:glyph")).toBe(true);
  expect(still.shows("id:dot-loader")).toBe(true);

  // RollingNumber changes land at their target at once under RM.
  expect(still.shows("text:482")).toBe(true);
  await still.press("label:Advance tokens");
  expect(still.shows("text:582")).toBe(true);
  expect(still.shows("text:482")).toBe(false);
  await still.wait(200);
  expect(still.shows("text:582")).toBe(true);
});
