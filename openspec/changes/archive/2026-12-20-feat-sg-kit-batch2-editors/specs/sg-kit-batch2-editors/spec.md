# SG kit Batch 2 spec

## Requirement: Editor wrapper
- **WHEN** a consumer renders `Editor` from `src/sg`
- **THEN** the headless `nsh/base` behaviour is preserved (typing, controlled `value`/`onChange`, selections, folds, search, diagnostics, completions, commands and `EditorRef`) while the editor wears a Solid Glass field surface with continuous corners, a focus edge and token-based part styles; the caller's `styles` merge over the kit's part by part, and a default accessible label `"Code editor"` applies when none is given.

## Requirement: RichEditor wrapper
- **WHEN** a consumer renders `RichEditor` from `src/sg`
- **THEN** the session (`createRichEditor`), document nodes/marks, placeholders, bubble menu, content layer, callbacks and `RichEditorRef` are forwarded unchanged while the editor wears a Solid Glass field surface with continuous corners, a focus edge and token document typography, node/mark styles and task checkbox; the default accessible label is `accessibilityLabel ?? placeholder ?? "Rich text editor"`.

## Requirement: TextView wrapper
- **WHEN** a consumer renders `TextView` from `src/sg`
- **THEN** Markdown/HTML/block documents, options, extensions, render hooks (`renderCodeBlock`, `renderImage`, `renderMath`, `renderCustom`, table/code actions), callbacks and `TextViewRef` are forwarded unchanged while the text view wears a Solid Glass panel surface and token reading styles; `TextView.parse`, `TextView.parseHtml` and `TextView.plainText` remain attached and functional, with default accessible label `"Document"`.

## Requirement: Public surface and gates
- Every new export (`Editor`, `RichEditor`, `TextView`) is listed in `src/sg/index.ts`, `src/preview/manifest.ts` covers, `INTEGRATION.md`, and at least one test file; the live Preview entries render real specimens; `check-kit-coverage`, `check-corners`, `check-motion`, `check-i18n`, `check-contrast`, `check-neutrality` and all other gates pass without a version change.
