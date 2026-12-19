# Change: harden the icon gate and wire the icon-data check into CI

## Why

Issue #50 (review follow-ups for PR #49 / #46): the `check-icon.mjs` asset-import scan is a text regex and misses valid
TS forms (dynamic `import()`, `export * as ns from`, `?raw` query, uppercase `.SVG`, imports not at line start, comments
between `import` and the identifier), and it does not verify that `BRAND_ICON_SRC` is actually exported. The generator's
`--check` is not in CI, and brand-source problems repeat the file prefix.

## What Changes

- Harden `scripts/check-icon.mjs`:
  - reject every asset-file import form in `src/sg/**` TS/TSX (dynamic import, `export … from`, query suffix, any case,
    any position, comments/whitespace), without false positives in comments/strings;
  - require `src/sg/assets/icon.ts` to export `BRAND_ICON_SRC` and keep the decoded byte/SHA-256/byte-count equality with
    `assets/icon.svg`; keep/expand `--self-test` red cases for each bypass shape;
  - deduplicate the `src/sg/brand.tsx:` prefix in reported problems.
- Add `node scripts/gen-icon-data.mjs --check` to `.github/workflows/ci.yml`.
- Refresh the preview-catalog `GlassMark` copy (en/zh-CN) so it names the generated data URI in
  `src/sg/assets/icon.ts` instead of the old SVG asset (issue #50 P2-1).
- Update docs/tests where wording changes; keep the public layer asset-import-free.

## Non-goals

- Changing the icon artwork, `GlassMark` API, or the inline data URI format.

## Impact

- `scripts/check-icon.mjs`, `.github/workflows/ci.yml`, related tests/docs; gate-only, no public API or visual change.
