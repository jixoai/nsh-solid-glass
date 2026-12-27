# Change: `SearchField` — a glass search field for consumer data tools

Additive minor on top of `sg-v2.9.11`. No breaking change, no default change, no
theme/motion/runtime/version change.

## Why

The same-monorepo `gaubee-x` tools are migrating onto solid-glass and need
multi-page data tools: search, list, loading, empty and error-retry surfaces.
The public layer has the pieces (`Input`, `IconButton`, `Spinner`, `Empty`,
`Alert`, `Skeleton`, `Listbox`, `Status`) but no component that owns the
everyday search box a data tool repeats on every page:

- the input with a leading search mark and a `searchbox` role,
- a clear control that appears only while there is a query,
- Escape clearing the focused query (without stealing Escape from a surrounding
  dialog when there is nothing to clear),
- Return submitting the query and keeping focus,
- a busy spinner and `accessibilityState.busy` while a search is loading.

Today every consumer either hand-assembles `Input` + `IconButton` + `keymap`
(and drifts in the a11y semantics, focus handling and clear-button timing) or
goes without. `PreviewPanel`'s own rail search is a private composition in the
demo; it is not a public component.

## What

`SearchField` (`src/sg/kit/consumer.tsx`, exported from the `src/sg/index.ts`
barrel with `SearchFieldProps`, `SearchFieldLabels`):

- Built on the kit `Input` (`field()` surface, continuous `R.control` corners,
  focus-line focus-within edge, 0.55 disabled fade, `onSubmit` host wiring).
- Leading `search` icon through `Input`'s `icon` slot.
- `role?: "search" | "textbox"` defaults to `"search"` (screen readers see a
  searchbox); an accessibility name falls back from `accessibilityLabel` to
  `placeholder` to `"Search"`.
- Controlled (`value` / `onChange`) or uncontrolled (`defaultValue`).
- Trailing clear `IconButton` (`x` icon, `Clear search` default label, `sm`,
  ghost, `role="button"`) only while `clearable !== false`, enabled and the
  query is non-empty; pressing it reports `onChange("")` and returns focus to
  the input.
- Escape clears a focused non-empty query through a `keymap.bind("escape", …,
  { when: "always", overFocused: true, forFocus: true })` installed only while
  the field is focused and clearable with a query, and restores focus to the
  field (the platform blurs a focused input on Escape, so a timer owned by the
  component refocuses it once and is cancelled on unmount). Nothing is bound
  while the query is empty, `clearable={false}` or disabled — a surrounding
  dialog keeps its Escape.
- `onSubmit(query)` on Return (`submitBehavior: "submit"`, `returnKeyType:
  "search"`), focus kept.
- `loading?: boolean` renders a trailing `Spinner` (`progressbar`, `Searching`
  default label) and `accessibilityState={{ busy: true }}`; the clear control
  stays available.
- `size?: "sm" | "md"` (30 / 36 pt frame through `Input`), `disabled`,
  `autoFocus`, `onFocus`/`onBlur`, `labels?: { clear?, loading? }`, `testID`
  with derived `-clear`, `-spinner`, `-trailing` testIDs, `style`.
- Copy is prop-driven with English defaults; no `nsh/i18n` import, no literal
  hex, no new theme token.

### Preview, tests and gates

- Preview `form` entry `SearchField` (variants `filled` md / `compact` sm;
  states default/focus/disabled/loading/empty) with a live specimen and en /
  zh-CN catalog copy; rail count 139 entries / 279 components / 38 modules.
- `src/sg/kit/search-field.fixture.tsx` + `src/sg/kit/search-field.test.tsx`
  (5 live tests: searchbox role/label/typing/submit; clear control clears and
  restores focus; Escape clears focused query and binds nothing when empty;
  uncontrolled `defaultValue`, disabled, loading busy + spinner, custom
  role/labels/size, `clearable={false}`; 36 pt frame, corner radius and empty
  trailing slot). One panel test exercises the variant/state pickers.
- `scripts/check-kit-contracts.mjs` rule (v): 12 probes + 12 self-test cases
  (586 → 598 self-checks), including no-i18n and no-hex checks for the
  consumer module.
- State matrix pin 60 multi-state entries / 98 non-default pairs / 158 state
  cells; tests 707 in 77 files.
- INTEGRATION.md module row, consumer catalog entry and next-release
  migration note; AGENTS.md bullet and gate description; README ×12 and
  `src/preview/README.md` counts.

## Non-goals

- No `QueryState`/`AsyncState` boundary in this change (recorded as a
  follow-up candidate; the existing `Empty`, `Alert`, `Skeleton` and `Spinner`
  already cover the state pieces).
- No clear button when `loading` disables it, no multi-token filter chips, no
  debounce/timer search — the host owns query state and debouncing.
- No version bump or tag in this change (`sg-v2.9.11` stays current).

## Risks / limits

- Headless verification on nsh 0.11.1 macOS + web package build; no real-host
  visual capture for this field (existing demo evidence level).
- Escape refocus uses a single `setTimeout(0)` owned by the component
  (cancelled on unmount) because the platform blurs the input after the
  binding; the test asserts the restored focus.
