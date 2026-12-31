# Testing practice — one app per test (upstream `longbridge/nsh#9240`)

This note records the testing rule the Solid Glass suite follows, the upstream issue and
maintainer reply it comes from, and the gate that keeps it. It is the practice for every
`open()` test in this repository and for consumer apps that inherit the Solid Glass layer.

## The upstream issue

Upstream **`longbridge/nsh#9240`** ("testing: `nsh test --target tui` keeps one dev server +
tui-host per `open()` until test end; many opens (or concurrent runs) exhaust memory and panic
macOS"), reported 2026-12-30 against `nsh 0.11.1 (9b9260c)`:

- Under `nsh test`, a test's apps are closed only when the test that opened them ends. The
  runner calls `Session::close_apps_since(mark)` in `crates/nsh-testing/src/run.rs` after the
  test's `afterEach` hooks / at test end; a `beforeAll`-opened app stays until `afterAll`. No
  per-app `app.close()` is exposed to tests.
- Under `--target`, each `open()` starts its own `DevServer` (a 2-worker `nsh-dev-server`
  runtime) and spawns its own real host process (`nsh-app-<pkg>-tui-host` for `--target tui`,
  `crates/nsh-cli/src/test_host.rs` `serve_on`/`start`).
- Measurements from the incident:
  - one 139-`open()` "pages matrix" test under `--target tui`: peak memory footprint
    **~8.3 GB**, wall time ~2m32s;
  - four concurrent runs of the same test: **252** `nsh-app-...-tui-host` processes + 4 `nsh` CLIs,
    ~40 GB resident on a 16 GB machine (median host ~97 MB RSS, ~2545 threads), and the machine
    panicked in the kernel compressor watchdog (`100% of segments limit`).

The maintainer reply (huacnlee, `2026-12-30T14:51:10Z`):

> One app per `open`, kept until the test that opened it ends, is how the runner works on every
> target, so one test with 139 opens keeps 139 apps running. You can release them today by making
> each page a test of its own. The runner closes a test's apps before it starts the next one:
>
> ```ts
> for (const page of pages) {
>   test(`page ${page}`, async () => {
>     const app = await open("./App.tsx", { width: 1440, height: 900 });
>     // assertions on app...
>   });
> }
> ```
>
> A failure then names its page too, and the other pages still run. Opens in a `beforeAll` are the
> exception: those apps stay until the tests of their block have ended.

So the fix today is not `app.close()` (still absent in nsh 0.11.1) — it is **one app per test**.

## The runner facts (pinned nsh 0.11.1, `9b9260c`; the official testing guide)

Read in `longbridge/nsh` `website/docs/testing-and-trace.md` ("Opening the app", "Grouping tests
and setting them up") and the runner code:

- Each test file runs on an engine of its own; its tests run **one after the other, in order**.
- `open(entry, options?)` starts the app on a fresh engine (never shared state). The apps a test
  opened are **closed when it ends** — before the next test starts.
- `beforeAll`-opened apps stay open for the block's tests and are closed after its `afterAll`.
  `beforeEach`/`afterEach` run around each test (a `beforeEach` that fails fails the test).
- `describe(name, body)` groups tests and blocks; blocks nest. A test declared inside a test or a
  hook throws.
- `test.skip` / `test.only` / `test.todo`, and `describe.skip`/`.only`, work as in Jest.
- A test fails when it throws, rejects, or exceeds its timeout: **30 s default** (`test("syncs",
  body, 60_000)` sets the millisecond third argument).
- `--target` runs the same tests on the platform's development host instead of headless: each
  `open` starts the app in a window of its own, with a fresh data directory, and pays one host +
  dev server per `open()`.

## Why headless CI hides the cost but `--target` does not

Headless `nsh test` keeps an app per `open()` too, but a headless app is the in-process engine:
139 of them cost memory in one engine process, not 139 host processes and dev servers. CI's
headless runs are therefore cheap enough to hide a single test with many opens. The cost becomes
visible only under `--target` (each `open` spawns a host + dev server), and catastrophic when
concurrent runs multiply the host count (the #9240 panic). Splitting the tests is what releases
each app before the next test starts on **every** target.

## The Solid Glass rule

1. **One app per test.** A `test(...)`/`it(...)` callback calls `open(` at most once. A scenario
   that needs a second app is a second `test(...)`; keep the scenario in the test name so a
   failure names it.
2. **Matrices declare one test per case.** A loop over pages/platforms/widths declares
   `for (const page of pages) { test(\`... ${page}\`, async () => { const app = await open(...); ... }); }`
   — never a loop of `open()` calls inside one test (or at module scope).
3. **No `open(` in `beforeAll`/`afterAll`.** Those apps live until the block ends. `beforeEach`
   may open **once** (one app per test); a second `open(` in a `beforeEach` is a multi-open test.
4. **`describe`, `test.skip`, `test.only`, `test.todo` are fine** (they change grouping, not app
   lifetime) — including through a simple alias (`const pixelTest = cond ? test.skip : test;`,
   `import { test as t } from "nsh/test"`), which the gate follows.
5. **Fixtures and product code do not change.** Splitting is per-app state only: keep every
   assertion and selector. A local module-level helper that does **not** call `open(` (e.g.
   `const go = async (app, width, label) => ...`) is fine.

## The gate: `scripts/check-test-practice.mjs`

```sh
node scripts/check-test-practice.mjs              # scan tracked *.test.ts(x) of this repo
node scripts/check-test-practice.mjs --self-test  # 75 self-test checks (both modes)
node scripts/check-test-practice.mjs --root <consumer-root>   # a consumer app / submodule root
```

The gate is a token scanner: comments and string/template literals are skipped (prose such as
`open(` in a comment or a test name does not count), regex literals are skipped, and only a plain
identifier `open` followed by `(` counts (not `foo.open(` or `function open`). Simple `test`/`it`
aliases are followed — bindings (`const t = test;`, `const skipTest =
test.skip;`), `?:` ternaries (`const pixelTest = target.idiom === "terminal" ? test.skip : test;`),
logical fallbacks (`const t = cond && test.skip || test`), multi-declarator
(`const n = 1, pixelTest = test;`), type-annotated (`const pixelTest: typeof test = cond ?
test.skip : test;`) and named import aliases from `nsh/test` (`import { test as t } from
"nsh/test"`) — so `pixelTest("…", async () => { … })` is a test call; `describe` bindings
(`const nativeSuite = target.macos ? describe : describe.skip;`) need no alias (a describe body
is not a test callback; literal `test(...)` inside it is scanned as usual); a member such as
`obj.test` (or `const foo = obj.test`) is not an alias. Rules:

- `[multi-open]` — a `test(...)`/`it(...)`/`test.skip`/`test.only` callback contains more than
  one `open(` call;
- `[loop-open]` — `open(` appears inside a `for`/`while`/`do`/`.forEach(`/`.map(` loop, unless the
  loop only *declares* `test(...)` cases (each case may open once);
- `[block-open]` — `open(` inside a `beforeAll`/`afterAll` callback;
- `[hook-open]` — `beforeEach`/`afterEach` calls `open(` more than once.

Exit codes: `0` clean, `1` hits, `2` not a git repository / missing root. CI runs both the gate and
`--self-test`.

### Consumer projects

A consumer app that carries the Solid Glass layer as a git submodule or a vendored copy
(`third_party/nsh-solid-glass`, `vendor/nsh-solid-glass`, …) can run the same gate on its own
tests:

```sh
node third_party/nsh-solid-glass/scripts/check-test-practice.mjs --root .
node third_party/nsh-solid-glass/scripts/check-test-practice.mjs --self-test
```

Wire it in the consumer CI next to the existing style lint:
`node third_party/nsh-solid-glass/scripts/lint-solid-glass.mjs --root .`. The deep link differs per
consumer (`vendor/` vs `third_party/`) — use whatever directory the submodule/vendored copy lives
in. In `--root` mode the gate walks the consumer root for `*.test.ts`/`*.test.tsx`, skipping
`node_modules`, `.git`, `.worktrees`, `.nsh`, `dist`, `build`, `target`, `coverage`, `.next` and
`out`, and **auto-skips any directory that is a copy of the sg public layer** (a directory holding
`src/sg/version.ts` at its top level, such as `vendor/nsh-solid-glass` or
`third_party/nsh-solid-glass`): pinned copies there are not the consumer's own code and are not
refactored by it. `--self-test` proves the good-root, failing-root and sg-copy-skip cases.

## The refactor this repo made

At base `fd32d9d` (`sg-v2.12.0`): 78 test files, 731 tests; raw textual `open(` 711 (710 code + 1
comment). 71 tests called `open()` more than once — 229 `open(` calls inside them, top 11/10/10/9/7 —
and 6 loop/`.forEach` open sites in tests: `App.test.tsx` (3), `src/pages/mobile.test.tsx` (1),
`src/sg/layout.test.ts` (1), `src/sg/native-shell.test.tsx` (1). (`src/sg/intent.test.tsx`'s
loop-declared `onItemIntent` test was a `[multi-open]`, not a loop site — its loop only declares
tests; its body still opened a second app for back routing.) The gate reported 77 problems (71
`[multi-open]`, 6 `[loop-open]`).

The refactor split each multi-open test into one `test(...)` per app/scenario, converted the loops
to `for (...) test(...)` declarations and `mobile.test.tsx`'s `sweep()` helper into a
`for (const page of labels) test(...)` declaration (22 pages × 4 widths/locales = 88 declared
cases; the base file had 4 sweep tests opening 22 apps each). Assertions, selectors and fixtures
are unchanged. The rebase base was `a801b88` (`refactor-navpage-back` PR #195 + `fix-native-windows-left-rail`
PR #199; the suite is merged onto `sg-v2.13.0`, `4f69a40` — #199's new/changed tests are
one-app-per-test compliant or split): on the merged tree the suite is **1001 tests in 79 files**
(all passing, headless, `nsh test .`), contract gate 804 self-checks at the merged tree (808 on the current tree after the Android docs guard also scans the skill tree and `llms*.txt`), i18n 3987 keys; the pre-#199
branch head was 999 tests in 78 files and the pre-#195 head 994 in 78.

## Boundaries (recorded, not hidden)

- **Aliases followed, rest not.** A simple `test`/`it` binding is followed: direct
  (`const t = test`, `const skipTest = test.skip`), `?:` ternary
  (`const pixelTest = target.idiom === "terminal" ? test.skip : test;`), logical fallback
  (`cond && test.skip || test`), multi-declarator (`const n = 1, pixelTest = test;`),
  type-annotated (`const pixelTest: typeof test = …`, `const t: typeof test = cond ? test.skip :
  test;`) and named import aliases from `nsh/test` (`import { test as t } from "nsh/test"`). A
  declarator with an annotation but no initializer (`let n: number, pixelTest = test;`) is skipped
  and the rest of the declarator list is still parsed. A call through a test alias (with optional
  `.skip`/`.only`/`.todo`) is scanned as a test call; an arrow inside the ternary condition
  (`pages.some((p) => p.tui) ? test.skip : test`) does not reject the alias (only an
  arrow/function *value* does), and a semicolon-less declaration (`const t = test` followed by
  `t(...)`) still resolves. Bindings are scoped: a nested binding of the same name shadows an
  outer alias only inside its own block/function body, never its sibling or its enclosing scope,
  so two same-name aliases (`function a() { const t = test; … } function b() { const t = test; … }`)
  are both followed, a function-local alias does not leak to a sibling function, and a default
  parameter (`function format(t = 0)`) or arrow parameter (`async t => …`, `(t = 0) => …`,
  `...t`, `t?: T`) shadows only that function's body. Destructured bindings (`const { t } = obj`,
  `function helper({ t })`, `function helper({ a: t })`) shadow too; uninitialized declarations
  (`let t;`, `let t, y;`, `var t;`) shadow their block; loop-header declarations
  (`for (let t = 0; …; …)`, `for (const t of …)`, `for (const t in …)`, `for (const { t } of …)`,
  `for await (const t of …)`) shadow only the loop body; an alias-valued binding of the same name
  (`const t = test` nested inside a function) is itself an alias, not a shadow.
  `describe` bindings (`const nativeSuite = cond ? describe : describe.skip`) need no alias: a
  describe body is not a test callback, literal `test(...)` inside it is scanned as usual, and an
  `open(` directly in a describe body stays unflagged. Remaining alias forms are **not** followed
  (and emit no warning, so they cannot cause false positives): a reassigned binding
  (`let t = test; t = other;`), a namespace import or namespace member call (`import * as T from
  "nsh/test"; T.test(`), a computed member (`obj["test"]`), a `test` member other than
  `skip`/`only`/`todo` (`const e = test.each;`), a helper function that calls `test(` (the call
  site is a plain identifier, not a marker), an alias bound through a call
  (`const t = wrap(test)`) and an arrow/function-valued binding (`const t = (k) => k`). A
  consumer's `pixelTest`, `webFallbackSuite` and `rendererVisibleTest` are followed; its
  `nativeSuite` is a `describe` binding and needs none. `var` hoisting is not modelled: a
  `var t = test` is treated as declared at its assignment (not the top of its function), so a call
  before the `var` line is not followed; an alias declared after its use is likewise not followed
  (declaration order).
- **Syntactic scan.** The gate counts `open(` lexically inside each callback. An app opened only
  through a module-level helper that itself calls `open(` is invisible to the gate (it looks like
  one call site per test). This repository's helpers either take an opened `app` or declare tests
  (`openPage` in `mobile.test.tsx` is called once per `test(...)` callback); review should still
  check helper-indirect opens.
- **Template interpolations.** Code inside a `${...}` interpolation is part of one `template`
  token and is not scanned; the repository has none that call `open(`.
- **Loops covered.** `for`, `for await`, `while`, `do`, `.forEach(`, `.map(` and `.reduce(` are
  loop ranges; a `.filter(`/`.find(` callback that calls `open(` is not a loop range and is counted
  by `[multi-open]` only as one syntactic `open(` in the enclosing test (a lone
  `items.filter(p => open(...))` is not flagged), and an `open(` in a helper called from a loop is
  not seen (the helper-indirect boundary above).
- **Not statically provable, left to review.** A `test` declared inside another `test` or a hook
  (which nsh rejects at runtime) is scanned as a nested test call — the outer test's range also
  includes the inner test's `open(` calls; plain `describe` nesting is legal and scanned normally.
  A module-scope `open(` outside a loop is not flagged (only loop, block and hook opens are rules),
  a `beforeEach` that opens once may share its app with a test that opens nothing, and an app
  opened only through a helper that itself calls `open(` is the helper-indirect boundary above.
  Fixture helpers in this repo take an opened `app` (or declare tests).
- **`--target` is not measured locally.** The 16 GB machine cannot host a full `--target tui`
  suite; the #9240 measurements are upstream's and cited, not re-run here.
- **`app.close()`** does not exist in nsh 0.11.1 (upstream absence). The practice is the
  supported path today; if upstream adds a per-app close, this rule can be relaxed.
