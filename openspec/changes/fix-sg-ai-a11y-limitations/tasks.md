# Tasks: fix-sg-ai-a11y-limitations

- [x] `StepGroup` (`solid-ai.tsx`): optional `accessibilityLabel`; default name
  is the summary line (`summaryText()`), never diff stats text.
- [x] `QuestionnaireChoice` (`solid-ai.tsx`): optional `accessibilityLabel`
  overriding the string-child default; element children keep their
  concatenated name unless labelled. Demo AI page and Preview specimen pass
  localised labels; tests cover both paths.
- [x] `ModelSelector` (`ai.tsx`) and `ComposerPick` (`solid-ai.tsx`): optional
  `disabled` on model/option rows; ArrowDown/ArrowUp/Home/End roving through
  `keymap.bind(..., { when: "always", forFocus: true })`, Enter/Space choose,
  Escape closes and returns focus to the trigger. Add live roving test.
- [x] `check-kit-contracts.mjs`: new StepGroup / QuestionnaireChoice name
  probes and ModelSelector / ComposerPick roving probes (197 self-checks).
- [x] OpenSpec change `openspec/changes/fix-sg-ai-a11y-limitations/`
  (proposal, spec, tasks), left open/unarchived.
- [x] Docs: `research/solid-glass-ai-parity.md` omissions note, AGENTS.md,
  INTEGRATION.md next-release migration note, README ×12 counts.
- [x] Validation: `nsh check`, `nsh test .`, `nsh build`, every repository gate
  with `--self-test`, `git diff --check`; explicit-path commit with marker; push
  branch.
