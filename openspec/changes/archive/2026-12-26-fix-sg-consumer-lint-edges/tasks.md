# Tasks: fix-sg-consumer-lint-edges

Merged via PR #163 and released in `sg-v2.9.6` (archived).

Lint/docs-only change on top of `sg-v2.9.5` closing the recorded consumer-lint
limits (namespace imports, re-exports, type-only imports). No public API, theme,
motion, runtime or version change.

- [x] `scripts/lint-solid-glass.mjs`: skip type-only imports/specifiers; flag
  namespace-import member uses (`NS.Select`/`NS.Combobox`, comments stripped,
  string/template literal contents blanked, `$`-leading namespace names),
  named/aliased re-exports from `nsh/base`, and wildcard `export * from "nsh/base"`;
  keep ignore comment opt-out and comment stripping.
- [x] Self-tests: add cases for each edge above including `$` namespace and
  string literal, 28 checks; update the printed count; run
  `node scripts/lint-solid-glass.mjs --self-test` and `--root .` (clean).
- [x] Docs: `INTEGRATION.md` consumer-lint paragraph + next-release migration
  note (frozen historical notes verbatim); `AGENTS.md` lint gate bullet + count.
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`, `nsh build`,
  every `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`,
  `gen-icon-data --check`, `check-upstream-pin --local`, `git diff --check`.
- [x] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); push `fix/sg-consumer-lint-edges`.
