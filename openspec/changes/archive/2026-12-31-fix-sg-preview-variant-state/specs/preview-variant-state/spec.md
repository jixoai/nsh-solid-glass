# PreviewPanel variant → state sync (`syncStateToVariant`, issue #215)

## ADDED Requirements

### Requirement: `previewVariantState` reads and validates a variant's mapped state

`src/sg/preview/catalog.ts` SHALL export the pure helper
`previewVariantState(variant: PreviewCatalogVariant | null | undefined): PreviewStateId | undefined`.
It reads `variant.props.previewState` and returns that value only when it is a
string in `PREVIEW_STATES` (a validated `PreviewStateId`); a missing variant,
missing props, an unknown string, a non-string (number/boolean) value or a
whitespace/case variant of a state name returns `undefined` (never a fallback
state). Exported from `src/sg/preview/index.ts` and `src/sg/index.ts`, and
allowlisted in `scripts/check-kit-coverage.mjs`.

#### Scenario: valid state string maps

- **GIVEN** a variant `{ id: "submitting", props: { previewState: "loading" } }`
- **WHEN** `previewVariantState` is called
- **THEN** it returns `"loading"`.

#### Scenario: invalid values map to nothing

- **GIVEN** an unknown string, a number/boolean, missing `props`, missing `previewState` or an undefined variant
- **WHEN** `previewVariantState` is called
- **THEN** it returns `undefined`.

### Requirement: additive `syncStateToVariant` prop on `PreviewPanelProps`

`PreviewPanelProps` SHALL declare the additive optional `syncStateToVariant?: boolean`
(default `false`, read through a reactive accessor
`const syncStateToVariant = (): boolean => props.syncStateToVariant === true;`).

#### Scenario: omitted behaves as before

- **GIVEN** `PreviewPanel` without `syncStateToVariant`
- **WHEN** a variant whose `props.previewState` is mapped is picked
- **THEN** only `variantId` changes; the State tab and the renderer's `state` stay unchanged.

#### Scenario: opt-in syncs a declared mapped state

- **GIVEN** `syncStateToVariant={true}`, an entry whose `states` declares the mapped state and a variant mapped to it
- **WHEN** that variant is picked in the Variant picker
- **THEN** `variantId` and `stateId` update together in one batch, the State picker/value and the rendered scenario show the mapped state (the renderer receives the mapped `state` on the same update).

#### Scenario: unmapped variant or undeclared mapped state leaves the State tab unchanged

- **GIVEN** `syncStateToVariant={true}` and an entry whose `states` does not include the mapped state (or a variant with no mapping)
- **WHEN** that variant is picked
- **THEN** only `variantId` changes; the State tab keeps its previous state.

#### Scenario: manual state pick still works after sync

- **GIVEN** a variant auto-synced the state
- **WHEN** the user picks another state in the State picker
- **THEN** the state changes to the pick while the variant stays.

### Requirement: contract gate, tests and docs

- `scripts/check-kit-contracts.mjs` rule (af) SHALL pin `previewVariantState`'s
  shape/validation, the additive `syncStateToVariant` prop (default false), the
  Variant picker's `entry.states.includes(mapped)` check and batched
  `stateId.set(mapped)` sync, and the barrel/index exports, with self-test
  negatives reverting each part (950 → 964 self-checks).
- `src/sg/preview/catalog.test.ts` SHALL cover the pure helper (valid, unknown,
  non-string, missing props, undefined variant); `src/sg/preview/panel.test.tsx`
  + `src/sg/preview/preview-variant-state.fixture.tsx` SHALL cover the live
  behaviour with one app per test.
- `AGENTS.md`, `INTEGRATION.md` (PreviewPanel contract + next-release migration
  note on top of `sg-v2.14.0`), the 12 READMEs (test count), and the generated
  `llms.txt`/`llms-full.txt` SHALL be updated; no `SG_VERSION` bump and no
  theme/motion/runtime change.
