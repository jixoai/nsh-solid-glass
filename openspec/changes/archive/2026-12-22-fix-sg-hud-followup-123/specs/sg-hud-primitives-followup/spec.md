# SG HUD follow-up 123 spec

## ADDED Requirements

### Requirement: Waveform sizing follows signal-backed props

`Waveform` SHALL read `width` and `height` reactively in its root style so a
signal-backed size re-lays out after mount, keeping the non-finite fallback
box.

#### Scenario: A signal-backed width/height re-layouts

- **GIVEN** a mounted `Waveform` whose `width`/`height` come from signals and
  start at 100 × 40
- **WHEN** a parent press changes them to 200 × 80 and then back to 100 × 40
- **THEN** the measured layout follows both changes, and NaN/Infinity values
  still resolve to the documented 94 × 28 default instead of a blank canvas
- **AND** `scripts/check-kit-contracts.mjs` rejects a constant captured at
  setup or a root style that reads the captured constants

### Requirement: HUD contrast prose matches the measured gate

The HUD countdown and waveform contrast statements SHALL state the measured
ranges, not a wider range than the gate produces.

#### Scenario: Countdown and waveform ranges stay exact

- **GIVEN** the light/dark themes and the black/white desktop endpoints
- **WHEN** `scripts/check-contrast.mjs` measures the InlineConfirm countdown
  fill against its 15% warning-ink track
- **THEN** the published range is 6.80–8.88:1 (the 6.80 floor is dark over a
  white desktop), and the document, lock and source comment say so
- **AND** the Waveform `success`/`destructive`/`warning` marks are measured on
  `hud-fill` (dark/white: 6.38:1, 4.78:1, 6.43:1; all ≥3:1) instead of a
  "every mark ≥ 6.4:1" claim

### Requirement: confirmKey helpers cannot special-case a forbidden key

The contract gate SHALL shape-check the helper bodies, not only the bind site.

#### Scenario: A helper-internal space bypass fails

- **GIVEN** `check-kit-contracts.mjs`
- **WHEN** `confirmKeystroke` adds a `space` branch or returns anything other
  than the guard/validation `null`s and `raw`, or `isForbiddenConfirmKey`
  special-cases a forbidden key
- **THEN** the gate exits non-zero, and its self-test proves the mutation
  fails while the real helpers pass
- **AND** the InlineConfirm bind site still requires exactly one
  `confirmKeystroke(props.confirmKey)` read and one
  `keymap.bind(key, () => finish("confirm"))`

### Requirement: The warning dot halo is documented as decorative

The InlineConfirm header dot and halo SHALL be decorative, inaccessible as
semantics, and documented with their measured contrast.

#### Scenario: Dot and halo remain ornament

- **GIVEN** the default InlineConfirm card
- **WHEN** the HUD test and contrast gate inspect the 6 pt warning dot
- **THEN** the dot exists visually but has no role/label in the accessibility
  tree (title and countdown warning ink carry the state)
- **AND** the gate records dot-to-halo at 2.63:1 in light (2.58:1 over a black
  desktop) and 4.75–6.14:1 in dark without applying a 3:1 mark gate, while
  the dot itself clears 3:1 on `hud-fill` in both schemes
