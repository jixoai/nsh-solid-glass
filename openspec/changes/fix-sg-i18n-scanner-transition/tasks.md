# Tasks: fix-sg-i18n-scanner-transition

- [x] Extend `scripts/check-i18n.mjs` for JSX expression children, ternary/template object values, `name`/`content` keys, `value`/`name`/`alt`/`children` props, and mixed JSX text with parentheses; add self-tests for each red/green shape.
- [x] Fix any real bare copy the tightened scanner finds in `src/pages`, `src/preview`, `src/shell`, `App.tsx`.
- [x] Address `PageStack` outgoing clone state/scroll: implement best possible preservation or document the contract precisely, add a test pinning the behaviour.
- [x] Add reduced-motion runtime/unit proof (settle mid-transition branch or documented setter absence + contract test).
- [x] Run `nsh check`, targeted tests, `nsh test .`, all gates, `nsh build`; commit.
