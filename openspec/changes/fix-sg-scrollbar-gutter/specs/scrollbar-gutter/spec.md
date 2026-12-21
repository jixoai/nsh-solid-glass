# Scrollbar gutter spec

- **WHEN** any scrollable surface in the kit/demo/preview shows a vertical scrollbar (native or Solid Glass)
- **THEN** the scrollbar occupies a reserved gutter and does not overlap row text, icons, controls or borders; thumb stays a pill of muted ink with the shared motion recipe.
- **WHEN** the viewport is narrow (420 pt) or the content is dense tables/lists
- **THEN** content stays readable and no control/text is covered by the bar.
- **WHEN** `ScrollArea` is sized by height/maxHeight/flex
- **THEN** the Scroll viewport and bar track are laid out side by side (or equivalent non-overlap) with the same viewport height; accessibility label and scrolling still work.
- **WHEN** the audit runs
- **THEN** every Scroll/List/ScrollArea/Scrollbar usage in src has either a gutter, inset/padding reserve, or an explicit documented `scrollbar={false}`.
