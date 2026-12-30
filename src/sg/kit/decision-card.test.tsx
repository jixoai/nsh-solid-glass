// The DecisionCard protocol contract, driven through one live fixture: option
// presses, sensitive free text, the deadline clock (pause/resume/expiry and
// reduced motion), the typing-pause lifecycle (pause once, resume on blur,
// app background and unmount, deferred retry while an adjust write is in
// flight, no resume after settle), batch independent locks + remaining + skip
// gating, read-only/conflict/submitting faces, readOnly stopping the countdown,
// free text off with no input, option focus reporting (entry/exit and settle
// clear), conflict clearing, the answered receipt, timeout and cancelled
// statuses, and default-deny keyboard behaviour. Assertions read the live
// accessibility tree or plain-text readouts.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 900, height: 5200, platform: "macos" as const, reducedMotion: true };

type App = Awaited<ReturnType<typeof open>>;

const readout = (app: App, id: string) => app.texts(`id:${id}`).join("");

test("DecisionCard: a 56 pt option press reports onSelectOption once and the host receipt shows the answer", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);
  // Default deny: no option is selected, and none takes focus on mount.
  expect(app.accessibility("id:dc-option-staging")?.selected).toBe(false);
  expect(app.accessibility("id:dc-option-production")?.selected).toBe(false);
  expect(app.accessibility("id:dc-option-hold")?.disabled).toBe(true);
  expect(app.accessibility("id:dc-option-staging")?.role).toBe("button");
  // The recommended marker and the 56 pt action-row height.
  expect(app.shows("id:dc-option-staging-recommended")).toBe(true);
  expect(app.shows("id:dc-option-production-recommended")).toBe(false);
  expect(app.layout("id:dc-option-staging")?.height).toBe(56);

  // A disabled option refuses the press and reports nothing.
  await expect(app.press("id:dc-option-hold")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  expect(readout(app, "dc-events")).toBe("events=");

  await app.press("id:dc-option-staging");
  await app.waitUntil(() => app.shows("id:dc-receipt"));
  expect(readout(app, "dc-events")).toContain("option:staging:single");
  expect(readout(app, "dc-events").split("option:staging:single").length).toBe(2);
  // The host moved the status to answered; the receipt shows only the fields
  // the host supplied, and option rows leave the tree.
  expect(app.accessibility("id:dc-status")?.label).toBe("Answered");
  expect(app.accessibility("id:dc-status")?.role).toBe("status");
  expect(app.shows("id:dc-receipt-answer")).toBe(true);
  expect(app.shows("id:dc-receipt-by")).toBe(true);
  expect(app.shows("id:dc-receipt-at")).toBe(true);
  expect(app.shows("id:dc-receipt-irreversible")).toBe(false);
  expect(app.shows("id:dc-option-production")).toBe(false);
});

test("DecisionCard: sensitive free text reveals, submits through the input and reports the answer payload", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);

  // Sensitive cards show the hint and a reveal toggle labelled for the masked state.
  expect(app.shows("id:dc-free-sensitive-hint")).toBe(true);
  expect(app.accessibility("id:dc-free-sensitive-toggle")?.label).toBe("Show answer");
  expect(app.accessibility("id:dc-free-sensitive-toggle")?.selected).toBe(false);
  // A plain (non-sensitive) card has no reveal toggle and no hint.
  expect(app.shows("id:dc-noskip-sensitive-toggle")).toBe(false);
  expect(app.shows("id:dc-noskip-sensitive-hint")).toBe(false);

  // The Submit button is disabled while the draft is empty.
  expect(app.enabled("id:dc-free-submit")).toBe(false);

  await app.type("id:dc-free-input", "ship it");
  expect(app.value("id:dc-free-input")).toBe("ship it");
  expect(app.enabled("id:dc-free-submit")).toBe(true);

  // Revealing toggles the icon/label and reports the reveal change.
  await app.press("id:dc-free-sensitive-toggle");
  await app.waitUntil(() => app.accessibility("id:dc-free-sensitive-toggle")?.label === "Hide answer");
  expect(app.accessibility("id:dc-free-sensitive-toggle")?.label).toBe("Hide answer");
  expect(app.accessibility("id:dc-free-sensitive-toggle")?.selected).toBe(true);
  expect(readout(app, "dc-free-events")).toContain("reveal:true");

  await app.press("id:dc-free-sensitive-toggle");
  await app.waitUntil(() => app.accessibility("id:dc-free-sensitive-toggle")?.label === "Show answer");
  expect(readout(app, "dc-free-events")).toContain("reveal:false");

  // Submitting through the input's return key reports the text payload and
  // does not send an empty answer twice.
  await app.submit("id:dc-free-input");
  await app.waitUntil(() => readout(app, "dc-free-events").includes("text:ship it"));
  expect(readout(app, "dc-free-events")).toContain("text:ship it");
  expect(readout(app, "dc-free-events")).toContain("submitted=ship it");

  // Skip reports the question id (null in single-question mode).
  await app.press("id:dc-free-skip");
  await app.waitUntil(() => readout(app, "dc-free-events").includes("skip:single"));
  expect(readout(app, "dc-free-events")).toContain("skip:single");
});

test("DecisionCard: settling from free text clears the draft and switches to the answered receipt", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);
  await app.type("id:dc-input", "ship it");
  expect(app.value("id:dc-input")).toBe("ship it");
  await app.press("id:dc-submit");
  await app.waitUntil(() => app.shows("id:dc-receipt"));
  expect(readout(app, "dc-events")).toContain("text:single:ship it");
  // The input and its draft are gone once the host settles the card, and the
  // receipt names the host-supplied summary.
  expect(app.shows("id:dc-input")).toBe(false);
  expect(app.texts("id:dc-receipt-answer").join("")).toContain("Note: ship it");
  // No duplicate submit is possible from the state's own settled UI.
  await expect(app.press("id:dc-submit")).rejects.toMatchObject({ code: "ERR_NSH_TEST_NOT_FOUND" });
});

test("DecisionCard: the deadline counts down, pause freezes it, resume extends it, onExpire fires once", async () => {
  const app = await open("./decision-card.fixture.tsx", { ...VIEWPORT, clock: {} });
  const clock = app.clock!;

  expect(app.texts("id:dc-deadline-time-left").join("")).toBe("5 s");
  expect(app.accessibility("id:dc-deadline-time-left")?.label).toBe("5 seconds remaining");
  expect(app.accessibility("id:dc-deadline-time-left")?.role).toBe("timer");

  await clock.runFor(1000);
  expect(app.texts("id:dc-deadline-time-left").join("")).toBe("4 s");

  // Pause: the host pauses, the countdown freezes and the paused badge shows.
  await app.press("id:dc-deadline-pause");
  await app.waitUntil(() => app.shows("id:dc-deadline-paused"));
  expect(readout(app, "dc-deadline-events")).toContain("adjust=pause");
  expect(app.accessibility("id:dc-deadline-paused")?.label).toBe("Paused");
  expect(app.shows("id:dc-deadline-pause")).toBe(false);
  expect(app.shows("id:dc-deadline-resume")).toBe(true);
  const frozen = app.texts("id:dc-deadline-time-left").join("");
  await clock.runFor(2000);
  expect(app.texts("id:dc-deadline-time-left").join("")).toBe(frozen);

  // Paused long past the original deadline: no expiry while paused.
  await clock.runFor(4000);
  expect(readout(app, "dc-deadline-events")).toContain("expired=0");
  expect(readout(app, "dc-deadline-state")).toBe("status=open");

  // Resume: the host extends the deadline by the pause duration; the countdown
  // continues and pause/resume control labels swap back.
  await app.press("id:dc-deadline-resume");
  await app.waitUntil(() => app.shows("id:dc-deadline-pause"));
  expect(readout(app, "dc-deadline-events")).toContain("adjust=pause,resume");
  expect(app.shows("id:dc-deadline-paused")).toBe(false);
  // The frozen remaining time continues (the host extended the deadline by the
  // pause duration, not reset it): 4 s left when it was paused.
  expect(app.texts("id:dc-deadline-time-left").join("")).toBe("4 s");

  // Expiry: the countdown reaches zero, onExpire runs once and the host moves
  // status to timeout.
  await clock.runFor(5000);
  await app.waitUntil(() => readout(app, "dc-deadline-events").includes("expired=1"));
  expect(readout(app, "dc-deadline-events")).toBe("adjust=pause,resume expired=1");
  expect(readout(app, "dc-deadline-state")).toBe("status=timeout");
  expect(app.accessibility("id:dc-deadline-status")?.label).toBe("Timed out");
  // No second expiry after the deadline.
  await clock.runFor(5000);
  expect(readout(app, "dc-deadline-events")).toBe("adjust=pause,resume expired=1");
});

test("DecisionCard: reduced motion still runs the countdown to one expiry", async () => {
  const app = await open("./decision-card.fixture.tsx", { ...VIEWPORT, reducedMotion: true, clock: {} });
  const clock = app.clock!;
  await clock.runFor(1000);
  expect(app.texts("id:dc-deadline-time-left").join("")).toBe("4 s");
  await clock.runFor(4000);
  await app.waitUntil(() => readout(app, "dc-deadline-events").includes("expired=1"));
  expect(readout(app, "dc-deadline-events")).toBe("adjust= expired=1");
  expect(readout(app, "dc-deadline-state")).toBe("status=timeout");
});

test("DecisionCard: typing-pause pauses on first input, resumes on blur and retries while a write is in flight", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);

  // The first char sends one pause write and the write stays in flight.
  await app.type("id:dc-retry-input", "ab");
  await app.waitUntil(() => readout(app, "dc-retry-events").includes("adjust=pause"));
  expect(readout(app, "dc-retry-events")).toBe("adjust=pause paused=false");

  // Blur (focus elsewhere) requests resume, but the in-flight write defers it:
  // no duplicate write while adjusting.
  await app.type("id:ext-input", "x");
  expect(readout(app, "dc-retry-events")).toBe("adjust=pause paused=false");

  // The host settles the pause write; the deferred resume is retried at once.
  await app.press("id:dc-retry-settle");
  await app.waitUntil(() => readout(app, "dc-retry-events").includes("adjust=pause,resume"));
  expect(readout(app, "dc-retry-events")).toBe("adjust=pause,resume paused=true");

  // Settling the resume write clears the pause and reports nothing further.
  await app.press("id:dc-retry-settle");
  await app.waitUntil(() => readout(app, "dc-retry-events").includes("paused=false"));
  expect(readout(app, "dc-retry-events")).toBe("adjust=pause,resume paused=false");
});

test("DecisionCard: typing-pause resumes on app background", async () => {
  // App background resumes a held typing pause.
  const background = await open("./decision-card.fixture.tsx", VIEWPORT);
  await background.type("id:dc-deadline-input", "a");
  await background.waitUntil(() => readout(background, "dc-deadline-events").includes("adjust=pause"));
  expect(readout(background, "dc-deadline-events")).toContain("adjust=pause");
  await background.setLifecycle("background");
  await background.waitUntil(() => readout(background, "dc-deadline-events").includes("adjust=pause,resume"));
  expect(readout(background, "dc-deadline-events")).toContain("adjust=pause,resume");
  await background.setLifecycle("active");
});

test("DecisionCard: typing-pause resumes on unmount of an open card", async () => {
  // Unmounting an open card that still owns the pause resumes it once.
  const unmount = await open("./decision-card.fixture.tsx", VIEWPORT);
  await unmount.type("id:dc-unmount-input", "a");
  await unmount.waitUntil(() => readout(unmount, "dc-unmount-events").includes("adjust=pause"));
  await unmount.press("id:dc-unmount-toggle");
  await unmount.waitUntil(() => !unmount.shows("id:dc-unmount"));
  await unmount.waitUntil(() => readout(unmount, "dc-unmount-events").includes("adjust=pause,resume"));
  expect(readout(unmount, "dc-unmount-events")).toContain("adjust=pause,resume status=open");
});

test("DecisionCard: typing-pause never resumes after settle", async () => {
  // A settled (cancelled) card forgets the typing pause without a resume
  // write, and unmounting it calls nothing. mod+c is a host-side settle that
  // leaves the field focused (a button press would blur first, which resumes).
  const settled = await open("./decision-card.fixture.tsx", VIEWPORT);
  await settled.type("id:dc-unmount-input", "a");
  await settled.waitUntil(() => readout(settled, "dc-unmount-events").includes("adjust=pause"));
  await settled.keyboard.press("mod+c");
  await settled.waitUntil(() => readout(settled, "dc-unmount-events").includes("status=cancelled"));
  expect(readout(settled, "dc-unmount-events")).toBe("adjust=pause status=cancelled");
  await settled.press("id:dc-unmount-toggle");
  await settled.waitUntil(() => !settled.shows("id:dc-unmount"));
  await settled.wait(60);
  expect(readout(settled, "dc-unmount-events")).toBe("adjust=pause status=cancelled");
});

test("DecisionCard: manual pause and resume controls report onAdjustDeadline", async () => {
  const fresh = await open("./decision-card.fixture.tsx", { ...VIEWPORT, clock: {} });
  await fresh.press("id:dc-deadline-pause");
  await fresh.waitUntil(() => fresh.shows("id:dc-deadline-resume"));
  expect(readout(fresh, "dc-deadline-events")).toContain("adjust=pause");
  // Typing while the host already reports paused does not send another pause.
  await fresh.type("id:dc-deadline-input", "a");
  expect(readout(fresh, "dc-deadline-events")).toBe("adjust=pause expired=0");
  expect(readout(fresh, "dc-deadline-events").split("adjust=pause").length).toBe(2);
  await fresh.press("id:dc-deadline-resume");
  await fresh.waitUntil(() => fresh.shows("id:dc-deadline-pause"));
  expect(readout(fresh, "dc-deadline-events")).toContain("adjust=pause,resume");
});

test("DecisionCard: batch questions lock independently, count remaining, and gate skip per capability", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);

  // First question arrives locked with its answer shown; the other two stay answerable.
  expect(app.shows("id:dc-batch-question-canary")).toBe(true);
  expect(app.shows("id:dc-batch-answer-canary")).toBe(true);
  expect(app.texts("id:dc-batch-answer-canary").join("")).toContain("Yes, route canary");
  expect(app.texts("id:dc-batch-answer-canary-tag").join("")).toBe("Answered");
  expect(app.shows("id:dc-batch-option-canary-yes")).toBe(false);
  expect(app.shows("id:dc-batch-question-note")).toBe(true);
  expect(app.shows("id:dc-batch-question-oncall")).toBe(true);
  expect(app.texts("id:dc-batch-remaining").join("")).toBe("2 remaining");
  expect(app.accessibility("id:dc-batch-remaining")?.label).toBe("2 remaining");

  // Skip gating is per question: oncall allows skip (card canSkip true), note
  // has no skipAllowed (card default false), so only oncall renders Skip.
  expect(app.shows("id:dc-batch-skip-oncall")).toBe(true);
  expect(app.shows("id:dc-batch-skip-note")).toBe(false);
  expect(app.shows("id:dc-batch-skip-canary")).toBe(false);

  // A second question locks on its own answer without touching the others.
  await app.press("id:dc-batch-skip-oncall");
  await app.waitUntil(() => app.shows("id:dc-batch-answer-oncall"));
  expect(app.texts("id:dc-batch-answer-oncall").join("")).toContain("Skipped");
  expect(app.texts("id:dc-batch-answer-oncall-tag").join("")).toBe("Skipped");
  expect(app.texts("id:dc-batch-remaining").join("")).toBe("1 remaining");
  expect(app.shows("id:dc-batch-question-note")).toBe(true);
  expect(app.accessibility("id:dc-batch")?.label).toBe("Confirm the rollout checklist");

  // The per-question sensitive free text masks and reveals on its own toggle;
  // submitting it locks the last question and settles the card.
  expect(app.shows("id:dc-batch-sensitive-toggle-note")).toBe(true);
  await app.type("id:dc-batch-input-note", "Routine release");
  await app.press("id:dc-batch-submit-note");
  await app.waitUntil(() => app.shows("id:dc-batch-answer-note"));
  expect(app.texts("id:dc-batch-answer-note").join("")).toContain("Routine release");
  // The remaining badge leaves with the open protocol; the answered status
  // badge takes its place and every question shows its lock.
  expect(app.shows("id:dc-batch-remaining")).toBe(false);
  expect(readout(app, "dc-batch-readout")).toBe("last=note:text status=answered");
  expect(app.accessibility("id:dc-batch-status")?.label).toBe("Answered");
  expect(app.shows("id:dc-batch-question-note-input")).toBe(false);
  // No receipt was supplied by the host, so none is invented.
  expect(app.shows("id:dc-batch-receipt")).toBe(false);
});

test("DecisionCard: canSkip=false hides skip even when skipAllowed is set", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);
  expect(app.shows("id:dc-noskip-skip")).toBe(false);
  expect(app.shows("id:dc-noskip-submit")).toBe(false);
  expect(app.shows("id:dc-noskip-option-a")).toBe(true);
  expect(readout(app, "dc-noskip-events")).toBe("skipped=no");
  await app.press("id:dc-noskip-option-a");
  // The fixture has no onSelectOption handler here; the press still reports no skip.
  expect(readout(app, "dc-noskip-events")).toBe("skipped=no");
});

test("DecisionCard: read-only, conflict and submitting faces are honest", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);

  // readOnly: notice with reason, options visible but disabled, no actions.
  expect(app.shows("id:dc-readonly-readonly")).toBe(true);
  expect(app.shows("id:dc-readonly-readonly-reason")).toBe(true);
  expect(app.texts("id:dc-readonly-readonly-reason").join("")).toBe("The decision window closed; the card is a record now.");
  expect(app.accessibility("id:dc-readonly-option-staging")?.disabled).toBe(true);
  expect(app.accessibility("id:dc-readonly")?.label).toBe("Read-only card");
  await expect(app.press("id:dc-readonly-option-staging")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  expect(app.shows("id:dc-readonly-submit")).toBe(false);
  expect(app.shows("id:dc-readonly-skip")).toBe(false);

  // conflict: inline alert with the server message; options remain pressable.
  expect(app.accessibility("id:dc-conflict-conflict")?.role).toBe("alert");
  expect(app.accessibility("id:dc-conflict-conflict")?.label).toBe("Someone else answered first. Reload to see the current decision.");
  expect(app.accessibility("id:dc-conflict-option-a")?.disabled).toBe(false);

  // submitting: busy face with a polite status and a busy root.
  expect(app.shows("id:dc-submitting-submitting")).toBe(true);
  expect(app.texts("id:dc-submitting-submitting").join("")).toContain("Submitting…");
  expect(app.accessibility("id:dc-submitting")?.busy).toBe(true);
  expect(app.accessibility("id:dc-submitting-option-a")?.disabled).toBe(true);
  expect(app.shows("id:dc-submitting-submit")).toBe(false);

  // The card root is a labelled group, never an alertdialog.
  expect(app.accessibility("id:dc-readonly")?.role).toBe("group");
  expect(app.accessibility("id:dc-submitting")?.role).toBe("group");
});

test("DecisionCard: the answered receipt shows only host-supplied fields; timeout and cancelled show their statuses", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);

  expect(app.shows("id:dc-answered-receipt")).toBe(true);
  expect(app.texts("id:dc-answered-receipt-answer").join("")).toBe("Production · approved by Ada at 12:04");
  expect(app.texts("id:dc-answered-receipt-by").join("")).toBe("Ada");
  expect(app.texts("id:dc-answered-receipt-at").join("")).toBe("12:04");
  expect(app.texts("id:dc-answered-receipt-irreversible").join("")).toBe("This answer cannot be changed later.");

  // Partial receipt: only the supplied summary renders; no invented by/at/note.
  expect(app.shows("id:dc-answered-partial-receipt")).toBe(true);
  expect(app.shows("id:dc-answered-partial-receipt-answer")).toBe(true);
  expect(app.shows("id:dc-answered-partial-receipt-by")).toBe(false);
  expect(app.shows("id:dc-answered-partial-receipt-at")).toBe(false);
  expect(app.shows("id:dc-answered-partial-receipt-irreversible")).toBe(false);

  // An answered card with no receipt fields shows no receipt block at all.
  expect(app.shows("id:dc-answered-empty-receipt")).toBe(false);

  // Timeout and cancelled statuses come from the host's status prop.
  expect(app.accessibility("id:dc-timeout-status")?.label).toBe("Timed out");
  expect(app.accessibility("id:dc-timeout-status")?.role).toBe("status");
  expect(app.accessibility("id:dc-cancelled-status")?.label).toBe("Cancelled");
  expect(app.accessibility("id:dc-cancelled-status")?.role).toBe("status");
});

test("DecisionCard: a host keyboard cursor highlights an option without selecting it", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);

  // The host-supplied activeOptionId draws the cursor marker and selected
  // highlight on the row without pressing it or changing the decision.
  expect(app.shows("id:dc-cursor-option-production-cursor")).toBe(true);
  expect(app.shows("id:dc-cursor-option-staging-cursor")).toBe(false);
  expect(app.accessibility("id:dc-cursor-option-production")?.selected).toBe(true);
  expect(app.accessibility("id:dc-cursor-option-staging")?.selected).toBe(false);
});

test("DecisionCard: Enter outside the card approves nothing", async () => {
  // Enter outside the card (on an unrelated field) approves/selects nothing.
  const outside = await open("./decision-card.fixture.tsx", VIEWPORT);
  await outside.type("id:ext-input", "x");
  await outside.keyboard.press("enter");
  await outside.wait(60);
  expect(readout(outside, "dc-events")).toBe("events=");
  expect(readout(outside, "dc-free-events")).toBe("events= submitted=none");
  expect(outside.accessibility("id:dc-option-staging")?.selected).toBe(false);
  expect(outside.shows("id:dc-receipt")).toBe(false);
});

test("DecisionCard: accessible labels, roles and the recommended badge are read by assistive technology", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);

  expect(app.accessibility("id:dc")?.role).toBe("group");
  expect(app.accessibility("id:dc")?.label).toBe("Deploy the release?");
  expect(app.accessibility("id:dc-free")?.role).toBe("group");
  expect(app.accessibility("id:dc-free")?.label).toBe("Explain the decision");
  // Every option row is a real button named by its label.
  expect(app.accessibility("id:dc-option-staging")?.role).toBe("button");
  expect(app.accessibility("id:dc-option-staging")?.label).toBe("Staging");
  expect(app.accessibility("id:dc-option-production")?.label).toBe("Production");
  expect(app.accessibility("id:dc-option-hold")?.label).toBe("Hold");
  // The recommended badge is real text, not a glyph.
  expect(app.texts("id:dc-option-staging-recommended").join("")).toBe("Recommended");
  // The batch questions are labelled groups named by their prompt.
  expect(app.accessibility("id:dc-batch-question-note")?.role).toBe("group");
  expect(app.accessibility("id:dc-batch-question-note")?.label).toBe("What should the changelog say?");
});

test("DecisionCard: readOnly stops the countdown and never fires onExpire", async () => {
  const app = await open("./decision-card.fixture.tsx", { ...VIEWPORT, clock: {} });
  const clock = app.clock!;
  // A read-only card is a record: no countdown badge, no paused badge, no tick.
  expect(app.shows("id:dc-ro-deadline-time-left")).toBe(false);
  expect(app.shows("id:dc-ro-deadline-paused")).toBe(false);
  expect(readout(app, "dc-ro-deadline-events")).toBe("expired=0 status=open");
  // Advancing the clock past the deadline neither ticks nor expires.
  await clock.runFor(10_000);
  expect(app.shows("id:dc-ro-deadline-time-left")).toBe(false);
  expect(readout(app, "dc-ro-deadline-events")).toBe("expired=0 status=open");
  expect(app.shows("id:dc-ro-deadline-readonly")).toBe(true);
});

test("DecisionCard: allowFreeText=false renders no free-text input", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);
  expect(app.shows("id:dc-noskip-input")).toBe(false);
  expect(app.shows("id:dc-noskip-submit")).toBe(false);
  expect(app.shows("id:dc-noskip-skip")).toBe(false);
  expect(app.shows("id:dc-noskip-option-a")).toBe(true);
});

test("DecisionCard: onActiveOptionChange reports focus entering and leaving an option, and clears on settle", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);
  // Tab through the harness until a focus-reading card reports an option row.
  let entered = false;
  for (let i = 0; i < 120; i += 1) {
    if (readout(app, "dc-focus-events").startsWith("active=staging") || readout(app, "dc-focus-events").startsWith("active=production")) {
      entered = true;
      break;
    }
    await app.keyboard.press("tab");
  }
  expect(entered).toBe(true);
  const first = readout(app, "dc-focus-events");
  expect(/^active=(staging|production):single/.test(first)).toBe(true);
  // Moving focus on to the next row reports the new option (and the previous
  // row's blur leaves the cursor unset before the next entry).
  await app.keyboard.press("tab");
  await app.waitUntil(() => readout(app, "dc-focus-events") !== first);
  expect(readout(app, "dc-focus-events")).toMatch(/^active=(staging|production):single/);
  // A tab to a non-option control blurs the option: the cursor reports none.
  await app.keyboard.press("tab");
  await app.waitUntil(() => readout(app, "dc-focus-events").startsWith("active=none"));
  expect(readout(app, "dc-focus-events").startsWith("active=none")).toBe(true);
});

test("DecisionCard: a focused option that settles unregisters its cursor and reports null", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);
  // Walk focus onto the cursor card's first option, then press it: the host
  // settles the card so the focused row unmounts (a removed view hears no
  // blur), and the card must still report the cursor leaving.
  let onFocus = false;
  for (let i = 0; i < 120; i += 1) {
    if (readout(app, "dc-focus-events").startsWith("active=staging:single")) {
      onFocus = true;
      break;
    }
    await app.keyboard.press("tab");
  }
  expect(onFocus).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => readout(app, "dc-focus-events").includes("status=answered"));
  expect(readout(app, "dc-focus-events")).toBe("active=none:single selected=staging status=answered");
  expect(app.shows("id:dc-focus-option-staging")).toBe(false);
});

test("DecisionCard: a focused batch option that locks its question reports the cursor leaving", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);
  // Walk focus onto the batch cursor card's first option, then press it: the
  // host records the answer, the question locks and the focused row unmounts.
  let onFocus = false;
  for (let i = 0; i < 140; i += 1) {
    if (readout(app, "dc-batch-focus-events").startsWith("active=yes:first")) {
      onFocus = true;
      break;
    }
    await app.keyboard.press("tab");
  }
  expect(onFocus).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => readout(app, "dc-batch-focus-events").includes("answers=first"));
  expect(readout(app, "dc-batch-focus-events")).toBe("active=none:first answers=first");
  expect(app.shows("id:dc-batch-focus-option-first-yes")).toBe(false);
  expect(app.shows("id:dc-batch-focus-answer-first")).toBe(true);
});

test("DecisionCard: clearing a conflict removes the alert", async () => {
  const app = await open("./decision-card.fixture.tsx", VIEWPORT);
  expect(app.accessibility("id:dc-conflict-live-conflict")?.role).toBe("alert");
  await app.press("id:dc-conflict-clear");
  await app.waitUntil(() => !app.shows("id:dc-conflict-live-conflict"));
  expect(app.shows("id:dc-conflict-live-conflict")).toBe(false);
});
