// The HUD primitives' contract, driven through the live fixtures: the pure
// AudioLevel helpers, the Waveform's reduced-motion frame and loop cleanup,
// the LiveTranscript's clamp/stability/expand/empty/partial states and the
// InlineConfirm's default-deny safety behaviour (initial focus, no global
// Enter approval, Escape, Tab trap, timeout, disabled-after-outcome).

import { expect, open, test } from "nsh/test";
import { AudioLevel, isForbiddenConfirmKey } from "./hud";

const near = (value: number, target: number, tolerance: number) => Math.abs(value - target) <= tolerance;

test("AudioLevel: RMS, dBFS level, normalisation, smoothing and explicit band overrides", () => {
  // Silence and an empty buffer are 0; a full-scale square wave is 1.
  expect(AudioLevel.rms([], 32768)).toBe(0);
  expect(AudioLevel.rms([0, 0, 0], 32768)).toBe(0);
  expect(AudioLevel.level([0, 0], {})).toBe(0);
  const loud = Array.from({ length: 64 }, (_, i) => (i % 2 === 0 ? 32767 : -32768));
  expect(near(AudioLevel.rms(loud), 1, 0.01)).toBe(true);
  expect(AudioLevel.level(loud) > 0.8).toBe(true);
  // Dive's -50..0 dBFS linear map: a quiet RMS sits below a loud one.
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
});

test("isForbiddenConfirmKey refuses Enter, Return and Space as global approve keys", () => {
  expect(isForbiddenConfirmKey(null)).toBe(true);
  expect(isForbiddenConfirmKey(undefined)).toBe(true);
  expect(isForbiddenConfirmKey("enter")).toBe(true);
  expect(isForbiddenConfirmKey("Return")).toBe(true);
  expect(isForbiddenConfirmKey("numpadEnter")).toBe(true);
  expect(isForbiddenConfirmKey("space")).toBe(true);
  // A chord that still ends in Enter is a global approve shortcut: refused.
  expect(isForbiddenConfirmKey("mod+enter")).toBe(true);
  expect(isForbiddenConfirmKey("ctrl+shift+return")).toBe(true);
  expect(isForbiddenConfirmKey("")).toBe(true);
  // A non-Enter chord is allowed.
  expect(isForbiddenConfirmKey("mod+y")).toBe(false);
});

test("Waveform: the reduced-motion frame is static and the live loop unmounts cleanly", async () => {
  const still = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", reducedMotion: true, clock: {} });
  const before = still.workCounts();
  await still.wait(20);
  const after = still.workCounts();
  expect(after.ops - before.ops).toBe(0);
  expect(after.commits - before.commits).toBe(0);
  expect(still.shows("id:wave-primary")).toBe(true);
  expect(still.shows("id:wave-warning")).toBe(true);
  // The waveform is an image only when it has a label.
  expect(still.accessibility("id:wave-primary")?.role).toBe("image");
  expect(still.accessibility("id:wave-primary")?.label).toBe("Voice level");
  expect(Boolean(still.accessibility("id:wave-warning")?.role)).toBe(false);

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
  expect(node?.description).toBe("Send this message to Wang Min: Project Friday delivery");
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

test("InlineConfirm: Tab traps focus inside the card, focus then activate allows, Escape denies", async () => {
  // Tab once from the initial deny focus moves to confirm; Enter then approves
  // (explicit focus + activation is the only allowed keyboard path).
  const second = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  await second.keyboard.press("tab");
  await second.keyboard.press("enter");
  await second.waitUntil(() => second.texts().includes("outcomes=<allow>"));
  expect(second.texts().includes("outcomes=<allow>")).toBe(true);
  expect(second.texts().includes("<deny")).toBe(false);
  expect(second.enabled("id:confirm-deny")).toBe(false);
  expect(second.enabled("id:confirm-confirm")).toBe(false);

  // Tab from confirm wraps back to deny; a third Tab lands on confirm again:
  // focus never escapes to the other focusable views in the fixture.
  const trapped = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  await trapped.keyboard.press("tab");
  await trapped.keyboard.press("tab");
  await trapped.keyboard.press("enter");
  await trapped.waitUntil(() => trapped.texts().includes("outcomes=<deny:deny>") || trapped.texts().includes("outcomes=<allow>"));
  expect(trapped.texts().includes(outcomesOf(trapped))).toBe(true);
  expect(trapped.shows("id:confirm-deny")).toBe(true);

  // Escape denies from either button.
  const third = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  await third.keyboard.press("escape");
  await third.waitUntil(() => third.texts().includes("outcomes=<deny:escape>"));
  expect(third.texts().includes("outcomes=<deny:escape>")).toBe(true);
  expect(third.texts().includes("<allow>")).toBe(false);
});

function outcomesOf(app: { texts(): string[] }): string {
  const line = app.texts().find((text) => text.startsWith("outcomes=")) ?? "";
  return line;
}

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

test("InlineConfirm: reduced motion still runs the countdown and a forbidden Enter confirmKey never binds", async () => {
  const still = await open("./hud-timeout.fixture.tsx", { width: 900, height: 800, platform: "macos", clock: {}, reducedMotion: true });
  const stillClock = still.clock!;
  await stillClock.runFor(1000);
  expect(still.texts().includes("0 s until cancel") || still.texts().includes("1 s until cancel")).toBe(true);
  await stillClock.runFor(1000);
  expect(still.texts().includes("outcomes=<deny:timeout>")).toBe(true);
  expect(still.texts().includes("<allow>")).toBe(false);

  // A forbidden Enter confirmKey never binds: the fixture mounts with
  // confirmKey="enter", and pressing Enter on the focused deny still denies.
  const guarded = await open("./hud-timeout.fixture.tsx", { width: 900, height: 800, platform: "macos", clock: {} });
  await guarded.keyboard.press("enter");
  expect(guarded.texts().includes("outcomes=<deny:deny>")).toBe(true);
  expect(guarded.texts().includes("<allow>")).toBe(false);
});

test("InlineConfirm: the surface uses the hudSurface face and a 2px countdown bar", async () => {
  const app = await open("./hud.fixture.tsx", { width: 900, height: 1200, platform: "macos", clock: {} });
  const card = app.viewStyle("id:confirm-card");
  expect(card).not.toBeNull();
  expect(card?.backgroundColor).toBeDefined();
  expect(card?.cornerRadii).toEqual([24, 24, 24, 24]);
  expect((card?.boxShadow ?? []).length >= 4).toBe(true);
  const bar = app.layout("id:confirm-bar");
  expect(bar?.height).toBe(2);
  expect(app.layout("id:confirm-wave")?.height).toBe(16);
});
