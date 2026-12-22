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

Re-review of the first fix found the same lazy-child class still live in
`Reasoning`/`TurnStatus` (their children are built while closed and kept
mounted) and in the `Dialog`/`Sheet` footers (a guard plus render builds the
footer twice, and `BaseSheet` reads its footer even while closed). The
remaining guard+render slots were already eager on base but still constructed
their child twice.

## What Changes

- Dialog's body and Sheet's body move into internal `DialogBody`/`SheetBody`
  components that hold `computed(() => props.children)` — a reactive memo that
  constructs the lazy child once per open (not once per guard plus render) and
  re-runs when a signal inside the children changes. Views, styles, testIDs and
  popup/pane structure are unchanged; the `maxHeight` branch switch stays sound.
- `Reasoning` and `TurnStatus` move their children into internal
  `ReasoningBody`/`TurnStatusBody` components rendered only inside the open
  branch: closed constructs nothing (`0/0` mounts/cleanups), opening constructs
  once, closing disposes, and a signal write while closed runs no hidden
  effects. `TurnStatus` decides whether it is pressable from the presence of the
  `children` prop without invoking its lazy getter.
- `Dialog.footer` folds into an internal `DialogFooter` memo and `Sheet.footer`
  into `SheetFooter`, gated by the sheet's open state (controlled `open`,
  `defaultOpen`, and BaseSheet's open-change events). One construction per open,
  disposed on close, instead of a guard plus render per access.
- The same guard+render fold applies to `Marker` (`MarkerRowContent`),
  `CodeBlockLine`, `MarkerContent`, `Tag`, `QuestionnaireChoice`, the
  `TableHead`/`TableCell`/`TableCaption` wrappers, `Composer.above`,
  `AgentPanel.bar`, `Alert.action`, `Empty.action`, `TileGrid.overlay` and
  `ToastCard.action`.
- Regression fixture/test (`children-lifecycle.fixture.tsx` /
  `children-lifecycle.test.tsx`): mount/cleanup probes for Reasoning,
  TurnStatus, Dialog/Sheet footers, Marker, CodeBlockLine, Tag,
  QuestionnaireChoice and the table wrappers, plus a live signal probe; and the
  existing overlay fixture/test still covers first-open/second-open
  construction and a signal-dependent A/B child. On the old head `0065ec74` the
  Reasoning/TurnStatus and footer probes fail (`reasoning 1/0`, `turn 1/0`,
  `sheet-footer 2/0` while closed) and the A/B probe fails on base `20c2676`
  (`mounts: 2`); all pass on this fix.
- No public API, theme, motion or runtime change.

## Impact

Kit internals (`src/sg/kit/overlays.tsx`, `ai.tsx`, `solid-ai.tsx`,
`base.tsx`) and the overlay fixture/test. Patch release candidate on top of
`sg-v2.0.0` (`sg-v2.0.1`).
