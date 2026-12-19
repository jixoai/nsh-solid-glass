# Change: inline the public-layer brand icon asset

## Why

Issue #46 (consumer report): `sg-v1.3.0` made `GlassMark` import `src/sg/assets/icon.svg` as a file asset. nsh 0.10.1's
bundler rejects asset-file imports whose file lives outside the app root (`... is outside the app's directory`). Consumers
that keep this repo as a submodule outside the app root — app root `web/`, submodule at
`third_party/nsh-solid-glass` — fail `nsh test`/build. TypeScript module imports from the submodule work; only file-asset imports break.

## What Changes

- Replace the SVG file import in `src/sg/brand.tsx` with an inlined data URI constant in `src/sg/assets/icon.ts` (derived
  from the canonical `assets/icon.svg`), rendered through `<Image src={...}>`. `GlassMark` API (`size`, `testID`) is unchanged.
- Keep `src/sg/assets/icon.svg` byte-identical to `assets/icon.svg`; extend `scripts/check-icon.mjs` to decode and compare
  the inlined data URI with `assets/icon.svg` byte-for-byte, reject file-asset imports (`.svg`/`.png`/…) in `src/sg/**` TS/TSX,
  and update its self-tests (the old SVG-import positive becomes a negative case).
- Update `README.md` / `INTEGRATION.md` / `AGENTS.md`: the public layer contains no file-asset imports and works with
  out-of-app-root submodules (e.g. app root `web/`, submodule at `third_party/nsh-solid-glass`); document how to regenerate the data URI.

## Non-goals

- Changing the brand artwork, layout, theme, or the app-icon raster rules (`assets/icon.png`, `assets/icon-macos.png`).

## Impact

- `src/sg/brand.tsx`, new `src/sg/assets/icon.ts`, `scripts/check-icon.mjs`, docs, icon-gate self-tests; no public API or
  visual change.
