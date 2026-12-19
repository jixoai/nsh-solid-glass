# Tasks
- [x] Diagnose BlurText defects (flex-box word wrappers, double transitionDelay stagger, replay animating backwards, nested-span styles ignored); rework as one paragraph of inline Views resolving from blur/fade/travel with timer stagger + rAF hidden-frame start.
- [x] Update effects tests (stable single-paragraph copy, replay returns to hidden then resolves, reduced motion static); add kit-contract rule + self-test.
- [x] Visual/code check on web mid-reveal (inline units share stable layout; blur/opacity stagger measured); macOS native not visually captured on this host in this pass (shared nsh View transitions).
- [x] Shipped in PR #74 (rebase-merged `5eb9bea`, independent review MERGE at `eff724c`, P0=0/P1=0); tag `sg-v1.7.0` cut at this archive commit; release/Pages/consumer notification completed in the release cut.
