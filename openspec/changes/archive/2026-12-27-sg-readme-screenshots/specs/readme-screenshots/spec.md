# README screenshots spec

## Requirement: README images are captured from the current tree on the pinned runtime
- **WHEN** a reader opens any of the 12 `docs/screenshots/*.webp` images referenced by the README table
  **THEN** the image is a live native macOS host capture of the `sg-v2.9.11` tree on nsh `0.11.1` (`9b9260c`), showing the current shells' title chips (`Solid Glass v2.9.11` / `NSH 0.11.1` or the `NativeShell`/`UnifiedShell` variants), 1200×750 WebP, and the same file name/alt text as before.
- **WHEN** the README ×12 table is read
  **THEN** the table structure, alt text and image paths are unchanged; no README copy change is introduced unless a caption drifted (then all 12 READMEs get the same key edit).
- **WHEN** the shared host is used for capture
  **THEN** the captures run with the `/tmp`-extracted 0.11.1 CLI and the shared `~/.nsh/bin/nsh` and `~/.nsh/runtime/web` stay untouched; no host process is left running after capture.

## Requirement: no product surface change
- **WHEN** the change lands
  **THEN** the diff touches only `docs/screenshots/*.webp`, the OpenSpec change and the recorded evidence lines in `AGENTS.md` / `INTEGRATION.md`; no `src/**`, `locales/**`, `scripts/**`, `theme/**`, `nsh.json` or version change; `nsh check`, `nsh test .` (701 tests / 76 files), `nsh build`, all gates and `git diff --check` stay clean.
