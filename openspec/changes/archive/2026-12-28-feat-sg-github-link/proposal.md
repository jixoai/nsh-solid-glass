# Change: demo GitHub link in the top-right chrome

Demo-only chrome addition plus an additive `IconName` union member (`github` in
`src/sg/lucide.ts`, the one public-surface widening); no component or consumer
behaviour change, no theme/motion/runtime/version change. An additive
release/tag on top of `sg-v2.9.13` (not a no-public-change patch).

## Why

The live demo site (`jixoai.github.io/nsh-solid-glass` / `nsh-solid-glass.jixoai.com`)
had no entry to its GitHub repository in the app chrome; visitors had to find
the README on GitHub. Owner request (2026-12-28): add a GitHub link entry at
the top-right of the site.

## What

- New demo-only component `src/shell/GitHubLink.tsx` (`GITHUB_URL =
  https://github.com/jixoai/nsh-solid-glass`): an `nsh/base` `Link` styled as
  the shell's 31 pt (compact 26 pt) glass circle control, with the Lucide
  `github` icon through `src/sg/Icon.tsx`, `testID="sg-github-link"`, and the
  localized accessible name `t("shell.openGitHub")` (`Open GitHub repository` /
  `打开 GitHub 仓库`). `nsh/base` `Link` owns the link role (`role="link"`),
  keyboard activation and the external `openUrl` path; the look uses existing
  material recipes (`control()`, `corners(999)`, `selected()` hover,
  `motion(MOTION.base, MOTION.ease, ...)`, focus ring).
- Top-right placement in all three demo shells:
  - `src/shell/AppShell.tsx` (`headerActions`, before the appearance toggle);
    in drawer widths (same breakpoint as `railModeFor`: `< 600 pt` or compact
    size class) it moves to `railFooter` as the compact variant so the narrow
    bar keeps the page title's width.
  - `src/shell/NativeShellDemo.tsx` (`headerActions` before the language and
    appearance controls); below 600 pt the compact variant joins `headerMeta`,
    which the compact toolbar puts in its overflow popover and the phone More
    sheet carries.
  - `src/shell/UnifiedShellDemo.tsx` (`headerActions`, before refresh/ellipsis
    and the language/appearance controls); below 600 pt the compact variant
    joins `railFooter` (shown when the overlay sidebar expands).
- `nsh.json` capabilities gain `"openUrl": { "schemes": ["https"] }` so the
  repository link can open in the platform's browser on every target; the
  default narrow scheme list grants only `https`.
- Icon table: `github` added to `scripts/gen-lucide.mjs` and
  `src/sg/lucide.ts` (additive `IconName` union member `github`; no component
  or consumer behaviour change; classify as an additive public-surface
  widening, e.g. patch/minor release, not a demo-only patch). lucide-static
  1.0.1 onward dropped brand glyphs (including 1.61.0), so the generator reads
  it from the pinned `lucide-static@1.0.0` tarball (SHA-256 verified) with a new
  `--legacy-package` option; the generated table header and docs record the
  split (`github: 1.0.0`). No hand-written path data.
- Locales: `shell.openGitHub` in `locales/common.en.yml` and
  `locales/common.zh-CN.yml` (identical key tree).
- Tests (existing files extended, suite stays 715 tests / 77 files): `App.test.tsx`
  asserts the link is at the top-right of the bar in the glass, native and
  unified demo shells, exposes `role="link"` with the localized name (en + zh-CN),
  pressing it records `https://github.com/jixoai/nsh-solid-glass` in
  `openedUrls()` (the `openUrl` capability is granted), and the narrow-width
  fallbacks are reachable; `src/sg/Icon.test.tsx` pins the `github` glyph's two
  path elements and the icon fixture renders it through the Canvas path.
- Docs: current-tree notes in AGENTS.md and INTEGRATION.md; README counts stay
  715 tests / 77 files (no count change). Release classification: additive
  `IconName` union member (`github`) -> next additive release/tag on top of
  `sg-v2.9.13`, not a no-public-change patch.

## Non-goals

- No new public shell prop or component for a GitHub link: consumers pass their
  own `headerActions` (demo chrome only; the only public-surface change is the
  additive `IconName` union member `github`).
- No version bump, tag or release in this change (MainAgent assigns the
  additive release/tag).
