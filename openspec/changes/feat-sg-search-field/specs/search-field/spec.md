# SearchField spec

## Requirement: search field anatomy and a11y
- **WHEN** a consumer renders `SearchField`
- **THEN** it renders the kit `Input` with a leading `search` icon, the
  controlled (`value`/`onChange`) or uncontrolled (`defaultValue`) query, and a
  trailing slot containing only what is needed.
- **WHEN** no `role` prop is passed
- **THEN** the input exposes `role="search"` (a searchbox); `role="textbox"`
  renders a plain textbox instead.
- **WHEN** no `accessibilityLabel` is passed
- **THEN** the input names itself from `placeholder`, then `"Search"`.
- **WHEN** `loading` is true
- **THEN** the input reports `accessibilityState={{ busy: true }}`, a trailing
  `Spinner` (`role="progressbar"`, label `labels.loading ?? "Searching"`)
  shows, and the clear control stays usable.

## Requirement: clear control and Escape
- **WHEN** the query is non-empty, the field is enabled and `clearable` is not
  `false`
- **THEN** a trailing clear `IconButton` (`x` icon, `role="button"`, label
  `labels.clear ?? "Clear search"`) shows; pressing it calls `onChange("")`
  and returns focus to the input.
- **WHEN** the query is empty, the field is disabled or `clearable={false}`
- **THEN** no clear control is mounted.
- **WHEN** the input has focus and a non-empty clearable query and Escape is
  pressed
- **THEN** the `keymap` binding clears the query (`onChange("")`), removes the
  clear control and restores focus to the input after the platform's blur.
- **WHEN** the query is empty, `clearable={false}` or the field is disabled
- **THEN** no Escape binding is installed (a surrounding dialog keeps its
  Escape).

## Requirement: submit and sizes
- **WHEN** Return is pressed in the input
- **THEN** `onSubmit(query)` is called with the current query and focus stays
  in the field (`submitBehavior: "submit"`, `returnKeyType: "search"`).
- **WHEN** `size` is `"sm"` / `"md"` (default `"md"`)
- **THEN** the frame is 30 / 36 pt through `Input`, with the shared field
  surface, continuous `R.control` corners, focus-line edge and 0.55 disabled
  opacity.

## Requirement: copy, tokens and gates
- **WHEN** the component is inspected
- **THEN** it imports no `nsh/i18n`, carries no literal hex, adds no theme or
  motion token, and is exported from `src/sg/index.ts` with its types.
- **WHEN** the repository gates run
- **THEN** the Preview catalog has a `SearchField` entry (variants `filled` /
  `compact`, states default/focus/disabled/loading/empty), the state honesty
  matrix pin is updated, and `check-kit-contracts.mjs` rule (v) pins the
  anatomy, a11y, clear/Escape/submit contracts and the no-i18n/no-hex rules.
