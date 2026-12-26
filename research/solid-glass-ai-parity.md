# Solid Glass AI parity (upstream `6e8903e`)

This note is the audit of the AI/agent surface: what upstream Solid Glass ships in
`src/components/ui/*` and `src/solid-glass.css` (pinned commit `6e8903e`, the commit in
`theme/solid-glass.lock.json`), how each part is rebuilt in the nsh kit, and which numbers are
actually checked.

The target is not "shadcn/ui AI Elements with Solid Glass colours". It is upstream Solid Glass's
own set: the composer, tool steps, ask card, context ring, status glyph, turn status, task notice,
dot loader, tag, diff view, panel and questionnaire, plus the transcript parts upstream bases them
on. The native code is original nsh TSX. No React source, class-variance-authority, Tailwind runtime
or upstream component file is copied; the algorithms that are mathematical (the status figures, the
patch parser, token compaction) are re-expressed against nsh primitives. Attribution is in `NOTICE`.

## Sources compared

| Upstream | Native |
| --- | --- |
| `src/components/ui/bubble.tsx` | `src/sg/kit/ai.tsx` `BubbleGroup`, `Bubble`, `BubbleContent`, `BubbleReactions` |
| `src/components/ui/message.tsx` | `src/sg/kit/ai.tsx` `MessageGroup`, `Message`, `MessageAvatar`, `MessageContent`, `MessageHeader`, `MessageFooter` |
| `src/components/ui/message-scroller.tsx` | `src/sg/kit/ai.tsx` `MessageScroller*` (existing behaviour, metrics aligned) |
| `src/components/ui/attachment.tsx` | `src/sg/kit/ai.tsx` `Attachment`, `AttachmentMedia/Content/Title/Description/Actions/Action`, `AttachmentGroup`, `AttachmentTrigger` |
| `src/components/ui/composer.tsx` | `src/sg/kit/solid-ai.tsx` `Composer`, `ComposerFooter`, `ComposerFooterEnd`, `ComposerPick` |
| `src/components/ui/reasoning.tsx` | `src/sg/kit/ai.tsx` `Reasoning` (rebuilt on a plain disclosure, not the old trace card) |
| `src/components/ui/tool-steps.tsx` | `src/sg/kit/solid-ai.tsx` `StepGroup`, `StepList`, `StepRow`, `OutputBlock`, `Step` |
| `src/components/ui/diff-view.tsx` | `src/sg/kit/solid-ai.tsx` `DiffView`, `DiffStats`, `patchStats` |
| `src/components/ui/ask-card.tsx` | `src/sg/kit/solid-ai.tsx` `AskCard` |
| `src/components/ui/context-ring.tsx` | `src/sg/kit/solid-ai.tsx` `ContextRing`, `compactTokens`, `ContextPart` |
| `src/components/ui/status-glyph.tsx` | `src/sg/kit/solid-ai.tsx` `StatusGlyph`, `RollingNumber`, `STATUS_FIGURES`, `Activity`, `Figure` |
| `src/components/ui/turn-status.tsx` | `src/sg/kit/solid-ai.tsx` `TurnStatus`, `formatDuration`, `useElapsed` |
| `src/components/ui/task-notice.tsx` | `src/sg/kit/solid-ai.tsx` `TaskNotice`, `Notice` |
| `src/components/ui/dot-loader.tsx` | `src/sg/kit/solid-ai.tsx` `DotLoader` |
| `src/components/ui/tag.tsx` | `src/sg/kit/solid-ai.tsx` `Tag` |
| `src/components/ui/panel.tsx` | `src/sg/kit/solid-ai.tsx` `AgentPanel`, `PanelRow` (renamed, see conflicts) |
| `src/components/ui/questionnaire.tsx` | `src/sg/kit/solid-ai.tsx` `Questionnaire*` family |
| `src/components/ui/input-group.tsx` | existing `src/sg/kit/ai.tsx` `InputGroup*` (kept; upstream metrics already close) |
| `src/components/ui/marker.tsx` | `src/sg/kit/ai.tsx` `Marker`, `MarkerIcon`, `MarkerContent` |

`scripts/check-ai-parity.mjs` holds 114 probes over these two native modules and the demo page;
`--self-test` proves each probe fires. The gate is wired into CI.

## Metrics that are checked

### Bubble and message (`ui/bubble.tsx`, `ui/message.tsx`)

| Part | Upstream | Native |
| --- | --- | --- |
| `Bubble` max width | `max-w-[80%]` (ghost `max-w-full`) | `maxWidth: "80%"` / `"100%"` |
| `Bubble` gap | `gap-1` (4) | `gap: 4` |
| `BubbleGroup` / `MessageGroup` | `gap-2` (8) | `gap: 8` |
| `BubbleContent` radius | `rounded-xl` = `--radius × 1.4` = 19.6 | `BUBBLE_RADIUS = 19.6` through `corners()` |
| `BubbleContent` box | `px-3 py-2` (12 / 8), `text-sm leading-relaxed`, `wrap-break-word` | `paddingHorizontal: 12`, `paddingVertical: 8`; pages supply 14/22.75 text |
| Bubble variants | default, secondary, muted, tinted, outline, ghost, destructive | same; `accent` kept as an alias of `tinted` |
| Default bubble paint | CSS turns it into clear glass over `--secondary` | `secondary` fill + `BLUR.control` + glass-control rim/edge/contact |
| Muted/outline | CSS paints both with `--panel` and drops their border | panel fill + glass rim + edge |
| Tinted | `oklch(from primary 0.93 c*0.4 h)` / dark 0.3 | new `bubble-tinted` theme token: `oklch(0.93 0 0)` / `oklch(0.3 0 0)` |
| Destructive | `bg-destructive/10`, destructive ink, 30%/16% inset edges | same through `token("destructive")` and `color-mix` |
| Ghost | no pane, no radius, no padding, full width | same (`corners(0)`, no padding) |
| Reactions | absolute `z-10` pill, `gap-1`, `px-1.5 py-0.5`, `text-sm`, `bg-muted`, `ring-3 ring-card`, `has-[button]:p-0`, `align` defaultVariants `"end"`, top/bottom ±75%, left/right 12 | **in-flow** flat popover pane (intentional divergence: the row stays in the Bubble column so a following sibling never sits under the pills; upstream's overlay needs a larger row gap), 2 pt inset, `corners(R.pill)`, rim/under-rim/edge/contact edge recipe, no absolute/translate; buttons own their padding (min 28 pt, px 8 / py 4, gap 4), 13 pt label, 13 pt tabular muted count, `selected()` pane when active; row `flexWrap: "wrap"` + shrinking buttons; `side`/`align` kept (flow order decides where a `side="top"` row sits; alignment follows `align` or the Bubble, never `side`) |
| `Message` row | `flex w-full gap-2 text-sm`, end reverses | `gap: 8`, `row-reverse` for end |
| `MessageAvatar` | `min-w-8 self-end rounded-full bg-muted`, lifted 32 with footer | 32 pt tile, `alignSelf: "flex-end"`, optional `footer` lift −32 |
| `MessageContent` | `gap-2.5` (10) | `gap: 10` |
| Header/footer | `px-3 text-xs font-medium text-muted-foreground`, ghost drops inset | 12 pt, weight 500, muted; `ghost` prop drops inset |
| `MessageScrollerContent` | `gap-6` (24) | `gap: 24` |

### Attachment (`ui/attachment.tsx`)

| Variant | Metrics |
| --- | --- |
| default | card pane, radius 19.6, `gap-2` (8), `text-sm` (14), min width 160 |
| sm | radius 19.6, `gap-2.5` (10), `text-xs` (12), media 32 |
| xs | radius 14, `gap-1.5` (6), `text-xs`, media 28, media radius 11.2 |
| media | `aspect-square w-10` (40), 14 pt radius, muted fill; vertical becomes full width; icon 16 (vertical 24, xs 14) |
| content | `flex-1 min-w-0 leading-tight`; vertical adds 4 pt horizontal inset |
| title / description | title 14/12 medium, one line; description 12, 2 pt above, muted (destructive at `error`) |
| actions | inline; vertical is absolute at 12/12, z 20 |
| states | `idle` dashed border, `uploading`/`processing` spinner, `error` destructive tint, `done` |
| orientation | horizontal `min-w-40`; vertical `w-24`, content `w-30` |
| group / trigger | horizontal snap rail with 12 pt gap; trigger is an absolute inset press target |

The glass-pane CSS sets `border-width: 0` on `bg-card`; the native `idle` state still draws its
dashed outline because the state is otherwise invisible. This is the one intentional deviation from
the cascade, recorded below.

### Composer (`ui/composer.tsx`)

| Metric | Upstream | Native |
| --- | --- | --- |
| pane | `rounded-xl bg-card py-2 pr-1 pl-2` | `19.6`, `pane()`, padding 8 / 4 (top/bottom/left/right) |
| above row | `gap-1.5 px-1 pt-0.5 pb-2` | gap 6, padding 4/2/4/8 |
| control row | `flex-wrap items-end gap-1`, text group `min-w-48 flex-1` | same: 192 pt min, gap 4 |
| input | `py-1 text-sm leading-6`, max height 200 | padding 4, 14/24, maxHeight 200, native submit behaviour |
| send mark | 32 pt transparent button, 16 pt arrow, quiet 10 pt square while stopping | 32 pt press target, arrow-up / drawn 10 pt square |
| footer | `mt-1 gap-1 pr-[9px] pl-2.5` | marginTop 4, gap 4, padding 9/10 |
| footer end | `gap-0.5`, pushed right | gap 2, `marginLeft: "auto"` |
| pick trigger | `h-6 gap-1 rounded-sm px-1.5 text-[12px]`, held lit | height 24, gap 4, radius 8.4, padding 6, selected when open |
| pick menu | `w-72` when hints, label 11, options 13, hints 12 | same widths and type roles |

Enter sends and Shift+Enter breaks through nsh's native `submitBehavior="submit"`. The upstream
`onBackspaceAtStart` hand-off is not exposed: nsh's input does not report the selection in the
key event the kit receives, so a caller composes that behaviour above the composer. Autosizing is
native (the nsh input grows with its content); no `ResizeObserver` is needed.

### Reasoning (`ui/reasoning.tsx`)

- Summary: 12.5 pt, 6 pt gap, 14 pt chevron turning 90°; muted at rest, and the
  gradient-clipped `shimmer` ink while `streaming` (upstream's `thinking` + `.status-shimmer`).
- Body: `mt-2 border-l-2 pl-3`, 13 pt with leading 1.625 (21.125), muted.
- Streaming: while `streaming` the summary stays on `title` and a supplied `streamingStatusLabel`
  plus `streamingDescription`/duration line shows, preserving the earlier kit's readout. The default
  is `Thought process` / `Thinking…` when no title is supplied.
- The old trace-card surface is gone; upstream's reasoning is a plain disclosure.

### Tool steps and diff (`ui/tool-steps.tsx`, `ui/diff-view.tsx`)

- Row line: 13 pt muted, 12.5 pt truncated label, 14 pt chevron, `gap-2`.
- Output block: `glass-panel`, 11.2 radius, header `px-3 py-1` at 11 pt, body 11.5 pt mono at
  leading 1.6, max height 256.
- Step list: glass panel, each row `px-2.5 py-1.5` (10 / 6), divided by a hairline.
- Step group: one line with "Ran N steps" / "Running N steps" builders and total diff stats;
  a single finished step renders as a row.
- Diff view: glass panel, 11.2 radius, max height 320, mono 11.5/1.6; added lines success tint,
  removed destructive, hunks muted and spaced 4 pt; headers dropped by the same hunk-aware parser.
- Diff stats: 12 pt tabular `+n` / `−n`.

### Ask card, context ring, panel

- Ask card: glass panel, 11.2 radius, `px-3.5 py-3` (14 / 12), eyebrow 11.5 in
  `status-interrupted`, question 14 at 22.75, options row 10 pt above with 6 pt gaps, 28 pt
  glass-chosen buttons at 8.4 radius.
- Context ring: 24 pt trigger, 8.4 radius, 14 pt ring (16 viewBox, radius 6, 2 pt stroke, round
  cap), blue/amber/destructive at 70%/90%; popover 288 pt wide, 12 pt padding; summary 12.5;
  bar 4 pt with 1 pt gaps; detail rows 12 pt with 44 pt share column; note 11.5/17.
- Panel: `AgentPanel` is upstream's `Panel`: glass panel, 11.2 radius, 32 pt header, 2 pt gaps,
  title 12.5 medium at 90%, 24 pt close target; `PanelRow` is 28 pt high, 8.4 radius, 8 pt inset,
  12.5 pt text, clear glass when chosen.

### Questionnaire (`ui/questionnaire.tsx`)

- Container `gap-4` (16); progress 12 pt medium muted, min 84 pt wide.
- Title 16 pt at 22; description 14/20; choices `gap-2`.
- Choice: min height 44, 14 pt radius, 12 pt horizontal and 10 pt vertical padding, input border,
  primary 40% border and muted fill when checked; indicator 16 pt (4 pt radius or circle), 14 pt
  tick / 8 pt dot; shortcut 20 pt tile with 10 pt mono.
- Input: 44 pt tall (phone-size; upstream drops to 32 at its `sm` breakpoint), 14 pt radius,
  10 pt inset, 16 pt text.
- Error 14 pt destructive; actions min height 44; Previous outline on the left, Skip outline and
  Next/Submit primary on the right.

### Status glyph and turn status (`ui/status-glyph.tsx`, `ui/turn-status.tsx`)

- Glyph box 16, three points at radius 1.7, the exact corner/ring/atom/tumble/lap/circuit/wave/
  sweep/reach/gather figures and their blend timings (`thinking` 4×4.5 s, `writing` 2×4 s,
  `running` 2×5.2 s).
- `RollingNumber` counts over 350 ms; reduced motion lands on the value.
- Turn status: 20 pt line, 6 pt gaps, 8 pt between glyph and label, 12.5 pt label, elapsed seconds
  hidden until 1 s, `·` separator, tokens with the label, optional trailing slot and disclosure.
  The label is gradient-clipped with the `shimmer` palette (nsh 0.11 `backgroundClip: "text"`),
  truncated to one line; upstream animates its background position, which nsh does not express (see
  omissions).
- The glyph is drawn on a Canvas (the upstream SVG is not available as a primitive); the points,
  radii and figures are identical, the morph blend between figures is not implemented (the figure
  changes at once).

### Task notice, dot loader, tag

- Notice rows: 12.5 pt muted, 8 pt gaps, 6 pt dot (success 80%, destructive, muted 60%),
  note after a middle dot.
- Dot loader: 3 pt dots, 2 pt gaps, 1.2 s cycle with 160 ms stagger, flat opacity under reduced
  motion.
- Tag: 28 pt high, max width 176, 8.4 radius, 8 pt left inset and 4/8 right, 12 pt text, 14 pt
  icon; progress fill primary/15 behind the tag, percent 10 pt at least 28 pt wide; error turns
  destructive; armed uses the brighter rim.

## Naming conflicts and compatibility

| Upstream | Native | Reason |
| --- | --- | --- |
| `Panel` | `AgentPanel` | `Panel` is already a public primitive (`src/sg/ui.tsx`). Renaming avoids a duplicate export and keeps existing consumers. |
| `Dot` (glyph point type) | `GlyphDot` | `Dot` is a public primitive component. |
| `ContextPart.tint` (a background class) | `ContextPart.tint` (a colour value/token) | nsh has no class runtime; pages pass `token(...)`. |
| `BubbleVariant` had `accent` in the earlier kit | `tinted` is upstream's name; `accent` remains an alias | Additive, no page breaks. |
| `Attachment.status` | `state` is preferred; `status` remains | Additive. |
| `AttachmentMedia.size` was a number | `size` accepts `number` (legacy box in points) or `default/sm/xs`; `boxSize` keeps the override. Omitting `size` now follows the upstream 40 pt default (v1.3.x drew 30 pt): pass `size={30}` to preserve the old box. | Backward-compatible API; documented default-size change. |
| `Marker.label` / `tone` | With no `variant` the earlier divider/pill marker renders (`label`, `tone` kept); `variant` opts into the upstream row/separator/border | Backward-compatible. |

The earlier public AI vocabulary (`Trace`, `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`,
`Sources`, `InlineCitation`, `Context`, `Confirmation`, `ModelSelector`, `Checkpoint`, `Suggestion`,
`StackTrace`, `Subagent`, `Terminal`, `TestResults`, `FileTree`, `PromptInput`, `Chat`) is unchanged
and remains exported. `PromptInput` is still the richer shadcn-style composer; `Composer` is the
upstream parity component.

## Accessibility additions (issue #33 follow-up, additive)

- `StepGroup` accepts `accessibilityLabel` for its disclosure trigger; the default name is the
  summary line (`summary` or the `ranLabel`/`runningLabel` builder), never the diff stats text
  that sits beside it.
- `QuestionnaireChoice` accepts `accessibilityLabel`; string children still default to the child
  string. The kit has no text extraction from element children, so callers pass the label (the
  demo page and the Preview specimen do).
- `ModelSelector` and `ComposerPick` popups rove with ArrowDown/ArrowUp (clamped at the ends),
  Home/End, skip `disabled` rows, choose with Enter/Space (`keymap` + `forFocus`, the `Listbox`
  pattern), and Escape closes back to the trigger. `ModelOption.disabled` and
  `ComposerPickOption.disabled` are additive.

## Omissions and limits (not claimed as pixel-identical)

1. **Status glyph morph.** The three points switch figures at once; the 450 ms blend between figures
   is not implemented. Every figure's geometry and timing is ported.
2. **Status shimmer.** nsh 0.11 (0.11.0, kept in 0.11.1) has `backgroundClip: "text"`, which clips the gradient to the glyphs, so
   the label carries upstream's exact `muted-foreground 35% → foreground 50% → muted-foreground 65%`
   palette at 100°. The sweep itself is not animated: nsh has no `backgroundPosition` /
   `backgroundSize` and no custom keyframes, and `transitionProperty` does not animate
   `backgroundImage` (a `mask-image` masks the whole text, so it cannot move a highlight inside the
   glyphs). The static gradient is the honest mid frame; Windows fills the glyphs with the top
   gradient layer only, GPUI draws the first visible stop with no box, and a TUI gives each character
   the gradient colour at its place.
3. **Composer backspace hand-off.** `onBackspaceAtStart` is not exposed (selection position is not in
   the key event nsh hands the kit); callers compose it above the composer.
4. **Composer autosize.** The native composer uses nsh's multiline input; it does not yet grow with
   content the way upstream's `ResizeObserver` path does.
5. **Attachment focus-within ring.** Upstream lights the card when a child takes focus; the native
   card has no focus-within primitive. The hover, error, idle and vertical states are present.
6. **Attachment idle border.** Upstream's `.bg-card { border-width: 0 }` rule cancels its own
   dashed idle border; the native kit keeps a dashed hairline because the state is otherwise
   invisible. This is the only deliberate visual deviation in this pass.
7. **Questionnaire is presentational.** `Questionnaire*` render the parts and take `onPress`
   callbacks; the caller owns step state. Upstream's primitive owns Previous/Next/Skip/Submit
   transitions, which are not reimplemented as a state machine.
8. **Context ring bar animation.** Width transitions are not a nsh-transitionable property; the bar
   updates at once. The ring arc is drawn at the exact fraction.
9. **InputGroup.** Kept from the earlier kit; its anatomy matches upstream but this pass did not
   re-trace every metric.
10. **Platform scope.** Screenshots were captured on web only. The native components use the same
    views/tokens on macOS/iOS/Windows/Linux; the platform matrix in
    `research/platform-matrix-0.10.md` still governs blur and corners.

## Verification

- `node scripts/check-ai-parity.mjs` and `--self-test` (114 probes): radii, paddings, gaps, font
  sizes, line heights, variant names and the exports above.
- `src/sg/kit/solid-ai.test.tsx` drives the live gallery: composer send/stop and pick, status
  disclosure and rolling tokens, step lists and diff disclosure, ask/context, notices/loader/tag,
  panel selection and attachment trigger, questionnaire choices and actions.
- `src/sg/kit/ai.test.tsx` covers the transcript, reactions, avatar alignment, reasoning disclosure,
  attachment and the existing patterns; the bubble radius assertion is 19.6 → 20 rounded.
- `nsh check`, `nsh test`, `nsh build`, `check-kit-coverage`, `check-i18n`, `check-corners`,
  `check-motion`, `check-neutrality`, `check-kit-contracts`, `check-version` and the upstream pin.
- Screenshots were captured locally during verification (web, light/dark, en/zh, 1440 and 390) and are
  not tracked in the repository; rerun the web demo on the current build for fresh evidence.
