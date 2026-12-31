# Testing practice — one app per test (nsh#9240) and the consumer gates

The library's own suite and every consumer app that inherits it follow **one app per test**, the
supported practice after upstream `longbridge/nsh#9240` (recorded with measurements in
`research/testing-practice.md`; contract in `INTEGRATION.md` §5 "Testing practice for consumer apps").

## The rule

1. **One app per test.** A `test(...)`/`it(...)` callback calls `open(` at most once. A scenario that
   needs a second app is a second `test(...)`; keep the scenario in the test name so a failure names
   it.
2. **Matrices declare one test per case.** A loop over pages/platforms/widths declares
   `for (const page of pages) { test(\`page ${page}\`, async () => { const app = await open("./App.tsx"); … }); }`
   — never a loop of `open()` calls inside one test or at module scope.
3. **No `open(` in `beforeAll`/`afterAll`** (those apps stay alive until the block ends).
   `beforeEach` may open once. `describe`, `test.skip`, `test.only`, `test.todo` are fine.
4. **Fixtures and product code do not change.** Splitting is per-app state only: keep every
   assertion and selector. A local helper that does not call `open(` (e.g. `const go = async (app,
   width, label) => …`) is fine.

Why: under `nsh test` every `open()` starts an app the runner closes only when its test ends
(`Session::close_apps_since`); under `--target` each `open()` also starts a dev server + host
process (`crates/nsh-cli/src/test_host.rs`). 139 sequential opens in one test peaked at ~8.3 GB
under `--target tui`; four concurrent runs reached 252 hosts / ~40 GB and panicked macOS. There is no
`app.close()` in nsh 0.11.1. The maintainer's reply (huacnlee, 2026-12-30): declare each page as
its own `test(...)`; the runner closes a test's apps before the next test starts.

## The gate

```sh
node third_party/nsh-solid-glass/scripts/check-test-practice.mjs --root .     # consumer app
node third_party/nsh-solid-glass/scripts/check-test-practice.mjs --self-test  # 75 checks
node scripts/check-test-practice.mjs                                          # this repo
```

`--root <consumer-root>` walks the app root for `*.test.ts`/`*.test.tsx` (skips `node_modules`,
`.git`, `.worktrees`, `.nsh`, `dist`, `build`, `target`, `coverage`, `.next`, `out`, and any copy of
the Solid Glass layer: a directory holding `src/sg/version.ts` at its top level — so the pinned
submodule's own tests are not refactored by the app). Rules:

- `[multi-open]` — a `test`/`it`/`test.skip`/`test.only` callback contains more than one `open(`;
- `[loop-open]` — `open(` inside a `for`/`for await`/`while`/`do`/`.forEach(`/`.map(`/`.reduce(` loop
  that is not only declaring `test(...)` cases;
- `[block-open]` — `open(` inside `beforeAll`/`afterAll`;
- `[hook-open]` — `beforeEach`/`afterEach` calls `open(` more than once.

The scanner is token-based: comments, string/template literals and regex literals are skipped (prose
such as `open(` in a comment or test name does not count); only a plain `open(` identifier call
counts. Simple `test`/`it` aliases are followed (direct bindings, `?:` ternaries, logical fallbacks,
multi-declarator, type-annotated, named import aliases from `nsh/test`) with scoped shadowing
(nested `const`/`let`/`var`/destructuring/parameter/`function`/loop-header declarations shadow only
their own block/function/loop body). Boundaries: helper-indirect opens, template `${…}` code,
`.filter`/`.find` callbacks, reassigned/namespace-member/computed/`test.each`/helper-called
aliases, `--target` not measured locally (the measurements are upstream's, cited).

## Test harness patterns

- Open the real app entry, then drive it by role/label/text/testID: `app.press("label:…")`,
  `app.shows("id:…")`, `app.waitFor("Count: 0")`, `app.accessibility("id:…")`, `app.layout("id:…")`,
  `app.viewStyle("id:…")`. Headless `app.layout` frames are pre-transform and `app.viewStyle` has no
  `translate`/`backdropFilter` — read accessibility state or pure helpers for those.
- Every overlay and control the feature adds gets a live test: press its trigger, press the option
  or item by label, wait for the result, press Escape / outside to close. A test that only waits for
  a heading proves nothing.
- Deterministic time: pass a fixed `now` (the controller/card options accept one) and avoid reading
  the wall clock in assertions.
- The test timeout is 30 s by default (`test("syncs", body, 60_000)` overrides).
- Drive each page/scenario as its own `for (...) test(...)` declaration (a failing page names itself
  and the remaining pages still run).

See `research/testing-practice.md` for the upstream #9240 measurements and every boundary, and
[gates.md](gates.md) for the full consumer gate list.
