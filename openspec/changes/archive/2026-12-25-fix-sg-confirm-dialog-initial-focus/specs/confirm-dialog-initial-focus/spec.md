# ConfirmDialog initial focus spec (#33 recorded limitation)

## Requirement: `ConfirmDialog` opens with focus on the safe action (Cancel)
- **WHEN** a `ConfirmDialog` / `AlertDialog` opens (`open` false → true)
- **THEN** the keyboard focus lands on the footer Cancel button once the dialog
  is shown, not on the header Close button; pressing Space then cancels
  (`onCancel` once, `onOpenChange(false)`), and Escape still cancels.
- **WHEN** the dialog is re-opened after closing
- **THEN** the first focus is Cancel again (the move is per open, not only on
  mount).
- **WHEN** the user moves focus elsewhere inside the dialog (Tab)
- **THEN** focus is not stolen back by a later re-render; Tab from Cancel goes
  to the Confirm action, then the header Close, then the body controls.
- **WHEN** the header Close button is pressed
- **THEN** it still reports a cancel (`onCancel` once, `onOpenChange(false)`).

## Requirement: `Dialog` and `Sheet` stay unchanged
- **WHEN** a `Dialog` or `Sheet` opens
- **THEN** its focus behaviour is unchanged (base dialog first control).

## Requirement: pinned by the contract gate
- **WHEN** `scripts/check-kit-contracts.mjs` runs
- **THEN** a probe pins the `ConfirmDialog` initial-focus wiring (footer Cancel
  ref forwarded through `OverlayButton`, open-transition focus effect, base
  dialog still receives focus) and its `--self-test` proves the probe fires
  when the wiring is removed.
