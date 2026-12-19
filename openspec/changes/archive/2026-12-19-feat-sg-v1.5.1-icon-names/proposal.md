# Change: Solid Glass v1.5.1 icon names

## Why

Consumer navigation needs `filter`, `eye` and `eye-off` in the public `IconName` union (issue #62). The
table already has `list-filter`, which is a different glyph and cannot replace `filter`; the remaining two
names are missing entirely. Until they are generated, consumers must keep rendering those three glyphs
through button slots instead of direct icon names.

## What Changes

- Add `eye`, `eye-off` and `filter` to the Lucide 1.61.0 source list in `scripts/gen-lucide.mjs` and regenerate
  `src/sg/lucide.ts` with `node scripts/gen-lucide.mjs --write` (generated table 141 → 144 entries; source list 126 → 129). All three are read from
  the pinned `lucide-static@1.61.0` package; no hand-drawn paths and no new alias.
- Extend `src/sg/icon.fixture.tsx` and `src/sg/Icon.test.tsx` so the three names are typed `IconName` members,
  exist in the generated table and render through the Canvas path.
- Bump `SG_VERSION` / `nsh.json` to `1.5.1`; update the current pin/tag wording in README, AGENTS and
  INTEGRATION (the `sg-v1.5.0` history and its Glass Shell entries remain).
- No component, prop, theme token, motion, layout or runtime change.

## Impact

- Additive public surface only (`IconName` gains three existing Lucide icons); existing names and drawings are
  unchanged. Release tag `sg-v1.5.1` is a patch on top of `sg-v1.5.0`. Runtime stays nsh `0.10.1` (`b799cb0`).
