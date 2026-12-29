# Change: Collapsible framed/bare faces — one outer face, bare variant for embedding (external consumer issue #713 Q7)

On top of `sg-v2.10.0` (`ec1327d`). Additive optional prop, no breaking change,
no theme/motion/runtime/version change.

## Why

An external consumer (settings screen "Advanced" disclosure) reported a
double-border disclosure: the kit `Collapsible` root was `{ ...panel(), padding: 6 }`
(every `panel()` paint draws a border/ring, corner radius and fill) wrapped
around a 42 pt trigger row with `corners(9)` — the inner radius was not
concentric with the 14 pt outer card (9 ≠ 14 − 6) and the row lived inside a
padded card face of its own, so standalone and embedded uses read as nested
boxes. When the consumer placed `Collapsible` inside its own `Card` the
card + panel + row produced three border layers.

## What changes

- `src/sg/kit/navigation.tsx`: export `CollapsibleVariant = "framed" | "bare"`
  and additive `variant?: CollapsibleVariant` on `CollapsibleProps` (default
  `"framed"`). `framed` keeps the previous one-face card: root `panel()` plus
  `padding: COLLAPSIBLE_FRAME_INSET` (6), trigger row concentric at
  `concentric(R.card, 6)` (8) and the icon tile at `concentric(row, 1)` (7);
  the row paints no ring/background of its own. `bare` draws no panel, padding,
  ring or rounded corner and the trigger row takes `R.control` (11) for a
  disclosure inside a caller `Card`/dialog. Props, roles
  (`role="button"`, `accessibilityState={{ expanded, disabled }}`), content
  region and motion are unchanged; `testID` stays on the root `View`.
- `src/sg/index.ts`: `export * from "./kit/navigation"` already carries both
  the new type and the component; no explicit barrel edit needed.
- Preview: `Collapsible` manifest entry gets `framed`/`bare` variants, the
  specimen renders `bare` inside a host `Card` and `catalog.variant.framed` /
  `catalog.variant.bare` copy is added in en + zh-CN.
- Tests: `src/sg/kit/nav.fixture.tsx` gains a bare specimen inside a host
  panel; `src/sg/kit/nav.test.tsx` pins the framed root radii/shadows, the
  framed row concentric radius (8), no row ring, the bare root with no
  face/radius/shadow, the host card face, and the bare row radius (11);
  `src/preview/panel.test.tsx` adds the framed→bare variant switch.
- Contract gate: `scripts/check-kit-contracts.mjs` rule (y) pins the variant
  type/prop, the `props.variant ?? "framed"` default, the frame split, the
  concentric/control row radii, no `panel()` in the body, the expanded/disabled
  state and no literal hex — 10 probes + 10 self-test cases (713 → 723
  self-checks).
- Docs: `AGENTS.md` current-tree counts (717 tests in 77 files, contract gate
  723 self-checks) and a new bullet; `INTEGRATION.md` navigation inventory and
  next-release migration note; README ×12 test count 715 → 717.

## Limits

- `framed`'s trigger row radius changes from a raw 9 to the concentric 8 (a
  1 pt visual difference), completing the concentric rule; no consumer API
  changes.
- No screenshot recapture (README screenshots stay at sg-v2.10.0 until the
  release bump).
