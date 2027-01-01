# Change: PreviewPanel variant → state sync (`syncStateToVariant`)

Consumer bug report, issue #215 (Keel #738 P1-5 residual, `🤖jixoai/keel` lane; Owner-facing
PreviewPanel). On top of `sg-v2.14.0`. Additive optional prop; no behaviour change when omitted.

## Why

`PreviewPanel` (`src/sg/preview/panel.tsx`) binds the Variant picker to `variantId.set(value)`
only. A host renderer receives `(variantId, state)`; when a host maps a variant to a preview
state through `variant.props.previewState` (e.g. a `loading` variant showing the `loading`
face), picking that variant leaves the State tab on the previous state (`default`), so the
picker chip and the State tab disagree and the host has to diff consecutive pairs.

## What changes

- Additive `syncStateToVariant?: boolean` (default `false`) on `PreviewPanelProps`: when true,
  picking a Variant whose `props.previewState` is a valid `PreviewStateId` (`PREVIEW_STATES`) and
  is declared by the entry (`entry.states.includes`) also sets the State tab (`stateId`) to that
  state; an unmapped variant leaves the State tab unchanged; the renderer receives the mapped
  state on the same update. Pure helper `previewVariantState(variant)` (validated state or
  `undefined`) in `src/sg/preview/catalog.ts` + barrel export + `check-kit-coverage.mjs`
  allowlist.
- Default `false` → existing consumers see no change.. Demo `ComponentsPreviewPanel` does not
  opt in (its variants carry no `previewState` mapping).
- Docs: INTEGRATION PreviewPanel contract + next-release migration note, AGENTS bullet or
  contract line, tests (`catalog.test.ts` pure, `panel.test.tsx` live: opt-in sync for a
  mapped variant, unmapped variant keeps state, `syncStateToVariant` omitted keeps previous
  behaviour, state change by hand still works; fixture), contract gate probes + self-test case.
