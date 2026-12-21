# i18n scanner edges spec

- **WHEN** a top-level regex literal contains a JSX-like tag (`/<Tag>/`)
- **THEN** it is not scanned as a JSX element and does not cause false hits for later code.
- **WHEN** a string literal is a comparison operand (`kind < "m"`)
- **THEN** it is not reported as bare copy.
- **WHEN** two sibling elements on one line carry the same bare copy
- **THEN** both are reported (2 hits), while the same nested JSX reached by two scan paths is still reported once.
