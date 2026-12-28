# Demo GitHub link spec

## Requirement: GitHub entry at the top-right of the demo chrome
- **WHEN** the demo app renders in any of the three demo shells (`AppShell`,
  `NativeShellDemo`, `UnifiedShellDemo`) at a wide width
- **THEN** the top-right chrome shows a link (`testID="sg-github-link"`,
  `role="link"`) with the localized accessible name `shell.openGitHub`
  (`Open GitHub repository` in en, `打开 GitHub 仓库` in zh-CN), placed in the
  right half of the top bar before the appearance/language controls, sized as
  the 31 pt glass circle control with the Lucide `github` icon (compact 26 pt
  carries `hitSlop` 8 pt for touch).
- **WHEN** the link is pressed
- **THEN** `nsh/base` `Link` opens `https://github.com/jixoai/nsh-solid-glass`
  through `openUrl` (granted by `nsh.json` `capabilities.openUrl.schemes`
  `["https"]`), recorded in the headless `openedUrls()` list.
- **WHEN** the window is narrow
- **THEN** the entry stays reachable without squeezing the page title:
  `AppShell` puts the compact variant in the drawer footer below its drawer
  breakpoint, `NativeShellDemo` puts it in the compact toolbar overflow and the
  phone More sheet below 600 pt, and `UnifiedShellDemo` puts it in the overlay
  sidebar footer below 600 pt.

## Requirement: icon, tokens, motion and copy
- **WHEN** the link is inspected
- **THEN** it uses only theme tokens/materials (`control()`, `corners(999)`,
  `selected()`, `motion(MOTION.base, MOTION.ease, ...)`, focus ring), no literal
  hex, no emoji or text glyph; the `github` glyph is in `src/sg/lucide.ts` from
  the pinned legacy Lucide package and `check-i18n`, `check-corners`,
  `check-motion`, `check-icon` and `check-kit-contracts` pass.

## Requirement: public surface classification
- **WHEN** consumers import `src/sg/**`
- **THEN** no public component, prop, theme token or runtime pin changes; the
  link lives in demo-only `src/shell/**`, and the only public-surface change is
  the additive `IconName` union member `github` in `src/sg/lucide.ts` (no
  component or consumer behaviour change; classify the release/tag as
  additive on top of `sg-v2.9.13`, not a demo-only no-public-change patch).
- **WHEN** the narrow fallbacks are used
- **THEN** pressing them opens the same repository URL through `openUrl` and
  only one GitHub entry is visible at a time.
