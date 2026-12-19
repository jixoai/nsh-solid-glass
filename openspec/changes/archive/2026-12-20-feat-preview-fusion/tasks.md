# Tasks: feat-preview-fusion

- [x] Fuse preview content into one main surface (remove the redundant outer preview panel wrapper); remove body heading/subtitle and right theme toggle; remove the demo status dock and let the page fill height.
- [x] Add Variant/State count labels (`Variants (n)` / `States (n)`, zh `变体(n)` / `状态(n)`) derived from the shown picker options (`variantItems()` / `stateItems()`); update panel tests.
- [x] Fix Variant/State pickers to use the standard Solid Glass `Select` (padding/height/caret/empty prop) and add reusable `scripts/lint-solid-glass.mjs` consumer lint (`--root`, `standard-select`, self-test) + CI/docs wiring.
- [x] Visual acceptance preview home dark/light (fused single panel, count labels, standard Selects, unified chevron, no status dock); INTEGRATION/README/AGENTS updated.
- [x] Shipped in PR #74 (rebase-merged `5eb9bea`, independent review MERGE at `eff724c`, P0=0/P1=0); tag `sg-v1.7.0` cut at this archive commit; release/Pages/consumer notification completed in the release cut.
