# Tasks: feat-sg-button-icon-slots

Owner 2027-01-03 (issue #225, video BV1CS27zREuP). On top of `sg-v2.14.1`. Additive API; no
theme/motion/runtime/version change.

- [x] Internal `src/sg/button-slots.tsx`: `ButtonIcon`, `ButtonShape`, `BUTTON_LINE_HEIGHT = 1.2` (the real laid-out label line box),
  `hasButtonSlot`, `buttonContentHeight`, pure geometric `opticalEndInset` (cap clamp, content-top
  depth, sqrt, round, non-finite/non-positive → 0), `buttonLeftEnd`/`buttonRightEnd`,
  `buttonEndPadding`, `IconSlot` (string → `Icon`; custom node in fixed centred non-shrinking
  pointer-transparent box).
- [x] `kit/base.tsx`: `ButtonProps.icon`/`iconRight` as `ButtonIcon`, `shape?: ButtonShape`;
  `IconButtonProps.icon` as `ButtonIcon`; per-end `paddingLeft`/`paddingRight` via
  `buttonEndPadding`; `corners(buttonRadius(shape()))`; `IconSlot` on both ends + `IconButton`;
  loading takes only the head slot and keeps `iconRight`; capsule spread stays last; re-export
  `opticalEndInset`, `ButtonIcon`, `ButtonShape`; contrast-gated `destructiveTint`/`buttonSurface`
  bodies unchanged.
- [x] `ui.tsx` `Btn`: `icon`/`iconRight: ButtonIcon`, `shape?: ButtonShape`, per-end padding from
  its sm/md metrics (height = content + 2 × padY), `corners(R.pill | R.control)`, `IconSlot`,
  capsule spread last.
- [x] `kit/liquid.tsx` `LiquidButton`: `Omit<ButtonProps, "variant" | "shape">`; fallback passes
  `shape={shape === "capsule" ? "pill" : "control"}`; native tier uses `geometryShape()` end
  padding and `IconSlot`; `liquidButtonControl` call keys unchanged.
- [x] Tests/fixture: `src/sg/kit/icon-slots.fixture.tsx` + `icon-slots.test.tsx` (10 tests: pure
  table, slot order/fixed boxes, string icon, loading head-only, sm/lg/icon-only/IconButton,
  measured md/sm/lg gaps, `Btn`, `LiquidButton` fallback + macOS 27 native); `liquid.test.tsx`
  fallback radii updated (capsule 999, rounded 11); Preview `panel.test.tsx` Button variant test;
  mobile Media rows wrap at 320 px.
- [x] Preview: `BUTTON_VARIANTS` `pill` + `custom-icon` (5 → 7); `actions.tsx` Button specimen uses
  the real kit `Button` for both variants; `preview.variant.customIcon` + Button notes en/zh-CN
  (4002 keys); `panel.test.tsx` VARIANTS counts 5 → 7.
- [x] Contract gate rule (ah): 54 probes + 47 self-test negatives → 1032 self-checks; `good`
  fixture `buttonSlots` + base/ui/liquid/preview/docs needles; `check-kit-coverage` allowlists
  `opticalEndInset`.
- [x] Docs: AGENTS.md bullet + counts, INTEGRATION catalog / Action slots / next-tag migration note
  on top of `sg-v2.14.1`, skill `components.md`/`upgrading.md`, README ×12 counts,
  `llms.txt`/`llms-full.txt` regenerated (10 570 B / 153 480 B) and trimmed only in duplicate-prose sources to stay under
  153 600 B.
- [x] Gates: `nsh check`, `nsh test .` (1109 tests / 83 files), `nsh build`, all `scripts/check-*.mjs`
  (+ `--self-test`), `lint-solid-glass --root .`, `gen-llms --check`, `check-docs-distribution`,
  `git diff --check`; commit explicit paths with `🤖jixoai/nsh-solid-glass@tube95⌨️`; push
  `feat/sg-button-icon-slots`; open PR (no merge).
