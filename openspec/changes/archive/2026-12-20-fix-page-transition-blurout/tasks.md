# Tasks: fix-page-transition-blurout

- [x] Diagnose and fix `PageStack` so the leaving page visibly blurs out while the entering page blurs in over the paired 280 ms `MOTION.move` window (direction alternates, reduced motion skips).
- [x] Keep/verify `sharedBounds`/`sharedTransition` pairing; document the objective shared-element feasibility boundary in INTEGRATION/AGENTS.
- [x] Strengthen `App.test.tsx` (outgoing present mid-flight, gone after, reduced motion) and `index.test.ts` (paired transitions); extend `check-motion.mjs` rule + self-test.
- [x] Visual web acceptance capture (paused mid-transition frame showing old blurred-out + new blurred-in); save with `sg-v1.7.0` release in PR #74.
- [x] Shipped in PR #74 (rebase-merged `5eb9bea`, independent review MERGE at `eff724c`, P0=0/P1=0); tag `sg-v1.7.0` cut at this archive commit; release/Pages/consumer notification completed in the release cut.
