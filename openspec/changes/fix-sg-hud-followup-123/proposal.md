# Change: HUD follow-up 123 — reactive Waveform sizing, exact contrast claims, decorative dot

## Why

The independent round-4 review of merged PR #117 (issue #123) found two
non-blocking P2 residuals plus two P3 hardening items:

- **P2-1** `Waveform` lost `width`/`height` reactivity in the round-3 NaN
  guard: the values were computed once in the component body and captured in
  the root style, so `width = signal(100)` toggled to 200 read 200 in the
  parent while the mounted box stayed 100 × 40. Prior to round 3 the box
  followed the signal.
- **P2-2** HUD contrast prose overstated the measurements: the countdown
  fill/track range claimed 7.98–8.88:1 across every scheme and endpoint, but
  dark over a white desktop measures 6.80:1 (still ≥3:1); the lock/design
  claim "every mark ≥ 6.4:1 over black/white" is false for the dark/white
  waveform `success` (6.38:1) and `destructive` (4.78:1) marks (all ≥3:1).
- **P3-1** `check-kit-contracts` shape-checked the `confirmKeystroke` bind
  site but not the helper's own body, so a `space` special case inside the
  helper could approve consent while every existing probe passed.
- **P3-2** the InlineConfirm 6 pt warning dot's 16% halo measures 2.63:1
  dot-to-halo in light and was neither measured nor documented as decorative.

## What Changes

- **Reactive waveform sizing:** `Waveform` reads `width`/`height` through
  `frameWidth()`/`frameHeight()` accessors inside the root style binding,
  keeping the `Number.isFinite` fallback (94 × 28). Other numeric/state props
  stay read inside `draw` (Canvas re-runs it when the signals it reads change)
  or the animation effect. `check-kit-contracts` pins the accessor shape;
  `hud.fixture.tsx` and `hud.test.tsx` add a signal-backed 100 × 40 →
  200 × 80 → 100 × 40 regression driven by a real parent press.
- **Honest contrast claims:** the countdown fill/track prose becomes
  6.80–8.88:1 (the 6.80 floor is dark over a white desktop), and the
  "every mark ≥ 6.4:1" claims record the actual dark/white values
  (warning 6.43:1, success 6.38:1, destructive 4.78:1, all ≥3:1) in
  `AGENTS.md`, `INTEGRATION.md`, `design.md`, the theme lock and the HUD
  source comment. `check-contrast` adds `HUD success waveform`,
  `HUD destructive waveform` and `HUD warning dot` mark rows plus a recorded
  (non-gated) decorative halo row; self-tests pin the new rows.
- **Helper-internal confirmKey gate:** `check-kit-contracts` now shape-checks
  both `confirmKeystroke` (guard first; exactly three returns `null`/`null`/
  `raw`; normalisation and regex validation present; no forbidden-key
  literal/regex branch) and `isForbiddenConfirmKey` (absent-key special case,
  then only `FORBIDDEN_CONFIRM_KEYS.has(raw) || ...has(plain)`; no
  forbidden-key special case). New self-tests prove `space` mutations inside
  either helper fail.
- **Decorative warning dot:** the dot and its halo are marked
  `accessibilityElementsHidden` / `importantForAccessibility="no-hide-descendants"`,
  documented as decorative (dot-to-halo 2.63:1 light, 2.58:1 over black;
  4.75–6.14:1 dark) in `design.md` and `INTEGRATION.md`, and the hud test
  asserts the dot exists visually but is absent from the accessibility tree;
  the gate records the halo ratio without a 3:1 mark gate.

## Impact

- Affects `src/sg/kit/hud.tsx`, `src/sg/kit/hud.fixture.tsx`,
  `src/sg/kit/hud.test.tsx`, `scripts/check-contrast.mjs`,
  `scripts/check-kit-contracts.mjs`, the HUD docs/lock and the README test
  count. No public API change, no theme token change, no runtime-pin or
  release-version change.
- No merge, tag or unrelated branch/file changes in this change.
