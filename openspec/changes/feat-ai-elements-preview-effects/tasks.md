# Tasks: AI Elements, Preview home, ReactBits effects

Refs #34. Independent review required before merge; vision audit for native UI.

## Slice 1 — AI Elements kit + demo

- [ ] 1.1 `src/sg/kit/ai.tsx`: base elements — `Bubble`/`BubbleContent`/`BubbleReactions`, `Message`/
      `MessageAvatar`/`MessageContent`/`MessageHeader`/`MessageFooter`, `MessageScroller` family
      (`MessageScroller`, `MessageScrollerViewport`, `MessageScrollerContent`, `MessageScrollerItem`,
      `MessageScrollerButton`), `Attachment` family, `InputGroup` family, `CodeBlock` family, `Trace` family
      (`Trace`, `TraceLine`, `TraceIcon`, `TraceTitle`, `TraceDescription`, `TraceCollapsible`,
      `TraceCollapsibleTrigger`, `TraceCollapsibleContent`), `Marker` family.
- [ ] 1.2 Patterns — `Reasoning`, `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`, `Sources`, `InlineCitation`,
      `Context`, `Confirmation`, `ModelSelector`, `Checkpoint`, `Suggestion`, `StackTrace`, `Subagent`,
      `Terminal`, `TestResults`, `FileTree`, `PromptInput` (attachments, autogrow, send/stop, model/effort slot),
      `Chat` composition helper if useful.
- [ ] 1.3 Fixtures/tests: live fixture + headless tests for sending a prompt, reasoning open/close, tool states,
      approval confirm/deny, plan/task/queue progress, sources/citation, model selector, file tree, terminal,
      test results, stack trace, scroller anchor/jump behavior.
- [ ] 1.4 Live `AI Assistant` demo page (`src/pages/AI.tsx`) with scripted streaming conversation exercising the
      full pattern set; all copy via `locales/ai.*` en + zh-CN; no duplicated local styling.
- [ ] Acceptance: nsh check/test/build, neutrality, corners, motion, i18n; vision captures en/zh light/dark.

## Slice 2 — Preview as home + full coverage

- [ ] 2.1 Make Components Preview the default route and first Start item; move Overview to a secondary slot; update
      shell/title/App tests, README/INTEGRATION/docs and locale metadata; `?page=preview` remains deep-linkable.
- [ ] 2.2 Expand `src/preview/**` catalog/manifest/registry to cover every public component in `src/sg` (kit, AI
      Elements, effects, shells/primitives), with live specimens, variants/states where meaningful, search,
      grouping, theme, en/zh; overview/preview remains stable at narrow widths.
- [ ] 2.3 Add `scripts/check-kit-coverage.mjs` (+ `--self-test`) requiring every public component export to appear
      in `INTEGRATION.md`, the preview catalog and at least one test assertion; wire into CI and AGENTS/README gates.
- [ ] Acceptance: preview as home renders, `nsh test` covers route default + preview entries; coverage gate green.

## Slice 3 — ReactBits-inspired effects

- [ ] 3.1 `src/sg/kit/effects.tsx`: cross-platform native effects — `Aurora` (WGSL Shader with Canvas/opaque
      fallback), `Particles` (Canvas 2D), `BorderBeam` (Canvas 2D), `CountUp` (native animated value/NumberFlow),
      `BlurText` (native word blur reveal), `SpotlightCard` (pointer radial light with static fallback); reduced
      motion honored; tokens only.
- [ ] 3.2 Fixtures/tests + live `Effects` page (`src/pages/Effects.tsx`, locales/effects.* en + zh-CN) with
      interactive controls; preview entries; `research/reactbits.md` + README/NOTICE attribution (MIT + Commons
      Clause; ideas reimplemented natively, no copied source).
- [ ] 3.3 Verify Canvas/Shader cross-platform limits and document fallback matrix; vision captures web/macOS.
- [ ] Acceptance: effects animate without console errors, pause/static under reduced motion, gates green.

## Slice 4 — Integration, verification, release

- [ ] 4.1 Full gates + independent three-axis review (P0=0/P1=0) + vision audit.
- [ ] 4.2 Reconcile docs, tag `sg-v1.3.0`, republish Pages/Release, rebuild artifacts, archive change, notify.
