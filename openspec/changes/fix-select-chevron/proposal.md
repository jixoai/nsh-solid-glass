# Change: Select uses a chevron, not a three-prong arrow

## Why
The owner reports that Solid Glass Select triggers show a three-prong arrow instead of the
upstream-style single chevron.

## What Changes
- Replace the `arrow-down` icon in the Solid Glass `Select` trigger with the Lucide chevron
  (`chevron-down`, rotated while open) so every Select/Combobox picker shares the standard
  non-pronged caret; keep the rotation motion and sizing.
- Add a contract check (and self-test) that the Select trigger uses `chevron-down`; verify the
  preview and kit Selects visually.

## Impact
- Visual/icon only; no API or theme change. Ships with `sg-v1.7.0`.
