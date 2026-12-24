# Change: Solid Glass Views — default attachment thumbnails in the AI Chat View

## Why

The AI Chat View shipped in `sg-v2.4.0` renders every attachment in
`AIChatAttachmentCard` as a type icon (`AttachmentMedia size="xs"`), even
though `AIChatAttachment` already carries `thumbnailUri?: string` and `uri?:
string` and the kit's `AttachmentMedia` gained `variant="image"` with
`children` in `sg-v2.3.2`. The first-consumer alignment listed attachment
thumbnails as the remaining gap: a host with a preview image could only work
around it with the `renderAttachment` seam. This change closes the gap
additively: the default card renders a host thumbnail when one is available,
keeps the uploading/processing spinner and the icon fallback, and never loads
bytes into the controller or the view.

## What Changes

- **Pure decision helper (`src/sg/views/ai-chat/view.tsx`):**
  `attachmentThumbnailSource(attachment)` returns
  `{ kind: "thumb", src } | { kind: "icon" } | { kind: "spinner" }`.
  Precedence: `status` `uploading`/`processing` -> `spinner` (the kit
  `AttachmentMedia` spinner wins over any URI), then a non-empty
  `thumbnailUri`, then `uri` only when `mimeType` starts with `image/`,
  otherwise `icon`. Whitespace-only URIs are ignored. The type
  `AttachmentThumbnailSource` is exported from the module (not the barrel).
- **Default attachment card (`AIChatAttachmentCard`):** the media square is
  the kit `AttachmentMedia` in its `image` variant (only when a usable
  thumbnail exists; `icon` otherwise, so the uploading/processing spinner
  still shows) with an nsh `Image` child (`objectFit: "cover"`,
  `width/height: "100%"`, filling the 28 pt square, `accessible={false}`,
  testID `<prefix>-attachment-<id>-thumb`). `Image.onError` records the exact
  failed src in a local signal and the card falls back to the type icon —
  never a broken image box; a changed URI retries. No timers/rAF. The
  controller still carries metadata and host URIs only, no local image cache,
  no byte loading; `renderAttachment` still wins.
- **Preview:** the `AIChatView` default variant's first user message carries
  an inline-SVG data-URI attachment (thumbnail) and a plain document
  attachment (icon fallback); new `catalog.spec.aiChat.thumbnailName` en/zh-CN
  keys; no new Preview entry and no network.
- **Tests:** `view.test.tsx` gains the helper branch unit test and a live
  headless fixture (`attachments.fixture.tsx`) proving the thumb, icon,
  uploading/processing spinner and `failImages` (`onError`) icon fallback;
  9 -> 11 tests in `view.test.tsx`, full suite 583 -> 585 tests in 62 files.
- **Contract gate:** 12 attachment-thumbnail probes + self-test negative cases
  (260 self-checks, 248 -> 260): `AttachmentMedia` image variant gated on a
  usable thumbnail, state bound to the attachment status, `Image` with the
  cover fit and prefixed thumb testID, `onError` fallback keyed by src, no
  timers, and the helper's spinner/thumbnailUri/image-mime/icon branches.
- **Docs:** `AGENTS.md` AI Chat View bullet, `INTEGRATION.md` attachment
  recipe + next-release migration note, `src/preview/README.md`, README x12
  counts (585 tests in 62 files; 134 entries / 273 components / 36 modules
  unchanged; 260 self-checks). No version bump, no tag, no archived change.

## Limitations (recorded honestly)

- No local image cache and no byte loading: the host supplies a reachable URI
  (`data:` works offline; `https:` hosts need the consumer's
  `capabilities.network` grant). The image is drawn at the media square size
  with `objectFit: "cover"`, so a non-square thumbnail is cropped to its centre.
- `Image` error reporting is the platform's `onError`; a broken URI falls back
  to the type icon, not to a placeholder.
- A card reused by a recycling list with the same attachment instance does
  not reset its error state; a changed URI (a new `src`) retries.

## Capabilities

### New Capabilities
- `ai-chat-view`: default attachment thumbnail rendering rules.

### Modified Capabilities
- none.
