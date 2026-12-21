# Tasks: fix-sg-overlay-children-once

- [x] Rebase the change onto `sg-v2.0.0` (`origin/main`).
- [x] Hoist Dialog's children read into `DialogBody` as `computed(() => props.children)`: once per open, reactive, sounds across `maxHeight` branches.
- [x] Hoist Sheet's children read into `SheetBody`; ConfirmDialog/AlertDialog inherit the Dialog fix.
- [x] Move `Reasoning` children into `ReasoningBody` rendered inside `isOpen()`, and `TurnStatus` children into `TurnStatusBody` inside `open()`; a closed disclosure builds `0/0` mounts/cleanups and opens once. `TurnStatus` uses a descriptor presence check so its closed header does not read the children getter.
- [x] Fold `Dialog.footer` into `DialogFooter`; fold `Sheet.footer` into `SheetFooter` and gate the footer prop on `isOpen()` (controlled `open`, `defaultOpen`, BaseSheet open-change events) so `BaseSheet` never reads it while closed.
- [x] Fold the guard+render lazy-children double reads: `ai.tsx` `Marker`/`MarkerContent`/`CodeBlockLine`; `solid-ai.tsx` `Tag`/`QuestionnaireChoice`/`Composer.above`/`AgentPanel.bar`; `base.tsx` `TableHead`/`TableCell`/`TableCaption`/`Alert.action`/`Empty.action`; `grid.tsx` `TileGrid.overlay`; `overlays.tsx` `ToastCard.action`.
- [x] Add the mount-counter regression fixture (`overlays.fixture.tsx`) and test (`overlays.test.tsx`): 1 after the first open, 2 after the second, not 4, for both Dialog and Sheet.
- [x] Add the signal-dependent children probe: A/B ternary in the children getter, button inside the open Dialog/Sheet flips to B and back; it fails on base `20c2676` (`mounts: 2`) and passes on the fix.
- [x] Add `children-lifecycle.fixture.tsx` / `children-lifecycle.test.tsx`: Reasoning and TurnStatus closed `0/0`, closed signal writes construct nothing, open `1/0`, live update while open without rebuilding, close `1/1`, reopen `2/1`; Dialog/Sheet footers `0/0` while closed, `1/1` after one open/close and `2/2` after two; inline Marker/CodeBlockLine/Tag/QuestionnaireChoice/table wrappers constructed once and disposed by their `If`. Verified these tests fail on old head `0065ec74` (`reasoning 1/0`, `turn 1/0`, `sheet-footer 2/0`) and pass on the fix.
- [x] Run `nsh check`, `nsh test .` (372 passed), `nsh build`, `git diff --check` and every `scripts/check-*.mjs` / `lint-solid-glass` gate from CI, including self-tests.
- [ ] Upstream review and patch tag (`sg-v2.0.1`); no version bump in this change.
