# Tasks: fix-sg-stale-current-version-docs

Docs + gate patch on top of `sg-v2.11.0` (`84603cc`). No `src/sg/**`, theme, motion, runtime or version change.

- [x] `AGENTS.md:70`/`72`: stale `currently \`v2.10.0\` / tag \`sg-v2.10.0\`` and `\`SG_VERSION\` and \`nsh.json\` are \`sg-v2.10.0\`` → `v2.11.0` / `sg-v2.11.0`.
- [x] `scripts/check-version.mjs`: rule (e) `docVersionProblems`, header rule list, run wiring, AGENTS gate description; self-test 5 → 10 checks.
- [x] Gates: `node scripts/check-version.mjs` (+ `--self-test` 10), `check-kit-contracts` (+ `--self-test` 724), `check-kit-coverage`, `check-i18n`, `check-neutrality`, `check-corners`, `check-motion`, `lint-solid-glass --root .`, `nsh check`, `nsh test .` (717/77), `nsh build`, `git diff --check`.
- [ ] Commit with `🤖jixoai/nsh-solid-glass@tube95⌨️`, push branch `fix-sg-stale-current-version-docs`, open PR against main, independent review, rebase merge, archive OpenSpec.
