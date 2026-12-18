# Proposal: baseline — nsh 0.10 pin, upstream hash-pin, CI

Refs #1. Tracking #5.

## Why

The repo is pinned to nsh `main` `4e95ae5` (the 0.3.0 era) and fails against the installed `nsh 0.10.0 (138a434)`:
`nsh check` reports one type error (`Collections.tsx:320`, `listMarker` removed from `RichEditorStyles`), `nsh test` has two
stale template tests, and the docs still claim the release only exposes 35 of 75 components. The Solid Glass theme was
transcribed once with no upstream commit record, so drift from `deeplethe/solid-glass` is invisible. There is no CI.

## What changes

- Fix the nsh 0.10 type break in `Collections.tsx` (`bulletMarker` / `orderedMarker`) and replace the two template tests
  with real assertions so `nsh test` passes.
- Move the runtime pin to **nsh 0.10.x** (`0.10.0 (138a434)`): update README, AGENTS, `scripts/check-nsh-release.mjs`,
  and the hard-coded `0.3.0` / `4e95ae5` copy in `AppShell.tsx`, `Overview.tsx`, `Platform.tsx`, `Coverage.tsx`.
- Add an upstream **hash-pin**: `theme/solid-glass.lock.json` records the `deeplethe/solid-glass` commit and the
  `src/solid-glass.css` blob SHA + SHA-256; `scripts/check-upstream-pin.mjs --check` verifies drift (non-zero exit on
  drift), `--update` refreshes the lock; `theme/solid-glass.json` is reconciled with the pinned CSS (1:1 resolved token
  values, missing tokens added) and checked by the script.
- Add minimal CI: `.github/workflows/ci.yml` runs `nsh check`, `nsh test`, `nsh build`, and the upstream pin check.

## Non-goals

- Replacing the gallery or product screens.
- Adding a release pipeline or deployment.
- Rewriting the fork research (handled by `feat-native-glass`).

## Success criteria

- `nsh check` exit 0; `nsh test` exit 0 with meaningful tests (not the old "counts taps" template); `nsh build` passes.
- No stale `0.3.0` / `4e95ae5` runtime copy remains in README/AGENTS/src.
- `node scripts/check-upstream-pin.mjs --check` passes against the pinned commit and fails when the lock hash is tampered.
- CI workflow exists and its commands pass locally.
