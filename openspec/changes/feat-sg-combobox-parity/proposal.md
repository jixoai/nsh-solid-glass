# Change: Combobox controlled query, free-text commit, item metadata and prefix/suffix slots (#115)

## Why

Issue #115 (host credential-reader migration; pinned `sg-v2.0.0`): the Solid
Glass `Combobox` wrapper (`src/sg/kit/base.tsx`) is a strict subset of
`nsh/base` `Combobox`:
- It drops item `group`/`detail`/`icon` metadata (only `value`/`title`/`disabled`
  are forwarded) and cannot render custom rows/groups.
- It owns filtering: no `query`/`defaultQuery`/`onQueryChange`/`filterable`
  pass-through, so a caller cannot control the query or answer filtering itself
  (e.g. server suggestions).
- No free-text commit: typing a value not in the list and pressing Enter does
  nothing; a credential reader needs to commit an unlisted env var name.
- `prefix` is hardcoded to multiple-value chips — there is no slot for a
  caller element (e.g. a ghost Select kind control) beside the input.
- Also missing from base: `open`/`onOpenChange`, `loading`, `triggerButton`
  overrides, `autoFocus` (additive pass-throughs are cheap and consistent with
  `Command`'s props).

## What Changes

- Additive `ComboboxProps`:
  - `query?: string`, `onQueryChange?: (query: string) => void`,
    `filterable?: boolean`, `loading?: boolean`, `open?: boolean`,
    `onOpenChange?: (open: boolean) => void`, `defaultQuery?: string`.
  - `commitQuery?: (query: string) => void` — when provided (and the query
    does not exactly match an item), pressing Enter commits the typed query
    through this callback and closes the list (host calls `onChange`); or an
    explicit `onEnter?: (query: string) => void` if clearer. Keep a clear
    default (no implicit commit without the callback).
  - `prefix?: JSX.Element` / `suffix?: JSX.Element` slots rendered beside the
    input without replacing the multiple-value chips; existing chip prefix
    stays when no `prefix` given (chips + caller slot coexistence rule
    documented).
  - Item metadata: forward `group`, `detail`, `icon` (and optional `keywords`)
    from `SelectItem`; add optional `renderItem?: (item: SelectItem) => JSX.Element`
    and `renderGroup?: (group: SelectGroup) => JSX.Element`, `groupStyle`,
    plus `suggestions`/no-match custom row if useful via `empty`. Existing
    `OptionRow` chrome stays default.
- Preview: `Combobox` entry gains a free-text + prefix-slot variant (e.g.
  `credential` or `free-text`), with en + zh-CN copy; interactive specimen that
  shows typing a missing value and committing it + inline prefix control.
- Tests: headless tests in `src/sg/kit/base.test.tsx` / fixture for:
  controlled query updates while typing and filtering; `filterable={false}`
  with host-provided items; Enter on unmatched query invokes `commitQuery` and
  refocuses/closes; `prefix`/`suffix` render beside chips; `group`/`detail`
  headers and custom `renderItem` render; `loading` hides empty state;
  `onOpenChange` reports. Existing Combobox behavior/tests unchanged.
- Docs: INTEGRATION Combobox note; `check-kit-coverage` stays 257/257 (no new
  public exports expected).

## Impact

Additive public props (`Combobox`); Preview specimen + tests; docs. No breaking
change.
