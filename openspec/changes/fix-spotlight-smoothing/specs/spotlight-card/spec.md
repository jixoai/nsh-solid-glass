# SpotlightCard spec
## Requirement: smooth distance-based spotlight follow
- **WHEN** the pointer moves over or leaves a SpotlightCard
- **THEN** the spotlight glides toward the pointer and eases out on release at a speed related to pointer distance instead of snapping; reduced motion uses a static fallback and timers/frames are cleaned up on unmount.
