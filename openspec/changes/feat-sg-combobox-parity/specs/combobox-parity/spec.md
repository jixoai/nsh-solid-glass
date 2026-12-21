# Combobox parity spec

- **WHEN** a host passes `query`/`onQueryChange`/`filterable` to Solid Glass `Combobox`
- **THEN** the input shows the controlled query, changes report through `onQueryChange`, and `filterable={false}` shows the host's `items` without local filtering.
- **WHEN** the host provides `commitQuery` (or `onEnter`) and the user presses Enter with a query not matching an item
- **THEN** the callback receives the typed query and the list closes; without it nothing is committed implicitly.
- **WHEN** the host passes `prefix`/`suffix`
- **THEN** the elements render inside the field beside the input (prefix not replacing the multiple chips), and no prop leaves the existing default chips/search behavior unchanged.
- **WHEN** items carry `group`/`detail`/`icon` or the host passes `renderItem`/`renderGroup`
- **THEN** rows show group headings/metadata or the host's custom rows; default OptionRow chrome is preserved when absent.
- **WHEN** `loading` is true
- **THEN** the list is busy and the empty state is not shown.
