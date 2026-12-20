# Change: sg kit Batch 2 — editor and rich-content wrappers

## Why

Consumers still import raw headless `nsh/base` `Editor`, `RichEditor` and
`TextView` and rebuild the same glass field/panel chrome and token part styles
per app (issue #91). The demo's reference pages are not part of the versioned
public layer, so those wrappers belong in `src/sg/kit`.

## What Changes

Add Solid Glass public wrappers (theme tokens, materials, continuous/concentric
corners, shared motion, prop-driven labels, ref/callback forwarding, live
Preview catalog entries, INTEGRATION inventory and tests) for:

- **Code editor:** `Editor` over `nsh/base` `Editor` — glass field surface,
  focus edge, and token-based gutter/line-number/active-line/selection/caret/
  search/diagnostic/completion/inline-completion part styles; every prop and
  the `EditorRef` pass through.
- **Rich document editor:** `RichEditor` over `nsh/base` `RichEditor` — glass
  field surface, token document typography (nodes) and marks, task checkbox and
  table/selection chrome; session, ref, placeholder(s), bubble menu, content
  layer and callbacks pass through.
- **Text view:** `TextView` over `nsh/base` `TextView` — glass panel surface and
  token reading styles; markdown/html/document, extensions, render hooks,
  callbacks and the ref pass through; static `parse`/`parseHtml`/`plainText`
  stay attached to the wrapper.

## Impact

Additive public exports on top of `sg-v1.8.1`; existing components and the
theme/motion/runtime pins stay unchanged. Runtime stays nsh `0.10.1`
(`b799cb0`). No version/tag bump is made in this change; a downstream release
flow tags the public-surface change.
