# Change: refresh the README screenshots from the live macOS host on sg-v2.10.0 / nsh 0.11.1

Docs/assets-only patch on top of `sg-v2.10.0` (`375c5b6`). The 12 README
screenshots (`docs/screenshots/*.webp`) still show the `sg-v2.9.13` capture
(title chips `Solid Glass v2.9.13` / `NSH 0.11.1`), which predates the visual
changes shipped in `sg-v2.10.0`: the demo GitHub link top-right (PR #178), the
SmallWindow floating-canvas material (same material; the Preview `shell` entry
`SmallWindow` now shows the `Open as a native window` action, PR #180), the
ProgressiveBlur host-surface grounding (PR #181: no injected base Views, grounded
stages), and the Android blur-less facts (no macOS visual change).

## Why

`README.md` states every image is a live build of this repository. The current
12 images show the pre-`sg-v2.10.0` title chips and layout (no GitHub icon in
the top-right; the old progressive-blur stage look), so they are not
reproducible evidence of the current release.

## What changes

- Re-capture the same 12 logical views from the live native macOS host
  (`scripts/capture-macos.sh`, 0.11.1 CLI, 1440×900 @2x → 2880×1800 PNG):
  `preview-light`, `preview-dark`, `controls-light`, `forms-light`,
  `navigation-light`, `progressive-blur-light`, `overlays-dark`,
  `collections-dark`, `ai-dark`, `effects-dark`, `native-shell-light`
  (`NSH_SG_SHELL=native`), `unified-shell-dark` (`NSH_SG_SHELL=unified`);
  `NSH_SG_APPEARANCE=light` for the light group and `dark` for the dark group;
  `layout` page with the shell env switches for the two shell views.
- Convert each 2880×1800 PNG to 1200×750 WebP with `cwebp -q 82` (`sips -Z 1200`
  first) and overwrite `docs/screenshots/<name>.webp` in place; keep the
  README ×12 table structure, alt text and file names unchanged; confirm all 12
  stay 1200×750 and the total size stays reasonable (previous 12 files ≈ 569 KB).
- Update the current-tree evidence line in `AGENTS.md` (Components Preview
  bullet `**README screenshots:**`) and `INTEGRATION.md` (§5 measured-hosts
  paragraph) to `2026-12-29` / `sg-v2.10.0` / nsh 0.11.1 `9b9260c` / 139 preview
  entries; keep the web/Windows/narrow evidence boundary sentence and all frozen
  historical notes verbatim.

## Non-goals

- No `src/**`, API, theme, motion, locale, script, catalog, gate or version
  change.
- No new screenshot script; `scripts/capture-macos.sh` is used as is.
- No screenshot claims for platforms not run here.

## Limits

- Native macOS host only (1440×900 @2x → 2880×1800 PNG, downsampled 1200×750
  WebP); page content at the top viewport (no scrolled states).
- Owner screen-share rule: captures are window-contained (`-l<windowid>`), never
  full-screen; if the screen is locked or an app window cannot be captured
  reliably, report as not measured instead of fighting over the screen.
- SmallWindow's native-window material/drag (behind-window material) cannot be
  judged from the in-app Preview screenshot; it stays a separate native-window
  check (Preview `Open as a native window` action).
