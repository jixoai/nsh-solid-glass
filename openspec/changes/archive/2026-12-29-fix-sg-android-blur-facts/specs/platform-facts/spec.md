# Android blur/glass facts spec (docs and gate comments)

## Requirement: current-tree docs match the shipped Android policy
- **WHEN** any current-tree doc (`AGENTS.md`, `INTEGRATION.md`, `research/*.md`) or gate comment describes Android backdrop blur, Liquid Glass or HUD material
- **THEN** it states that nsh 0.11.1 draws no `backdropFilter` or `glassEffect` on Android at every API level (longbridge/nsh#8715) and that Solid Glass uses the opaque token fallback there; no `API 31` blur gate, no `Android 13+` native tier, no "CSS on web/Windows/Android" claim remains.

## Requirement: frozen history stays verbatim
- **WHEN** a paragraph is a historical migration note for a release before `sg-v2.10.0` or an archived OpenSpec file
- **THEN** it is not edited.

## Requirement: gate prevents regression
- **WHEN** `scripts/check-kit-contracts.mjs` runs (and `--self-test`)
- **THEN** a check rejects stale Android blur/glass claims in current-tree docs (allowing lines that reference `nsh#8715` or blur-less/opaque/fallback wording), and the rule (x) header comment describes the shipped every-API-level policy.
