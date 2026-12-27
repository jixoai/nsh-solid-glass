# Tasks: feat-sg-search-field

- [x] Implement `SearchField` (+ `SearchFieldLabels`) in `src/sg/kit/consumer.tsx`
  on the kit `Input`, export from `src/sg/index.ts`.
- [x] Preview `SearchField` specimen in `src/preview/specimens/forms.tsx`,
  manifest entry (`covers: ["SearchField"]`), registry group id, en/zh-CN
  `preview-catalog` copy.
- [x] Live tests: `src/sg/kit/search-field.fixture.tsx` +
  `src/sg/kit/search-field.test.tsx` (5 tests) and one panel variant/state test.
- [x] Contract gate rule (v): 12 probes + 12 self-test cases (586 → 598).
- [x] Update state matrix pin (60 entries / 98 pairs / 158 cells), panel rail
  count (139), README ×12, `src/preview/README.md`, `INTEGRATION.md` module row /
  catalog / migration note, `AGENTS.md` bullet and gate description.
- [x] `nsh check`, `nsh test .`, `nsh build`, and every repository gate
  (`check-neutrality`, `lint-solid-glass --root .` + `--self-test`,
  `check-corners`, `check-icon` + `--self-test`, `gen-icon-data --check`,
  `gen-lucide --check`, `check-motion`, `check-i18n`, `check-version` +
  `--self-test`, `check-kit-contracts` + `--self-test`, `check-scroll-gutter` +
  `--self-test`, `check-kit-coverage` + `--self-test`, `check-ai-parity` +
  `--self-test`, `check-contrast` + `--self-test`, `check-upstream-pin --check`,
  `check-lazy-loading` + `--self-test`, `web-boot --self-test`).
- [ ] Independent review (pending).
- [ ] Merge + archive this change (pending).
