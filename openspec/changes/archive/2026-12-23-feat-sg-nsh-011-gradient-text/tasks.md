# Tasks: feat-sg-nsh-011-gradient-text

- [x] Install nsh 0.11.0 from the published release (`v0.11.0`, tag commit `02c8f4f`) and record
  `nsh --version` / the short hash: the GitHub release was published 2026-12-23T11:51Z; the official
  `install.sh` with `NSH_VERSION=v0.11.0` installs `nsh 0.11.0 (02c8f4f)` to `~/.nsh`.
- [x] Run `nsh check`, `nsh test .` and `nsh build` under the installed 0.11.0 release: `nsh check`
  clean, `nsh test .` 522/522 in 57 files, `nsh build` OK; no base declaration or test API change broke
  the app.
- [x] Add `GradientText` + `gradientTextStyle` to `src/sg/kit/base.tsx` (tokens only, `backgroundClip:
  "text"`, no hex, static), exported through the barrel wildcard.
- [x] Add `signal` to `TONE_TOKEN` so `toneInk("signal")` is a readable ink for the signal stop.
- [x] Wire `TurnStatus` (label, shimmer, 12.5/18, one line) and `Reasoning` (streaming summary shimmer;
  idle muted).
- [x] Add the `display` Preview entry `GradientText` (brand/signal/foreground/shimmer) with a live
  specimen, en/zh-CN catalog/spec copy and variant labels; catalog 133 entries / 271 components.
- [x] Add the live `base.test.tsx` test and pure recipe assertions; update AI parity probes to 112 and
  the contrast source/measurement probes (80 contrast self-tests).
- [x] Add the contract-gate rule (helper, shimmer palette, TurnStatus/Reasoning wiring; 174 self-checks)
  and the `gradientTextStyle` coverage allowlist.
- [x] Update the pin everywhere: README ×12, AGENTS, INTEGRATION (pin/catalog/counts; frozen migration
  notes untouched), locales, shell chips, App test, CI, `check-nsh-release.mjs`, `check-i18n.mjs`
  self-test, platform facts, `research/platform-matrix-0.10.md` (content 0.11.0 + gradient-text truth),
  `research/liquid-glass.md`, `research/reactbits.md`, and the `src/sg/**` version comments.
- [x] Record the sweep limitation in AGENTS, INTEGRATION catalog copy, the parity matrix and the
  platform matrix (Windows top layer, GPUI first stop, TUI per-character).
- [x] Run every repository gate with `--self-test`, `git diff --check`, commit explicit paths with the
  identity marker and push `feat/sg-nsh-011-gradient-text` (no PR; MainAgent opens it).
