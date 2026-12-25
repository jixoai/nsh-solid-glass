# Tasks: fix-sg-consumer-lint-edges

Lint/docs-only change on top of `sg-v2.9.5` closing the recorded consumer-lint
limits (namespace imports, re-exports, type-only imports). No public API, theme,
motion, runtime or version change.

- [ ] `scripts/lint-solid-glass.mjs`: skip type-only imports/specifiers; flag
  namespace-import member uses (`NS.Select`/`NS.Combobox`, comments stripped),
  named/aliased re-exports from `nsh/base`, and wildcard `export * from "nsh/base"`;
  keep ignore comment opt-out and comment stripping.
- [ ] Self-tests: add cases for each edge above; update the printed count; run
  `node scripts/lint-solid-glass.mjs --self-test` and `--root .` (clean).
- [ ] Docs: `INTEGRATION.md` consumer-lint paragraph + next-release migration
  note (frozen historical notes verbatim); `AGENTS.md` lint gate bullet + count.
- [ ] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`, `nsh build`,
  every `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`,
  `gen-icon-data --check`, `check-upstream-pin --local`, `git diff --check`.
- [ ] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); push `fix/sg-consumer-lint-edges`.
