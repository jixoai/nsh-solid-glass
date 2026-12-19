# Mobile 320 px polish and container-query refinements

Follow-up on `sg-v1.3.0`: the 390/768 responsive sweeps were green, but the independent review and 320 px phone audit found overflows in Collections, Layout, Forms, Detail, Settings and Downloads. This change:

- Adds a strict **320 px** full-page sweep to the mobile gate (same container-width overflow walker, with a synthetic proof that clipped wide page content is caught while horizontal scrollers/carousels are skipped).
- Makes the shared demo/kit layout primitives container-responsive (`Demo`, `Row`) and tightens `FluidHighlight` item padding and `GlassOtpInput` cell width so the kit fits a 320 pt phone.
- Fixes per-page fixed widths/minimums/wrapping on Collections (DataTable columns, pager), Forms (avatar team row), Motion (grid + FluidHighlight), Layout (cards, dock summary, platform facts), Detail (hero/tabs), Settings (scheme chip, row actions), Downloads (row action stacking, disk actions).

Patch release: `sg-v1.3.1`.
