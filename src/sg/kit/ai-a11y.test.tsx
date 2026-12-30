// Accessibility, keyboard and reduced-motion coverage for the AI family, driven
// through two live fixtures. Each interaction walks the real Tab order and
// presses real keys; every assertion is about what assistive technologies read
// or what a key did, never a style object.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 900, height: 5000, platform: "macos" as const, reducedMotion: true };

type App = Awaited<ReturnType<typeof open>>;

/** Tab until the fixture's focus tracker names `id` (the section's first
 * focus stop) or the walk runs out. */
async function at(app: App, id: string, max = 80): Promise<boolean> {
  for (let i = 0; i < max; i += 1) {
    if ((app.texts().find((text) => text.startsWith("Focus:")) ?? "") === `Focus: ${id}`) return true;
    await app.keyboard.press("tab");
  }
  return false;
}

const focusOf = (app: App) => (app.texts().find((text) => text.startsWith("Focus:")) ?? "").replace("Focus: ", "");
const stateOf = (app: App) => app.texts().find((text) => text.startsWith("confirm=")) ?? "";
const logOf = (app: App) => app.texts().find((text) => text.startsWith("log=")) ?? "";

test("Composer: Enter sends, Shift+Enter breaks the line, the mark reports send vs stop", async () => {
  // Enter and Shift+Enter are the input's native submit behaviour, independent
  // of the motion setting (reduced motion keeps the walk fast).
  const app = await open("./ai-a11y.fixture.tsx", VIEWPORT);

  expect(await at(app, "composer")).toBe(true);
  // Empty composer: the send mark is disabled and the accessible label is the
  // send label, not the stop label.
  expect(app.accessibility("role:button[Send message]")?.role).toBe("button");
  expect(app.accessibility("role:button[Send message]")?.disabled).toBe(true);
  expect(app.shows("role:button[Stop message]")).toBe(false);

  await app.type("id:a11y-composer-input", "Hello");
  expect(app.accessibility("role:button[Send message]")?.disabled).toBe(false);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:composer sent=Hello stops=0"));
  expect(app.value("id:a11y-composer-input")).toBe("");

  // Shift+Enter adds a newline and does not send.
  await app.type("id:a11y-composer-input", "Line");
  await app.keyboard.press("shift+enter");
  await app.type("id:a11y-composer-input", "Two");
  expect(app.value("id:a11y-composer-input")).toBe("Line\nTwo");
  expect(app.shows("text:composer sent=Hello stops=0")).toBe(true);

  // Keyboard reach: typing then Tab lands on the send mark; Space sends.
  await app.type("id:a11y-composer-input", "!");
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:composer sent=Line\nTwo! stops=0"));
  expect(app.value("id:a11y-composer-input")).toBe("");

  // While a turn runs with nothing to send, the mark becomes Stop with its own
  // accessible label and state, and Space on it stops the turn.
  await app.press("label:Arm composer");
  await app.waitUntil(() => app.shows("role:button[Stop message]"));
  expect(app.accessibility("role:button[Stop message]")?.role).toBe("button");
  expect(app.accessibility("role:button[Stop message]")?.disabled).toBe(false);
  expect(app.shows("role:button[Send message]")).toBe(false);
  await app.keyboard.press("tab");
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:composer sent=Line\nTwo! stops=1"));
  expect(app.shows("text:composer sent=Line\nTwo! stops=1")).toBe(true);
});

test("PromptInput: Enter and Shift+Enter, disabled and loading states, keyboard Stop", async () => {
  const app = await open("./ai-a11y.fixture.tsx", VIEWPORT);

  // A disabled prompt refuses input and its send mark reports disabled.
  expect(app.accessibility("id:a11y-prompt-disabled >> role:button[Send disabled]")?.disabled).toBe(true);
  expect(app.accessibility("id:a11y-prompt-disabled-input")?.disabled).toBe(true);
  await expect(app.press("id:a11y-prompt-disabled-input")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });

  expect(await at(app, "prompt")).toBe(true);
  await app.type("id:a11y-prompt-input", "Take one");
  await app.keyboard.press("shift+enter");
  await app.type("id:a11y-prompt-input", "Take two");
  expect(app.value("id:a11y-prompt-input")).toBe("Take one\nTake two");
  expect(app.shows("text:prompt sent=none stops=0")).toBe(true);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:prompt sent=Take one\nTake two stops=0"));
  expect(app.value("id:a11y-prompt-input")).toBe("");

  // Loading: the send mark gives way to Stop, reachable by Tab and fired by Space.
  await app.press("label:Arm prompt");
  await app.waitUntil(() => app.shows("role:button[Stop generation]"));
  expect(app.accessibility("role:button[Stop generation]")?.role).toBe("button");
  expect(app.shows("role:button[Send prompt]")).toBe(false);
  expect(await at(app, "prompt")).toBe(true);
  let stopped = false;
  for (let i = 0; i < 6 && !stopped; i += 1) {
    await app.keyboard.press("tab");
    await app.keyboard.press("space");
    await app.wait(60);
    stopped = app.shows("text:prompt sent=Take one\nTake two stops=1");
  }
  expect(stopped).toBe(true);
});

test("disclosures expose button role and expanded state and toggle from the keyboard", async () => {
  const app = await open("./ai-a11y.fixture.tsx", VIEWPORT);

  // Reasoning: button role, expanded state, Space opens and Enter closes.
  expect(await at(app, "reasoning")).toBe(true);
  expect(app.accessibility("role:button[Reasoning]")?.expanded).toBe(false);
  expect(app.shows("text:Reasoning body text")).toBe(false);
  await app.keyboard.press("space");
  expect(app.accessibility("role:button[Reasoning]")?.expanded).toBe(true);
  expect(app.shows("text:Reasoning body text")).toBe(true);
  await app.keyboard.press("enter");
  expect(app.accessibility("role:button[Reasoning]")?.expanded).toBe(false);
  expect(app.shows("text:Reasoning body text")).toBe(false);

  // Tool: the trigger names the tool and reports expanded; Space opens input/output.
  expect(await at(app, "tool")).toBe(true);
  expect(app.accessibility("role:button[run_tests]")?.expanded).toBe(false);
  expect(app.shows("text:suite: ai")).toBe(false);
  await app.keyboard.press("space");
  expect(app.accessibility("role:button[run_tests]")?.expanded).toBe(true);
  expect(app.shows("text:suite: ai")).toBe(true);

  // StepRow: names the step, reports expanded; Space reveals its detail.
  expect(await at(app, "step")).toBe(true);
  expect(app.accessibility("role:button[Read the config]")?.expanded).toBe(false);
  expect(app.shows("text:cat theme/solid-glass.json")).toBe(false);
  await app.keyboard.press("space");
  expect(app.accessibility("role:button[Read the config]")?.expanded).toBe(true);
  expect(app.shows("text:cat theme/solid-glass.json")).toBe(true);

  // StepGroup: the folded summary line is a button reporting expanded; Space opens the list.
  // The default accessible name is the summary alone, never the diff stats text.
  expect(await at(app, "group")).toBe(true);
  expect(app.accessibility("role:button[Ran two steps]")?.role).toBe("button");
  expect(app.accessibility("role:button[Ran two steps]")?.label).toBe("Ran two steps");
  expect(app.accessibility("role:button[Ran two steps]")?.expanded).toBe(false);
  expect(app.shows("role:button[Ran two steps +1 −1]")).toBe(false);
  expect(app.shows("text:+1")).toBe(true);
  await app.keyboard.press("space");
  expect(app.accessibility("role:button[Ran two steps]")?.expanded).toBe(true);
  expect(app.shows("text:Read one")).toBe(true);
  // An explicit label wins over the summary (custom i18n caller copy).
  expect(app.accessibility("role:button[Summary of reads]")?.label).toBe("Summary of reads");
  expect(app.accessibility("role:button[Summary of reads]")?.expanded).toBe(false);
  // A single-step group collapses to one StepRow; its explicit label still names it.
  expect(app.accessibility("role:button[One read]")?.label).toBe("One read");
  expect(app.accessibility("role:button[Single read]")).toBeNull();

  // Trace, StackTrace and Subagent share the same expansion contract.
  expect(await at(app, "trace")).toBe(true);
  expect(app.accessibility("role:button[Loaded context]")?.expanded).toBe(false);
  await app.keyboard.press("space");
  expect(app.accessibility("role:button[Loaded context]")?.expanded).toBe(true);
  expect(app.shows("text:Trace content text")).toBe(true);

  expect(await at(app, "stack")).toBe(true);
  expect(app.accessibility("role:button[Stack trace]")?.expanded).toBe(false);
  await app.keyboard.press("space");
  expect(app.accessibility("role:button[Stack trace]")?.expanded).toBe(true);
  expect(app.shows("text:src/sg/kit/ai.tsx:410:9")).toBe(true);

  expect(await at(app, "tests")).toBe(true);
  expect(app.accessibility("role:button[Test results]")?.expanded).toBe(false);
  await app.keyboard.press("space");
  expect(app.accessibility("role:button[Test results]")?.expanded).toBe(true);
  expect(app.shows("text:prompt input sends")).toBe(true);
  expect(app.shows("text:confirmation denies")).toBe(true);

  expect(await at(app, "subagent")).toBe(true);
  expect(app.accessibility("role:button[Research agent]")?.expanded).toBe(false);
  await app.keyboard.press("space");
  expect(app.accessibility("role:button[Research agent]")?.expanded).toBe(true);
  expect(app.shows("text:test detail")).toBe(true);
});

test("TurnStatus reports status role and expanded only when it has a panel", async () => {
  const app = await open("./ai-a11y.fixture.tsx", VIEWPORT);

  // Only the status with children is a disclosure; the quiet one has no expanded state.
  expect(app.accessibility("role:status[Thinking]")?.role).toBe("status");
  expect(app.accessibility("role:status[Thinking]")?.expanded).toBe(false);
  expect(app.accessibility("role:status[Quiet status]")?.role).toBe("status");
  expect(app.accessibility("role:status[Quiet status]")?.expanded).toBeUndefined();
  expect(app.shows("text:Turn hidden step")).toBe(false);

  expect(await at(app, "turn")).toBe(true);
  await app.keyboard.press("space");
  expect(app.accessibility("role:status[Thinking]")?.expanded).toBe(true);
  expect(app.shows("text:Turn hidden step")).toBe(true);
  await app.keyboard.press("space");
  expect(app.shows("text:Turn hidden step")).toBe(false);
});

test("Confirmation: alert role, named decisions, keyboard Deny and Approve, reset", async () => {
  const app = await open("./ai-a11y.fixture.tsx", VIEWPORT);

  expect(app.accessibility("id:a11y-confirm")?.role).toBe("alert");
  expect(app.accessibility("id:a11y-confirm")?.label).toBe("Write the generated files?");
  expect(app.accessibility("role:button[Deny]")?.role).toBe("button");
  expect(app.accessibility("role:button[Approve]")?.role).toBe("button");

  // Tab focus lands on Deny first; Space denies and the decision replaces both buttons.
  expect(await at(app, "confirm")).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("confirm=denied"));
  expect(stateOf(app)).toContain("confirm=denied");
  expect(app.shows("role:button[Deny]")).toBe(false);
  expect(app.shows("role:button[Approve]")).toBe(false);

  // Reset restores the pending card; Tab moves to Approve and Space approves.
  await app.press("label:Reset confirmation");
  expect(await at(app, "confirm")).toBe(true);
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("confirm=approved"));
  expect(stateOf(app)).toContain("confirm=approved");
  expect(app.shows("text:Approved")).toBe(true);
});

test("ModelSelector and ComposerPick are keyboard triggers: Space opens, Tab+Space chooses, Escape closes", async () => {
  const app = await open("./ai-a11y.fixture.tsx", VIEWPORT);

  // ModelSelector: button role and expanded state; Space opens, Escape closes
  // and returns the trigger to collapsed while keeping its focus.
  expect(await at(app, "model")).toBe(true);
  expect(app.accessibility("role:button[Model choice]")?.expanded).toBe(false);
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Low latency"));
  expect(app.accessibility("role:button[Model choice]")?.expanded).toBe(true);
  expect(app.accessibility("role:menuitem[Nova Pro]")?.role).toBe("menuitem");
  expect(app.accessibility("role:menuitem[Nova Fast]")?.selected).toBe(true);
  expect(app.accessibility("role:menuitem[Nova Mini]")?.disabled).toBe(true);
  expect(app.accessibility("role:radio[low]")?.role).toBe("radio");
  expect(app.accessibility("role:radio[low]")?.checked).toBe("true");
  await expect(app.press("role:menuitem[Nova Mini]")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("text:Low latency"));
  expect(app.accessibility("role:button[Model choice]")?.expanded).toBe(false);

  // Reopen and choose the first model with Tab+Space: the live state changes.
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Low latency"));
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("model=nova-pro"));
  expect(stateOf(app)).toContain("model=nova-pro");
  expect(stateOf(app)).toContain("effort=low");

  // ComposerPick: button role, expanded state, hint row, keyboard choose.
  expect(await at(app, "model")).toBe(true);
  expect(app.accessibility("role:button[Mode]")?.expanded).toBe(false);
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Alpha hint"));
  expect(app.accessibility("role:button[Mode]")?.expanded).toBe(true);
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("pick=alpha"));
  expect(stateOf(app)).toContain("pick=alpha");
  expect(app.shows("text:Alpha hint")).toBe(false);
});

test("ModelSelector and ComposerPick popups rove with arrows/Home/End, skip disabled rows, choose with Enter, and return focus on Escape", async () => {
  const app = await open("./ai-a11y.fixture.tsx", VIEWPORT);

  // ModelSelector opens from the focused trigger; ArrowDown roves without a
  // Tab: Nova Pro, Nova Fast, the third skips disabled Nova Mini to Nova Lab.
  expect(await at(app, "model")).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Low latency"));
  await app.keyboard.press("down");
  await app.wait(40);
  await app.keyboard.press("down");
  await app.wait(40);
  await app.keyboard.press("down");
  await app.wait(40);
  await app.keyboard.press("enter");
  await app.waitUntil(() => stateOf(app).includes("model=nova-lab"));
  expect(stateOf(app)).toContain("model=nova-lab");
  expect(app.shows("text:Low latency")).toBe(false);
  expect(logOf(app).split("model:nova-lab").length - 1).toBe(1);

  // Focus returned to the trigger: reopen, End jumps to the last enabled row,
  // Home back to the first, ArrowUp clamps at the front; Space chooses once.
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Low latency"));
  await app.keyboard.press("end");
  await app.wait(40);
  await app.keyboard.press("home");
  await app.wait(40);
  await app.keyboard.press("up");
  await app.wait(40);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("model=nova-pro"));
  expect(stateOf(app)).toContain("model=nova-pro");
  expect(logOf(app).split("model:nova-pro").length - 1).toBe(1);

  // ComposerPick: ArrowDown from the trigger skips disabled Gamma to Delta;
  // Enter chooses and closes.
  expect(await at(app, "model")).toBe(true);
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Alpha hint"));
  await app.keyboard.press("down");
  await app.wait(40);
  await app.keyboard.press("down");
  await app.wait(40);
  await app.keyboard.press("down");
  await app.wait(40);
  await app.keyboard.press("enter");
  await app.waitUntil(() => stateOf(app).includes("pick=delta"));
  expect(stateOf(app)).toContain("pick=delta");
  expect(app.shows("text:Alpha hint")).toBe(false);
  expect(logOf(app).split("pick:delta").length - 1).toBe(1);

  // Reopen, End to the last enabled option, Escape closes without choosing and
  // returns focus to the trigger (Space reopens); Home + Space chooses Alpha.
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Alpha hint"));
  await app.keyboard.press("end");
  await app.wait(40);
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("text:Alpha hint"));
  expect(app.accessibility("role:button[Mode]")?.expanded).toBe(false);
  expect(stateOf(app)).toContain("pick=delta");
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Alpha hint"));
  await app.keyboard.press("home");
  await app.wait(40);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("pick=alpha"));
  expect(stateOf(app)).toContain("pick=alpha");
  expect(app.shows("text:Alpha hint")).toBe(false);
});

test("Sources, Context and InlineCitation popovers open and close from the keyboard", async () => {
  const app = await open("./ai-a11y.fixture.tsx", VIEWPORT);

  // Sources: the card reports expanded; Space opens its snippet.
  expect(await at(app, "sources")).toBe(true);
  expect(app.accessibility("role:button[Native notes]")?.expanded).toBe(false);
  expect(app.shows("text:Keep the transcript anchored.")).toBe(false);
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Keep the transcript anchored."));
  expect(app.accessibility("role:button[Native notes]")?.expanded).toBe(true);
  expect(stateOf(app)).toContain("source=s1");

  // Context: a button with a value percentage; Space opens the breakdown, Escape closes.
  expect(await at(app, "context")).toBe(true);
  expect(app.accessibility("role:button[Context usage]")?.value).toBe("38%");
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:48,200 of 128,000 tokens used"));
  expect(app.shows("text:48,200 of 128,000 tokens used")).toBe(true);
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("text:48,200 of 128,000 tokens used"));
  expect(app.shows("text:48,200 of 128,000 tokens used")).toBe(false);

  // InlineCitation: Space opens the source card; its Open source action fires; Escape closes it.
  expect(await at(app, "citation")).toBe(true);
  expect(app.accessibility("role:button[Source one]")?.role).toBe("button");
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Inline snippet text."));
  expect(app.shows("text:Inline snippet text.")).toBe(true);
  expect(app.accessibility("role:button[Open source]")?.role).toBe("button");
  await app.press("role:button[Open source]");
  await app.waitUntil(() => stateOf(app).includes("source=citation-open"));
  expect(stateOf(app)).toContain("source=citation-open");
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("text:Inline snippet text."));
  expect(app.shows("text:Inline snippet text.")).toBe(false);
});

test("Questionnaire and FileTree: roles, checked/selected state and keyboard activation", async () => {
  const app = await open("./ai-a11y.fixture.tsx", VIEWPORT);

  // Questionnaire: radiogroup with labelled radios, a checked state and a disabled choice.
  expect(app.accessibility("role:radiogroup[Answer choices]")?.role).toBe("radiogroup");
  expect(app.accessibility("role:radio[Alpha]")?.role).toBe("radio");
  expect(app.accessibility("role:radio[Alpha]")?.checked).toBe("true");
  expect(app.accessibility("role:radio[Beta]")?.checked).toBe("false");
  expect(app.accessibility("role:radio[Gamma]")?.disabled).toBe(true);
  // Element children keep the string-child default (title + description) unless
  // the caller passes accessibilityLabel, which then names the radio cleanly.
  expect(app.accessibility("role:radio[Clean element choice]")?.label).toBe("Clean element choice");
  expect(app.accessibility("role:radio[Clean element choice]")?.name).toBe("Clean element choice");
  expect(app.accessibility("id:a11y-choice-plain")?.name).toBe("Plain title Plain detail");
  await expect(app.press("role:radio[Gamma]")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });

  expect(await at(app, "questionnaire")).toBe(true);
  expect(stateOf(app)).toContain("choice=alpha");
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("choice=beta"));
  expect(stateOf(app)).toContain("choice=beta");
  expect(app.accessibility("role:radio[Beta]")?.checked).toBe("true");
  expect(app.accessibility("role:radio[Alpha]")?.checked).toBe("false");

  // FileTree: treeitem roles with selected state; Space selects, Tab moves to the next file.
  expect(app.accessibility("role:treeitem[src/sg/kit/ai.tsx]")?.role).toBe("treeitem");
  expect(app.accessibility("role:treeitem[src/sg/kit/ai.test.tsx]")?.role).toBe("treeitem");
  expect(app.accessibility("role:treeitem[src/sg/kit/ai.tsx]")?.selected).toBe(false);
  expect(await at(app, "tree")).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("file=src/sg/kit/ai.tsx"));
  expect(app.accessibility("role:treeitem[src/sg/kit/ai.tsx]")?.selected).toBe(true);
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("file=src/sg/kit/ai.test.tsx"));
  expect(app.accessibility("role:treeitem[src/sg/kit/ai.test.tsx]")?.selected).toBe(true);
  expect(app.accessibility("role:treeitem[src/sg/kit/ai.tsx]")?.selected).toBe(false);
});

test("AskCard, Checkpoint, Suggestion, Copy, Attachment, Tag and Bubble activate from the keyboard", async () => {
  const app = await open("./ai-a11y.fixture.tsx", VIEWPORT);

  // AskCard: options are buttons; a card without onAnswer disables them and they refuse presses.
  expect(app.accessibility("role:button[Yes]")?.disabled).toBe(true);
  await expect(app.press("role:button[Yes]")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  expect(await at(app, "ask")).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => logOf(app).includes("ask:Ship it"));
  expect(logOf(app)).toContain("ask:Ship it");

  // Checkpoint: Space restores and the Restore button reports disabled afterwards.
  expect(await at(app, "checkpoint")).toBe(true);
  expect(app.accessibility("role:button[Restore]")?.role).toBe("button");
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("restored=yes"));
  expect(stateOf(app)).toContain("restored=yes");
  expect(app.accessibility("role:button[Restored]")?.disabled).toBe(true);

  // Suggestion: Space selects the first prompt; the chosen chip reports selected.
  expect(await at(app, "suggestion")).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("suggestion=suggestion-0"));
  expect(app.accessibility("role:button[Summarize the thread]")?.selected).toBe(true);

  // CodeBlock copy: Space copies with the clipboard and reports the copied label.
  expect(await at(app, "copy")).toBe(true);
  expect(app.accessibility("role:button[Copy]")?.role).toBe("button");
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("copy=yes"));
  expect(app.clipboard()).toContain("const answer = 42;");
  expect(app.accessibility("role:button[Copied]")?.role).toBe("button");

  // Attachment: the action is a labelled button; Tag's remove is a keyboard button.
  expect(app.accessibility("role:button[Remove spec]")?.role).toBe("button");
  expect(app.accessibility("role:button[Remove tag]")?.role).toBe("button");
  expect(await at(app, "attachment")).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => logOf(app).includes("remove-spec"));
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => logOf(app).includes("tag-remove"));
  expect(logOf(app)).toContain("remove-spec");
  expect(logOf(app)).toContain("tag-remove");

  // Bubble: a pressable bubble is a button; Space presses it, and the reaction toggle too.
  expect(app.accessibility("role:button[Selectable bubble]")?.role).toBe("button");
  expect(app.accessibility("role:button[Helpful, 2]")?.selected).toBe(true);
  expect(await at(app, "bubble")).toBe(true);
  await app.keyboard.press("space");
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => logOf(app).includes("bubble") && stateOf(app).includes("reaction=up"));
  expect(logOf(app)).toContain("bubble");
  expect(stateOf(app)).toContain("reaction=up");
});

test("reduced motion holds static frames for the effects and running AI parts", async () => {
  // Reduced motion: unpaused Aurora/Particles/BorderBeam, SpotlightCard, CountUp,
  // BlurText and the running AI parts (running Tool, uploading Attachment,
  // running Terminal, TurnStatus with RollingNumber) do no frame work.
  const still = await open("./ai-a11y-rm.fixture.tsx", { width: 800, height: 1500, platform: "macos", reducedMotion: true, clock: {} });
  await still.wait(30);
  await still.wait(30);
  const before = still.workCounts();
  await still.clock!.runFor(300);
  await still.wait(100);
  const after = still.workCounts();
  expect(after.ops - before.ops).toBe(0);
  expect(after.commits - before.commits).toBe(0);
  expect(after.layouts - before.layouts).toBe(0);

  // The static frames are still visible pictures and statuses, not blanks.
  expect(still.shows("id:rm-aurora")).toBe(true);
  expect(still.shows("id:rm-particles")).toBe(true);
  expect(still.shows("id:rm-beam")).toBe(true);
  expect(still.shows("text:Beam frame")).toBe(true);
  expect(still.shows("text:Spotlight frame")).toBe(true);
  expect(still.accessibility("id:rm-count")?.label).toBe("120 units");
  expect(still.accessibility("id:rm-blur")?.label).toBe("Glass resolves steadily");
  expect(still.viewStyle("id:rm-blur-0")?.opacity).toBe(1);
  expect(still.shows("role:button[run_tests]")).toBe(true);
  expect(still.shows("text:suite: ai")).toBe(true);
  expect(still.shows("text:uploading.bin")).toBe(true);
  expect(still.shows("text:Running")).toBe(true);
  expect(still.shows("role:status[Thinking]")).toBe(true);

  // CountUp lands at once under reduced motion; BlurText replay stays visible.
  await still.press("label:Set rm count");
  expect(still.accessibility("id:rm-count")?.label).toBe("1240 units");
  await still.press("label:Replay rm blur");
  expect(still.viewStyle("id:rm-blur-0")?.opacity).toBe(1);
  await still.wait(60);
  const settled = still.workCounts();
  await still.clock!.runFor(400);
  await still.wait(80);
  const quiet = still.workCounts();
  expect(quiet.ops - settled.ops).toBe(0);
  expect(quiet.commits - settled.commits).toBe(0);
});

test("live motion ticks the effects and running AI parts", async () => {
  // Motion on: the same fixture does frame work over two intervals in a row.
  const live = await open("./ai-a11y-rm.fixture.tsx", { width: 800, height: 1500, platform: "macos", clock: {} });
  const first = live.workCounts();
  await live.wait(50);
  await live.wait(50);
  const second = live.workCounts();
  await live.wait(50);
  const third = live.workCounts();
  expect(second.ops > first.ops).toBe(true);
  expect(third.ops > second.ops).toBe(true);
  expect(third.commits > second.commits).toBe(true);
});
