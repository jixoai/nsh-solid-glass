# Tasks: fix-test-practice-alias-blind-spot

Gate/docs/test-only patch on top of `sg-v2.13.1` (`989bed5`). Issue #203 (filed from the consumer repo's #753). No `src/sg/**` product, theme/motion/runtime/version change.

- [x] `scripts/check-test-practice.mjs`: collect simple file-level aliases of `test`/`it`/`describe` (ternary/ direct binding: `const pixelTest = cond ? test.skip : test`, `const nativeSuite = target.macos ? describe : describe.skip`, `const t = test`, `const skipTest = test.skip`; plus named import aliases `import { test as t, describe as d } from "nsh/test"`); `testCalls()` treats alias calls as test calls (with modifiers `.skip`/`.only`/`.todo` allowed on the alias too); describe aliases recognised for loop-declared test allowances; non-test members not misread; update header rule text + boundaries. Done: `collectAliases` (`collectImportAliases`, `aliasMarkers`, `aliasExprEnd`), `testCalls(tokens, aliases)`, describe aliases recognised for loop-declared tests without letting an `open(` in a describe body pass a loop, member/arrow/reassigned bindings rejected; header rules + boundaries updated (aliases followed; reassigned/namespace/computed/helper-called unfollowed).
- [x] `--self-test`: add cases (aliased test 2 opens fails [multi-open]; aliased test one open OK; import alias; member call not alias); update count (31 → 75; 33 good, 37 bad, 1 combined, 4 `--root`).
- [x] Docs: `research/testing-practice.md` §Rule/§Boundaries + `INTEGRATION.md` Testing section (+ next-release note) say aliases are followed, list remaining boundaries; update the self-test count in AGENTS testing bullet / INTEGRATION / research wherever 31 appears (live section/research/AGENTS gate bullet → 75; the `sg-v2.13.1` pin lines and the `feat-sg-testing-best-practice` migration note keep the historical 31; new next-release migration note added for `fix-test-practice-alias-blind-spot` on top of `sg-v2.13.1`).
- [x] Consumer check: read-only `--root <consumer-web-root>` dry run; report the consumer's alias test files (pixelTest/nativeSuite/etc.) scanned and any [multi-open] hits named (do NOT edit the consumer).
- [x] Gates: `node scripts/check-test-practice.mjs` (+ `--root .`, `--self-test`), `nsh check`, `nsh test .` (1001/79), `nsh build`, all `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`, `git diff --check`. All clean: check-test-practice 79 files, `--root .` 79 clean, `--self-test` 75; `nsh check` no type errors; `nsh test .` 1001 passed / 1001 (79 files); `nsh build` ok; check-kit-contracts 804 self-checks; check-version 11; check-neutrality, check-i18n, check-corners, check-motion, check-kit-coverage, check-lazy-loading (49 self-test), lint-solid-glass 76 files, git diff --check clean.
- [x] Commit with `🤖jixoai/nsh-solid-glass@tube95⌨️`, push branch `fix/test-practice-alias`, OpenSpec tasks ticked; PR opened for review (no merge). Commit + push done; PR not opened by this run (no merge/tag).

## PR #204 review follow-ups

- [x] Type-annotated bindings (`const pixelTest: typeof test = cond ? test.skip : test;`) followed (`skipTypeAnnotation`); self-test good + bad.
- [x] Semicolon-less declarations resolve (ASI newline statement boundary in `aliasExprEnd` using token `line`/`endLine`; arrow rejection only for the bound value via `isFunctionValue`); self-test bad.
- [x] Dead `aliases.describe` removed; docs/header no longer claim describe aliases are tracked; tautological describe-alias self-tests removed, remaining cases exercise real test-alias paths.
- [x] Arrow inside a ternary condition (`pages.some((p) => p.tui) ? test.skip : test`) no longer rejects the alias; self-test good + bad.
- [x] Multi-declarator `const n = 1, pixelTest = test;` / `const a = test, b = it;` parsed per declarator; self-test good + bad (both declarators).
- [x] Shadowed alias names: nested `const`/`let`/`var`/parameter/`function`/`catch`/reassignment ranges per name (`shadowRanges`), `testCalls` skips calls inside them; import alias + parameter self-tests.
- [x] `aliasMarkers` drops `each`/`concurrent`; `const e = test.each` is not an alias (self-test).
- [x] INTEGRATION dry-run line corrected (7 alias-bearing files, 8 declarations: pixelTest×4, rendererVisibleTest×1, nativeSuite×2, webFallbackSuite×1; 8 test-alias call sites + 3 describe-alias calls).
- [x] Boundary wording narrowed to namespace member calls (`T.test`) / computed members (`obj["test"]`), `test["skip"]` not followed.
- [x] Re-ran gates and consumer dry-run; self-test 75.

## PR #204 delta re-review follow-ups

- [x] Scoped binding model (`buildBindings` + `resolvesToAlias`): alias and shadow bindings carry their own scope (block/function body) and declaration index; innermost scope wins; sibling/enclosing scopes never shadow each other; two same-name aliases are both followed; function-local alias does not leak to a sibling.
- [x] Default parameter values are declarations, not reassignments (`inParameterList` skip in the reassignment pass); `function format(t = 0)` / `(pixelTest = 0) => …` keep the outer alias; nested default parameter no longer leaks outward (parameter shadows only its own function body).
- [x] Same-name aliases (two functions, module + nested) self-tests good + bad.
- [x] Parameter shadow forms: single-parameter arrow (`async t => …`), object destructuring (`{ t }`, `{ a: t }`), rest (`...t`), optional (`t?: T`), default; const/let destructuring `const { t } = obj`; self-tests good.
- [x] Annotated declarator without initializer (`let n: number, pixelTest = test;`) no longer aborts the declarator list; self-test bad.
- [x] `open(` multi-declarator parse skips destructured declarations too.
- [x] OpenSpec `spec.md`/`proposal.md` no longer claim describe-alias tracking; boundary list updated (`var` hoisting / use-before-declaration).
- [x] `research/testing-practice.md` duplicated wording fixed; scoped-binding wording and `var` boundary added; `AGENTS.md`/`INTEGRATION.md` counts 65 and wording.
- [x] `tasks.md` trailing newline; historical "aliased describe" line corrected.

## PR #204 final delta re-review follow-ups

- [x] `scopeOf` loop-header scope fixed: the loop-body range `[for/while, statementEnd(headerClose + 1)]` is returned for any index inside a `for`/`for await`/`while` header (`for (let t = 0; …; …)`, `for (const t of …)`, `for (const t in …)`, `for (const { t } of …)`), so a loop-header declarator shadows only the loop body (single-statement or block), never the file; dead `scopeRangeAt` removed.
- [x] Uninitialized declarations (`let t;`, `let t, y;`, `var t;`, `let n: number;`) record a shadow binding scoped to their block.
- [x] Self-tests good+bad for: for-let counter shadow, for-of destructured shadow, for-of loop-declared literal test with a loop var named `t`, for-in, for-await, uninitialized let/var.
- [x] `tasks.md` historical "→ 44" line corrected to the live count; docs counts and scoped-binding wording include loop-header declarators.
