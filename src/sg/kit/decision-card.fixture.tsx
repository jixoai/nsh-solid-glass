// The DecisionCard contract fixture: single-question actions, sensitive free
// text, a deadline card with pause/resume and expiry, a deferred typing-pause
// retry host, an unmount-resume host, a batch card with independent locks and
// skip gating, a readOnly deadline card (clock stopped), a focus-reporting
// host, a conflict that clears, and the static protocol states (read-only,
// conflict, submitting, answered receipt, timeout, cancelled). Assertions read
// the live tree and plain-text readouts; each `open` starts a fresh app. A test
// fixture, not an export.

import { effect, keymap, mount, signal, Text, token, View, type JSX } from "nsh";
import { Input } from "./base";
import { DecisionCard, type DecisionAnswer, type DecisionAnswerRecord, type DecisionCardStatus, type DecisionOption, type DecisionQuestion } from "./decision";

function Readout(props: { testID: string; text: string }) {
  return (
    <Text testID={props.testID} style={{ fontSize: 10.5, color: token("muted-foreground") }}>
      {props.text}
    </Text>
  );
}

const SINGLE_OPTIONS: DecisionOption[] = [
  { optionId: "staging", label: "Staging", description: "Soak test first", recommended: true },
  { optionId: "production", label: "Production", description: "Ship to real traffic" },
  { optionId: "hold", label: "Hold", description: "Unavailable", disabled: true },
];

// ---- single-question card: options, sensitive free text, live events ----
function SingleCard() {
  const events = signal<string[]>([]);
  const status = signal<DecisionCardStatus>("open");
  const receipt = signal<{ answerSummary?: string; answeredBy?: string; answeredAt?: string; irreversibleNote?: string } | undefined>(undefined);
  const log = (entry: string) => events.update((list) => [...list, entry]);
  const settle = (summary: string) => {
    receipt.set({ answerSummary: summary, answeredBy: "Ada", answeredAt: "12:04" });
    status.set("answered");
  };
  return (
    <View testID="dc-section" style={{ width: 560, gap: 8 }}>
      <DecisionCard
        testID="dc"
        title="Deploy the release?"
        description="The server is waiting for your decision."
        status={status()}
        prompt="Which target should receive this release?"
        options={SINGLE_OPTIONS}
        allowFreeText
        sensitive
        skipAllowed
        canSkip
        receipt={receipt()}
        onSelectOption={(optionId, questionId) => {
          log(`option:${optionId}:${questionId ?? "single"}`);
          settle(`Target: ${optionId}`);
        }}
        onSubmit={(answer) => {
          log(`text:${answer.questionId ?? "single"}:${answer.text}`);
          settle(`Note: ${answer.text}`);
        }}
        onSkip={(questionId) => log(`skip:${questionId ?? "single"}`)}
        onSensitiveRevealChange={(revealed, questionId) => log(`reveal:${revealed}:${questionId ?? "single"}`)}
        onActiveOptionChange={(optionId, questionId) => log(`active:${optionId ?? "none"}:${questionId ?? "single"}`)}
      />
      <Readout testID="dc-events" text={`events=${events().join(",")}`} />
    </View>
  );
}

// ---- a card that stays open so free text can be typed and inspected ----
function FreeTextCard() {
  const events = signal<string[]>([]);
  const submitted = signal<DecisionAnswer | null>(null);
  return (
    <View testID="dc-free-section" style={{ width: 560, gap: 8 }}>
      <DecisionCard
        testID="dc-free"
        title="Explain the decision"
        prompt="Why should the release ship?"
        allowFreeText
        sensitive
        canSkip
        skipAllowed
        onSubmit={(answer) => {
          submitted.set(answer);
          events.update((list) => [...list, `text:${answer.text}`]);
        }}
        onSkip={(questionId) => events.update((list) => [...list, `skip:${questionId ?? "single"}`])}
        onSensitiveRevealChange={(revealed, questionId) => events.update((list) => [...list, `reveal:${revealed}:${questionId ?? "single"}`])}
      />
      <Readout testID="dc-free-events" text={`events=${events().join(",")} submitted=${submitted()?.text ?? "none"}`} />
    </View>
  );
}

// ---- deadline card: host-owned deadline/paused, immediate pause ack ----
function DeadlineCard() {
  const deadline = signal(Date.now() + 5000);
  const paused = signal(false);
  const pausedAt = signal<number | undefined>(undefined);
  const expired = signal(0);
  const adjust = signal<string[]>([]);
  const status = signal<DecisionCardStatus>("open");
  const tick = signal(0);
  // The pause/resume ack is immediate (the host's write is synchronous here);
  // the retry host below covers a write that stays in flight.
  return (
    <View testID="dc-deadline-section" style={{ width: 560, gap: 8 }}>
      <DecisionCard
        testID="dc-deadline"
        title="Deploy the release?"
        status={status()}
        prompt="Ship now?"
        options={[
          { optionId: "ship", label: "Ship", recommended: true },
          { optionId: "wait", label: "Wait" },
        ]}
        allowFreeText
        deadline={deadline()}
        paused={paused()}
        pausedAt={pausedAt()}
        canAdjust
        pauseOnTyping
        onAdjustDeadline={(mode) => {
          adjust.update((list) => [...list, mode]);
          if (mode === "pause") {
            const now = Date.now();
            paused.set(true);
            pausedAt.set(now);
            tick.set(now);
          } else {
            const now = Date.now();
            const at = pausedAt();
            if (at !== undefined) deadline.set(deadline() + (now - at));
            paused.set(false);
            pausedAt.set(undefined);
            tick.set(now);
          }
        }}
        onExpire={() => {
          expired.update((count) => count + 1);
          status.set("timeout");
        }}
      />
      <Readout testID="dc-deadline-events" text={`adjust=${adjust().join(",")} expired=${expired()}`} />
      <Readout testID="dc-deadline-state" text={`status=${status()}`} />
    </View>
  );
}

// ---- typing-pause retry host: the adjust write stays in flight until the
// test presses "Settle adjust" ----
function RetryCard() {
  const adjusted = signal<string[]>([]);
  const adjusting = signal(false);
  const pendingWrite = signal<"pause" | "resume" | null>(null);
  const paused = signal(false);
  const pausedAt = signal<number | undefined>(undefined);
  const deadline = signal(Date.now() + 60_000);
  const applyWrite = (mode: "pause" | "resume") => {
    const now = Date.now();
    if (mode === "pause") {
      paused.set(true);
      pausedAt.set(now);
    } else {
      const at = pausedAt();
      if (at !== undefined) deadline.set(deadline() + (now - at));
      paused.set(false);
      pausedAt.set(undefined);
    }
  };
  return (
    <View testID="dc-retry-section" style={{ width: 560, gap: 8 }}>
      <DecisionCard
        testID="dc-retry"
        title="Pause retry"
        prompt="Type to pause"
        allowFreeText
        deadline={deadline()}
        paused={paused()}
        pausedAt={pausedAt()}
        canAdjust
        adjusting={adjusting()}
        pauseOnTyping
        onAdjustDeadline={(mode) => {
          adjusted.update((list) => [...list, mode]);
          pendingWrite.set(mode);
          adjusting.set(true);
        }}
      />
      <View
        testID="dc-retry-settle"
        role="button"
        accessibilityLabel="Settle adjust"
        onPress={() => {
          const mode = pendingWrite();
          if (mode !== null) applyWrite(mode);
          pendingWrite.set(null);
          adjusting.set(false);
        }}
        style={{ alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state") }}
      >
        <Text style={{ fontSize: 11, color: token("foreground") }}>Settle adjust</Text>
      </View>
      <Readout testID="dc-retry-events" text={`adjust=${adjusted().join(",")} paused=${paused()}`} />
    </View>
  );
}

// ---- unmount resume host ----
function UnmountCard() {
  const mounted = signal(true);
  const status = signal<DecisionCardStatus>("open");
  const adjusted = signal<string[]>([]);
  const paused = signal(false);
  const pausedAt = signal<number | undefined>(undefined);
  const deadline = signal(Date.now() + 60_000);
  // A host-side settle (mod+c) that does not move focus: the card must forget
  // the typing pause without issuing a resume write.
  effect(() => keymap.bind("mod+c", () => status.set("cancelled"), { when: "always" }));
  return (
    <View testID="dc-unmount-section" style={{ width: 560, gap: 8 }}>
      <If when={mounted()}>
        <DecisionCard
          testID="dc-unmount"
          title="Unmount resume"
          prompt="Type to pause then unmount"
          status={status()}
          allowFreeText
          deadline={deadline()}
          paused={paused()}
          pausedAt={pausedAt()}
          canAdjust
          pauseOnTyping
          onAdjustDeadline={(mode) => {
            adjusted.update((list) => [...list, mode]);
            if (mode === "pause") {
              paused.set(true);
              pausedAt.set(Date.now());
            } else {
              paused.set(false);
              pausedAt.set(undefined);
            }
          }}
        />
      </If>
      <View
        testID="dc-unmount-toggle"
        role="button"
        accessibilityLabel="Toggle card mount"
        onPress={() => mounted.set(!mounted())}
        style={{ alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state") }}
      >
        <Text style={{ fontSize: 11, color: token("foreground") }}>Toggle mount</Text>
      </View>
      <View
        testID="dc-unmount-settle"
        role="button"
        accessibilityLabel="Cancel protocol"
        onPress={() => status.set("cancelled")}
        style={{ alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state") }}
      >
        <Text style={{ fontSize: 11, color: token("foreground") }}>Cancel protocol</Text>
      </View>
      <Readout testID="dc-unmount-events" text={`adjust=${adjusted().join(",")} status=${status()}`} />
    </View>
  );
}

// ---- batch card: controlled answers, independent locking, skip gating ----
function BatchCard() {
  const answers = signal<Record<string, DecisionAnswerRecord>>({
    canary: { kind: "option", optionId: "yes" },
  });
  const status = signal<DecisionCardStatus>("open");
  const last = signal("none");
  const questions: DecisionQuestion[] = [
    {
      questionId: "canary",
      prompt: "Route 5% of traffic?",
      options: [
        { optionId: "yes", label: "Yes, route canary", recommended: true },
        { optionId: "no", label: "No, full traffic" },
      ],
      skipAllowed: true,
    },
    {
      questionId: "note",
      prompt: "What should the changelog say?",
      allowFreeText: true,
      sensitive: true,
    },
    {
      questionId: "oncall",
      prompt: "Page the on-call engineer?",
      options: [
        { optionId: "page", label: "Page now" },
        { optionId: "later", label: "Wait for review" },
      ],
      skipAllowed: true,
    },
  ];
  const record = (questionId: string | null, entry: DecisionAnswerRecord, action: string) => {
    if (questionId === null) return;
    const next = { ...answers(), [questionId]: entry };
    answers.set(next);
    last.set(action);
    if (questions.every((question) => next[question.questionId] !== undefined)) status.set("answered");
  };
  return (
    <View testID="dc-batch-section" style={{ width: 560, gap: 8 }}>
      <DecisionCard
        testID="dc-batch"
        title="Confirm the rollout checklist"
        status={status()}
        questions={questions}
        answers={answers()}
        canSkip
        onSelectOption={(optionId, questionId) => record(questionId, { kind: "option", optionId }, `${questionId ?? ""}:${optionId}`)}
        onSubmit={(answer) => record(answer.questionId, { kind: "text", text: answer.text }, `${answer.questionId ?? ""}:text`)}
        onSkip={(questionId) => record(questionId, { kind: "skip" }, `${questionId ?? ""}:skip`)}
      />
      <Readout testID="dc-batch-readout" text={`last=${last()} status=${status()}`} />
    </View>
  );
}

// ---- skip gating: canSkip=false hides the skip action ----
function NoSkipCard() {
  const skipped = signal("no");
  return (
    <View testID="dc-noskip-section" style={{ width: 560, gap: 8 }}>
      <DecisionCard
        testID="dc-noskip"
        title="No-skip card"
        prompt="Pick one"
        options={[{ optionId: "a", label: "Option A" }]}
        allowFreeText={false}
        skipAllowed
        canSkip={false}
        onSkip={() => skipped.set("yes")}
      />
      <Readout testID="dc-noskip-events" text={`skipped=${skipped()}`} />
    </View>
  );
}

// ---- readOnly + deadline: the clock stops, no badge, no onExpire ----
function ReadOnlyDeadlineCard() {
  const expired = signal(0);
  const status = signal<DecisionCardStatus>("open");
  const deadline = signal(Date.now() + 5000);
  return (
    <View testID="dc-ro-deadline-section" style={{ width: 560, gap: 8 }}>
      <DecisionCard
        testID="dc-ro-deadline"
        title="Read-only deadline"
        status={status()}
        prompt="Pick one"
        options={[{ optionId: "a", label: "Option A" }]}
        deadline={deadline()}
        readOnly
        readOnlyReason="The decision window closed; the card is a record now."
        onExpire={() => {
          expired.update((count) => count + 1);
          status.set("timeout");
        }}
      />
      <Readout testID="dc-ro-deadline-events" text={`expired=${expired()} status=${status()}`} />
    </View>
  );
}

// ---- focus cursor host: reports option focus entry and exit ----
function FocusCard() {
  const status = signal<DecisionCardStatus>("open");
  const active = signal("none");
  const selected = signal("none");
  return (
    <View testID="dc-focus-section" style={{ width: 560, gap: 8 }}>
      <DecisionCard
        testID="dc-focus"
        title="Cursor reporting"
        status={status()}
        prompt="Which target?"
        options={[
          { optionId: "staging", label: "Staging" },
          { optionId: "production", label: "Production" },
        ]}
        onActiveOptionChange={(optionId, questionId) => active.set(`${optionId ?? "none"}:${questionId ?? "single"}`)}
        onSelectOption={(optionId) => {
          selected.set(optionId);
          status.set("answered");
        }}
      />
      <Readout testID="dc-focus-events" text={`active=${active()} selected=${selected()} status=${status()}`} />
    </View>
  );
}

// ---- batch focus host: a locked question's focused row unmounts too ----
function BatchFocusCard() {
  const answers = signal<Record<string, DecisionAnswerRecord>>({});
  const active = signal("none");
  const questions: DecisionQuestion[] = [
    { questionId: "first", prompt: "First question", options: [{ optionId: "yes", label: "Yes" }, { optionId: "no", label: "No" }] },
    { questionId: "second", prompt: "Second question", options: [{ optionId: "a", label: "Option A" }] },
  ];
  return (
    <View testID="dc-batch-focus-section" style={{ width: 560, gap: 8 }}>
      <DecisionCard
        testID="dc-batch-focus"
        title="Batch cursor"
        questions={questions}
        answers={answers()}
        onActiveOptionChange={(optionId, questionId) => active.set(`${optionId ?? "none"}:${questionId ?? "single"}`)}
        onSelectOption={(optionId, questionId) => {
          if (questionId === null) return;
          answers.set({ ...answers(), [questionId]: { kind: "option", optionId } });
        }}
      />
      <Readout testID="dc-batch-focus-events" text={`active=${active()} answers=${Object.keys(answers()).join(",")}`} />
    </View>
  );
}

// ---- clearing conflict: the alert leaves when the prop goes null ----
function ConflictCard() {
  const conflict = signal<string | null>("Someone else answered first. Reload to see the current decision.");
  return (
    <View testID="dc-conflict-live-section" style={{ width: 560, gap: 8 }}>
      <DecisionCard
        testID="dc-conflict-live"
        title="Conflict clears"
        prompt="Pick one"
        options={[{ optionId: "a", label: "Option A" }]}
        conflict={conflict()}
      />
      <View
        testID="dc-conflict-clear"
        role="button"
        accessibilityLabel="Clear conflict"
        onPress={() => conflict.set(null)}
        style={{ alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state") }}
      >
        <Text style={{ fontSize: 11, color: token("foreground") }}>Clear conflict</Text>
      </View>
    </View>
  );
}

// ---- static protocol states ----
function StaticStates() {
  return (
    <View testID="dc-static-section" style={{ width: 560, gap: 10 }}>
      <DecisionCard
        testID="dc-readonly"
        title="Read-only card"
        prompt="Pick one"
        options={SINGLE_OPTIONS}
        allowFreeText
        skipAllowed
        canSkip
        readOnly
        readOnlyReason="The decision window closed; the card is a record now."
        onSelectOption={() => undefined}
      />
      <DecisionCard
        testID="dc-conflict"
        title="Conflicting card"
        prompt="Pick one"
        options={[{ optionId: "a", label: "Option A" }]}
        conflict="Someone else answered first. Reload to see the current decision."
      />
      <DecisionCard
        testID="dc-submitting"
        title="Submitting card"
        prompt="Pick one"
        options={[{ optionId: "a", label: "Option A" }]}
        submitting
      />
      <DecisionCard
        testID="dc-answered"
        title="Answered card"
        status="answered"
        receipt={{
          answerSummary: "Production · approved by Ada at 12:04",
          answeredBy: "Ada",
          answeredAt: "12:04",
          irreversibleNote: "This answer cannot be changed later.",
        }}
      />
      <DecisionCard
        testID="dc-answered-partial"
        title="Answered without extra facts"
        status="answered"
        receipt={{ answerSummary: "Production · approved by Ada" }}
      />
      <DecisionCard
        testID="dc-answered-empty"
        title="Answered with no receipt"
        status="answered"
      />
      <DecisionCard testID="dc-timeout" title="Timed out card" status="timeout" />
      <DecisionCard testID="dc-cancelled" title="Cancelled card" status="cancelled" />
      <DecisionCard
        testID="dc-cursor"
        title="Cursor card"
        prompt="Which target?"
        options={[
          { optionId: "staging", label: "Staging" },
          { optionId: "production", label: "Production" },
        ]}
        activeOptionId="production"
      />
    </View>
  );
}

// ---- external input used to move focus away (blur the card's field) ----
function ExternalField() {
  const value = signal("");
  return (
    <View style={{ width: 560 }}>
      <Input testID="ext-input" value={value()} onChange={(next) => value.set(next)} placeholder="Elsewhere" accessibilityLabel="Elsewhere" />
    </View>
  );
}

function Harness() {
  return (
    <View style={{ width: 640, padding: 16, gap: 18, backgroundColor: token("background") }}>
      <ExternalField />
      <SingleCard />
      <FreeTextCard />
      <DeadlineCard />
      <RetryCard />
      <UnmountCard />
      <BatchCard />
      <NoSkipCard />
      <ReadOnlyDeadlineCard />
      <FocusCard />
      <BatchFocusCard />
      <ConflictCard />
      <StaticStates />
    </View>
  );
}

mount(Harness);
