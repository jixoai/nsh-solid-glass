# Tasks
- [x] Diagnose BlurText defects (flex-box word wrappers, double transitionDelay stagger, replay animating backwards, nested-span styles ignored); rework as one paragraph of inline Views resolving from blur/fade/travel with timer stagger + rAF hidden-frame start.
- [x] Update effects tests (stable single-paragraph copy, replay returns to hidden then resolves, reduced motion static); add kit-contract rule + self-test.
- [x] Visual/code check on web mid-reveal (inline units share stable layout; blur/opacity stagger measured); macOS native not visually captured on this host in this pass (shared nsh View transitions).
- [ ] Ship with `sg-v1.7.0` (PR #74 review/merge/tag/Release/Pages).
