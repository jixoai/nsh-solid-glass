# Tasks: fix-sg-bubble-reactions

Merged via PR #168 and released in `sg-v2.9.10` (archived).

Patch on top of `sg-v2.9.9` (Owner screenshot 2026-12-26). No theme/motion/runtime change.

- [x] `src/sg/kit/ai.tsx` `BubbleReactions`: in-flow layout (no absolute/translate overlap), single-pane pill with buttons owning their padding, readable label (13 pt, padding 8/4, min height 28), selected pane without ring clipping; keep `side`/`align`/`onToggle`/accessibility/testIDs.
- [x] Tests: `src/sg/kit/ai.test.tsx` reaction test asserts non-overlap with following sibling + pill height fits text + count press; Preview `BubbleSpecimen` and AI page checked.
- [x] Parity: `research/solid-glass-ai-parity.md` + `scripts/check-ai-parity.mjs` probes updated (`--self-test`).
- [x] Contract gate probes touching `BubbleReactions` updated; docs (`INTEGRATION.md`, `AGENTS.md`, README counts if changed) truthful.
- [x] Gates nsh 0.11.0: `nsh check`, `nsh test .`, `nsh build`, all `scripts/check-*.mjs` + `--self-test`, `lint-solid-glass --root .`, `git diff --check`; commit + push `fix/sg-bubble-reactions`.
- [x] Review follow-ups (PR #168): `side="top"` no longer changes alignment (follows `align`/the Bubble; fixture + test pin a `side="top"` row without `align` inside an end-aligned bubble); `BubbleContent` defaults its `align` to the enclosing `Bubble`'s through `BubbleAlignContext` (short end bubble stays at the end when the row is wider); `flexWrap: "wrap"` + shrinking buttons keep long reaction sets inside the clamped pane (narrow-pane test); string-form `transform` rejected in both gates; frozen AGENTS clause restored from `b12d4e0`; script typos fixed; panel test discriminates with the bubble box height + `preview-bubble-content`; parity doc records upstream `align: "end"` default + `z-10`; counts updated (558 self-checks, 114 parity probes).
