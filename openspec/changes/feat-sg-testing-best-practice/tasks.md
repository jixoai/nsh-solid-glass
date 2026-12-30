# Tasks: feat-sg-testing-best-practice

Owner 2026-12-31 (nsh#9240). Test/docs/gate-only on top of `sg-v2.12.0` (`fd32d9d`); issue #196.

- [ ] `scripts/check-test-practice.mjs`: token-based scanner (comments/strings ignored) over `*.test.ts(x)`: >1 `open(` per `test`/`it` body fails; `open(` in `for`/`while`/`do`/`.forEach`/`.map` inside a test body or module scope fails (loop declaring `test(...)` cases allowed with one open per case); `open(` in `beforeAll`/`afterAll` fails; `beforeEach` once allowed; `--self-test` proves every rule and good patterns; header docs + exit codes.
- [ ] `scripts/check-test-practice.mjs` wired into `.github/workflows/ci.yml` (gate + `--self-test`).
- [ ] Refactor all 79 test files to one `open()` per test: split 71 multi-open tests (230 calls) into per-scenario `test(...)`; convert 7 loop/`forEach` open tests (`App.test.tsx`, `pages/mobile.test.tsx`, `sg/layout.test.ts`, `sg/intent.test.tsx`, `sg/native-shell.test.tsx`, `sg/unified-shell.test.tsx`, `sg/sidebar-blur.test.tsx`, `sg/kit/...`) to `for (...) test(...)`; no `beforeAll` opens; assertions/selectors/fixtures unchanged; document any split that cannot be one-to-one.
- [ ] `research/testing-practice.md`: nsh#9240, maintainer reply (huacnlee 2026-12-30T14:51:10Z), measurements (~8.3 GB 139 opens, 252 hosts ~40 GB panic), runner facts (`crates/nsh-testing/src/run.rs` `close_apps_since`, `crates/nsh-cli/src/test_host.rs`), the rule, `--target` cost boundary, upstream absence of `app.close()`.
- [ ] `INTEGRATION.md` Testing section for consumers + `AGENTS.md` rule bullet + gate/counts; README ×12 test counts; counts consistent with actual `nsh test .` output.
- [ ] Gates: `node scripts/check-test-practice.mjs` (+ `--self-test`), `nsh check`, `nsh test .`, `nsh build`, all existing gates (contracts, coverage, i18n, neutrality, corners, motion, version, scroll-gutter, icon, lazy-loading, lint, `git diff --check`).
- [ ] PR with marker `🤖jixoai/nsh-solid-glass@tube95⌨️`; independent review P0=0/P1=0; merge; archive; ledger.
