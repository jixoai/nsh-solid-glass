# Tasks: fix-sg-command-cancel

- [x] Extend `CommandProps` and forward `onCancel`, `autoFocus`, `loading`, `searchSuffix`, `searchPrefix` in `src/sg/kit/overlays.tsx` (additive, defaults unchanged).
- [x] Add headless tests: Escape with empty query invokes `onCancel`; `autoFocus` focuses the search field; `loading` hides `empty`; caller `searchSuffix` renders.
- [x] Add Preview `Command` dialog variant (Dialog wrapping Command, closes on cancel) with sample copy in en + zh-CN locales and tests.
- [x] Update INTEGRATION.md command note; run `nsh check`, targeted tests, `nsh test .`, all gates, `nsh build`; commit.
