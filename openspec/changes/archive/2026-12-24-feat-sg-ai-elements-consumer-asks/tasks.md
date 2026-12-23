# Tasks: feat-sg-ai-elements-consumer-asks

Additive AI-elements consumer asks from the first-consumer alignment. Open
as PR #147; no tag; leave open.

- [x] `Suggestion`: additive `layout?: "pills" | "rows"`, `rowMinHeight?: number`
  (default 44), `SuggestionOption.description?` (rows only) and
  `SuggestionOption.testID?` (both layouts); pills values unchanged.
- [x] `AttachmentMedia`: additive `children?: JSX.Element` rendered inside the
  clipped square for `variant="image"` when not uploading; spinner/icon
  fallbacks unchanged.
- [x] `MessageHeader`/`MessageFooter`: additive `testID?: string` on props and
  root `View`.
- [x] Live fixture `src/sg/kit/ai.fixture.tsx`: rows `Suggestion` (56 pt,
  per-item testIDs, one with description), pills object `Suggestion` (proves
  description stays rows-only and per-item testID works in pills),
  `AttachmentMedia variant="image"` child/uploading/icon-only boxes,
  header/footer testIDs.
- [x] Tests `src/sg/kit/ai.test.tsx`: suggestions rows press/selection/
  description/testIDs; image child mounts and no icon, uploading spinner with
  no child; header/footer testIDs reachable. Existing tests unchanged (the
  rows fixture uses distinct labels so old selectors stay unambiguous).
- [x] Preview: `Suggestion` `pills`/`rows` variants in `src/preview/manifest.ts`
  and `src/preview/specimens/ai.tsx`; en/zh-CN `locales/preview-catalog.*.yml`
  keys (`catalog.variant.pills`/`rows`, `catalog.spec.ai.suggestionRow*`).
- [x] Docs: `AGENTS.md` AI Elements bullet, `INTEGRATION.md` inventory note,
  counts 564 → 567 tests (60 files) in AGENTS/INTEGRATION/README ×12.
- [x] Gates: `nsh check`, `nsh test .`, `nsh build`, every `check-*.mjs`
  `--self-test`, `lint-solid-glass.mjs --root .`, `gen-icon-data --check`,
  `check-upstream-pin --local`, `git diff --check`.
- [x] Commit explicit paths with the release marker; push
  `feat/sg-ai-elements-consumer-gaps`; opened as PR #147.
