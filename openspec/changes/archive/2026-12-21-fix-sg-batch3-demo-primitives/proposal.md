# Change: Batch 3 demo primitive replacement and Kit evidence (#33, #32)

## Why

Issue #33 Batch 3 (and #32) still lists:
- remaining demo pages hand-drawing controls with `View role="button"` instead
  of using Solid Glass kit primitives where an equivalent exists;
- Kit page full scroll-set screenshot evidence (only top/display/navigation/
  overlays/1280/420 were captured in round 2);
- `AGENTS.md` still says the shells show "Solid Glass v1.9.0" (stale).

## What Changes

- Replace hand-drawn interactive controls in demo pages with the Solid Glass
  kit primitives where an honest equivalent exists (e.g. `IconButton` for
  icon-only close/more actions in showcase Store/Downloads, `ToggleGroup`/
  `Tabs`/`Button` where the anatomy demo is not the point), keeping tests,
  copy, geometry and intended anatomy demos (e.g. where a page explicitly
  demonstrates the raw host view) intact. For each remaining `role="button"`
  write the reason in the change tasks (anatomy demo vs replaced).
- Add or update headless tests pinning the replacements (texts/accessibility
  names/layout geometry unchanged).
- Capture the remaining Kit page sections (Forms, Navigation, Overlays, lower
  scroll set, 1440 light/dark + 420) into `.agents/reports/2026-12-21-batch3/`
  (gitignored evidence), clean up the dev server and browser.
- Fix the stale `AGENTS.md` version sentence to `sg-v1.11.0` (or current
  version file value).

## Impact

Demo pages + evidence + docs; no public API change.
