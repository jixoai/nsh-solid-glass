# Change: Command forwards onCancel, autoFocus, loading and searchSuffix (#100)

## Why

Issue #100 (host palette usage report, pinned `sg-v1.10.1`): the Solid Glass
`Command` wrapper in `src/sg/kit/overlays.tsx` only forwards
`items/query/onQueryChange/onSelect/autoFocus/placeholder/accessibilityLabel/
searchAccessibilityLabel/testID/style`. `nsh/base` `Command` supports
`onCancel` (Escape with an empty query, so a host palette inside a `Dialog`
closes), `autoFocus` (focus the search field on open), `loading` (the list is
busy and `empty` does not show) and `searchSuffix` (a caller suffix slot: a
spinner while loading, a shortcut hint). The wrapper hardcodes `autoFocus={false}`
and a fixed `esc` suffix, so hosts lose Escape-to-close, initial focus and a
loading indicator.

## What Changes

- Additive `CommandProps`: `onCancel?: () => void`, `autoFocus?: boolean`
  (default false), `loading?: boolean`, `searchSuffix?: JSX.Element`,
  `searchPrefix?: JSX.Element` (optional pass-through, default search icon).
- Forward `onCancel`, `autoFocus`, `loading` to `nsh/base` `Command`; use
  `props.searchSuffix` when given (keeping the `esc` hint pill as the default
  and when `loading` is true without a suffix? — implementer decides with
  evidence from base behavior), and `props.searchPrefix` over the default
  search icon.
- Headless test: Escape with empty query invokes `onCancel`; `autoFocus`
  focuses the search field; `loading` hides `empty`; `searchSuffix` renders.
- Preview specimen: `Command` gets a dialog/palette variant (state or variant
  `dialog`) that wraps `Command` in `Dialog` and closes on `onCancel`; note
  the cancel in `LiveNote`. Keep the default specimen.
- INTEGRATION.md component catalog note for `Command` prop additions; no
  breaking change, no theme/motion/runtime change.

## Impact

Public additive API (`Command`), Preview specimen, tests, docs. Patch release
candidate (`sg-v1.10.2`).
