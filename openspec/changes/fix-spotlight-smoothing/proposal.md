# Change: Smooth SpotlightCard pointer follow and release

## Why
The owner reports the SpotlightCard light snaps abruptly to the cursor and releases abruptly; it
should glide with a smooth follow/release whose speed depends on the distance to the pointer.

## What Changes
- Replace the direct pointer-position assignment with a smoothed target (lerp/velocity based on
  pointer distance, honoring reduced motion) for the radial spotlight position and intensity on
  pointer move/leave; release eases back/fades instead of cutting.
- Keep cleanup on unmount and static fallback; add tests/contract checks for smoothing state and
  reduced motion; visual capture with pointer movement.

## Impact
- SpotlightCard visual behavior; no API/theme change. Ships with `sg-v1.7.0`.
