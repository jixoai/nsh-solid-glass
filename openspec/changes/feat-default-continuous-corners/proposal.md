# Proposal: superellipse corners on by default everywhere

Refs #15. Owner directive 2026-12-18: nsh now supports superellipse corners natively — enable them by default across
the whole app.

## Why

nsh 0.10 draws superellipse corners with `borderCurve: "continuous"` (class `corner-squircle`) on iOS, Android, macOS,
Linux and Chromium web. The merged glass slice only enabled it on the `src/sg/materials.ts` surfaces; ~200 direct
`borderRadius` style values across the shell, pages and preview panel and ~20 Tailwind `rounded-*` class strings still
draw circular corners. There is no global nsh switch (per-view style/class only), so "default everywhere" must be
enforced by a single project convention plus a gate.

## What changes

- Add `corners(radius)` (and keep `cornerCurve`) in `src/sg/materials.ts`: one helper returning
  `{ borderRadius, borderCurve: "continuous" }`. Materials use it too.
- Replace every `borderRadius` style value in `src/**` with `...corners(r)` (or pair with
  `borderCurve: cornerCurve`); no rounded View keeps the circular default.
- Add `corner-squircle` to every Tailwind `rounded-*` / `rounded` class string in `src/**` (pills stay pills per nsh).
- Add `scripts/check-corners.mjs` gate: scans tracked `src/**` files and fails on any `borderRadius` not paired with
  `borderCurve`/`corners(` and any rounded class string without `corner-squircle`; wire into CI and document in
  AGENTS/README.
- Update platform copy/README/AGENTS: continuous corners are the app-wide default (Windows/GPUI fall back to circular
  of the same radius).

## Non-goals

- Changing upstream nsh or adding a fork.
- Changing radii values or the pill geometry (pills stay pills).

## Success criteria

- `node scripts/check-corners.mjs` exits 0; red path (planted bare `borderRadius`) exits non-zero.
- `nsh check`, `nsh test`, `nsh build`, `node scripts/check-neutrality.mjs` pass.
- Web + macOS visual evidence shows continuous corners across shell/pages/preview (computed `corner-shape` on web).
