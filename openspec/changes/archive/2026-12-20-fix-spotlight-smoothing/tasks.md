# Tasks
- [x] Implement smoothed pointer follow/release with distance-based speed for SpotlightCard (rAF easing toward pointer, glide/fade release).
- [x] Add kit-contract rule + self-test (rAF + Math.hypot); pointer trace shows staged movement 50→73.6→79.8→… and opacity fade 0.324→0.278→… on leave; unmount cleanup preserved.
- [x] Shipped in PR #74 (rebase-merged `5eb9bea`, independent review MERGE at `eff724c`, P0=0/P1=0); tag `sg-v1.7.0` cut at this archive commit; release/Pages/consumer notification completed in the release cut.
