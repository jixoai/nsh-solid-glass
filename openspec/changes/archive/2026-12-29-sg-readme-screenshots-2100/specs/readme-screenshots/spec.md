# README screenshots spec (sg-v2.10.0)

## Requirement: live sg-v2.10.0 captures
- **WHEN** the 12 `docs/screenshots/*.webp` images are recaptured
- **THEN** every image is a 1200×750 WebP from the native macOS AppKit host (1440×900 @2x, window-contained capture) on `sg-v2.10.0` / nsh 0.11.1 (`9b9260c`), showing title chips `Solid Glass v2.10.0` / `NSH 0.11.1`, the top-right GitHub link in shell views, 139 preview entries in the preview rail, and the grounded progressive-blur look; file names and the README table are unchanged.

## Requirement: docs evidence line updated, frozen history untouched
- **WHEN** the change lands
- **THEN** `AGENTS.md` and `INTEGRATION.md` current-tree screenshot evidence lines say 2026-12-29 / sg-v2.10.0 / nsh 0.11.1 / 139 entries; no frozen historical note is edited; no `src/**`, locale, script, theme, catalog, gate or version change; 715 tests / 77 files.
