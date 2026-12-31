# Testing-practice alias spec

## ADDED Requirements

### Requirement: alias-defined test/describe bindings are followed

`scripts/check-test-practice.mjs` MUST resolve simple file-level aliases of `test`/`it`/`describe` (ternary or direct bindings such as `const pixelTest = cond ? test.skip : test;`, `const nativeSuite = target.macos ? describe : describe.skip;`, `const t = test;`, and named import aliases `import { test as t } from "nsh/test"`) and scan calls through them as test/describe calls: a multi-open callback behind an alias fails `[multi-open]`, and a loop that only declares aliased tests is allowed (one `open(` per test).

#### Scenario: aliased test with two opens fails
- **WHEN** a file declares `const pixelTest = cond ? test.skip : test;` and calls `pixelTest("x", async () => { await open(A); await open(B); })`
- **THEN** `check-test-practice.mjs` exits 1 reporting `[multi-open]` at that call.

#### Scenario: alias with one open passes
- **WHEN** an aliased test callback calls `open(` once
- **THEN** the gate reports clean.

### Requirement: remaining alias forms are documented

Unfollowed alias forms (reassigned bindings, namespace imports, computed members, helper functions that call `test(`) MUST be listed as boundaries in the gate header, `research/testing-practice.md` §Boundaries and `INTEGRATION.md`'s Testing section; `--self-test` proves the followed forms and that a non-test member call is not misread.
