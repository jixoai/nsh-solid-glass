# Change: Preview state honesty round 2 — audit and fix every declared state

## Why

Issue #33 Batch 3's earlier slice (`fix-sg-state-matrix-coverage`, PR #138)
fixed the contradictions known then and added `PreviewStates.fixture.tsx` +
the `gallery.test.tsx` mount test. That test only proves every declared
`(entry, state)` cell mounts — not that the state actually changes the
specimen versus `state=default`. Round 2 audits all declared non-default pairs
with a headless camera (text, accessibility semantics, keyed views, node
types, layout geometry, resolved view styles) and adds a regression guard.

## Audit result

Fixture: `PreviewStates.fixture.tsx` (55 multi-state entries, 142 state cells,
87 non-default pairs), mounted once at 1000 × 40000 (headless, manual clock so
the InlineConfirm countdown is stable), comparing each `state=<s>` cell with
`state=default` through:

- **text**: accessibility names (`app.accessibility` flattened)
- **semantics**: role, label, disabled, selected, busy, checked, pressed,
  expanded, value, current, level, description
- **views / node-types / layout**: keyed testIDs, layout node types, frame
  geometry
- **style**: `app.viewStyle` per shared testID (backgroundColor, opacity,
  cornerRadii, borders, boxShadow)

Result before the fixes:

| Signal | Pairs (of 87) |
| --- | --- |
| text | 73 |
| semantics | 67 |
| style | 24 |
| keys / node types | 6 / 30 |
| layout geometry | 81 |
| **identical to default (dishonest)** | **2** |

Dishonest pairs found:

| Pair | Why it was dishonest | Resolution |
| --- | --- | --- |
| `Textarea.empty` | The first variant was `empty` (`value: ""`) and `TextareaSpecimen` starts empty unless `variantId === "filled"`; the bulk fixture renders the first variant, so default and `empty` rendered identical. | **Fixed**: `TEXTAREA_VARIANTS` orders `filled` first (default is filled real text); `state=empty` now clears it. Default variant id changes `empty` → `filled`; variant list unchanged. |
| `InlineConfirm.focus` | `initialFocus` really is passed (`confirm` vs `deny`), but the live readout always printed the default-deny copy "initial focus on Cancel", so text/accessibility/semantics/views/layout/style were identical. | **Fixed**: the specimen's readout uses a dedicated `catalog.spec.hud.confirmFocusNote` ("Focus · initial focus on Allow · Enter approves, Tab wraps to Cancel, Escape denies.") in en + zh-CN. The initial-focus behavior was already real (kit-level `hud.test.tsx` options test on `hud-options.fixture.tsx`, around line 371: Enter on default denies, Enter on `initialFocus="confirm"` allows; the real Preview panel probe in `gallery.test.tsx` pins the same: Enter on `default` denies, Enter on `focus` allows). |

Also hardened in this round (previously "text only" / not measurable):

| Pair | Before | After |
| --- | --- | --- |
| `Button.hover` | `filter: "brightness(1.18)"` on primary and no live style signal on the secondary default variant (style array shadowed; `viewStyle` showed the same colors). | Primary hover uses `opacity: 0.94` (matching the kit's `buttonHover("primary")`); the wrapper carries `testID="preview-button-ring"` so the `focus` ring is measurable by style (`focus` differs from `default`, `hover` equals `default`). Secondary hover's `token("hover")` is a real style difference when the style layers resolve in order (verified on the kit `Button`: direct style backgroundColor resolves to `#ffffff14` hover vs `#ffffff12` control). |
| `Input.error` | Error changed only the field edge style (no text readout); kept as verified-by-style. | Unchanged — proven by the audit's style signal and the dedicated error-edge probe (`edge("error") != edge("default")`). |
| `Toggle.disabled`, `Accordion.disabled`, `Pagination.disabled`, `Tree.disabled`, `AccordionParts.disabled` | No accessible-name change; change is `disabled` semantics only. | Unchanged — verified by the semantics signal (`disabled: false -> true`). |
| `Calendar.disabled`, `DatePicker.disabled`, `TimeField.disabled`, `ColorPicker.disabled`, `Toolbar.disabled` | Change is semantics + style (opacity/disabled cells). | Unchanged — verified by semantics + style. |

Result after the fixes: **87 / 87 non-default pairs differ from default** —
75 by text, 67 by semantics, 24 by style, 6 by keyed views, 30 by node types,
81 by layout; **0 identical**.

## What changes

- `src/preview/manifest.ts`: `TEXTAREA_VARIANTS` puts `filled` first (the
  default variant renders filled text; `empty` is visible). No state added,
  removed or re-pointed — the declared matrix stays 55 multi-state entries /
  142 state cells / 87 non-default pairs. No `covers`, catalog or public
  surface change.
- `src/preview/specimens/actions.tsx`: primary `hover` uses `opacity: 0.94`;
  the Button wrapper gains `testID="preview-button-ring"` so the focus ring is
  measurable.
- `src/preview/specimens/hud.tsx` + `locales/preview-catalog.{en,zh-CN}.yml`:
  `InlineConfirm` focus state uses `confirmFocusNote` (the default-deny copy
  stays for default).
- `PreviewStates.fixture.tsx`: wraps each specimen in a
  `preview-state-spec-<entry>-<state>` view so tests scope to the specimen,
  not the cell header.
- `src/preview/gallery.test.tsx`:
  - `gallery: every declared non-default state measurably changes its specimen (honesty audit)` —
    the 87-pair audit with a pinned matrix (exact equality: 87 pairs / 55 entries; update these numbers when the manifest's declared states change) and a report
    naming any identical pair.
  - `gallery: state readouts match the rendered state (focus ring, filled textarea, InlineConfirm focus)` —
    dedicated probes for the focus ring (`preview-button-ring`), the error
    edge, the filled `Textarea` default vs `empty`, `InlineConfirm`'s
    focus copy (bulk matrix and real Preview panel), and the Preview panel's
    Enter behavior on both cells (default denies on Cancel, focus allows on Allow).
  - Count comment updated: 142 state cells (87 non-default pairs) / 55 entries;
    the mount test still checks every cell.
- Docs: `AGENTS.md` Components Preview bullet; `INTEGRATION.md` next-release
  migration note; `src/preview/README.md` state honesty section; README ×12
  test counts 589 → 591 tests / 64 files.
- No version bump, no tag, no public API/theme/motion/runtime change.

## Non-goals

- No manifest state added or removed.
- No public component change; the kit `Button` already used `opacity: 0.94`
  for primary hover — the specimen now matches it.
- No new Preview entries or variants; catalog stays 134 entries / 273
  components / 36 modules.

## Success criteria

- Every declared non-default state differs from `state=default` in at least
  one of text, semantics, keyed views, node types, layout or resolved style;
  the guard fails by name when a specimen stops honoring `props.state`
  (negative-tested: reverting `InlineConfirm`'s copy or `Textarea`'s variant
  order makes the audit fail with the exact pair name).
- `nsh check`, `nsh test .` (591 tests in 64 files), `nsh build`, every gate
  and its `--self-test`, `lint-solid-glass.mjs --root .`,
  `gen-icon-data.mjs --check`, `check-upstream-pin.mjs --local` and
  `git diff --check` are green on nsh 0.11.0 (`02c8f4f`).
