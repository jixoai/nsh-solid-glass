# Proposal: AI Elements UI, Components Preview home, ReactBits-inspired effects

Refs #34.

## Why

The Solid Glass kit now has the generic controls, but three gaps remain from the Owner review:

1. **AI Elements** — shadcn/ui's current AI Elements (the 2026 patterns built on shadcn/ui; the older Vercel
   `ai-elements` registry is deprecated) define the chat/agent interface vocabulary. They must be replicated as
   native Solid Glass components: Message, Message Scroller, Bubble, Attachment, Input Group, Code Block, Trace,
   Marker, plus Chat, Prompt Input, Reasoning, Tool, Chain of Thought, Plan, Task, Queue, Sources, Inline Citation,
   Context, Model Selector, Confirmation, Checkpoint, Suggestion, Stack Trace, Subagent, Terminal, Test Results and
   File Tree.
2. **Components Preview** — the preview is still a 13-entry inspector for the old primitives and the home page is
   the prose Overview. Owner asks that Components Preview (a) stay up to date with the whole public kit and
   (b) replace the current home page.
3. **ReactBits effects** — ReactBits has memorable Canvas/Shader/Text effects. nsh has native Canvas 2D and WGSL
   Shader, so a curated cross-platform subset can be ported as native Solid Glass components, with reduced-motion
   and platform fallbacks.

## What changes

- `src/sg/kit/ai.tsx` (plus fixtures/tests): native Solid Glass AI Elements suite (base components + patterns) with
  headless interactions, glass materials, continuous/concentric corners, shared motion/popup motion and localized
  label props. A live AI assistant demo page (`AI Assistant`) drives them with scripted streaming.
- `src/preview/**`: catalog/manifest/registry expand to every public kit component, AI Elements and effects;
  Components Preview becomes the default route/home and first nav item (Overview remains available as a secondary
  page); `scripts/check-kit-coverage.mjs` enforces export ↔ catalog ↔ INTEGRATION ↔ tests coverage with
  `--self-test`, wired into CI.
- `src/sg/kit/effects.tsx` (plus fixtures/tests): ReactBits-inspired native effects — `Aurora` (WGSL Shader with
  Canvas/opaque fallback), `Particles` (Canvas 2D), `BorderBeam` (Canvas 2D), `CountUp` (native animated value),
  `BlurText` (native word blur reveal), `SpotlightCard` (pointer radial light) — with reduced-motion, documented
  platform limits, and attribution in `research/reactbits.md` / README.
- Live `Effects` page + AI demo page; Preview gallery showcases everything; docs/README/INTEGRATION updated;
  tag `sg-v1.3.0`; Pages + Release republished.

## Non-goals

- No React, Framer Motion, GSAP, Three.js or DOM/CSS runtime dependency; everything is native nsh TSX/Canvas/Shader.
- No deprecated Vercel `ai-elements` package install; behavior/API reference is the current shadcn/ui AI Elements docs.
- No WebGL/WebGPU-only effects that cannot run or fall back on nsh platforms.

## Success criteria

- `nsh check`, `nsh test`, `nsh build`; neutrality, corners, icon, motion, i18n, kit-coverage gate (self-tests);
  openspec strict validate; independent review P0=0/P1=0 and vision audit.
- Live AI Assistant page reproduces the AI Elements vocabulary (chat thread, prompt composer, reasoning/tool/plan
  traces, sources/citations, confirmation, model selector, context, checkpoint, suggestion, stack trace, subagent,
  terminal, test results, file tree) in en + zh-CN, light + dark.
- `http://nsh-solid-glass.jixoai.com/` opens Components Preview as home; every exported kit/AI/effects component is
  reachable in the preview; effects run on web + macOS and degrade cleanly elsewhere.
