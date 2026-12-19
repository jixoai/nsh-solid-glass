# Proposal: Solid Glass AI parity

Refs #36.

## Why

`src/sg/kit/ai.tsx` implemented a broad shadcn/ui AI Elements vocabulary with Solid Glass tokens, but it was not
traced from upstream Solid Glass's own agent/AI components. Upstream ships a specific set in
`src/components/ui/*` — bubble, message, message scroller, attachment, composer, reasoning, tool steps, input group,
marker, panel, ask card, context ring, status glyph, turn status, task notice, dot loader, tag, diff view and
questionnaire — with its own metrics and states. The Owner asked for a pixel-level replication of those components,
not an approximate shadcn port.

## What changes

- **Audit**: `research/solid-glass-ai-parity.md` maps every upstream file/export to the native export, records the
  mapped classes and metrics (px sizes, weights, line heights, gaps, radii, states, variants), the naming conflicts
  (`Panel` → `AgentPanel`, `Dot` → `GlyphDot`, class-based tints → colour values) and every omission.
- **Kit**: `src/sg/kit/ai.tsx` is refactored where it overlaps upstream (Bubble/BubbleGroup/variants/overlay
  reactions, Message/MessageGroup/avatar alignment, Attachment sizes/orientation/states/group/trigger, Marker variants,
  Reasoning typography); `src/sg/kit/solid-ai.tsx` adds the missing upstream set (Composer family, Step family,
  DiffView/DiffStats, AskCard, ContextRing, StatusGlyph/RollingNumber/TurnStatus, TaskNotice/DotLoader, Tag,
  AgentPanel/PanelRow, Questionnaire family). All exports are in the barrel.
- **Theme**: one derived token, `bubble-tinted`, transcribed from upstream's `oklch(from primary …)` tint
  (`oklch(0.93 0 0)` light, `oklch(0.3 0 0)` dark).
- **Preview, page and docs**: manifest/covers, specimens/registry, `INTEGRATION.md`, `NOTICE`, the AI page's new
  "Solid Glass agent surfaces" section, en/zh-CN locale keys and tests are updated.
- **Gate**: `scripts/check-ai-parity.mjs` (110 probes, `--self-test`, CI) pins the translated metrics and exports so
  they cannot regress silently.
- **Release**: public exports are added, so the layer moves to `sg-v1.4.0`.

## Non-goals

- No React, Tailwind, class-variance-authority or upstream source is copied. The algorithms (status figures, patch
  parser, token compaction) are re-expressed against nsh primitives, with MIT attribution.
- No new platform is claimed verified: screenshots stay web; the platform matrix remains the authority elsewhere.
- The shadcn-style patterns kept in `ai.tsx` (Trace, Tool, Plan, Task, Queue, Sources, Context, Confirmation, Model
  Selector, Checkpoint, Suggestion, StackTrace, Subagent, Terminal, TestResults, FileTree, PromptInput, Chat) keep
  their existing APIs and visuals; this change adds upstream parity beside them.

## Success criteria

- `nsh check`, `nsh test`, `nsh build`, every script gate and the upstream pin locally.
- `node scripts/check-ai-parity.mjs` and `--self-test` clean; `check-kit-coverage` counts every new export.
- Live web screenshots in en/zh-CN, light/dark, at 1440 and 390 show the composer, step list, ask card, context ring,
  status glyph, notices, tag, panel and questionnaire.
- Known gaps are stated, not hidden: glyph morph blend, shimmer text clip, composer Backspace hand-off, focus-within
  rings, questionnaire state machine, non-transitionable width bars, attachment idle border.
