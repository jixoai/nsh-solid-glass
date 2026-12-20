# Change: sg kit reliability — reactive props, info tone, NativeShell labels and icons

## Why

Consumers migrating from `sg-v1.6.0` hit four concrete gaps:

- `Badge`/`Dot` `tone` and `Button`/`IconButton` `variant` were read once in the
  component body, so a signal-driven status change kept its mounted appearance
  (issue #79).
- `BadgeTone` had no `info` tone while `AlertTone` did (issue #78).
- `NativeShell`'s sidebar collapse button hard-coded `"Collapse sidebar"` instead
  of using `labels.collapseSidebar`, and `Tabs`/`CardTitle`/`CardDescription`
  could not receive `testID` props (issue #78).
- `IconName` lacked the Lucide names `monitor`, `arrow-up-right` and `log-out`
  used by Desk's web console (issue #76).

The README's component counts also drifted from the enforced coverage gate.

## What Changes

- Make public appearance props reactive in the affected kit components:
  `Button`/`IconButton` (`variant`, `size`, `shape`), `Badge` (`tone`, `size`),
  `Alert` (`tone`), `Link` (`tone`), `Input`/`Select`/`Combobox` (`size`),
  `Toggle`/`Spinner` (`size`), `Dot` (`tone`), `Btn` (`kind`, `size`) and `Chip` (`tone`). Read
  them through accessors inside JSX bindings so signal-driven prop changes
  update the rendered style without remounting.
- Add `"info"` to `BadgeTone`, using the brand tint and `toneInk("brand")` in
  both colour schemes (contrast gate and Preview variant/specimen must cover it).
- Fix `NativeShell`'s sidebar collapse button to call `label("collapseSidebar")`.
- Add optional `testID` to `Tabs` items and `CardTitle`/`CardDescription`.
- Add Lucide icons `monitor`, `arrow-up-right`, `log-out` to the pinned
  generator/table and list them in INTEGRATION.
- Sync README component/catalog counts with the actual coverage gate output.
- Bump `SG_VERSION` / `nsh.json` to `1.7.1` (patch release on `sg-v1.7.0`).

## Impact

Additive and behavioural fixes only; no theme token, motion or runtime change.
Runtime stays nsh `0.10.1` (`b799cb0`). Release tag `sg-v1.7.1` on top of
`sg-v1.7.0`.
