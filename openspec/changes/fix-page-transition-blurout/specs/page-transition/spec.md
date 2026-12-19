# Page transition spec

## Requirement: BlurIn and BlurOut are paired
- **WHEN** the active route changes in a layout using `PageStack` with `renderPage` (without reduced motion)
- **THEN** over the shared `PAGE_MOTION_MS` 280 ms window the entering page resolves from 14 pt blur/14 pt travel/0.992 scale to rest while the leaving clone visibly resolves from rest to 14 pt blur/14 pt travel/0.996 scale and opacity 0 with a balanced curve; both are present and legible mid-transition, and direction alternates. With reduced motion, no clone/timers run.

## Requirement: Shared-element pairing boundary
- **WHEN** `PageStack` swaps its keyed page row
- **THEN** the page wrappers keep `sharedBounds` + `sharedTransition` in a keyed `Each` so nsh pairs them; the leaving shared wrapper is not hidden under the entering wrapper's starting blur/opacity. Content-specific cross-page shared elements require page-declared matching `sharedBounds` ids (a generic shell cannot infer which elements correspond); document this boundary.
