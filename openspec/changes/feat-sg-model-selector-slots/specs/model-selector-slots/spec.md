# ModelSelector slots and controlled open spec

Additive on `sg-v2.5.0`. No existing prop, default, look, testID or keyboard
binding changes.

## ADDED Requirements

### Requirement: Controlled open

`ModelSelector` SHALL accept `open?: boolean` and
`onOpenChange?: (open: boolean) => void`.

#### Scenario: Uncontrolled is unchanged

- **GIVEN** a `ModelSelector` with neither `open` nor `onOpenChange`
- **WHEN** the user opens and closes it as before
- **THEN** the selector owns its open state exactly as in `sg-v2.5.0`.

#### Scenario: Controlled open follows the host

- **GIVEN** a `ModelSelector` with `open` bound to a host signal and `onOpenChange`
  writing that signal
- **WHEN** the host sets `open` true (e.g. an external action), then the user
  chooses a row, presses Escape, presses the trigger, or presses a control
  outside the popup
- **THEN** the popup follows the host's `open`; choose, Escape, the trigger press
  and the outside press each report `onOpenChange(false)` once, and the host's own
  `open.set(true)` never reports back as a kit change. A controlled `open` turning
  false clears the roving `active` target and the `inside` flag. The roving
  keymap effects are gated on the effective `open()` (`props.open ?? internalOpen()`).

### Requirement: Popup content slots

`ModelSelector` SHALL accept `slots?: ModelSelectorSlots` with
`header?`, `empty?`, `note?` and `footer?` JSX elements.

#### Scenario: Slot placement and reactivity

- **GIVEN** a `ModelSelector` with all four slots set, opened
- **WHEN** the popup renders
- **THEN** `header` is above the model section; `note` is between the model list
  and the effort row; `footer` is below the effort row. Each slot is read through
  a `computed` memo, so hiding a slot (a reactive `If` inside it) or changing a
  slot's content updates the popup without closing it. The default model rows and
  effort radios keep their place and testIDs.

#### Scenario: Empty registry

- **GIVEN** a `ModelSelector` with `models={[]}` and a `slots.empty` element
- **WHEN** the popup opens
- **THEN** the empty slot renders in place of the model rows, and no
  `role="menuitem"` rows or `role="radio"` effort pills render. Without
  `slots.empty` the popup renders no rows (as before).

### Requirement: renderOption row content

`ModelSelector` SHALL accept
`renderOption?: (option: ModelOption, state: ModelSelectorOptionState) => JSX.Element`
where `ModelSelectorOptionState` is
`{ selected: () => boolean; active: () => boolean; disabled: boolean }`.

#### Scenario: Host content inside the kit row

- **GIVEN** a `ModelSelector` with `renderOption` drawing its own content
- **WHEN** the popup renders
- **THEN** each row's inner content is the callback's result inside the kit's
  roving row, and the default `ModelOptionContent` (icon, title, detail, check)
  is not rendered. The row keeps `role="menuitem"`, the `-model-<id>` testID,
  `focusable={!entry.disabled}`, `disabled`, its `accessibilityState` and its
  hover/active/focus/selected styling and press handler. Without `renderOption`
  the default content renders unchanged.

#### Scenario: Reactive selected/active state

- **GIVEN** a `renderOption` that reads `state.selected()` and `state.active()`
  inside its JSX
- **WHEN** the chosen model changes (by press, keyboard Enter, or an external
  host write while the popup is open)
- **THEN** the custom row content updates to the new selected row and clears the
  previous one — no stale capture. `disabled` is the static option flag.

#### Scenario: Disabled rows and keyboard still work

- **GIVEN** a `ModelSelector` with `renderOption` and a disabled option
- **WHEN** the user presses a disabled row, or roves with ArrowDown/Up/Home/End
  and Enter/Space
- **THEN** the disabled row refuses the press, arrow/Home/End roving skips it,
  Enter/Space chooses the roved enabled row once and closes (reporting
  `onOpenChange(false)` when controlled), and the effort radios still work.

### Requirement: Preview, tests and gates

- **WHEN** the Preview `ai` entry `ModelSelector` is browsed
- **THEN** variants `default`, `slots` (controlled open; header/note/footer with a
  Reset action) and `custom` (`renderOption` row content) render live localized
  specimens with en/zh-CN copy keys (`catalog.variant.slots`/`custom`,
  `catalog.spec.ai.modelScope`/`modelRegistryNote`/`modelFooterFacts`/`modelReset`/
  `modelCurrent`/`modelSelectedTag`).
- **WHEN** the live tests run
- **THEN** `model-selector-slots.test.tsx` (5 tests) and the panel's ModelSelector
  test cover controlled open, slot placement/reactivity, `renderOption` content
  and reactivity, disabled roving, effort keys and the empty slot.
- **WHEN** the contract gate runs
- **THEN** the ModelSelector probes pin the additive props, slot accessors,
  `renderOption` contract, frozen defaults and no literal hex, with 19 new
  self-test negatives (297 → 316 self-checks).
- **WHEN** the gates run with nsh 0.11.0 (`02c8f4f`)
- **THEN** `nsh check`, `nsh test .` (606 tests in 66 files), `nsh build`, every
  `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass.mjs --root .`,
  `gen-icon-data.mjs --check`, `check-upstream-pin.mjs --local` and
  `git diff --check` pass; `SG_VERSION`, `nsh.json` and the `sg-v2.5.0` pin stay
  unchanged.
