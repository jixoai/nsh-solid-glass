# Tasks: feat-sg-kit-batch2-editors

- [x] Add `src/sg/kit/editors.tsx`: `Editor`, `RichEditor`, `TextView` with SG field/panel surfaces, continuous/concentric corners, focus edge, token part styles and forwarded refs/props/statics.
- [x] Export the three wrappers from `src/sg/index.ts` with the editor/document prop, ref, part-style and value types.
- [x] Wire preview manifest entries, registry renderer and live specimens (`src/preview/specimens/editors.tsx`); add en/zh-CN catalog and spec copy with identical key trees.
- [x] Add `src/sg/kit/editors.fixture.tsx` and `editors.test.tsx` covering live typing, read-only, session edits, markdown render, static parsers and accessible labels.
- [x] Update `INTEGRATION.md` module table and component catalog.
- [x] Run `nsh check`, targeted tests, full `nsh test .`, gates and `nsh build`.
