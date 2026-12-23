# Change: AI Elements consumer asks (first-consumer alignment)

Additive follow-up to the first-consumer alignment recorded in
`openspec/changes/feat-sg-ai-chat-view/proposal.md` (consumer issue #604 in
the host repo; alignment on sg#139). Three small asks that the consumer's
AI-Elements adoption hit, all inside `src/sg/kit/ai.tsx`:

1. **`Suggestion` row/touch layout + per-item testID** — the consumer's
   welcome screen wants 56 pt welcome rows over the 44 pt mobile touch floor,
   while the kit only offered compact pills (~26–28 pt). Add
   `layout?: "pills" | "rows"` (default `"pills"`), `rowMinHeight?: number`
   (default 44), `SuggestionOption.description?` (rows-only second line) and
   `SuggestionOption.testID?` (both layouts).
2. **`AttachmentMedia` renders image children** — the `variant="image"` doc
   promised an `Image` child would fill the square, but the body ignored
   children and always drew the type icon, so the consumer could not render
   `Image`/`Skeleton` thumbnails inside the attachment slot. Add
   `children?: JSX.Element`, rendered inside the clipped square when
   `variant="image"` and not uploading.
3. **`MessageHeader`/`MessageFooter` `testID`** — consumer selector parity
   when wrapping rows; add `testID?: string` on both props and pass it to the
   root `View`.

## Why

The consumer app adopts the existing AI Elements (`Message`, `Bubble*`,
`Reasoning`, `Tool`, `Trace`, `StepGroup`/`StepRow`, `Marker`,
`Attachment*`, `Tag`, `ComposerFooter*`, `StatusGlyph`/`DotLoader`/
`TurnStatus`, `Suggestion`) and its transcript/composer slices are already
running on them; the three gaps are the only things forcing local wrappers.
All changes are additive: no existing API, default or metric changes.

## Non-goals

- No new public export, module, component or theme token.
- No change to the pills layout values (pins `check-ai-parity.mjs`), the
  upstream defaults, `AttachmentMedia`'s icon fallback or `Suggestion`
  selection semantics.
- The AI-Chat View design spike under `src/sg/views/ai-chat/` is untouched
  and remains unexported.

## Plan

- `src/sg/kit/ai.tsx`: the three additive props and the `rows` layout.
- `src/sg/kit/ai.fixture.tsx` + `src/sg/kit/ai.test.tsx`: live controls and
  three live tests (rows press/selection/description, image/uploading
  children, header/footer testIDs).
- `src/preview/manifest.ts` + `src/preview/specimens/ai.tsx` + both
  `locales/preview-catalog.*.yml`: a `rows` variant for `Suggestion`.
- `AGENTS.md` + `INTEGRATION.md`: component inventory notes and current-state
  test counts (564 → 567 tests, still 60 files); README ×12 test counts.

## Neutrality

Neutral naming stays: "consumer app", no consumer-repo name in tracked files.
