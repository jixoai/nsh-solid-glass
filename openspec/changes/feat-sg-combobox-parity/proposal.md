# Change: Combobox controlled query, free-text commit, item metadata and prefix/suffix slots (#115)

## Why

Issue #115 (host credential-reader migration; pinned `sg-v2.0.0`): the Solid
Glass `Combobox` wrapper (`src/sg/kit/base.tsx`) is a strict subset of
`nsh/base` `Combobox` 0.10.1:
- It drops item `group`/`detail`/`icon` metadata (only `value`/`title`/`disabled`
  are forwarded) and cannot render custom rows/groups.
- It owns filtering: no `query`/`defaultQuery`/`onQueryChange`/`filterable`
  pass-through, so a caller cannot control the query or answer filtering itself
  (e.g. server suggestions).
- No free-text commit: typing a value not in the list and pressing Enter does
  nothing; a credential reader needs to commit an unlisted env var name.
- `prefix` is hardcoded to multiple-value chips — there is no slot for a
  caller element (e.g. a ghost Select kind control) beside the input.
- Also missing from the wrapper (though `nsh/base` 0.10.1 has them):
  `open`/`onOpenChange`, `loading`, `autoFocus` (additive pass-throughs are
  cheap and consistent with `Command`'s props). `nsh/base` also has
  `triggerButton` overrides; the kit keeps its glass trigger and does not
  forward that slot.

## What Changes

- Additive `ComboboxProps`:
  - `query?: string`, `onQueryChange?: (query: string) => void`,
    `filterable?: boolean`, `loading?: boolean`, `open?: boolean`,
    `onOpenChange?: (open: boolean) => void`, `defaultQuery?: string`,
    `autoFocus?: boolean`.
  - `commitQuery?: (query: string) => void` — when provided, pressing Enter in
    the combobox input itself calls this with a non-empty query that no
    enabled item can be chosen for (no local title match, or no item when
    `filterable={false}`) and closes the list (the host writes `value` /
    `query` in the callback); `onEnter?: (query: string) => void` is an alias
    (`commitQuery` wins when both are given). A matching suggestion still
    chooses the item; no implicit commit without either callback. Focus in a
    caller `prefix`/`suffix` control keeps that control's own Enter.
  - `prefix?: JSX.Element` / `suffix?: JSX.Element` slots rendered beside the
    input without replacing the multiple-value chips; existing chip prefix
    stays when no `prefix` given (chips + caller slot coexistence rule
    documented). `suffix` sits after the clear/trigger buttons as in
    `nsh/base`.
  - Item metadata: forward `group`, `detail`, `icon` from `SelectItem` (and the
    `Select` wrapper forwards `group` too); add optional
    `renderItem?: (item: SelectItem) => JSX.Element`,
    `renderGroup?: (group: SelectGroup) => JSX.Element` and `groupStyle`.
    `SelectGroup` is exported for the `renderGroup` signature; `emptyLabel`
    customizes the no-match text (or `empty` carries a custom node through
    `Select`). Existing `OptionRow` chrome stays the default.
- Preview: `Combobox` entry gains a free-text + prefix-slot variant (e.g.
  `credential` or `free-text`), with en + zh-CN copy; interactive specimen that
  shows typing a missing value and committing it (writing it to the
  controlled `value` through `onChange`) + inline prefix control.
- Tests: headless tests in `src/sg/kit/base.test.tsx` / fixture for:
  controlled query updates while typing and filtering; `filterable={false}`
  with host-provided items; Enter on unmatched query invokes `commitQuery` and
  closes; `prefix`/`suffix` render beside chips; `group`/`detail` headers and
  custom `renderItem` render; `loading` hides empty state; `onOpenChange`
  reports. Existing Combobox behavior/tests unchanged.
- Docs: INTEGRATION Combobox note; `check-kit-coverage` stays at its current
  count (260/260 after main's HUD additions; no new public component exports
  beyond the additive `SelectGroup` type export and `SelectItem.group`).

## Impact

Additive public props (`Combobox`); Preview specimen + tests; docs. No breaking
change.
