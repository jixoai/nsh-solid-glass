# Command cancel and search props spec

## Requirement: Command forwards Escape-to-cancel
- **WHEN** the user presses Escape with an empty query in a Solid Glass `Command`
- **THEN** the `onCancel` prop is called, so a `Dialog` wrapping the palette can close.

## Requirement: Command search field options
- **WHEN** a host passes `autoFocus`, `loading`, `searchPrefix` or `searchSuffix`
- **THEN** the wrapper forwards them to `nsh/base` `Command` (defaults unchanged: not autofocused, search icon prefix, `esc` suffix pill); `loading` suppresses the empty state and a caller `searchSuffix` replaces the default suffix.

## Requirement: Preview specimen
- **WHEN** the `Command` Preview entry is opened with the dialog variant/state
- **THEN** a `Dialog` wraps the palette and closes when `onCancel` fires; a headless test pins Escape-with-empty-query closing.
