# Change: close recorded sg-v1.7.0 P3 test gaps (Dialog centering, BlurText layout, Spotlight reduced motion, Combobox chevron)

Test/contract/docs-only change on top of `sg-v2.9.4` closing four optional P3
follow-ups recorded in the `sg-v1.7.0` review notes (kept as historical context,
not a contract): headless Dialog centering geometry, BlurText stable layout
across reveal/replay, SpotlightCard reduced-motion/pointer light response, and
a Combobox chevron-down contract probe beside the existing Select one.

## Why

The `sg-v1.7.0` review recorded optional P3 test gaps. Four of them are still
open and cheaply measurable headlessly on the pinned nsh 0.11.0 runtime:

- `Dialog` centers in the window through `margin: "auto"`; the contract gate
  proves the style string but no live test measures the panel's center.
- `BlurText` resolves word units from blur/travel and must not change layout
  height/width across reveal and replay; no test asserts that.
- `SpotlightCard` honors reduced motion with a static centered light and
  follows the pointer otherwise; the light layer has no testID so the light
  style cannot be read headlessly.
- `Combobox` uses the Lucide `chevron-down` caret like `Select`; the contract
  gate only pins `Select`.

## What changes

- **`src/sg/kit/effects.tsx`:** `SpotlightCard` gives its inner light layer an
  additive `testID` derived from the passed `testID` (`<testID>-light`,
  `undefined` when no `testID` is passed). No prop, look, motion or behaviour
  change.
- **Tests:**
  - `src/sg/kit/overlays.test.tsx`: assert the open Dialog panel is centered in
    the viewport (panel center ≈ window center within 0.5 pt) at the fixture
    viewport.
  - `src/sg/kit/effects.test.tsx`: assert `BlurText` keeps the same root layout
    (x/y/width/height) at the hidden starting frame, mid-reveal and after
    settle, and across replay; assert `SpotlightCard`'s light layer uses the
    centered static frame under `reducedMotion: true` after a hover, and moves
    its radial gradient position on a pointer move when motion is allowed.
- **Contract gate:** `scripts/check-kit-contracts.mjs` adds a Combobox
  `chevron-down` probe (and rejects `arrow-down`) beside the Select probe, with
  a self-test negative; the printed/header self-check count is updated.
- **Docs:** `AGENTS.md`/`INTEGRATION.md` current-tree counts (tests, contract
  self-checks) and a next-release migration note; the frozen per-release
  historical notes stay verbatim.

No theme token, motion token, runtime pin, `SG_VERSION` or `nsh.json` change.

## Limits

- Headless nsh 0.11.0 (`platform: "web"` for pointer hover, `platform: "macos"`
  for the dialog) as for the rest of the kit tests; native host pixel capture
  is not repeated.
- Spotlight's pointer trace reads the light layer's style (radial gradient
  position), not pixels.
