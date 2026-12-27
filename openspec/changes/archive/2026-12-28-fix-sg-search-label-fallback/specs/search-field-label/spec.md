# Search field label spec

## Requirement: non-empty accessible-name fallback chain
- **WHEN** `SearchField` is rendered with a non-empty `accessibilityLabel`
- **THEN** the input's accessible name is that label (trimmed).
- **WHEN** `accessibilityLabel` is absent, empty (`""`) or whitespace-only, and
  `placeholder` is a non-empty string
- **THEN** the input names itself from the placeholder (trimmed).
- **WHEN** `accessibilityLabel` and `placeholder` are both absent, empty or
  whitespace-only
- **THEN** the input names itself `"Search"`; it never carries an empty or
  whitespace-only accessible name.
- **WHEN** the repository gate runs
- **THEN** `check-kit-contracts.mjs` rule (v) pins the fallback expression and
  its self-test fails when the old `??` chain is restored.
