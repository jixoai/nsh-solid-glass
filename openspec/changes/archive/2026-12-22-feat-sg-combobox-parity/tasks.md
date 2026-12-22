# Tasks: feat-sg-combobox-parity

- [x] Extend `ComboboxProps`/`Combobox` in `src/sg/kit/base.tsx` with controlled query/filterable/loading/open/onOpenChange, free-text commit, prefix/suffix slots, item group/detail/icon + renderItem/renderGroup, additive only.
- [x] Add headless tests (controlled query, filterable off, free-text Enter commit, prefix/suffix beside chips, groups/renderItem, loading hides empty, onOpenChange).
- [x] Add Preview `Combobox` credential/free-text variant with en+zh copy and specimen interaction.
- [x] Update INTEGRATION Combobox note; run `nsh check`, `nsh test .`, all gates, `nsh build`; commit.
- [x] Review fixes: slot controls keep their own Enter while the list is open (passing-through binding over the base listbox's forFocus Enter); disabling an open uncontrolled list closes it for good; `renderItem`/`renderGroup` swap reactively while open; preview writes the committed credential to `value` via `onChange`; docs/tests/README counts recomputed on the merged head.
