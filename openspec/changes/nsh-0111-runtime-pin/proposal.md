# Change: move the runtime pin to nsh 0.11.1 (`9b9260c`, the `v0.11.1` tag)

Test/docs/chip-only patch on top of `sg-v2.9.10`. nsh 0.11.1 is a fix and
performance release for 0.11: "It adds no API and removes none: upgrading is a
version bump" (release notes, 2026-12-26T08:33Z). The generated 0.11.1 stubs
declare the same 86 `nsh/base` component exports as 0.11.0; the only type-file
differences are doc comments.

## Why

`scripts/check-nsh-release.mjs` reports newer releases so the pin can be
re-tested before moving. `v0.11.1` was published 2026-12-26 and the project's
runtime pin is still `0.11.0` (`02c8f4f`). The release is a drop-in fix/performance
update on the same minor line (crash fixes for SVG, text/Markdown, core/JS,
RichEditor, Windows/Linux/web focus and input fixes, packaging fixes), so the
application should be re-tested and the pin moved.

## What changes

- **Runtime pin `0.11.0` (`02c8f4f`) → `0.11.1` (`9b9260c`)** across the current
  tree: `.github/workflows/ci.yml` (`version: "0.11.1"`), `scripts/check-nsh-release.mjs`
  (default pinned version and short hash), README ×12 (header line, Runtime &
  release table row, "Requires the NSH CLI (`nsh` 0.11.1+)"), `AGENTS.md`
  (pinned line; current runtime facts), `INTEGRATION.md` (current-tree runtime
  statements, gates/CI sentence, the `nsh runtime` pin line), the runtime chips
  in `src/shell/AppShell.tsx`, `src/shell/NativeShellDemo.tsx`,
  `src/shell/UnifiedShellDemo.tsx` and `src/preview/specimens/shell.tsx`, the
  `App.test.tsx` expectation, the `scripts/check-i18n.mjs` technical-literal
  allowlist + self-test, the current-tree `nsh 0.11.0` labels in `locales/**`
  (runtime chips, platform `pre`/`detail`, coverage/effects/overview/ai copy),
  `src/pages/platform-facts.ts` comment, and the current-version notes in
  `research/platform-matrix-0.10.md` (filename kept for links), `research/liquid-glass.md`,
  `research/reactbits.md` and `research/solid-glass-ai-parity.md`.
- **Frozen history stays verbatim:** migration notes for released versions,
  archived OpenSpec changes, the `feat-sg-ai-chat-view` stage docs and every
  "shipped in sg-v…" historical clause keep their historical pin. Statements
  that explicitly record a measurement made on 0.11.0 keep that provenance.
- **No production code, no public API, no theme/motion/version change:**
  `src/sg/**` source is untouched except (if any) current-runtime comments;
  no export, prop, style, token or theme value changes; `SG_VERSION` stays
  `2.9.10`.
- **Verification on the 0.11.1 CLI** (extracted from the published
  `nsh-macos-arm64.tar.gz`, SHA-256 `d9256eac09a4ace10a65efadf1b0251a7bd8da655676c7fa828d42bcad7ecbbd`,
  version `nsh 0.11.1 (9b9260c)`): `nsh check`, `nsh test .` (701/701 in 76
  files), `nsh build`, `nsh package --target web` (60 chunks; `web-boot.mjs`
  self-test against it), and every `scripts/check-*.mjs` + `--self-test`,
  `lint-solid-glass.mjs --root .`, `git diff --check`.
- **Shared host binary untouched:** `~/.nsh/bin/nsh` stays at 0.11.0 for other
  lanes; verification uses the extracted 0.11.1 binary; nothing under
  `~/.nsh/runtime/web` is replaced.

## Non-goals

- No new component, prop, gate rule, Preview entry, catalog count, test count
  or version bump — the next `sg-vX.Y.Z` release carries this pin bump with
  whatever else has landed.
- No rewrite of the published 0.11.0-era evidence notes or screenshots.

## Limits

- Headless nsh 0.11.1 (`9b9260c`) on macOS plus the web package build; no
  real Windows/Linux/iOS/Android host run, and no real macOS GUI re-capture
  (0.11.1 adds no API and the macOS host binary is only re-extracted).
- `scripts/check-nsh-release.mjs` still needs network; GitHub API answered 403
  from this environment's direct fetch, so the release metadata was read via
  `gh release view v0.11.1 --repo longbridge/nsh`.
