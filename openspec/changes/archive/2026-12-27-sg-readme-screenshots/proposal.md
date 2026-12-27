# Change: refresh the README screenshots from the live macOS host on sg-v2.9.11 / nsh 0.11.1

Docs/assets-only patch on top of `sg-v2.9.11`. The README ×12 screenshot table
(`docs/screenshots/*.webp`, 12 images) still shows the Dec 20 build
(`Solid Glass v1.8.1 · NSH 0.10.1` in every image's title chips and 113 preview
entries in the Components Preview rail). It is the #33 Batch 3 item "macOS 真实
GUI 截图未补齐本轮（仅 web 实测 + macOS 打包验证）" and the only remaining
README asset that contradicts the current release (`v2.9.11` / `NSH 0.11.1`,
138 preview entries).

## Why

`README.md` says "Every image is a live build of this repository", but all 12
images predate the shell unification, the 138-entry catalog, lazy pages, the
Solid Glass boot screen and the `NSH 0.11.1` runtime chips. The captures are
not reproducible evidence of the current tree.

## What changes

- Re-capture the 12 README screenshots from the **live native macOS host**
  (`scripts/capture-macos.sh`, run with the 0.11.1 CLI extracted to `/tmp`;
  the shared `~/.nsh` stays on 0.11.0), for the same logical views the README
  table names: Components Preview (light + dark), Controls (light), Forms
  (light), Navigation (light), Progressive Blur (light), Overlays (dark),
  Collections (dark), AI Elements (dark), Effects (dark), NativeShell
  (`NSH_SG_SHELL=native`, light), UnifiedShell (`NSH_SG_SHELL=unified`, dark).
- Convert each 2880×1800 PNG to 1200×750 WebP with `cwebp` (`-q 82`), matching
  the existing 1200×750 file dimensions and naming (`docs/screenshots/<name>.webp`),
  replacing the 12 files in place.
- Keep the README ×12 table structure, alt text and file names unchanged (no
  README text edits needed unless a capture label drifts; then fix only the
  caption that drifted in all 12 READMEs with the same key).
- Record in `AGENTS.md` (current-tree Components Preview / #33 polish bullet)
  and `INTEGRATION.md` (the evidence line) that the README screenshots are now
  the `sg-v2.9.11` / nsh 0.11.1 macOS-host captures (date, host, viewport
  1440×900, platform macOS AppKit), and that web/Windows/narrow remain the
  previously recorded evidence boundary.

## Non-goals

- No source, API, theme, motion, locale, test, catalog, gate or version change.
- No new screenshot script; `scripts/capture-macos.sh` is used as is.
- No screenshot claims for platforms not run here.

## Limits

- Native macOS host only (1440×900 @2x → 2880×1800 PNG, downsampled 1200×750
  WebP); the page content at the top viewport is captured (no scrolled states).
- Each page launch follows `NSH_SG_PAGE`; `preview` is the home page; the
  light/dark choice uses `NSH_SG_APPEARANCE`; the NativeShell capture uses
  `NSH_SG_SHELL=native` (the demo switches documented in INTEGRATION.md).
- The web and Windows evidence stays where it was recorded; this change only
  refreshes the README images from the macOS host.
