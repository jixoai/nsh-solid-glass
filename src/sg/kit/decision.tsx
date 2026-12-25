// The Solid Glass decision-card protocol: a server-owned decision card for
// approval / question flows that the kit `Confirmation` / `AskCard` /
// `Questionnaire*` cannot express (deadline countdown, pause/resume with
// typing-pause self-heal, sensitive free text, 56 pt action rows, batch
// questions with independent answer locks, skip gating, read-only / conflict /
// submitting states and an answered receipt).
//
// The host owns the protocol state (status, deadline, paused, answers,
// submitting, conflict, readOnly, receipt); `DecisionCard` renders that state
// and reports actions. It never invents an answer, a receipt field or a status
// transition: an option press calls `onSelectOption`, a free-text submit calls
// `onSubmit`, a skip calls `onSkip`, a pause/resume write calls
// `onAdjustDeadline`, and an expired countdown calls `onExpire` once so the
// host can move `status` to "timeout".
//
// Safety stays default-deny: no option is auto-focused or auto-selected, no
// keymap binding is installed (no global Enter/Return/Space approve), and a
// disabled option refuses presses. Option rows are real focusable press
// targets (`role="button"`), so Enter/Space activate only the focused row
// through the runtime's native press. The root is a labelled `role="group"`
// (not an alertdialog): the card sits inline in a transcript; the conflict
// refusal is the only alert.
//
// Typing-pause lifecycle (`pauseOnTyping` with `onAdjustDeadline`):
// - the first free-text input change requests `"pause"` (once per typing
//   session; a manual pause or an already-paused protocol is not re-requested);
// - blur, app background (`lifecycle() === "background"`), submitting the
//   draft and skipping request `"resume"` — but only when this card issued the
//   pause; a resume write waits while `adjusting` is true and retries when the
//   in-flight write settles (a deferred request that never went out is
//   cancelled instead);
// - once the protocol settles (status leaves "open", or the card becomes
//   read-only) the pause is forgotten without a resume write, and unmounting a
//   settled card calls nothing;
// - a request while `adjusting` is true is deferred, never dropped; a request
//   after settle is ignored;
// - an unmount resume is sent immediately even if an `adjusting` pause write is
//   still in flight (nothing can retry after unmount), so the host must treat
//   pause/resume writes as idempotent and ordered;
// - `readOnly` stops the deadline clock too: no tick, no `onExpire`, and the
//   header shows neither the countdown nor a paused badge while the card is a
//   read-only record.
//
// Rules kept here, as in the rest of the kit:
// - colours come from `token()`, surfaces from `../materials`; no hex;
// - the card uses the 18 pt floating-card radius (`R.floating`) and its rows
//   sit concentric inside (`concentric(R.floating, CARD_PADDING)`);
// - state changes carry `motion()` / `MOTION`;
// - no label is imported from an i18n module: every visible string is a prop
//   or a `DecisionCardLabels` key with an English default.

import {
  cleanup,
  effect,
  lifecycle,
  signal,
  Text,
  token,
  untracked,
  View,
  type JSX,
  type TextStyle,
  type ViewStyle,
} from "nsh";
import { Badge, Button, IconButton, Input, Spinner } from "./base";
import { Icon } from "../Icon";
import { corners, hovered, pane, R, toneInk } from "../materials";
import { concentric, MOTION, motion } from "../motion";

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------

/** The card's outer radius: the floating-card token (18 pt). */
const CARD_RADIUS = R.floating;
/** The gap between the card edge and its rows. */
const CARD_PADDING = 6;
/** Inner radius concentric with the card: 18 − 6 = 12 pt. */
const ROW_RADIUS = concentric(CARD_RADIUS, CARD_PADDING);

/** The action row height: 56 pt, the same touch row the kit uses elsewhere. */
const ROW_HEIGHT = 56;

const cardSurface = (style?: ViewStyle): ViewStyle => ({
  ...pane(),
  ...corners(CARD_RADIUS),
  padding: CARD_PADDING,
  gap: 8,
  ...(style ?? {}),
});

const focusRing = (): ViewStyle => ({ outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 });

const pill = (): ViewStyle => ({
  flexDirection: "row",
  alignItems: "center",
  gap: 4,
  paddingHorizontal: 7,
  paddingVertical: 2.5,
  ...corners(R.pill),
  backgroundColor: token("hover"),
  boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("border")}`,
  ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
});

const noticeSurface = (): ViewStyle => ({
  flexDirection: "row",
  alignItems: "flex-start",
  gap: 7,
  paddingHorizontal: 10,
  paddingVertical: 8,
  ...corners(ROW_RADIUS),
  backgroundColor: token("hover"),
  ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
});

const mutedText: TextStyle = { fontSize: 11.5, lineHeight: 16, color: token("muted-foreground") };

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

/** The decision protocol's status. `Confirmation` owns pending/approved/denied
 * (its own contract is unchanged); `DecisionCard` owns the server-owned
 * answer protocol: open, answered, timeout and cancelled. */
export type DecisionCardStatus = "open" | "answered" | "timeout" | "cancelled";

/** One option of a decision card: a 56 pt one-press action row. */
export interface DecisionOption {
  optionId: string;
  label: string;
  description?: string;
  /** A recommended marker (a badge; never an auto-selection). */
  recommended?: boolean;
  /** Refuses presses and shows the dimmed state. */
  disabled?: boolean;
}

/** One question of a batch decision card. */
export interface DecisionQuestion {
  questionId: string;
  prompt: string;
  description?: string;
  options?: DecisionOption[];
  /** Per-question override; falls back to the card's `allowFreeText`. */
  allowFreeText?: boolean;
  /** Per-question override; falls back to the card's `skipAllowed`. */
  skipAllowed?: boolean;
  /** Per-question override; falls back to the card's `sensitive`. */
  sensitive?: boolean;
  /** The host's keyboard/terminal cursor highlight for this question. */
  activeOptionId?: string | null;
}

/** The submitted free-text answer payload (`onSubmit`). */
export interface DecisionAnswer {
  /** The question answered; `null` in single-question mode. */
  questionId: string | null;
  kind: "text";
  text: string;
}

/** One question's durable answer record in the controlled `answers` map
 * (batch mode). A present record locks that question and shows the answer. */
export interface DecisionAnswerRecord {
  kind: "option" | "text" | "skip";
  optionId?: string;
  text?: string;
  /** A host-supplied display label for the locked row (e.g. a localized
   * option label or a masked summary); never invented by the card. */
  label?: string;
}

/** The answered receipt fields. Every field is optional and only supplied
 * fields render — the card never invents a value. */
export interface DecisionReceipt {
  answerSummary?: string;
  answeredBy?: string;
  answeredAt?: string;
  irreversibleNote?: string;
}

/** Every visible string of the card (all caller-supplied; English defaults
 * live in this module, never in an i18n import). */
export interface DecisionCardLabels {
  /** Accessible label of the pause control. */
  pause: string;
  /** Accessible label of the resume control. */
  resume: string;
  /** The paused badge text and accessible label. */
  paused: string;
  /** Accessible label of the remaining-time badge (seconds left). */
  timeLeft: (seconds: number) => string;
  /** The recommended option badge. */
  recommended: string;
  /** The Skip button. */
  skip: string;
  /** The free-text Submit button. */
  submit: string;
  /** The free-text placeholder. */
  freeTextPlaceholder: string;
  /** The free-text input's accessible label. */
  freeTextLabel: string;
  /** The reveal toggle's label while the value is masked. */
  showSensitive: string;
  /** The reveal toggle's label while the value is visible. */
  hideSensitive: string;
  /** The hint shown under a sensitive free-text field. */
  sensitiveHint: string;
  /** The submitting busy-face text. */
  submitting: string;
  /** The read-only notice label. */
  readOnly: string;
  /** The locked skip answer text. */
  skipped: string;
  /** The locked answered tag / the answered status badge. */
  answered: string;
  /** The timeout status badge. */
  timedOut: string;
  /** The cancelled status badge. */
  cancelled: string;
  /** The batch remaining-questions badge. */
  remaining: (count: number) => string;
  /** The answered receipt heading. */
  receipt: string;
  /** The receipt answer-summary label. */
  answer: string;
  /** The receipt answered-by label. */
  answeredBy: string;
  /** The receipt answered-at label. */
  answeredAt: string;
}

const DEFAULT_DECISION_CARD_LABELS: DecisionCardLabels = {
  pause: "Pause timer",
  resume: "Resume timer",
  paused: "Paused",
  timeLeft: (seconds) => `${seconds} seconds remaining`,
  recommended: "Recommended",
  skip: "Skip",
  submit: "Submit",
  freeTextPlaceholder: "Type your answer",
  freeTextLabel: "Your answer",
  showSensitive: "Show answer",
  hideSensitive: "Hide answer",
  sensitiveHint: "Masked while you type.",
  submitting: "Submitting…",
  readOnly: "Read-only",
  skipped: "Skipped",
  answered: "Answered",
  timedOut: "Timed out",
  cancelled: "Cancelled",
  remaining: (count) => `${count} remaining`,
  receipt: "Answer recorded",
  answer: "Answer",
  answeredBy: "Answered by",
  answeredAt: "Answered at",
};

/** The default visible countdown formatter: `30 s`. */
const defaultDeadlineLabel = (seconds: number): string => `${seconds} s`;

export interface DecisionCardProps {
  /** The card title, also its default accessible name. */
  title: string;
  /** The one-line card intent under the title. */
  description?: string;
  /** The protocol status; "open" by default. */
  status?: DecisionCardStatus;

  // ---- single-question mode (when `questions` is absent) ----
  /** The single question's prompt. */
  prompt?: string;
  /** The single question's options (56 pt action rows). */
  options?: DecisionOption[];
  /** Whether single-question free text is offered (card-wide default for a
   * batch question without its own override). */
  allowFreeText?: boolean;
  /** Whether single-question skip is offered (card-wide default for a batch
   * question without its own override). Default false. */
  skipAllowed?: boolean;

  // ---- batch-question mode (when `questions` is present) ----
  /** Batch questions: each can be answered independently and locks once its
   * id is present in `answers`. */
  questions?: DecisionQuestion[];
  /** Controlled per-question answers; a present record locks that question
   * and shows the answer. */
  answers?: Record<string, DecisionAnswerRecord>;

  // ---- protocol state ----
  /** The card is read-only: options/input stay visible but disabled, and the
   * deadline clock stops (no tick, no `onExpire`; the header hides the
   * countdown and paused badges). */
  readOnly?: boolean;
  /** The reason copy shown with the read-only notice. */
  readOnlyReason?: string;
  /** A server conflict / refusal message shown inline as an alert. */
  conflict?: string | null;
  /** The host's submit write is in flight (busy face). */
  submitting?: boolean;
  /** The answered receipt (shown while `status === "answered"`). */
  receipt?: DecisionReceipt;

  // ---- skip capability ----
  /** Server capability for skip; `false` hides every skip action and ignores
   * `onSkip`. Default true. */
  canSkip?: boolean;

  // ---- host keyboard cursor ----
  /** The active (highlighted) option id in single-question mode. */
  activeOptionId?: string | null;
  /** Reports option row focus entering / leaving so a host keyboard cursor
   * can follow it; the card binds no arrow keys itself. `questionId` is
   * `null` in single-question mode. */
  onActiveOptionChange?: (optionId: string | null, questionId: string | null) => void;

  // ---- deadline protocol (host-owned) ----
  /** Epoch milliseconds when the decision expires. Omit for no countdown. */
  deadline?: number;
  /** The host says the protocol is paused: the countdown freezes (at
   * `deadline - pausedAt`, else the remaining time the card last observed) and
   * a paused badge shows. */
  paused?: boolean;
  /** Epoch milliseconds when the host paused; without it the card freezes the
   * remaining time it last observed when `paused` became true. */
  pausedAt?: number;
  /** An adjust write (`onAdjustDeadline`) is in flight: the control is busy and
   * deferred typing-pause requests wait for it to settle. */
  adjusting?: boolean;
  /** Server capability for pause/resume; `false` hides the control and turns
   * off typing-pause. Default true. */
  canAdjust?: boolean;
  /** The host performs the network write for pause/resume. The built-in
   * control and the typing-pause lifecycle call this. */
  onAdjustDeadline?: (mode: "pause" | "resume") => void;
  /** Called once when the countdown reaches zero (`status === "open"`, not
   * paused and not `readOnly`); the host moves `status` to "timeout". */
  onExpire?: () => void;
  /** Formats the visible countdown; `(seconds) => `${seconds} s`` by default. */
  deadlineLabel?: (remainingSeconds: number) => string;
  /** A caller-supplied control in place of the built-in pause/resume button. */
  deadlineControl?: JSX.Element;
  /** Pause on the first free-text input change, resume on blur / app
   * background / unmount (and settle without a resume), retrying a write
   * deferred by `adjusting` (see the module header). Also requires
   * `onAdjustDeadline` and `canAdjust !== false`. */
  pauseOnTyping?: boolean;
  /** Mask free-text answers by default (card-wide default for a batch question
   * without its own override), with a reveal toggle and hint copy. */
  sensitive?: boolean;

  // ---- actions ----
  /** An option row was pressed: the one-press answer. `questionId` is `null`
   * in single-question mode. */
  onSelectOption?: (optionId: string, questionId: string | null) => void;
  /** A free-text answer was submitted (the Submit button or the input's
   * Enter). */
  onSubmit?: (answer: DecisionAnswer) => void;
  /** A skip action was pressed. */
  onSkip?: (questionId: string | null) => void;
  /** The sensitive reveal toggle changed. */
  onSensitiveRevealChange?: (revealed: boolean, questionId: string | null) => void;

  // ---- copy / surface ----
  /** Copy overrides; defaults are English. */
  labels?: Partial<DecisionCardLabels>;
  /** Overrides the root accessible name (the title by default). */
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
}

// ---------------------------------------------------------------------------
// Inner free-text field
// ---------------------------------------------------------------------------

function DecisionFreeText(props: {
  testID: () => string;
  toggleTestID: () => string;
  hintTestID: () => string;
  value: () => string;
  onChange: (value: string) => void;
  onSubmit: (text: string) => void;
  onBlur: () => void;
  sensitive: () => boolean;
  masked: () => boolean;
  revealed: () => boolean;
  onToggleReveal: () => void;
  disabled: () => boolean;
  labels: () => DecisionCardLabels;
}) {
  return (
    <View style={{ gap: 4 }}>
      <Input
        testID={props.testID()}
        value={props.value()}
        onChange={(value) => props.onChange(value)}
        onSubmit={(text) => props.onSubmit(text)}
        onBlur={() => props.onBlur()}
        masked={props.masked()}
        disabled={props.disabled()}
        placeholder={props.labels().freeTextPlaceholder}
        accessibilityLabel={props.labels().freeTextLabel}
        trailing={
          <If when={props.sensitive()}>
            <IconButton
              testID={props.toggleTestID()}
              icon={props.revealed() ? "eye-off" : "eye"}
              accessibilityLabel={props.revealed() ? props.labels().hideSensitive : props.labels().showSensitive}
              selected={props.revealed()}
              variant="ghost"
              size="sm"
              disabled={props.disabled()}
              onPress={props.onToggleReveal}
            />
          </If>
        }
      />
      <If when={props.sensitive()}>
        <Text testID={props.hintTestID()} style={mutedText}>
          {props.labels().sensitiveHint}
        </Text>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// DecisionCard
// ---------------------------------------------------------------------------

/**
 * A server-owned decision card. Single-question mode takes `prompt` + `options`
 * (+ `allowFreeText` / `skipAllowed`); batch mode takes `questions` and the
 * controlled `answers` map. The host owns every protocol field and transition;
 * the card reports actions and never invents state, answers or receipt values.
 *
 * Keyboard: every option row is a focusable `role="button"` press target and
 * Enter/Space activate only the focused row through the runtime's native
 * press; the card installs no global key binding and never auto-focuses or
 * auto-selects an option. The countdown uses one `Date.now()`-based clock that
 * also runs under reduced motion and stops on unmount / settle / pause.
 */
export function DecisionCard(props: DecisionCardProps) {
  const labels = (): DecisionCardLabels => ({ ...DEFAULT_DECISION_CARD_LABELS, ...(props.labels ?? {}) });
  const status = (): DecisionCardStatus => props.status ?? "open";
  const busy = () => Boolean(props.submitting);
  const readOnly = () => Boolean(props.readOnly);
  const canSkip = () => props.canSkip !== false;
  const adjusting = () => Boolean(props.adjusting);
  const paused = () => Boolean(props.paused);
  const batch = () => props.questions !== undefined;
  const answers = (): Record<string, DecisionAnswerRecord> => props.answers ?? {};
  const prefix = () => props.testID ?? "decision-card";
  const hasDeadline = () => props.deadline !== undefined && Number.isFinite(props.deadline);
  const interactive = () => status() === "open" && !readOnly() && !busy();

  // ---- focus cursor tracking (cleared when a focused option unmounts) ----
  let focusedKey: string | null = null;

  // ---- draft + sensitive reveal state (cleared when settled) ----
  // The key is the question id, or "" in single-question mode.
  const drafts = signal<Record<string, string>>({});
  const reveal = signal<Record<string, boolean>>({});
  const draftFor = (questionId: string | null): string => drafts()[questionId ?? ""] ?? "";
  const setDraft = (questionId: string | null, value: string) => {
    const key = questionId ?? "";
    const current = drafts();
    if ((current[key] ?? "") === value) return;
    drafts.set({ ...current, [key]: value });
  };
  const revealedFor = (questionId: string | null): boolean => Boolean(reveal()[questionId ?? ""]);
  const toggleReveal = (questionId: string | null) => {
    if (!interactive()) return;
    const key = questionId ?? "";
    const next = !revealedFor(questionId);
    reveal.set({ ...reveal(), [key]: next });
    props.onSensitiveRevealChange?.(next, questionId);
  };
  // Settled: status left open, or the question's durable answer record arrived.
  // Drafts and reveal state clear; nothing is reported.
  effect(() => {
    const st = status();
    const ro = readOnly();
    const currentDrafts = drafts();
    const currentReveal = reveal();
    const lockedAnswers = props.answers ?? {};
    // A focused option row can unmount when the card settles, locks read-only
    // or its question locks: a removed focused view hears no blur, so report
    // the cursor leaving here (once) instead of leaving the host cursor stale.
    if (focusedKey !== null) {
      const separator = focusedKey.indexOf("::");
      const qid = focusedKey.slice(0, separator);
      const gone = st !== "open" || ro || (qid !== "" && lockedAnswers[qid] !== undefined);
      if (gone) {
        focusedKey = null;
        const questionId = qid === "" ? null : qid;
        untracked(() => props.onActiveOptionChange?.(null, questionId));
      }
    }
    if (st !== "open") {
      if (Object.keys(currentDrafts).length > 0) drafts.set({});
      if (Object.keys(currentReveal).length > 0) reveal.set({});
      return;
    }
    if (props.answers === undefined) return;
    let draftChanged = false;
    const nextDrafts: Record<string, string> = {};
    for (const key of Object.keys(currentDrafts)) {
      if (key !== "" && lockedAnswers[key] !== undefined) {
        draftChanged = true;
        continue;
      }
      nextDrafts[key] = currentDrafts[key];
    }
    if (draftChanged) drafts.set(nextDrafts);
    let revealChanged = false;
    const nextReveal: Record<string, boolean> = {};
    for (const key of Object.keys(currentReveal)) {
      if (key !== "" && lockedAnswers[key] !== undefined) {
        revealChanged = true;
        continue;
      }
      nextReveal[key] = currentReveal[key];
    }
    if (revealChanged) reveal.set(nextReveal);
  });

  // ---- one deadline clock (paused freezes it; reduced motion still counts) ----
  // Plain locals mirror the signal: the effect must not subscribe to the
  // value it publishes, and the tick must not re-run the effect.
  const remainingMs = signal(0);
  let publishedRemaining: number | null = null;
  const publishRemaining = (ms: number) => {
    if (publishedRemaining === ms) return;
    publishedRemaining = ms;
    remainingMs.set(ms);
  };
  let timer: ReturnType<typeof setInterval> | null = null;
  let lastRunning: number | null = null;
  let lastPropDeadline: number | null = null;
  let effectiveDeadline: number | null = null;
  let frozenRemaining: number | null = null;
  let expiredFor: number | null = null;
  const stopTimer = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
  cleanup(stopTimer);
  effect(() => {
    const deadline = props.deadline;
    const st = status();
    const ro = readOnly();
    const isPaused = paused();
    const pausedAt = props.pausedAt;
    stopTimer();
    // A read-only card is a record, not a running protocol: the clock stops
    // (no tick, no onExpire) and the header hides the countdown.
    if (deadline === undefined || !Number.isFinite(deadline) || st !== "open" || ro) {
      lastRunning = null;
      lastPropDeadline = null;
      effectiveDeadline = null;
      frozenRemaining = null;
      expiredFor = null;
      publishRemaining(0);
      return;
    }
    if (deadline !== lastPropDeadline) {
      lastPropDeadline = deadline;
      effectiveDeadline = deadline;
      frozenRemaining = null;
      lastRunning = null;
      expiredFor = null;
    }
    if (isPaused) {
      const frozen =
        pausedAt !== undefined && Number.isFinite(pausedAt)
          ? Math.max(0, deadline - pausedAt)
          : (lastRunning ?? Math.max(0, deadline - Date.now()));
      frozenRemaining = frozen;
      lastRunning = frozen;
      publishRemaining(frozen);
      return;
    }
    if (frozenRemaining !== null) {
      // Resumed: continue from the frozen remaining time unless the host moved
      // the deadline itself (handled above by lastPropDeadline).
      effectiveDeadline = Date.now() + frozenRemaining;
      frozenRemaining = null;
    }
    const target = effectiveDeadline ?? deadline;
    const tick = () => {
      const left = Math.max(0, target - Date.now());
      lastRunning = left;
      publishRemaining(left);
      if (left <= 0) {
        stopTimer();
        if (expiredFor !== deadline) {
          expiredFor = deadline;
          // untracked: a reactive read inside the host callback must not
          // become a dependency of the clock effect.
          untracked(() => props.onExpire?.());
        }
      }
    };
    tick();
    if ((effectiveDeadline ?? deadline) - Date.now() > 0) {
      timer = setInterval(tick, 100);
    }
  });
  const remainingSeconds = () => Math.max(0, Math.ceil(remainingMs() / 1000));
  const deadlineText = () => {
    const format = props.deadlineLabel ?? defaultDeadlineLabel;
    return format(remainingSeconds());
  };

  // ---- typing-pause self-heal (one write at a time; retried after a write) ----
  // wantPause: a typing session currently wants the protocol paused.
  // ownedPause: this card issued the pause write and has not resumed it yet.
  // pendingMode: the write still owed ("pause" or "resume"); while the host
  // reports an adjust write in flight (`adjusting`), it waits and retries when
  // the write settles.
  const wantPause = signal(false);
  const pendingMode = signal<"pause" | "resume" | null>(null);
  let ownedPause = false;
  const canAdjustWrite = () => Boolean(props.onAdjustDeadline) && props.canAdjust !== false;
  const flushPending = () => {
    const mode = pendingMode();
    if (mode === null) return;
    if (adjusting()) return;
    if (!canAdjustWrite()) return;
    if (status() !== "open" || readOnly()) return;
    if (mode === "pause") {
      if (paused() || ownedPause) {
        pendingMode.set(null);
        wantPause.set(false);
        return;
      }
      pendingMode.set(null);
      ownedPause = true;
      props.onAdjustDeadline?.("pause");
    } else {
      pendingMode.set(null);
      ownedPause = false;
      props.onAdjustDeadline?.("resume");
    }
  };
  // Retry a deferred write when the in-flight adjust finishes (or the host's
  // paused / status / readOnly state changes while a write is owed).
  effect(() => {
    const mode = pendingMode();
    void props.adjusting;
    void paused();
    void status();
    void readOnly();
    // A deferred write also retries when the server capability or handler
    // changes, so a pendingMode never stays stuck.
    void props.canAdjust;
    void props.onAdjustDeadline;
    if (mode === null) return;
    untracked(() => flushPending());
  });
  const requestTypingPause = () => {
    if (!props.pauseOnTyping) return;
    if (!canAdjustWrite()) return;
    if (status() !== "open" || readOnly() || busy()) return;
    if (wantPause() || ownedPause || paused()) return;
    wantPause.set(true);
    pendingMode.set("pause");
    flushPending();
  };
  const requestTypingResume = () => {
    const wanted = wantPause();
    if (!wanted && !ownedPause) return;
    wantPause.set(false);
    if (ownedPause) {
      pendingMode.set("resume");
      flushPending();
    } else if (pendingMode() === "pause") {
      // A pause request that never went out (deferred by an in-flight write)
      // is cancelled instead of followed by a resume.
      pendingMode.set(null);
    }
  };
  // Leaving the foreground while a typing pause is held resumes it: a
  // backgrounded app must not keep a deadline frozen.
  effect(() => {
    if (lifecycle() !== "background") return;
    untracked(() => requestTypingResume());
  });
  // Settle (status leaves open, or the card is locked read-only): forget the
  // typing pause without a resume write — the protocol no longer needs one.
  effect(() => {
    if (status() === "open" && !readOnly()) return;
    wantPause.set(false);
    ownedPause = false;
    pendingMode.set(null);
  });
  // Unmount while a typing pause is still owned and the protocol is open:
  // resume it once; after settle nothing is called. The effect body reads
  // nothing, so its cleanup runs only when the card goes away (a plain
  // `cleanup()` would also run before every re-render).
  effect(() => () => {
    if (!ownedPause) return;
    if ((props.status ?? "open") !== "open" || props.readOnly) return;
    ownedPause = false;
    pendingMode.set(null);
    props.onAdjustDeadline?.("resume");
  });

  const manualAdjust = (mode: "pause" | "resume") => {
    if (status() !== "open" || readOnly() || busy() || adjusting() || !canAdjustWrite()) return;
    if (mode === "pause") {
      if (paused() || ownedPause || pendingMode() === "pause") return;
    } else {
      wantPause.set(false);
      ownedPause = false;
      pendingMode.set(null);
    }
    props.onAdjustDeadline?.(mode);
  };

  // ---- action reporting ----
  const selectOption = (questionId: string | null, option: DecisionOption) => {
    if (!interactive() || option.disabled) return;
    props.onSelectOption?.(option.optionId, questionId);
  };
  const submitText = (questionId: string | null, rawText?: string) => {
    if (!interactive()) return;
    const text = rawText ?? draftFor(questionId);
    if (rawText !== undefined && rawText !== draftFor(questionId)) setDraft(questionId, rawText);
    if (text.trim().length === 0) return;
    requestTypingResume();
    props.onSubmit?.({ questionId, kind: "text", text });
  };
  const skipQuestion = (questionId: string | null) => {
    if (!interactive() || !canSkip() || !props.onSkip) return;
    requestTypingResume();
    props.onSkip(questionId);
  };
  const allowFreeTextFor = (question: DecisionQuestion | undefined): boolean =>
    question?.allowFreeText ?? props.allowFreeText ?? false;
  const skipAllowedFor = (question: DecisionQuestion | undefined): boolean =>
    question?.skipAllowed ?? props.skipAllowed ?? false;
  const sensitiveFor = (question: DecisionQuestion | undefined): boolean =>
    question?.sensitive ?? props.sensitive ?? false;

  // ---- focus reporting for a host keyboard cursor ----
  const reportOptionFocus = (questionId: string | null, optionId: string, entered: boolean) => {
    const key = `${questionId ?? ""}::${optionId}`;
    if (entered) {
      focusedKey = key;
      props.onActiveOptionChange?.(optionId, questionId);
    } else if (focusedKey === key) {
      focusedKey = null;
      props.onActiveOptionChange?.(null, questionId);
    }
  };

  // ---- shared row renderers (read props/signals inside accessors so every
  // JSX binding stays reactive) ----
  const optionRow = (
    questionId: string | null,
    option: DecisionOption,
    isActive: () => boolean,
  ): JSX.Element => {
    const rowTestID = (): string =>
      questionId === null ? `${prefix()}-option-${option.optionId}` : `${prefix()}-option-${questionId}-${option.optionId}`;
    const disabled = (): boolean => Boolean(option.disabled) || !interactive();
    return (
      <View
        testID={rowTestID()}
        role="button"
        accessibilityLabel={option.label}
        accessibilityDescription={option.description}
        accessibilityState={{ selected: isActive(), disabled: disabled() }}
        disabled={disabled()}
        onFocus={() => reportOptionFocus(questionId, option.optionId, true)}
        onBlur={() => reportOptionFocus(questionId, option.optionId, false)}
        onPress={() => selectOption(questionId, option)}
        hoverStyle={disabled() ? undefined : hovered()}
        activeStyle={disabled() ? undefined : { opacity: 0.78 }}
        focusVisibleStyle={focusRing()}
        style={{
          minHeight: ROW_HEIGHT,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 11,
          paddingVertical: 9,
          ...corners(ROW_RADIUS),
          backgroundColor: isActive() ? token("glass-state") : token("glass-control"),
          boxShadow: `inset 0 1px 0 ${token("glass-control-rim")}, inset 0 0 0 1px ${isActive() ? token("glass-state-edge") : token("glass-edge")}`,
          opacity: disabled() ? 0.55 : 1,
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
        }}
      >
        <If when={isActive()}>
          <View testID={`${rowTestID()}-cursor`} style={{ flexShrink: 0 }}>
            <Icon name="chevron-right" size={14} tint={token("foreground")} />
          </View>
        </If>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={{ fontSize: 13, fontWeight: "500", color: token("foreground") }}>{option.label}</Text>
          <If when={Boolean(option.description)}>
            <Text style={{ fontSize: 11.5, lineHeight: 16, color: token("muted-foreground") }}>{option.description ?? ""}</Text>
          </If>
        </View>
        <If when={Boolean(option.recommended)}>
          <Badge testID={`${rowTestID()}-recommended`} label={labels().recommended} tone="info" size="sm" />
        </If>
      </View>
    );
  };

  const optionsBlock = (
    questionId: string | null,
    options: DecisionOption[] | undefined,
    isActive: (optionId: string) => boolean,
  ): JSX.Element => (
    <View style={{ gap: 6 }}>
      <Each of={options ?? []} key={(option) => option.optionId}>
        {(option) => optionRow(questionId, option(), () => isActive(option().optionId))}
      </Each>
    </View>
  );

  const freeText = (questionId: string | null, question: () => DecisionQuestion | undefined): JSX.Element => {
    const sensitive = () => sensitiveFor(question());
    const base = questionId === null ? `${prefix()}-input` : `${prefix()}-input-${questionId}`;
    const toggle = questionId === null ? `${prefix()}-sensitive-toggle` : `${prefix()}-sensitive-toggle-${questionId}`;
    const hint = questionId === null ? `${prefix()}-sensitive-hint` : `${prefix()}-sensitive-hint-${questionId}`;
    return (
      <DecisionFreeText
        testID={() => base}
        toggleTestID={() => toggle}
        hintTestID={() => hint}
        value={() => draftFor(questionId)}
        onChange={(value) => {
          setDraft(questionId, value);
          requestTypingPause();
        }}
        onSubmit={(text) => submitText(questionId, text)}
        onBlur={() => requestTypingResume()}
        masked={() => sensitive() && !revealedFor(questionId)}
        sensitive={sensitive}
        revealed={() => revealedFor(questionId)}
        onToggleReveal={() => toggleReveal(questionId)}
        disabled={() => !interactive()}
        labels={labels}
      />
    );
  };

  const actionsRow = (questionId: string | null, question: () => DecisionQuestion | undefined): JSX.Element => {
    const canSkipNow = () => skipAllowedFor(question()) && canSkip() && Boolean(props.onSkip);
    const canSubmitNow = () => allowFreeTextFor(question()) && Boolean(props.onSubmit);
    const emptyDraft = () => draftFor(questionId).trim().length === 0;
    return (
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 7 }}>
        <If when={canSkipNow()}>
          <Button
            testID={questionId === null ? `${prefix()}-skip` : `${prefix()}-skip-${questionId}`}
            label={labels().skip}
            variant="ghost"
            size="sm"
            disabled={busy()}
            onPress={() => skipQuestion(questionId)}
          />
        </If>
        <If when={canSubmitNow()}>
          <Button
            testID={questionId === null ? `${prefix()}-submit` : `${prefix()}-submit-${questionId}`}
            label={labels().submit}
            variant="primary"
            size="sm"
            disabled={busy() || emptyDraft()}
            onPress={() => submitText(questionId)}
          />
        </If>
      </View>
    );
  };

  const lockedAnswer = (questionId: string, question: () => DecisionQuestion): JSX.Element | null => {
    const record = answers()[questionId];
    if (record === undefined) return null;
    const options = question().options ?? [];
    const option = options.find((candidate) => candidate.optionId === record.optionId);
    const summary =
      record.label ??
      (record.kind === "option"
        ? (option?.label ?? record.optionId ?? "")
        : record.kind === "text"
          ? (record.text ?? "")
          : labels().skipped);
    const skipped = record.kind === "skip";
    return (
      <View
        testID={`${prefix()}-answer-${questionId}`}
        accessibilityLabel={summary}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 11,
          paddingVertical: 9,
          ...corners(ROW_RADIUS),
          backgroundColor: token("hover"),
          boxShadow: `inset 0 0 0 1px ${token("border")}`,
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
        }}
      >
        <Icon name={skipped ? "minus" : "check"} size={14} tint={skipped ? token("muted-foreground") : toneInk("success")} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "500", color: skipped ? token("muted-foreground") : token("foreground") }}>{summary}</Text>
        </View>
        <Badge
          testID={`${prefix()}-answer-${questionId}-tag`}
          label={skipped ? labels().skipped : labels().answered}
          tone={skipped ? "secondary" : "success"}
          size="sm"
        />
      </View>
    );
  };

  const questionBlock = (question: () => DecisionQuestion): JSX.Element => {
    const qid = () => question().questionId;
    const record = () => answers()[qid()];
    const locked = () => record() !== undefined;
    const answerable = () => !locked() && status() === "open";
    return (
      <View
        testID={`${prefix()}-question-${qid()}`}
        role="group"
        accessibilityLabel={question().prompt}
        style={{ gap: 6 }}
      >
        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "600", lineHeight: 18, color: token("foreground") }}>{question().prompt}</Text>
          <If when={Boolean(question().description)}>
            <Text style={mutedText}>{question().description ?? ""}</Text>
          </If>
        </View>
        <If when={locked()}>{lockedAnswer(qid(), question)}</If>
        <If when={answerable() && (question().options ?? []).length > 0}>
          {optionsBlock(qid(), question().options, (optionId) => question().activeOptionId === optionId)}
        </If>
        <If when={answerable() && allowFreeTextFor(question())}>{freeText(qid(), question)}</If>
        <If when={answerable() && interactive() && allowFreeTextFor(question())}>{actionsRow(qid(), question)}</If>
        <If when={answerable() && interactive() && !allowFreeTextFor(question()) && skipAllowedFor(question()) && canSkip() && Boolean(props.onSkip)}>
          {actionsRow(qid(), question)}
        </If>
      </View>
    );
  };

  // ---- header badges + pause control ----
  const statusWord = (): string => {
    const st = status();
    if (st === "answered") return labels().answered;
    if (st === "timeout") return labels().timedOut;
    if (st === "cancelled") return labels().cancelled;
    return "";
  };
  const statusInk = (): string => {
    const st = status();
    if (st === "answered") return toneInk("success");
    if (st === "timeout") return toneInk("warning");
    return token("muted-foreground");
  };
  const remainingCount = (): number => (props.questions ?? []).filter((question) => answers()[question.questionId] === undefined).length;
  const showPauseControl = () =>
    hasDeadline() &&
    status() === "open" &&
    !readOnly() &&
    !busy() &&
    props.canAdjust !== false &&
    (props.deadlineControl !== undefined || props.onAdjustDeadline !== undefined);

  const builtInPauseControl = (): JSX.Element => (
    <IconButton
      testID={paused() ? `${prefix()}-resume` : `${prefix()}-pause`}
      icon={paused() ? "play" : "pause"}
      accessibilityLabel={paused() ? labels().resume : labels().pause}
      selected={paused()}
      loading={adjusting()}
      disabled={adjusting() || busy()}
      variant="ghost"
      size="sm"
      onPress={() => manualAdjust(paused() ? "resume" : "pause")}
    />
  );

  const receiptBlock = (): JSX.Element | null => {
    const receipt = props.receipt;
    if (receipt === undefined) return null;
    const hasAny =
      receipt.answerSummary !== undefined ||
      receipt.answeredBy !== undefined ||
      receipt.answeredAt !== undefined ||
      receipt.irreversibleNote !== undefined;
    if (!hasAny) return null;
    return (
      <View
        testID={`${prefix()}-receipt`}
        role="group"
        accessibilityLabel={labels().receipt}
        style={{
          gap: 5,
          paddingHorizontal: 10,
          paddingVertical: 8,
          ...corners(ROW_RADIUS),
          backgroundColor: token("hover"),
          boxShadow: `inset 0 0 0 1px ${token("border")}`,
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
        }}
      >
        <Text style={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.4, color: token("muted-foreground") }}>{labels().receipt}</Text>
        <If when={receipt.answerSummary !== undefined}>
          <View style={{ gap: 1 }}>
            <Text style={mutedText}>{labels().answer}</Text>
            <Text testID={`${prefix()}-receipt-answer`} style={{ fontSize: 12.5, lineHeight: 18, fontWeight: "500", color: token("foreground") }}>
              {receipt.answerSummary ?? ""}
            </Text>
          </View>
        </If>
        <If when={receipt.answeredBy !== undefined || receipt.answeredAt !== undefined}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            <If when={receipt.answeredBy !== undefined}>
              <View style={{ gap: 1 }}>
                <Text style={mutedText}>{labels().answeredBy}</Text>
                <Text testID={`${prefix()}-receipt-by`} style={{ fontSize: 11.5, lineHeight: 16, color: token("foreground") }}>
                  {receipt.answeredBy ?? ""}
                </Text>
              </View>
            </If>
            <If when={receipt.answeredAt !== undefined}>
              <View style={{ gap: 1 }}>
                <Text style={mutedText}>{labels().answeredAt}</Text>
                <Text testID={`${prefix()}-receipt-at`} style={{ fontSize: 11.5, lineHeight: 16, color: token("foreground") }}>
                  {receipt.answeredAt ?? ""}
                </Text>
              </View>
            </If>
          </View>
        </If>
        <If when={receipt.irreversibleNote !== undefined}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 5 }}>
            <Icon name="info" size={12} tint={toneInk("warning")} />
            <Text testID={`${prefix()}-receipt-irreversible`} style={{ flex: 1, fontSize: 11.5, lineHeight: 16, color: toneInk("warning") }}>
              {receipt.irreversibleNote ?? ""}
            </Text>
          </View>
        </If>
      </View>
    );
  };

  const singleQuestion = () => props.questions === undefined;
  const singlePrompt = () => props.prompt;
  const singleOptions = () => props.options;
  const singleAllowed = () => allowFreeTextFor(undefined);
  const singleSkipAllowed = () => skipAllowedFor(undefined);

  return (
    <View
      testID={props.testID}
      role="group"
      accessibilityLabel={props.accessibilityLabel ?? props.title}
      accessibilityState={busy() ? { busy: true } : undefined}
      style={{ width: "100%", ...(props.style ?? {}) }}
    >
      <View style={cardSurface()}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap", paddingHorizontal: 3, paddingTop: 2 }}>
          <Text
            testID={`${prefix()}-title`}
            style={{ flexGrow: 1, flexBasis: 150, fontSize: 13, lineHeight: 18, fontWeight: "600", color: token("foreground") }}
          >
            {props.title}
          </Text>
          <If when={hasDeadline() && status() === "open" && !readOnly()}>
            <View
              testID={`${prefix()}-time-left`}
              role="timer"
              accessibilityLabel={labels().timeLeft(remainingSeconds())}
              style={pill()}
            >
              <Icon name="clock" size={11} tint={token("muted-foreground")} />
              <Text style={{ fontSize: 10.5, fontWeight: "500", fontVariant: ["tabular-nums"], color: token("foreground") }}>{deadlineText()}</Text>
            </View>
          </If>
          <If when={paused() && status() === "open" && !readOnly()}>
            <View testID={`${prefix()}-paused`} accessibilityLabel={labels().paused} style={pill()}>
              <Icon name="pause" size={10} tint={toneInk("warning")} />
              <Text style={{ fontSize: 10.5, fontWeight: "600", color: toneInk("warning") }}>{labels().paused}</Text>
            </View>
          </If>
          <If when={batch() && status() === "open"}>
            <View
              testID={`${prefix()}-remaining`}
              accessibilityLabel={labels().remaining(remainingCount())}
              style={pill()}
            >
              <Text style={{ fontSize: 10.5, fontWeight: "500", fontVariant: ["tabular-nums"], color: token("muted-foreground") }}>
                {labels().remaining(remainingCount())}
              </Text>
            </View>
          </If>
          <If when={status() !== "open"}>
            <View
              testID={`${prefix()}-status`}
              role="status"
              accessibilityLiveRegion="polite"
              accessibilityLabel={statusWord()}
              style={pill()}
            >
              <Text style={{ fontSize: 10.5, fontWeight: "600", color: statusInk() }}>{statusWord()}</Text>
            </View>
          </If>
          <If when={busy()}>
            <View testID={`${prefix()}-submitting`} role="status" accessibilityLiveRegion="polite" style={pill()}>
              <Spinner size="sm" tint={token("muted-foreground")} decorative />
              <Text style={{ fontSize: 10.5, fontWeight: "500", color: token("muted-foreground") }}>{labels().submitting}</Text>
            </View>
          </If>
          <If when={showPauseControl()}>
            {props.deadlineControl !== undefined ? props.deadlineControl : builtInPauseControl()}
          </If>
        </View>

        <If when={Boolean(props.description)}>
          <Text testID={`${prefix()}-description`} style={{ paddingHorizontal: 3, fontSize: 11.5, lineHeight: 16, color: token("muted-foreground") }}>
            {props.description ?? ""}
          </Text>
        </If>

        <If when={readOnly()}>
          <View testID={`${prefix()}-readonly`} accessibilityLabel={labels().readOnly} style={noticeSurface()}>
            <View style={{ paddingTop: 1 }}>
              <Icon name="lock" size={13} tint={token("muted-foreground")} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
              <Text style={{ fontSize: 11.5, fontWeight: "600", color: token("foreground") }}>{labels().readOnly}</Text>
              <If when={Boolean(props.readOnlyReason)}>
                <Text testID={`${prefix()}-readonly-reason`} style={mutedText}>
                  {props.readOnlyReason ?? ""}
                </Text>
              </If>
            </View>
          </View>
        </If>

        <If when={Boolean(props.conflict)}>
          <View
            testID={`${prefix()}-conflict`}
            role="alert"
            accessibilityLiveRegion="assertive"
            accessibilityLabel={props.conflict ?? ""}
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap: 7,
              paddingHorizontal: 10,
              paddingVertical: 8,
              ...corners(ROW_RADIUS),
              backgroundColor: `color-mix(in oklab, ${token("destructive")} 8%, transparent)`,
              boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${token("destructive")} 26%, transparent)`,
              ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
            }}
          >
            <View style={{ paddingTop: 1 }}>
              <Icon name="triangle-alert" size={13} tint={toneInk("destructive")} />
            </View>
            <Text style={{ flex: 1, fontSize: 11.5, lineHeight: 16, fontWeight: "500", color: toneInk("destructive") }}>
              {props.conflict ?? ""}
            </Text>
          </View>
        </If>

        <If when={batch()}>
          <Each of={props.questions ?? []} key={(question) => question.questionId}>
            {(question) => questionBlock(question)}
          </Each>
        </If>

        <If when={singleQuestion() && status() === "open"}>
          <View style={{ gap: 6, paddingHorizontal: 3 }}>
            <If when={Boolean(singlePrompt())}>
              <Text testID={`${prefix()}-prompt`} style={{ fontSize: 13, lineHeight: 19, color: token("foreground") }}>
                {singlePrompt() ?? ""}
              </Text>
            </If>
            <If when={(singleOptions() ?? []).length > 0}>
              {optionsBlock(null, singleOptions(), (optionId) => props.activeOptionId === optionId)}
            </If>
            <If when={singleAllowed()}>{freeText(null, () => undefined)}</If>
            <If when={interactive() && (singleAllowed() || (singleSkipAllowed() && canSkip() && Boolean(props.onSkip)))}>
              {actionsRow(null, () => undefined)}
            </If>
          </View>
        </If>

        <If when={status() === "answered"}>{receiptBlock()}</If>
      </View>
    </View>
  );
}
