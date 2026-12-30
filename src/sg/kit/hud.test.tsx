// The HUD primitives' contract, driven through the live fixtures: the pure
// AudioLevel helpers, the Waveform's reduced-motion frame and loop cleanup,
// the LiveTranscript's clamp/stability/expand/empty/partial states and the
// InlineConfirm's default-deny safety behaviour (initial focus, no global
// Enter approval, Escape, Tab trap, timeout, disabled-after-outcome).

import { expect, open, test } from "nsh/test";
import { AudioLevel, RING_METER_MARK_ALPHA, RING_METER_SIZES, RING_METER_TICKS, isForbiddenConfirmKey, ringMeterTicks } from "./hud";

const near = (value: number, target: number, tolerance: number) => Math.abs(value - target) <= tolerance;

test("AudioLevel: RMS, dBFS level, normalisation, smoothing and explicit band overrides", () => {
  // Silence and an empty buffer are 0; a full-scale square wave is 1.
  expect(AudioLevel.rms([], 32768)).toBe(0);
  expect(AudioLevel.rms([0, 0, 0], 32768)).toBe(0);
  expect(AudioLevel.level([0, 0], {})).toBe(0);
  const loud = Array.from({ length: 64 }, (_, i) => (i % 2 === 0 ? 32767 : -32768));
  expect(near(AudioLevel.rms(loud), 1, 0.01)).toBe(true);
  expect(AudioLevel.level(loud) > 0.8).toBe(true);
  // The HUD's -50..0 dBFS linear map: a quiet RMS sits below a loud one.
  const quiet = loud.map((value) => Math.round(value / 32));
  expect(AudioLevel.level(quiet) < AudioLevel.level(loud)).toBe(true);
  expect(AudioLevel.level(quiet) > 0).toBe(true);
  // Normalisation and smoothing: clamped, attack faster than release.
  expect(AudioLevel.normalize(2)).toBe(1);
  expect(AudioLevel.normalize(-1)).toBe(0);
  expect(AudioLevel.normalize(Number.NaN, 0.1, 0.9)).toBe(0.1);
  expect(near(AudioLevel.smooth(0, 1), 0.24, 0.00001)).toBe(true);
  expect(near(AudioLevel.smooth(1, 0), 0.9, 0.00001)).toBe(true);
  expect(AudioLevel.smooth(0.5, 0.5)).toBe(0.5);
  // Static level per state follows the design table.
  expect(AudioLevel.staticLevel("listening")).toBe(0.72);
  expect(AudioLevel.staticLevel("idle")).toBe(0.16);
  expect(AudioLevel.staticLevel("permission")).toBe(0.16);
  expect(AudioLevel.staticLevel("error")).toBe(0.06);
  // Bars: deterministic, clamped, resampled from explicit bands.
  const bands = AudioLevel.bars("listening", { count: 20, still: true });
  expect(bands.length).toBe(20);
  expect(bands.every((value) => value >= 0.02 && value <= 1)).toBe(true);
  expect(AudioLevel.bars("listening", { count: 20, still: true })).toEqual(bands);
  expect(AudioLevel.bars("listening", { count: 4, bands: [0, 0.5, 1] })).toEqual([0.02, 0.5, 0.5, 1]);
  // Motion changes the shape over time; the idle envelope stays low.
  expect(AudioLevel.bars("speaking", { count: 12, t: 0.7 })).not.toEqual(AudioLevel.bars("speaking", { count: 12, t: 0 }));
  expect(AudioLevel.envelope("idle", 0) < 0.25).toBe(true);
  expect(AudioLevel.envelope("listening", 1.3) > AudioLevel.envelope("idle", 1.3)).toBe(true);
  // The idle fallback breathes at MOTION.breath (4800 ms = 2π / 4.8 rad/s):
  // one full cycle later the envelope returns to its t = 0 level.
  const breathSeconds = 4800 / 1000;
  expect(near(AudioLevel.envelope("idle", breathSeconds), AudioLevel.envelope("idle", 0), 0.00001)).toBe(true);
  expect(near(AudioLevel.envelope("idle", breathSeconds / 4), AudioLevel.envelope("idle", 0) + 0.055, 0.00001)).toBe(true);
  expect(near(AudioLevel.envelope("idle", Number.NaN), AudioLevel.envelope("idle", 0), 0.00001)).toBe(true);
  // NaN / non-finite numeric inputs fall back to safe defaults, never blank:
  // a NaN count gives 16 bars (not an empty array); NaN t is t = 0; NaN level
  // falls back to the state envelope rather than a blank canvas.
  const nanBars = AudioLevel.bars("listening", { count: Number.NaN, still: true });
  expect(nanBars.length).toBe(16);
  expect(nanBars.every((value) => value >= 0.02 && value <= 1)).toBe(true);
  expect(AudioLevel.bars("listening", { count: Number.POSITIVE_INFINITY, still: true }).length).toBe(16);
  expect(AudioLevel.bars("listening", { count: 0 }).length).toBe(1);
  expect(AudioLevel.bars("listening", { count: 8, t: Number.NaN })).toEqual(AudioLevel.bars("listening", { count: 8, t: 0 }));
});

test("isForbiddenConfirmKey refuses Enter, Return, Space, Escape and Tab as global approve keys", () => {
  expect(isForbiddenConfirmKey(null)).toBe(true);
  expect(isForbiddenConfirmKey(undefined)).toBe(true);
  expect(isForbiddenConfirmKey("enter")).toBe(true);
  expect(isForbiddenConfirmKey("Return")).toBe(true);
  expect(isForbiddenConfirmKey("numpadEnter")).toBe(true);
  expect(isForbiddenConfirmKey("space")).toBe(true);
  // A chord that still ends in Enter is a global approve shortcut: refused.
  expect(isForbiddenConfirmKey("mod+enter")).toBe(true);
  expect(isForbiddenConfirmKey("ctrl+shift+return")).toBe(true);
  // Escape would override Escape-deny; Tab/Shift+Tab would override the trap.
  expect(isForbiddenConfirmKey("escape")).toBe(true);
  expect(isForbiddenConfirmKey("esc")).toBe(true);
  expect(isForbiddenConfirmKey("Tab")).toBe(true);
  expect(isForbiddenConfirmKey("shift+tab")).toBe(true);
  expect(isForbiddenConfirmKey("")).toBe(true);
  // A non-forbidden chord is allowed.
  expect(isForbiddenConfirmKey("mod+y")).toBe(false);
});

test("Waveform: the reduced-motion frame is static", async () => {
  const still = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", reducedMotion: true, clock: {} });
  const before = still.workCounts();
  await still.wait(20);
  const after = still.workCounts();
  expect(after.ops - before.ops).toBe(0);
  expect(after.commits - before.commits).toBe(0);
  expect(still.shows("id:wave-primary")).toBe(true);
  expect(still.shows("id:wave-warning")).toBe(true);
  // NaN props fall back to the defaults instead of collapsing the canvas: the
  // frame keeps its default 94 × 28 box and the NaN level maps to a finite
  // static frame.
  const nanWave = still.layout("id:wave-nan");
  expect(Math.round(nanWave?.width ?? 0)).toBe(94);
  expect(Math.round(nanWave?.height ?? 0)).toBe(28);
  // The waveform is an image only when it has a label.
  expect(still.accessibility("id:wave-primary")?.role).toBe("image");
  expect(still.accessibility("id:wave-primary")?.label).toBe("Voice level");
  expect(Boolean(still.accessibility("id:wave-warning")?.role)).toBe(false);
});

test("Waveform: the live loop unmounts cleanly", async () => {
  // Motion on: the loop runs, then unmounting stops the frame work.
  const live = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  const clock = live.clock!;
  await clock.runFor(60);
  const ticking = live.workCounts();
  await clock.runFor(60);
  const later = live.workCounts();
  expect(later.ops > ticking.ops).toBe(true);
  await live.press("label:Toggle waveform");
  await clock.runFor(40);
  const quiet = live.workCounts();
  await clock.runFor(120);
  const quietLater = live.workCounts();
  // The confirm countdown still ticks, but the waveform's frame loop is gone:
  // ops growth over 120 ms must stay near the countdown cadence, not the
  // frame cadence (~7 commits per 120 ms at 60 Hz).
  expect(quietLater.commits - quiet.commits <= 3).toBe(true);
  expect(live.shows("id:wave-primary")).toBe(false);
});

test("Waveform: signal-backed width and height re-layout after mount", async () => {
  // Round-4 regression: the root style used to capture width/height once in
  // the component body, so a signal-backed 100 -> 200 width read 200 in the
  // parent but the mounted box stayed 100 x 40. The fixture drives both
  // dimensions from signals; the box must follow on the next commit.
  const app = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  const start = app.layout("id:wave-reactive");
  expect(start).not.toBeNull();
  expect(Math.round(start?.width ?? 0)).toBe(100);
  expect(Math.round(start?.height ?? 0)).toBe(40);

  await app.press("id:toggle-wave-size");
  await app.waitUntil(() => Math.round(app.layout("id:wave-reactive")?.width ?? 0) === 200);
  expect(Math.round(app.layout("id:wave-reactive")?.height ?? 0)).toBe(80);

  await app.press("id:toggle-wave-size");
  await app.waitUntil(() => Math.round(app.layout("id:wave-reactive")?.width ?? 0) === 100);
  expect(Math.round(app.layout("id:wave-reactive")?.height ?? 0)).toBe(40);
});

test("LiveTranscript: two-line clamp, stable top, CJK wrap, expand and empty footprint", async () => {
  const app = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  const start = app.layout("id:transcript-text");
  expect(start).not.toBeNull();
  expect(app.shows("id:transcript-toggle")).toBe(false);
  // The live region node and its label come from the surface props; the
  // partial flag maps to the busy accessibility state.
  const surface = app.layout("id:transcript-surface");
  expect(surface).not.toBeNull();
  expect(app.accessibility("id:transcript-surface")?.label).toBe("Live transcript");
  expect(app.accessibility("id:transcript-surface")?.busy).toBe(true);
  await app.press("id:transcript-partial");
  expect(app.accessibility("id:transcript-surface")?.busy).toBe(false);
  await app.press("id:transcript-partial");
  expect(app.accessibility("id:transcript-surface")?.busy).toBe(true);

  // Incremental append: the block's top stays within 1 px.
  await app.press("id:transcript-append");
  const appended = app.layout("id:transcript-text");
  expect(near(appended?.y ?? 0, start?.y ?? 0, 1)).toBe(true);

  // Long CJK copy wraps and clamps to two lines: 2 × 15pt × 1.42 ≈ 43 pt.
  await app.press("id:transcript-cjk");
  await app.waitUntil(() => app.shows("id:transcript-toggle"));
  const clamped = app.layout("id:transcript-text");
  expect(near(clamped?.y ?? 0, start?.y ?? 0, 1)).toBe(true);
  expect(Math.round(clamped?.height ?? 0) >= 42 && Math.round(clamped?.height ?? 0) <= 43).toBe(true);
  // Expand shows the full transcript, and the toggle collapses it again.
  await app.press("id:transcript-toggle");
  await app.waitUntil(() => app.texts().includes("expanded toggles=1"));
  const expanded = app.layout("id:transcript-text");
  expect((expanded?.height ?? 0) > (clamped?.height ?? 0)).toBe(true);
  expect(Math.round(expanded?.y ?? 0)).toBe(Math.round(clamped?.y ?? 0));
  await app.press("id:transcript-toggle");
  await app.waitUntil(() => app.texts().includes("expanded toggles=0"));
  expect(Math.round(app.layout("id:transcript-text")?.height ?? 0) >= 42 && Math.round(app.layout("id:transcript-text")?.height ?? 0) <= 43).toBe(true);

  // A long unbroken Latin word wraps too instead of overflowing.
  await app.press("id:transcript-word");
  const word = app.layout("id:transcript-text");
  expect(Math.round(word?.height ?? 0) >= 42 && Math.round(word?.height ?? 0) <= 43).toBe(true);

  // Empty text removes the component; whitespace-only renders nothing.
  await app.press("id:transcript-empty");
  expect(app.shows("id:transcript-text")).toBe(false);
  expect(app.layout("id:transcript")).toBe(null);
  expect(app.shows("id:transcript-blank")).toBe(false);
});

test("InlineConfirm: alertdialog, initial focus on deny and Enter denies instead of approving", async () => {
  const app = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  const node = app.accessibility("id:confirm");
  expect(node?.role).toBe("alertdialog");
  expect(node?.label).toBe("Waiting for your confirmation");
  expect(node?.description).toBe("Send this message to Alex Rivera: Quarterly report ready");
  expect(node?.children.map((child) => child.label).join(",")).toBe("Cancel,Allow");
  // The countdown copy and the two buttons are visible, with the key hint.
  expect(app.texts().some((text) => text.includes("s until cancel"))).toBe(true);
  expect(app.shows("id:confirm-deny")).toBe(true);
  expect(app.shows("id:confirm-confirm")).toBe(true);
  expect(app.shows("id:confirm-wave")).toBe(true);
  expect(app.enabled("id:confirm-deny")).toBe(true);
  expect(app.enabled("id:confirm-confirm")).toBe(true);

  // Initial focus is deny: Enter activates the focused deny button (a deny),
  // never the confirm button. A second activate cannot emit again.
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.texts().includes("outcomes=<deny:deny>"));
  expect(app.texts().includes("outcomes=<deny:deny>")).toBe(true);
  expect(app.texts().includes("<allow>")).toBe(false);
  expect(app.enabled("id:confirm-deny")).toBe(false);
  expect(app.enabled("id:confirm-confirm")).toBe(false);
  await app.keyboard.press("enter");
  expect(app.texts().some((text) => text.includes("<deny:deny><deny:deny>"))).toBe(false);
});

function outcomesOf(app: { texts(): string[] }): string {
  const line = app.texts().find((text) => text.startsWith("outcomes=")) ?? "";
  return line.replace("outcomes=", "");
}

test("InlineConfirm: Tab then Enter approves on the explicitly focused confirm", async () => {
  // Tab once from the initial deny focus moves to confirm; Enter then approves
  // (explicit focus + activation is the only allowed keyboard path).
  const second = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  await second.keyboard.press("tab");
  await second.keyboard.press("enter");
  await second.waitUntil(() => second.texts().includes("outcomes=<allow>"));
  expect(outcomesOf(second)).toBe("<allow>");
  expect(second.texts().includes("<deny")).toBe(false);
  expect(second.enabled("id:confirm-deny")).toBe(false);
  expect(second.enabled("id:confirm-confirm")).toBe(false);
});

test("InlineConfirm: Tab and Shift+Tab trap focus between deny and confirm", async () => {
  // Tab from deny -> confirm, Tab -> deny, Enter activates the focused deny
  // button: the exact outcome proves the focus wrapped back inside the card
  // and never escaped to the fixture's other focusable controls.
  const wrapped = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  await wrapped.keyboard.press("tab");
  await wrapped.keyboard.press("tab");
  await wrapped.keyboard.press("enter");
  await wrapped.waitUntil(() => outcomesOf(wrapped) !== "");
  expect(outcomesOf(wrapped)).toBe("<deny:deny>");
  expect(wrapped.texts().includes("<allow>")).toBe(false);
  expect(wrapped.shows("id:confirm-deny")).toBe(true);
});

test("InlineConfirm: Shift+Tab from deny wraps to confirm and Enter approves", async () => {
  // Shift+Tab from the initial deny focus wraps to confirm; Enter then
  // approves, proving Shift+Tab uses the same trapped pair.
  const reverse = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  await reverse.keyboard.press("shift+tab");
  await reverse.keyboard.press("enter");
  await reverse.waitUntil(() => reverse.texts().includes("outcomes=<allow>"));
  expect(outcomesOf(reverse)).toBe("<allow>");
  expect(reverse.texts().includes("<deny")).toBe(false);
});

test("InlineConfirm: Escape denies from the initial deny focus", async () => {
  const third = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  await third.keyboard.press("escape");
  await third.waitUntil(() => third.texts().includes("outcomes=<deny:escape>"));
  expect(outcomesOf(third)).toBe("<deny:escape>");
  expect(third.texts().includes("<allow>")).toBe(false);
});

test("InlineConfirm: focus outside the card returns to deny on Tab", async () => {
  const app = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  expect(app.texts()).toContain("outside focus=none");
  // Move focus out of the card (a pointer elsewhere in a real app).
  await app.press("id:focus-outside");
  expect(app.texts()).toContain("outside focus=outside");
  // Tab from outside returns to the default-deny button: Tab alone emits no
  // outcome, and Enter then denies, never allows, even though the last tracked
  // button was confirm.
  await app.keyboard.press("tab");
  await app.wait(100);
  expect(app.texts()).toContain("outside focus=none");
  expect(outcomesOf(app)).toBe("");
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.texts().includes("outcomes=<deny:deny>"));
  expect(outcomesOf(app)).toBe("<deny:deny>");
  expect(app.texts().includes("<allow>")).toBe(false);
});

test("InlineConfirm: a parent re-render keeps the user's focus on confirm", async () => {
  // Focus on confirm survives the countdown's own re-renders (a tick every
  // 100 ms) AND a real parent signal re-render (mod+u bumps a parent signal
  // read by the fixture; no clock-only fake rerender). mod+u is not the
  // guard-sensitivity probe: the probe below flips initialFocus with mod+i
  // while focus is on confirm.
  const stable = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  expect(stable.texts()).toContain("initial focus mode=deny");
  await stable.keyboard.press("tab");
  const before = stable.texts().find((text) => text.includes("until cancel")) ?? "";
  await stable.keyboard.press("mod+u");
  await stable.waitUntil(() => stable.texts().includes("rerenders=1"));
  await stable.clock!.runFor(300);
  const after = stable.texts().find((text) => text.includes("until cancel")) ?? "";
  expect(after !== before).toBe(true);
  await stable.keyboard.press("enter");
  await stable.waitUntil(() => outcomesOf(stable) !== "");
  expect(outcomesOf(stable)).toBe("<allow>");
});

test("InlineConfirm: the initial-focus guard holds when the prop flips mid-focus", async () => {
  // Guard sensitivity (mod+i is the sensitive probe): a parent signal flips
  // the initialFocus prop from confirm to deny while focus is on confirm. With
  // the once-per-mount guard focus stays on confirm (Enter allows); without it
  // the refreshed effect would refocus deny and Enter would deny.
  const guarded = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  await guarded.keyboard.press("tab");
  await guarded.keyboard.press("mod+i");
  await guarded.waitUntil(() => guarded.texts().includes("initial focus mode=confirm"));
  await guarded.keyboard.press("mod+i");
  await guarded.waitUntil(() => guarded.texts().includes("initial focus mode=deny"));
  await guarded.keyboard.press("enter");
  await guarded.waitUntil(() => outcomesOf(guarded) !== "");
  expect(outcomesOf(guarded)).toBe("<allow>");
});

test("InlineConfirm: the countdown times out as deny (also under reduced motion) once and disables both buttons", async () => {
  const app = await open("./hud-timeout.fixture.tsx", { width: 900, height: 800, platform: "macos", clock: {} });
  const clock = app.clock!;
  expect(app.texts()).toContain("2 s until cancel");
  await clock.runFor(500);
  expect(app.texts()).toContain("2 s until cancel");
  await clock.runFor(500);
  expect(app.texts()).toContain("1 s until cancel");
  await clock.runFor(1000);
  expect(app.texts().includes("outcomes=<deny:timeout>")).toBe(true);
  expect(app.texts().includes("<allow>")).toBe(false);
  expect(app.enabled("id:timeout-confirm-deny")).toBe(false);
  expect(app.enabled("id:timeout-confirm-confirm")).toBe(false);
  // A later key press cannot change the outcome.
  await app.keyboard.press("enter");
  await clock.runFor(500);
  expect(app.texts()).toContain("outcomes=<deny:timeout>");
  expect(app.enabled("id:timeout-confirm-deny")).toBe(false);
});

test("InlineConfirm: reduced motion still runs the countdown", async () => {
  const still = await open("./hud-timeout.fixture.tsx", { width: 900, height: 800, platform: "macos", clock: {}, reducedMotion: true });
  const stillClock = still.clock!;
  await stillClock.runFor(1000);
  expect(still.texts().includes("0 s until cancel") || still.texts().includes("1 s until cancel")).toBe(true);
  await stillClock.runFor(1000);
  expect(still.texts().includes("outcomes=<deny:timeout>")).toBe(true);
  expect(still.texts().includes("<allow>")).toBe(false);
});

test("InlineConfirm: a forbidden Enter confirmKey never binds", async () => {
  // A forbidden Enter confirmKey never binds: the fixture mounts with
  // confirmKey="enter", and pressing Enter on the focused deny still denies.
  const guarded = await open("./hud-timeout.fixture.tsx", { width: 900, height: 800, platform: "macos", clock: {} });
  await guarded.keyboard.press("enter");
  expect(outcomesOf(guarded)).toBe("<deny:deny>");
  expect(guarded.texts().includes("<allow>")).toBe(false);
});

test("InlineConfirm: confirmKey=\"enter\" stays unbound when focus is outside the card", async () => {
  const app = await open("./hud-options.fixture.tsx", { width: 900, height: 900, platform: "macos", clock: {} });
  await app.press("id:option-forbidden-enter");
  await app.waitUntil(() => app.shows("id:option-confirm-confirm"));
  // Move focus OUTSIDE the card: a focused button can consume Enter natively,
  // so only this position exposes a global enter binding. The refused
  // confirmKey must leave Enter unbound, and Enter outside emits nothing.
  await app.press("id:option-focus-outside");
  await app.waitUntil(() => app.texts().includes("outside focus=outside"));
  expect(outcomesOf(app)).toBe("");
  await app.keyboard.press("enter");
  await app.wait(100);
  expect(outcomesOf(app)).toBe("");
  expect(app.texts().includes("<allow>")).toBe(false);
  expect(app.enabled("id:option-confirm-deny")).toBe(true);
  expect(app.enabled("id:option-confirm-confirm")).toBe(true);
});

test("InlineConfirm: options — initial confirm focus", async () => {
  // initialFocus="confirm": Enter approves the explicitly focused confirm
  // button; a single Tab wraps inside the card back to deny.
  const focusedConfirm = await open("./hud-options.fixture.tsx", { width: 900, height: 900, platform: "macos", clock: {} });
  await focusedConfirm.keyboard.press("enter");
  await focusedConfirm.waitUntil(() => outcomesOf(focusedConfirm) === "<allow>");
  expect(outcomesOf(focusedConfirm)).toBe("<allow>");
  expect(focusedConfirm.texts().includes("<deny")).toBe(false);
});

test("InlineConfirm: options — Tab from confirm wraps to deny", async () => {
  // initialFocus="confirm" + Tab: focus wraps to deny, Tab alone emits no
  // outcome, and Enter then denies (never approves).
  const wrapFromConfirm = await open("./hud-options.fixture.tsx", { width: 900, height: 900, platform: "macos", clock: {} });
  await wrapFromConfirm.keyboard.press("tab");
  await wrapFromConfirm.wait(100);
  expect(outcomesOf(wrapFromConfirm)).toBe("");
  await wrapFromConfirm.keyboard.press("enter");
  await wrapFromConfirm.waitUntil(() => outcomesOf(wrapFromConfirm) !== "");
  expect(outcomesOf(wrapFromConfirm)).toBe("<deny:deny>");
  expect(wrapFromConfirm.texts().includes("<allow>")).toBe(false);
});

test("InlineConfirm: options — countdown 0 never times out", async () => {
  // countdown={0}: no countdown copy, no countdown bar, and the card never
  // times out (Escape still denies).
  const noCountdown = await open("./hud-options.fixture.tsx", { width: 900, height: 900, platform: "macos", clock: {} });
  await noCountdown.press("id:option-no-countdown");
  await noCountdown.waitUntil(() => noCountdown.shows("id:option-confirm-deny"));
  expect(noCountdown.shows("id:option-confirm-countdown")).toBe(false);
  expect(noCountdown.shows("id:option-confirm-bar")).toBe(false);
  await noCountdown.clock!.runFor(3000);
  expect(outcomesOf(noCountdown)).toBe("");
  await noCountdown.keyboard.press("escape");
  await noCountdown.waitUntil(() => noCountdown.texts().includes("outcomes=<deny:escape>"));
  expect(outcomesOf(noCountdown)).toBe("<deny:escape>");
});

test("InlineConfirm: options — an allowed confirmKey approves", async () => {
  // A non-forbidden confirmKey actually approves; none of the refused keys
  // (Tab, Escape) can flip the outcome to allow.
  const allowedKey = await open("./hud-options.fixture.tsx", { width: 900, height: 900, platform: "macos", clock: {} });
  await allowedKey.press("id:option-allowed-key");
  await allowedKey.waitUntil(() => allowedKey.shows("id:option-confirm-confirm"));
  await allowedKey.keyboard.press("mod+y");
  await allowedKey.waitUntil(() => outcomesOf(allowedKey) === "<allow>");
  expect(outcomesOf(allowedKey)).toBe("<allow>");
});

test("InlineConfirm: options — a refused confirmKey=tab emits nothing on Tab", async () => {
  const forbiddenTab = await open("./hud-options.fixture.tsx", { width: 900, height: 900, platform: "macos", clock: {} });
  await forbiddenTab.press("id:option-forbidden-tab");
  await forbiddenTab.waitUntil(() => forbiddenTab.shows("id:option-confirm-confirm"));
  await forbiddenTab.keyboard.press("tab");
  await forbiddenTab.wait(100);
  // Tab alone emits nothing: a refused confirmKey="tab" cannot approve on the
  // Tab press itself.
  expect(outcomesOf(forbiddenTab)).toBe("");
  await forbiddenTab.keyboard.press("enter");
  await forbiddenTab.waitUntil(() => outcomesOf(forbiddenTab) !== "");
  // Tab from deny moves focus to confirm (the trap is intact), then Enter
  // approves once. The refused confirmKey="tab" emitted nothing on the Tab
  // press itself (asserted above), and no duplicate allow was recorded.
  expect(outcomesOf(forbiddenTab)).toBe("<allow>");
  expect(forbiddenTab.texts().some((text) => text.includes("<allow><allow>"))).toBe(false);
});

test("InlineConfirm: options — a refused confirmKey=escape emits nothing on Escape", async () => {
  const forbiddenEscape = await open("./hud-options.fixture.tsx", { width: 900, height: 900, platform: "macos", clock: {} });
  await forbiddenEscape.press("id:option-forbidden-escape");
  await forbiddenEscape.waitUntil(() => forbiddenEscape.shows("id:option-confirm-confirm"));
  await forbiddenEscape.keyboard.press("escape");
  await forbiddenEscape.waitUntil(() => outcomesOf(forbiddenEscape) === "<deny:escape>");
  expect(outcomesOf(forbiddenEscape)).toBe("<deny:escape>");
  expect(forbiddenEscape.texts().includes("<allow>")).toBe(false);
});

test("InlineConfirm: the surface uses the hudSurface face and a 2px countdown bar", async () => {
  const app = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  const card = app.viewStyle("id:confirm-card");
  expect(card).not.toBeNull();
  expect(card?.backgroundColor).toBeDefined();
  expect(card?.cornerRadii).toEqual([24, 24, 24, 24]);
  expect((card?.boxShadow ?? []).length >= 4).toBe(true);
  // Every outer shadow layer's conservative 3σ reach (1.5 * blur + spread +
  // |offset|) stays inside the 12 pt shadow margin the window reserves
  // (resolved layers from the host style).
  for (const layer of card?.boxShadow ?? []) {
    if (layer.inset) continue;
    const reach = Math.max(1.5 * layer.blur + layer.spread + Math.abs(layer.x), 1.5 * layer.blur + layer.spread + Math.abs(layer.y));
    expect(reach <= 12).toBe(true);
  }
  const bar = app.layout("id:confirm-bar");
  expect(bar?.height).toBe(2);
  expect(app.layout("id:confirm-bar-track")?.height).toBe(2);
  expect(app.layout("id:confirm-wave")?.height).toBe(16);
  // The 6 pt warning dot is visual ornament: it exists, but it carries no
  // role or label, so the accessibility tree never exposes it. The warning
  // title and countdown ink carry the state (the halo is below 3:1 in light
  // and is documented as decorative).
  expect(app.shows("id:confirm-dot")).toBe(true);
  expect(app.accessibility("id:confirm-dot")).toBe(null);
  // The countdown uses monospace tabular warning ink; the title warning ink.
  const countdown = app.texts().find((text) => text.includes("until cancel")) ?? "";
  expect(countdown.length > 0).toBe(true);
  const countdownStyle = app.spanStyle(`text:${countdown}`);
  const titleStyle = app.spanStyle("text:Waiting for your confirmation");
  expect(countdownStyle.fontFamily).toBe("monospace");
  expect(titleStyle.color).toBe(countdownStyle.color);
  expect(app.layout("id:confirm-countdown")?.height).toBe(16);
  // P2-1: the 2 px countdown bar is full-opacity warning ink (not raw
  // status-interrupted at 0.9) over a 15% warning-ink track. The resolved
  // style proves the effective fill/track contrast the gate measures.
  const barStyle = app.viewStyle("id:confirm-bar");
  const trackStyle = app.viewStyle("id:confirm-bar-track");
  expect(barStyle?.opacity).toBe(1);
  expect(barStyle?.effectiveOpacity).toBe(1);
  expect(barStyle?.backgroundColor).toBe(countdownStyle.color);
  const trackRgb = (trackStyle?.backgroundColor ?? "").slice(0, 7);
  expect(trackRgb.length).toBe(7);
  expect((trackStyle?.backgroundColor ?? "").length).toBe(9);
  expect(trackStyle?.backgroundColor).not.toBe(barStyle?.backgroundColor);
  expect(trackStyle?.opacity).toBe(1);
  expect(barStyle?.cornerRadii).toEqual([999, 999, 999, 999]);
});

test("ringMeterTicks: 60 ticks from one source, clockwise from 12 o'clock, progress heads and amplitude follows AudioLevel", () => {
  const ticks = ringMeterTicks();
  expect(ticks.length).toBe(RING_METER_TICKS);
  expect(RING_METER_TICKS).toBe(60);
  expect(RING_METER_SIZES).toEqual([96, 196]);
  expect(RING_METER_MARK_ALPHA).toBe(1);
  // Angles start at 12 o'clock (-π/2) and run clockwise.
  expect(near(ticks[0].angle, -Math.PI / 2, 1e-9)).toBe(true);
  expect(near(ticks[15].angle, 0, 1e-9)).toBe(true);
  expect(near(ticks[30].angle, Math.PI / 2, 1e-9)).toBe(true);
  expect(near(ticks[45].angle, Math.PI, 1e-9)).toBe(true);
  // Default progress is 0: every tick is pending with zero fill.
  expect(ticks.every((tick) => tick.status === "pending" && tick.fill === 0)).toBe(true);

  // Progress fills ticks in order; the head tick is the only partial one.
  const partial = ringMeterTicks({ count: 4, progress: 0.4 });
  expect(partial.map((tick) => tick.status)).toEqual(["done", "current", "pending", "pending"]);
  expect(partial.map((tick) => near(tick.fill, [1, 0.6, 0, 0][tick.index], 1e-9))).toEqual([true, true, true, true]);
  const full = ringMeterTicks({ count: 5, progress: 1 });
  expect(full.every((tick) => tick.status === "done" && tick.fill === 1)).toBe(true);
  // Out-of-range progress clamps; NaN progress is 0.
  expect(ringMeterTicks({ count: 3, progress: 2 }).every((tick) => tick.status === "done")).toBe(true);
  expect(ringMeterTicks({ count: 3, progress: -1 }).every((tick) => tick.status === "pending")).toBe(true);
  expect(ringMeterTicks({ count: 3, progress: Number.NaN }).every((tick) => tick.status === "pending")).toBe(true);

  // Amplitude comes from AudioLevel.bars with the same state/level/t/still.
  const opts = { count: 12, state: "listening" as const, level: 0.6, t: 0.4 };
  const expected = AudioLevel.bars("listening", { count: 12, level: 0.6, t: 0.4 });
  expect(ringMeterTicks(opts).map((tick) => tick.amplitude)).toEqual(expected);
  const still = ringMeterTicks({ count: 12, state: "listening", still: true });
  expect(still.map((tick) => tick.amplitude)).toEqual(AudioLevel.bars("listening", { count: 12, still: true }));
  // Motion changes the waveform amplitude; the level changes it too.
  expect(ringMeterTicks({ count: 12, state: "speaking", t: 0.7 }).map((tick) => tick.amplitude)).not.toEqual(
    ringMeterTicks({ count: 12, state: "speaking", t: 0 }).map((tick) => tick.amplitude),
  );
  expect(ringMeterTicks({ count: 12, state: "listening", level: 1 }).some((tick, i) => tick.amplitude > still[i].amplitude)).toBe(true);
  // Non-finite count falls back to 60; non-finite t falls back to t = 0.
  expect(ringMeterTicks({ count: Number.NaN }).length).toBe(60);
  expect(ringMeterTicks({ count: 0 }).length).toBe(1);
  expect(ringMeterTicks({ count: 8, t: Number.NaN }).map((tick) => tick.amplitude)).toEqual(
    ringMeterTicks({ count: 8, t: 0 }).map((tick) => tick.amplitude),
  );
});

test("RingMeter: 96/196 sizes, core variants, progressbar accessibility and static frame under reduced motion", async () => {
  const still = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", reducedMotion: true, clock: {} });
  const before = still.workCounts();
  await still.wait(20);
  const after = still.workCounts();
  // Reduced motion draws one deterministic frame for every ring, including the
  // active ring-live row: no rAF loop and no work growth.
  expect(after.ops - before.ops).toBe(0);
  expect(after.commits - before.commits).toBe(0);

  // The two design sizes are 96 and 196; NaN props fall back to 96.
  expect(Math.round(still.layout("id:ring-default")?.width ?? 0)).toBe(96);
  expect(Math.round(still.layout("id:ring-default")?.height ?? 0)).toBe(96);
  expect(Math.round(still.layout("id:ring-large")?.width ?? 0)).toBe(196);
  expect(Math.round(still.layout("id:ring-large")?.height ?? 0)).toBe(196);
  expect(Math.round(still.layout("id:ring-nan")?.width ?? 0)).toBe(96);
  expect(Math.round(still.layout("id:ring-nan")?.height ?? 0)).toBe(96);

  // Every ring is an accessible progressbar with a 0..100 value and text.
  const node = still.accessibility("id:ring-default");
  expect(node?.role).toBe("progressbar");
  expect(node?.label).toBe("Exercise progress");
  expect(node?.value).toBe("42%");
  expect(still.accessibility("id:ring-large")?.value).toBe("70%");
  // A caller-provided valueLabel formats the count core and the accessible
  // value; the count core renders it as tabular text.
  expect(still.accessibility("id:ring-count")?.value).toBe("25 percent");
  expect(still.texts()).toContain("25 percent");
  expect(still.shows("id:ring-count-count")).toBe(true);
  // Icon core overlays the Lucide icon; dot core has no extra overlay view.
  expect(still.shows("id:ring-large-icon")).toBe(true);
  expect(still.shows("id:ring-default-icon")).toBe(false);
  expect(still.shows("id:ring-default-count")).toBe(false);
});

test("RingMeter: signal-backed size and progress re-layout/re-value, and the active rAF loop unmounts cleanly", async () => {
  const app = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  const start = app.layout("id:ring-reactive");
  expect(Math.round(start?.width ?? 0)).toBe(96);
  expect(Math.round(start?.height ?? 0)).toBe(96);
  expect(app.accessibility("id:ring-reactive")?.value).toBe("42%");

  // Signal-backed size toggles 96 -> 196 -> 96 after mount.
  await app.press("id:toggle-ring-size");
  await app.waitUntil(() => Math.round(app.layout("id:ring-reactive")?.width ?? 0) === 196);
  expect(Math.round(app.layout("id:ring-reactive")?.height ?? 0)).toBe(196);
  await app.press("id:toggle-ring-size");
  await app.waitUntil(() => Math.round(app.layout("id:ring-reactive")?.width ?? 0) === 96);
  expect(Math.round(app.layout("id:ring-reactive")?.height ?? 0)).toBe(96);

  // Signal-backed progress updates the accessible value and the count core.
  await app.press("id:ring-advance");
  await app.waitUntil(() => app.accessibility("id:ring-reactive")?.value === "70%");
  expect(app.accessibility("id:ring-reactive")?.value).toBe("70%");
  expect(app.texts()).toContain("70%");

  // Live loop: hide the waveform strip first so its own rAF loop does not
  // confound the work counts; then an active state starts the ring loop.
  await app.press("id:toggle-waveform");
  await app.press("id:toggle-ring-live");
  const clock = app.clock!;
  await clock.runFor(60);
  const ticking = app.workCounts();
  await clock.runFor(60);
  const later = app.workCounts();
  expect(later.ops > ticking.ops).toBe(true);
  // Unmounting the rings stops their frame loop (the confirm countdown keeps
  // ticking at its 100 ms cadence, well below the 60 Hz frame commits).
  await app.press("id:toggle-ring");
  await clock.runFor(40);
  const quiet = app.workCounts();
  await clock.runFor(120);
  const quietLater = app.workCounts();
  expect(quietLater.commits - quiet.commits <= 3).toBe(true);
  expect(app.shows("id:ring-default")).toBe(false);
});
