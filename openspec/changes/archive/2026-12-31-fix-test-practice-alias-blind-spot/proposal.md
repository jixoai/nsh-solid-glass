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
  - collect simple scoped `test`/`it` bindings (`const pixelTest = cond ? test.skip : test;`, `const t = test;`, `const skipTest = test.skip;`, logical fallback, multi-declarator, type-annotated, and named import alias `import { test as t } from "nsh/test"`); a binding whose RHS is a member other than the small `skip`/`only`/`todo` marker set is not an alias;
  - `testCalls()` treats a call whose callee resolves to a test alias as a test call (with `.skip`/`.only`/`.todo` modifiers allowed), so `[multi-open]`/`[loop-open]`/`[block-open]`/`[hook-open]` scanning apply inside its callback and the loop-declared test allowance recognises `for (...) aliasTest(...)`;
  - bindings are scoped: a nested binding of the same name (nested `const`/`let`/`var`/destructuring, function/arrow parameter including `...rest`, `t?: T` and defaults, `function` name, `catch` parameter, reassignment) shadows an outer alias only inside its own block/function body; sibling and enclosing scopes never shadow each other; used-before-declaration and `var` hoisting are not modelled (documented boundary);
  - `describe` bindings are not tracked: a describe block is not a test callback, literal `test(...)` calls inside it are scanned as usual, and an `open(` directly in a describe body is not flagged (existing boundary);
  - no warning line: alias calls are scanned, and un-followable alias forms are documented boundaries that emit nothing (no false positives).
  - update the gate header rule text + boundaries section.
- `research/testing-practice.md` §Boundaries / §Rule: remove the stale "alias calls invisible" boundary (if listed) and state followed alias forms vs remaining ones (reassigned/namespace/computed member).
- `INTEGRATION.md` Testing section: one sentence that aliases (`const pixelTest = cond ? test.skip : test`, `import { test as t }`) are followed; still update self-test count (31 → N) wherever it appears (AGENTS.md testing bullet, INTEGRATION Testing section + next-release note, research).
- Self-test new cases (aliased test with 2 opens fails; aliased test one open OK; import alias; type-annotated/semicolon-less/multi-declarator/arrow-in-condition; default and arrow parameters, shadowed names, same-name aliases; non-alias member not misread).
- No new release tag in this change (deferred to the next release change); version stays sg-v2.13.1.

## Out of scope

- Reassigned bindings, namespace imports (`import * as T from "nsh/test"; T.test(...)`), computed members, helper functions that call `test(`, `var` hoisting and use-before-declaration (documented boundaries).
- Consumer-repo edits (noted on #203).
