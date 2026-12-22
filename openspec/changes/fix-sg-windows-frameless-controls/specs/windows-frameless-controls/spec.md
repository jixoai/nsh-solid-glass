# Windows frameless controls spec

## Requirement: frameless Windows windows keep their window buttons
- **WHEN** a shell runs on a Windows desktop (not a terminal) and the window
  reports no system caption room (`titleBar().right <= 0`, e.g. a transparent
  or frameless window) and is not full screen
- **THEN** the shell renders the three caption buttons at the top-right of its
  bar: each 46 pt wide, bar-tall, marked `desktop={{ windowControl: "minimize" | "maximize" | "close" }}` so the system hit-tests it and performs the
  real minimize / maximize-restore / close action; the bar reserves 138 pt at
  the right so its content never overlaps them; labels come from `ShellLabels`.
- **WHEN** the window is wallpaper-backed or full screen, or the platform is
  macOS, iOS, Android, web, Linux or a terminal, or `titleBar().right > 0`
  (a framed hidden-title-bar window whose captions nsh draws itself)
- **THEN** no app-drawn caption buttons are mounted and the existing chrome is
  unchanged.

## Requirement: caption glyphs are readable at rest and on close hover
- **WHEN** the caption buttons are at rest
- **THEN** every glyph is `token("foreground")` on the bar (the close button's
  glyph does not stay `primary-foreground`, which fails contrast on the resting
  bar in dark and light), and the non-close hover fill is `token("hover")`,
  using the shared `motion()` vocabulary.
- **WHEN** the close caption button is hovered
- **THEN** its fill is `token("destructive")` and its glyph switches to
  `token("primary-foreground")` (AA on the destructive fill in both schemes).
