# Change: Center Dialog and harmonize actions/footer sizing with upstream

## Why
The owner reports the Dialog opens at the top-left of the page instead of centered, and the
dialog actions vs footer controls have mismatched sizes/spacing versus the upstream Solid Glass
style.

## What Changes
- Fix Dialog/ConfirmDialog/AlertDialog placement so the modal is centered in its viewport/overlay
  (both classic and preview/floating contexts), verifying the popup layer's alignment and scrim.
- Align the dialog footer/actions sizing and spacing to the upstream Solid Glass recipe (shared
  button sizes, consistent gap/padding and row alignment; no mixed sizes). Use one footer row
  helper across Dialog variants.
- Add headless geometry tests asserting the dialog frame is centered and the action row is
  aligned/sized consistently; add a contract check if a recipe is pinned; visual acceptance.

## Impact
- Dialog layout/style fix; no theme token change. Ships with `sg-v1.7.0`.
