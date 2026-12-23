# Change: Solid Glass Views — AI Chat View phase 2 completion + public surface

## Why

`feat-sg-ai-chat-view` (merged as `62e1c24`) landed the stage-1 design and an
unexported spike: the headless controller (`src/sg/views/ai-chat/controller.ts`)
and a skeleton view (`view.tsx`) that reads the bounded window, does not
virtualize, uses a keyed remount for tool rows and a hidden placeholder status
node. The Owner pointed the first consumer app at the design and recorded a
set of hard requirements (first-consumer alignment §1–8 in the stage-1
proposal): a **windowed/virtualized transcript** with a host `renderTranscript`
override, a `renderApproval` details seam, a `renderModelPicker` seam, a
`composer` slot for a rich editor, the tool running → done reactivity, and the
public surface (barrel export, Preview entry, INTEGRATION recipe, locale copy,
docs and gates). nsh 0.11.0 ships a real virtualized, recycling `List` (root
`nsh` export), confirmed working headless by a spike probe before building on
it.

## What Changes

- **Windowed transcript (`src/sg/views/ai-chat/view.tsx`):** the
  `MessageScroller` + `Each` transcript is replaced by a virtualized `nsh`
  `List` over `controller.messages()`: rows keyed by message id, only visible
  + overscan rows mounted by the platform list, `initialScrollAtEnd` +
  `alignment="bottom"`, auto-follow only near the bottom
  (`maintainVisibleContentPosition={{ autoscrollToBottomThreshold: 48 }}`),
  scroll anchoring via `onViewableItemsChange` → `controller.setAnchor`
  (lowest-index viewable key; `null` at the newest edge or when nothing is
  viewable), `onLoadMoreAtStart` + a header `load-earlier` button at the start
  edge calling `ensureLoaded("older")` (it scrolls with the content; scroll to
  the start to reach it), a static muted loading skeleton while
  `loading() === "older"` (no animation loop), and a jump-to-latest button via
  `ListRef.scrollToEnd`. Part rows key on `kind` + `id` and dispatch on the
  live `part().kind` through reactive `If` branches (a recycled cell with a
  colliding part id renders the right branch); row/part testIDs derive from
  the view `testID` prefix. Message ids are unique per window; host pages
  should use unique part ids (collisions are tolerated).
- **Visible status live region:** the hidden 1×1 placeholder (`status=…`) is
  replaced with a small visible polite status line (`role="status"`,
  `accessibilityLiveRegion="polite"`, no `opacity: 0`/1×1 node) whose text IS
  the status words from the labels (`Ready · 2 messages`, `Responding · …`,
  `Waiting for approval · …`, `Error · …`, via `aiChatStatusText`). The `List`
  is the single `role="region"` transcript landmark; the error banner keeps its
  own polite live region.
- **First-page auto-load:** `AIChatOptions.autoLoadInitialPage` (default true)
  loads the newest page once for an empty paged window via `ensureLoaded`
  (WeakSet-guarded per controller; an empty server page returns false and does
  not loop). `slots.header`/`composer`/`error` are read through accessors so
  they stay reactive after mount.
- **Tool step reactivity:** the `Each of={[rowKey()]}` keyed-remount hack is
  replaced by the controlled kit `Tool` (status, input, output, error, patch
  update in place without remounting), so `running → done` renders the
  finished row and output in the same cell.
- **Seams:**
  - `renderTranscript?: (api: AIChatTranscriptApi) => JSX.Element` replaces
    the default list/scroller; `AIChatTranscriptApi` carries `messages`,
    `hasOlder`, `hasNewer`, `loading`, `ensureLoaded`, `setAnchor`,
    `renderMessage`, `labels`, `testID`.
  - `renderModelPicker?: (api: AIChatModelPickerApi) => JSX.Element` replaces
    the default `ModelSelector`; `AIChatModelPickerApi` carries `models`,
    `model`, `setModel`, `labels`, `capabilities`, `testID`.
  - `slots.composer?: JSX.Element` replaces the default composer while the
    host binds draft/attachments/submit/stop through `useAIChat()`.
  - `AIChatApprovalRequest.details?: unknown` is copied onto
    `AIChatApprovalPart.details?: unknown` for `renderApproval` (deadline,
    questions, receipts), additive; approval state and
    `approveTool`/`denyTool` stay.
  - `AIChatModel.data?: unknown` carries opaque host facts by reference
    (`id`/`title` stay the required fields).
  - `AIChatLabels` gains status words, `messageCount(count)` (pluralized),
    `loadingEarlier` and the tool-step words (`toolInput`, `toolOutput`,
    `toolRunning`, `toolDone`, `toolFailed`, `toolDenied`), all with English
    defaults; the unused `you` key is dropped.
- **Public surface (`src/sg/views/ai-chat/index.ts`, barrel):** the 36th
  public module exports `AIChatView`, `AIChatProvider`, `useAIChat`,
  `createAIChat`, `DEFAULT_AI_CHAT_LABELS`, `resolveAIChatLabels` and the
  public types (controller/options/transport/request/run/event/message/parts/
  page/approval/model/attachment/capabilities/labels/error/cache/coalesce/
  telemetry/status, `AIChatViewProps`, `AIChatViewSlots`, `AIChatRenderers`,
  `AIChatTranscriptApi`, `AIChatModelPickerApi`). The four non-component
  values are allowlisted in `check-kit-coverage.mjs`; the two components are
  covered by the Preview entry and named in tests and INTEGRATION.
- **Preview:** `ai` category entry `AIChatView` (covers `AIChatView`,
  `AIChatProvider`; variants default/empty/streaming/tools/approval/paged/
  compact; states default/empty/error — `state=empty` and `state=error` are
  honoured, no dead `error` variant; loading/disabled/hover/focus refused with
  reasons), a deterministic scripted transport (no network; one deferred 0 ms
  action whose `effect` cleanup clears it and releases the controller, no
  `.test` hosts), all visible strings from `catalog.spec.aiChat.*` en/zh-CN
  keys mapped onto `labels` by `t()` (no `you`; `messageCountOne`), specimen in
  `src/preview/specimens/ai.tsx`; the paged variant uses the view's auto-load.
- **Tests:** controller tests extended for approval `details`, model `data`
  and the new label keys/defaults (35 tests stay green); live view tests
  `view.test.tsx` expanded to 9 tests proving windowed list/anchor/load
  earlier/skeleton/scroll load-more, status live-region words across
  idle → streaming → error → awaiting approval, tool running → done in place,
  approval details via `renderApproval`, `renderTranscript`,
  `renderModelPicker` (+ model data), `slots.composer`, `renderMessage`,
  the `empty` slot, `AIChatProvider`/`useAIChat`, and owned `options` release
  on unmount.
- **Docs and gates:** `AGENTS.md` new AI Chat View bullet and count updates;
  `INTEGRATION.md` catalog row + seams + API + next-release migration note
  and current-state counts; `src/preview/README.md`; README ×12 counts;
  `check-kit-coverage.mjs` allowlist; `check-kit-contracts.mjs` 34 AI Chat
  View probes + self-tests (242 checks with the earlier 208); panel test count 134;
  `openspec/changes/feat-sg-ai-chat-view-public/`.

## Impact

- Additive on top of `sg-v2.3.2` (no breaking change, no default change, no
  theme or runtime pin change; nsh stays `0.11.0` `02c8f4f`). The module was
  unexported before, so nothing in the released surface changes meaning.
  Preview catalog 133 → 134 entries, public components 271 → 273, modules
  35 → 36, tests 571 → 581 in 62 files, contract self-checks 208 → 242.

## Non-goals

- No tag or archive in this change (PR #149 is open on
  `feat/sg-ai-chat-view-phase2`; the follow-up release/tag stays separate).
  `feat-sg-ai-chat-view` is left open (phase 3 not started); the stage-1 spec
  stays as the design record.
- Attachment thumbnails (the sibling branch adding `AttachmentMedia`
  children) are not depended on; the default card stays icon-based and
  `renderAttachment` is the seam.
- Data-gap parts (Sources/InlineCitation, Context/ContextRing, Plan/Task/
  Checkpoint/StackTrace/TestResults/FileTree/Terminal/Subagent/TaskNotice/
  Diff*) stay `data` parts / `renderData` / `renderMessagePart`; no invented
  capability.
- No search action, no multi-thread manager, no edit/regenerate/branch UX,
  no markdown renderer, no IME gating (recorded as open design questions in
  the stage-1 proposal).
