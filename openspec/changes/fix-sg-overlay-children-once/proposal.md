# Change: Overlay children construct once, reactively (issue 111)

## Why

`Dialog` and `Sheet` read a lazy `children` prop twice per open:

```tsx
<If when={Boolean(props.children)}>   // read 1: constructs the subtree
  ...
  {props.children}                    // read 2: constructs it again
</If>
```

nsh 0.10.1 builds a lazy `Children` prop on every access, so the child subtree
is constructed twice. Every effect or subscription inside the children runs
twice per open; a downstream overlay migration sees duplicate grant requests
and duplicate editor subscriptions. `ConfirmDialog` / `AlertDialog` inherit the
bug through their `Dialog` delegation.

The same guard-plus-render read exists in `Marker` (`ai.tsx`) and `TurnStatus`
(`solid-ai.tsx`), plus the typed-children string/element guards in
`CodeBlockLine`/`MarkerContent`/`Reasoning` (`ai.tsx`),
`Tag`/`QuestionnaireChoice` (`solid-ai.tsx`) and the `TableHead`/`TableCell`/
`TableCaption` wrappers (`base.tsx`).

A plain `const children = props.children` hoist fixes the double construction
but freezes the lazy getter: nsh runs component bodies untracked, so a
signal-dependent child (`{mode() === "a" ? <A/> : <B/>}`) stops updating while
the overlay stays open.

## What Changes

- Dialog's body and Sheet's body move into internal `DialogBody`/`SheetBody`
  components that hold `computed(() => props.children)` — a reactive memo that
  constructs the lazy child once per open (not once per guard plus render) and
  re-runs when a signal inside the children changes. Views, styles, testIDs and
  popup/pane structure are unchanged; the `maxHeight` branch switch stays sound.
- `Marker` (`MarkerRowContent`), `TurnStatus` and the remaining guard+render
  children sites use the same reactive computed accessor.
- Regression fixture/test: (1) a mount counter shows `mounts: 1` after the first
  open and `2` after a close/reopen (not 4); (2) a signal-dependent children
  probe flips child A to child B from a button inside the open Dialog and Sheet.
  Both fail on the old head and the probe fails on a static hoist; both pass on
  the reactive fix.
- No public API, theme, motion or runtime change.

## Impact

Kit internals (`src/sg/kit/overlays.tsx`, `ai.tsx`, `solid-ai.tsx`,
`base.tsx`) and the overlay fixture/test. Patch release candidate on top of
`sg-v2.0.0` (`sg-v2.0.1`).
