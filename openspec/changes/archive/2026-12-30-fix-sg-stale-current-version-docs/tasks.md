# Tasks: fix-sg-stale-current-version-docs

Docs + gate patch on top of `sg-v2.11.0` (`84603cc`). No `src/sg/**`, theme, motion, runtime or version change.

- [x] `AGENTS.md:70`/`72`: stale `currently \`v2.10.0\` / tag \`sg-v2.10.0\`` and `\`SG_VERSION\` and \`nsh.json\` are \`sg-v2.10.0\`` → `v2.11.0` / `sg-v2.11.0`.
- [x] `scripts/check-version.mjs`: rule (e) `docVersionProblems`, header rule list, run wiring, AGENTS gate description; self-test 5 → 11 checks.
- [x] Gates: `node scripts/check-version.mjs` (+ `--self-test` 11), `check-kit-contracts` (+ `--self-test` 724), `check-kit-coverage`, `check-i18n`, `check-neutrality`, `check-corners`, `check-motion`, `lint-solid-glass --root .`, `nsh check`, `nsh test .` (717/77), `nsh build`, `git diff --check`.
- [x] Commit with `🤖jixoai/nsh-solid-glass@tube95⌨️` (`d5aea0a`), push branch `fix-sg-stale-current-version-docs`, open PR #188 against main; independent review round 1 NEEDS FIX (P2: missing `Current in` pattern) → `ef3c2c0` → delta MERGE (P0/P1/P2=0; remaining P3 nits fixed in the archive commit). Rebase-merged (37c64e3 + a1bc964 + 9ed4ac4) and archived `2026-12-30-fix-sg-stale-current-version-docs`.
