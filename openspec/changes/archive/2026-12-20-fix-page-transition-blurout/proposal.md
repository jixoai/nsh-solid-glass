# Change: Make page transitions pair BlurIn with a visible BlurOut

## Why

The route transition currently looks like BlurIn only: the old page disappears
almost at once. The outgoing clone uses the 200 ms `MOTION.float` ease-out quint
curve while the entering page starts after a paint delay, and the old
`sharedBounds` view sits inside the entering wrapper that starts at opacity 0 /
blur 14, so the only visible old page is nearly gone before the new page reads.
The owner also asked whether nsh can use cross-page shared elements
(`sharedBounds` / `sharedTransition`) for route transitions.

## What Changes

- `PageStack` pairs the entering and leaving page over one shared 280 ms
  window: the new page resolves from its blur/travel/scale while the old page
  visibly defocuses out (opacity, blur, travel) with a balanced curve, so both
  are legible mid-transition. The direction still alternates and reduced motion
  still skips the clone/timers. The outgoing clone stays above/in frame until
  its exit finishes; the page title/controls update immediately while the old
  page defocuses out.
- Shared elements: nsh 0.10.1 supports view-pair transitions via
  `sharedBounds` + `sharedTransition` between leaving/entering views in one
  keyed swap. `PageStack` keeps the shared page-wrapper pairing (required by
  the motion contract) and ensures it does not hide the leaving page during the
  blur. Genuine content-specific shared elements (a card/heading morphing
  between two arbitrary pages) require pages to declare matching
  `sharedBounds` ids and cannot be inferred generically by a layout shell;
  the contract documents that boundary and keeps the wrapper pairing.
- Add a quantified page-transition test/fixture asserting both the outgoing
  clone and the entering wrapper coexist mid-flight with the paired styles and
  that reduced motion skips them; extend `check-motion.mjs` with a rule and
  self-test probe that enter/exit use the paired timing (not a short fast exit
  under a delayed enter).

## Impact

- Public motion behavior of `PageStack` only; no API, token or runtime change.
  Ships with `sg-v1.7.0`.
