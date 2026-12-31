# Change: check-test-practice follows alias-defined test/describe bindings

Gate/docs/test-only patch on top of `sg-v2.13.1` (`989bed5`). No `src/sg/**` product change, no theme/motion/runtime/version change. Refs sg issue #203 (filed from the consumer repo's #753).

## Why

`scripts/check-test-practice.mjs` (sg-v2.13.1, PR #197) only recognises literal `test(...)` / `it(...)` / `test.skip(...)` / `test.only(...)` calls. A consumer that declares suites through an alias is invisible to the scanner:

```ts
const pixelTest = target.idiom === "terminal" ? test.skip : test;
pixelTest("HEADLESS: ...", async () => { const app = await open(...); });

const nativeSuite = target.macos ? describe : describe.skip;
nativeSuite("native-only ...", () => {
  test("...", async () => { const app = await open(...); });
});
```

The call is `pixelTest(` / `nativeSuite(`, not `test(` / `describe(`, so a multi-open callback behind the alias passes `--root .` clean. The consumer app has ~12 such aliases at its sg-v2.13.1 bump (`pixelTest`, `nativeSuite`, `webFallbackSuite`, `rendererVisibleTest`); none currently hides a multi-open callback, but the gate cannot prove it.

## What changes

- `scripts/check-test-practice.mjs`:
  - collect simple file-level bindings (`const X = … test …` / `… test.skip …` / `… it …` → test alias; `const X = … describe …` / `… describe.skip …` → describe alias), e.g. `const pixelTest = cond ? test.skip : test;`, `const nativeSuite = target.macos ? describe : describe.skip;`, also plain `const pixelTest = test;` and `const skipTest = test.skip;`; a binding whose RHS is a member other than the small test/describe marker set is not an alias;
  - `testCalls()` treats an alias call `X(...)` (with optional `.skip`/`.only`/`.todo`? — a call whose callee resolves to a test alias) as a test call, so `[multi-open]`/`[loop-open]`/`[block-open]`/`[hook-open]` scanning apply inside its callback and the loop-declared test allowance recognises `for (...) aliasTest(...)`;
  - `describe` alias calls are recognised as describe blocks so `loopRanges`' "loop only declares tests/describes" behaviour is not bypassed (a describe alias body is not itself a test callback; existing boundaries for module-scope opens inside describe stay documented);
  - a scanner note (warning line, exit code still 0? or a `[alias-test]` informational note) when a `const x = … test …` / `describe` binding is found? Prefer: alias calls are now scanned, so no warning needed for followed bindings; for un-followable alias forms (e.g. imported alias or reassigned variable) document the boundary and emit nothing (no false positives). Keep `--self-test` cases: pixelTest with 2 opens fails `[multi-open]`; aliased describe loop declares tests; `const skipTest = test.skip; skipTest(...)` one open OK; alias with a member call like `foo.test` is not treated as alias; import alias `import { test as t }` — handle? `import { test as t } from "nsh/test"` / `import { test as pixelTest } from "nsh/test"` is a very common pattern too; support named import aliases for `test`/`it`/`describe` from `nsh/test` if simple (token scan of `import { ... } from "nsh/test"`).
  - update the gate header rule text + boundaries section.
- `research/testing-practice.md` §Boundaries / §Rule: remove the stale "alias calls invisible" boundary (if listed) and state followed alias forms vs remaining ones (reassigned/namespace/computed member).
- `INTEGRATION.md` Testing section: one sentence that aliases (`const pixelTest = cond ? test.skip : test`, `import { test as t }`) are followed; still update self-test count (31 → N) wherever it appears (AGENTS.md testing bullet, INTEGRATION Testing section + next-release note, research).
- Self-test new cases (aliased test with 2 opens fails, aliased test one open OK, aliased describe declaring tests OK, import alias, non-alias member not misread).
- No new release tag in this change (deferred to the next release change); version stays sg-v2.13.1.

## Out of scope

- Reassigned bindings, namespace imports (`import * as T from "nsh/test"; T.test(...)`), computed members, helper functions that call `test(` (documented boundaries).
- Consumer-repo edits (noted on #203).
