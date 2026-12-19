# Change: Solid Glass v1.4.0 public API additions

## Why

Consumer apps using the shared layer need a complete desktop adoption surface: icon names their navigation uses,
WCAG AA semantic colours in both themes, and NativeShell options for multi-column workspaces, settings sections
and persisted appearance.

## What Changes

- **Icons (issue #43):** add 26 Lucide 1.61.0 icon names (aliases materialized from `lucide-static@1.61.0`) to
  `src/sg/lucide.ts`; add `scripts/gen-lucide.mjs` (pinned tarball SHA-256, `--write`, `--check`, `--stdout`,
  `--package`) and the `Icon.test.tsx` membership/render tests. 115 → 141 entries.
- **Accessible tone ink (issue #53):** add `toneToken()`/`toneInk()` in `src/sg/materials.ts`
  (`color-mix(in oklab, tone 40%, foreground 60%)`); route Badge success/warning/destructive text/dot/icon,
  destructive Button/IconButton states, and audited tone marks (Chip, Dot, menu, toast, alert, form errors, AI
  status marks, solid destructive footer action) through it; add `scripts/check-contrast.mjs` (WCAG AA across
  light/dark × background/card/panel, 9 self-test probes, CI wired).
- **NativeShell workspace (issue #55):** add `contentMode: "scroll" | "fill"`, optional `secondaryNav`
  (`SecondaryNavItem`, `NativeShellSecondaryNav`), `onAppearanceChange` on both layouts, `PageStack` `fill`, fill
  content geometry, tests/fixtures, and `INTEGRATION.md` window/transparent/controlsOffset + consumer example.

## Impact

- Public additions only; existing props and rendering unchanged when new options are unused.
- Version becomes `sg-v1.4.0` as part of the release; nsh pin remains `0.10.1` (`b799cb0`).
