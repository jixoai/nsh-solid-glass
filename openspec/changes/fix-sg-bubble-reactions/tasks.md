# Tasks: fix-sg-bubble-reactions

Patch on top of `sg-v2.9.9` (Owner screenshot 2026-12-26). No theme/motion/runtime change.

- [ ] `src/sg/kit/ai.tsx` `BubbleReactions`: in-flow layout (no absolute/translate overlap), single-pane pill with buttons owning their padding, readable label (13 pt, padding 8/4, min height 28), selected pane without ring clipping; keep `side`/`align`/`onToggle`/accessibility/testIDs.
- [ ] Tests: `src/sg/kit/ai.test.tsx` reaction test asserts non-overlap with following sibling + pill height fits text + count press; Preview `BubbleSpecimen` and AI page checked.
- [ ] Parity: `research/solid-glass-ai-parity.md` + `scripts/check-ai-parity.mjs` probes updated (`--self-test`).
- [ ] Contract gate probes touching `BubbleReactions` updated; docs (`INTEGRATION.md`, `AGENTS.md`, README counts if changed) truthful.
- [ ] Gates nsh 0.11.0: `nsh check`, `nsh test .`, `nsh build`, all `scripts/check-*.mjs` + `--self-test`, `lint-solid-glass --root .`, `git diff --check`; commit + push `fix/sg-bubble-reactions`.
