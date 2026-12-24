# Change: Solid Glass `ModelSelector` popup slots and controlled open

Additive public surface on top of `sg-v2.5.0`: `ModelSelector` (`src/sg/kit/ai.tsx`)
gains controlled open (`open`/`onOpenChange`), popup content slots
(`slots: { header?, empty?, note?, footer? }`) and a `renderOption` row-content
seam. The change is additive; no existing prop, default, look, testID, keymap
binding or contract changes. Merged via PR #154 and released in `sg-v2.6.0`.

## Why

The first consumer's AI-elements migration (Slice C "ModelSelector slots") needs
a session-vs-tenant model picker: a read-only scope comparison, a reset action,
per-model facts and a provider logo, a registry note / empty / error line, a
surface-switch confirmation and a host-owned open state. `ModelSelector` as
shipped in `sg-v2.5.0` owns its open signal and draws fixed row content
(icon/title/detail/check), so the host could not express any of those without
forking the component. This change opens the popup and its rows to the host while
the kit keeps the trigger, roving keyboard model, disabled rule and selected
state contract.

## What changes

- **Controlled open (`src/sg/kit/ai.tsx` `ModelSelectorProps`):** additive
  `open?: boolean` and `onOpenChange?: (open: boolean) => void`. Omit both to let
  the selector own its open state (unchanged). When `open` is passed, the popup
  follows it (`open()` reads `props.open ?? internalOpen()`); the shared
  `setOpen(next)` writes `internalOpen` only when uncontrolled and always calls
  `onOpenChange?.(next)`. Choosing a model, Escape, an outside press and a
  trigger press all close through `setOpen(false)` so a controlled host hears
  `onOpenChange(false)` once. A controlled `open` turning false clears the
  roving/focus state. The roving keymap effects are gated on the effective
  `open()`.
- **Popup slots (`ModelSelectorSlots`, exported type):** `header?: JSX.Element`
  above the model section, `empty?: JSX.Element` shown in place of the rows when
  `models` is empty, `note?: JSX.Element` between the model list and the effort
  row (above the effort row), and `footer?: JSX.Element` below the effort row.
  Each slot is read through a `computed` memo (`headerSlot`/`emptySlot`/
  `noteSlot`/`footerSlot`) so a host can swap a slot while the selector is
  mounted.
- **`renderOption` (`ModelSelectorOptionState`, exported type):**
  `renderOption?: (option: ModelOption, state: ModelSelectorOptionState) => JSX.Element`
  replaces only the row's inner content inside the kit's roving row. The row
  keeps `role="menuitem"`, the `-model-<id>` testID, `focusable={!entry.disabled}`,
  `disabled`, `accessibilityState={{ selected, disabled }}`, the hover/active/focus
  styles, the selected glass pane, the press handler and the 0.55 disabled fade.
  `state` is `{ selected: () => boolean; active: () => boolean; disabled: boolean }`:
  `selected` and `active` are reactive accessors, so reading them inside the
  returned JSX keeps the host's content live across a selection change (no stale
  capture); `disabled` is the static option flag. The default row content moves
  into `ModelOptionContent` and stays the fallback when `renderOption` is absent
  (never removed). `renderOption` is chosen inside an `If when={Boolean(props.renderOption)}`
  so the default and custom content are not both mounted.
- **Defaults unchanged:** same 26 pt trigger (compact maxWidth 110/170, effort
  label, chevron), `popupStyle={{ width: 268 }}`, default English copy
  ("Model", "Effort"), the same rows, keymap roving (ArrowDown/Up/Home/End skip
  disabled, Enter/Space choose, Escape closes back to the trigger) and the same
  testIDs (`-model-<id>`, `-effort-<name>`). `check-ai-parity.mjs` stays at 112
  probes; no theme token, motion constant or literal hex.
- **Preview:** `ai` entry `ModelSelector` (covers `ModelSelector`) gains variants
  `default` (behavior unchanged), `slots` (controlled open; header scope row,
  registry note, footer facts + a Reset action, each localized) and `custom`
  (`renderOption` row content reading the reactive `state.selected()`/`detail`).
  New `catalog.variant.slots`/`catalog.variant.custom` and
  `catalog.spec.ai.modelScope`/`modelRegistryNote`/`modelFooterFacts`/`modelReset`/
  `modelCurrent`/`modelSelectedTag` en + zh-CN keys.
- **Tests:** `src/sg/kit/model-selector-slots.fixture.tsx` +
  `src/sg/kit/model-selector-slots.test.tsx` (6 live tests): controlled open
  (external open/close, choose/Escape/trigger/outside press report
  `onOpenChange(false)`, effort row under controlled open); slots render in order
  (header above rows, note between rows and effort, footer below effort), the
  note hides reactively and the footer follows a live model pick; `renderOption`
  draws host content while the row keeps menuitem/testID/accessibility, press and
  keyboard Enter choose, and switching A→B (and back while open) updates the
  custom selected suffix with no stale capture; disabled rows are skipped by
  arrow/Home/End roving and refuse press; the effort radio still works with
  `renderOption`; an empty registry shows `slots.empty` with no rows or effort
  radios. `src/preview/panel.test.tsx` gains one live panel test driving the
  `slots` and `custom` variants in the real app.
- **Contract gate (`scripts/check-kit-contracts.mjs`):** additive ModelSelector
  probes for the controlled open props/handler/internal write guard/choose
  close, the four slot fields and their computed accessors + empty condition,
  `renderOption` accessors/state/default fallback/row role+testID and the frozen
  defaults (trigger maxWidth, default labels, popup width, no hex); 19 new
  self-test negative cases, 297 → 316 self-checks.

## Limitations

- The host keeps its own picker until it evaluates this change; no lock-in or
  surface-switch confirm flow is built into the kit — a host expresses a confirm
  by closing via its own `onOpenChange(false)` and opening a `Dialog`/`ConfirmDialog`.
- `ModelSelector`'s effort row stays a fixed radio row (`efforts`/`effort`/
  `onEffortChange`); the slots wrap it, they do not replace it.
- The trigger itself is not replaceable (`trigger` is not a prop); this change
  stays to the ask (slots `header`/`empty`/`note`/`footer`, `renderOption`,
  controlled open).
- `state.selected()`/`state.active()` are functions; a host that stores them into
  a plain boolean once (`const on = state.selected`) freezes the first read — the
  contract is to call them inside the returned JSX.
- No permission/disabled trick beyond `ModelOption.disabled`; no provider logo is
  built in (`renderOption` lets the host draw it).
- The Preview's controlled-open `slots` variant shows its copy note; opening the
  popup requires a press, as in the panel test.

## Verification

- `nsh check`, `nsh test .` (full; new suite 607 tests in 66 files), `nsh build`
  on nsh 0.11.0 (`02c8f4f`).
- `node scripts/check-kit-contracts.mjs` (+ `--self-test`, 316),
  `check-kit-coverage.mjs` (275 components / 135 entries / 36 modules),
  `check-ai-parity.mjs` (112), `check-i18n.mjs`, `check-corners.mjs`,
  `check-contrast.mjs`, `check-motion.mjs`, `check-icon.mjs`, `check-version.mjs`
  (still `sg-v2.5.0`), `check-neutrality.mjs`, `check-upstream-pin.mjs --local`,
  `lint-solid-glass.mjs --root .`, `gen-icon-data.mjs --check`, `git diff --check`.
