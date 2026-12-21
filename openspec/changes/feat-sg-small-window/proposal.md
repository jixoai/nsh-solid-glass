# Change: small window shell for login and native dialogs

Owner request (2026-12-21): design a compact "small window" (小窗) shell for
login screens and native dialogs, sibling to `AppShell`/`NativeShell`/
`UnifiedShell`, where the top or bottom band can reveal the native glass
material (macOS vibrancy / Windows backdrop / iOS material, with the Solid Glass
fallback). Several variants are expected. First stage: visual exploration with
the `design` skill on an HTML prototype against a colourful background so the
glass material reads clearly.

## Why

- Login windows, 2FA/OTP prompts and native dialogs are small, focused windows
  that do not fit the full-page shells; today consumers would hand-draw them
  from `Dialog`/`Card` without native window chrome or material.
- A native small window should surface system vibrancy on a header band or a
  footer action bar (or the whole pane), stay readable on backends without a
  backdrop, and follow the same Solid Glass rules (finish at the edge, heavy
  not airy, depth is thickness, one state) plus continuous corners and the one
  motion vocabulary.

## What changes (after design sign-off)

- New public layout module (working name `SmallWindow`, final name TBD after
  design review) exported from `src/sg/index.ts`, with variants for top-glass,
  bottom-glass and whole-window vibrancy, login and native-dialog sizes, and
  the same shared core/labels/nav hooks as the three shells where relevant.
- Preview entries, INTEGRATION matrix row, tests, gates, migration notes.

## Stage 1 (this change, design exploration)

- HTML prototype(s) under `原型/` using the design skill, on a colourful
  multi-colour background simulating the desktop behind a translucent window,
  covering variant directions and login/dialog content, with light/dark and
  interactive controls.
- Record the chosen direction and rationale; implementation is a follow-up
  OpenSpec change / PR.
