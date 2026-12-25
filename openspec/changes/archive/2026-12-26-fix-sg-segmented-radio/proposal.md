# Change: Segmented exposes real radio semantics (issue #33 recorded limitation)

Fixes the `sg-v2.3.0` recorded #33 limitation "`Segmented` exposes `tablist`/`tab`
roles, not radio" on top of `sg-v2.9.3`. Additive/behaviour-only on the inside:
`Segmented` keeps the same props (`items`, `value`, `onChange`,
`accessibilityLabel`, `testID`, `style`) and the same glass well + clear-glass
selected pane styling (unchanged on desktop/web/mobile; TUI draws the base radio
marker), but its parts now come from `nsh/base` `RadioGroup`/`Radio`
(`role="radiogroup"` + `role="radio"` per segment with `checked` state) instead
of `Tabs` (`tablist`/`tab` + `selected`). Keyboard follows the base RadioGroup
contract: Tab enters the group once at the checked segment (else the first
enabled one), Left/Right move the focus and check the segment (wrapping, skipping
disabled), Space checks the focused segment. A disabled segment refuses presses;
`accessibilityLabel` names the group; each segment is named by its label. Merged via PR #161 and released in `sg-v2.9.4`.

## Why

`Segmented` is a single-choice filter/range control, not a view switcher.
Since `sg-v1.x` it was implemented as `Segmented(props) => Tabs(variant="pill")`,
so screen readers announced a tab list with "selected" tabs while the control
has no panels — a mismatch recorded at `sg-v2.3.0` (`Segmented` exposes
`tablist`/`tab` roles, not radio). The runtime (`nsh/base` 0.11.0) already
provides `RadioGroup`/`Radio` with the WAI-ARIA radio-group keyboard contract,
so the kit can express the real semantics while keeping the same glass styling
(unchanged on desktop/web/mobile; TUI draws the base radio marker).

## Measured base behaviour (nsh 0.11.0, headless)

`RadioGroup` (from `.nsh/types/nsh/base.d.ts` 0.11.0): one Tab stop at the
checked radio (else the first non-disabled); with `axis="horizontal"` Left/Right
move focus to previous/next radio, wrap around ends, skip disabled, and the
newly focused radio requests `onChange({ checked: true })`; Space checks the
focused radio (base `RadioGroup` keys are Left/Right only — no Home/End, unlike
the previous `Tabs`-backed `Segmented`). Each `Radio` is `role="radio"` with
checked state, owns presses and disabled.

## What changes

- **`src/sg/kit/navigation.tsx`:** `Segmented` renders one `RadioGroup`
  (`axis="horizontal"`, `accessibilityLabel`, `testID` on the root) styled as
  the same 12 pt glass well (`...corners(12), ...well(), padding 3, gap 2`),
  containing one `Radio` per `NavItem` styled as the 30 pt segment row
  (`...corners(concentric(12, 3))`, height 30, `paddingHorizontal` 12, gap 6,
  13 pt label 450/600, muted/foreground ink, optional icon + count), with the
  clear-glass selected pane (`...selected()`) shown on the checked segment and
  0.45 opacity on disabled segments. `Tab`/`Tabs`/`FluidHighlight` are unchanged.
  The root is exposed as `radiogroup` named by `accessibilityLabel` (aria
  orientation horizontal); segments are `radio` with checked + disabled state,
  named by their label; no tablist/tab roles remain on `Segmented`.
  `testID` stays on the outer wrapper (`<testID>`), as before.
- **Tests:** `overlay-a11y.test.tsx` `Accordion, Collapsible, Tabs, Segmented
  and Pagination` test updated: Segmented asserts `radiogroup` role on the named
  group, `radio` role + `checked` for the chosen segment, Left/Right arrows
  move and check (wrap, disabled skip), a press checks a segment and the
  disabled one refuses. Space check is the base `RadioGroup` contract (verified
  in review probes; a checked focused radio reports nothing on Space, so the
  headless live test pins roles/checked/disabled/Left/Right wrap + disabled
  skip/press); Preview `Segmented` specimen unchanged visually. Keyboard fixture
  (`src/sg/controls-keyboard.fixture.tsx`) style checks unaffected.
  `panel.test.tsx` Segmented disabled test continues to pass (still disables
  every segment through the real `Radio` disabled state).
- **Contract gate:** rule (q) in `scripts/check-kit-contracts.mjs` pins
  `Segmented` uses `RadioGroup`/`Radio` and not `Tabs`/`BaseTabs` (18 probes + 8
  look needles + 16 self-test negatives; a comment containing `Tab`/`Tabs` no
  longer trips the scan).
- **Docs:** `AGENTS.md` current-tree navigation/overlay wording; `INTEGRATION.md`
  next-release migration note; the frozen `sg-v2.3.0` note stays verbatim.
- **OpenSpec:** this change's proposal/spec/tasks; archive at release.

No theme token, motion token, runtime pin, `SG_VERSION` or `nsh.json` change.

## Limits

- Visual look is unchanged on desktop/web/mobile; the selected-pane slide
  (spring) of `Tabs` is replaced by the Radio's checked state revealing the pane
  per segment (the base Radio has no indicator travel). On TUI a base `Radio`
  prepends its `[●]`/`[ ]` marker and a space before the segment label (TUI is a
  documented-only platform target). Motion still uses `MOTION.base` ease for
  colour/opacity changes only.
- Keyboard: the base RadioGroup is the authority for arrows/Space (Left/Right
  only — no Home/End, which the previous Tabs-backed `Segmented` roved); a
  segment press checks it (onChange with id).
