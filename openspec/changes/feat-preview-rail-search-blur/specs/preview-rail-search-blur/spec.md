# Preview rail search overlay spec

## Requirement: Search overlays the component rail list
- **WHEN** the Components Preview is wide (above its narrow breakpoint)
- **THEN** its search field sits in a top overlay anchored at the left rail's top edge, the rail's scroll list starts at the rail's top edge beneath it, and the first list row rests below the overlaid field at offset zero.

## Requirement: Progressive blur follows rail scroll
- **WHEN** the left rail content overflows its measured viewport
- **THEN** a bottom progressive blur ramp shows while more content lies below and a top ramp shows while content has scrolled under the search overlay; the top ramp spans the overlay height at the rail top, the bottom ramp sits at the rail bottom, both disappear when content fits, and the bottom ramp clears at the end of scroll.

## Requirement: Search stays reachable in narrow layout
- **WHEN** the panel is at or below its narrow breakpoint
- **THEN** the search field renders above the component picker without the wide rail, filters the picker's items, and keeps the result count and clear action.
