# Tasks
- [x] Reproduce Sheet open jitter (final position flashed for two frames, then jumped offscreen and slid in) and fix the cause: remove `popupMotion()` CSS transitions from Sheet's popupStyle so the native sheet slide owns the animation.
- [x] Add kit-contract rule + self-test (Sheet uses the plain surface, no popupSurface/popupMotion); frame trace shows monotonic x from offscreen to edge.
- [x] Visual frame capture of the open Sheet; confirm rules pass.
- [x] Shipped in PR #74 (rebase-merged `5eb9bea`, independent review MERGE at `eff724c`, P0=0/P1=0); tag `sg-v1.7.0` cut at this archive commit; release/Pages/consumer notification completed in the release cut.
