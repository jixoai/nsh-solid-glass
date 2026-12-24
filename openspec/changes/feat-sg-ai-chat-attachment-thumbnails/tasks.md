# Tasks: feat-sg-ai-chat-attachment-thumbnails

Default attachment thumbnails for the AI Chat View. Additive on top of
`sg-v2.4.0`; public surface unchanged (no barrel export, no Preview entry, no
version bump/tag); change left open pending review.

- [x] Pure helper `attachmentThumbnailSource(attachment)` +
  `AttachmentThumbnailSource` type in `src/sg/views/ai-chat/view.tsx`:
  `uploading`/`processing` -> spinner, `thumbnailUri` (trimmed, non-empty)
  first, `uri` only for `mimeType` `image/*` (trimmed, lowercase), else icon.
- [x] `AIChatAttachmentCard` uses the kit `AttachmentMedia` in its `image`
  variant only when a usable thumbnail exists (`icon` otherwise so the
  uploading/processing spinner still wins) with an nsh `Image` child
  (`objectFit: "cover"`, `width/height: "100%"`, `accessible={false}`,
  testID `<prefix>-attachment-<id>-thumb`); `onError` records the exact failed
  src (a local signal) and falls back to the type icon; a changed URI retries;
  no timers/rAF; controller still metadata/URIs only.
- [x] Tests: `view.test.tsx` helper-branch unit test (all status/uri/mime
  branches) + live headless fixture `attachments.fixture.tsx` (data-URI
  thumbnailUri -> `image` node 28 pt; image-mime uri fallback; doc icon with
  Canvas and no thumb; uploading/processing spinner with no thumb/Canvas;
  `failImages("data:image/*")` -> icon fallback for the thumbs, spinner still
  wins); 9 -> 11 tests in `view.test.tsx`.
- [x] Preview: `AIChatView` default variant carries an inline-SVG data-URI
  thumbnail attachment + document icon attachment (no network, no new entry);
  `catalog.spec.aiChat.thumbnailName` en/zh-CN keys.
- [x] Contract gate: 12 attachment-thumbnail probes (helper branches,
  image-variant gate, state binding, Image src/cover/testID, src-keyed onError
  fallback, no timers) + 12 self-test negative cases; 248 -> 260 self-checks.
- [x] Docs: `AGENTS.md` AI Chat View bullet (behavior + limits: host URI, no
  cache/bytes, error -> icon), `INTEGRATION.md` attachment recipe + next-release
  migration note + `sg-v2.4.0` tag counts marked as tag-time, `src/preview/README.md`,
  README x12 (585 tests in 62 files; 134/273/36 unchanged).
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`,
  `nsh build`, every `scripts/check-*.mjs` (+ `--self-test`),
  `lint-solid-glass.mjs --root .`, `gen-icon-data.mjs --check`,
  `check-upstream-pin.mjs --local`, `git diff --check`.
- [x] Commit explicit paths with the release marker; push branch
  `feat/sg-ai-chat-attachment-thumbnails`; no PR.
- [ ] Independent review + Owner sign-off before tagging (change left open,
  not archived).
