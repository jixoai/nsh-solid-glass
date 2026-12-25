# Consumer lint edge spec (standard-select)

## Requirement: type-only imports are not flagged
- **WHEN** an app UI file has `import type { Select } from "nsh/base"` or
  `import { type Select } from "nsh/base"` (or `Combobox`)
  **THEN** `lintSource` returns no `standard-select` problem for it.

## Requirement: namespace imports using the raw primitives are flagged
- **WHEN** a file has `import * as Base from "nsh/base"` and uses
  `Base.Select` or `Base.Combobox` in code (outside comments, string and
  template literal contents ignored)
  **THEN** `lintSource` reports a `standard-select` problem at the usage.
- **WHEN** the namespace name starts with `$` (`import * as $B from "nsh/base"`;
  `$B.Select`)
  **THEN** `lintSource` reports a `standard-select` problem at the usage.
- **WHEN** a string or template literal mentions `Base.Select` in a
  namespace-importing file
  **THEN** no problem is reported for the literal text.
- **WHEN** the namespace import never accesses `Select` or `Combobox`
  **THEN** no `standard-select` problem is reported for it.

## Requirement: re-exports of the raw primitives are flagged
- **WHEN** a file has `export { Select } from "nsh/base"` or an `as` alias
  (`export { Combobox as Picker } from "nsh/base"`) or `export * from "nsh/base"`
  **THEN** `lintSource` reports a `standard-select` problem.
- **WHEN** the re-export is type-only (`export type { Select } …` or
  `export { type Select } …`)
  **THEN** no problem is reported.

## Requirement: opt-out and self-test
- **WHEN** a file carries `// solid-glass-lint-ignore standard-select`
  **THEN** the whole file is skipped (all edges).
- **WHEN** `node scripts/lint-solid-glass.mjs --self-test` runs
  **THEN** it proves every edge above and its printed count matches the number
  of cases; the repo run (`--root .`) stays clean.

## Requirement: no public API or theme change
- **WHEN** this change lands
- **THEN** `src/sg/**`, `theme/`, motion, runtime pin and version are
  unchanged; only the lint script, its self-tests, docs and OpenSpec change.
