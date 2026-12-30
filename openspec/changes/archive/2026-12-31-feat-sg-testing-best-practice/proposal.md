# Change: testing best practice — one app per test (nsh#9240) + check-test-practice gate + suite refactor

On top of `sg-v2.12.0` (`fd32d9d`). Test/docs/gate-only change: no `src/sg/**`
product change, no theme/motion/runtime/version change.

## Why

Upstream `longbridge/nsh#9240` (Owner 2026-12-31: "有必要集成到我们 NSH-Solid-Glass 中，提供成测试的最佳实践"):
under `nsh test`, every `open()` starts an app that the runner closes only when
the test that opened it ends (`crates/nsh-testing/src/run.rs`
`Session::close_apps_since`), and with `--target` each `open()` also starts its
own `DevServer::test_session` + real host process (`crates/nsh-cli/src/test_host.rs`).
One test with 139 sequential `open()` calls peaked at ~8.3 GB under `--target tui`;
four concurrent runs reached 252 tui-hosts / ~40 GB RSS and panicked macOS in the
kernel compressor watchdog. Maintainer reply (huacnlee, 2026-12-30T14:51:10Z):
the fix today is **one app per test** — declare each page/scenario as its own
`test(...)` (`for (const page of pages) { test(`page ${page}`, async () => { const app = await open(...); ... }); }`),
so the runner closes a test's apps before the next test starts, a failure names
its page, and the other pages still run; `beforeAll`-opened apps stay until the
block ends (exception); there is no `app.close()`.

Our suite violates this: 78 test files / 731 tests at base `fd32d9d`; 71 tests call
`open()` more than once (229 `open(` calls inside them, top 11/10/10/9/7; raw textual
`open(` 711 = 710 code + 1 comment), and 6 loop-open sites (77 gate problems: 71
multi-open + 6 loop-open).

## What changes

1. **New gate `scripts/check-test-practice.mjs` (+ `--self-test`, wired into CI)**:
   token-based scanner over every `*.test.ts(x)` file (comments/strings ignored):
   - FAIL if a single `test(...)`/`it(...)` callback body contains more than one
     `open(` call (one app per test);
   - FAIL if `open(` appears inside a loop (`for`/`for await`/`while`/`do`/`.forEach`/`.map`/`.reduce(`)
     within a test body or module scope (loops that declare `test(...)` cases are
     allowed, each case still may open once);
   - FAIL if `beforeAll`/`afterAll` call `open(` (`beforeEach`/`afterEach` once per
     test allowed);
   - `--self-test` proves each rule fires and good patterns pass.
2. **Refactor all 78 test files** (79 on the merged tree after PR #195) to one app per test: split multi-`open()` tests
   into one `test(...)` per app/scenario (keeping the scenario in the test name so
   failures name it), turn loop/`.forEach`/`.map`/`.reduce` matrices into `for (...) test(...)`
   declarations, drop any `beforeAll` opens; assertions, selectors and fixture
   behaviour unchanged; new test counts recorded everywhere.
3. **Document the practice**:
   - `research/testing-practice.md` — nsh#9240 summary, maintainer reply,
     measurements, the rule (one app per test, per-page `test()` in loops, no
     `beforeAll` opens, `beforeEach` ok), why headless CI hides it but `--target`
     pays per process, the upstream boundary (no `app.close()`), and the gate;
   - `INTEGRATION.md` Testing section for consumers (how to structure `open()`
     tests of pages/specimens — the same pattern);
   - `AGENTS.md` one rule bullet + gate description + counts; README ×12 counts;
     `openspec/changes/feat-sg-testing-best-practice`.
4. CI (`.github/workflows/ci.yml`): add `check-test-practice.mjs` and
   `check-test-practice.mjs --self-test` steps.
5. **Consumer root (`--root`)**: `scripts/check-test-practice.mjs --root <consumer-root>`
   (same shape as `scripts/lint-solid-glass.mjs --root`) walks a consumer app's
   `*.test.ts(x)` for the same four rules, skipping `node_modules`/`.git`/`.worktrees`/
   `.nsh`/`dist`/`build`/`target`/`coverage`/`.next`/`out` and auto-skipping any
   directory that is a copy of the sg public layer (`src/sg/version.ts` at its top
   level, e.g. `vendor/nsh-solid-glass` or `third_party/nsh-solid-glass`); exit 0 clean
   / 1 hits / 2 missing root. `--self-test` adds 4 `--root` checks (good root, failing
   root naming file+test, sg copy + ignored dirs skipped, missing root). The
   consumer recipe lives in `research/testing-practice.md` and the `INTEGRATION.md`
   Testing section (`node third_party/nsh-solid-glass/scripts/check-test-practice.mjs --root .`).

## Out of scope

- Running the full suite under `--target tui`/real hosts (16 GB machine; upstream
  measurements cited, boundary recorded).
- No `src/sg/**` product change, no `app.close()` (upstream absent), no
  change to test semantics or assertions.
