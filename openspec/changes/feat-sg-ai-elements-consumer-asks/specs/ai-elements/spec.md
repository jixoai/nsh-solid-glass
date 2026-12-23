# AI Elements consumer asks spec

## Requirement: Suggestion pills and rows layouts
- **WHEN** a caller renders `Suggestion` without `layout` (or `layout="pills"`)
- **THEN** it renders the existing wrapping pill chips byte-for-byte: horizontal
  wrap gap 6, gap 5, padding 9/5, `corners(R.pill)`, 11 pt icon and 11 pt
  medium label, clear-glass fill `glass-control` / `glass-state` with the
  `glass-control-rim`/`glass-edge`/`glass-state-edge` inset shadow and
  `motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow")`.
- **WHEN** a caller passes `layout="rows"`
- **THEN** it renders a vertical stack of full-width pressable rows (column
  gap 8), each `role="button"` with `accessibilityLabel`, selected state,
  hover/active/focus styles matching pills, `minHeight` from `rowMinHeight`
  (default 44), padding 12/10, row gap 8, `corners(R.control)`, a 14 pt
  icon when given and a 13 pt medium label; the same glass fill/shadow/motion
  as pills.
- **WHEN** `SuggestionOption.description` is set
- **THEN** it renders as a 12 pt `muted-foreground` second line in rows layout
  only; pills ignore it.
- **WHEN** `SuggestionOption.testID` is set
- **THEN** it lands on that option's pressable root `View` in both layouts.
- **WHEN** an option is pressed in either layout
- **THEN** `onSelect(option)` fires and `value` marks the chosen option
  (`selected: true`), matching by id or label.

## Requirement: AttachmentMedia image children
- **WHEN** `AttachmentMedia` has `variant="image"` and `children` and is not
  uploading
- **THEN** the children render inside the clipped square in place of the type
  icon, keeping the box's size, `corners(mediaRadius)`, `overflow: "hidden"`,
  background and inset shadow.
- **WHEN** the state is `uploading` or `processing`
- **THEN** the decorative `Spinner` shows instead of the children or icon.
- **WHEN** `children` is absent or `variant` is not `image`
- **THEN** the existing icon fallback is unchanged.

## Requirement: MessageHeader and MessageFooter testIDs
- **WHEN** `testID` is passed to `MessageHeader` or `MessageFooter`
- **THEN** it lands on the root `View` of that header/footer, so consumers can
  select wrapped rows by testID.

## Requirement: Preview and docs
- **WHEN** the catalog is browsed
- **THEN** `Suggestion` offers `pills` (default) and `rows` variants, with
  localized labels and specimen copy in en and zh-CN (identical key trees).
- **WHEN** documentation is read
- **THEN** `AGENTS.md`, `INTEGRATION.md` and README ×12 state the additions and
  the current test count (567 tests in 60 files); no consumer-repo name appears.
