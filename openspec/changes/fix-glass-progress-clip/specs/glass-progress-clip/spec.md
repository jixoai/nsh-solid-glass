# GlassProgress clip spec

## Requirement: the slot clips the indicator
- **WHEN** `GlassProgress` renders a determinate value (including while stepping or at 100%) or an indeterminate indicator with a width
- **THEN** the indicator is clipped by the pill-shaped track (`overflow: "hidden"` on `trackStyle`), so its rounded left cap follows the slot and nothing spills outside the track; the step remains a full-width left-origin `scaleX` transform with the shared motion and the accessible value is unchanged.
