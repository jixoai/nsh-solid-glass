# icons Specification Delta

## ADDED Requirements

### Requirement: Complete consumer icon names

`IconName` SHALL resolve the generated Lucide table containing the 26 names requested for navigation and status:
`chevron-down`, `chevron-up`, `stop`, `paperclip`, `refresh`, `alert`, `tool`, `brain`, `file`, `dots`, `wifi`,
`wifi-off`, `volume`, `volume-off`, `command`, `square`, `message`, `panel`, `spark`, `terminal`, `external`,
`users`, `key`, `keyboard`, `shield`, `bot`.

#### Scenario: Names exist and render

- **WHEN** a consumer uses any of the 26 names in `<Icon>`
- **THEN** the name is part of `IconName`, the table entry is present, and headless rendering succeeds.

### Requirement: Reproducible Lucide source

`scripts/gen-lucide.mjs` SHALL regenerate the table from `lucide-static@1.61.0` after verifying the pinned tarball
SHA-256 and SHALL reproduce the existing table byte-for-byte; `--check` SHALL detect drift.

#### Scenario: Drift check

- **WHEN** `--check` runs against the committed `src/sg/lucide.ts`
- **THEN** it exits clean; changing the table or source mismatch fails.
