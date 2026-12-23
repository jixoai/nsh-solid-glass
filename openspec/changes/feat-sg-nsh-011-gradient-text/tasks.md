# Tasks: feat-sg-nsh-011-gradient-text

- [ ] Install nsh 0.11.0 from the published release (`v0.11.0`, tag commit `02c8f4f`) and record
  `nsh --version` / the short hash. **Blocked:** the tag is cut but the GitHub release was not published
  when this branch was finalized; verification used a CLI built locally from the `v0.11.0` tag and, before
  that, the `58f2f64` nightly (an ancestor). Do not pin to the nightly.
- [x] Run `nsh check`, `nsh test .` and `nsh build` under 0.11.0; record that no base declaration or
  test API change broke the app (nightly `58f2f64`, an ancestor of the tag, passed 522 tests; the
  `v0.11.0` tag build is the final evidence).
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
- [ ] Run every repository gate with `--self-test`, `git diff --check`, commit explicit paths with the
  identity marker and push `feat/sg-nsh-011-gradient-text` (no PR; MainAgent opens it).
