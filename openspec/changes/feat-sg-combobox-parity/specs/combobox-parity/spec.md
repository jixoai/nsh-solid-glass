# Combobox parity spec

- **WHEN** a host passes `query`/`onQueryChange`/`filterable` to Solid Glass `Combobox`
- **THEN** the input shows the controlled query, changes report through `onQueryChange`, and `filterable={false}` shows the host's `items` without local filtering.
- **WHEN** the host provides `commitQuery` (or `onEnter`) and the user presses Enter in the combobox input with a non-empty query no enabled item can be chosen for
- **THEN** the callback receives the typed query and the list closes; a matching suggestion still chooses the item, focus inside a caller `prefix`/`suffix` control keeps that control's own Enter, and without a callback nothing is committed implicitly.
- **WHEN** the host passes `prefix`/`suffix`
- **THEN** the elements render inside the field beside the input (prefix not replacing the multiple chips), and omitting them leaves the existing default chips/search behavior unchanged.
- **WHEN** items carry `group`/`detail`/`icon` or the host passes `renderItem`/`renderGroup`
- **THEN** rows show group headings/metadata or the host's custom rows; default OptionRow chrome is preserved when absent, and swapping `renderItem`/`renderGroup` while the list is open updates the rows.
- **WHEN** an open uncontrolled combobox becomes `disabled`
- **THEN** the list hides and stays closed when re-enabled.
- **WHEN** `loading` is true
- **THEN** the list is busy and the empty state is not shown.
