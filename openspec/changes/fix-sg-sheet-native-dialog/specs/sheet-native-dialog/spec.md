# Sheet native Dialog spec

## Requirement: Sheet is presented on the native Dialog layer
- **WHEN** a `Sheet` (any side, fullscreen or not) opens
  **THEN** it is presented by `nsh/base` `Dialog` (native layer/order, focus trap, Escape/back/backdrop close), not an in-tree popup sheet.
- **WHEN** the consumer uses `open`, `defaultOpen`, `onOpenChange`, `side`, `fullscreen`, `title`, `description`, `icon`, `children`, `footer`, `grabber`, `width`, `closeLabel`, `accessibilityLabel`, `popupStyle`, `backdropStyle`, `testID`
  **THEN** every prop keeps its current meaning and type; no consumer call-site change is required.

## Requirement: fullscreen Sheet clears the native window controls
- **WHEN** a fullscreen Sheet renders on a desktop (`platform.desktop`) and `titleBar()` reports a height (44 pt or more)
  **THEN** its content (title, header, close button, body) starts at or below the title-bar band (`windowBarHeight(platform.desktop, titleBar().height, insets().top)`), so macOS traffic lights and Windows captions (native or app-drawn 138 pt strip) do not overlap it.
- **WHEN** a fullscreen Sheet renders off the desktops with `safeAreaInsets().top` (notch/status bar)
  **THEN** its content starts below the safe top and its footer clears the bottom/left/right safe insets.
- **WHEN** a side panel renders (`left`/`right`/`top`/`bottom`, not fullscreen)
  **THEN** it stays anchored at its edge with the same width/backdrop/close behaviour as before.

## Requirement: no UI regression
- **WHEN** the sheet is open
  **THEN** the glass pane look (popover surface, header close, footer), continuous corners, `MOTION` transitions, accessibility role/label and testIDs stay as before; the existing Sheet/Drawer live tests pass.
