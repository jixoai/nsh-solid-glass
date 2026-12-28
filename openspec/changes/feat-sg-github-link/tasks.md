# Tasks: feat-sg-github-link

- [x] Demo-only `src/shell/GitHubLink.tsx` (`GITHUB_URL`, `github` icon,
      `t("shell.openGitHub")` name, `testID="sg-github-link"`, glass circle look
      from `control()`/`corners(999)`/`selected()`/`motion()`).
- [x] Wire top-right in `src/shell/AppShell.tsx`, `NativeShellDemo.tsx` and
      `UnifiedShellDemo.tsx` with narrow-width fallbacks (drawer/rail footer,
      compact toolbar overflow / phone More sheet, overlay sidebar footer).
- [x] `nsh.json` `capabilities.openUrl = { schemes: ["https"] }`.
- [x] `scripts/gen-lucide.mjs`: legacy `lucide-static@1.0.0` pin for `github`
      (`--legacy-package`), regenerate `src/sg/lucide.ts` (1.61.0 + github: 1.0.0).
- [x] Locales: `shell.openGitHub` en + zh-CN.
- [x] Tests: extend `App.test.tsx` and `src/sg/Icon.test.tsx` (+ icon fixture);
      suite stays 715 tests / 77 files.
- [x] Docs: AGENTS.md + INTEGRATION.md current-tree notes, OpenSpec change.
- [x] Gates: `nsh check`, `nsh test .` (715/715 in 77 files), `nsh build`,
      `node scripts/check-*.mjs` (+ `--self-test`),
      `node scripts/lint-solid-glass.mjs --root .`, `git diff --check`.
- [x] Commit `284a233`, push `feat-sg-github-link`, PR #178 against main (base
      `20b322d`); review fixes applied in follow-up commits.
- [ ] Independent review approval (review returned NEEDS FIX on P2/P3; fixes
      pushed for delta re-review).
- [ ] Merge by MainAgent (rebase/squash onto main; tick here in the archive
      commit) and assign the additive release/tag for the `IconName` union
      member `github`.
