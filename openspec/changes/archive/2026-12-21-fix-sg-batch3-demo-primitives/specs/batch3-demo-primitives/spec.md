# Batch 3 demo primitives spec

- **WHEN** a demo page renders an icon-only close/more/settings action or a
  selectable option row where a Solid Glass kit primitive exists
- **THEN** it uses the kit primitive (IconButton/ToggleGroup/Tabs/Button) with
  the same accessibility label, copy and geometry, and a headless test still
  passes.
- **WHEN** the demo intentionally shows a raw host view (anatomy specimen)
- **THEN** the page keeps it and the change tasks record the reason.
- **WHEN** the Kit page is reviewed
- **THEN** `.agents/reports/2026-12-21-batch3/` holds screenshots of every Kit
  section at 1440 (light/dark) and 420, with no leftover server/browser.
- **WHEN** `AGENTS.md` mentions the shell version
- **THEN** it matches `src/sg/version.ts`.
