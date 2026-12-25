# Change: ConfirmDialog initial focus on the safe action (Cancel), not the header Close

Merged via PR #158 and released in `sg-v2.9.1`.

Fix on top of `sg-v2.9.0` for the #33 recorded limitation: since `sg-v2.3.0`
the `ConfirmDialog` / `AlertDialog` modal handed its first keyboard focus to the
header Close button (the base dialog's first control), so one Space press
dismissed instead of choosing, while the destructive Confirm sat two Tabs away.
The safe default-deny action for a confirmation is Cancel (`keep it`), and this
change makes the dialog open with focus on Cancel while keeping the existing
Escape / Close / focus-return behaviour. `Dialog` and `Sheet` are unchanged.

## Why

`ConfirmDialog` is the kit's in-app glass confirmation for destructive or
irreversible actions. An alert dialog's safe default is to refuse; the header
Close button shares the "dismiss" outcome but is visually tiny and unnamed
beyond `closeLabel`, and the footer's Cancel is the explicit refusal the user
expects to sit on. Today the browser-verified a11y test
(`src/sg/kit/overlay-a11y.test.tsx`, "ConfirmDialog: alertdialog role, focus
enters, Escape cancels, Space confirms from the keyboard") documents the first
focus as the header Close, Tab twice to reach Confirm. That limitation was
recorded in the `sg-v2.3.0` migration notes ("`ConfirmDialog` initial focus is
the header Close button") and is still open in #33.

## Measured nsh 0.11.0 behaviour (`02c8f4f`)

Probed headless on the pinned runtime with a disposable fixture (removed before
commit):

- `nsh/base` `Button` accepts a `ref` callback and the received `ViewRef` has
  `focus()` (`ViewRef.focus`: focuses a view that takes presses where Tab stops
  at it). A `queueMicrotask` after the dialog opens can focus the footer
  Cancel/Confirm button from a `ref` callback; pressing Space right after
  activates that button.
- The base `Dialog` still runs its own open focus (first control = the header
  Close button) unless `autoFocus` is false; the fix moves focus after it opens.

## What changes

- **`src/sg/kit/overlays.tsx`:** `ConfirmDialog` opens with keyboard focus on its
  footer Cancel action (default-deny) instead of the header Close button. The
  footer Cancel is reachable from a new ref on `OverlayButton`
  (`ref?: (node: ViewRef | null) => void`, forwarded to the base `Button`); a
  focus effect keyed on the open transition focuses Cancel (a microtask after
  `open` turns true, and only while the dialog is open and before the user has
  moved focus itself — focus is not stolen again on later re-renders). Escape,
  the header Close, the backdrop and Cancel all keep reporting a cancel and
  calling `onCancel` once; Confirm still calls `onConfirm`; focus returns to
  the trigger through the base dialog. `ConfirmDialog` keeps its prop set
  unchanged (no new public prop); `Dialog`, `Sheet` and `AlertDialog` (the
  same component) list unchanged.
- **Preview/tests:** the `overlay-a11y` ConfirmDialog live test is updated to
  the new first stop (open → focus Cancel → Space cancels; reopen → Tab once →
  Confirm → Space confirms; Escape still cancels); add a regression test that a
  re-open moves focus back to Cancel and that the header Close still cancels.
  The Preview `Dialog` specimen (`Dialog`, not `ConfirmDialog`) is untouched.
- **Docs:** `INTEGRATION.md` next-release migration note, `AGENTS.md` kit
  bullet (the `sg-v2.3.0` historical limitation is frozen and is NOT rewritten
  — the new note records that it is fixed), #33 comment at release time.
- **Contract gate:** a `check-kit-contracts.mjs` probe pins `ConfirmDialog`'s
  initial focus on Cancel (ref + focus effect; no `autoFocus={false}` bypass
  that would leave the dialog with no focus) with its self-test negatives.

## Limits

- The initial-focus move is desktop/web keyboard behaviour (Tab/Space focus
  stops); touch and screen-reader users keep the same roles/labels. The nsh
  base `Dialog` still owns the focus trap and the focus return; the fix only
  moves the first stop from the header Close to the footer Cancel.
- Platform verification: headless nsh 0.11.0 `nsh test` on macOS platform
  (`platform: "macos"`) as for the rest of the overlay a11y suite; the native
  macOS host press path is not re-captured here.
