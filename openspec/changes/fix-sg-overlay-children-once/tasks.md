# Tasks: fix-sg-overlay-children-once

- [x] Rebase the change onto `sg-v2.0.0` (`origin/main`).
- [x] Hoist Dialog's children read into `DialogBody` as `computed(() => props.children)`: once per open, reactive, sounds across `maxHeight` branches.
- [x] Hoist Sheet's children read into `SheetBody`; ConfirmDialog/AlertDialog inherit the Dialog fix.
- [x] Inspect `ai.tsx` `Marker` and `solid-ai.tsx` `TurnStatus`; use the same reactive computed read (`MarkerRowContent`, `TurnStatus`).
- [x] Fold the remaining guard+render lazy-children double reads: `ai.tsx` `CodeBlockLine`/`MarkerContent`/`Reasoning`; `solid-ai.tsx` `Tag`/`QuestionnaireChoice`; `base.tsx` `TableHead`/`TableCell`/`TableCaption`.
- [x] Add the mount-counter regression fixture (`overlays.fixture.tsx`) and test (`overlays.test.tsx`): 1 after the first open, 2 after the second, not 4, for both Dialog and Sheet.
- [x] Add the signal-dependent children probe: A/B ternary in the children getter, button inside the open Dialog/Sheet flips to B and back; fails on the old head, passes on the fix.
- [x] Run `nsh check`, `nsh test .`, `nsh build` and the local gate scripts.
- [ ] Upstream review and patch tag (`sg-v2.0.1`); no version bump in this change.
