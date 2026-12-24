# AI Chat View spec (default attachment thumbnails)

## ADDED Requirements

### Requirement: Attachment thumbnail source decision

The view SHALL decide the default attachment card's media through the pure
`attachmentThumbnailSource(attachment)` helper, which returns
`{ kind: "thumb", src }`, `{ kind: "icon" }` or `{ kind: "spinner" }`.

#### Scenario: Uploading or processing wins

- **GIVEN** an `AIChatAttachment` with `status` `"uploading"` or `"processing"`
  and any `thumbnailUri`/`uri`
- **WHEN** `attachmentThumbnailSource` is called
- **THEN** it returns `{ kind: "spinner" }` and the card shows the kit
  `AttachmentMedia` spinner (no thumbnail node, no icon).

#### Scenario: Host thumbnail first

- **GIVEN** an attachment (not uploading/processing) with a non-empty
  `thumbnailUri`
- **WHEN** the card renders
- **THEN** the helper returns `{ kind: "thumb", src }` using `thumbnailUri`
  (regardless of `mimeType`/`uri`).

#### Scenario: Image URI fallback

- **GIVEN** no non-empty `thumbnailUri`, a non-empty `uri` and a `mimeType`
  starting with `image/` (case-insensitive, trimmed)
- **WHEN** the helper is called
- **THEN** it returns `{ kind: "thumb", src }` using `uri`; a non-image or
  untyped `uri` is never returned as a thumb.

#### Scenario: Icon fallback

- **GIVEN** no usable URI (or a whitespace-only URI and no image-mime `uri`)
- **WHEN** the card renders
- **THEN** the helper returns `{ kind: "icon" }` and the card shows the type
  icon (`AttachmentMedia` icon variant), with no thumb node.

### Requirement: Default card thumbnail rendering and error fallback

`AIChatAttachmentCard` SHALL render the thumbnail through the kit
`AttachmentMedia variant="image"` and an nsh `Image` child, and fall back to
the type icon when the image fails to load.

#### Scenario: Thumbnail renders in the media square

- **GIVEN** an attachment with a usable thumbnail URI (a `data:` URI offline or
  a host URI reachable by the app)
- **WHEN** the card mounts
- **THEN** the media square is `AttachmentMedia variant="image"` with an nsh
  `Image` child carrying `testID="<prefix>-attachment-<id>-thumb"`,
  `objectFit: "cover"`, `width: "100%"`, `height: "100%"`,
  `accessible={false}` and the host URI as `src`; the row still keyed on the
  attachment id and `uploading`/`processing` drop the thumb; the controller
  holds metadata/URIs only (no bytes, no cache, no timers/rAF).

#### Scenario: Image load error

- **GIVEN** an image whose `onError` fires (for example the headless
  `failImages` route)
- **WHEN** `onError` runs
- **THEN** the card records the exact failed src and falls back to the type
  icon (the Canvas icon is present, the thumb node is gone); a changed URI on
  the next render retries; the uploading/processing spinner is unaffected.

#### Scenario: Host override still wins

- **GIVEN** a host sets `renderAttachment`
- **WHEN** an attachment part renders
- **THEN** the host's node replaces the default card (the thumbnail logic does
  not run).

### Requirement: Preview, tests and gates

- **WHEN** the Preview `AIChatView` entry is browsed
- **THEN** the default variant's first user message includes a thumbnail
  attachment (inline data URI, no network) and a document attachment (icon
  fallback); no new entry is added and `catalog.spec.aiChat.thumbnailName` is
  localized in en and zh-CN.
- **WHEN** gates run
- **THEN** `check-kit-contracts.mjs` pins the helper's four branches, the
  image-variant wiring, the status precedence, the `Image` src/cover/testID,
  the `onError` src-keyed fallback and the no-timer rule (12 probes + self-test
  negative cases; 248 -> 260 self-checks) and `view.test.tsx` covers helper
  branches plus a live fixture for thumb/icon/spinner/onError (585 tests in 62
  files).
