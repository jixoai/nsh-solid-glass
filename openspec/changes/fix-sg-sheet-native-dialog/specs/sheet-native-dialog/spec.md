# Sheet native Dialog spec

## Requirement: Sheet is presented on the native Dialog layer
- **WHEN** a `Sheet` (any side, fullscreen or not) opens
  **THEN** it is presented by `nsh/base` `Dialog` (native layer/order, focus trap, Escape/back/backdrop close), not an in-tree popup sheet.
- **WHEN** the consumer uses `open`, `defaultOpen`, `onOpenChange`, `side`, `fullscreen`, `title`, `description`, `icon`, `children`, `footer`, `grabber`, `width`, `closeLabel`, `accessibilityLabel`, `popupStyle`, `backdropStyle`, `testID`
  **THEN** every prop keeps its current meaning and type; no consumer call-site change is required.

## Requirement: every top-edge panel clears the native window controls
- **WHEN** a Sheet panel starts at the window's top edge (fullscreen, top, left or right — `fullscreen || side !== "bottom"`) renders on a real desktop OS (`desktopChrome = platform.desktop && platform.os !== "web" && platform.idiom !== "terminal"`) and `titleBar()` reports a height (44 pt or more)
  **THEN** its content (title, header, close button, body) starts at or below the title-bar band (`windowBarHeight(true, titleBar().height, 0)` + the safe top, through `sheetWindowInset()`), so macOS traffic lights and Windows captions (native or app-drawn 138 pt strip) do not overlap it and a right panel's Close does not sit in the 138 × 44 caption zone.
- **WHEN** the same panel renders off the desktops (iOS/Android safe-area top, web or terminal where `titleBar()` is 0)
  **THEN** it adds only the safe-area top and no 44 pt band; fullscreen also clears the bottom/left/right safe insets around its body and footer.
- **WHEN** a `bottom` panel renders
  **THEN** it sits at the bottom edge with no top band (its header is not at y=0) and stays anchored with the same width/backdrop/close behaviour as before.
- **WHEN** any panel animates
  **THEN** bottom and fullscreen use the native `slide` and left/right/top use `fade` (top does not slide from the window's bottom).

## Requirement: no UI regression
- **WHEN** the sheet is open
  **THEN** the glass pane look (popover surface, header close, footer), continuous corners, `MOTION` transitions, accessibility role/label and the derived testIDs (`-panel`, `-body`, `-backdrop`, new; base `testID` on the full-window Dialog layer) hold; the existing Sheet/Drawer live tests pass.
