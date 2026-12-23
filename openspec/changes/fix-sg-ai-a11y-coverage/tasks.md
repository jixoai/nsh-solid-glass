# Tasks: fix-sg-ai-a11y-coverage

- [x] Audit the AI family (`ai.tsx`, `solid-ai.tsx`, `effects.tsx`, existing
  tests) for accessibility, keyboard and reduced-motion gaps.
- [x] Add `src/sg/kit/ai-a11y.fixture.tsx` (focus-tracked sections + readouts)
  and `src/sg/kit/ai-a11y-rm.fixture.tsx` (unpaused effect canvases + running
  AI parts).
- [x] Add `src/sg/kit/ai-a11y.test.tsx` (10 live tests): Composer
  Enter/Shift+Enter/send-vs-stop mark; PromptInput Enter/Shift+Enter/disabled/
  loading/keyboard Stop; disclosure roles + expanded + keyboard toggles
  (Reasoning, Tool, StepRow, StepGroup, Trace, StackTrace, Subagent);
  TurnStatus status vs disclosure; Confirmation alert role + keyboard
  Deny/Approve + reset; ModelSelector/ComposerPick triggers + choose + Escape;
  Sources/Context/InlineCitation popovers; Questionnaire/FileTree roles and
  keyboard; AskCard/Checkpoint/Suggestion/Copy/Attachment/Tag/Bubble
  activation; effects + running AI RM static frames vs live work.
- [x] Preview honesty: Attachment `error`, Composer `loading`, PromptInput
  `disabled`/`loading` specimens + manifest declarations + en/zh-CN copy;
  panel test for the real states; gallery matrix comment 137 pairs / 54
  entries.
- [x] Update README ×12 and AGENTS current-state counts (492 → 503 tests in 56
  files); freeze `sg-v2.2.0` INTEGRATION migration notes untouched.
- [x] Validation: `nsh check`, `nsh test .` (503 tests / 56 files), `nsh build`,
  all repository gates with `--self-test`, `git diff --check`; explicit-path
  commit with identity marker; push branch (PR opened by MainAgent).
- [x] Report audit findings to MainAgent: StepGroup trigger name is its
  summary + diff stats text (no label prop); QuestionnaireChoice accessible
  label is only set for string children (preview passes elements so the name is
  the concatenated content); ModelSelector/ComposerPick popups use Tab+Space
  selection (no arrow-roving keymap); no production `src/sg/**` edit needed.
