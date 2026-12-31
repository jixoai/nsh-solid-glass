# Testing-practice alias spec

## ADDED Requirements

### Requirement: alias-defined test bindings are followed

`scripts/check-test-practice.mjs` MUST resolve simple scoped aliases of `test`/`it` (direct bindings such as `const t = test;`, `?:` ternaries such as `const pixelTest = cond ? test.skip : test;`, logical fallbacks, multi-declarator and type-annotated declarators, and named import aliases such as `import { test as t } from "nsh/test"`) and scan calls through them as test calls: a multi-open callback behind an alias fails `[multi-open]`, and a loop that only declares aliased tests is allowed (one `open(` per test). Bindings are scoped: a nested binding of the same name (including function/arrow parameters and destructured bindings) shadows an outer alias only inside its own block/function body, never its sibling or enclosing scope, and two same-name aliases are both followed.

`describe` bindings (`const nativeSuite = target.macos ? describe : describe.skip;`) need no alias tracking: a describe block is not a test callback, literal `test(...)` calls inside it are scanned as usual, and an `open(` directly in a describe body is not flagged.

#### Scenario: aliased test with two opens fails
- **WHEN** a file declares `const pixelTest = cond ? test.skip : test;` and calls `pixelTest("x", async () => { await open(A); await open(B); })`
- **THEN** `check-test-practice.mjs` exits 1 reporting `[multi-open]` at that call.

#### Scenario: alias with one open passes
- **WHEN** an aliased test callback calls `open(` once
- **THEN** the gate reports clean.

#### Scenario: scoped bindings do not hide real tests
- **WHEN** an alias is declared at module scope and a function has a default parameter, an arrow single-parameter or a destructured parameter of the same name, or a function declares its own same-name alias
- **THEN** the outer alias keeps being followed outside that function body, and each same-name alias is followed inside its own function.

### Requirement: remaining alias forms are documented

Unfollowed alias forms (reassigned bindings, namespace imports or namespace member calls, computed members, test modifiers other than `skip`/`only`/`todo`, helper functions that call `test(`, arrow/function-valued bindings, `var` hoisting and use-before-declaration) MUST be listed as boundaries in the gate header, `research/testing-practice.md` §Boundaries and `INTEGRATION.md`'s Testing section; `--self-test` proves the followed forms and that a non-test member call is not misread.
