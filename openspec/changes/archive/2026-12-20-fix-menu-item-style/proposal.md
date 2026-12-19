# Change: Style menus as menus, not buttons, aligned to upstream

## Why
The owner reports that opened menu items look like buttons instead of upstream Solid Glass menu
rows, which have their own row height, padding, hover/selected treatment and typography.

## What Changes
- Inspect DropdownMenu/ContextMenu/LiquidMenu popup item rendering and stop applying button
  chrome (control/border/box-shadow/pill fills) to menu items; implement the upstream menu row
  recipe (row padding, 8 pt corners, subtle hover glass fill, muted shortcut/destructive ink,
  separators, no button sizing) through shared materials.
- Ensure item and popup styling matches preview/kit menus and LiquidMenu fallback; add contract
  and geometry checks (row height/padding) plus visual acceptance.

## Impact
- Menu visual styling fix; no API/theme change. Ships with `sg-v1.7.0`.
