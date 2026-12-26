# Change: BubbleReactions pill style and layout fix (Owner screenshot, 2026-12-26)

Patch on top of `sg-v2.9.9`: the `BubbleReactions` vote row (AI page and Preview `Bubble` specimen; used by consumers) has broken style and layout — the Owner screenshot shows `有帮助 4` / `不太对 0` as a cramped, double-outlined dark capsule that clips its 14 pt label, overlapping both the bubble's bottom edge and the following `Sources` block ("来源" label sits under the pill). Merged via PR #168 and released in `sg-v2.9.10`.

## Why

- Style: the outer `popover()` capsule (`paddingHorizontal: 6`, `paddingVertical: 2`, flat 14 pt text) and each inner reaction button (`paddingHorizontal: 4`, `paddingVertical: 2`) stack two pill paddings; `selected()` adds an inset ring + contact shadow inside the ringed outer pill, so the active vote reads as a nested oval with clipped text. Upstream (`ui/bubble.tsx` `bubbleReactionsVariants`) is `rounded-full bg-muted px-1.5 py-0.5 text-sm ring-3 ring-card has-[button]:p-0` — when the row contains buttons the container has no padding and the buttons carry their own; upstream's interactive example uses `variant="ghost" size="xs"` / `secondary icon-xs` buttons.
- Layout: `BubbleReactions` is `position: absolute` at the Bubble's bottom edge with `transform: translateY(20)`; it leaves the flow, so it overlaps the bubble border and the next sibling (`Sources` in `src/pages/AI.tsx`, `Sources`/`MessageFooter` in specimens). The upstream docs say to leave vertical gap between rows for this overlap, but the kit's own page and consumer usage put a sibling directly after the bubble, so the overlap is a defect, not a design choice, here.

## What changes

- `src/sg/kit/ai.tsx` `BubbleReactions`:
  - Layout: become an in-flow row inside the `Bubble` column (no `position: absolute`, no `transform: translateY`), so the bubble reserves its height and following siblings (`Sources`, footer) no longer sit under the pills. Keep the `side?: "top" | "bottom"` and `align` props (API compatible; `align` still sets start/end alignment; `side` selects where an edge-anchored row sits relative to the bubble — when `side="top"` the row sits above the bubble content if placed first, otherwise honoured as the anchoring edge without leaving flow; document the change in the migration note).
  - Style: flat single glass pill row — outer pane with `popover()` paint but no double padding around buttons (container padding 0 or 2 with buttons carrying the padding), each reaction a compact pill button (`role="button"`, min 28 pt target height / paddingHorizontal ~8, paddingVertical ~4, gap 4, 13 pt label, count in `muted-foreground` tabular), active state the standard `selected()` pane without a second ring / contact shadow clipping the text; hover/press/focus ring unchanged. No literal hex, continuous corners (`corners(R.pill)`), `MOTION` transitions.
  - Keep accessibility labels (`"${label}, ${count}"`), `selected` state, `onToggle`, testIDs.
- Tests: update `src/sg/kit/ai.test.tsx` reactions test to also assert layout (reaction row is inside the bubble column and its bounds do not overlap the following sibling, e.g. `MessageContent` children layout from `app.layout`), no clipping (text bounds inside the pill, pill height >= label line height + padding), and the existing count press still increments; Preview specimen `BubbleSpecimen` and page `AI` verified.
- Parity: update `research/solid-glass-ai-parity.md` reactions row and `scripts/check-ai-parity.mjs` probes to the corrected values (say what changed and why — the upstream `has-[button]:p-0` rule); keep `--self-test` passing.
- Docs: `INTEGRATION.md` / `AGENTS.md` notes + migration note for the next release; `check-kit-contracts.mjs` probe if any pins the old absolute positioning (search `BubbleReactions`).
- OpenSpec: this change's proposal/spec/tasks.

## Limits

- Headless verification on nsh 0.11.0; real-host screenshot re-capture stays with the demo evidence level.
- No theme/motion/runtime change; no new public export.
