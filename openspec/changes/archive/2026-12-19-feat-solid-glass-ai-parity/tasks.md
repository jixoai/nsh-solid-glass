# Tasks: Solid Glass AI parity

- [x] Audit upstream `6e8903e` AI files and `solid-glass.css`; write `research/solid-glass-ai-parity.md`.
- [x] Extend Bubble/BubbleGroup/variants/overlay reactions, MessageGroup/avatar alignment, Attachment
  sizes/orientation/states/group/trigger, Marker variants, Reasoning typography in `src/sg/kit/ai.tsx`.
- [x] Add `src/sg/kit/solid-ai.tsx`: Composer family, Step/diff family, AskCard, ContextRing, StatusGlyph,
  RollingNumber, TurnStatus, TaskNotice, DotLoader, Tag, AgentPanel/PanelRow, Questionnaire family.
- [x] Export `./kit/solid-ai` from `src/sg/index.ts`; keep the earlier AI exports intact.
- [x] Add `bubble-tinted` to `theme/solid-glass.json` for the upstream tinted bubble.
- [x] Update `INTEGRATION.md` and `NOTICE`; add the parity matrix and attribution.
- [x] Update `src/preview/manifest.ts`, `src/preview/specimens/ai.tsx`, registry, en/zh-CN locale keys.
- [x] Add the "Solid Glass agent surfaces" section to `src/pages/AI.tsx`.
- [x] Add `src/sg/kit/solid-ai.fixture.tsx` and `src/sg/kit/solid-ai.test.tsx`; update `ai.test.tsx` for 19.6 radius.
- [x] Add `scripts/check-ai-parity.mjs` with 110 probes and `--self-test`; wire both into CI.
- [x] `node scripts/check-kit-coverage.mjs`, `check-i18n.mjs`, `check-corners.mjs`, `check-motion.mjs`,
  `check-kit-contracts.mjs`, `check-version.mjs`, `check-neutrality.mjs` clean.
- [x] Bump to `1.4.0` (`src/sg/version.ts`, `nsh.json`, README/INTEGRATION/AGENTS pin text).
- [x] `nsh check`, full `nsh test` (157/157), `nsh build`.
- [x] Capture web screenshots (en/zh-CN, light/dark, 1440/390) into
  `.agents/reports/2026-12-19-solid-glass-ai-parity/`.
- [x] Final review of the parity matrix against the captured screens; note gaps that remain.
- [x] Commit logical commits on `feat/solid-glass-ai-parity` (no push, no tag).
