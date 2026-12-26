# Tasks: nsh-0111-runtime-pin

Merged via PR #170 (archived; pin bump, rides the next `sg-v…` release — not tagged on its own).

Test/docs/chip-only patch on top of `sg-v2.9.10`.

- [x] Pre-probe (done before dispatch, on a clone at `f489391`): the published
  `v0.11.1` release (`9b9260c`) macOS tarball (SHA-256
  `d9256eac09a4ace10a65efadf1b0251a7bd8da655676c7fa828d42bcad7ecbbd`) extracted
  to `/tmp/nsh-0111-probe/extract/nsh` reports `nsh 0.11.1 (9b9260c)`; `nsh check`
  clean, `nsh test .` 701/701 in 76 files, `nsh build` OK, `nsh package --target web`
  OK (60 chunks); the 0.11.1 stubs keep the same 86 `nsh/base` exports as 0.11.0
  (only comment diffs).
- [x] Move the runtime pin in the current tree: `.github/workflows/ci.yml`
  (`version: "0.11.1"`), `scripts/check-nsh-release.mjs` (`0.11.1`, `9b9260c`),
  README ×12 ×3 mentions (`NSH 0.11.1 (\`9b9260c\`)`, `nsh 0.11.1`, `nsh` `0.11.1+`),
  `AGENTS.md` (pinned line + current runtime facts line), `INTEGRATION.md`
  (current-tree runtime mentions, gates/CI sentence, `nsh runtime` pin line;
  migration notes and historical clauses untouched), runtime chips in
  `src/shell/AppShell.tsx` / `NativeShellDemo.tsx` / `UnifiedShellDemo.tsx` /
  `src/preview/specimens/shell.tsx`, `App.test.tsx`,
  `scripts/check-i18n.mjs` allowlist (`NSH 0\.11\.1`) + self-test literal,
  current-runtime `locales/**` labels (`0.11.0` → `0.11.1`, `02c8f4f` → `9b9260c`;
  `nsh 0.11` family statements stay valid), `src/pages/platform-facts.ts`
  comment, `research/platform-matrix-0.10.md` (header/sources; keep filename and
  the historical "New in 0.11.0" note), `research/liquid-glass.md`,
  `research/reactbits.md`, `research/solid-glass-ai-parity.md`.
- [x] `src/sg/**` current-runtime comments only where the version is used as
  "the pinned runtime" (follow the `f86ea51` convention: `container.ts`,
  `window.ts`, `kit/liquid.tsx`, `page-transition.tsx`, `small-window.tsx` were
  changed; family-only wording in `progressive-blur.tsx` and measurements in
  `materials.ts`/`kit/ai.tsx` were left alone); do NOT change
  comments that record a measurement made on 0.11.0 (`composition.ts`,
  `composer-ime*`, `gallery.test.tsx`, `intent.test.tsx`, `native-shell.test.tsx`,
  `small-window.test.tsx` historical notes) or `sg-v2.3.0` recorded-limitation text.
- [x] OpenSpec: this change's proposal/spec/tasks; commit on the branch
  `chore/sg-nsh-0111-runtime-pin`.
- [x] Gates on the 0.11.1 CLI (`/tmp/nsh-0111-probe/extract/nsh/bin/nsh`):
  `nsh check`, `nsh test .` (701/701 in 76 files), `nsh build`, `nsh package
  --target web -o /tmp/sg-0111-web-check` + inspect `browser.<digest>/runtime.js`,
  all `node scripts/check-*.mjs` (+ `--self-test` where present),
  `node scripts/lint-solid-glass.mjs --root .`, `git diff --check`.
- [x] Commit explicit paths with the identity marker
  `🤖jixoai/nsh-solid-glass@tube95⌨️`; push the branch; no PR, no tag.
- [x] Confirm no forbidden change: `git diff f489391 -- src/sg/index.ts theme
  src/sg/version.ts nsh.json src/preview/manifest.ts` is empty (runtime-comment
  touches in `src/sg/**` aside); shared `~/.nsh/bin/nsh` and `~/.nsh/runtime/web`
  unchanged.
