# Tasks: fix-test-practice-alias-blind-spot

Gate/docs/test-only patch on top of `sg-v2.13.1` (`989bed5`). Issue #203 (from jixoai/keel#753). No `src/sg/**` product, theme/motion/runtime/version change.

- [ ] `scripts/check-test-practice.mjs`: collect simple file-level aliases of `test`/`it`/`describe` (ternary/ direct binding: `const pixelTest = cond ? test.skip : test`, `const nativeSuite = target.macos ? describe : describe.skip`, `const t = test`, `const skipTest = test.skip`; plus named import aliases `import { test as t, describe as d } from "nsh/test"`); `testCalls()` treats alias calls as test calls (with modifiers `.skip`/`.only`/`.todo` allowed on the alias too); describe aliases recognised for loop-declared test allowances; non-test members not misread; update header rule text + boundaries.
- [ ] `--self-test`: add cases (aliased test 2 opens fails [multi-open]; aliased test one open OK; aliased describe + declared tests OK; import alias; member call not alias); update count (31 → N).
- [ ] Docs: `research/testing-practice.md` §Rule/§Boundaries + `INTEGRATION.md` Testing section (+ next-release note) say aliases are followed, list remaining boundaries; update the self-test count in AGENTS testing bullet / INTEGRATION / research wherever 31 appears.
- [ ] Consumer check: read-only `--root /Users/admin/Development/GitHub/jixoai/fde2e/keel/web` dry run; report keel's alias test files (pixelTest/nativeSuite/etc.) scanned and any [multi-open] hits named (do NOT edit keel).
- [ ] Gates: `node scripts/check-test-practice.mjs` (+ `--root .`, `--self-test`), `nsh check`, `nsh test .` (1001/79), `nsh build`, all `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`, `git diff --check`.
- [ ] Commit with `🤖jixoai/nsh-solid-glass@tube95⌨️`, push branch `fix/test-practice-alias`, OpenSpec tasks ticked; PR opened for review (no merge).
