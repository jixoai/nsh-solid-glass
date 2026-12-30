# Testing-practice spec (one app per test, nsh#9240)

## ADDED Requirements

### Requirement: one app per test

Every `test(...)`/`it(...)` callback MUST call `open(` at most once (directly or
via a helper called once). Scenarios that open several apps MUST be separate
`test(...)` declarations; matrices of pages/scenarios MUST be declared as
`for (...) test(...)` cases (one `open()` inside each case), not a loop of
`open()` calls inside one test.

#### Scenario: the gate catches a multi-open test
- **WHEN** a test file has a `test("x", async () => { const a = await open(...); const b = await open(...); })`
- **THEN** `node scripts/check-test-practice.mjs` exits 1 naming file and test

#### Scenario: the gate catches a loop of opens
- **WHEN** `open(` appears inside `for`/`for await`/`while`/`do`/`.forEach`/`.map`/`.reduce(` in a test body or module scope
- **THEN** the gate exits 1; a `for (const page of pages) test(\`page ${page}\`, async () => { await open(...); })` passes with one open per test

#### Scenario: no opens in beforeAll/afterAll
- **WHEN** `beforeAll(` or `afterAll(` callback contains `open(`
- **THEN** the gate exits 1; `beforeEach(async () => { app = await open(...); })` with one `test` passes

### Requirement: the repository suite follows the practice

Every test in the repository follows the one-app-per-test rule, the suite still
reports the same fixture semantics (all scenarios preserved, names carry the
scenario), and the test counts in `AGENTS.md`, `INTEGRATION.md`, README ×12 and
the gate outputs agree.

### Requirement: the gate runs on a consumer root
- **WHEN** `node scripts/check-test-practice.mjs --root <consumer-root>` runs on an app
  that carries the Solid Glass layer (a submodule or vendored copy)
- **THEN** it walks the root's `*.test.ts`/`*.test.tsx`, skips `node_modules`/`.git`/
  `.worktrees`/`.nsh`/`dist`/`build`/`target`/`coverage`/`.next`/`out` and skips any
  directory holding `src/sg/version.ts` at its top level (the pinned layer copy), fails
  a multi-open consumer test naming file and test, and exits 2 on a root that is not a
  directory; `--self-test` proves the good root, the failing root, the sg-copy skip and
  the missing root.

### Requirement: consumers are told the practice

`research/testing-practice.md` and the `INTEGRATION.md` Testing section state
the rule, cite `longbridge/nsh#9240` and the maintainer reply, record the runner
behaviour (apps close at test end; `--target` pays per host/dev server; no
`app.close()`), give the consumer `--root` recipe (path differs per consumer
`vendor/` vs `third_party/`, wired next to `lint-solid-glass.mjs --root .`), and
`scripts/check-test-practice.mjs` runs in CI with `--self-test`.
