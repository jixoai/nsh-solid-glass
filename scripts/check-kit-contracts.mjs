#!/usr/bin/env node
/**
 * Kit contract gate: small, measurable visual/behavioral contracts that are
 * easy to regress while editing components.
 *
 * Rules:
 *   (a) GlassProgress animates steps: the indicator keeps full width, scales
 *       from the left (`transformOrigin: "left center"`, `scale: [ratio, 1]`)
 *       and transitions `transform` with the shared motion helper; the pill
 *       track clips the indicator (`overflow: "hidden"`) so its rounded slot
 *       owns the corners at every value.
 *   (b) ToastViewport resolves left/right for both naming forms:
 *       `topLeft`/`bottomRight` (suffix) and `leftCenter`/`rightCenter` (prefix).
 *   (c) FluidHighlight keeps equal explicit padding on all four sides (3 pt).
 *   (d) The Collections DataTable header sets an explicit token text colour on
 *       its header cells so the header follows light/dark.
 *   (e) The HUD primitives keep their safety and reduced-motion contracts:
 *       InlineConfirm is an alertdialog with initial focus on deny applied once,
 *       one countdown clock, idempotent callbacks, focus-in/out tracking, no
 *       global Enter/Return/Space/Escape/Tab binding, confirmKeystroke called
 *       over props.confirmKey (not just declared) and shape-checked as the only
 *       helper body that may turn a key into an approval (no forbidden-key
 *       special case inside confirmKeystroke/isForbiddenConfirmKey), a finished
 *       guard in the timeout tick callback, and no reduced-motion gate on the
 *       countdown; Waveform cancels its rAF loop, honours reduced motion, paints
 *       bars at WAVEFORM_BAR_ALPHA, resets its smoothed level when not live and
 *       reads width/height through accessors in the root style so signal-backed
 *       sizes re-layout; LiveTranscript exposes a live region and measures
 *       overflow without timers; RingMeter keeps its 60-tick one-source list,
 *       cancels its rAF loop, freezes its static frame, paints lit ticks at
 *       RING_METER_MARK_ALPHA, exposes a progressbar value and reads its size
 *       through an accessor.
 *   (f) The Windows frameless caption controls: the shared shell core renders
 *       three `desktop={{ windowControl }}` views (minimize, maximize, close)
 *       through `appWindowControls` and reserves `WINDOW_CAPTION_WIDTH` on a
 *       frameless Windows desktop where `titleBar().right` is 0, while every
 *       other platform, a framed window (native room > 0) and full screen
 *       draw none.
 *   (g) The Windows Mica window path: `micaWindow` is true only for Windows
 *       native glass with `windowBackdrop="window"`; `chromeWindowsBlur`
 *       suppresses the per-view host blur on that path; `micaChrome` delegates
 *       to `micaWindow`; and all three shells route their navigation/chrome
 *       surfaces through `chromeWindowsBlur(mica())` and paint the
 *       `floatingWindowChrome()` wash when Mica is on. A literal
 *       `{ ... backdrop: { material: "blur" ... } ... }` anywhere in a shell
 *       source fails unless it sits inside `chromeWindowsBlur`'s own definition
 *       (signature return type included) in `shell-core.tsx`, so a single-brace
 *       ternary branch, a trailing comma, an extra prop, a multiline object or
 *       `as const` cannot slip a per-view blur past the gate.
 *   (h) Consumer components (issue #135): Item is a role=button row on
 *       corners(R.control) with hovered()/selected() and the 0.55 disabled fade;
 *       Listbox exposes role=listbox/option and binds ArrowDown/ArrowUp,
 *       Home/End and Enter/Space through keymap with forFocus, skipping disabled
 *       options; Status reuses Dot with role=status and a polite busy live
 *       region and no animation loop; PasswordInput is the kit Input masked by
 *       default with an eye/eye-off IconButton toggle and English labels;
 *       PageHeader measures itself with containerQuery and stacks under 520 pt;
 *       InputGroup keeps stacked padding 8 / gap 7 and adds the inline 36 pt
 *       row (gap 8, paddingHorizontal 11, 34 pt / 14 pt input) through an
 *       orientation context and inline addon slots; MenuSectionHeading is a
 *       muted header row (10.5 pt / 0.5 letterSpacing, muted-foreground).
 *
 *   (h) The SmallWindow layout (fix-sg-small-window-material material + drag
 *       follow-up): the window material is the AppShell floating canvas's
 *       (`FloatingChromeLayer` / `floatingChromeStyle()`): macOS uses the
 *       `sidebar` behindWindow NSVisualEffectView on every version (`mac26` /
 *       `macpre` tiers, no `glassEffect`/`glassTintColor`/wash, transparent
 *       window), Windows Acrylic keeps the per-view host blur via
 *       `chromeWindowsBlur(false)` (no app wash), Windows Mica uses the shared
 *       40% `floatingWindowChrome()` wash, iOS pairs `backdropMaterial:
 *       "regular"` with `BLUR.pane` (no wash), web uses the shared 78%
 *       `floatingChrome()` wash + `BLUR.pane`, and the fallback is opaque
 *       `background` (Android at every API level per nsh#8715 — no android
 *       member/tier — Linux/GTK, terminals, `nativeGlass=false`); the root
 *       frame finish is inset-only (`smallWindowFrameSurface()`: rim, inner
 *       hairline, under-rim; no 24/60 wide outer shade or outer edge ring);
 *       `smallWindowWindow()` returns only real `WindowAttributes` fields (no
 *       dead keys) and keeps the native framed window when `nativeGlass=false`;
 *       only the Windows Acrylic frameless path reserves its own 138 pt; the
 *       root is the drag region (`desktop={{ windowDrag: windowDrag() }}` on
 *       both roots, the `windowDrag = (): boolean => props.windowDrag !==
 *       false` accessor, so the whole non-interactive surface drags while
 *       inputs/press handlers stay clickable; the Windows caption wrapper is
 *       excluded with `desktop={{ windowDrag: false }}`; the Preview specimen
 *       opts out with `windowDrag={false}` and opens its native window with
 *       `transparent: true` on the bottom variant); the surface recipes live
 *       in `materials.ts` (`smallWindowFrameSurface`/`smallWindowFaceSurface`);
 *       and the module carries no literal hex. The rule pins those tiers,
 *       inset-only finish, root/caption drag wiring and Preview opt-out;
 *       self-checks 676 → 691 total after this rule's updated probes and
 *       self-test cases.
 *
 *   (i) The native title-bar height snapshot (issue #141): every shell
 *       (`AppShell`, `NativeShell`, `UnifiedShell`) and the kit `TitleBar`
 *       reads `titleBar().height` exactly once, in a body-level
 *       `const barHeightInitial = ... windowBarHeight(..., titleBar().height, ...)`
 *       snapshot, and exposes it through `const barHeight = () => barHeightInitial`.
 *       A `titleBar()` read inside a style function re-patches the native
 *       `TitleBar` host after mount, which drops presses of nested
 *       Rust-component buttons in its slots on nsh 0.10.x.
 *
 *   (j) The NativeShell and UnifiedShell bar-frame styles are lazy (issue #141
 *       appearance-toggle and resize follow-ups): `barFrame` takes a style
 *       accessor (`style: () => object`) and reads it inside the native
 *       `TitleBar` element (`style={style()}`), and the call sites pass style
 *       accessors rather than eager objects/calls (`sidebarBarStyle`/
 *       `toolbarBarStyle` in NativeShell; `() => ({ width/sidebarWidth(), ... })`
 *       / `() => ({ flex: 1, ... })` in UnifiedShell). An eagerly evaluated
 *       style object ties the enclosing child effect to the appearance scheme
 *       (NativeShell) or to the window width (`sidebarWidth()` reads
 *       `windowSize()`/`insets()`, UnifiedShell); a toggle or resize re-runs
 *       it, replaces the native `TitleBar` node and re-parents its stable slot
 *       children, dropping presses of nested Rust-component buttons in
 *       `toolbarLeading`/`toolbarActions`/`headerMeta`/`headerActions` or the
 *       unified header/sidebar slots (plain `View onPress` survives). With the
 *       lazy getter the props effect patches the host style in place and the
 *       node/slots stay mounted.
 *
 *   (k) IME / CJK composition gating (nsh 0.11.0 measurements): both composer
 *       inputs — `Composer` (`src/sg/kit/solid-ai.tsx`) and `PromptInput`
 *       (`src/sg/kit/ai.tsx`) — build a `compositionGate()` from
 *       `src/sg/kit/composition.ts`, forward its handlers to the
 *       `nsh/base` Input's `onCompositionChange`, and refuse `onSubmit` while
 *       `composition.blocked()` (composing, or the turn a composition ends:
 *       a programmatic submit or send press arrives before the composed text is
 *       committed). The helper keeps the end event immediate and holds the
 *       submit gate one macrotask, the components report the boolean
 *       `onCompositionChange` prop, `InputGroupInput`/`InputGroupTextarea`
 *       forward the `onCompositionChange` boolean prop, and the module carries
 *       no literal hex or i18n import.
 *
 *   (l) The shortcut recorder wrapper (`GlassShortcutInput` in
 *       `src/sg/controls.tsx`): built on `nsh/base` `ShortcutInput` with the
 *       shared glass field recipe (`...glassFieldStyle()`), height 36,
 *       paddingHorizontal 12, the `text-[14px] leading-5` class (the View root
 *       style has no fontSize) and the single 0.55 disabled fade
 *       (`disabledOpacity`); its focus edge is the shared `fieldFocus(false)`
 *       (focus-line) plus `motion(MOTION.base, MOTION.ease, ...)`; the empty
 *       placeholder uses the `data-empty:text-muted-foreground` class and the
 *       recorded value `text-foreground` (the root `style` sets no `color` so
 *       the class owns it); `onChange` forwards the base `{ value }` event as
 *       the kit's plain string; `value`/`defaultValue` default to `null`,
 *       `placeholder` defaults to the English "Record shortcut" and
 *       `accessibilityLabel`/`testID`/`onFocus`/`onBlur` forward; the wrapper
 *       carries no literal hex; and `src/sg/kit/base.tsx` aliases
 *       `ShortcutInput = GlassShortcutInput` beside the other normalized
 *       controls (the barrel exposes both names).
 *
 *   (m) The AI Chat Command View (`AIChatCommandView` in
 *       `src/sg/views/ai-chat/command-view.tsx`), the second view on the same
 *       headless controller: the module index and the barrel export
 *       `AIChatCommandView` and the pure `aiChatCommandSlice` helper; the
 *       view reads the controller through the same `AIChatProvider`/context
 *       (no own transport/state), owns `options` and releases them in an
 *       `effect` cleanup, and carries no i18n import and no literal hex; its
 *       command row is the kit inline `InputGroup` + `InputGroupInput` built
 *       on `compositionGate()` with the submit/Send gate and a Stop mark while
 *       a turn runs; the result slice is bounded (`COMMAND_RESULT_LIMIT`,
 *       from the last user message) and its pane never renders the full
 *       transcript; the status live region is `role="status"` with
 *       `accessibilityLiveRegion="polite"` and real words from
 *       `aiChatStatusText` (no `opacity: 0`/1x1 node); every slot and renderer
 *       in `AIChatCommandViewSlots`/`AIChatCommandRenderers` is read through
 *       a `computed`/accessor so it stays reactive after mount; row/part
 *       testIDs derive from the view prefix (default `ai-chat-command`); the
 *       Preview entry exists with a `covers: ["AIChatCommandView"]` and the
 *       specimen releases its controller on unmount.
 *
 *   (n) The MessageScroller virtualized List body (`MessageScroller` family
 *       in `src/sg/kit/ai.tsx`, additive on `sg-v2.7.0`): `MessageScrollerProps`
 *       declares `items`/`renderItem`/`keyExtractor`/`estimatedItemSize`/
 *       `contentStyle`/`header`/`footer`/`empty`/`accessibilityLabel`/
 *       `onAtEndChange`/`onScroll`/`onViewableItemsChange`/`onLoadMore`/
 *       `onLoadMoreAtStart` (facts `MessageScrollerScrollFacts` =
 *       offsetY/viewportHeight/contentHeight); the scroller chooses the
 *       `MessageScrollerList` body only when `items` is provided (never a
 *       raw `Scroll` of its own), reports `onAtEndChange` on mount and on
 *       change (deduped), wires `onScroll` facts, follows/jumps through
 *       `ListRef.scrollToEnd` (raw fallback `scrollTo` kept), and the List
 *       body is an `nsh` recycling `List` (`initialScrollAtEnd`,
 *       `alignment="bottom"`, `maintainVisibleContentPosition` at the follow
 *       threshold, `onScroll`/`onContentSizeChange`, `onViewableItemsChange`,
 *       `onLoadMore`/`onLoadMoreAtStart`, `keyExtractor`, `estimatedItemSize`
 *       default 96, `contentStyle` default `{ gap: 24 }`, `header`/`footer`/
 *       `empty` slots, `ref` -> `setList`, `role="region"` with the
 *       `accessibilityLabel ?? "Conversation"` name, content-shrink atEnd
 *       re-evaluation, `setAtEnd(nearBottom(...))`); the raw
 *       `MessageScrollerViewport` composition stays unchanged (`Scroll`,
 *       `setViewport`, scroll-derived `setAtEnd`, `reportScroll`), `Chat`
 *       keeps the raw viewport (forwards no `items`), and the AI kit carries
 *       no i18n import and no literal hex.
 *
 *   (o) The DecisionCard protocol (`DecisionCard` in `src/sg/kit/decision.tsx`,
 *       additive on `sg-v2.8.0`): 47 probes + 35 self-test negatives; the module is exported from the barrel, has
 *       no i18n import and no literal hex; its props declare the controlled
 *       protocol surface (title/status/prompt/options/allowFreeText/skipAllowed/
 *       questions/answers/readOnly/readOnlyReason/conflict/submitting/receipt/
 *       canSkip/activeOptionId/onActiveOptionChange/deadline/paused/pausedAt/
 *       adjusting/canAdjust/onAdjustDeadline/onExpire/deadlineLabel/
 *       deadlineControl/pauseOnTyping/sensitive/onSelectOption/onSubmit/onSkip/
 *       onSensitiveRevealChange/labels/accessibilityLabel/testID/style); the
 *       card builds no keymap binding (no global Enter/Return/Space approve),
 *       never auto-focuses or auto-selects an option, keeps the danger/deny
 *       default (no auto-approve), marks disabled options disabled, keeps one
 *       `Date.now()` deadline clock (100 ms refresh, paused freeze, cleanup on
 *       unmount, reduced motion still counts, `onExpire` once per deadline),
 *       implements the typing-pause lifecycle (pause on first input, resume on
 *       blur / app background / submit / skip / unmount, retry while `adjusting`,
 *       forget on settle with no resume write), uses kit `Input` `masked` with
 *       a reveal toggle, renders 56 pt option rows with recommended/disabled/
 *       active-cursor markers, keeps the answered receipt host-supplied only
 *       (never invents a field), renders the open|answered|timeout|cancelled
 *       statuses, and derives every testID from the `testID` prefix (default
 *       `decision-card`): `-option-<id>`, `-question-<id>`, `-skip-<id>`,
 *       `-submit-<id>`, `-pause`/`-resume`, `-sensitive-toggle`, `-readonly`,
 *       `-conflict`, `-receipt`, `-remaining`. The root is a labelled
 *       `role="group"` (never an alertdialog); the conflict is the only alert.
 *       The Preview entry covers `["DecisionCard"]` with honest states; the
 *       specimen renders the public component.
 *
 *   (p) ConfirmDialog initial focus on the safe action (Cancel), fixing the
 *       #33 recorded limitation from `sg-v2.3.0`: 14 probes + 15 self-test
 *       negatives (459 → 474 self-checks: 470 at the first pass, 474 with the
 *       focusDone guard). `OverlayButton` accepts an
 *       optional `ViewRef` ref (`ViewRef | ((node: ViewRef) => void)`) and
 *       forwards `ref={props.ref}` to the base `Button`; `ConfirmDialog`
 *       declares a `cancelRef`, passes it to the footer Cancel action
 *       through a ref callback, and runs an `effect` reading `props.open`
 *       that schedules one `queueMicrotask` (no timer) to call
 *       `cancelRef?.focus()` once per open, guarded by the open/pending flags
 *       and the `focusDone` marker (a re-run while still open reschedules
 *       until the move ran, then `if (lastOpen && focusDone) return;` never
 *       steals focus back; close resets `lastOpen`/`focusDone`; the cleanup
 *       clears `focusPending`/`focusOpen` so close/unmount cancels a pending
 *       move); it never bypasses the base dialog's open focus with
 *       `autoFocus={false}`. `Dialog`, `Sheet` and `ConfirmDialog`'s prop
 *       set stay unchanged.
 *
 *   (q) Segmented renders radio semantics, not tabs (fix-sg-segmented-radio
 *       over `sg-v2.9.3`, fixing the #33 recorded limitation from `sg-v2.3.0`):
 *       18 probes + 8 look needles + 16 self-test negatives (474 → 490
 *       self-checks). `Segmented`
 *       in `src/sg/kit/navigation.tsx` imports and renders `nsh/base`
 *       `RadioGroup` (`BaseRadioGroup`, `axis="horizontal"`, named by
 *       `props.accessibilityLabel`) with one `Radio` (`BaseRadio`) per
 *       `NavItem` (`checked={active()}`, `disabled={item().disabled}`,
 *       `onChange` reporting only `event.checked`), never `Tabs`/`BaseTabs` or
 *       a `tablist`/`tab` role; the outer wrapper keeps `props.testID`; the
 *       glass look stays (12 pt well `corners(12)` + `well()`, padding 3, gap 2,
 *       30 pt segment `corners(concentric(12, 3))`, 0.45 disabled opacity,
 *       `selected()` pane, `NavIcon`, 13 pt 600/450 label, 11 pt count) and the
 *       module carries no i18n import and no literal hex. A reverted
 *       `Segmented` (using `Tabs`) fails.
 *
 *   (r) Combobox chevron contract (recorded sg-v1.7.0 post-release P3 test
 *       gap, `test-sg-p3-test-gaps`): the `Combobox` function in
 *       `src/sg/kit/base.tsx` must use the Lucide `chevron-down` caret in its
 *       trigger button and must not use the three-prong `arrow-down` icon,
 *       matching the `Select` trigger contract. 3 probes (missing, chevron,
 *       arrow) + 2 self-test negatives (490 → 492 self-checks).
 *
 *   (s) The public PreviewPanel boundary (`feat-sg-preview-panel-public`,
 *       additive minor on `sg-v2.9.6`): every non-test/non-fixture file under
 *       `src/sg/preview/**` at any depth (recursive walk, no fixed list: a 4th
 *       module or a nested module is scanned too; only `*.test.*` / `*.fixture.*`
 *       basenames are skipped, and tooling dot-directories such as `.nsh` are
 *       not sources) may import only `nsh`, `nsh/<subpath>` (never `nsh/i18n`,
 *       including `nsh/i18n?raw`/`nsh/i18n/...` and malformed `nsh/../i18n`;
 *       static, side-effect `import "…"`, re-export, dynamic `import("…")`,
 *       `require("nsh/i18n")` or non-literal dynamic `import(\`nsh/${name}\`)`)
 *       and local `./…`/`../…` specifiers that stay inside `src/sg` and never
 *       name a preview/pages/shell tree (`../preview`, `../pages`, `../shell`,
 *       `../../preview`, `src/preview`, `src/pages`, `src/shell`); import
 *       specifiers are read from code tokens, so import-looking text inside a
 *       string or template literal is ignored and a regex literal containing
 *       `//` (e.g. `/\/\//`) does not mask the import after it; it carries
 *       no literal hex and never references the demo manifest/registry
 *       (`PREVIEW_ENTRIES`, `previewRenderers`, `rendererFor`,
 *       `PREVIEW_CATEGORY_ORDER`, `PREVIEW_CATEGORY_KEYS`, `CATEGORY_ICONS`);
 *       the catalog declares the plain-string types, the seven
 *       `PREVIEW_STATES`, the English label defaults/resolver (including
 *       `otherCategory`, passed to `previewGroupEntries` for the synthetic
 *       group) and every pure helper; `PreviewPanelProps.style` is `ViewStyle`
 *       (applied to the root); `PreviewPanel` reads `entries`/`renderers`/
 *       `categories`/`labels` through accessors, derives every testID from
 *       `testID` (default `preview`: `-rail`, `-rail-panel`, `-rail-scroll`,
 *       `-rail-content`, `-rail-search`, `-search-count`, `-rail-blur-top`,
 *       `-rail-blur-bottom`, `-component-picker`, `-variant-picker`,
 *       `-state-picker`, `-bay`), keeps the 820 pt narrow and 520 pt compact
 *       container queries, the scenario remount per (entry, variant, state,
 *       locale, renderer identity — a module-level WeakMap assigns each host
 *       renderer function a stable id, so swapping `renderers` while mounted
 *       remounts the bay), the visible no-renderer failure and the
 *       unsupported-state explanation (host reason or generic), and syncs a
 *       host catalog swap (empty -> no selection, missing id -> new first
 *       entry); the module index and the barrel export `PreviewPanel` and its
 *       helpers/types; the Preview entry covers `["PreviewPanel"]` with a
 *       private mini-catalog specimen; the demo `ComponentsPreviewPanel` is a
 *       thin wrapper over the public panel and the demo helpers delegate to the
 *       public helpers (one implementation). this change adds the onEntryIntent probes — 6 probes + 6 self-test cases
 *       (45 negatives + 2 positives) on top of rule (s)'s 59 probes + 41 cases —
 *       taking the gate from 533 to 539 self-checks (512 → 533 with the
 *       renderer-identity, fourth-file/nested-file and otherCategory probes):
 *       a hex literal, an i18n import (static, side-effect, query/malformed
 *       specifier, `require` or non-literal dynamic), a demo import (static,
 *       side-effect or dynamic), an external package import, a fourth-file/
 *       nested boundary or i18n leak, a hardcoded demo catalog reference, a
 *       non-prop catalog read, a missing testID prefix, a missing no-renderer
 *       failure, a missing renderer identity in the scenario key, a missing
 *       otherCategory label/grouping pass, a missing barrel export, a manifest
 *       cover lie, a reverted demo panel and a bypassing demo helper all fail.
 *
 *   (t) Sheet on the native Dialog layer (`fix-sg-sheet-native-dialog`, issue
 *       #167 / issue #167): `Sheet` renders on `nsh/base` `Dialog` (`BaseDialog`,
 *       never `nsh/base` `Sheet` / `BaseSheet`), keeps its own popover pane
 *       (`...popover()` with no `popupSurface()`/`popupMotion()` — the native
 *       Dialog animation owns the motion: `"slide"` for bottom/fullscreen,
 *       `"fade"` for left/right/top), passes a full-window `pointerEvents:
 *       "box-none"` layer so presses outside the panel reach the native
 *       backdrop, uses `animation={fullscreen() || side() === "bottom" ?
 *       "slide" : "fade"}`, preserves controlled `open`/uncontrolled
 *       `defaultOpen` (`props.open ?? openState()`), passes the open state to
 *       `open={isOpen()}`, wires `onOpenChange` to `openState.set(event.open)`
 *       and `props.onOpenChange?.(event.open)`, derives `backdropTestID` from
 *       `testID` (`-backdrop`), wires the pane's close control to the close
 *       handler that calls `onPress={props.onClose}` and reports
 *       `onOpenChange(false)` (and closes an uncontrolled sheet with
 *       `openState.set(false)`), keeps every `SheetProps` field, clears the
 *       desktop title-bar band for every panel that starts at the window's
 *       top edge (`fullscreen || side !== "bottom"`: fullscreen, top, left and
 *       right; a bottom panel keeps none) through `sheetWindowInset({ desktop:
 *       desktopChrome, titleBarHeight: desktopChrome ? titleBar().height : 0,
 *       safeTop, topEdge: topEdge() })` where `desktopChrome` is
 *       `platform.desktop && platform.os !== "web" && platform.idiom !==
 *       "terminal"` (web and terminals report `platform.desktop` true but have
 *       no native title bar) and the body's `paddingTop: 20 + topInset()` is
 *       applied through the `topEdge()` routing. `src/sg/window.ts`
 *       `sheetWindowInset`: 0 when the top edge is not at the window's top
 *       (`!opts.topEdge`, bottom panels), the desktop band from
 *       `windowBarHeight(true, native, 0)` and nothing off the desktops, plus
 *       the safe-area top, with non-finite measurements as 0. 42 probes + 28
 *       self-test negatives (539 → 567 self-checks).
 *
 *   (u) BubbleReactions stays in flow (fix-sg-bubble-reactions, Owner
 *       screenshot 2026-12-26): the row renders inside the Bubble column as a
 *       flat single glass pane that fits its pills — no `position: "absolute"`,
 *       no `translateY`, no `top`/`bottom`/`left`/`right` pinning, no float
 *       `zIndex` — so the bubble's measured height includes it and a following
 *       sibling (`Sources`, `MessageFooter`) starts below it. Outer pane: 2 pt
 *       padding, `width: "fit-content"`, `maxWidth: "100%"`, `gap: 4`,
 *       `corners(R.pill)`, `token("popover")` fill with `BLUR.pane`, the flat
 *       edge recipe (`glass-rim`/`popover-under`/`popover-edge`/`glass-contact`,
 *       no floating drop shade), `motion(MOTION.base, MOTION.ease, ...)`; the
 *       row stays API compatible (`side`, `align`, `onToggle`, `testID`,
 *       `"<label>, <count>"` label, `selected` state, optional `icon`/`count`).
 *       Each reaction button owns its padding (`minHeight: 28`,
 *       `paddingHorizontal: 8`, `paddingVertical: 4`, `gap: 4`, 13 pt label,
 *       13 pt tabular `muted-foreground` count) and the active vote wears the
 *       shared `selected()` pane without a second ring/contact shadow; hover,
 *       press (`opacity: 0.72`) and the focus ring stay. `side="top"` only
 *       marks the upper-edge row in flow and never changes alignment: a row
 *       without `align` follows the Bubble like `side="bottom"`; `Bubble`
 *       provides its align to `BubbleContent` through `BubbleAlignContext`
 *       (`const parentAlign = BubbleAlignContext(); const align = () => props.align ?? parentAlign();`).
 *       The row wraps (`flexWrap: "wrap"`) and its buttons shrink (`maxWidth: "100%"`,
 *       `minWidth: 0`, `flexShrink: 1`) inside the clamped pane. No literal hex
 *       in the function. 30 probes + 19 self-test cases (with rule (t) above: 539 → 567 → 586 self-checks; rule (u) adds 19 self-test cases to rule (t)'s 28).
 *       A reverted absolute/array-or-string translate overlay, side-derived
 *       alignment, a missing wrap/shrink, a nested padding (6 + 14 pt / px 4)
 *       pill, a missing 28 pt button, a missing tabular count, a missing flat
 *       edge or a missing align context fails.
 *
 *   (v) SearchField (src/sg/kit/consumer.tsx) builds on the kit Input with the
 *       leading `search` icon, `role={props.role ?? "search"}`, the
 *       accessibilityLabel fallback (props, placeholder, "Search"; empty and
 *       whitespace-only values fall through), the busy
 *       `accessibilityState` while loading, a clear `IconButton` (x icon,
 *       "Clear search" default) only when clearable + enabled + non-empty, a
 *       `Spinner` ("Searching" default) while loading, and an Escape `keymap`
 *       binding with `forFocus`/`overFocused` while focused; the consumer
 *       module imports no i18n and carries no literal hex.
 *
 *
 *   (w) Progressive-blur ramps: MagicUI band masks, scroll-driven translate
 *       reveal and host-surface grounding (fix-sg-progressive-blur-ramps, then
 *       the regression fix fix-sg-progressive-blur-regression; rule (v) is
 *       SearchField from PR #172). `buildRows` emits MagicUI's four-stop
 *       plateau mask per layer (at count 8, band = 100 / count = 12.5, the
 *       stops at k*12.5, (k+1)*12.5, (k+2)*12.5, (k+3)*12.5) and clips the last
 *       layer at the strong edge (`transparent (N-1)/N%, black 100%`); blur
 *       doubles `maxBlur / 2 ** (count - 1 - k)`; the fallback is one opaque
 *       tint. `rampMounted` / `rampProgress` are pure reveal helpers (top:
 *       offset / height, bottom: (contentHeight - offset - viewportHeight) /
 *       height, clamped, 0 on fits/off/empty, 1 on always). `ProgressiveBlur`
 *       gains optional `reveal?: () => number` + `dir?`, slides its stack
 *       through `revealTranslate(dir, progress)` with `motion(MOTION.base,
 *       MOTION.ease, "transform, opacity")` and exposes the progress as
 *       `accessibilityValue.text` (never an opacity below 1 on an ancestor of
 *       masked backdrop-filter layers: it turns the ancestor into a backdrop
 *       root and the blur stops sampling behind it). No `rampBaseStyle`,
 *       `SidebarBlurBase` or injected band-base Views exist: the white haze is
 *       fixed at the host surface itself through `src/sg/ground.tsx`
 *       (`groundedFill` paints an opaque `token("background")` ground with one
 *       flat `linear-gradient(token, token)` layer per fill/ground layer;
 *       `groundedSurface` adds `blurStyle(blur)`; `PageGroundProvider` /
 *       `pageGround()` pass the layers behind a page = the floating card's
 *       `card` fill). PreviewPanel rail, shell sidebars, the ProgressiveBlur
 *       page stages, the Layout page panels and the Preview specimen ground
 *       their own host surface; the shell sidebars (`shell-core.tsx`
 *       `SidebarBlurRamps` and `useSidebarBlur`) and PreviewPanel rail keep the
 *       stacks mounted while the content overflows and slide them by the reveal
 *       progress. 61 probes + 55 self-test cases (691 → 705 self-checks).
 *       A reverted old ramp mask, a dropped last-layer clip, a broken blur
 *       doubling, an unclamped/unsplit progress, a resurrected base style or
 *       base View, an ungrounded host surface, a boolean toggle, an opacity
 *       fade or a missing progress readout fails.
 *
 *   (x) Opaque non-native drawer/overlay fallback + Android always blur-less
 *       (nsh#8715) + shell back routing (fix-shell-android-back-fallback). A
 *       drawer/overlay floating over page content on a non-native backend
 *       (`!nativeGlass`) paints one opaque readable fill (`nativeSidebarTint(true)`
 *       / `sidebarFill(true)`), with no backdrop blur and no edge ramps while it
 *       is open (`useSidebarBlur` forced to "off": no measurement handlers, no
 *       stacks, no base); AppShell's band is `sg-shell-drawer-band` and
 *       NativeShell's wrapper `native-drawer` stays clear (inner
 *       `native-drawer-sidebar` opaque). Android is blur-less at every API level
 *       in nsh 0.11.1 (longbridge/nsh#8715: every `backdropFilter`/`glassEffect`
 *       allocates hundreds of MB of native heap on release builds and the app is
 *       killed): `blurBlocked(os, idiom)` names Android/Linux/terminal,
 *       `backdropBlurAvailable()` returns false on Android (no API-level parse;
 *       `nativeMode()`/`buildRows`/`rampModeFor`/`sidebarBlurCapable` fall back
 *       there), `hudBlurAvailable` delegates to the shared gate, and
 *       `smallWindowTier`/`liquidTier` have no Android native tier.
 *       `sidebarBlurCapable(explicitNativeGlass)` combines that with
 *       `explicitNativeGlass !== false`. Each shell declares
 *       `onBack?: () => boolean`, imports `BackHandler` from `nsh/mobile`,
 *       registers ONE `BackHandler.on("press")` listener in an `effect` and
 *       returns its stop function. Registration is conditional per
 *       `https://nsh.dev/docs/navigation/` ("register only while it may take
 *       the press"): the effect reads its own overlay state (`const own =
 *       isDrawer() && drawer()` / `mode() === "drawer" && drawer()` /
 *       `overlay() && pinned()`) and `props.onBack` (`const host =
 *       Boolean(props.onBack)`) and returns BEFORE `BackHandler.on("press")`
 *       when neither holds, so nsh's default back (top `NavStack` pop / app
 *       exit) and Android's predictive-back preview stay untouched; the
 *       listener closes the shell's own overlay first (returning true, without
 *       calling onBack; UnifiedShell also reports
 *       `onCollapsedChange(true)`), otherwise returns `props.onBack?.() ===
 *       true` so false falls through (pinned 0.11.1; nsh 0.12.0 regression
 *       longbridge/nsh#9242 tracked upstream). The kit `NavPage` doc comment
 *       states the official back contract (`popOnBack`, `onBackPress`,
 *       `onDismiss`, `popOnSwipe`, desktop header back calling `state.pop()`,
 *       iOS/Android `headerBackVisible`/`headerBackTitle`), and the Preview
 *       NavStack specimen drops the hand-rolled external Back button for the
 *       `NavPage` header back control (`chevron-left`, shown while
 *       `state.routes().length > 1`, calling `state.pop()`), `popOnBack={!guarded()}`,
 *       `onBackPress`/`onDismiss` readouts and an explicit Discard action.
 *       Conditional-registration, NavPage-doc and Preview-specimen probes + 18
 *       self-test cases (782 → 800 self-checks). Native material and Mica
 *       paths stay untouched. The Android docs guard scans current-tree docs
 *       (AGENTS.md, INTEGRATION.md, research/liquid-glass.md,
 *       research/platform-matrix-0.10.md, research/reactbits.md) for stale
 *       Android blur/glass claims (`Android API 31`, `Android below API 31`,
 *       `blur from API 31`, `Android 12`, `Android 13`, `Android API 33`,
 *       `web/Windows/Android`, `Windows/Android`, `web/Android`) unless the same
 *       line carries an allowed marker (`8715`, blur-less/blurless, fallback,
 *       opaque, no blur, no host, not drawn, no backdrop, no glassEffect, no
 *       system, superseded) within 200 characters of the match; a wrapped next
 *       line is NOT consulted (a line such as `Android API 31+ keeps the
 *       surface blur.` followed by an unrelated `The card is opaque.` fails).
 *       Exempt verbatim passages: a frozen pre-sg-v2.10.0 `INTEGRATION.md`
 *       migration-note paragraph (`- **Migration notes for `sg-v…`` heading
 *       line through its indented continuation lines, ending at the next
 *       top-level bullet/heading/content line) and the nsh type-doc quote
 *       block in `research/liquid-glass.md` §2.1 (between `The type
 *       documentation is explicit:` and `There is **no `glassEffect`
 *       availability accessor**`). Known boundary: a stale claim split across
 *       lines (`Android` / `API 31`, `Android API` / `31+`, or a platform list
 *       wrapped before `Android`) is not detected — the guard is a line-level
 *       prose check; the self-test pins the common single-line forms, the
 *       next-line non-exemption, the `Android 12`/`Android 13`/`web/Android`
 *       forms and the frozen-note/type-doc exemptions. 1 docs probe + 12
 *       self-test cases (4 on the consumer skill tree: `skills/nsh-solid-glass/
 *       SKILL.md` + its `references/` markdown, and the generated `llms.txt`/
 *       `llms-full.txt`, which the guard also scans; 705 → 713 → 717
 *       self-checks). A reverted Android API-level
 *       gate (allowing API 31+ blur), a reverted every-API-level policy, a
 *       missing opaque flag/fill, a drawer that keeps blur/ramps, a missing
 *       onBack prop or BackHandler listener, an unconditional back listener
 *       (no `own`/`host` guard), a guard placed after `BackHandler.on`, a
 *       listener that ignores the overlay/onBack result, a NavPage doc that
 *       drops the official contract, the Preview specimen's hand-rolled
 *       external Back button, a dropped header back control or popOnBack, or a
 *       stale Android blur/glass claim in a current-tree doc fails.
 *
 *   (y) `Collapsible`'s two faces (`fix-sg-collapsible-bare`): the additive
 *       `variant?: CollapsibleVariant` (`"framed" | "bare"`, default
 *       `"framed"`) keeps the framed root a single `panel()` card with
 *       `padding: COLLAPSIBLE_FRAME_INSET` (6) and the trigger row concentric
 *       at `concentric(R.card, 6)` so the row paints no ring of its own; the
 *       `bare` root adds no panel, padding, ring or rounded corner and the row
 *       takes the control radius `R.control` for embedding inside a caller's
 *       `Card`/dialog (one outer face only). Probes pin the variant type/prop,
 *       the `props.variant ?? "framed"` default, the frame-style split, the
 *       concentric/control row radii, no `panel()` in the component body, the
 *       expanded/disabled accessibility state and no literal hex; self-test
 *       negatives revert each part. 11 probes + 11 self-test cases (713 → 724
 *       self-checks).
 *
 *   (z) PreviewPanel bounded scroll bay + container-layer modals
 *       (`fix-sg-preview-bay-scroll-and-scoped-dialog`, issue #189
 *       #737): the specimen bay is a bounded scroll — constants
 *       `BAY_MIN_HEIGHT = 170` and `BAY_MAX_HEIGHT = 420`, the `well()` View
 *       carries `maxHeight: BAY_MAX_HEIGHT` and `overflow: "hidden"`, the
 *       inner `Scroll` derives its testID as `${prefix()}-bay-scroll` and
 *       gives its content `minHeight: BAY_MIN_HEIGHT, padding: 24`, and the
 *       root/column flex chain (`flexGrow: 1, flexShrink: 1, minHeight: 0`)
 *       keeps the panel bounded when the host box is shorter than its content;
 *       the bay testID `${prefix()}-bay` stays. `Dialog`/`ConfirmDialog`/
 *       `AlertDialog`/`Sheet` gain additive optional `layer?: DialogLayer`
 *       (`"window" | "container"`, default `"window"`): the default still
 *       renders on `nsh/base` `Dialog` (`BaseDialog`), while `"container"`
 *       renders `ScopedDialog`/`ScopedSheet` — the same glass pane, backdrop,
 *       role/name/description and close controls in an in-tree
 *       `position: "absolute"` layer filling the nearest positioned ancestor,
 *       with focus on the header Close (or the ConfirmDialog footer Cancel),
 *       Escape via a keymap binding and backdrop presses reporting
 *       `onOpenChange(false)`; nsh 0.11.1 has no scoped modal host/focus trap
 *       for an in-tree layer, documented as the boundary. Probes pin the bay
 *       constants, scroll wiring, layer type/props, both layer branches, the
 *       ScopedDialog/ScopedSheet shapes and ConfirmDialog/Sheet forwarding;
 *       self-test negatives revert each part. 32 probes + 25 self-test cases
 *       (724 → 749 self-checks).
 *   (aa) `ChartStatCard` (`src/sg/kit/stats.tsx`, `feat-sg-chart-stat-card`,
 *       issue #190): the traceable statistics card. Pure helpers
 *       `utcDayStartMs`, `utcDayKey`, `usagePointsFromSeries` and
 *       `buildUsageSeriesWindow` (undefined series → undefined; omitted
 *       buckets filled with zero-height points across the N-day UTC window
 *       ending at now's UTC day, never invented values); the card renders
 *       nothing for `points === undefined` (`<If when={points() !== undefined}>`),
 *       is one `role="button"` named `<label>: <accessibleHint>` and carries
 *       the 40 pt (`MINI_HEIGHT = 40`) no-axis mini chart; both charts draw
 *       through `drawStackedBars`, whose delivered/failed bars are `cx.fillRect`
 *       calls (square corners, no `roundRect`/`borderRadius` bars); the detail
 *       chart adds straight 1 pt `fillRect` grid lines and integer axis labels
 *       from `yTicks`, with a legend, a `<Table>` per-day detail and a `<Dialog>`
 *       with the `chart-candlestick` icon; semantic tokens only
 *       (`token("success")`/`token("destructive")`/`token("border")`), no literal
 *       hex and no `nsh/i18n` import; an all-zero window shows the empty hint
 *       (`hasData()` else branch) instead of a 0% chart; the barrel exports
 *       `ChartStatCard` + the helpers + the types, the Preview entry covers them
 *       with honest states (`default`, `empty`) and the specimen builds its
 *       window through `buildUsageSeriesWindow`. The helpers clamp malformed
 *       counts (`count()`/`toPoint()`) and merge duplicate day buckets by
 *       summing; `hasData` and `chartScale` share one `pointValue` predicate;
 *       `mutedText()` is built per read; `open` resets on an undefined series;
 *       hover tints over the `pane()` fill (`hoverTint()`); the manifest entry
 *       block ends at its own `}),` (no tail scan). 46 probes + 33 self-test
 *       cases (724 → 757 self-checks); self-test negatives revert each part.
 *
 *   (ab) NativeShell keeps the first-level navigation in the LEFT sidebar on
 *       every desktop platform, Windows included (Owner 2026-12-29 (issue #198):
 *       "Windows 中，怎么一级导航还在顶栏呢？一级导航必须在左侧"): `mode()` has no
 *       `platform.os === "windows"` → `"horizontal"` branch — it returns
 *       `"mobile"` for the phone layout, then `"drawer"` below 760 pt / compact
 *       size class, then `"full"`/`"collapsed"` from the pinned state, so
 *       Windows uses the same left sidebar as macOS; `ShellMode` has no
 *       `"horizontal"` member and the `native-nav-strip` horizontal strip
 *       component/testID is removed; the toolbar's sidebar toggle shows in
 *       every non-mobile, non-expanded mode (no `mode() !== "horizontal"`
 *       exclusion); `nativeToolbarBrandShown` takes
 *       `"full" | "collapsed" | "drawer" | "mobile"` (its truthiness contract
 *       is owned by rule (ad): it returns `true` for every mode since
 *       `feat-sg-native-topbar-brand`; rule (ab) only pins its mode union and
 *       that it has no `"horizontal"` member). Windows
 *       chrome (frameless caption buttons, Mica wash, caption reserve,
 *       `chromeWindowsBlur(mica())`) is unchanged. 7 probes + 4 self-test
 *       cases (800 → 804 self-checks); self-test negatives restore the
 *       Windows→horizontal branch, a `native-nav-strip` component and the
 *       `"horizontal"` union members. The Android docs guard's 4 skill/llms
 *       self-test cases sit with its other cases → 808 self-checks total.
 *
 *   (ac) `edgeFade` — immersive list edges (`feat-sg-edge-fade`, Owner
 *       2026-12-31, issue #206). `edgeFadeMask` is the pure vertical mask
 *       recipe over `{ top, bottom }` percentages: a `maskImage`
 *       `linear-gradient(to bottom, ...)` with percentage-only stops (no
 *       `calc()`/px/pt/rem); a 0 fade omits its transparent stop (top 0 starts
 *       `black 0%`, bottom 0 stops at `black 100%`), 0/0 returns `undefined`,
 *       values clamp 0..100 (non-finite → 0) and top + bottom to 100%.
 *       `edgeFadeMaskFor` derives the mask from `{ offsetY, contentHeight,
 *       viewportHeight, height? }` over `rampMounted`/`rampProgress` (fit/off/
 *       unmeasured → undefined; depth = `clampSidebarBlurHeight` converted to
 *       a viewport percentage capped at 50% per edge) and is independent of
 *       blur availability. `EdgeFade` applies `maskImage` on the viewport
 *       wrapper (around the `Scroll`, not the scrolling content), honours the
 *       `enabled` opt-in, exposes the mask or `"none"` as
 *       `accessibilityValue.text` (headless `app.viewStyle` in nsh 0.11.1 has
 *       no `maskImage`), builds its wrapper style through the pure
 *       `edgeFadeViewStyle(mask, base)` (maskImage only when a mask exists —
 *       unit-tested in `progressive-blur.test.ts`). Testability boundary: live
 *       tests read the wrapper's `accessibilityValue.text` (the mask the
 *       wrapper computes) because nsh 0.11.1 `app.viewStyle` exposes no
 *       `maskImage`; maskImage application on the viewport wrapper is
 *       verified by this static rule (probes + self-test mutations below) and
 *       a source read, not by the live readout. Carries no motion and no
 *       `backdropFilter`.
 *       `useSidebarBlur` exposes `edgeFade()`/`edgeState()` and resets its
 *       measured offset only on the `measuring()` false→true transition — the
 *       measured Scroll actually mounting/remounting — not on every setting
 *       change: `const measuring = computed(() => setting() !== "off" ||
 *       edgeFade()); effect(() => { if (measuring() && untracked(() =>
 *       offsetY()) !== 0) offsetY.set(0); });`. Same-while-measuring toggles
 *       (blur auto↔always↔off with edgeFade on; auto↔always↔auto with edgeFade
 *       off; blur off→auto with edgeFade on) never notify the memo and keep the
 *       mid-scroll offset/ramp/mask; an edgeFade off→on toggle with blur off
 *       (real remount) and blur off→auto with edgeFade off start at the top.
 *       The three shells and the public `PreviewPanel` accept `edgeFade?:
 *       boolean` (default false), wrap their nav/rail `Scroll` in `EdgeFade`,
 *       and keep the nav measurement wired when `edgeFade` is true even with
 *       `sidebarBlur="off"` (`blur.setting() === "off" && !blur.edgeFade()` /
 *       `blur.setting() !== "off" || blur.edgeFade()`). Self-test cases: 47
 *       (38 base, including the dropped maskImage style case, + 3
 *       `edgeFadeViewStyle` mutations — direct `maskImage` style,
 *       unconditional maskImage, missing helper — + 6
 *       `measuring` transition-reset mutations: reset dropped, ignores edgeFade,
 *       ignores blur off, unconditional reset (the P1 regression), plain
 *       accessor instead of computed, reset ignores the transition), taking the
 *       total from 808 to 855. A reverted mask recipe
 *       (unit/calc/px/0-0/clamp), a dropped
 *       `rampMounted`/`rampProgress`/50% cap, an enabled-less or unread
 *       EdgeFade, a missing readout or a direct `maskImage:` style instead of
 *       `edgeFadeViewStyle`, a view style that adds maskImage unconditionally,
 *       a motion/backdropFilter in EdgeFade, a dropped `useSidebarBlur`
 *       binding or remount offset reset, an unconditional reset, a shell/
 *       PreviewPanel prop or EdgeFade wrapper or blur-off wiring, or an
 *       EdgeFade around the scroll content instead of the viewport fails.
 *
 *   (ad) Unified shell header brand (feat-sg-shell-header-brand, issue #206;
 *       NativeShell placement updated by feat-sg-native-topbar-brand, #214):
 *       one header block per shell owns the brand — the brand leaves the
 *       sidebar body and its overlay (AppShell `railHeader` search-only,
 *       NativeShell `sidebarHeaderOverlay` search-only, UnifiedShell no
 *       `brandRow`) and renders in the top header (`sg-bar-left`/
 *       `sg-bar-brand`, NativeShell sidebar TitleBar pane `native-sidebar-brand`
 *       or toolbar `native-toolbar-brand`, UnifiedShell `unified-sidebar-brand`
 *       or `unified-main-brand`). `ShellBrandMode = "none" | "logo" | "full"`
 *       (default `DEFAULT_BRAND_MODE = "full"`, resolved through
 *       `shellBrandMode(props.brandMode)`) drives the shared
 *       `ShellBrandBlock` helper (`shellBrandMark` wrapped in a non-shrinking
 *       `flexShrink: 0` holder, name + optional subtitle only in full, the
 *       text column `minWidth: 0, flexShrink: 1` so a long name ellipsizes);
 *       narrow bars shrink to the mark (`compact={narrowBar}` AppShell,
 *       `brandCompact` NativeShell, `compact={() => narrow()}` UnifiedShell). The page title block sits in a middle region
 *       (`sg-shell-title-region` / `native-title-region` /
 *       `unified-title-region`) centered on wide widths (`justifyContent:
 *       ... ? "center" : "flex-start"`) and left-aligned on narrow ones, with
 *       `titleCentered()` keeping `topBar` `"replaceTitle"` and `"center"`
 *       semantics; the AppShell title column is content-sized
 *       (`sg-shell-title-block`, never `flex: 1`) so its frame center is the
 *       content's center; the AppShell compact flag is `narrowBar` (not the
 *       pinned rail state). The sidebar-pane brands (NativeShell
 *       `native-sidebar-brand`, UnifiedShell `unified-sidebar-brand`) go
 *       through `shellSidebarBrandForm` (`window.ts`) with a reactive
 *       `titleLeft()` accessor for the runtime `titleBar().left` inset (macOS
 *       traffic lights ≈77 pt) and the `sidebarHeader` slot, shrinking the full
 *       brand block to the mark only when the pane's leftover room cannot hold
 *       it; the toggle wrapper stays `flexShrink: 0`, the sidebar brand wrappers
 *       stay shrinkable (`minWidth: 24` NativeShell / `minWidth: 20`
 *       UnifiedShell, `flexShrink: 1`) so a long brand name ellipsizes inside the
 *       pane while the non-shrinking mark holder keeps the mark at full width, and
 *       the slot container is `flexGrow: 1, flexShrink: 1, flexBasis: "auto",
 *       minWidth: 0, overflow: "hidden"`. `nativeToolbarBrandShown` returns `mode !== "full"` (toolbar
 *       carries the brand whenever the sidebar pane does not). 64 probes + 68
 *       self-test cases (923 checks total on the merged tree); self-test negatives
 *       revert each part. feat-sg-native-topbar-brand (#214) moves the NativeShell
 *       brand out of the sidebar pane: `native-sidebar-brand`/`sidebarBrandMode`
 *       are gone, the toolbar `native-toolbar-brand` (shrinkable wrapper
 *       `minWidth: 0, flexShrink: 1` with `mode={brandMode}`, `compact={brandCompact}`,
 *       non-shrinking mark holder) carries the brand on every mode and
 *       `nativeToolbarBrandShown` returns `true` for all modes; the sidebar band
 *       carries only the collapse toggle + `sidebarHeader` slot at its own
 *       `paddingLeft: nativePanelPadding(true)` (no baked macOS inset).
 *   (ae) Liquid Glass tuned the nsh#9376 way (`feat-sg-liquid-glass-9376`,
 *       issue #206, Owner 2026-12-31 "彻底践行"; nsh#9376 is the design guide
 *       "Liquid Glass and macOS-style interfaces", merged 2026-12-31, docs-only):
 *       the colour is the tint — `liquidControl()` and `liquidPopover()` native
 *       tiers keep `backgroundColor: "transparent"` and `borderWidth: 0`, carry
 *       the calibrated `glassTintColor` (`LIQUID_TINT_TABLE`: menu 0.34/0.42,
 *       composer 0.32/0.58 (0.50/0.64 typing), quiet 0.56/0.08, tone 0.20/0.26,
 *       pill 0.78/0.72, main 0.88/0.88; `LIQUID_GLASS_TINT_MAX` 0.8,
 *       `LIQUID_GLASS_TINT_MAIN_MAX` 0.9) and draw its own edge through
 *       `liquidEdgeShadow(dark)` (one 0.5 px hairline + one `0 6px 20px` soft
 *       shadow; the light line an `inset` in dark); `liquidGlassEffect`
 *       falls back to plain `"regular"` while `disabled`; the popup is never
 *       interactive; the web `css`/`shader` tier keeps `backdropFilter` + a
 *       ≤0.8 fill (`liquidBlurTint`/`liquidBlurPopoverFill`) + the same edge;
 *       the `fallback` tier keeps the Solid Glass recipe (`liquidTintFallback`)
 *       through `surfaceStyle` + `liveBlurBlocked` (Android blur-less,
 *       nsh#8715); no `surfaceStyle` fill on the native branch. Docs probe: the
 *       current-tree AGENTS.md / INTEGRATION.md / research/liquid-glass.md name
 *       nsh#9376, the "no glass as large as the window or a pane" rule, SG's
 *       desktop-showing exception (macOS `backdrop: "sidebar"` on AppShell
 *       floating canvas / NativeShell / SmallWindow) and the unmeasured
 *       frame-rate note. 32 probes + 29 self-test entries (27 net new — the 2 Android
 *       blur-gate liquid cases moved here; 923 → 950 self-checks on the merged tree);
 *       self-test negatives revert the native fill,
 *       the transparent background / borderWidth 0, the edge shadow, the
 *       `glassTintColor` tint, the disabled `regular`, the table rows, the caps,
 *       the popup's edge/tint/plain-regular, the LiquidButton seam and the docs
 *       notes.
 *   (af) PreviewPanel variant → state sync (`fix-sg-preview-variant-state`,
 *       issue #215; additive optional prop, default off): `previewVariantState`
 *       in `src/sg/preview/catalog.ts` reads `variant.props.previewState` and
 *       returns it only when it is a string in `PREVIEW_STATES` (a validated
 *       `PreviewStateId`), else `undefined`; exported from
 *       `src/sg/preview/index.ts` and the `src/sg/index.ts` barrel (allowlisted
 *       in `check-kit-coverage.mjs`). `PreviewPanelProps` declares additive
 *       `syncStateToVariant?: boolean`, read through the accessor
 *       `const syncStateToVariant = (): boolean => props.syncStateToVariant === true;`
 *       (omitted → false, behaviour unchanged). The Variant picker `onChange`
 *       resolves the chosen variant, maps it through `previewVariantState` and,
 *       when the prop is true AND the entry declares the mapped state
 *       (`current.states.includes(mapped)`), sets `stateId` together with
 *       `variantId` in one `batch`; an unmapped variant or an undeclared mapped
 *       state leaves the State tab unchanged. Probes + self-test negatives:
 *       dropping the helper, its validation, the prop, the accessor default,
 *       the `entry.states` check, the `stateId.set(mapped)` sync or the barrel/
 *       index exports all fail. 14 probes + 14 self-test cases (950 → 964
 *       self-checks); self-test negatives revert each part.
 *
 *   (ag) NativeShell top-bar brand + Windows top-band inset + capsule selected
 *       radius (feat-sg-native-topbar-brand, issue #214; Owner 2027-01-01 via
 *       consumer app report). Internal `src/sg/capsule.tsx` (not exported from the
 *       barrel, like `./ground`/`./shell-core`): `CAPSULE_PAD = 3`,
 *       `CapsuleGroupContext = createContext<boolean>(false)`, `inCapsule()`
 *       reads it, `capsuleSelectedRadius()` is `concentric(R.pill, CAPSULE_PAD)`
 *       = 996 (a pill, never `R.control` 11), `CapsuleGroupProvider` provides
 *       `true`. `Btn` (`src/sg/ui.tsx`) and the kit `Button`/`IconButton`
 *       (`src/sg/kit/base.tsx`) append `...(selected && inCapsule() ?
 *       [corners(capsuleSelectedRadius())] : [])` at the END of their style
 *       arrays (after `props.style`, so the pill radius overrides the button's
 *       own `R.control`); outside any provider nothing changes. NativeShell's
 *       `capsule()` takes a thunk (`content: () => JSX.Element`) and wraps the
 *       content in a lazy `CapsuleGroupProvider` child (`{() => <View ...>
 *       {content()}</View>}`) so consumer `Btn`/`IconButton` elements passed in
 *       `toolbarLeading`/`toolbarActions` read the context; the toolbar passes
 *       `capsule(() => props.toolbarActions as JSX.Element)` (and the same for
 *       `toolbarLeading`). Windows band: the sidebar top band
 *       (`native-sidebar-header`) sets `paddingLeft: nativePanelPadding(true)`
 *       (8 pt) and never a macOS literal (77/80/86) and NativeShell never reads
 *       `titleBar().left` into its own layout — the runtime `nsh/base`
 *       `TitleBar` adds `title_bar_insets` (`max(area.left - left, 0)`; macOS
 *       traffic lights ≈77 pt, Windows/Linux/web 0) itself. Preview: the
 *       NativeShell specimen passes a selected `toolbarActions` `Btn` so the
 *       capsule radius is visible (`panel.test.tsx` reads its `cornerRadii`
 *       `[996, 996, 996, 996]`). Probes + self-test negatives: dropping the
 *       context default, `inCapsule`, the pill radius, the pad, the provider,
 *       the barrel exclusion, a Btn/IconButton spread or its ordering, the
 *       toolbar brand wrapper shrink, the band padding, a baked 77 literal, a
 *       restored sidebar brand, the capsule thunk/provider or the Preview
 *       selected action all fail. The ag probe block has 16 `problems.push`
 *       checks. Counts on the merged tree: rule (ad) had 68 cases on main →
 *       rewritten to 65 (11 placement cases removed, 8 added) → PR #217 adds 3
 *       back (NativeShell overlay-brand, NativeShell titleBar().left read,
 *       UnifiedShell slot-before-brand) + 1 message-specific header-brand case
 *       + 1 brand-wrapper minWidth 24 floor case = 70; rule (ag) is 15 + 4
 *       (capsule testID, title-region floor, selected-gated Btn/IconButton
 *       gating ×2) = 19. Self-tests: 950 + rule (af) 14 = 964 on main → 976
 *       before the review → 984 after the first review → 985 after the final
 *       delta (wrapper minWidth 24 floor case).
 *
 *   (ah) Button head/tail icon slots + rounded-end optical padding
 *       (feat-sg-button-icon-slots, issue #225; additive public API; no
 *       breaking change, no theme/motion/runtime/version change). Internal
 *       `src/sg/button-slots.tsx` (not exported from the barrel, like
 *       `./capsule`/`./ground`): `ButtonIcon = IconName | JSX.Element`,
 *       `ButtonShape = "control" | "pill"`, `BUTTON_LINE_HEIGHT = 1.2`,
 *       `buttonContentHeight(fontSize, iconSize)` = max(fontSize * 1.2,
 *       iconSize), the pure `opticalEndInset(radius, height, contentHeight)`
 *       (cap = min(radius, height/2), top = (height − min(contentHeight,
 *       height))/2, depth = max(0, cap − top), inset = cap − round(sqrt(max(0,
 *       cap² − depth²))); non-finite/non-positive → 0) and `IconSlot` (a
 *       string name draws through `Icon`; any custom node renders in a fixed
 *       `size × size` View, centred, `flexShrink: 0`, `pointerEvents: "none"`).
 *       `Button` (`kit/base.tsx`) and `Btn` (`ui.tsx`) take `icon`/`iconRight`
 *       as `ButtonIcon` (`IconButton.icon` too), add `shape?: ButtonShape`,
 *       compute `paddingLeft`/`paddingRight` through `buttonEndPadding` (empty
 *       end → base padding; control ends → base + `opticalEndInset(R.control,
 *       height, contentHeight)`; pill icon end → `round(max(0, height/2 −
 *       iconSize/2))`; pill content end → base + `opticalEndInset(height/2,
 *       height, contentHeight)`), override the surface radius with
 *       `corners(buttonRadius(shape()))` / `corners(shape() === "pill" ?
 *       R.pill : R.control)` and render both icons through `IconSlot`;
 *       loading keeps the spinner in the head slot only and keeps `iconRight`.
 *       `LiquidButtonProps` omits `shape` from `ButtonProps` and declares its
 *       own `LiquidShape`; `LiquidButton` maps capsule → `shape="pill"` on its
 *       fallback `<Button shape={shape === "capsule" ? "pill" : "control"} ...>`
 *       and its native end padding (`geometryShape()`); `liquidButtonControl`
 *       keeps receiving `shape` (rule ae). The capsule spread stays LAST in
 *       every style array (rule ag). `opticalEndInset` is re-exported from
 *       `kit/base.tsx` (allowlisted in `check-kit-coverage`), never from
 *       `./button-slots` directly. `Button`/`Btn` end gaps measured by
 *       `icon-slots.test.tsx`: control sm 11 / md 14 / lg 18, pill content sm
 *       12 / md 16 / lg 20, pill icon sm 7 / md 9 / lg 11; `Btn` sm 12, md 14
 *       control / 16 pill content / 9 pill icon (fixed sm 24, md 33 heights).
 *       Preview: `BUTTON_VARIANTS`
 *       gains `pill` and `custom-icon` (`preview.variant.customIcon`, 5 → 7
 *       variants; 140 entries / 281 components / 39 modules unchanged). Probes
 *       (54 `problems.push` checks) + 47 self-test negatives: dropping a
 *       type/field, the line-height constant, the cap formula/clamp, the
 *       `IconSlot` custom box or string branch, a loading `iconRight` branch,
 *       the shape radius, the per-end padding, the Btn or LiquidButton mapping,
 *       the capsule ordering, the barrel exclusion, the base re-export, the
 *       Preview variant or the docs mentions all fail. Self-tests: 985 → 1032
 *       checks passed on this tree (+47 cases: 47 rule-ah negatives plus the
 *       good-fixture needles; the good fixture gains
 *       `buttonSlots`, the base/ui/liquid/preview/docs needles). The label
 *       sets no lineHeight, so `BUTTON_LINE_HEIGHT` is the real ≈1.2 headless
 *       line box (`fontSize * 1.2`): sm 15, md 16.8, lg 18; `Btn` computes its
 *       optical height as round(content + 2 × padY): sm 24, md 33 (natural layout).
 *
 *   node scripts/check-kit-contracts.mjs              # scan this repo
 *   node scripts/check-kit-contracts.mjs --self-test  # prove the probes fire
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

function block(text, start, next) {
  const at = text.indexOf(start);
  if (at < 0) return "";
  const end = text.indexOf(next, at + start.length);
  return text.slice(at, end > 0 ? end : text.length);
}

// Skip a JS regex literal starting at `i`, returning the index after its
// flags, or -1 when `/` is division or a comment rather than a regex. A regex
// may start where a value can begin (after an operator, delimiter or keyword)
// but not after an operand end: identifier/number (unless a keyword), `)`,
// `]`, `}`, a closing quote, a postfix `++`/`--` or a TypeScript non-null `!`
// (`total! / 2`). The same heuristic as `scripts/check-i18n.mjs`.
function skipRegexLiteral(code, i) {
  if (code[i] !== "/") return -1;
  const next = code[i + 1];
  if (next === "/" || next === "*") return -1;
  // JSX closing (`</Tag>`) slash: a self-closing `/>` is consumed by the tag
  // parser, so a regex can legitimately start `/>/`.
  if (i > 0 && code[i - 1] === "<") return -1;
  const KEYWORDS = /^(?:return|yield|await|case|throw|typeof|void|in|of|instanceof|new|delete|else|do|default)$/;
  const prevIndex = (pos) => {
    let p = pos - 1;
    while (p >= 0 && /\s/.test(code[p])) p -= 1;
    return p;
  };
  const wordAt = (q) => {
    const w = /([A-Za-z_$][\w$]*)$/.exec(code.slice(Math.max(0, q - 20), q + 1))?.[1] ?? "";
    const before = q - w.length;
    return { word: w, member: before >= 0 && /[.$\w]/.test(code[before]) };
  };
  const operandEnd = (pos) => {
    if (pos < 0) return false;
    const c = code[pos];
    if (c === "}" || c === ")" || c === "]" || c === '"' || c === "'" || c === "`") return true;
    if (c === "!") return true; // `a!! / 2` (postfix chain)
    if ((c === "+" || c === "-") && code[prevIndex(pos)] === c && operandEnd(prevIndex(prevIndex(pos)))) return true;
    if (/[\w$]/.test(c)) {
      const { word, member } = wordAt(pos);
      if (word && KEYWORDS.test(word) && !member) return false;
      return true;
    }
    return false;
  };
  const q = prevIndex(i);
  if (q >= 0) {
    const prev = code[q];
    if (prev === "!") {
      const p = prevIndex(q);
      if (operandEnd(p) && !(p >= 0 && code[p] === "!" && !operandEnd(prevIndex(p)))) return -1;
    } else if (prev === ")" || prev === "]" || prev === "}" || prev === '"' || prev === "'" || prev === "`") {
      return -1;
    } else if (prev === "+" || prev === "-") {
      const before = prevIndex(q);
      if (before >= 0 && code[before] === prev && operandEnd(prevIndex(before))) return -1;
    } else if (/[\w$]/.test(prev)) {
      const { word, member } = wordAt(q);
      if (!word || !KEYWORDS.test(word) || member) return -1;
    }
  }
  let k = i + 1;
  let inClass = false;
  while (k < code.length) {
    const c = code[k];
    if (c === "\\") {
      k += 2;
      continue;
    }
    if (c === "[") inClass = true;
    else if (c === "]") inClass = false;
    else if (c === "/" && !inClass) {
      k += 1;
      while (k < code.length && /[a-z]/i.test(code[k])) k += 1;
      return k;
    } else if (c === "\n") return -1;
    k += 1;
  }
  return -1;
}

// Strip line and block comments, keeping line structure. Used where a scan
// must read code tokens only, so prose in a comment cannot trip a rule. Regex
// literals are kept verbatim (a regex may contain `//`, e.g. `/\/\//`, which
// must not be read as a line comment that masks the rest of the line).
function stripComments(text) {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const n = text[i + 1];
    if (c === "/" && n === "/") {
      while (i < text.length && text[i] !== "\n") i += 1;
      continue;
    }
    if (c === "/" && n === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) {
        if (text[i] === "\n") out += "\n";
        i += 1;
      }
      i += 2;
      continue;
    }
    if (c === "/") {
      const k = skipRegexLiteral(text, i);
      if (k > i) {
        out += text.slice(i, k);
        i = k;
        continue;
      }
    }
    if (c === '"' || c === "'" || c === "`") {
      const quote = c;
      out += c;
      i += 1;
      while (i < text.length) {
        const ch = text[i];
        out += ch;
        i += 1;
        if (ch === "\\") {
          if (i < text.length) {
            out += text[i];
            i += 1;
          }
          continue;
        }
        if (ch === quote) break;
      }
      continue;
    }
    out += c;
    i += 1;
  }
  return out;
}

// Lex source code into code tokens, skipping comments and keeping string /
// template literal contents as single tokens. Import/export declarations are
// then read from tokens, so import-looking text inside a string or template
// literal is never a specifier, and a regex literal (even one containing
// `//`) cannot hide the statement after it. A template literal carrying an
// interpolation (`\`nsh/${name}\``) is marked `dynamic` (not a literal
// specifier). Returns tokens: { type: "word" | "string" | "template" |
// "regex" | "number" | "punct", value, dynamic? }.
function codeTokens(text) {
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i += 1;
      continue;
    }
    if (c === "/" && text[i + 1] === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    if (c === "/") {
      const k = skipRegexLiteral(text, i);
      if (k > i) {
        tokens.push({ type: "regex", value: text.slice(i, k) });
        i = k;
        continue;
      }
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      let value = "";
      while (j < text.length) {
        if (text[j] === "\\") {
          value += text[j + 1] ?? "";
          j += 2;
          continue;
        }
        if (text[j] === c || text[j] === "\n") break;
        value += text[j];
        j += 1;
      }
      tokens.push({ type: "string", value });
      i = j < text.length && text[j] === c ? j + 1 : j;
      continue;
    }
    if (c === "`") {
      let j = i + 1;
      let value = "";
      let dynamic = false;
      let depth = 0;
      while (j < text.length) {
        const ch = text[j];
        if (depth === 0) {
          if (ch === "\\") {
            value += text[j + 1] ?? "";
            j += 2;
            continue;
          }
          if (ch === "`") {
            j += 1;
            break;
          }
          if (ch === "$" && text[j + 1] === "{") {
            dynamic = true;
            depth = 1;
            j += 2;
            continue;
          }
          value += ch;
          j += 1;
          continue;
        }
        if (ch === "{") {
          depth += 1;
          j += 1;
          continue;
        }
        if (ch === "}") {
          depth -= 1;
          j += 1;
          continue;
        }
        if (ch === "\\") {
          j += 2;
          continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") {
          const q = ch;
          j += 1;
          while (j < text.length) {
            if (text[j] === "\\") {
              j += 2;
              continue;
            }
            if (text[j] === q) {
              j += 1;
              break;
            }
            j += 1;
          }
          continue;
        }
        if (ch === "/" && text[j + 1] === "/") {
          while (j < text.length && text[j] !== "\n") j += 1;
          continue;
        }
        if (ch === "/" && text[j + 1] === "*") {
          j += 2;
          while (j < text.length && !(text[j] === "*" && text[j + 1] === "/")) j += 1;
          j += 2;
          continue;
        }
        j += 1;
      }
      tokens.push({ type: "template", value, dynamic });
      i = j;
      continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i + 1;
      while (j < text.length && /[\w$]/.test(text[j])) j += 1;
      tokens.push({ type: "word", value: text.slice(i, j) });
      i = j;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i + 1;
      while (j < text.length && /[\w.]/.test(text[j])) j += 1;
      tokens.push({ type: "number", value: text.slice(i, j) });
      i = j;
      continue;
    }
    if (/\s/.test(c)) {
      i += 1;
      continue;
    }
    tokens.push({ type: "punct", value: c });
    i += 1;
  }
  return tokens;
}

// Import/export/require specifiers found in code tokens. Literal specifiers
// are returned as strings; a non-literal dynamic import (or a template with an
// interpolation) is returned as { dynamic: true } so the boundary rejects it.
function importSpecifiersOf(source) {
  const tokens = codeTokens(source);
  const found = [];
  const isPunct = (token, value) => Boolean(token) && token.type === "punct" && token.value === value;
  const literalOf = (token) => {
    if (!token) return null;
    if (token.type === "string") return token.value;
    if (token.type === "template" && !token.dynamic) return token.value;
    return null;
  };
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.type !== "word") continue;
    if (token.value === "require" && isPunct(tokens[i + 1], "(")) {
      const arg = tokens[i + 2];
      const literal = literalOf(arg);
      if (literal !== null) found.push(literal);
      else if (arg && (arg.type === "template" && arg.dynamic || arg.type === "string")) found.push({ dynamic: true });
      continue;
    }
    if (token.value === "import") {
      const next = tokens[i + 1];
      if (isPunct(next, ".")) continue;
      if (isPunct(next, "(")) {
        const arg = tokens[i + 2];
        const literal = literalOf(arg);
        if (literal !== null) found.push(literal);
        else found.push({ dynamic: true });
        continue;
      }
      const sideEffect = literalOf(next);
      if (sideEffect !== null) {
        found.push(sideEffect);
        continue;
      }
      // Declaration: scan to `from "…"` (bounded, never across a statement).
      // Start at the token after `import` so a `{ … }` list is depth-counted.
      let depth = 0;
      for (let j = i + 1; j < tokens.length && j < i + 400; j += 1) {
        const k = tokens[j];
        if (isPunct(k, "{")) depth += 1;
        else if (isPunct(k, "}")) depth -= 1;
        if (depth === 0 && j > i + 1 && k.type === "word" && k.value === "from") {
          const specifier = literalOf(tokens[j + 1]);
          if (specifier !== null) found.push(specifier);
          break;
        }
        if (depth === 0 && (isPunct(k, ";") || isPunct(k, "="))) break;
        if (depth === 0 && j > i + 1 && k.type === "word" && (k.value === "import" || k.value === "export")) break;
      }
      continue;
    }
    if (token.value === "export") {
      let j = i + 1;
      if (tokens[j] && tokens[j].type === "word" && tokens[j].value === "type") j += 1;
      const next = tokens[j];
      if (!next || next.type !== "punct" || (next.value !== "*" && next.value !== "{")) continue;
      let depth = 0;
      for (; j < tokens.length && j < i + 400; j += 1) {
        const k = tokens[j];
        if (isPunct(k, "{")) depth += 1;
        else if (isPunct(k, "}")) depth -= 1;
        if (depth === 0 && k.type === "word" && k.value === "from") {
          const specifier = literalOf(tokens[j + 1]);
          if (specifier !== null) found.push(specifier);
          break;
        }
        if (depth === 0 && isPunct(k, ";")) break;
      }
    }
  }
  return found;
}

// Slice one function definition from its `start` marker to the closing brace
// of its body, by brace matching (not a literal `\n}\n` terminator, which
// overruns on a one-line reformat or a trailing comment). The body brace is
// the first top-level `{` whose preceding significant character is `)`, `]`,
// `}`, `>` or an identifier character; a return type's own `{ ... }` is
// preceded by `:`, `|`, `&`, `<`, `,`, `(` or `[` and is skipped as a nested
// group. Strings/templates are skipped so braces inside them do not move the
// depth.
function functionDefinition(text, start) {
  const at = text.indexOf(start);
  if (at < 0) return "";
  const closing = (openIdx) => {
    let depth = 0;
    let quote = null;
    for (let i = openIdx; i < text.length; i += 1) {
      const ch = text[i];
      if (quote) {
        if (ch === "\\") i += 1;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") {
        quote = ch;
        continue;
      }
      if (ch === "{") depth += 1;
      else if (ch === "}") {
        depth -= 1;
        if (depth === 0) return i;
      }
    }
    return -1;
  };
  let i = at;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      i += 1;
      while (i < text.length) {
        if (text[i] === "\\") i += 2;
        else if (text[i] === quote) {
          i += 1;
          break;
        } else i += 1;
      }
      continue;
    }
    if (ch === "{") {
      let p = i - 1;
      while (p >= at && /\s/.test(text[p])) p -= 1;
      const prev = p >= at ? text[p] : "";
      const isBody = prev !== "" && /[A-Za-z0-9_$)\]}>]/.test(prev);
      const end = closing(i);
      if (end < 0) return text.slice(at);
      if (isBody) return text.slice(at, end + 1);
      i = end + 1;
      continue;
    }
    i += 1;
  }
  return text.slice(at);
}

// A per-view Windows host blur literal, in any shape: trailing comma, extra
// props, multiline, `as const` or single quotes. Comments must already be
// stripped by the caller.
const WINDOWS_BLUR_LITERAL = /\{\s*backdrop:\s*\{\s*material:\s*["']blur["']/;

// Issue #141: the native title-bar height must be snapshotted once in the
// component body, never read through `titleBar()` inside a style function. A
// reactive style patch on the `nsh/base` `TitleBar` host drops press handling
// for nested Rust-component buttons in its slots on nsh 0.10.x, and
// `titleBar()` is a reactive memo that settles after mount. The snapshot lives
// in `const barHeightInitial = ... windowBarHeight(..., titleBar().height, ...)`
// and `const barHeight = () => barHeightInitial` keeps every call site working
// without the reactive read.
const BAR_HEIGHT_SNAPSHOT =
  /const barHeightInitial =\s*platform\.idiom === "terminal" \? APP_BAR_HEIGHT : windowBarHeight\(platform\.desktop, titleBar\(\)\.height, (?:insets\(\)\.top|safeAreaInsets\(\)\(\)\.top)\);/;
const BAR_HEIGHT_SNAPSHOT_ACCESSOR = /const barHeight = \(\) => barHeightInitial;/;
const TITLE_BAR_HEIGHT_READ = /titleBar\(\)\.height/g;

function barHeightSnapshotProblems(name, code) {
  const problems = [];
  const reads = code.match(TITLE_BAR_HEIGHT_READ) ?? [];
  if (!BAR_HEIGHT_SNAPSHOT.test(code)) {
    problems.push(`${name} must snapshot the native title-bar height in a body-level barHeightInitial const (windowBarHeight(platform.desktop, titleBar().height, ...)) outside every style function (issue #141)`);
  }
  if (!BAR_HEIGHT_SNAPSHOT_ACCESSOR.test(code)) {
    problems.push(`${name} must expose the snapshot through const barHeight = () => barHeightInitial (no reactive titleBar() read in a style function)`);
  }
  if (reads.length !== 1) {
    problems.push(`${name} must read titleBar().height exactly once (the barHeightInitial snapshot); found ${reads.length} read(s)`);
  }
  return problems;
}

// Issue #141 appearance-toggle follow-up: NativeShell's split-bar style must be
// lazy. A scheme-reactive style object evaluated eagerly at the JSX site ties
// the enclosing child effect to the scheme; an appearance toggle then re-runs
// it, replaces the native `TitleBar` node and re-parents its stable slot
// children, dropping nested Rust-component presses. Passing the style as a
// getter (compiled with `component(TitleBar, { get style() { ... } })`, like
// AppShell's `style={barStyle()}`) lets the component's own props effect patch
// the host style in place (`Op::SetStyle`) while the node stays mounted.
const BAR_FRAME_LAZY_SIGNATURE =
  /const barFrame = \(testID: string, style: \(\) => object, content: JSX\.Element, sidebar = false\) =>/;
const BAR_FRAME_GETTER_STYLE = /<TitleBar\b[^>]*\bstyle=\{style\(\)\}/;
const NATIVE_BAR_CALL_EAGER = /barFrame\(["']native-(?:sidebar|toolbar)-bar["'],\s*(?:sidebarBarStyle|toolbarBarStyle)\(\)/;
const NATIVE_BAR_CALLS_OK = [
  /barFrame\(["']native-sidebar-bar["'],\s*sidebarBarStyle\s*,/,
  /barFrame\(["']native-toolbar-bar["'],\s*toolbarBarStyle\s*,/,
];

function nativeBarStyleProblems(code) {
  const problems = [];
  if (!BAR_FRAME_LAZY_SIGNATURE.test(code)) {
    problems.push("NativeShell barFrame must take a lazy style accessor (style: () => object) so the bar style is evaluated inside the TitleBar props (issue #141 appearance-toggle follow-up)");
  }
  const barFrame = block(code, "const barFrame =", "const sidebarBarStyle");
  if (!barFrame || !BAR_FRAME_GETTER_STYLE.test(barFrame)) {
    problems.push("NativeShell barFrame must read the style accessor inside the native TitleBar element (style={style()}) so the getter reads it in the component props effect");
  }
  if (NATIVE_BAR_CALL_EAGER.test(code)) {
    problems.push("NativeShell must not pass an eagerly called bar style (sidebarBarStyle()/toolbarBarStyle()) to barFrame; pass the accessor itself (a scheme toggle would replace the TitleBar node and drop slot presses)");
  }
  for (const call of NATIVE_BAR_CALLS_OK) {
    if (!call.test(code)) {
      problems.push("NativeShell must call barFrame with the sidebarBarStyle/toolbarBarStyle accessors for its two split bars");
      break;
    }
  }
  return problems;
}

// Issue #141 resize follow-up: UnifiedShell's bar-frame style must be lazy too.
// `sidebarWidth()` reads the reactive `windowSize()`/`insets()`, so an eager
// style object at the barFrame call site ties the child effect to window width;
// a resize re-runs it, replaces the native `TitleBar` node and re-parents its
// slot children, dropping nested Rust-component presses in the unified header
// and sidebar slots. Pass style accessors and read them inside the TitleBar.
const UNIFIED_BAR_FRAME_LAZY_SIGNATURE =
  /const barFrame = \(testID: string, style: \(\) => object, content: JSX\.Element\) =>/;
const UNIFIED_BAR_FRAME_VIEW_STYLE = /<View\b[^>]*\bstyle=\{style\(\)\}/;
const UNIFIED_BAR_CALL_EAGER = /barFrame\(["']unified-(?:sidebar|main)-bar["'],\s*\{/;
const UNIFIED_BAR_CALLS_OK = [
  /barFrame\(["']unified-sidebar-bar["'],\s*\(\)\s*=>\s*\(\{\s*width:\s*sidebarWidth\(\),\s*height:\s*barHeight\(\)\s*,?\s*\}\)\s*,?/,
  /barFrame\(["']unified-main-bar["'],\s*\(\)\s*=>\s*\(\{\s*flex:\s*1,\s*height:\s*barHeight\(\)\s*,?\s*\}\)\s*,?/,
];

function unifiedBarStyleProblems(code) {
  const problems = [];
  if (!UNIFIED_BAR_FRAME_LAZY_SIGNATURE.test(code)) {
    problems.push("UnifiedShell barFrame must take a lazy style accessor (style: () => object) so the bar style is evaluated inside the TitleBar props (issue #141 resize follow-up)");
  }
  const barFrame = block(code, "const barFrame =", "return (");
  if (!barFrame || !BAR_FRAME_GETTER_STYLE.test(barFrame)) {
    problems.push("UnifiedShell barFrame must read the style accessor inside the native TitleBar element (style={style()}) so the getter reads it in the component props effect");
  } else if (!UNIFIED_BAR_FRAME_VIEW_STYLE.test(barFrame)) {
    problems.push("UnifiedShell barFrame must read the style accessor on its terminal View branch too (style={style()})");
  }
  if (UNIFIED_BAR_CALL_EAGER.test(code)) {
    problems.push("UnifiedShell must not pass an eager width/flex style object to barFrame; pass a style accessor so a resize patches the host style in place instead of replacing the TitleBar node and dropping slot presses");
  }
  for (const call of UNIFIED_BAR_CALLS_OK) {
    if (!call.test(code)) {
      problems.push("UnifiedShell must call barFrame with lazy style accessors for its sidebar and main bars");
      break;
    }
  }
  return problems;
}

export function contractProblems({ controls, overlays, motionExtras, collections, base, effects, hud, materials, blurGate = "", liquid = "", shellCore = "", windowSource = "", capsule = "", buttonSlots = "", barrelSource = "", uiSource = "", shells = {}, kitLayout = "", appSource = "", nshConfig = "", consumer = "", ai = "", solid = "", composition = "", smallWindow = "", aiChatView = "", aiChatIndex = "", aiChatController = "", aiChatSpecimen = "", aiChatManifest = "", aiChatCommand = "", aiChatCommandSpecimen = "", aiChatCommandManifest = "", aiBarrel = "", decision = "", decisionManifest = "", decisionSpecimen = "", decisionBarrel = "", navigation = "", stats = "", statsManifest = "", statsSpecimen = "", statsBarrel = "", previewCatalog = "", previewPanel = "", previewIndex = "", previewFiles = null, previewBarrel = "", previewManifest = "", previewSpecimen = "", previewDemoPanel = "", previewDemoHelpers = "", progressiveBlur = "", layoutSource = "", nativeShellSource = "", unifiedShellSource = "", shellSpecimen = "", ground = "", pbPage = "", layoutPage = "", pageTransition = "", navPageSpecimen = "", docs = null }) {
  const problems = [];
  const step = block(controls, "export function progressIndicatorStyle", "\nexport function ");
  if (!step) problems.push("src/sg/controls.tsx: progressIndicatorStyle is missing");
  else {
    if (!/width:\s*"100%"/.test(step)) problems.push("GlassProgress indicator must be full width (width: \"100%\")");
    if (!/transformOrigin:\s*"left center"/.test(step)) problems.push("GlassProgress indicator must scale from the left");
    if (!/scale:\s*\[/.test(step)) problems.push("GlassProgress indicator must drive the step with scale: [ratio, 1]");
  }
  const progress = block(controls, "export function GlassProgress", "\nexport function ");
  if (!progress) problems.push("src/sg/controls.tsx: GlassProgress is missing");
  else {
    if (!/progressIndicatorStyle\(/.test(progress)) problems.push("GlassProgress must consume progressIndicatorStyle()");
    if (!/motion\([^)]*["'][^"']*transform/.test(progress)) problems.push("GlassProgress indicator must transition transform with motion()");
    if (!/overflow:\s*"hidden"/.test(progress)) problems.push("GlassProgress track must clip its indicator (overflow: \"hidden\")");
  }

  const shortcut = block(controls, "export function GlassShortcutInput", "\nexport function ");
  if (!shortcut) problems.push("src/sg/controls.tsx: GlassShortcutInput is missing");
  else {
    if (!/<ShortcutInput\b/.test(shortcut)) problems.push("GlassShortcutInput must be built on the nsh/base ShortcutInput");
    if (!/\.\.\.glassFieldStyle\(\)/.test(shortcut)) problems.push("GlassShortcutInput must spread the shared glassFieldStyle() field frame");
    if (!/height:\s*36\b/.test(shortcut)) problems.push("GlassShortcutInput must be 36 pt tall like GlassField");
    if (!/paddingHorizontal:\s*12\b/.test(shortcut)) problems.push("GlassShortcutInput must use paddingHorizontal 12");
    if (!/text-\[14px\]/.test(shortcut)) problems.push("GlassShortcutInput must set 14 pt text (text-[14px] class; the View root style has no fontSize)");
    if (!/leading-5/.test(shortcut)) problems.push("GlassShortcutInput must keep the 20 pt line (leading-5)");
    if (!/opacity:\s*disabledOpacity\(props\.disabled\)/.test(shortcut)) problems.push("GlassShortcutInput must dim disabled once at 0.55 through disabledOpacity");
    if (!/data-empty:text-muted-foreground/.test(shortcut) || !/text-foreground/.test(shortcut)) {
      problems.push("GlassShortcutInput must colour the empty placeholder with data-empty:text-muted-foreground and the value with text-foreground");
    }
    if (/color:\s*token\(/.test(shortcut)) {
      problems.push("GlassShortcutInput must not set a root color style (it would override the data-empty placeholder ink)");
    }
    if (!/\.\.\.fieldFocus\(false\)/.test(shortcut)) problems.push("GlassShortcutInput focus edge must reuse fieldFocus(false) (focus-line)");
    if (!/motion\(MOTION\.base, MOTION\.ease, "[^"]*boxShadow/.test(shortcut)) problems.push("GlassShortcutInput focus edge must carry motion(MOTION.base, MOTION.ease, ...)");
    if (!/onChange=\{\(\{ value \}\) => props\.onChange\?\.\(value\)\}/.test(shortcut)) problems.push("GlassShortcutInput onChange must forward the base { value } event as a string");
    if (!/value=\{props\.value \?\? null\}/.test(shortcut) || !/defaultValue=\{props\.defaultValue \?\? null\}/.test(shortcut)) {
      problems.push("GlassShortcutInput must forward value/defaultValue, defaulting to null (uncontrolled)");
    }
    if (!/placeholder=\{props\.placeholder \?\? "Record shortcut"\}/.test(shortcut)) problems.push('GlassShortcutInput must default the placeholder to English "Record shortcut"');
    for (const prop of ["testID={props.testID}", "disabled={props.disabled}", "accessibilityLabel={props.accessibilityLabel}", "onFocus={() => props.onFocus?.()}", "onBlur={() => props.onBlur?.()}"]) {
      if (!shortcut.includes(prop)) problems.push(`GlassShortcutInput must forward ${prop}`);
    }
    if (/#[0-9a-f]{3,8}\b/i.test(shortcut)) problems.push("GlassShortcutInput must carry no literal hex colour");
  }
  if (base) {
    if (!/export const ShortcutInput = GlassShortcutInput;/.test(base)) {
      problems.push("src/sg/kit/base.tsx must alias ShortcutInput = GlassShortcutInput beside the other normalized controls");
    }
    if (!/import \{[^}]*\bGlassShortcutInput\b[^}]*\} from "\.\.\/controls"/.test(base)) {
      problems.push("src/sg/kit/base.tsx must import GlassShortcutInput from ../controls for the ShortcutInput alias");
    }
  }

  const align = block(overlays, "function placementAlignment", "\n}");
  if (!align) problems.push("src/sg/kit/overlays.tsx: placementAlignment is missing");
  else {
    for (const [needle, label] of [
      [/startsWith\("left"\)/, "left prefix (leftCenter)"],
      [/startsWith\("right"\)/, "right prefix (rightCenter)"],
      [/endsWith\("Left"\)/, "Left suffix (topLeft/bottomLeft)"],
      [/endsWith\("Right"\)/, "Right suffix (topRight/bottomRight)"],
    ]) {
      if (!needle.test(align)) problems.push(`ToastViewport placementAlignment must map the ${label}`);
    }
  }
  const viewport = block(overlays, "export function ToastViewport", "\nexport const ToastStack");
  if (!viewport) problems.push("src/sg/kit/overlays.tsx: ToastViewport is missing");
  else if (!/const placement = \(\) =>/.test(viewport)) {
    problems.push("ToastViewport placement must stay reactive (const placement = () => props.placement ...)");
  }

  const fluid = block(motionExtras, "export function FluidHighlight", "\n}\n");
  if (!fluid) problems.push("src/sg/kit/motion-extras.tsx: FluidHighlight is missing");
  else {
    const paddings = ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight"].map((side) => {
      const match = new RegExp(`${side}:\\s*(\\d+)`).exec(fluid);
      return match ? Number(match[1]) : null;
    });
    if (paddings.some((value) => value === null)) problems.push("FluidHighlight must declare explicit paddingTop/Bottom/Left/Right");
    else if (new Set(paddings).size !== 1) problems.push(`FluidHighlight padding must be symmetric (got ${paddings.join("/")})`);
  }

  const headerCell = /headerCell:\s*\{([^}]*)\}/.exec(collections)?.[1] ?? "";
  if (!/color:\s*token\("muted-foreground"\)/.test(headerCell)) {
    problems.push("Collections DataTable headerCell must set color: token(\"muted-foreground\")");
  }

  if (base) {
    const select = block(base, "export function Select(props: SelectProps)", "\nexport interface ComboboxProps");
    if (!select) problems.push("src/sg/kit/base.tsx: Select is missing");
    else {
      if (!/name="chevron-down"/.test(select)) problems.push("Select trigger must use the Lucide chevron-down caret");
      if (/name="arrow-down"/.test(select)) problems.push("Select trigger must not use the three-prong arrow-down icon");
    }
    // Recorded sg-v1.7.0 post-release P3 test gap: the Combobox trigger uses the same
    // Lucide chevron-down caret as Select.
    const combobox = functionDefinition(base, "export function Combobox(props: ComboboxProps)");
    if (!combobox) problems.push("src/sg/kit/base.tsx: Combobox is missing");
    else {
      if (!/name="chevron-down"/.test(combobox)) problems.push("Combobox trigger must use the Lucide chevron-down caret");
      if (/name="arrow-down"/.test(combobox)) problems.push("Combobox trigger must not use the three-prong arrow-down icon");
    }
  }
  if (overlays) {
    const dialog = block(overlays, "export function Dialog(props: DialogProps)", "\nexport interface ConfirmDialogProps");
    if (!dialog) problems.push("src/sg/kit/overlays.tsx: Dialog is missing");
    else {
      if (!/margin:\s*"auto"/.test(dialog)) problems.push("Dialog popup must center with margin: \"auto\"");
      if (/popupMotion\(/.test(dialog) || /popupSurface\(/.test(dialog)) {
        problems.push("Dialog must let the native modal animation own its entrance (no CSS popupMotion on the popup)");
      }
    }
    const sheetBlock = block(overlays, "export interface SheetProps {", "\n// ---------------------------------------------------------------------------\n// HoverCard and Tooltip");
    if (!sheetBlock) problems.push("src/sg/kit/overlays.tsx: Sheet is missing");
    else {
      // Rule (t): the Sheet is presented on the native Dialog layer (issue
      // #167); it owns the popover pane and clears the desktop title-bar band.
      if (!/<BaseDialog\b/.test(sheetBlock)) problems.push("Sheet must render on nsh/base Dialog (BaseDialog) for the native layer");
      if (/<BaseSheet\b/.test(sheetBlock) || /Sheet as BaseSheet/.test(overlays)) {
        problems.push("Sheet must not use nsh/base Sheet (the in-tree popup layer); use Dialog");
      }
      if (!/popover\(\)/.test(sheetBlock)) problems.push("Sheet popupStyle must use the plain popover() surface");
      if (/popupSurface\(/.test(sheetBlock) || /popupMotion\(/.test(sheetBlock)) {
        problems.push("Sheet must let the native Dialog animation own its motion (no CSS popupMotion on the pane)");
      }
      if (!/sheetWindowInset\(/.test(sheetBlock)) {
        problems.push("Sheet must clear the desktop title-bar band through sheetWindowInset() for every top-edge panel");
      }
      if (!/titleBar\(\)\.height/.test(sheetBlock)) {
        problems.push("Sheet must read titleBar().height for the desktop band inset");
      }
      if (!/const topEdge = \(\) => props\.fullscreen\(\) \|\| props\.side !== "bottom";/.test(sheetBlock)) {
        problems.push("Sheet must route every panel that starts at the window's top edge through the band (fullscreen || side !== \"bottom\": fullscreen, top, left, right; bottom panels keep none)");
      }
      if (!/const desktopChrome = platform\.desktop && platform\.os !== "web" && platform\.idiom !== "terminal";/.test(sheetBlock)) {
        problems.push("Sheet must apply the desktop title-bar band only on a real desktop OS (desktopChrome = platform.desktop && platform.os !== \"web\" && platform.idiom !== \"terminal\")");
      }
      if (!/desktop: desktopChrome,/.test(sheetBlock) || !/titleBarHeight: desktopChrome \? titleBar\(\)\.height : 0,/.test(sheetBlock)) {
        problems.push("Sheet must pass desktopChrome (not platform.desktop) as the desktop band flag and titleBar height");
      }
      if (!/topEdge: topEdge\(\),/.test(sheetBlock)) {
        problems.push("Sheet must pass topEdge() to sheetWindowInset");
      }
      if (!/\.\.\.\(topEdge\(\) \? \{ paddingTop: 20 \+ topInset\(\) \} : \{\}\),/.test(sheetBlock)) {
        problems.push("Sheet must pad every topEdge() panel's top by 20 + topInset()");
      }
      if (!/pointerEvents:\s*"box-none"/.test(sheetBlock)) {
        problems.push("Sheet's Dialog layer must be pointerEvents box-none so presses outside the panel reach the backdrop");
      }
      if (!/animation=\{fullscreen\(\) \|\| side\(\) === "bottom" \? "slide" : "fade"\}/.test(sheetBlock)) {
        problems.push("Sheet must use Dialog animation slide for bottom/fullscreen and fade for left/right/top");
      }
      if (!/props\.open \?\? openState\(\)/.test(sheetBlock)) {
        problems.push("Sheet must preserve controlled open and uncontrolled defaultOpen (open ?? openState)");
      }
      if (!/backdropTestID=/.test(sheetBlock) || !/props\.testID \? `\$\{props\.testID\}-backdrop`/.test(sheetBlock)) {
        problems.push("Sheet must derive its backdropTestID from testID (-backdrop)");
      }
      if (!/onPress=\{props\.onClose\}/.test(sheetBlock) || !/props\.onOpenChange\?\.\(false\)/.test(sheetBlock)) {
        problems.push("Sheet's close control must call the close handler that reports onOpenChange(false)");
      }
      if (!/if \(props\.open === undefined\) openState\.set\(false\);/.test(sheetBlock)) {
        problems.push("Sheet's close handler must close an uncontrolled sheet (openState.set(false))");
      }
      if (!/onOpenChange=\{\(event\) => \{[\s\S]{0,160}openState\.set\(event\.open\);\s*props\.onOpenChange\?\.\(event\.open\);/.test(sheetBlock)) {
        problems.push("Sheet must wire Dialog onOpenChange to openState and onOpenChange");
      }
      if (!/open=\{isOpen\(\)\}/.test(sheetBlock)) {
        problems.push("Sheet must pass the controlled/uncontrolled open state to Dialog open");
      }
      // The public prop set stays compatible (no consumer call-site change).
      const propsEnd = sheetBlock.indexOf("\n}\n");
      const sheetProps = propsEnd > 0 ? sheetBlock.slice(0, propsEnd) : sheetBlock;
      for (const prop of ["open?: boolean;", "onOpenChange?: (open: boolean) => void;", "defaultOpen?: boolean;", "side?: OverlayPlacement;", "title?: string;", "description?: string;", "icon?: IconName;", "children?: JSX.Element;", "footer?: JSX.Element;", "grabber?: boolean;", "fullscreen?: boolean;", "width?: number;", "closeLabel?: string;", "accessibilityLabel?: string;", "popupStyle?: ViewStyle;", "backdropStyle?: ViewStyle;", "testID?: string;"]) {
        if (!sheetProps.includes(prop)) problems.push(`SheetProps must keep ${prop}`);
      }
    }
    // Rule (z): additive container layer for Dialog/ConfirmDialog/AlertDialog/Sheet.
    if (!/export type DialogLayer = "window" \| "container";/.test(overlays)) {
      problems.push("src/sg/kit/overlays.tsx must export DialogLayer = \"window\" | \"container\"");
    }
    const dialogProps = block(overlays, "export interface DialogProps {", "\n}");
    if (!dialogProps || !/layer\?: DialogLayer;/.test(dialogProps)) {
      problems.push("DialogProps must offer the additive optional layer?: DialogLayer");
    }
    const confirmProps = block(overlays, "export interface ConfirmDialogProps {", "\n}");
    if (!confirmProps || !/layer\?: DialogLayer;/.test(confirmProps)) {
      problems.push("ConfirmDialogProps must offer the additive optional layer?: DialogLayer");
    }
    const sheetPropsBlock = block(overlays, "export interface SheetProps {", "\n}");
    if (!sheetPropsBlock || !/layer\?: DialogLayer;/.test(sheetPropsBlock)) {
      problems.push("SheetProps must offer the additive optional layer?: DialogLayer");
    }
    const scopedDialog = functionDefinition(overlays, "function ScopedDialog(props: DialogProps)");
    if (!scopedDialog) {
      problems.push("src/sg/kit/overlays.tsx: ScopedDialog is missing");
    } else {
      if (!/position: "absolute", top: 0, left: 0, right: 0, bottom: 0/.test(scopedDialog)) {
        problems.push("ScopedDialog must draw an absolute full-container layer");
      }
      if (!/role=\{props\.role \?\? "dialog"\}/.test(scopedDialog) || !/accessibilityLabel=\{props\.title\}/.test(scopedDialog)) {
        problems.push("ScopedDialog must keep the dialog role, accessible name/description");
      }
      if (!/backdrop/.test(scopedDialog) || !/onPress=\{close\}/.test(scopedDialog)) {
        problems.push("ScopedDialog must render a backdrop whose press cancels");
      }
      if (!/closeRef\?\.focus\(\)/.test(scopedDialog)) {
        problems.push("ScopedDialog must focus its first control (the header Close) on mount/open");
      }
      if (!/keymap\.bind\("escape", close\)/.test(scopedDialog)) {
        problems.push("ScopedDialog must bind Escape to the close handler");
      }
      if (!/\.\.\.popover\(\)/.test(scopedDialog) || /<BaseDialog\b/.test(scopedDialog)) {
        problems.push("ScopedDialog must reuse the popover() glass pane and never BaseDialog");
      }
    }
    const dialogFn = functionDefinition(overlays, "export function Dialog(props: DialogProps)");
    if (!dialogFn) {
      problems.push("src/sg/kit/overlays.tsx: Dialog is missing");
    } else {
      if (!/props\.layer === "container"/.test(dialogFn) || !/<ScopedDialog\b/.test(dialogFn)) {
        problems.push("Dialog must branch to ScopedDialog on layer === \"container\"");
      }
      if (!/<BaseDialog\b/.test(dialogFn)) {
        problems.push("Dialog must keep the native BaseDialog window layer as the default");
      }
    }
    const confirmFn = functionDefinition(overlays, "export function ConfirmDialog(props: ConfirmDialogProps)");
    if (!confirmFn || !/layer=\{props\.layer\}/.test(confirmFn)) {
      problems.push("ConfirmDialog must forward layer={props.layer} to Dialog");
    }
    const scopedSheet = functionDefinition(overlays, "function ScopedSheet(props: {");
    if (!scopedSheet) {
      problems.push("src/sg/kit/overlays.tsx: ScopedSheet is missing");
    } else {
      if (!/position: "absolute"/.test(scopedSheet) || !/role="dialog"/.test(scopedSheet)) {
        problems.push("ScopedSheet must draw an absolute dialog layer inside the container");
      }
      if (!/backdrop/.test(scopedSheet) || !/onPress=\{props\.onClose\}/.test(scopedSheet)) {
        problems.push("ScopedSheet must render a backdrop whose press closes");
      }
      if (!/closeRef\?\.focus\(\)/.test(scopedSheet)) {
        problems.push("ScopedSheet must focus its Close control on mount/open");
      }
      if (!/keymap\.bind\("escape", props\.onClose\)/.test(scopedSheet)) {
        problems.push("ScopedSheet must bind Escape to its close handler");
      }
      if (/<BaseDialog\b/.test(scopedSheet)) {
        problems.push("ScopedSheet must not render BaseDialog");
      }
      if (!/insetWindow=\{false\}/.test(scopedSheet)) {
        problems.push("ScopedSheet must pass insetWindow={false} so the container layer keeps no desktop title-bar band");
      }
    }
    if (!/props\.layer === "container"/.test(sheetBlock) || !/<ScopedSheet\b/.test(sheetBlock) || !/<BaseDialog\b/.test(sheetBlock)) {
      problems.push("Sheet must branch to ScopedSheet on layer === \"container\" and keep BaseDialog as the default");
    }
    const menuRow = block(overlays, "function MenuActionRow(props: { item: MenuAction })", "\nfunction menuPopupStyle");
    if (!menuRow) problems.push("src/sg/kit/overlays.tsx: MenuActionRow is missing");
    else {
      if (!/MenuSeparator/.test(menuRow)) problems.push("MenuActionRow must draw group separators with MenuSeparator");
      if (/borderTopWidth/.test(menuRow)) problems.push("MenuActionRow must not draw a button-like border on the row (use MenuSeparator)");
    }
    // Rule (p): ConfirmDialog opens with focus on the safe action (Cancel).
    const overlayButton = block(overlays, "function OverlayButton(props: {", "\n// ---------------------------------------------------------------------------\n// Popover");
    if (!overlayButton) problems.push("src/sg/kit/overlays.tsx: OverlayButton is missing");
    else {
      if (!/ref\?:\s*ViewRef \| \(\(node: ViewRef\) => void\)/.test(overlayButton)) {
        problems.push("OverlayButton must accept an optional ViewRef ref (`ref?: ViewRef | ((node: ViewRef) => void)`) for the ConfirmDialog Cancel focus");
      }
      if (!/<Button\b[\s\S]{0,500}\bref=\{props\.ref\}/.test(overlayButton)) {
        problems.push("OverlayButton must forward `ref={props.ref}` to the base Button");
      }
    }
    const confirmDialog = block(overlays, "export function ConfirmDialog(props: ConfirmDialogProps)", "\n/** The glass alert");
    if (!confirmDialog) problems.push("src/sg/kit/overlays.tsx: ConfirmDialog is missing");
    else {
      if (!/let cancelRef: ViewRef \| null = null;/.test(confirmDialog)) {
        problems.push("ConfirmDialog must keep a `let cancelRef: ViewRef | null = null;` ref for the footer Cancel action");
      }
      if (!/ref=\{\(node\) => \{\s*cancelRef = node;\s*\}\}\s*label=\{props\.cancelLabel \?\? "Cancel"\}/.test(confirmDialog)) {
        problems.push("ConfirmDialog must pass the cancel ref to the footer Cancel OverlayButton (ref callback assigning cancelRef before its label)");
      }
      if (!/effect\(\(\) => \{[\s\S]{0,200}const open = props\.open;/.test(confirmDialog)) {
        problems.push("ConfirmDialog must move initial focus in an effect keyed on `props.open` (the open transition)");
      }
      if (!/queueMicrotask\(\(\) => \{/.test(confirmDialog)) {
        problems.push("ConfirmDialog initial focus must be scheduled with queueMicrotask (no timers) after the dialog opens");
      }
      if (!/if \(!focusPending \|\| !focusOpen\) return;[\s\S]{0,80}focusPending = false;\s*focusDone = true;\s*cancelRef\?\.focus\(\);/.test(confirmDialog)) {
        problems.push("ConfirmDialog initial-focus microtask must be guarded by the per-open pending/open flags, mark focusDone, and focus the footer Cancel action through cancelRef?.focus()");
      }
      if (!/if \(lastOpen && focusDone\) return;/.test(confirmDialog)) {
        problems.push("ConfirmDialog must reschedule the focus move while open until it ran (if (lastOpen && focusDone) return;) and never steal focus back once it did");
      }
      if (!/if \(!open\) \{\s*lastOpen = false;\s*focusDone = false;\s*return;\s*\}/.test(confirmDialog)) {
        problems.push("ConfirmDialog must reset lastOpen and focusDone on close so the next open moves focus again");
      }
      if (!/return \(\) => \{\s*focusPending = false;\s*focusOpen = false;\s*\};/.test(confirmDialog)) {
        problems.push("ConfirmDialog must clear focusPending and focusOpen in the effect cleanup (close/unmount cancels the pending microtask)");
      }
      if (/setTimeout\(|setInterval\(/.test(confirmDialog)) {
        problems.push("ConfirmDialog initial focus must not use timers (queueMicrotask + effect cleanup only)");
      }
      if (/autoFocus=\{false\}/.test(confirmDialog)) {
        problems.push("ConfirmDialog must not bypass the base dialog's open focus with autoFocus={false}; move focus to Cancel after open");
      }
    }
  }
  if (effects) {
    const alpha = block(effects, "function withAlpha", "\n}");
    if (!alpha) problems.push("src/sg/kit/effects.tsx: withAlpha is missing");
    else if (!/slice\(0, 7\)|\{8\}/.test(alpha)) {
      problems.push("withAlpha must replace the alpha byte on #rrggbbaa token colours (token() returns 8-digit hex)");
    }
    const beam = block(effects, "export function BorderBeam", "\n// ---------------------------------------------------------------------------\n// CountUp");
    if (!beam) problems.push("src/sg/kit/effects.tsx: BorderBeam is missing");
    else {
      if (!/createConicGradient/.test(beam)) problems.push("BorderBeam must draw one continuous conic-gradient beam");
      if (/setLineDash/.test(beam)) problems.push("BorderBeam must not use dashed segments (banding)");
    }
    const blur = block(effects, "export function BlurText", "\n// ---------------------------------------------------------------------------\n// SpotlightCard");
    if (!blur) problems.push("src/sg/kit/effects.tsx: BlurText is missing");
    else {
      if (/transitionDelay/.test(blur)) problems.push("BlurText must stagger with timers, not double transitionDelay");
      if (!/requestAnimationFrame/.test(blur)) problems.push("BlurText must paint its hidden starting frame before revealing");
      if (!/verticalAlign:\s*"baseline"/.test(blur)) problems.push("BlurText units must stay inline in one paragraph (verticalAlign baseline)");
    }
    const spot = effects.indexOf("export function SpotlightCard");
    const spotBlock = spot >= 0 ? effects.slice(spot) : "";
    if (!spotBlock) problems.push("src/sg/kit/effects.tsx: SpotlightCard is missing");
    else {
      if (!/requestAnimationFrame/.test(spotBlock) || !/Math\.hypot/.test(spotBlock)) {
        problems.push("SpotlightCard must smooth pointer follow/release by pointer distance");
      }
    }
  }
  if (hud) {
    const audio = block(hud, "export const AudioLevel", "\n/** The reduced-motion");
    if (!audio) problems.push("src/sg/kit/hud.tsx: AudioLevel is missing");
    else {
      for (const fn of ["rms", "level", "normalize", "smooth", "envelope", "staticLevel", "bars"]) {
        if (!new RegExp("\\b" + fn + "\\(").test(audio)) problems.push(`AudioLevel must expose ${fn}()`);
      }
    }
    const wave = block(hud, "export function Waveform", "\n// ---------------------------------------------------------------------------\n// LiveTranscript");
    if (!wave) problems.push("src/sg/kit/hud.tsx: Waveform is missing");
    else {
      if (!/lessMotion\(\)|reduceMotion\(\)/.test(wave)) problems.push("Waveform must honour reduced motion");
      if (!/requestAnimationFrame\(/.test(wave)) problems.push("Waveform must animate with requestAnimationFrame");
      if (!/cancelAnimationFrame\(/.test(wave)) problems.push("Waveform must cancel its animation frame on unmount");
      if (!/const frozen = still\(\)/.test(wave)) problems.push("Waveform must freeze its drawing on the static frame");
      if (!/cx\.globalAlpha = WAVEFORM_BAR_ALPHA;/.test(wave) || /globalAlpha = clamp\(0\.5 \+ value/.test(wave)) {
        problems.push("Waveform must paint bars at WAVEFORM_BAR_ALPHA (effective 3:1 mark contrast)");
      }
      if (!/smoothed = AudioLevel\.normalize\(/.test(wave)) problems.push("Waveform must reset its smoothed level when not live");
      // Width and height are the only props the root style reads. They must
      // stay accessors read inside the style binding, or a signal-backed
      // width/height resolves once at mount and the box never re-lays out.
      if (!/const frameWidth = \(\) =>/.test(wave) || !/const frameHeight = \(\) =>/.test(wave)) {
        problems.push("Waveform width/height must be accessors so signal-backed props re-layout");
      }
      if (!/width: frameWidth\(\),\s*height: frameHeight\(\)/.test(wave)) {
        problems.push("Waveform root style must read width: frameWidth(), height: frameHeight() reactively");
      }
    }
    const ring = block(hud, "export function RingMeter", "\n// End of file marker that never appears");
    if (!ring) problems.push("src/sg/kit/hud.tsx: RingMeter is missing");
    else {
      if (!/export const RING_METER_TICKS = 60;/.test(hud)) problems.push("RingMeter must default to 60 ticks (RING_METER_TICKS = 60)");
      if (!/export const RING_METER_SIZES = \[96, 196\] as const;/.test(hud)) problems.push("RingMeter design sizes must be [96, 196] (RING_METER_SIZES)");
      if (!/export const RING_METER_MARK_ALPHA = 1;/.test(hud)) problems.push("RingMeter lit ticks must paint at RING_METER_MARK_ALPHA = 1");
      if (!/cx\.globalAlpha = RING_METER_MARK_ALPHA;/.test(ring)) problems.push("RingMeter must draw lit ticks at RING_METER_MARK_ALPHA");
      if (!/const frozen = still\(\);/.test(ring)) problems.push("RingMeter must freeze its drawing on the static frame");
      if (!/lessMotion\(\)|reduceMotion\(\)/.test(ring)) problems.push("RingMeter must honour reduced motion");
      if (!/requestAnimationFrame\(/.test(ring)) problems.push("RingMeter must animate active states with requestAnimationFrame");
      if (!/cancelAnimationFrame\(/.test(ring)) problems.push("RingMeter must cancel its animation frame on unmount");
      if (!/smoothed = AudioLevel\.normalize\(/.test(ring)) problems.push("RingMeter must reset its smoothed level when not live");
      if (!/ringMeterTicks\(\{ count: tickCount\(\), progress: progress\(\), state, level, t, still: frozen \}\)/.test(ring)) {
        problems.push("RingMeter must draw every tick from ringMeterTicks() (one progress/level/waveform source)");
      }
      if (!/role="progressbar"/.test(ring)) problems.push("RingMeter must expose role=\"progressbar\"");
      if (!/accessibilityValue=\{\{ min: 0, max: 100, now: percent\(\), text: valueText\(\) \}\}/.test(ring)) {
        problems.push("RingMeter must expose its 0..100 progress as accessibilityValue");
      }
      if (!/const frameSize = \(\) =>/.test(ring)) problems.push("RingMeter size must be an accessor so signal-backed sizes re-layout");
      if (!/width: frameSize\(\),\s*height: frameSize\(\)/.test(ring)) {
        problems.push("RingMeter root style must read width: frameSize(), height: frameSize() reactively");
      }
      if (!/token\("signal-line"\)/.test(ring)) problems.push('RingMeter pending ticks must use token("signal-line")');
      if (!/token\("signal-soft"\)/.test(ring)) problems.push('RingMeter core well must use token("signal-soft")');
    }
    const ringTicks = block(hud, "export function ringMeterTicks", "\n/** The voice states");
    if (!ringTicks) problems.push("src/sg/kit/hud.tsx: ringMeterTicks is missing");
    else {
      if (!/AudioLevel\.bars\(state, \{ count, level, t, still \}\)/.test(ringTicks)) {
        problems.push("ringMeterTicks amplitudes must come from AudioLevel.bars (the shared level/waveform source)");
      }
      if (!/angle: -Math\.PI \/ 2 \+ \(Math\.PI \* 2 \* index\) \/ count/.test(ringTicks)) {
        problems.push("ringMeterTicks must start at 12 o'clock and run clockwise around the dial");
      }
      if (/requestAnimationFrame\(|setInterval\(/.test(ringTicks)) problems.push("ringMeterTicks must stay pure (no timers or rAF)");
    }
    const transcript = block(hud, "export function LiveTranscript", "\n// ---------------------------------------------------------------------------\n// InlineConfirm");
    if (!transcript) problems.push("src/sg/kit/hud.tsx: LiveTranscript is missing");
    else {
      if (!/accessibilityLiveRegion=/.test(transcript)) problems.push("LiveTranscript must expose accessibilityLiveRegion");
      if (!/numberOfLines[:=]/.test(transcript)) problems.push("LiveTranscript must clamp lines with numberOfLines");
      if (!/onLayout=|onLayout:\s*/.test(transcript)) problems.push("LiveTranscript must measure the hidden overflow copy with onLayout");
      if (/setInterval\(|requestAnimationFrame\(/.test(transcript)) problems.push("LiveTranscript must not animate; layout stability comes from fixed clamping");
    }
    const confirm = block(hud, "const FORBIDDEN_CONFIRM_KEYS", "\n// ---------------------------------------------------------------------------\n// RingMeter");
    if (!confirm || !/export function InlineConfirm/.test(confirm)) problems.push("src/sg/kit/hud.tsx: InlineConfirm is missing");
    else {
      if (!/role="alertdialog"/.test(confirm)) problems.push("InlineConfirm must be an alertdialog");
      if (!/props\.initialFocus === "confirm" \? "confirm" : "deny"/.test(confirm)) {
        problems.push("InlineConfirm must default its initial focus to deny");
      }
      const forbidden = /const FORBIDDEN_CONFIRM_KEYS = [^;]+;/.exec(confirm)?.[0] ?? "";
      for (const key of ["enter", "return", "space", "escape", "esc", "tab"]) {
        if (!new RegExp(`["']${key}["']`).test(forbidden)) {
          problems.push(`InlineConfirm must refuse ${key} as a global approve key`);
        }
      }
      // The confirm binding is shape-checked, not merely presence-checked: the
      // only allowed source of the confirm key is the single value returned by
      // confirmKeystroke(props.confirmKey). A ternary, nullish fallback or a
      // second bind around props.confirmKey would reopen a global Enter
      // approval while still calling the helper somewhere in the function.
      const confirmBody = confirm.slice(confirm.indexOf("export function InlineConfirm"));
      const confirmCode = confirmBody.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
      if (!/const\s+key\s*=\s*confirmKeystroke\(\s*props\.confirmKey\s*\);/.test(confirmCode)) {
        problems.push("InlineConfirm must bind only the key returned by confirmKeystroke(props.confirmKey) (const key = confirmKeystroke(props.confirmKey);)");
      }
      const confirmKeyReads = (confirmCode.match(/props\.confirmKey/g) ?? []).length;
      if (confirmKeyReads !== 1) {
        problems.push(`InlineConfirm must read props.confirmKey only in confirmKeystroke(props.confirmKey) (got ${confirmKeyReads} reads)`);
      }
      const allBinds = (confirmCode.match(/keymap\.bind\(/g) ?? []).length;
      const bindKeys = [...confirmCode.matchAll(/keymap\.bind\(\s*([A-Za-z_$][\w$]*|["'][^"']*["'])\s*,/g)].map((m) => m[1]);
      if (allBinds !== bindKeys.length) {
        problems.push("InlineConfirm keymap.bind() keys must be the confirm key, Escape, Tab and Shift+Tab; no expression or other literal approve key");
      }
      const allowedBindKeys = new Set(["key", "esc", '"tab"', "'tab'", '"shift+tab"', "'shift+tab'"]);
      for (const bindKey of bindKeys) {
        if (!allowedBindKeys.has(bindKey)) {
          problems.push(`InlineConfirm must not bind ${bindKey} as a confirm shortcut`);
        }
      }
      if (bindKeys.filter((bindKey) => bindKey === "key").length !== 1 || !/keymap\.bind\(\s*key\s*,\s*\(\)\s*=>\s*finish\("confirm"\)\s*\)/.test(confirmCode)) {
        problems.push('InlineConfirm must bind exactly one confirm shortcut: keymap.bind(key, () => finish("confirm"))');
      }
      if (bindKeys.includes("esc") && !/keymap\.bind\(\s*esc\s*,\s*\(\)\s*=>\s*finish\("escape"\)\s*\)/.test(confirmCode)) {
        problems.push('InlineConfirm Escape binding must stay keymap.bind(esc, () => finish("escape"))');
      }
      for (const tabKey of ['"tab"', "'tab'", '"shift+tab"', "'shift+tab'"]) {
        if (!bindKeys.includes(tabKey)) continue;
        const escaped = tabKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (!new RegExp(`keymap\\.bind\\(\\s*${escaped}\\s*,\\s*trapTab\\s*\\)`).test(confirmCode)) {
          problems.push(`InlineConfirm ${tabKey} binding must stay keymap.bind(${tabKey}, trapTab)`);
        }
      }
      const intervals = (confirm.match(/setInterval\(/g) ?? []).length;
      if (intervals !== 1) problems.push(`InlineConfirm must drive the countdown with exactly one clock (got ${intervals})`);
      const tick = block(confirm, "setInterval(", "}, 100)");
      if (!/finish\("timeout"\)/.test(confirm)) problems.push("InlineConfirm countdown must resolve as timeout");
      if (!/if \(finished !== null\) return;/.test(confirm) || !/if \(finished !== null\)/.test(tick)) {
        problems.push("InlineConfirm timeout tick and callbacks must be idempotent (finished guard)");
      }
      if (!/initialFocusApplied/.test(confirm)) problems.push("InlineConfirm initial focus must run once per mount (initialFocusApplied guard)");
      if (!/cardFocused/.test(confirm) || !/onFocusOut=/.test(confirm) || !/onFocusIn=/.test(confirm)) {
        problems.push("InlineConfirm must track focus inside the card (onFocusIn/onFocusOut) for the Tab trap");
      }
      if ((confirm.match(/disabled=\{resolved\(\) !== null\}/g) ?? []).length < 2) {
        problems.push("InlineConfirm must disable both buttons after it resolves");
      }
      if (/reduceMotion\(|lessMotion\(/.test(confirm)) {
        problems.push("InlineConfirm must keep its safety countdown running under reduced motion");
      }
      if (!/const CONFIRM_BAR_ALPHA = 1;/.test(hud)) {
        problems.push("InlineConfirm countdown bar must set CONFIRM_BAR_ALPHA = 1");
      }
      if (!/const barInk = \(\) => toneInk\("warning"\);/.test(hud)) {
        problems.push('InlineConfirm countdown track/fill must use toneInk("warning")');
      }
      if (!/color-mix\(in oklab, \$\{barInk\(\)\} 15%, transparent\)/.test(hud)) {
        problems.push("InlineConfirm countdown track must be 15% warning ink");
      }
      if (!/backgroundColor: barInk\(\),\s*\n\s*opacity: CONFIRM_BAR_ALPHA,/.test(hud)) {
        problems.push("InlineConfirm countdown fill must use barInk() at CONFIRM_BAR_ALPHA");
      }
      if (/backgroundColor: barColor\(\),\s*\n\s*opacity: 0\.9,/.test(hud)) {
        problems.push("InlineConfirm countdown fill must not stay raw status-interrupted at opacity 0.9");
      }
      // The helper itself is shape-checked: a special case inside
      // confirmKeystroke (`if (confirmKey === "space") return confirmKey;`)
      // would bypass the guard while leaving the bind site intact, so the
      // helper may only run the guard, normalise, validate and return `raw`.
      const keystrokeHelper = block(hud, "function confirmKeystroke", "\n}");
      if (!keystrokeHelper) problems.push("src/sg/kit/hud.tsx: confirmKeystroke is missing");
      else {
        const helperCode = keystrokeHelper.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
        const helperBody = helperCode.slice(helperCode.indexOf("{") + 1).trim();
        if (!helperBody.startsWith("if (isForbiddenConfirmKey(confirmKey)) return null;")) {
          problems.push("confirmKeystroke must start with the isForbiddenConfirmKey(confirmKey) guard");
        }
        const helperReturns = [...helperCode.matchAll(/return\s+([^;]+);/g)].map((m) => m[1].trim());
        if (helperReturns.length !== 3 || helperReturns[0] !== "null" || helperReturns[1] !== "null" || helperReturns[2] !== "raw") {
          problems.push(`confirmKeystroke must only return null (guard/validation) or raw; got ${helperReturns.join(" / ") || "no returns"}`);
        }
        if (!helperCode.includes("const raw = String(confirmKey).trim().toLowerCase();")) {
          problems.push("confirmKeystroke must normalise the key into raw (String(...).trim().toLowerCase())");
        }
        if (!helperCode.includes("if (!/^[a-z0-9+_-]+$/.test(raw)) return null;")) {
          problems.push("confirmKeystroke must reject non-plain keys with its regex check");
        }
        for (const key of ["enter", "return", "numpadenter", "space", "spacebar", "escape", "esc", "tab"]) {
          if (new RegExp(`["']${key}["']`, "i").test(helperCode)) {
            problems.push(`confirmKeystroke must not special-case the forbidden key ${key}`);
          }
        }
        if (/\b(?:enter|numpadenter|space|spacebar|escape|esc|tab)\b/i.test(helperCode)) {
          problems.push("confirmKeystroke must not branch on a forbidden approve key");
        }
      }
      const forbiddenHelper = block(hud, "export function isForbiddenConfirmKey", "\n}");
      if (!forbiddenHelper) problems.push("src/sg/kit/hud.tsx: isForbiddenConfirmKey is missing");
      else {
        const forbiddenCode = forbiddenHelper.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
        const forbiddenReturns = [...forbiddenCode.matchAll(/return\s+([^;]+);/g)].map((m) => m[1].trim());
        const forbiddenExpression = "FORBIDDEN_CONFIRM_KEYS.has(raw) || FORBIDDEN_CONFIRM_KEYS.has(plain)";
        if (forbiddenReturns.length !== 2 || forbiddenReturns[0] !== "true" || forbiddenReturns[1] !== forbiddenExpression) {
          problems.push("isForbiddenConfirmKey must only special-case an absent key (true), then check raw/plain in FORBIDDEN_CONFIRM_KEYS");
        }
        if (!forbiddenCode.includes('const plain = raw.split("+").pop() ?? raw;')) {
          problems.push("isForbiddenConfirmKey must also refuse a chord whose final key is forbidden");
        }
        for (const key of ["enter", "return", "numpadenter", "space", "spacebar", "escape", "esc", "tab"]) {
          if (new RegExp(`["']${key}["']`, "i").test(forbiddenCode)) {
            problems.push(`isForbiddenConfirmKey must not special-case the forbidden key ${key}`);
          }
        }
        if (/\b(?:enter|numpadenter|space|spacebar|escape|esc|tab)\b/i.test(forbiddenCode)) {
          problems.push("isForbiddenConfirmKey must not branch on a forbidden approve key");
        }
      }
    }
  }
  if (consumer) {
    if (/from "nsh\/i18n"/.test(consumer)) problems.push("src/sg/kit/consumer.tsx must not import nsh/i18n (copy is prop-driven)");
    const item = block(consumer, "export function Item(props: ItemProps)", "\nexport interface ItemGroupProps");
    if (!item) problems.push("src/sg/kit/consumer.tsx: Item is missing");
    else {
      if (!/role="button"/.test(item)) problems.push('Item must expose role="button"');
      if (!/corners\(R\.control\)/.test(item)) problems.push("Item must wear corners(R.control)");
      if (!/hovered\(\)/.test(item) || !/selected\(\)/.test(item)) problems.push("Item must use the shared hovered()/selected() materials");
      if (!/opacity: isDisabled\(\) \? 0\.55 : 1/.test(item)) problems.push("Item must dim once to 0.55 while disabled");
      if (!/motion\(MOTION\.base/.test(item)) problems.push("Item must carry motion(MOTION.base, …)");
    }
    const listbox = block(consumer, "export function Listbox(props: ListboxProps)", "\n// ---------------------------------------------------------------------------\n// Status");
    if (!listbox) problems.push("src/sg/kit/consumer.tsx: Listbox is missing");
    else {
      if (!/role="listbox"/.test(listbox)) problems.push('Listbox root must expose role="listbox"');
      if (!/role="option"/.test(listbox)) problems.push('Listbox rows must expose role="option"');
      if (!/keymap\.bind\("down"/.test(listbox) || !/keymap\.bind\("up"/.test(listbox)) problems.push("Listbox must bind ArrowDown/ArrowUp through keymap");
      if (!/keymap\.bind\("home"/.test(listbox) || !/keymap\.bind\("end"/.test(listbox)) problems.push("Listbox must bind Home/End through keymap");
      if (!/keymap\.bind\("enter"/.test(listbox) || !/keymap\.bind\("space"/.test(listbox)) problems.push("Listbox must bind Enter/Space through keymap");
      if (!/forFocus: true/.test(listbox)) problems.push("Listbox key bindings must use forFocus: true");
      if (!/enabledItems\(\)/.test(listbox)) problems.push("Listbox keyboard moves must skip disabled options (enabledItems)");
      if (!/selected\(\)/.test(listbox)) problems.push("Listbox active/chosen rows must wear selected()");
    }
    const status = block(consumer, "export function Status(props: StatusProps)", "\n// ---------------------------------------------------------------------------\n// PasswordInput");
    if (!status) problems.push("src/sg/kit/consumer.tsx: Status is missing");
    else {
      if (!/<Dot tone=\{tone\(\)\}/.test(status)) problems.push("Status must reuse the shared Dot component");
      if (!/role="status"/.test(status)) problems.push('Status must expose role="status"');
      if (!/accessibilityLiveRegion=\{busy\(\) \? "polite" : undefined\}/.test(status)) problems.push("Status busy tone must use a polite live region");
      if (/requestAnimationFrame\(|setInterval\(/.test(status)) problems.push("Status must not animate (no rAF/timer loop)");
    }
    const password = block(consumer, "export function PasswordInput(props: PasswordInputProps)", "\n// ---------------------------------------------------------------------------\n// PageHeader");
    if (!password) problems.push("src/sg/kit/consumer.tsx: PasswordInput is missing");
    else {
      if (!/masked=\{!revealed\(\)\}/.test(password)) problems.push("PasswordInput must pass masked={!revealed()} to Input");
      if (!/icon=\{revealed\(\) \? "eye-off" : "eye"\}/.test(password)) problems.push('PasswordInput toggle must swap eye/eye-off icons');
      if (!/Show password/.test(password) || !/Hide password/.test(password)) problems.push("PasswordInput must default to English Show/Hide password labels");
      if (!/selected=\{revealed\(\)\}/.test(password)) problems.push("PasswordInput toggle must report selected while revealed");
      if (!/<Input\b/.test(password)) problems.push("PasswordInput must be built on the kit Input");
    }
    const pageHeader = block(consumer, "export function PageHeader(props: PageHeaderProps)", "\n// ---------------------------------------------------------------------------\n// SearchField");
    if (!pageHeader) problems.push("src/sg/kit/consumer.tsx: PageHeader is missing");
    else {
      if (!/containerQuery\(\)/.test(pageHeader)) problems.push("PageHeader must measure its own width with containerQuery()");
      if (!/q\.narrow\(520\)/.test(pageHeader)) problems.push("PageHeader must stack below 520 pt (q.narrow(520))");
      if (!/onLayout=\{q\.onLayout\}/.test(pageHeader)) problems.push("PageHeader must attach q.onLayout to its root");
      if (!/role="header"/.test(pageHeader)) problems.push('PageHeader title must expose role="header"');
    }
    const searchField = block(consumer, "export function SearchField(props: SearchFieldProps)", "\n// End of file marker that never appears");
    if (!searchField) problems.push("src/sg/kit/consumer.tsx: SearchField is missing");
    else {
      if (!/<Input\b/.test(searchField)) problems.push("SearchField must be built on the kit Input");
      if (!/icon="search"/.test(searchField)) problems.push('SearchField must use the leading search icon');
      if (!/role=\{props\.role \?\? "search"\}/.test(searchField)) problems.push('SearchField must default role to "search"');
      if (!/const fieldLabel = \(\) => props\.accessibilityLabel\?\.trim\(\) \|\| props\.placeholder\?\.trim\(\) \|\| "Search"/.test(searchField) || !/accessibilityLabel=\{fieldLabel\(\)\}/.test(searchField)) problems.push('SearchField must name itself from accessibilityLabel, placeholder then "Search" (empty/whitespace falls through)');
      if (!/accessibilityState=\{isLoading\(\) \? \{ busy: true \} : undefined\}/.test(searchField)) problems.push("SearchField must report accessibilityState busy while loading");
      if (!/keymap\.bind\(\s*"escape"/.test(searchField) || !/forFocus: true/.test(searchField) || !/overFocused: true/.test(searchField)) problems.push("SearchField must bind Escape with forFocus and overFocused while focused");
      if (!/clearable\(\) && !isDisabled\(\) && query\(\)\.length > 0/.test(searchField)) problems.push("SearchField clear control must show only when clearable, enabled and non-empty");
      if (!/<IconButton\b/.test(searchField) || !/icon="x"/.test(searchField)) problems.push('SearchField clear control must be an IconButton with the x icon');
      if (!/Clear search/.test(searchField)) problems.push('SearchField must default the clear label to "Clear search"');
      if (!/<Spinner\b/.test(searchField) || !/Searching/.test(searchField)) problems.push('SearchField must show a Spinner with "Searching" while loading');
      if (/#[0-9a-f]{3,8}\b/i.test(searchField)) problems.push("SearchField must carry no literal hex colour");
    }
  }
  if (ai) {
    const group = block(ai, "export function InputGroup(props: InputGroupProps)", "\nexport interface InputGroupInputProps");
    if (!group) problems.push("src/sg/kit/ai.tsx: InputGroup is missing");
    else {
      if (!/props\.orientation \?\? "stacked"/.test(group)) problems.push('InputGroup orientation must default to "stacked"');
      if (!/flexDirection: "row", alignItems: "center", gap: 8, height: 36, paddingHorizontal: 11/.test(group)) problems.push("InputGroup inline frame must be one 36 pt row (gap 8, paddingHorizontal 11)");
      if (!/InputGroupContext\.Provider/.test(group)) problems.push("InputGroup must provide its orientation to parts through InputGroupContext");
      if (!/padding: 8, gap: 7/.test(group)) problems.push("InputGroup stacked frame must keep padding 8 and gap 7");
    }
    const surface = block(ai, "function InputSurface(props:", "\nexport type InputGroupAddonAlign");
    if (!surface) problems.push("src/sg/kit/ai.tsx: InputSurface is missing");
    else {
      if (!/inline\(\) === "inline"/.test(surface)) problems.push('InputSurface must branch on the inline orientation');
      if (!/height: 34/.test(surface) || !/fontSize: 14/.test(surface)) problems.push("InputGroup inner input in inline orientation must be 34 pt, 14 pt ink");
      if (!/fontSize: 13\.5/.test(surface)) problems.push("InputSurface must keep the stacked 13.5 pt ink");
    }
    const addon = block(ai, "export function InputGroupAddon(props: InputGroupAddonProps)", "\nexport interface InputGroupButtonProps");
    if (!addon) problems.push("src/sg/kit/ai.tsx: InputGroupAddon is missing");
    else {
      if (!/inlineSlot\(\)/.test(addon)) problems.push("InputGroupAddon must detect inline-start/inline-end slots in an inline group");
      if (!/flexShrink: 0/.test(addon)) problems.push("InputGroupAddon inline slots must not shrink (flexShrink: 0)");
      if (!/minHeight: 26/.test(addon)) problems.push("InputGroupAddon block slots must keep their 26 pt strip");
    }
    const heading = block(overlays, "export function MenuSectionHeading(props: MenuSectionHeadingProps)", "\n// Re-export the menu parts");
    if (!heading) problems.push("src/sg/kit/overlays.tsx: MenuSectionHeading is missing");
    else {
      if (!/color: token\("muted-foreground"\)/.test(heading)) problems.push('MenuSectionHeading must use token("muted-foreground")');
      if (!/role="header"/.test(heading)) problems.push('MenuSectionHeading must expose role="header"');
      if (!/fontSize: 10\.5/.test(heading) || !/letterSpacing: 0\.5/.test(heading)) problems.push("MenuSectionHeading must keep the 10.5 pt / 0.5 letterSpacing heading recipe");
    }
  }
  if (materials) {
    // HUD outer shadow layers must paint within HUD_SHADOW_MARGIN: parse the
    // layer tuples and the reach formula so a widened shadow fails the gate.
    const marginMatch = /export const HUD_SHADOW_MARGIN = (\d+);/.exec(materials);
    const extentMatch = /export const HUD_SHADOW_EXTENT = (\d+);/.exec(materials);
    const layerBlock = block(materials, "export const HUD_SHADOW_LAYERS", "] as const;");
    if (!marginMatch || !extentMatch || !layerBlock) {
      problems.push("src/sg/materials.ts: HUD_SHADOW_MARGIN/HUD_SHADOW_EXTENT/HUD_SHADOW_LAYERS are missing");
    } else {
      const margin = Number(marginMatch[1]);
      const extent = Number(extentMatch[1]);
      const layers = [...layerBlock.matchAll(/\{\s*x:\s*(-?[\d.]+),\s*y:\s*(-?[\d.]+),\s*blur:\s*([\d.]+),\s*spread:\s*(-?[\d.]+)\s*\}/g)].map((m) => ({
        x: Number(m[1]),
        y: Number(m[2]),
        blur: Number(m[3]),
        spread: Number(m[4]),
      }));
      if (layers.length === 0) problems.push("src/sg/materials.ts: HUD_SHADOW_LAYERS has no layers to measure");
      const reach = layers.reduce((max, l) => Math.max(max, 1.5 * l.blur + l.spread + Math.abs(l.x), 1.5 * l.blur + l.spread + Math.abs(l.y)), 0);
      if (Math.max(reach, extent) > margin) {
        problems.push(`src/sg/materials.ts: HUD 3σ shadow reach ${Math.max(reach, extent)} pt exceeds HUD_SHADOW_MARGIN ${margin} pt`);
      }
      if (!/export function shadowLayerReach\(/.test(materials) || !/1\.5 \* layer\.blur \+ layer\.spread \+ Math\.abs/.test(materials)) {
        problems.push("src/sg/materials.ts: shadowLayerReach must use 1.5*blur + spread + |offset| (3σ bound)");
      }
      if (!/3σ/.test(materials)) {
        problems.push("src/sg/materials.ts: HUD shadow docs must name the conservative 3σ Gaussian bound");
      }
    }
  }
  if (shellCore) {
    const caption = block(shellCore, "function CaptionButton(", "\n/** The three caption buttons' controls");
    if (!caption) problems.push("src/sg/shell-core.tsx: CaptionButton is missing");
    else {
      if (!/desktop=\{\{\s*windowControl:\s*props\.control\s*\}\}/.test(caption)) {
        problems.push("CaptionButton must mark desktop={{ windowControl: props.control }} so the system hit-tests and performs it");
      }
      if (/onPress|onClick/.test(caption)) {
        problems.push("CaptionButton must not handle presses itself (the native non-client path carries them out)");
      }
      if (!/token\("destructive"\)/.test(caption) || !/token\("primary-foreground"\)/.test(caption)) {
        problems.push("CaptionButton close hover must use token(\"destructive\") with a token(\"primary-foreground\") glyph");
      }
      if (!/const glyph = \(\) => \(close && over\(\) \? token\("primary-foreground"\) : token\("foreground"\)\);/.test(caption)) {
        problems.push("CaptionButton glyph must be foreground at rest and primary-foreground only while the close button is hovered (primary-foreground at rest fails contrast)");
      }
      if (!/onMouseEnter=\{\(\) => over\.set\(true\)\}/.test(caption) || !/onMouseLeave=\{\(\) => over\.set\(false\)\}/.test(caption)) {
        problems.push("CaptionButton must track hover (onMouseEnter/onMouseLeave) for the close glyph switch");
      }
      if (!/motion\(MOTION\.fast,\s*MOTION\.ease,\s*"background-color"\)/.test(caption)) {
        problems.push("CaptionButton hover must transition background-color with motion()");
      }
    }
    const controls = block(shellCore, "export function WindowCaptionControls(", "\n}\n");
    if (!controls) problems.push("src/sg/shell-core.tsx: WindowCaptionControls is missing");
    else {
      const kinds = [...controls.matchAll(/control="(minimize|maximize|close)"/g)].map((m) => m[1]);
      if (kinds.join(",") !== "minimize,maximize,close") {
        problems.push(`WindowCaptionControls must render minimize, maximize, close in Windows 11 order (got ${kinds.join(",") || "none"})`);
      }
      if (!/WINDOW_CAPTION_BUTTON/.test(shellCore.slice(shellCore.indexOf("function CaptionButton("), shellCore.indexOf("/** The three caption buttons' controls")))) {
        problems.push("CaptionButton must use WINDOW_CAPTION_BUTTON for its width");
      }
      if (!/maximized\(\)\s*\?\s*"copy"\s*:\s*"square"/.test(controls)) {
        problems.push("WindowCaptionControls must swap the maximize glyph to restore while maximized");
      }
      if (!/windowState\(\)\?\.mode\s*===\s*"maximized"/.test(controls)) {
        problems.push("WindowCaptionControls must read windowState().mode for the restore state");
      }
    }
  }
  if (windowSource) {
    const decision = block(windowSource, "export function appWindowControls(", "\n}\n");
    if (!decision) problems.push("src/sg/window.ts: appWindowControls is missing");
    else {
      if (!/opts\.os === "windows"/.test(decision) || !/opts\.desktop/.test(decision)) {
        problems.push("appWindowControls must gate the app-drawn captions on a Windows desktop");
      }
      if (!/opts\.nativeRight <= 0|nativeRight <= 0/.test(decision)) {
        problems.push("appWindowControls must draw captions only when the runtime reports no captions (nativeRight <= 0)");
      }
      if (!/!opts\.fullScreen/.test(decision)) problems.push("appWindowControls must not draw captions in full screen");
      if (!/shown \(\?\?|shown \?[^:]+:\s*nativeRight/.test(decision) && !/shown \? WINDOW_CAPTION_WIDTH : nativeRight/.test(decision)) {
        problems.push("appWindowControls must reserve WINDOW_CAPTION_WIDTH when shown and keep nativeRight otherwise");
      }
    }
    if (!/export const WINDOW_CAPTION_BUTTON = 46;/.test(windowSource) || !/export const WINDOW_CAPTION_WIDTH = WINDOW_CAPTION_BUTTON \* 3;/.test(windowSource)) {
      problems.push("src/sg/window.ts: WINDOW_CAPTION_BUTTON must be 46 and WINDOW_CAPTION_WIDTH 3 × 46");
    }
    {
      const inset = block(windowSource, "export function sheetWindowInset(", "\n}\n");
      if (!inset) problems.push("src/sg/window.ts: sheetWindowInset is missing");
      else {
        if (!/if \(!opts\.topEdge\) return \{ top: 0 \};/.test(inset)) {
          problems.push("sheetWindowInset must return 0 for a side or bottom panel (only top-edge panels clear the band)");
        }
        if (!/opts\.desktop \? windowBarHeight\(true, native, 0\) : 0/.test(inset)) {
          problems.push("sheetWindowInset must take the desktop band from windowBarHeight(true, …) and nothing off the desktops");
        }
        if (!/return \{ top: desktopBand \+ safe \}/.test(inset)) {
          problems.push("sheetWindowInset must add the safe-area top to the desktop band");
        }
        if (!/Number\.isFinite\(opts\.safeTop\)/.test(inset) || !/Number\.isFinite\(opts\.titleBarHeight\)/.test(inset)) {
          problems.push("sheetWindowInset must treat non-finite measurements as 0");
        }
      }
    }
  }
  if (shellCore) {
    const micaWindow = block(shellCore, "export function micaWindow(", "\n}\n");
    if (!micaWindow) problems.push("src/sg/shell-core.tsx: micaWindow is missing");
    else {
      if (!/return nativeGlass && /.test(micaWindow) || !/os === "windows"/.test(micaWindow) || !/\(windowBackdrop \?\? "blur"\) === "window"/.test(micaWindow)) {
        problems.push("micaWindow must require nativeGlass, a Windows OS and windowBackdrop \"window\" (default \"blur\")");
      }
    }
    const blur = functionDefinition(shellCore, "export function chromeWindowsBlur(");
    if (!blur) problems.push("src/sg/shell-core.tsx: chromeWindowsBlur is missing");
    else if (!/mica \? undefined : \{ backdrop: \{ material: "blur" \} \}/.test(blur)) {
      problems.push("chromeWindowsBlur must suppress the per-view Windows host blur on the Mica path");
    }
    const micaChrome = functionDefinition(shellCore, "export function micaChrome(");
    if (!micaChrome) problems.push("src/sg/shell-core.tsx: micaChrome is missing");
    else if (!/floating && micaWindow\(nativeGlass, windowBackdrop\)/.test(micaChrome)) {
      problems.push("micaChrome must be floating && micaWindow(nativeGlass, windowBackdrop)");
    }
    const stripCode = (source) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    const coreCode = stripCode(shellCore);
    const chromeBlur = functionDefinition(coreCode, "export function chromeWindowsBlur(");
    const coreWithoutChromeBlur = chromeBlur ? coreCode.replace(chromeBlur, "") : coreCode;
    if (WINDOWS_BLUR_LITERAL.test(coreWithoutChromeBlur)) {
      problems.push("shell-core must not hard-code a per-view Windows blur outside chromeWindowsBlur's own definition (use chromeWindowsBlur(mica()))");
    }
  }
  for (const [name, source] of [
    ["AppShell", shells.appShell],
    ["NativeShell", shells.nativeShell],
    ["UnifiedShell", shells.unifiedShell],
  ]) {
    if (!source) {
      problems.push(`${name} source is missing from the contract check`);
      continue;
    }
    if (!/micaWindow\(nativeGlass, props\.windowBackdrop\)/.test(source)) {
      problems.push(`${name} must derive its Mica decision from micaWindow(nativeGlass, props.windowBackdrop)`);
    }
    if (!/chromeWindowsBlur\(mica\(\)\)/.test(source)) {
      problems.push(`${name} must route its per-view Windows backdrop through chromeWindowsBlur(mica())`);
    }
    if (!/floatingWindowChrome\(\)/.test(source)) {
      problems.push(`${name} must paint the floatingWindowChrome() wash on its Mica navigation surfaces`);
    }
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    if (WINDOWS_BLUR_LITERAL.test(code)) {
      problems.push(`${name} must not hard-code a per-view Windows blur (use chromeWindowsBlur(mica()))`);
    }
    problems.push(...barHeightSnapshotProblems(name, code));
    if (name === "NativeShell") problems.push(...nativeBarStyleProblems(code));
    if (name === "UnifiedShell") problems.push(...unifiedBarStyleProblems(code));
  }
  if (kitLayout) {
    const code = kitLayout.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    problems.push(...barHeightSnapshotProblems("kit TitleBar", code));
  }
  // Rule (x) NavPage doc contract: the kit doc comment must state the official
  // nsh navigation back contract (`https://nsh.dev/docs/navigation/`):
  // popOnBack, onBackPress, onDismiss, popOnSwipe, the desktop header back
  // control calling `state.pop()`, and the system header back on iOS/Android.
  if (kitLayout) {
    const navDoc = /\/\*\*[\s\S]*?Official back contract[\s\S]*?\*\/\s*export function NavPage\(/.exec(kitLayout)?.[0] ?? "";
    if (!navDoc) {
      problems.push("NavPage doc comment must state the official back contract (popOnBack/onBackPress/onDismiss/popOnSwipe)");
    } else {
      for (const needle of ["popOnBack", "onBackPress", "onDismiss", "popOnSwipe", "state.pop()", "headerBackVisible", "headerBackTitle"]) {
        if (!navDoc.includes(needle)) problems.push(`NavPage doc contract must name ${needle}`);
      }
    }
  }
  // Rule (x) Preview NavStack specimen: no hand-rolled external Back button;
  // the NavPage header carries the back control calling state.pop() while a
  // page stands below, driven through the official props.
  if (navPageSpecimen) {
    const spec = stripComments(navPageSpecimen);
    if (/label=\{t\("catalog\.spec\.navStack\.back"\)\}/.test(spec)) {
      problems.push('Preview NavStack specimen must not draw the hand-rolled external Back button (only the header back control)');
    }
    if (!/popOnBack=\{!guarded\(\)\}/.test(spec)) {
      problems.push("Preview NavStack specimen must drive NavPage popOnBack={!guarded()}");
    }
    if (!/onBackPress=\{/.test(spec) || !/onDismiss=\{/.test(spec)) {
      problems.push("Preview NavStack specimen must report onBackPress and onDismiss from the NavPage");
    }
    if (!/<Button\b[^>]*icon="chevron-left"[^>]*onPress=\{\(\) => state\.pop\(\)\}/.test(spec) || !/testID="preview-navstack-back"/.test(spec)) {
      problems.push("Preview NavStack specimen header must draw the back control (icon chevron-left, testID preview-navstack-back, onPress state.pop())");
    }
    if (!/<If when=\{state\.routes\(\)\.length > 1\}>/.test(spec)) {
      problems.push("Preview NavStack specimen must show the header back control only while a page stands below (state.routes().length > 1)");
    }
    if (!/testID="preview-navstack-discard"[\s\S]{0,260}onPress=\{\(\) => state\.pop\(\)\}/.test(spec) && !/onPress=\{\(\) => state\.pop\(\)\}[\s\S]{0,260}testID="preview-navstack-discard"/.test(spec)) {
      problems.push("Preview NavStack specimen must provide an explicit Discard action calling state.pop() while guarded");
    }
    if (!/accessibilityLabel=\{t\("catalog\.spec\.navStack\.back"\)\}/.test(spec)) {
      problems.push("Preview NavStack specimen back control must carry the localized catalog.spec.navStack.back accessible label");
    }
    // Icon-only header control: the `<If when={state.routes().length > 1}>`
    // block draws the back control with `icon` + `accessibilityLabel` only.
    // Any standalone `label=` attribute inside that block (a labelled button,
    // even when added after `accessibilityLabel` or `onPress`) is rejected;
    // `accessibilityLabel=` is excluded because the character before
    // `label` is not a letter/underscore boundary.
    const headerBlock = /<If when=\{state\.routes\(\)\.length > 1\}>[\s\S]*?<\/If>/.exec(spec)?.[0] ?? "";
    if (!headerBlock) {
      problems.push("Preview NavStack specimen header back control must sit inside the <If when={state.routes().length > 1}> block");
    } else if (/(?<![A-Za-z_])label\s*=/.test(headerBlock)) {
      problems.push("Preview NavStack specimen back control must be the icon-only header control (icon chevron-left + accessibilityLabel), not a labelled button");
    }
  }
  // The demo root: the Windows window is the opaque framed Mica path
  // (`<Window id="main">` with `transparent={false}` + `backdrop="window"` on
  // a Windows desktop) while every other platform keeps the nsh.json
  // transparent launch defaults; closing that explicit window quits the app.
  if (appSource) {
    if (!/<Window\b[^>]*\bid="main"/.test(appSource)) {
      problems.push('App.tsx must mount the shells inside <Window id="main"> (explicit main window)');
    }
    if (!/transparent=\{windowsMica \? false : undefined\}/.test(appSource)) {
      problems.push("App.tsx must pass transparent={windowsMica ? false : undefined} to the main <Window>");
    }
    if (!/backdrop=\{windowsMica \? "window" : undefined\}/.test(appSource)) {
      problems.push('App.tsx must pass backdrop={windowsMica ? "window" : undefined} to the main <Window>');
    }
    if (!/const windowsMica = platform\.desktop && platform\.os === "windows" && platform\.idiom !== "terminal";/.test(appSource)) {
      problems.push("App.tsx: windowsMica must gate on a Windows desktop (not a terminal)");
    }
  }
  if (nshConfig) {
    let config = null;
    try {
      config = JSON.parse(nshConfig);
    } catch {
      problems.push("nsh.json must be valid JSON");
    }
    if (config) {
      if (config.capabilities?.windows !== true) {
        problems.push('nsh.json capabilities.windows must be true so the demo <Window id="main"> can open');
      }
      if (config.capabilities?.application !== true) {
        problems.push("nsh.json capabilities.application must be true so the app can quit when its last window closes");
      }
      if (config.application?.quitMode !== "lastWindowClosed") {
        problems.push('nsh.json application.quitMode must be "lastWindowClosed" so closing the explicit <Window> quits on macOS too');
      }
    }
  }
  // SmallWindow: the compact native-material layout.
  if (smallWindow) {
    const swCode = smallWindow.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    // No literal hex colours in the module (tokens only).
    if (/#[0-9a-f]{3,8}\b/i.test(swCode)) {
      problems.push("src/sg/small-window.tsx must not carry literal hex colours (use token()/color-mix)");
    }
    // The tier helper keeps the macOS 26 version gate and the Windows Mica flag.
    const tier = block(smallWindow, "export function smallWindowTier(", "\n}\n");
    if (!tier) problems.push("src/sg/small-window.tsx: smallWindowTier is missing");
    else {
      if (!/majorVersion\(host\.version\) >= 26/.test(tier)) {
        problems.push("smallWindowTier must gate macOS Liquid Glass on majorVersion >= 26");
      }
      if (!/opts\.windowBackdrop === "window" \? "windows-mica" : "windows-acrylic"/.test(tier)) {
        problems.push("smallWindowTier must pick windows-mica only when windowBackdrop is \"window\"");
      }
      if (!/nativeGlass === false \|\| host\.idiom === "terminal"/.test(tier)) {
        problems.push("smallWindowTier must force the opaque fallback for nativeGlass=false or a terminal");
      }
      if (!/if \(host\.os === "android"\) return "fallback";/.test(tier) || /\?\s*"android"|:\s*"android"|return "android"/.test(tier)) {
        problems.push("smallWindowTier must send Android to the opaque fallback at every API level (nsh#8715)");
      }
    }
    // Window host attributes: Acrylic frameless popover, Mica opaque window,
    // bottom controls: "app" everywhere.
    const winAttrs = block(smallWindow, "export function smallWindowWindow(", "\n}\n");
    if (!winAttrs) problems.push("src/sg/small-window.tsx: smallWindowWindow is missing");
    else {
      if (!/controls: "app"/.test(winAttrs) || !/variant === "bottom"/.test(winAttrs)) {
        problems.push("smallWindowWindow must set titleBar.controls: \"app\" for the bottom variant (no window controls at the top)");
      }
      if (!/transparent: true, backdrop: "popover", frame: "none"/.test(winAttrs)) {
        problems.push("smallWindowWindow must describe the Windows Acrylic path as transparent + backdrop \"popover\" + frame \"none\"");
      }
      if (!/transparent: false, backdrop: "window"/.test(winAttrs)) {
        problems.push("smallWindowWindow must describe the Windows Mica path as transparent: false + backdrop \"window\"");
      }
      if (!/style: "hidden", height: SMALL_WINDOW_TOP_BAND/.test(winAttrs)) {
        problems.push("smallWindowWindow must request the hidden 44 pt title bar");
      }
      if (/iosSheetChrome|webSimulatedClose/.test(smallWindow)) {
        problems.push("smallWindowWindow must return only real WindowAttributes fields (no iosSheetChrome/webSimulatedClose keys)");
      }
      if (!/if \(opts\.nativeGlass === false\)[\s\S]{0,120}return host\.os === "macos" \? \{ transparent: true, titleBar \} : \{ titleBar \}/.test(winAttrs)) {
        problems.push("smallWindowWindow must keep the native framed window when nativeGlass=false (macOS transparent hidden title bar, Windows framed)");
      }
    }
    // Band reserves: runtime titleBar().left/right consumed; Acrylic reserves
    // WINDOW_CAPTION_WIDTH; bottom hides every top control.
    const band = block(smallWindow, "export function smallWindowBand(", "\n}\n");
    if (!band) problems.push("src/sg/small-window.tsx: smallWindowBand is missing");
    else {
      if (!/appWindowControls\(\{ os: host\.os, desktop: host\.desktop, idiom: host\.idiom, nativeRight, fullScreen: opts\.fullScreen \}\)/.test(band)) {
        problems.push("smallWindowBand must derive the Windows caption decision from appWindowControls()");
      }
      if (!/Math\.max\(BAND_INSET, nativeLeft\)/.test(band)) {
        problems.push("smallWindowBand must consume titleBar().left for the macOS traffic-light reserve (never a hard-coded 80)");
      }
      if (!/caption\.shown\s*\?\s*caption\.right\s*\|\|\s*WINDOW_CAPTION_WIDTH/.test(band)) {
        problems.push("smallWindowBand must reserve WINDOW_CAPTION_WIDTH only on the app-drawn Windows path");
      }
      if (!/isBottom \|\| !nativeGlass/.test(band)) {
        problems.push("smallWindowBand must draw no caption controls for bottom or nativeGlass=false");
      }
    }
    // Render: no per-view Windows blur literal (the Acrylic path routes through
    // chromeWindowsBlur(false); Mica suppresses it); caption controls only when
    // the band says so; root uses corners(R.floating) and the face card concentric.
    if (/windows=\{\{\s*(?:\{\s*)?backdrop:\s*\{\s*material:\s*"blur"/.test(swCode)) {
      problems.push("src/sg/small-window.tsx must not hard-code a per-view Windows blur (use chromeWindowsBlur(false))");
    }
    if (!/chromeWindowsBlur\(false\)/.test(smallWindow)) {
      problems.push("src/sg/small-window.tsx must route its Windows Acrylic host blur through chromeWindowsBlur(false)");
    }
    if (!/<If when=\{band\(\)\.captionControls\}>[\s\S]*?<WindowCaptionControls\b/.test(smallWindow)) {
      problems.push("src/sg/small-window.tsx must render WindowCaptionControls only under band().captionControls");
    }
    if (!/<SmallWindow/.test(smallWindow) && !/export function SmallWindow\(/.test(smallWindow)) {
      problems.push("src/sg/small-window.tsx: SmallWindow is missing");
    }
    if (!/windowFrameStyle\(/.test(smallWindow) || !/smallWindowFrameSurface\(\)/.test(smallWindow)) {
      problems.push("SmallWindow root must compose smallWindowFrameSurface() from materials.ts");
    }
    if (!/smallWindowFaceSurface\(SMALL_WINDOW_FACE_INSET/.test(smallWindow)) {
      problems.push("SmallWindow face card must compose smallWindowFaceSurface(SMALL_WINDOW_FACE_INSET) from materials.ts");
    }
    // The moved surface recipes stay in materials.ts (tokens only, continuous
    // corners, concentric face radius) so small-window.tsx composes them.
    if (materials) {
      const frameSurface = block(materials, "export const smallWindowFrameSurface", "\n};\n");
      const faceSurface = block(materials, "export const smallWindowFaceSurface", "\n};\n");
      if (!frameSurface) problems.push("src/sg/materials.ts: smallWindowFrameSurface is missing");
      else {
        if (!/\.\.\.corners\(R\.floating\)/.test(frameSurface)) problems.push("smallWindowFrameSurface must use corners(R.floating) (18 pt continuous)");
        if (!/token\("glass-rim"\)/.test(frameSurface) || !/token\("popover-under"\)/.test(frameSurface)) problems.push("smallWindowFrameSurface must build the inset edge finish from tokens (glass-rim, popover-under)");
        if (/0 24px 60px/.test(frameSurface) || /0 0 0 1px \$\{token\("popover-edge"\)\}/.test(frameSurface) || /0 6px 16px/.test(frameSurface)) problems.push("smallWindowFrameSurface must be inset-only (no outer shadow/ring layers on the full-window root)");
      }
      if (!faceSurface) problems.push("src/sg/materials.ts: smallWindowFaceSurface is missing");
      else {
        if (!/concentric\(R\.floating, inset\)/.test(faceSurface)) problems.push("smallWindowFaceSurface must use concentric(R.floating, inset) (14 pt)");
        if (!/token\("background"\)/.test(faceSurface) || !/token\("glass-rim"\)/.test(faceSurface)) problems.push("smallWindowFaceSurface must build the lifted face from tokens (background, glass-rim)");
      }
    }
    // Material follows the AppShell floating canvas (FloatingChromeLayer):
    // macOS sidebar behindWindow on every version, no Liquid Glass tier, iOS
    // regular material + pane blur, Windows host blur via chromeWindowsBlur(false),
    // Mica shared 40% wash, web 78% wash + pane blur, Android/fallback opaque.
    if (!/material: "sidebar"/.test(smallWindow) || !/blending: "behindWindow"/.test(smallWindow)) {
      problems.push("SmallWindow must use the macOS sidebar behindWindow material (floating canvas reference)");
    }
    if (/underWindowBackground/.test(swCode) || /glassEffect: "regular"/.test(swCode.replace(/readonly glassEffect: "regular" \| undefined;/g, "")) || /glassTintColor/.test(swCode)) {
      problems.push("SmallWindow must not use the old underWindowBackground / glassEffect / glassTintColor material tiers");
    }
    if (!/tier === "mac26" \|\| tier === "macpre"\) host\.macos = \{ backdrop: \{ material: "sidebar", blending: "behindWindow" \} \}/.test(smallWindow)) {
      problems.push("SmallWindow must route both macOS tiers to the sidebar behindWindow host material");
    }
    if (!/backdropMaterial: "regular"/.test(smallWindow)) {
      problems.push("SmallWindow iOS tier must pair backdropMaterial: \"regular\" with the positive backdropFilter");
    }
    const materialFn = block(smallWindow, "export function smallWindowMaterial(", "\n}\n");
    if (!materialFn) problems.push("src/sg/small-window.tsx: smallWindowMaterial is missing");
    else {
      if (/tier === "android"/.test(materialFn) || /tier: "android"/.test(materialFn)) {
        problems.push("smallWindowMaterial must not keep an android tier (Android is blur-less in nsh 0.11.1, nsh#8715)");
      }
      if (!/glassEffect: undefined/.test(materialFn) || !/tintAlpha: 0/.test(materialFn)) {
        problems.push("smallWindowMaterial must keep the glassEffect/tint fields compatibly empty");
      }
      if (/\.usesGlassEffect:\s*true/.test(materialFn) || /glassEffect: "regular"/.test(materialFn)) {
        problems.push("smallWindowMaterial must not revive a glassEffect tier");
      }
      if (!/tier === "ios"[\s\S]{0,260}blur: BLUR\.pane/.test(materialFn)) {
        problems.push("smallWindowMaterial must give the iOS tier the positive BLUR.pane blur with no wash");
      }
      if (!/tier === "web"[\s\S]{0,260}washAlpha: 0\.78[\s\S]{0,260}blur: BLUR\.pane/.test(materialFn)) {
        problems.push("smallWindowMaterial web tier must use the shared 78% floatingChrome() wash and BLUR.pane");
      }
      if (/tier === "web"[\s\S]{0,260}washAlpha: dark/.test(materialFn)) {
        problems.push("smallWindowMaterial web tier must use the fixed 0.78 wash (no dark fork)");
      }
      if (!/tier === "windows-mica"[\s\S]{0,260}washAlpha: 0\.4/.test(materialFn)) {
        problems.push("smallWindowMaterial Windows Mica tier must use the shared 40% floatingWindowChrome() wash");
      }
      if (!/tier: "fallback", washAlpha: 1, tintAlpha: 0, glassEffect: undefined, blur: undefined, windowsBlur: false, opaque: true, blurRadius: 0, saturation: 100, usesGlassEffect: false/.test(materialFn)) {
        problems.push("smallWindowMaterial fallback (incl. Android) must be opaque background with no blur");
      }
    }
    if (!/titleBar\(\)/.test(smallWindow) || !/windowState\(\)/.test(smallWindow)) {
      problems.push("SmallWindow must read the runtime titleBar() and windowState() accessors");
    }
    if (!/smallWindowBand\(/.test(smallWindow) && !/smallWindowBand\(\{/.test(swCode)) {
      problems.push("SmallWindow render must derive its band reserves from smallWindowBand()");
    }
    // Root drag region: the whole non-interactive window surface drags; the
    // accessor keeps it reactive and the caption wrapper opts out so pressing
    // a windowControl never drags the window.
    if (!/const windowDrag = \(\): boolean => props\.windowDrag !== false;/.test(smallWindow)) {
      problems.push("SmallWindow must default windowDrag on through the reactive accessor (const windowDrag = (): boolean => props.windowDrag !== false)");
    }
    if (!/desktop=\{\{ windowDrag: windowDrag\(\) \}\}/.test(smallWindow)) {
      problems.push("SmallWindow must mark its root desktop={{ windowDrag: windowDrag() }} so the whole surface drags");
    }
    if ((swCode.match(/desktop=\{\{ windowDrag: windowDrag\(\) \}\}/g) ?? []).length < 2) {
      problems.push("SmallWindow must mark both the top/whole and bottom roots with desktop={{ windowDrag: windowDrag() }}");
    }
    if (!/testID="small-window-controls-wrap" desktop=\{\{ windowDrag: false \}\}/.test(smallWindow)) {
      problems.push("SmallWindow caption wrapper must exclude window drag (desktop={{ windowDrag: false }}) so windowControl buttons press instead of dragging");
    }
    if (/desktop=\{\{ windowDrag: true \}\}/.test(swCode)) {
      problems.push("SmallWindow must not mark only the band desktop={{ windowDrag: true }} (root owns the drag region)");
    }
    // The Preview specimen is in-app content: it must opt out of the window drag
    // and open its native window with transparent: true on the bottom variant.
    if (shellSpecimen) {
      if (!/windowDrag=\{false\}/.test(shellSpecimen)) {
        problems.push("Preview SmallWindow specimen must pass windowDrag={false} (it is in-app content, not a native window)");
      }
      if (!/nativeVariant === "bottom" \? \{ transparent: true \} : \{\}/.test(shellSpecimen)) {
        problems.push("Preview SmallWindow native window must pass transparent: true on the bottom variant (Window.open does not inherit nsh.json window options)");
      }
    }
  }
  // GradientText (nsh 0.11 backgroundClip "text"): a transparent, token-built
  // linear gradient clipped to the glyphs. The AI elements route their status
  // shimmer through it instead of a plain muted label.
  if (base) {
    const gradientStyle = block(base, "export function gradientTextStyle(", "\nexport ");
    if (!gradientStyle) problems.push("src/sg/kit/base.tsx: gradientTextStyle is missing");
    else {
      if (!/color:\s*"transparent"/.test(gradientStyle)) problems.push('GradientText must set color: "transparent" so the gradient is the ink');
      if (!/backgroundClip:\s*"text"/.test(gradientStyle)) problems.push('GradientText must clip the gradient to the glyphs (backgroundClip: "text")');
      if (!/linear-gradient\(\$\{angle\}deg/.test(gradientStyle)) problems.push("GradientText must build a linear-gradient from its angle");
    }
    const gradientStops = block(base, "function gradientTextStops(", "\n}");
    if (!gradientStops) problems.push("src/sg/kit/base.tsx: gradientTextStops is missing");
    else {
      if (!/toneInk\("brand"\)/.test(gradientStops) || !/toneInk\("signal"\)/.test(gradientStops)) {
        problems.push("GradientText brand/signal stops must use the readable toneInk mix");
      }
      if (!/token\("muted-foreground"\)\} 35%/.test(gradientStops) || !/token\("foreground"\)\} 50%/.test(gradientStops) || !/token\("muted-foreground"\)\} 65%/.test(gradientStops)) {
        problems.push("GradientText shimmer stops must keep upstream's 35/50/65 palette");
      }
    }
    if (/#[0-9a-f]{3,8}\b/i.test(gradientStyle + gradientStops)) problems.push("GradientText must carry no literal hex colour");
  }
  if (ai && !/<GradientText label=\{summary\(\)\} tone="shimmer"/.test(ai)) {
    problems.push('src/sg/kit/ai.tsx: the streaming Reasoning summary must be GradientText tone="shimmer"');
  }
  if (solid && !/<GradientText label=\{props\.label \?\? ""\} tone="shimmer"/.test(solid)) {
    problems.push('src/sg/kit/solid-ai.tsx: the TurnStatus label must be GradientText tone="shimmer"');
  }
  // AI a11y follow-up (issue #33): StepGroup and QuestionnaireChoice carry
  // clean accessible names, and ModelSelector/ComposerPick popups rove.
  if (solid) {
    const group = functionDefinition(solid, "export function StepGroup(props: StepGroupProps)");
    if (!group) problems.push("src/sg/kit/solid-ai.tsx: StepGroup is missing");
    else {
      if (!/accessibilityLabel=\{props\.accessibilityLabel \?\? summaryText\(\)\}/.test(group)) {
        problems.push("StepGroup disclosure must name itself from accessibilityLabel ?? the summary line (never the concatenated diff stats)");
      }
      if (!/const summaryText = \(\) =>/.test(group) || !/\{summaryText\(\)\}/.test(group)) {
        problems.push("StepGroup must derive the summary line once (summaryText) and render it");
      }
      if (!/accessibilityState=\{\{ expanded: open\(\) \}\}/.test(group)) {
        problems.push("StepGroup disclosure must keep accessibilityState expanded");
      }
    }
    const choice = functionDefinition(solid, "export function QuestionnaireChoice(props: QuestionnaireChoiceProps)");
    if (!choice) problems.push("src/sg/kit/solid-ai.tsx: QuestionnaireChoice is missing");
    else {
      if (!/accessibilityLabel=\{props\.accessibilityLabel \?\? \(typeof children\(\) === "string"/.test(choice)) {
        problems.push("QuestionnaireChoice must accept accessibilityLabel and keep string child names as the default");
      }
      if (!/accessibilityState=\{\{ checked: checked\(\), disabled: Boolean\(props\.disabled\) \}\}/.test(choice)) {
        problems.push("QuestionnaireChoice must keep checked/disabled accessibility state");
      }
    }
    const pick = functionDefinition(solid, "export function ComposerPick");
    if (!pick) problems.push("src/sg/kit/solid-ai.tsx: ComposerPick is missing");
    else {
      if (!/if \(!open\(\) \|\| \(!triggerFocused\(\) && !inside\(\)\)\) return;/.test(pick)) {
        problems.push("ComposerPick roving keymap must be gated on open() && (triggerFocused() || inside()) so arrows never leak to other focused surfaces");
      }
      for (const key of ["down", "up", "home", "end"]) {
        if (!new RegExp(`keymap\\.bind\\("${key}",(?:(?!keymap\\.bind)[^\\n])*?\\{ when: "always", forFocus: true \\}\\)`).test(pick)) {
          problems.push(`ComposerPick popup must bind Arrow ${key} roving through keymap with forFocus: true`);
        }
      }
      if (!/keymap\.bind\("enter", chooseActive, \{ when: "always", forFocus: true \}\)/.test(pick) || !/keymap\.bind\("space", chooseActive, \{ when: "always", forFocus: true \}\)/.test(pick)) {
        problems.push("ComposerPick popup must choose the roved option with Enter/Space");
      }
      if (!/focusable=\{!entry\.disabled\}/.test(pick)) problems.push("ComposerPick options must skip disabled rows in keyboard roving (focusable={!entry.disabled})");
    }
  }
  if (ai) {
    const model = functionDefinition(ai, "export function ModelSelector(props: ModelSelectorProps)");
    if (!model) problems.push("src/sg/kit/ai.tsx: ModelSelector is missing");
    else {
      if (!/if \(!open\(\) \|\| \(!triggerFocused\(\) && !inside\(\)\)\) return;/.test(model)) {
        problems.push("ModelSelector roving keymap must be gated on open() && (triggerFocused() || inside()) so arrows never leak to other focused surfaces");
      }
      for (const key of ["down", "up", "home", "end"]) {
        if (!new RegExp(`keymap\\.bind\\("${key}",(?:(?!keymap\\.bind)[^\\n])*?\\{ when: "always", forFocus: true \\}\\)`).test(model)) {
          problems.push(`ModelSelector popup must bind Arrow ${key} roving through keymap with forFocus: true`);
        }
      }
      if (!/keymap\.bind\("enter", chooseActive, \{ when: "always", forFocus: true \}\)/.test(model) || !/keymap\.bind\("space", chooseActive, \{ when: "always", forFocus: true \}\)/.test(model)) {
        problems.push("ModelSelector popup must choose the roved model with Enter/Space");
      }
      if (!/focusable=\{!entry\.disabled\}/.test(model)) problems.push("ModelSelector rows must skip disabled models in keyboard roving (focusable={!entry.disabled})");
      // Additive consumer-requested extensions on sg-v2.5.0 (feat-sg-model-selector-slots):
      // controlled open, popup slots and renderOption. The defaults stay.
      const modelProps = block(ai, "export interface ModelSelectorProps", "export function ModelSelector");
      if (!/open\?: boolean;/.test(modelProps) || !/onOpenChange\?: \(open: boolean\) => void;/.test(modelProps)) {
        problems.push("ModelSelectorProps must add the controlled open?: boolean and onOpenChange?: (open: boolean) => void props");
      }
      if (!/slots\?: ModelSelectorSlots;/.test(modelProps)) problems.push("ModelSelectorProps must add slots?: ModelSelectorSlots");
      if (!/renderOption\?: \(option: ModelOption, state: ModelSelectorOptionState\) => JSX\.Element;/.test(modelProps)) {
        problems.push("ModelSelectorProps must add renderOption?: (option: ModelOption, state: ModelSelectorOptionState) => JSX.Element");
      }
      const modelSlots = block(ai, "export interface ModelSelectorSlots", "export interface ModelSelectorOptionState");
      for (const field of ["header", "empty", "note", "footer"]) {
        if (!new RegExp(`${field}\\?: JSX\\.Element;`).test(modelSlots)) problems.push(`ModelSelectorSlots must declare ${field}?: JSX.Element`);
      }
      const optionState = block(ai, "export interface ModelSelectorOptionState", "export interface ModelSelectorProps");
      if (!/selected: \(\) => boolean;/.test(optionState) || !/active: \(\) => boolean;/.test(optionState)) {
        problems.push("ModelSelectorOptionState.selected/active must be reactive accessors (() => boolean), not stale booleans");
      }
      if (!/disabled: boolean;/.test(optionState)) problems.push("ModelSelectorOptionState must carry disabled: boolean");
      if (!/const internalOpen = signal\(false\);/.test(model) || !/const open = \(\) => props\.open \?\? internalOpen\(\);/.test(model)) {
        problems.push("ModelSelector must keep an internalOpen signal that follows props.open when controlled (const open = () => props.open ?? internalOpen())");
      }
      if (!/if \(props\.open === undefined\) internalOpen\.set\(next\);/.test(model) || !/props\.onOpenChange\?\.\(next\);/.test(model)) {
        problems.push("ModelSelector setOpen must write internalOpen only when uncontrolled and always report onOpenChange(next)");
      }
      if (!/onOpenChange=\{setOpen\}/.test(model)) problems.push("ModelSelector Popover must bind onOpenChange to the shared setOpen handler");
      if (!/setOpen\(false\)/.test(model)) problems.push("ModelSelector choose must close through setOpen(false) so controlled hosts hear onOpenChange(false)");
      if (!/const slots = \(\): ModelSelectorSlots => props\.slots \?\? \{\};/.test(model)) {
        problems.push("ModelSelector must define the slots accessor (const slots = (): ModelSelectorSlots => props.slots ?? {})");
      }
      for (const name of ["header", "empty", "note", "footer"]) {
        const slotVar = `${name}Slot`;
        if (!new RegExp(`const ${slotVar} = computed<JSX\\.Element \\| null>\\(\\(\\) => slots\\(\\)\\.${name} \\?\\? null\\);`).test(model)) {
          problems.push(`ModelSelector must read slots().${name} through ${slotVar} = computed(() => slots().${name} ?? null)`);
        }
      }
      if (!/headerSlot\(\)/.test(model) || !/noteSlot\(\)/.test(model) || !/footerSlot\(\)/.test(model)) {
        problems.push("ModelSelector must render headerSlot(), noteSlot() and footerSlot() inside the popup");
      }
      if (!/when=\{props\.models\.length === 0 && emptySlot\(\) !== null\}/.test(model)) {
        problems.push("ModelSelector must show the empty slot when the model registry is empty (props.models.length === 0)");
      }
      if (!/when=\{Boolean\(props\.renderOption\)\}/.test(model) || !/props\.renderOption \? props\.renderOption\(entry, optionState\)/.test(model)) {
        problems.push("ModelSelector rows must replace only the row content through renderOption(entry, optionState) inside an If when={Boolean(props.renderOption)}");
      }
      if (!/const optionState: ModelSelectorOptionState = \{\s*selected: chosen,\s*active: \(\) => active\(\) === entry\.id,\s*disabled: Boolean\(entry\.disabled\),?\s*\};/.test(model)) {
        problems.push("ModelSelector renderOption state must pass the reactive chosen accessor and active() reader for the row");
      }
      if (!/<ModelOptionContent option=\{entry\} selected=\{chosen\} \/>/.test(model)) {
        problems.push("ModelSelector must keep the default ModelOptionContent row content when renderOption is absent");
      }
      if (!/role="menuitem"/.test(model) || !/testID=\{props\.testID \? `\$\{props\.testID\}-model-\$\{entry\.id\}` : undefined\}/.test(model)) {
        problems.push("ModelSelector rows must keep role=menuitem and the -model-<id> testID under renderOption");
      }
      for (const [needle, label] of [
        ["maxWidth: props.compact ? 110 : 170", "compact trigger maxWidth 110/170"],
        ['?? "Model"', 'default "Model" label'],
        ['?? "Effort"', 'default "Effort" label'],
        ["popupStyle={{ width: 268 }}", "popup width 268"],
      ]) {
        if (!model.includes(needle)) problems.push(`ModelSelector defaults changed: ${label}`);
      }
      if (/#[0-9a-f]{3,8}\b/i.test(model)) problems.push("ModelSelector must carry no literal hex colour");
    }
  }
  // IME / CJK composition gating (rule (k)). Both composer inputs build a
  // compositionGate() and refuse submit while composition.blocked() holds.
  if (composition) {
    const gate = functionDefinition(composition, "export function compositionGate");
    if (!gate) problems.push("src/sg/kit/composition.ts: compositionGate is missing");
    else {
      if (!/const active = signal\(false\);/.test(gate)) problems.push("compositionGate must track composing in a signal");
      if (!/pendingEnd = true;/.test(gate) || !/pendingEnd = false;/.test(gate)) {
        problems.push("compositionGate must hold the submit gate for the turn a composition ends (pendingEnd)");
      }
      if (!/setTimeout\(\(\) => \{/.test(gate) || !/clearTimeout\(endTimer\)/.test(gate) || !/cleanup\(cancelEnd\)/.test(gate)) {
        problems.push("compositionGate must release the pending end on a timer and clean it up on unmount");
      }
      if (!/blocked: \(\) => active\(\) \|\| pendingEnd/.test(gate)) {
        problems.push("compositionGate.blocked must be composing OR the same-turn composition end");
      }
    }
    if (/#[0-9a-f]{3,8}\b/i.test(composition)) problems.push("src/sg/kit/composition.ts: no literal hex colour");
    if (/from "nsh\/i18n"/.test(composition)) problems.push("src/sg/kit/composition.ts: no i18n import (kit is prop-driven)");
  }
  if (solid) {
    const composer = functionDefinition(solid, "export function Composer(props: ComposerProps)");
    if (!composer) problems.push("src/sg/kit/solid-ai.tsx: Composer is missing");
    else {
      if (!/const composition = compositionGate\(/.test(composer)) {
        problems.push("Composer must build a compositionGate() for IME composition");
      }
      if (!/onCompositionChange=\{composition\.eventHandler\}/.test(composer)) {
        problems.push("Composer must wire the raw nsh/base onCompositionChange event into the gate");
      }
      if (!/const submit = \(\) => \{\s*if \(composition\.blocked\(\)\) return;/.test(composer)) {
        problems.push("Composer must refuse submit (inside submit()) while an IME composition is active or ending");
      }
    }
    const composerProps = block(solid, "export interface ComposerProps", "export function Composer");
    if (!composerProps || !/onCompositionChange\?: \(composing: boolean\) => void;/.test(composerProps)) {
      problems.push("ComposerProps must document the optional boolean onCompositionChange");
    }
  }
  if (ai) {
    const prompt = functionDefinition(ai, "export function PromptInput(props: PromptInputProps)");
    if (!prompt) problems.push("src/sg/kit/ai.tsx: PromptInput is missing");
    else {
      if (!/const composition = compositionGate\(/.test(prompt)) {
        problems.push("PromptInput must build a compositionGate() for IME composition");
      }
      if (!/onCompositionChange=\{composition\.handler\}/.test(prompt)) {
        problems.push("PromptInput must pass the gate's boolean handler to its InputGroupTextarea");
      }
      if (!/const submit = \(\) => \{\s*if \(composition\.blocked\(\)\) return;/.test(prompt)) {
        problems.push("PromptInput must refuse submit (inside submit()) while an IME composition is active or ending");
      }
      const surface = block(ai, "function InputSurface(props:", "\nexport type InputGroupAddonAlign");
      if (!/onCompositionChange=\{\(\{ composing \}\) => props\.onCompositionChange\?\.\(composing\)\}/.test(surface)) {
        problems.push("InputSurface must forward the boolean onCompositionChange to its nsh/base Input");
      }
      const textareaProps = block(ai, "export interface InputGroupTextareaProps", "export function InputGroupTextarea");
      if (!/onCompositionChange\?: \(composing: boolean\) => void;/.test(textareaProps)) {
        problems.push("InputGroupTextareaProps must document the optional boolean onCompositionChange");
      }
      const inputProps = block(ai, "export interface InputGroupInputProps", "export function InputGroupInput");
      if (!inputProps || !/onCompositionChange\?: \(composing: boolean\) => void;/.test(inputProps)) {
        problems.push("InputGroupInputProps must document the optional boolean onCompositionChange");
      }
      const inputGroupInput = functionDefinition(ai, "export function InputGroupInput");
      if (!inputGroupInput || !/onCompositionChange=\{props\.onCompositionChange\}/.test(inputGroupInput)) {
        problems.push("InputGroupInput must forward the boolean onCompositionChange to its InputSurface");
      }
      const inputGroupTextarea = functionDefinition(ai, "export function InputGroupTextarea");
      if (!inputGroupTextarea || !/onCompositionChange=\{props\.onCompositionChange\}/.test(inputGroupTextarea)) {
        problems.push("InputGroupTextarea must forward the boolean onCompositionChange to its InputSurface");
      }
    }
  }
  // Rule (n): the MessageScroller virtualized List body (feat-sg-message-scroller-list).
  if (ai) {
    if (/from "nsh\/i18n"/.test(ai)) problems.push("src/sg/kit/ai.tsx must not import nsh/i18n (the kit is prop-driven)");
    const scrollerFacts = block(ai, "export interface MessageScrollerScrollFacts", "interface ScrollerValue");
    if (!scrollerFacts || !/offsetY: number;/.test(scrollerFacts) || !/viewportHeight: number;/.test(scrollerFacts) || !/contentHeight: number;/.test(scrollerFacts)) {
      problems.push("MessageScrollerScrollFacts must carry offsetY, viewportHeight and contentHeight");
    }
    const scrollerProps = block(ai, "export interface MessageScrollerProps", "export function MessageScroller");
    if (!scrollerProps) {
      problems.push("src/sg/kit/ai.tsx: MessageScrollerProps is missing");
    } else {
      for (const [needle, label] of [
        ["items?: readonly T[];", "items"],
        ["renderItem?: (item: () => T, index: () => number) => JSX.Element;", "renderItem"],
        ["keyExtractor?: (item: T, index: number) => string;", "keyExtractor"],
        ["estimatedItemSize?: number;", "estimatedItemSize"],
        ["contentStyle?: ListContentStyle;", "contentStyle"],
        ["header?: JSX.Element;", "header"],
        ["footer?: JSX.Element;", "footer"],
        ["empty?: JSX.Element;", "empty"],
        ["accessibilityLabel?: string;", "accessibilityLabel"],
        ["onAtEndChange?: (atEnd: boolean) => void;", "onAtEndChange"],
        ["onScroll?: (facts: MessageScrollerScrollFacts) => void;", "onScroll"],
        ["onViewableItemsChange?: (info: { viewableItems: ViewToken<T>[]; changed: ViewToken<T>[] }) => void;", "onViewableItemsChange"],
        ["onLoadMore?: () => void;", "onLoadMore"],
        ["onLoadMoreAtStart?: () => void;", "onLoadMoreAtStart"],
      ]) {
        if (!scrollerProps.includes(needle)) problems.push(`MessageScrollerProps must declare the additive virtualized-body prop ${label}`);
      }
    }
    const scroller = functionDefinition(ai, "export function MessageScroller<T = unknown>");
    if (!scroller) {
      problems.push("src/sg/kit/ai.tsx: MessageScroller is missing");
    } else {
      if (!/<If when=\{props\.items !== undefined\}>/.test(scroller) || !/<MessageScrollerList\b/.test(scroller)) {
        problems.push("MessageScroller must render the MessageScrollerList body only when items is provided (<If when={props.items !== undefined}>)");
      }
      if (!/<MessageScrollerList[^>]*items=\{props\.items \?\? \[\]\}/.test(scroller)) {
        problems.push("MessageScroller must pass the items list (defaulting to []) into MessageScrollerList");
      }
      if (/<Scroll\b/.test(scroller)) {
        problems.push("MessageScroller must not mount a raw Scroll itself; the raw viewport lives in MessageScrollerViewport and the virtualized body in MessageScrollerList");
      }
      if (!/effect\(\(\) => \{\s*reportAtEnd\(atEnd\(\)\);\s*\}\);/.test(scroller)) {
        problems.push("MessageScroller must report the initial follow state once to onAtEndChange (effect(() => reportAtEnd(atEnd())))");
      }
      if (!/if \(reportedAtEnd === next\) return;/.test(scroller) || !/props\.onAtEndChange\?\.\(next\);/.test(scroller)) {
        problems.push("MessageScroller must dedupe onAtEndChange transitions (reportedAtEnd) and call props.onAtEndChange(next)");
      }
      if (!/if \(target\) target\.scrollToEnd\(\{ animated: false \}\);/.test(scroller)) {
        problems.push("MessageScroller followToEnd must scroll the List body through ListRef.scrollToEnd({ animated: false })");
      }
      if (!/else viewport\(\)\?\.scrollTo\(\{ y: 1_000_000, animated: false \}\);/.test(scroller)) {
        problems.push("MessageScroller followToEnd must keep the raw viewport fallback scrollTo({ y: 1_000_000, animated: false })");
      }
      if (!/if \(target\) target\.scrollToEnd\(\{ animated: !reduceMotion\(\) \}\);/.test(scroller)) {
        problems.push("MessageScroller jumpToLatest must jump the List body through ListRef.scrollToEnd({ animated: !reduceMotion() })");
      }
      if (!/else viewport\(\)\?\.scrollTo\(\{ y: 1_000_000, animated: true \}\);/.test(scroller)) {
        problems.push("MessageScroller jumpToLatest must keep the raw viewport fallback scrollTo({ y: 1_000_000, animated: true })");
      }
      if (!/reportScroll: \(facts\) => props\.onScroll\?\.\(facts\)/.test(scroller)) {
        problems.push("MessageScroller must wire reportScroll to the additive onScroll(facts) callback");
      }
      if (/#[0-9a-f]{3,8}\b/i.test(scroller + scrollerProps + scrollerFacts)) {
        problems.push("MessageScroller must carry no literal hex colour");
      }
    }
    const listBody = functionDefinition(ai, "function MessageScrollerList<T = unknown>");
    if (!listBody) {
      problems.push("src/sg/kit/ai.tsx: MessageScrollerList is missing");
    } else {
      if (!/<List\b/.test(listBody)) problems.push("MessageScrollerList must render the nsh recycling List");
      if (!/role="region"/.test(listBody)) problems.push('MessageScrollerList must put role="region" on the List landmark');
      if (!/accessibilityLabel=\{props\.accessibilityLabel \?\? "Conversation"\}/.test(listBody)) {
        problems.push('MessageScrollerList must name itself from accessibilityLabel ?? "Conversation"');
      }
      if (!/initialScrollAtEnd/.test(listBody)) problems.push("MessageScrollerList must open at the end (initialScrollAtEnd)");
      if (!/alignment="bottom"/.test(listBody)) problems.push('MessageScrollerList must use alignment="bottom" (reading order chat)');
      if (!/maintainVisibleContentPosition=\{\{ autoscrollToBottomThreshold: threshold\(\) \}\}/.test(listBody)) {
        problems.push("MessageScrollerList must auto-follow only near the bottom (maintainVisibleContentPosition autoscrollToBottomThreshold at the follow threshold)");
      }
      if (!/onScroll=\{onScroll\}/.test(listBody) || !/onContentSizeChange=\{onContentSize\}/.test(listBody)) {
        problems.push("MessageScrollerList must attach onScroll={onScroll} and onContentSizeChange={onContentSize}");
      }
      if (!/onViewableItemsChange=\{props\.onViewableItemsChange\}/.test(listBody)) {
        problems.push("MessageScrollerList must forward onViewableItemsChange to the List");
      }
      if (!/onLoadMoreAtStart=\{props\.onLoadMoreAtStart\}/.test(listBody)) {
        problems.push("MessageScrollerList must forward onLoadMoreAtStart to the List");
      }
      if (!/keyExtractor=\{props\.keyExtractor\}/.test(listBody)) {
        problems.push("MessageScrollerList must forward keyExtractor to the List");
      }
      if (!/estimatedItemSize=\{props\.estimatedItemSize \?\? 96\}/.test(listBody)) {
        problems.push("MessageScrollerList must default estimatedItemSize to 96");
      }
      if (!/contentStyle=\{props\.contentStyle \?\? \{ gap: 24 \}\}/.test(listBody)) {
        problems.push("MessageScrollerList must default contentStyle to { gap: 24 }");
      }
      if (!/onLoadMore=\{props\.onLoadMore\}/.test(listBody)) {
        problems.push("MessageScrollerList must forward onLoadMore to the List");
      }
      if (!/header=\{props\.header\}/.test(listBody) || !/footer=\{props\.footer\}/.test(listBody) || !/empty=\{props\.empty\}/.test(listBody)) {
        problems.push("MessageScrollerList must forward the header/footer/empty slots to the List");
      }
      if (!/ref=\{\(node\) => shared\?\.setList\(node\)\}/.test(listBody)) {
        problems.push("MessageScrollerList must hand its ListRef to the scroller through shared.setList (jump target)");
      }
      if (!/shared\.setAtEnd\(nearBottom\(event\.offset\.y, event\.size\.height, event\.contentSize\.height\)\);/.test(listBody)) {
        problems.push("MessageScrollerList must derive atEnd from List scroll facts: offsetY + viewportHeight >= contentHeight - threshold");
      }
      if (!/if \(height < lastContentHeight\)/.test(listBody) || !/shared\.setAtEnd\(nearBottom\(lastScroll\.offsetY, lastScroll\.viewportHeight, height\)\);/.test(listBody)) {
        problems.push("MessageScrollerList onContentSize must re-evaluate atEnd when content shrinks (height < lastContentHeight + nearBottom)");
      }
      if (!/reportScroll\(event\.offset\.y, event\.size\.height, event\.contentSize\.height\);/.test(listBody)) {
        problems.push("MessageScrollerList onScroll must report the scroll facts through shared.reportScroll");
      }
      if (/#[0-9a-f]{3,8}\b/i.test(listBody)) problems.push("MessageScrollerList must carry no literal hex colour");
    }
    const rawViewport = functionDefinition(ai, "export function MessageScrollerViewport");
    if (!rawViewport) {
      problems.push("src/sg/kit/ai.tsx: MessageScrollerViewport is missing");
    } else {
      if (!/<Scroll\b/.test(rawViewport)) problems.push("MessageScrollerViewport must keep its raw Scroll composition");
      if (!/ref=\{\(node\) => shared\?\.setViewport\(node\)\}/.test(rawViewport)) {
        problems.push("MessageScrollerViewport must keep the ScrollRef wiring through shared.setViewport");
      }
      if (!/shared\.setAtEnd\(event\.offset\.y \+ event\.size\.height >= event\.contentSize\.height - \(props\.threshold \?\? shared\.threshold\(\) \?\? 32\)\);/.test(rawViewport)) {
        problems.push("MessageScrollerViewport must keep its scroll-derived atEnd rule (threshold ?? shared.threshold() ?? 32)");
      }
      if (!/shared\.reportScroll\(\{ offsetY: event\.offset\.y, viewportHeight: event\.size\.height, contentHeight: event\.contentSize\.height \}\);/.test(rawViewport)) {
        problems.push("MessageScrollerViewport must report scroll facts through shared.reportScroll too");
      }
      if (/#[0-9a-f]{3,8}\b/i.test(rawViewport)) problems.push("MessageScrollerViewport must carry no literal hex colour");
    }
    const chat = functionDefinition(ai, "export function Chat(props: ChatProps)");
    if (!chat) {
      problems.push("src/sg/kit/ai.tsx: Chat is missing");
    } else {
      if (!/<MessageScroller style=\{\{ flex: 1 \}\}>/.test(chat) || !/<MessageScrollerViewport\b/.test(chat) || !/<MessageScrollerButton\b/.test(chat)) {
        problems.push("Chat must keep the raw MessageScroller viewport composition (MessageScroller + Viewport + Button)");
      }
      if (/\bitems=\{/.test(chat)) {
        problems.push("Chat stays on the raw viewport; the MessageScroller List body is additive and Chat forwards no items");
      }
    }
    // Rule (u): BubbleReactions stays in flow (fix-sg-bubble-reactions).
    const reactions = functionDefinition(ai, "export function BubbleReactions(props: BubbleReactionsProps)");
    if (!reactions) {
      problems.push("src/sg/kit/ai.tsx: BubbleReactions is missing");
    } else {
      if (/position:\s*["']absolute["']/.test(reactions)) {
        problems.push("BubbleReactions must stay in flow inside the Bubble column (no position: absolute overlay)");
      }
      if (/transform:\s*(?:\[\s*\{\s*translateY|["'`])|translate:/i.test(reactions)) {
        problems.push("BubbleReactions must not translate its row over the bubble edge or a sibling");
      }
      if (/\b(?:top|bottom|left|right):\s*(?:0|\d)/.test(reactions)) {
        problems.push("BubbleReactions must not pin its row with top/bottom/left/right offsets (in flow)");
      }
      if (/\bzIndex:/.test(reactions)) {
        problems.push("BubbleReactions must not float above siblings with zIndex (in flow)");
      }
      if (!/padding: 2,/.test(reactions) || !/width: "fit-content",/.test(reactions) || !/maxWidth: "100%",/.test(reactions)) {
        problems.push("BubbleReactions outer pane must be a fit-content row with 2 pt padding (single flat pane, no nested double padding)");
      }
      if (!/flexWrap: "wrap"/.test(reactions)) {
        problems.push("BubbleReactions row must wrap its pills inside the clamped pane (flexWrap: wrap)");
      }
      if (!/gap: 4,/.test(reactions)) problems.push("BubbleReactions row keeps gap 4 between pills");
      if (!/\.\.\.corners\(R\.pill\)/.test(reactions)) problems.push("BubbleReactions must use continuous pill corners (corners(R.pill))");
      if (!/(?:backgroundColor: token\("popover"\)[\s\S]{0,80}backdropFilter: BLUR\.pane|\.\.\.surfaceStyle\(token\("popover"\), BLUR\.pane\))/.test(reactions)) {
        problems.push("BubbleReactions outer pane must paint the popover glass fill + BLUR.pane (or the blur-gated surfaceStyle)");
      }
      if (!/inset 0 1px 0 \$\{token\("glass-rim"\)\}[\s\S]{0,40}popover-under[\s\S]{0,120}popover-edge[\s\S]{0,80}glass-contact"\)\}`/.test(reactions)) {
        problems.push("BubbleReactions outer pane must keep the flat Solid Glass edge recipe (no floating drop shade that clips)");
      }
      if (/0 24px 60px|0 6px 16px|glass-lift/.test(reactions)) {
        problems.push("BubbleReactions outer pane must not use the floating popover drop shade/gas lift (flat edge only)");
      }
      if (!/motion\(MOTION\.base, MOTION\.ease, "backgroundColor, boxShadow"\)/.test(reactions)) {
        problems.push("BubbleReactions outer pane keeps the shared MOTION transition");
      }
      if (!/minHeight: 28,/.test(reactions) || !/paddingHorizontal: 8,/.test(reactions) || !/paddingVertical: 4,/.test(reactions)) {
        problems.push("BubbleReactions buttons own their padding (minHeight 28, paddingHorizontal 8, paddingVertical 4)");
      }
      if (!/maxWidth: "100%",/.test(reactions) || !/minWidth: 0,/.test(reactions) || !/flexShrink: 1,/.test(reactions)) {
        problems.push("BubbleReactions buttons must shrink inside the pane (maxWidth 100%, minWidth 0, flexShrink 1)");
      }
      if (!/fontSize: 13, lineHeight: 18, color: token\("foreground"\) \}\}>\{reaction\(\)\.label\}/.test(reactions)) {
        problems.push("BubbleReactions label must be 13 pt / lineHeight 18 (readable, no 14 pt in flat 2 pt padding)");
      }
      if (!/fontSize: 13, lineHeight: 18, fontVariant: \["tabular-nums"\], color: token\("muted-foreground"\)/.test(reactions)) {
        problems.push("BubbleReactions count must stay 13 pt tabular muted-foreground");
      }
      if (!/reaction\(\)\.active \? selected\(\) : \{\}/.test(reactions)) {
        problems.push("BubbleReactions active state must wear the shared selected() pane (no second ring/contact shadow)");
      }
      if (!/hoverStyle=\{hovered\(\)\}/.test(reactions) || !/activeStyle=\{\{ opacity: 0\.72 \}\}/.test(reactions) || !/focusVisibleStyle=\{focusRing\(\)\}/.test(reactions)) {
        problems.push("BubbleReactions keeps hover, press (0.72) and the focus ring");
      }
      if (!/role="button"/.test(reactions) || !/accessibilityLabel=\{`\$\{reaction\(\)\.label\}\$\{reaction\(\)\.count !== undefined \? `, \$\{reaction\(\)\.count\}` : ""\}`\}/.test(reactions)) {
        problems.push('BubbleReactions buttons must stay role="button" with the "<label>, <count>" accessible name');
      }
      if (!/accessibilityState=\{\{ selected: Boolean\(reaction\(\)\.active\) \}\}/.test(reactions)) {
        problems.push("BubbleReactions must report accessibilityState selected from reaction.active");
      }
      if (!/onPress=\{\(\) => props\.onToggle\?\.\(reaction\(\)\.id\)\}/.test(reactions)) {
        problems.push("BubbleReactions must call onToggle(id) on press");
      }
      if (!/const align = \(\) => props\.align;/.test(reactions)) {
        problems.push("BubbleReactions alignment follows align only (const align = () => props.align)");
      }
      if (/side\(\)\s*(?:===|!==)|props\.side\s*\?\?\s*\(?\s*side\(\)/.test(reactions)) {
        problems.push("BubbleReactions must not default alignment from side (side only marks the edge)");
      }
      const reactionProps = block(ai, "export interface BubbleReactionsProps", "export function BubbleReactions");
      if (!/align\?: BubbleAlign;/.test(reactionProps) || !/side\?: BubbleReactionSide;/.test(reactionProps)) {
        problems.push("BubbleReactionsProps must keep side?: BubbleReactionSide and align?: BubbleAlign (API compatibility)");
      }
      if (!/const BubbleAlignContext = createContext<\(\) => BubbleAlign>\(\(\) => "start"\);/.test(ai)) {
        problems.push("Bubble must provide its align to BubbleContent through BubbleAlignContext");
      }
      const bubbleFn = functionDefinition(ai, "export function Bubble(props: BubbleProps)");
      if (!/<BubbleAlignContext\.Provider value=\{align\}>/.test(bubbleFn)) {
        problems.push("Bubble must wrap its column in BubbleAlignContext.Provider value={align}");
      }
      const contentFn = functionDefinition(ai, "export function BubbleContent(props: BubbleContentProps)");
      if (!/const parentAlign = BubbleAlignContext\(\);/ .test(contentFn) || !/const align = \(\) => props\.align \?\? parentAlign\(\);/.test(contentFn)) {
        problems.push("BubbleContent must default its align to the enclosing Bubble's align through BubbleAlignContext");
      }
      if (!/alignSelf: align\(\) === "end" \? "flex-end" : "flex-start"/.test(contentFn)) {
        problems.push("BubbleContent alignSelf must follow its resolved align (props.align or the Bubble's align)");
      }
      if (/#[0-9a-f]{3,8}\b/i.test(reactions)) problems.push("BubbleReactions must carry no literal hex colour");
    }
  }
  if (aiChatView) {
    // --- AI Chat View (src/sg/views/ai-chat/view.tsx) ---------------------
    const view = block(aiChatView, "function AIChatTranscriptDefault", "\n/** One row slot");
    if (!view) problems.push("src/sg/views/ai-chat/view.tsx: AIChatTranscriptDefault is missing");
    else {
      if (!/<List\b/.test(view)) problems.push("AIChatTranscriptDefault must render the nsh List (virtualized transcript)");
      if (!/keyExtractor=\{\(message\) => message\.id\}/.test(view)) problems.push("AIChatTranscriptDefault must key rows by message id (keyExtractor)");
      if (!/initialScrollAtEnd/.test(view)) problems.push("AIChatTranscriptDefault must open at the end (initialScrollAtEnd)");
      if (!/maintainVisibleContentPosition=\{\{ autoscrollToBottomThreshold: FOLLOW_THRESHOLD \}\}/.test(view)) {
        problems.push("AIChatTranscriptDefault must auto-follow only near the bottom (maintainVisibleContentPosition autoscrollToBottomThreshold)");
      }
      if (!/onViewableItemsChange=\{onViewable\}/.test(view)) problems.push("AIChatTranscriptDefault must report viewable items (onViewableItemsChange)");
      if (
        !/const onViewable = \(info: \{ viewableItems: ViewToken<AIChatMessage>\[\]/.test(aiChatView) ||
        !/const first = items\.reduce\(\(a, b\) => \(a\.index < b\.index \? a : b\)\);/.test(aiChatView) ||
        !/controller\(\)\.setAnchor\(atNewest \? null : first\.key\)/.test(aiChatView)
      ) {
        problems.push("AIChatTranscriptDefault must anchor by message id through controller.setAnchor (lowest-index viewable item, null at newest)");
      }
      if (/\bitems\[0\]\.key\b/.test(aiChatView)) {
        problems.push("AIChatTranscriptDefault must not take the first array item as the anchor (viewable items are not ordered; use the minimum index)");
      }
      if (!/onLoadMoreAtStart=\{loadOlder\}/.test(view)) problems.push("AIChatTranscriptDefault must load older history at the start (onLoadMoreAtStart)");
      if (!/ensureLoaded\("older"\)/.test(aiChatView)) problems.push("AIChatTranscriptDefault must call ensureLoaded(\"older\") on scroll/load-earlier");
      if (!/testID=\{`\$\{prefix\(\)\}-load-earlier`\}/.test(view)) problems.push("AIChatTranscriptDefault must keep the load-earlier testID at the start edge");
      if (!/loading=\{controller\(\)\.loading\(\) === "older"\}/.test(view)) problems.push("AIChatTranscriptDefault must bind load-earlier loading to loading() === \"older\"");
      if (!/AIChatLoadingSkeleton/.test(view)) problems.push("AIChatTranscriptDefault must show the static older-history skeleton while loading");
      if (!/scrollToEnd/.test(view)) problems.push("AIChatTranscriptDefault must offer jump-to-latest via ListRef.scrollToEnd");
      if (!/<List\b[^>]*\brole="region"/.test(view)) problems.push("AIChatTranscriptDefault must put the single role=region transcript landmark on the List element itself");
      // Shrinking content re-evaluates atEnd without waiting for a scroll event.
      if (!/onContentSizeChange=\{onContentSize\}/.test(view)) problems.push("AIChatTranscriptDefault must attach onContentSizeChange={onContentSize}");
      const contentSize = functionDefinition(aiChatView, "const onContentSize");
      if (!/height < lastContentHeight/.test(contentSize) || !/nearBottom\(lastScroll\.offsetY, lastScroll\.viewportHeight, height\)/.test(contentSize) || !/atEnd\.set\(near\)/.test(contentSize)) {
        problems.push("AIChatTranscriptDefault onContentSize must re-evaluate atEnd when content shrinks (lastScroll + nearBottom + atEnd.set)");
      }
    }
    // Part rows: keyed by kind + id, dispatching on the live part kind.
    const row = functionDefinition(aiChatView, "export function AIChatMessageRow");
    if (!row) problems.push("src/sg/views/ai-chat/view.tsx: AIChatMessageRow is missing");
    else {
      if (!row.includes("key={(part) => `${part.kind}:${part.id}`}")) {
        problems.push("AIChatMessageRow must key each part by `${part.kind}:${part.id}` so a recycled cell with a colliding id recreates on a kind change");
      }
      if (!row.includes("testID={`${props.prefix}-message-${message().id}`}")) {
        problems.push("AIChatMessageRow must derive its testID from the view prefix (`${prefix}-message-${id}`)");
      }
      if (!row.includes("testID={`${props.prefix}-streaming-${message().id}`}")) {
        problems.push("AIChatMessageRow must derive the streaming testID from the view prefix");
      }
    }
    const partDefault = functionDefinition(aiChatView, "function AIChatMessagePartDefault");
    if (!partDefault) problems.push("src/sg/views/ai-chat/view.tsx: AIChatMessagePartDefault is missing");
    else {
      if (/const kind = part\(\)\.kind;/.test(partDefault)) {
        problems.push("AIChatMessagePartDefault must not capture `const kind = part().kind` in the body; read the current kind at each branch test (recycled cells change part)");
      }
      if (!/const kind = \(\) => part\(\)\.kind;/.test(partDefault)) {
        problems.push("AIChatMessagePartDefault must dispatch on the live `kind = () => part().kind` accessor");
      }
      if (!/when=\{kind\(\) === "text"\}/.test(partDefault) || !/when=\{kind\(\) === "tool"\}/.test(partDefault) || !/when=\{kind\(\) === "approval"\}/.test(partDefault)) {
        problems.push("AIChatMessagePartDefault must test the branch kind through `<If when={kind() === \"...\"}>` (reactive branches, not if/early returns)");
      }
      if (/\bif \(kind ===/.test(partDefault)) {
        problems.push("AIChatMessagePartDefault must not branch with a captured kind if/return; use reactive If tests");
      }
      const prefixChecks = [
        "`${props.prefix}-tool-${part().id}`",
        "`${props.prefix}-approval-${part().id}`",
        "`${prefix()}-notice-${id()}`",
        "`${prefix()}-data-${id()}`",
      ];
      for (const check of prefixChecks) {
        if (!aiChatView.includes(check)) {
          problems.push(`AIChatView part testIDs must derive from the view prefix (missing ${check})`);
          break;
        }
      }
      const hardcodedTestID = /testID=\{`ai-chat-(?:message|tool|approval|notice|data|streaming|attachment)-/.test(aiChatView);
      if (hardcodedTestID) {
        problems.push("AIChatView must not hard-code row/part testIDs; derive them from the view testID prefix (default \"ai-chat\" literal, \"ai-chat-composer\"/\"ai-chat-error\" defaults are allowed)");
      }
    }
    const attachmentCard = functionDefinition(aiChatView, "export function AIChatAttachmentCard");
    if (!attachmentCard || !attachmentCard.includes("`${prefix()}-attachment-${attachment().id}`")) {
      problems.push("AIChatAttachmentCard must derive its testID from the view/label prefix");
    } else {
      // Default attachment thumbnails: the media square is the kit
      // AttachmentMedia in its image variant (so the uploading/processing
      // spinner still wins) with an nsh Image child in cover fit, and an
      // onError fallback that remembers the exact failed URI so the card
      // returns to the type icon instead of leaving a broken image box.
      if (!/<AttachmentMedia\b/.test(attachmentCard) || !/variant=\{thumbSrc\(\) !== null \? "image" : "icon"\}/.test(attachmentCard)) {
        problems.push("AIChatAttachmentCard must use the kit AttachmentMedia in its image variant only when a usable thumbnail URI exists (icon variant otherwise)");
      }
      if (!/state=\{attachmentStatus\(attachment\(\)\)\}/.test(attachmentCard)) {
        problems.push("AIChatAttachmentCard must bind AttachmentMedia state to the attachment status so the uploading/processing spinner wins over a thumbnail");
      }
      if (!/<Image\b/.test(attachmentCard) || !/src=\{src\(\) \?\? ""\}/.test(attachmentCard)) {
        problems.push("AIChatAttachmentCard must render the host URI through nsh Image (src from thumbSrc)");
      }
      if (!/style=\{\{ width: "100%", height: "100%", objectFit: "cover" \}\}/.test(attachmentCard)) {
        problems.push("AIChatAttachmentCard thumbnail Image must fill the media square with objectFit cover");
      }
      if (!/testID=\{`\$\{prefix\(\)\}-attachment-\$\{attachment\(\)\.id\}-thumb`\}/.test(attachmentCard)) {
        problems.push("AIChatAttachmentCard thumbnail Image must carry the prefixed <prefix>-attachment-<id>-thumb testID");
      }
      if (!/onThumbError\(src\(\) \?\? ""\)/.test(attachmentCard) || !/failedSrc\.set\(attempted\)/.test(attachmentCard) || !/failedSrc\(\) !== current/.test(attachmentCard)) {
        problems.push("AIChatAttachmentCard must fall back to the type icon on image onError (record the attempted src, retry when the URI changes)");
      }
      if (!/<Each of=\{\[thumbSrc\(\)\]\}>/.test(attachmentCard) || !/failedSrc\.set\(null\)/.test(attachmentCard)) {
        problems.push("AIChatAttachmentCard must key the thumbnail Image by its src (late onError must record the attempted URI) and clear a failed record when the URI changes (including back to an earlier one)");
      }
      if (/setInterval\(|requestAnimationFrame\(/.test(attachmentCard)) {
        problems.push("AIChatAttachmentCard must not start timers or animation loops for thumbnails");
      }
    }
    const thumbnailSource = functionDefinition(aiChatView, "export function attachmentThumbnailSource");
    if (!thumbnailSource) {
      problems.push("src/sg/views/ai-chat/view.tsx: attachmentThumbnailSource is missing");
    } else {
      if (!/status === "uploading" \|\| status === "processing"/.test(thumbnailSource) || !/return \{ kind: "spinner" \}/.test(thumbnailSource)) {
        problems.push("attachmentThumbnailSource must return the spinner for uploading/processing before considering any URI");
      }
      if (!/const thumbnail = \(attachment\.thumbnailUri \?\? ""\)\.trim\(\)/.test(thumbnailSource) || !/if \(thumbnail\) return \{ kind: "thumb", src: thumbnail \}/.test(thumbnailSource)) {
        problems.push("attachmentThumbnailSource must prefer a non-empty host thumbnailUri");
      }
      if (!/mime\.startsWith\("image\/"\)/.test(thumbnailSource) || !/if \(uri && mime\.startsWith\("image\/"\)\) return \{ kind: "thumb", src: uri \}/.test(thumbnailSource)) {
        problems.push("attachmentThumbnailSource must only fall back to uri when mimeType starts with image/ (never fetch a non-image URI into Image)");
      }
      if (!/return \{ kind: "icon" \}/.test(thumbnailSource)) {
        problems.push("attachmentThumbnailSource must fall back to the type icon when no usable thumbnail URI exists");
      }
    }
    const skeleton = functionDefinition(aiChatView, "function AIChatLoadingSkeleton");
    if (!skeleton) problems.push("src/sg/views/ai-chat/view.tsx: AIChatLoadingSkeleton is missing");
    else {
      if (/setInterval\(|requestAnimationFrame\(|animationName|animationDuration/.test(skeleton)) {
        problems.push("AIChatLoadingSkeleton must be static (no animation loop, reduced-motion safe)");
      }
      if (!/token\("hover-faint"\)/.test(skeleton) || !/\.\.\.corners\(/.test(skeleton)) {
        problems.push("AIChatLoadingSkeleton must use muted tokens and corners()");
      }
    }
    const status = block(aiChatView, "export function AIChatView(props: AIChatViewProps)", "\n/** Owned controller");
    if (!status) problems.push("src/sg/views/ai-chat/view.tsx: AIChatView is missing");
    else {
      if (!/role="status"/.test(status) || !/accessibilityLiveRegion="polite"/.test(status)) {
        problems.push("AIChatView status live region must stay role=status with accessibilityLiveRegion=polite");
      }
      if (!/<Text[^>]*>[\s\n]*\{aiChatStatusText\(controller\(\)!\.labels\(\), controller\(\)!\.status\(\), messages\(\)\.length\)\}[\s\n]*<\/Text>/.test(status)) {
        problems.push("AIChatView status live region must announce real changing words via aiChatStatusText");
      }
      if (/status=\$\{controller\(\)!\.status\(\)\}/.test(aiChatView)) {
        problems.push("AIChatView must not keep the old placeholder status=... node");
      }
      if (!/const prefix = \(\) => testID\(\) \?\? "ai-chat";/.test(status)) {
        problems.push("AIChatView testID prefix must default to \"ai-chat\" (row/part testIDs stay ai-chat-* by default)");
      }
      if (/role="region"/.test(status)) {
        problems.push("AIChatView wrapper must not repeat role=region with the transcript List label (duplicate landmark)");
      }
    }
    const statusRegion = block(aiChatView, "testID={`${prefix()}-status`}", "</View>");
    if (!statusRegion) problems.push("AIChatView status region node is missing");
    else {
      if (/opacity:\s*0\b/.test(statusRegion)) {
        problems.push("AIChatView status region must not use opacity: 0 (Apple platforms can drop it from the accessibility tree); render a real small visible status line");
      }
      if (/position:\s*"absolute"|width:\s*1\b|height:\s*1\b/.test(statusRegion)) {
        problems.push("AIChatView status region must be a real visible line, not a 1x1/absolutely positioned node");
      }
    }
    // Auto-load the newest page once for an empty paged window (out of the box).
    if (!/const autoLoadedControllers = new WeakSet<AIChatController>\(\);/.test(aiChatView)) {
      problems.push("AIChatView must track first-page auto-load per controller (WeakSet) so it runs once");
    }
    if (!/current\.autoLoadInitialPage\(\)/.test(aiChatView) || !/autoLoadedControllers\.add\(current\)/.test(aiChatView)) {
      problems.push("AIChatView must auto-load once the newest page when the window is empty and the transport has loadPage (via controller.autoLoadInitialPage)");
    }
    if (!/const slots = \(\): AIChatViewSlots => props\.slots \?\? \{\};/.test(aiChatView) || !/const headerSlot = computed<JSX\.Element \| null>\(\(\) => slots\(\)\.header \?\? null\);/.test(aiChatView)) {
      problems.push("AIChatView must define the slots accessor and read the header slot through headerSlot = computed(() => slots().header ?? null)");
    }
    const composerSlot = functionDefinition(aiChatView, "export function AIChatComposerSlot");
    if (!/const slots = \(\) => props\.slots\?\.\(\) \?\? \{\};/.test(composerSlot) || !/const composer = computed<JSX\.Element \| null>\(\(\) => slots\(\)\.composer \?\? null\);/.test(composerSlot)) {
      problems.push("AIChatComposerSlot must take slots as an accessor and read it through composer = computed(() => slots().composer ?? null)");
    }
    const errorSlot = functionDefinition(aiChatView, "export function AIChatErrorSlot");
    if (!/const slot = computed<JSX\.Element \| null>\(\(\) => props\.slot\?\.\(\) \?\? null\);/.test(errorSlot)) {
      problems.push("AIChatErrorSlot must read the slot through slot = computed(() => props.slot?.() ?? null) (props.slot as an accessor) so slot changes stay reactive");
    }
    const statusText = functionDefinition(aiChatView, "export function aiChatStatusText");
    if (!statusText) problems.push("src/sg/views/ai-chat/view.tsx: aiChatStatusText is missing");
    else if (!/labels\.statusStreaming/.test(statusText) || !/labels\.messageCount\(messageCount\)/.test(statusText)) {
      problems.push("aiChatStatusText must build words from labels.status* and labels.messageCount");
    }
    const tool = functionDefinition(aiChatView, "function AIChatToolDefault");
    if (!tool) problems.push("src/sg/views/ai-chat/view.tsx: AIChatToolDefault is missing");
    else {
      if (!/<Tool\b/.test(tool)) problems.push("AIChatToolDefault must use the controlled kit Tool");
      if (/<Each of=\{\[rowKey\(\)\]\}/.test(aiChatView)) problems.push("AIChatView must not keyed-remount the tool row (no Each of={[rowKey()]} hack)");
      if (!/status=\{part\(\)\.status\}/.test(tool)) problems.push("AIChatToolDefault must bind Tool status to the part (running -> done in place)");
    }
    const api = block(aiChatView, "export interface AIChatTranscriptApi", "export type AIChatRenderers");
    if (!api) problems.push("src/sg/views/ai-chat/view.tsx: AIChatTranscriptApi is missing");
    else {
      for (const field of ["messages:", "hasOlder:", "hasNewer:", "loading:", "ensureLoaded:", "setAnchor:", "renderMessage:", "labels:", "testID:"]) {
        if (!api.includes(field)) problems.push(`AIChatTranscriptApi must declare ${field.replace(":", "")}`);
      }
    }
    if (!/renderTranscript\?: \(api: AIChatTranscriptApi\) => JSX\.Element/.test(aiChatView)) {
      problems.push("AIChatViewProps must expose renderTranscript?: (api: AIChatTranscriptApi) => JSX.Element");
    }
    if (!/renderModelPicker\?: \(api: AIChatModelPickerApi\) => JSX\.Element/.test(aiChatView)) {
      problems.push("AIChatRenderers must expose renderModelPicker?: (api: AIChatModelPickerApi) => JSX.Element");
    }
    if (!/composer\?: JSX\.Element/.test(aiChatView)) {
      problems.push("AIChatViewSlots must expose the composer slot that replaces the default composer");
    }
    if (!/renderModelPicker: props\.renderModelPicker/.test(aiChatView)) {
      problems.push("renderersOf must forward renderModelPicker");
    }
    // Empty-state honesty: the specimen honours props.state === "empty" for
    // the empty window (not only the empty variant), and the manifest
    // declares the empty state for AIChatView.
    if (aiChatManifest) {
      const manifestEntry = block(aiChatManifest, 'id: "AIChatView"', "});");
      if (!manifestEntry) problems.push("src/preview/manifest.ts: AIChatView entry is missing");
      else if (!/states: \["default", "empty", "error"\]/.test(manifestEntry)) {
        problems.push("src/preview/manifest.ts: AIChatView must declare the empty state it shows");
      }
    }
    if (aiChatSpecimen) {
      if (!/const empty = variant === "empty" \|\| props\.state === "empty";/.test(aiChatSpecimen)) {
        problems.push("src/preview/specimens/ai.tsx: AIChatView specimen must treat variant === \"empty\" or state === \"empty\" as the empty window");
      }
      if (!/const failed = props\.state === "error";/.test(aiChatSpecimen) || /props\.state === "error" \|\| variant === "error"/.test(aiChatSpecimen)) {
        problems.push("src/preview/specimens/ai.tsx: AIChatView specimen must not keep a dead variant === \"error\" branch (only state === \"error\" fails)");
      }
      if (!/const initialMessages: AIChatMessage\[\] =\s*empty \|\|/.test(aiChatSpecimen)) {
        problems.push("src/preview/specimens/ai.tsx: AIChatView initialMessages must start from the shared `empty` flag so state=empty renders the empty state with no rows");
      }
      if (!/autoLoadInitialPage: variant === "paged" && !empty && !failed/.test(aiChatSpecimen)) {
        problems.push("src/preview/specimens/ai.tsx: AIChatView paged specimen must let the view auto-load the newest page (no manual ensureLoaded workaround)");
      }
      if (!/controller\.release\(\)/.test(aiChatSpecimen)) {
        problems.push("src/preview/specimens/ai.tsx: AIChatView specimen must release its controller on unmount");
      }
    }
    if (aiChatController) {
      const approvalPart = block(aiChatController, "export interface AIChatApprovalPart", "export interface AIChatDataPart");
      if (!/details\?: unknown;/.test(approvalPart)) {
        problems.push("src/sg/views/ai-chat/controller.ts: AIChatApprovalPart must carry the host protocol details?: unknown");
      }
      const approvalReq = block(aiChatController, "export interface AIChatApprovalRequest", "export type AIChatEvent");
      if (!/details\?: unknown;/.test(approvalReq)) {
        problems.push("src/sg/views/ai-chat/controller.ts: AIChatApprovalRequest must accept details?: unknown");
      }
      if (!/details: call\.details,/.test(aiChatController)) {
        problems.push("src/sg/views/ai-chat/controller.ts: requestApproval must copy call.details onto the approval part");
      }
      const model = block(aiChatController, "export interface AIChatModel", "export interface AIChatAttachment");
      if (!/data\?: unknown;/.test(model)) {
        problems.push("src/sg/views/ai-chat/controller.ts: AIChatModel must carry opaque host data?: unknown");
      }
      const options = block(aiChatController, "export interface AIChatOptions", "export interface AIChatController");
      if (!/autoLoadInitialPage\?: boolean;/.test(options)) {
        problems.push("src/sg/views/ai-chat/controller.ts: AIChatOptions must document autoLoadInitialPage?: boolean (default true)");
      }
      if (!/const autoLoadInitialPage = options\.autoLoadInitialPage !== false;/.test(aiChatController)) {
        problems.push("src/sg/views/ai-chat/controller.ts: autoLoadInitialPage must default to true when omitted");
      }
      if (!/if \(items\.length === 0\) return false;/.test(aiChatController)) {
        problems.push("src/sg/views/ai-chat/controller.ts: an empty page must be the end of history (return false, no append, no loading loop)");
      }
      if (!/messageCount: \(count: number\) => \(count === 1 \? "1 message" : `\$\{count\} messages`\)/.test(aiChatController)) {
        problems.push("src/sg/views/ai-chat/controller.ts: DEFAULT_AI_CHAT_LABELS.messageCount must pluralize singular/plural (\"1 message\"/\"3 messages\")");
      }
      if (/\byou: string;/.test(aiChatController) || /\byou: "You"/.test(aiChatController)) {
        problems.push("src/sg/views/ai-chat/controller.ts: AIChatLabels must not carry an unused `you` key (user rows are compact; no speaker label renders)");
      }
    }
  }
  if (aiChatCommand) {
    // --- AI Chat Command View (src/sg/views/ai-chat/command-view.tsx) ------
    if (/from "nsh\/i18n"/.test(aiChatCommand)) {
      problems.push("AIChatCommandView must not import nsh/i18n (the view is prop-driven, copy comes from controller.labels()/props with English defaults)");
    }
    if (/#[0-9a-f]{3,8}\b/i.test(aiChatCommand.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, ""))) {
      problems.push("AIChatCommandView must carry no literal hex colour (theme tokens only)");
    }
    if (/createAIChat\(/.test(aiChatCommand) && !/const owned = props\.options && !props\.controller && !parentController \? createAIChat\(props\.options\) : null;/.test(aiChatCommand)) {
      problems.push("AIChatCommandView must create an owned controller only from options (exactly one of controller/options/provider)");
    }
    if (!/if \(owned\) \{\s*effect\(\(\) => \(\) => owned\.release\(\)\);\s*\}/.test(aiChatCommand)) {
      problems.push("AIChatCommandView must release an owned options controller in an effect cleanup on unmount");
    }
    if (!/<AIChatProvider controller=\{controller\(\)!\}>/.test(aiChatCommand)) {
      problems.push("AIChatCommandView must provide its controller to the shared primitives through AIChatProvider");
    }
    if (!/const controller = \(\) => props\.controller \?\? owned \?\? parentController;/.test(aiChatCommand)) {
      problems.push("AIChatCommandView must read the controller from props.controller, its owned options controller, or the surrounding AIChatProvider (same controller contract as AIChatView)");
    }
    // Bounded result slice: pure helper + the view calls it.
    const slice = functionDefinition(aiChatCommand, "export function aiChatCommandSlice");
    if (!slice) problems.push("src/sg/views/ai-chat/command-view.tsx: aiChatCommandSlice is missing");
    else {
      if (!/if \(messages\.length === 0\) return \[\];/.test(slice)) {
        problems.push("aiChatCommandSlice must return [] for an empty window");
      }
      if (!/for \(let index = messages\.length - 1; index >= 0; index -= 1\)/.test(slice) || !/if \(messages\[index\]\.role === "user"\)/.test(slice)) {
        problems.push("aiChatCommandSlice must start from the last user message (scanning backwards) so only the latest exchange renders");
      }
      if (!/return messages\.slice\(start, start \+ COMMAND_RESULT_LIMIT\);/.test(slice)) {
        problems.push("aiChatCommandSlice must cap the result at COMMAND_RESULT_LIMIT (bounded latest exchange)");
      }
      if (!/if \(start < 0\) return messages\.slice\(-1\);/.test(slice)) {
        problems.push("aiChatCommandSlice must fall back to the newest message only when no user message is in the window (never the whole history)");
      }
    }
    const limit = /export const COMMAND_RESULT_LIMIT = (\d+);/.exec(aiChatCommand);
    if (!limit || Number(limit[1]) > 4 || Number(limit[1]) < 2) {
      problems.push("AIChatCommandView must bound its result slice with COMMAND_RESULT_LIMIT (2..4; the latest exchange)");
    }
    if (/messages\(\)\.map\(|controller\.messages\(\)\.slice\(0\)/.test(aiChatCommand)) {
      problems.push("AIChatCommandView must never render the full controller window; the result pane renders aiChatCommandSlice(...) only (the full transcript is AIChatView's job)");
    }
    if (!/const result = computed<AIChatMessage\[\]>\(\(\) => aiChatCommandSlice\(props\.controller\.messages\(\)\)\);/.test(aiChatCommand)) {
      problems.push("AIChatCommandView result pane must read the bounded slice through computed(() => aiChatCommandSlice(controller.messages()))");
    }
    if (/<List\b/.test(aiChatCommand)) {
      problems.push("AIChatCommandView must not mount a virtualized List (the result pane is a bounded latest exchange, not the full transcript)");
    }
    // Command row: single-line kit inline InputGroup + InputGroupInput, IME-gated.
    if (!/<InputGroup orientation="inline" testID=\{`\$\{props\.prefix\}-input-row`\}>/.test(aiChatCommand)) {
      problems.push("AIChatCommandView command row must be the kit InputGroup in its inline orientation with the prefixed -input-row testID");
    }
    if (!/<InputGroupInput\b/.test(aiChatCommand) || !/testID=\{`\$\{props\.prefix\}-input`\}/.test(aiChatCommand)) {
      problems.push("AIChatCommandView must render a real single-line InputGroupInput carrying the prefixed -input testID");
    }
    if (!/const composition = compositionGate\(\);/.test(aiChatCommand)) {
      problems.push("AIChatCommandView command row must build a compositionGate() for IME composition");
    }
    if (!/onCompositionChange=\{composition\.handler\}/.test(aiChatCommand)) {
      problems.push("AIChatCommandView InputGroupInput must forward composition.handler to onCompositionChange");
    }
    if (!/if \(composition\.blocked\(\)\) return;/.test(aiChatCommand)) {
      problems.push("AIChatCommandView must refuse submit/Send while composition.blocked() holds");
    }
    if (!/onSubmit=\{\(text\) => send\(text\)\}/.test(aiChatCommand)) {
      problems.push("AIChatCommandView command input must send through its submit handler (Enter sends)");
    }
    if (!/testID=\{`\$\{props\.prefix\}-send`\}/.test(aiChatCommand) || !/testID=\{`\$\{props\.prefix\}-stop`\}/.test(aiChatCommand)) {
      problems.push("AIChatCommandView must render prefixed -send and -stop marks");
    }
    if (!/const running = \(\) => controller\(\)\.status\(\) === "streaming" \|\| controller\(\)\.status\(\) === "awaiting-approval";/.test(aiChatCommand)) {
      problems.push("AIChatCommandView must swap Send for Stop while a turn runs (streaming or awaiting approval)");
    }
    if (!/onPress=\{stop\}/.test(aiChatCommand) || !/onPress=\{\(\) => send\(\)\}/.test(aiChatCommand)) {
      problems.push("AIChatCommandView Stop mark must call controller.stop() and Send must call its gated send");
    }
    // Status live region: visible, real words, polite.
    const statusBlock = block(aiChatCommand, "export function AIChatCommandView(props: AIChatCommandViewProps)", "\nfunction commandRenderersOf");
    if (!statusBlock) problems.push("src/sg/views/ai-chat/command-view.tsx: AIChatCommandView is missing");
    else {
      if (!/role="status"/.test(statusBlock) || !/accessibilityLiveRegion="polite"/.test(statusBlock)) {
        problems.push("AIChatCommandView status live region must stay role=status with accessibilityLiveRegion=polite");
      }
      if (!/\{aiChatStatusText\(controller\(\)!\.labels\(\), controller\(\)!\.status\(\), messages\(\)\.length\)\}/.test(statusBlock)) {
        problems.push("AIChatCommandView status live region must announce real changing words via aiChatStatusText");
      }
      if (!/const prefix = \(\) => testID\(\) \?\? "ai-chat-command";/.test(statusBlock)) {
        problems.push("AIChatCommandView testID prefix must default to \"ai-chat-command\" (row/part testIDs stay ai-chat-command-* by default)");
      }
      if (!/const headerSlot = computed<JSX\.Element \| null>\(\(\) => slots\(\)\.header \?\? null\);/.test(statusBlock)) {
        problems.push("AIChatCommandView must read the header slot through headerSlot = computed(() => slots().header ?? null)");
      }
      if (!/const resultSlot = computed<JSX\.Element \| null>\(\(\) => slots\(\)\.result \?\? null\);/.test(statusBlock)) {
        problems.push("AIChatCommandView must read the result slot through resultSlot = computed(() => slots().result ?? null)");
      }
      if (!/const footerSlot = computed<JSX\.Element \| null>\(\(\) => slots\(\)\.footer \?\? null\);/.test(statusBlock)) {
        problems.push("AIChatCommandView must read the footer slot through footerSlot = computed(() => slots().footer ?? null)");
      }
      if (!/<AIChatErrorSlot slot=\{\(\) => slots\(\)\.error\} testID=\{`\$\{prefix\(\)\}-error`\} \/>/.test(statusBlock)) {
        problems.push("AIChatCommandView must reuse the shared AIChatErrorSlot with the prefixed -error testID (default banner Retry/Dismiss)");
      }
      if (/opacity:\s*0\b/.test(block(statusBlock, "role=\"status\"", "</View>"))) {
        problems.push("AIChatCommandView status region must not use opacity: 0 (Apple platforms can drop it from the accessibility tree)");
      }
    }
    // Slots + renderers surface.
    const slotsIface = block(aiChatCommand, "export interface AIChatCommandViewSlots", "export interface AIChatCommandViewProps");
    for (const field of ["header?:", "leading?:", "trailing?:", "result?:", "empty?:", "footer?:", "error?:"]) {
      if (!slotsIface.includes(field)) problems.push(`AIChatCommandViewSlots must declare ${field.slice(0, -2)}`);
    }
    if (!/export type AIChatCommandRenderers = Omit<AIChatRenderers, "renderModelPicker">;/.test(aiChatCommand)) {
      problems.push("AIChatCommandRenderers must reuse AIChatRenderers minus renderModelPicker");
    }
    if (!/export interface AIChatCommandViewProps extends AIChatCommandRenderers \{/.test(aiChatCommand)) {
      problems.push("AIChatCommandViewProps must extend AIChatCommandRenderers and accept controller/options/slots/testID/style");
    }
    for (const prop of ["controller?: AIChatController;", "options?: AIChatOptions;", "slots?: AIChatCommandViewSlots;", "testID?: string;"]) {
      if (!aiChatCommand.includes(prop)) problems.push(`AIChatCommandViewProps must expose ${prop}`);
    }
    const defaults = functionDefinition(aiChatCommand, "function AIChatCommandMessageSlot");
    if (!defaults || !/<AIChatMessageRow\b[\s\S]*?layout="compact"/.test(defaults)) {
      problems.push("AIChatCommandMessageSlot must render the shared AIChatMessageRow in compact density (so tool/approval/notice/data/attachment parts render identically)");
    }
    if (!/const custom = computed<JSX\.Element \| null>\(\(\) => \{[\s\S]*?render\(props\.message\)/.test(defaults)) {
      problems.push("AIChatCommandMessageSlot must read renderMessage through a computed accessor so the seam stays reactive");
    }
    const resultDefault = functionDefinition(aiChatCommand, "function AIChatCommandResultDefault");
    if (!resultDefault) problems.push("src/sg/views/ai-chat/command-view.tsx: AIChatCommandResultDefault is missing");
    else {
      if (!/const emptySlot = computed<JSX\.Element \| null>\(\(\) => props\.slots\(\)\.empty \?\? null\);/.test(resultDefault)) {
        problems.push("AIChatCommandResultDefault must read slots.empty through a computed accessor");
      }
      if (!/testID=\{`\$\{props\.prefix\}-empty`\}/.test(resultDefault)) {
        problems.push("AIChatCommandResultDefault empty state must carry the prefixed -empty testID");
      }
      if (!/testID=\{`\$\{props\.prefix\}-result-message-\$\{message\(\)\.id\}`\}/.test(resultDefault)) {
        problems.push("AIChatCommandResultDefault result rows must derive testIDs from the view prefix (${prefix}-result-message-${id})");
      }
    }
    if (!/const leadingSlot = computed<JSX\.Element \| null>\(\(\) => props\.slots\(\)\.leading \?\? null\);/.test(aiChatCommand) || !/const trailingSlot = computed<JSX\.Element \| null>\(\(\) => props\.slots\(\)\.trailing \?\? null\);/.test(aiChatCommand)) {
      problems.push("AIChatCommandInput must read the leading/trailing slots through computed accessors (reactive after mount)");
    }
    if (!/testID=\{`\$\{prefix\(\)\}-result`\}/.test(statusBlock)) {
      problems.push("AIChatCommandView must render the prefixed -result pane");
    }
    if (!/testID=\{`\$\{prefix\(\)\}-status`\}/.test(statusBlock)) {
      problems.push("AIChatCommandView must render the prefixed -status line");
    }
  }
  if (aiBarrel) {
    // The barrel exports the new view + helper beside the existing AI Chat exports.
    const clean = aiBarrel.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    for (const name of ["AIChatCommandView", "aiChatCommandSlice"]) {
      if (!new RegExp(`export\\s*\\{[^}]*\\b${name}\\b[^}]*\\}`).test(clean)) {
        problems.push(`src/sg/index.ts barrel must export ${name} from an export statement`);
      }
    }
    for (const typeName of ["AIChatCommandRenderers", "AIChatCommandViewProps", "AIChatCommandViewSlots"]) {
      if (!new RegExp(`type\\s*\\{[^}]*\\b${typeName}\\b[^}]*\\}`).test(clean)) {
        problems.push(`src/sg/index.ts barrel must export the ${typeName} type`);
      }
    }
  }
  if (aiChatCommandManifest) {
    const entry = block(aiChatCommandManifest, 'id: "AIChatCommandView"', "});");
    if (!entry) problems.push("src/preview/manifest.ts: AIChatCommandView entry is missing");
    else {
      if (!/covers: \[\s*"AIChatCommandView"\s*\]/.test(entry)) {
        problems.push('src/preview/manifest.ts: AIChatCommandView entry must cover ["AIChatCommandView"]');
      }
      if (!/states: \["default", "empty", "error"\]/.test(entry)) {
        problems.push('src/preview/manifest.ts: AIChatCommandView must declare the states it shows (default, empty, error)');
      }
    }
  }
  if (aiChatCommandSpecimen) {
    if (!/function AIChatCommandViewSpecimen\(props: PreviewRendererProps\): JSX\.Element \{/.test(aiChatCommandSpecimen)) {
      problems.push("src/preview/specimens/ai.tsx: AIChatCommandViewSpecimen is missing");
    }
    if (!/const empty = variant === "empty" \|\| props\.state === "empty";/.test(aiChatCommandSpecimen)) {
      problems.push("src/preview/specimens/ai.tsx: AIChatCommandView specimen must treat variant === \"empty\" or state === \"empty\" as the empty window");
    }
    if (!/const failed = props\.state === "error";/.test(aiChatCommandSpecimen) || /props\.state === "error" \|\| variant === "error"/.test(aiChatCommandSpecimen)) {
      problems.push("src/preview/specimens/ai.tsx: AIChatCommandView specimen must fail only on state === \"error\" (no dead variant === \"error\" branch)");
    }
    if (!/controller\.release\(\)/.test(aiChatCommandSpecimen)) {
      problems.push("src/preview/specimens/ai.tsx: AIChatCommandView specimen must release its controller on unmount");
    }
    if (!/const timer = setTimeout\(/.test(aiChatCommandSpecimen) || !/clearTimeout\(timer\);/.test(aiChatCommandSpecimen)) {
      problems.push("src/preview/specimens/ai.tsx: AIChatCommandView specimen must clear its deferred 0 ms action on unmount");
    }
    if (!/<AIChatCommandView\b/.test(aiChatCommandSpecimen)) {
      problems.push("src/preview/specimens/ai.tsx: AIChatCommandView specimen must render the public AIChatCommandView");
    }
  }
  if (aiChatIndex) {
    // Anchored to export syntax, not comments: an export list or declaration
    // must name the value.
    const clean = aiChatIndex.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    for (const name of ["AIChatView", "AIChatCommandView", "AIChatProvider", "useAIChat", "createAIChat", "DEFAULT_AI_CHAT_LABELS", "resolveAIChatLabels", "aiChatCommandSlice"]) {
      const inExportList = new RegExp(`export\\s*\\{[^}]*\\b${name}\\b[^}]*\\}`).test(clean);
      const declared = new RegExp(`export\\s+(?:async\\s+)?(?:function|const|let|var|class)\\s+${name}\\b`).test(clean);
      if (!inExportList && !declared) problems.push(`src/sg/views/ai-chat/index.ts must export ${name} from an export statement`);
    }
  }
  if (decisionManifest) {
    const entry = block(decisionManifest, 'id: "DecisionCard"', "});");
    if (!entry) problems.push("src/preview/manifest.ts: DecisionCard entry is missing");
    else {
      if (!/covers: \[\s*"DecisionCard"\s*\]/.test(entry)) {
        problems.push('src/preview/manifest.ts: DecisionCard entry must cover ["DecisionCard"]');
      }
      if (!/states: \["default", "disabled", "loading", "error"\]/.test(entry)) {
        problems.push('src/preview/manifest.ts: DecisionCard must declare the honest states it shows (default, disabled, loading, error)');
      }
    }
  }
  if (decisionSpecimen) {
    if (!/function DecisionCardSpecimen\(props: PreviewRendererProps\): JSX\.Element \{/.test(decisionSpecimen)) {
      problems.push("src/preview/specimens/ai.tsx: DecisionCardSpecimen is missing");
    }
    if (!/<DecisionCard\b/.test(decisionSpecimen)) {
      problems.push("src/preview/specimens/ai.tsx: DecisionCard specimen must render the public DecisionCard");
    }
    for (const mapping of [
      'if (state === "disabled") return { readOnly: true, readOnlyReason: t("catalog.spec.ai.decisionReadOnlyReason") };',
      'if (state === "loading") return { submitting: true };',
      'if (state === "error") return { conflict: t("catalog.spec.ai.decisionConflict") };',
    ]) {
      if (!decisionSpecimen.includes(mapping)) {
        problems.push("src/preview/specimens/ai.tsx: DecisionCard specimen must map the honest states onto the card's protocol faces (disabled -> readOnly, loading -> submitting, error -> conflict)");
        break;
      }
    }
    if (!/testID="preview-decision-default"/.test(decisionSpecimen) || !/testID="preview-decision-batch"/.test(decisionSpecimen)) {
      problems.push("src/preview/specimens/ai.tsx: DecisionCard specimen must key its default and batch surfaces");
    }
  }
  if (decisionBarrel) {
    const clean = decisionBarrel.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    if (!/export\s*\{[^}]*\bDecisionCard\b[^}]*\}\s*from\s*["']\.\/kit\/decision["']/.test(clean)) {
      problems.push("src/sg/index.ts barrel must export DecisionCard from the kit/decision module");
    }
    if (!/type\s*\{[^}]*\bDecisionCardProps\b[^}]*\}/.test(clean) || !/type\s*\{[^}]*\bDecisionCardLabels\b[^}]*\}/.test(clean)) {
      problems.push("src/sg/index.ts barrel must export the DecisionCardProps and DecisionCardLabels types");
    }
  }
  if (decision) {
    // --- DecisionCard protocol (src/sg/kit/decision.tsx) -------------------
    if (/from "nsh\/i18n"/.test(decision)) {
      problems.push("DecisionCard must not import nsh/i18n (the kit is prop-driven; copy comes from props/labels with English defaults)");
    }
    if (/#[0-9a-f]{3,8}\b/i.test(decision.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, ""))) {
      problems.push("DecisionCard must carry no literal hex colour (theme tokens only)");
    }
    const propsIface = block(decision, "export interface DecisionCardProps", "// ---------------------------------------------------------------------------\n// Inner free-text field");
    if (!propsIface) problems.push("src/sg/kit/decision.tsx: DecisionCardProps is missing");
    else {
      for (const [needle, label] of [
        ["title: string;", "title"],
        ["status?: DecisionCardStatus;", "status"],
        ["prompt?: string;", "prompt"],
        ["options?: DecisionOption[];", "options"],
        ["allowFreeText?: boolean;", "allowFreeText"],
        ["skipAllowed?: boolean;", "skipAllowed"],
        ["questions?: DecisionQuestion[];", "questions"],
        ["answers?: Record<string, DecisionAnswerRecord>;", "answers"],
        ["readOnly?: boolean;", "readOnly"],
        ["readOnlyReason?: string;", "readOnlyReason"],
        ["conflict?: string | null;", "conflict"],
        ["submitting?: boolean;", "submitting"],
        ["receipt?: DecisionReceipt;", "receipt"],
        ["canSkip?: boolean;", "canSkip"],
        ["activeOptionId?: string | null;", "activeOptionId"],
        ["onActiveOptionChange?: (optionId: string | null, questionId: string | null) => void;", "onActiveOptionChange"],
        ["deadline?: number;", "deadline"],
        ["paused?: boolean;", "paused"],
        ["pausedAt?: number;", "pausedAt"],
        ["adjusting?: boolean;", "adjusting"],
        ["canAdjust?: boolean;", "canAdjust"],
        ['onAdjustDeadline?: (mode: "pause" | "resume") => void;', "onAdjustDeadline"],
        ["onExpire?: () => void;", "onExpire"],
        ["deadlineLabel?: (remainingSeconds: number) => string;", "deadlineLabel"],
        ["deadlineControl?: JSX.Element;", "deadlineControl"],
        ["pauseOnTyping?: boolean;", "pauseOnTyping"],
        ["sensitive?: boolean;", "sensitive"],
        ["onSelectOption?: (optionId: string, questionId: string | null) => void;", "onSelectOption"],
        ["onSubmit?: (answer: DecisionAnswer) => void;", "onSubmit"],
        ["onSkip?: (questionId: string | null) => void;", "onSkip"],
        ["onSensitiveRevealChange?: (revealed: boolean, questionId: string | null) => void;", "onSensitiveRevealChange"],
        ["labels?: Partial<DecisionCardLabels>;", "labels"],
        ["testID?: string;", "testID"],
      ]) {
        if (!propsIface.includes(needle)) problems.push(`DecisionCardProps must declare the controlled protocol prop ${label}`);
      }
    }
    if (!/export type DecisionCardStatus = "open" \| "answered" \| "timeout" \| "cancelled";/.test(decision)) {
      problems.push("DecisionCardStatus must be the open|answered|timeout|cancelled union");
    }
    if (/pending|approved|denied/.test(/export type DecisionCardStatus = [^;]+;/.exec(decision)?.[0] ?? "")) {
      problems.push("DecisionCardStatus must not reuse Confirmation's pending/approved/denied statuses");
    }
    // Default deny: no keymap binding, no auto-focus and no auto-selection.
    const card = functionDefinition(decision, "export function DecisionCard(props: DecisionCardProps)");
    if (!card) {
      problems.push("src/sg/kit/decision.tsx: DecisionCard is missing");
    } else {
      if (/\bkeymap\.(?:bind|load|onAction)\(/.test(card)) {
        problems.push("DecisionCard must install no keymap binding (no global Enter/Return/Space approve; rows rely on native press)");
      }
      if (/\bautoFocus\b/.test(card) || /\.focus\(\)/.test(card)) {
        problems.push("DecisionCard must not auto-focus any control (default deny: focus stays where the user put it)");
      }
      if (/activeOptionId\s*\?\?\s*|selected\s*[:=]\s*true/.test(card)) {
        problems.push("DecisionCard must not auto-select an option (no default choice; the host's activeOptionId only highlights)");
      }
      if (!/role="group"/.test(card) || /role="alertdialog"/.test(card)) {
        problems.push('DecisionCard root must be a labelled role="group" (not an alertdialog)');
      }
      if (!/accessibilityLabel=\{props\.accessibilityLabel \?\? props\.title\}/.test(card)) {
        problems.push("DecisionCard root must be named from accessibilityLabel ?? title");
      }
      // One deadline clock: Date.now + 100 ms interval, cleanup, reduced motion counts, one onExpire.
      if (!/setInterval\(tick, 100\)/.test(card)) problems.push("DecisionCard countdown must use one 100 ms interval clock (one deadline, shared digit/badge)");
      if (!/cleanup\(stopTimer\)/.test(card)) problems.push("DecisionCard must clean its countdown timer up on unmount (cleanup(stopTimer))");
      if (!/expiredFor !== deadline/.test(card)) problems.push("DecisionCard must report onExpire once per deadline (expiredFor guard)");
      if (/reduceMotion\(\).*\?\s*0\s*:/.test(card) && !/setInterval\(tick, 100\)/.test(card)) problems.push("DecisionCard must keep the countdown running under reduced motion");
      if (!/effectiveDeadline = Date.now\(\) \+ frozenRemaining;/.test(card) || !/lastRunning \?\? Math\.max\(0, deadline - Date\.now\(\)\)/.test(card)) {
        problems.push("DecisionCard must freeze the remaining time while paused (pausedAt or last observed remaining) and continue it on resume");
      }
      // Typing-pause lifecycle: pause on first change, resume on blur / background / unmount, retry while adjusting, forget on settle.
      if (!/const requestTypingPause = \(\) => \{/.test(card) || !/if \(wantPause\(\) \|\| ownedPause \|\| paused\(\)\) return;/.test(card)) {
        problems.push("DecisionCard typing-pause must request pause once per typing session (wantPause/ownedPause/paused guard)");
      }
      if (!/const requestTypingResume = \(\) => \{/.test(card) || !/if \(!wanted && !ownedPause\) return;/.test(card)) {
        problems.push("DecisionCard typing-pause must resume only what this card paused (ownedPause guard)");
      }
      if (!/if \(adjusting\(\)\) return;/.test(card) || !/pendingMode\.set\("resume"\);/.test(card)) {
        problems.push("DecisionCard typing-pause must defer a write while adjusting and retry it when the write settles (pendingMode)");
      }
      if (!/if \(lifecycle\(\) !== "background"\) return;/.test(card)) {
        problems.push('DecisionCard typing-pause must resume on app background (lifecycle() === "background")');
      }
      if (!/effect\(\(\) => \(\) => \{/.test(card) || !/props\.onAdjustDeadline\?\.\("resume"\);/.test(card)) {
        problems.push("DecisionCard typing-pause must resume on unmount when it still owns an open pause (effect cleanup, not a per-render cleanup())");
      }
      if (/\bcleanup\(\(\) => \{\s*if \(!ownedPause\) return;/.test(card)) {
        problems.push("DecisionCard must not use a plain cleanup() for the unmount resume (it runs before every re-render)");
      }
      if (!/if \(status\(\) === "open" && !readOnly\(\)\) return;/.test(card)) {
        problems.push("DecisionCard typing-pause must forget the pause on settle (status leaves open or readOnly) with no resume write");
      }
      // Sensitive input: kit Input masked with a reveal toggle + hint copy.
      if (!/\bInput\b/.test(decision) || !/masked=\{props\.masked\(\)\}/.test(decision)) {
        problems.push("DecisionCard sensitive free text must use the kit Input with masked bound to the reveal state");
      }
      if (!/showSensitive: "[^"]+"/.test(decision) || !/hideSensitive: "[^"]+"/.test(decision) || !/sensitiveHint: "[^"]+"/.test(decision)) {
        problems.push("DecisionCard sensitive free text must expose show/hide labels and the hint copy");
      }
      // Rows and markers.
      if (!/const ROW_HEIGHT = 56;/.test(decision) || !/minHeight: ROW_HEIGHT,/.test(card)) {
        problems.push("DecisionCard option rows must be 56 pt action rows (ROW_HEIGHT = 56)");
      }
      if (!/const CARD_PADDING = 6;/.test(decision) || !/const ROW_RADIUS = concentric\(CARD_RADIUS, CARD_PADDING\);/.test(decision)) {
        problems.push("DecisionCard nested row radius must derive from its card with concentric(CARD_RADIUS, CARD_PADDING)");
      }
      if (!/recommended/.test(card) || !/disabled\(\)/.test(card)) {
        problems.push("DecisionCard option rows must show the recommended badge and the disabled state");
      }
      if (!/rowTestID\(\)\}-cursor/.test(card)) {
        problems.push("DecisionCard must draw the active-option cursor marker from the host-supplied activeOptionId");
      }
      // Receipt: host-supplied only, never invented.
      if (/answeredBy\s*[:=]\s*["'][^"']+["']/.test(card) || /answeredAt\s*[:=]\s*["'][^"']+["']/.test(card)) {
        problems.push("DecisionCard must never invent receipt values (answeredBy/answeredAt come only from the host)");
      }
      if (!/receipt\.answerSummary !== undefined/.test(card) || !/receipt\.answeredBy !== undefined/.test(card) || !/receipt\.answeredAt !== undefined/.test(card) || !/receipt\.irreversibleNote !== undefined/.test(card)) {
        problems.push("DecisionCard receipt must render each field only when the host supplies it (no invented receipt field)");
      }
      // Statuses + testIDs + the batch remaining count.
      for (const status of ["answered", "timeout", "cancelled"]) {
        if (!card.includes(`st === "${status}"`) && !card.includes(`status() === "${status}"`)) {
          problems.push(`DecisionCard must render the ${status} status face`);
        }
      }
      const testIDPrefixes = [
        '`${prefix()}-time-left`', '`${prefix()}-paused`', '`${prefix()}-remaining`',
        '`${prefix()}-status`', '`${prefix()}-submitting`', '`${prefix()}-readonly`',
        '`${prefix()}-conflict`', '`${prefix()}-receipt`', '`${prefix()}-receipt-answer`',
        '`${prefix()}-receipt-by`', '`${prefix()}-receipt-at`', '`${prefix()}-receipt-irreversible`',
        '`${prefix()}-question-${qid()}`', '`${prefix()}-answer-${questionId}`',
        '`${prefix()}-input-${questionId}`', '`${prefix()}-sensitive-toggle-${questionId}`',
        '`${prefix()}-input`', '`${prefix()}-sensitive-toggle`',
        '`${prefix()}-skip-${questionId}`', '`${prefix()}-submit-${questionId}`',
        '`${prefix()}-skip`', '`${prefix()}-submit`', '`${prefix()}-pause`', '`${prefix()}-resume`',
        '`${prefix()}-option-${option.optionId}`', '`${prefix()}-option-${questionId}-${option.optionId}`',
      ];
      for (const check of testIDPrefixes) {
        if (!decision.includes(check)) {
          problems.push(`DecisionCard testIDs must derive from the testID prefix (missing ${check})`);
          break;
        }
      }
      if (/testID=\{`decision-card-/.test(decision)) {
        problems.push("DecisionCard must not hard-code testIDs; derive them from the testID prefix (default decision-card literal)");
      }
      // The remaining count badge counts unanswered batch questions.
      if (!/const remainingCount = \(\): number => \(props\.questions \?\? \[\]\)\.filter\(\(question\) => answers\(\)\[question\.questionId\] === undefined\)\.length;/.test(card)) {
        problems.push("DecisionCard batch remaining count must filter unanswered questions from the controlled answers map");
      }
      // Skip gating: canSkip false hides every skip action.
      if (!/const canSkip = \(\) => props\.canSkip !== false;/.test(card) || !/!interactive\(\) \|\| !canSkip\(\) \|\| !props\.onSkip/.test(card)) {
        problems.push("DecisionCard skip must be gated on canSkip (server capability) and report only through onSkip");
      }
      // Locked questions keep their answer; independent locks read the map per id.
      if (!/const locked = \(\) => record\(\) !== undefined;/.test(card) || !/const answerable = \(\) => !locked\(\) && status\(\) === "open";/.test(card)) {
        problems.push("DecisionCard batch questions must lock independently from the controlled answers map (locked/answerable per question)");
      }
    }
  }
  // Rule (q): Segmented renders a radio group, not tabs (the #33 recorded
  // limitation from sg-v2.3.0). The named group and its segments come from
  // nsh/base RadioGroup/Radio; the glass well and selected pane stay.
  if (navigation) {
    if (!/\bRadio as BaseRadio\b/.test(navigation) || !/\bRadioGroup as BaseRadioGroup\b/.test(navigation)) {
      problems.push("src/sg/kit/navigation.tsx must import Radio as BaseRadio and RadioGroup as BaseRadioGroup from nsh/base for Segmented");
    }
    const segment = functionDefinition(navigation, "export function Segmented(props: SegmentedProps)");
    if (!segment) {
      problems.push("src/sg/kit/navigation.tsx: Segmented is missing");
    } else {
      if (!/<BaseRadioGroup\b/.test(segment) || !/<\/BaseRadioGroup>/.test(segment)) {
        problems.push("Segmented must render its group with the nsh/base RadioGroup (BaseRadioGroup)");
      }
      if (!/<BaseRadio\b/.test(segment) || !/<\/BaseRadio>/.test(segment)) {
        problems.push("Segmented must render each segment with the nsh/base Radio (BaseRadio)");
      }
      const segmentCode = stripComments(segment);
      if (/<BaseTabs\b|<Tabs\b|\bTabs\s+as\b|<BaseTab\b|<Tab\b/.test(segmentCode)) {
        problems.push("Segmented must not use Tabs/BaseTabs or Tab/BaseTab (the control is a single-choice radio group, not a tab list)");
      }
      if (/role=["']tab(?:list)?["']/.test(segmentCode)) {
        problems.push("Segmented must not expose tablist/tab roles; the base RadioGroup/Radio own radiogroup/radio semantics");
      }
      if (!/axis="horizontal"/.test(segment)) {
        problems.push("Segmented RadioGroup must set axis=\"horizontal\" for Left/Right roving");
      }
      if (!/accessibilityLabel=\{props\.accessibilityLabel\}/.test(segment)) {
        problems.push("Segmented RadioGroup must be named by props.accessibilityLabel");
      }
      if (!/<View testID=\{props\.testID\}/.test(segment)) {
        problems.push("Segmented testID must stay on the outer wrapper View");
      }
      if (!/checked=\{active\(\)\}/.test(segment)) {
        problems.push("Segmented Radio checked state must read the reactive active() accessor (props.value === item().id)");
      }
      if (!/disabled=\{item\(\)\.disabled\}/.test(segment)) {
        problems.push("Segmented Radio must forward item().disabled to the base Radio");
      }
      if (!/if \(event\.checked\) props\.onChange\(item\(\)\.id\);/.test(segment)) {
        problems.push("Segmented Radio onChange must report only a checked radio (if (event.checked) props.onChange(item().id)); the controlled value follows props.value");
      }
      if (!/selected\(\)/.test(segment)) {
        problems.push("Segmented must keep the clear-glass selected pane (selected()) on the checked segment");
      }
      if (!/\.\.\.corners\(concentric\(12, 3\)\)/.test(segment)) {
        problems.push("Segmented segment radius must be concentric(12, 3) inside the 12 pt well");
      }
      if (!/\.\.\.well\(\)/.test(segment) || !/\.\.\.corners\(12\)/.test(segment)) {
        problems.push("Segmented group must keep the 12 pt glass well (corners(12), well())");
      }
      for (const [needle, label] of [
        ["height: 30", "30 pt segment height"],
        ["padding: 3", "3 pt well padding"],
        ["gap: 2", "2 pt segment gap"],
        ["opacity: disabled ? 0.45 : 1", "0.45 disabled segment opacity"],
        ["<NavIcon ", "NavIcon active state"],
        ["fontSize: 13", "13 pt label"],
        ['fontWeight: active() ? "600" : "450"', "active/resting label weight 600/450"],
        ["fontSize: 11", "11 pt count"],
      ]) {
        if (!segment.includes(needle)) problems.push(`Segmented look changed: ${label}`);
      }
      if (/#[0-9a-f]{3,8}\b/i.test(segment)) problems.push("Segmented must carry no literal hex colour");
    }
    if (/from "nsh\/i18n"/.test(navigation)) problems.push("src/sg/kit/navigation.tsx must not import nsh/i18n (the kit is prop-driven)");
    // Rule (y): Collapsible has a framed (default) and a bare face; the framed
    // root is one panel() with the row concentric at concentric(R.card, 6),
    // the bare root adds no panel/padding/ring and the row takes R.control.
    if (!/export type CollapsibleVariant = "framed" \| "bare";/.test(navigation)) {
      problems.push("src/sg/kit/navigation.tsx must export CollapsibleVariant = \"framed\" | \"bare\"");
    }
    if (!/variant\?: CollapsibleVariant;/.test(navigation)) {
      problems.push("CollapsibleProps must offer the additive optional variant?: CollapsibleVariant");
    }
    if (!/const COLLAPSIBLE_FRAME_INSET = 6;/.test(navigation)) {
      problems.push("Collapsible framed panel inset must be COLLAPSIBLE_FRAME_INSET = 6");
    }
    const frameStyle = functionDefinition(navigation, "function collapsibleFrameStyle(");
    if (!frameStyle) {
      problems.push("src/sg/kit/navigation.tsx: collapsibleFrameStyle is missing");
    } else {
      if (!/variant === "bare"/.test(frameStyle) || !/\.\.\.panel\(\)/.test(frameStyle) || !/padding: COLLAPSIBLE_FRAME_INSET/.test(frameStyle)) {
        problems.push("Collapsible framed root must be one panel() with padding COLLAPSIBLE_FRAME_INSET; bare must add no panel, padding or ring");
      }
      const bareBranch = /variant === "bare"\s*\?\s*(.*?)\s*:\s*\{/.exec(frameStyle)?.[1] ?? "";
      if (!bareBranch || /\.\.\.panel\(\)/.test(bareBranch) || /padding\s*:/.test(bareBranch)) {
        problems.push("Collapsible bare root must not spread panel() or padding (no second card face inside a consumer Card)");
      }
    }
    const rowRadius = functionDefinition(navigation, "function collapsibleRowRadius(");
    if (!rowRadius) {
      problems.push("src/sg/kit/navigation.tsx: collapsibleRowRadius is missing");
    } else {
      if (!/concentric\(R\.card, COLLAPSIBLE_FRAME_INSET\)/.test(rowRadius)) {
        problems.push("Collapsible framed row radius must be concentric(R.card, COLLAPSIBLE_FRAME_INSET) (never a raw literal)");
      }
      if (!/R\.control/.test(rowRadius) || !/variant === "bare"/.test(rowRadius)) {
        problems.push("Collapsible bare row radius must use the control radius R.control");
      }
    }
    const collapsible = functionDefinition(navigation, "export function Collapsible(props: CollapsibleProps)");
    if (!collapsible) {
      problems.push("src/sg/kit/navigation.tsx: Collapsible is missing");
    } else {
      const body = stripComments(collapsible);
      if (!/const variant = \(\): CollapsibleVariant => props\.variant \?\? "framed";/.test(body)) {
        problems.push("Collapsible default variant must stay \"framed\" (props.variant ?? \"framed\")");
      }
      if (!/collapsibleFrameStyle\(variant\(\), props\.style\)/.test(body)) {
        problems.push("Collapsible root must use collapsibleFrameStyle(variant(), props.style)");
      }
      if (!/corners\(collapsibleRowRadius\(variant\(\)\)\)/.test(body)) {
        problems.push("Collapsible trigger row must use corners(collapsibleRowRadius(variant()))");
      }
      if (/\.\.\.panel\(\)/.test(body)) {
        problems.push("Collapsible must not spread panel() in its body (one face only; use collapsibleFrameStyle)");
      }
      if (/#[0-9a-f]{3,8}\b/i.test(body)) problems.push("Collapsible must carry no literal hex colour");
      if (/role="button"/.test(body) && !/accessibilityState=\{\{ expanded: props\.open, disabled: props\.disabled \}\}/.test(body)) {
        problems.push("Collapsible trigger must keep its expanded/disabled accessibility state");
      }
    }
  }
  // Rule (aa): ChartStatCard (src/sg/kit/stats.tsx, feat-sg-chart-stat-card,
  // issue #190). The traceable statistics card: pure UTC-day window helpers,
  // no-series no-card, one role=button card with a 40 pt no-axis mini chart,
  // Canvas square bars via cx.fillRect (no roundRect), straight grid lines,
  // integer axis ticks, semantic tokens only, no i18n/hex, empty-window hint,
  // a Dialog detail with a Table and the barrel/manifest/specimen wiring.
  if (stats) {
    const code = stripComments(stats);
    if (/from "nsh\/i18n"/.test(code)) {
      problems.push("src/sg/kit/stats.tsx must not import nsh/i18n (copy is prop-driven via labels with English defaults)");
    }
    if (/#[0-9a-f]{3,8}\b/i.test(code)) problems.push("src/sg/kit/stats.tsx must carry no literal hex colour (theme tokens only)");
    if (/roundRect\(/.test(code)) problems.push("ChartStatCard bars must be square: no cx.roundRect (cx.fillRect only)");
    if (/keymap\.bind\(/.test(code)) problems.push("ChartStatCard must not install a global keymap binding (the card is a role=button press target)");
    for (const [needle, label] of [
      ["export function utcDayStartMs(now: Date = new Date()): number {", "utcDayStartMs"],
      ["export function utcDayKey(date: Date): string {", "utcDayKey"],
      ["export function usagePointsFromSeries(series: readonly UsageSeriesBucket[]): UsageSeriesPoint[] {", "usagePointsFromSeries"],
      ["export function buildUsageSeriesWindow(", "buildUsageSeriesWindow"],
    ]) {
      if (!code.includes(needle)) problems.push(`src/sg/kit/stats.tsx must export the pure helper ${label}`);
    }
    const windowFn = functionDefinition(code, "export function buildUsageSeriesWindow(");
    if (!windowFn) {
      problems.push("src/sg/kit/stats.tsx: buildUsageSeriesWindow is missing");
    } else {
      if (!/if \(series === undefined\) return undefined;/.test(windowFn)) {
        problems.push("buildUsageSeriesWindow must return undefined for an undefined series (no series, no card)");
      }
      if (!/const end = utcDayStartMs\(now\);/.test(windowFn) || !/for \(let offset = span - 1; offset >= 0; offset -= 1\)/.test(windowFn) || !/points\.push\(toPoint\(day, byDay\.get\(day\)\)\);/.test(windowFn)) {
        problems.push("buildUsageSeriesWindow must lay the contiguous N-day UTC window ending at now's UTC day, oldest first, and build points through toPoint");
      }
      if (!/const prior = byDay\.get\(bucket\.day\);\s+if \(!prior\) \{\s+byDay\.set\(bucket\.day, bucket\);\s+\} else \{\s+byDay\.set\(bucket\.day, \{[\s\S]*?total: count\(prior\.total\) \+ count\(bucket\.total\),[\s\S]*?segments: count\(prior\.segments\) \+ count\(bucket\.segments\),/.test(windowFn)) {
        problems.push("buildUsageSeriesWindow must merge duplicate day buckets by summing their clamped counts (deliveryFailed included) instead of dropping earlier buckets");
      }
    }
    const toPointFn = functionDefinition(code, "function toPoint(");
    if (!toPointFn || !/total: count\(bucket\?\.total\),/.test(toPointFn) || !/delivered: count\(bucket\?\.delivered\),/.test(toPointFn) || !/failed: count\(bucket\?\.failed\) \+ count\(bucket\?\.deliveryFailed\),/.test(toPointFn) || !/segments: count\(bucket\?\.segments\),/.test(toPointFn)) {
      problems.push("toPoint must be the single sanitising point conversion (every count clamped non-negative finite, deliveryFailed folded into failed) used by both helpers and the table");
    }
    if (!/function count\(value: number \| undefined\): number \{\s+return typeof value === "number" && Number\.isFinite\(value\) \? Math\.max\(0, value\) : 0;\s+\}/.test(code)) {
      problems.push("stats.tsx must clamp negative/non-finite counts to 0 in one count() helper");
    }
    const card = functionDefinition(code, "export function ChartStatCard(props: ChartStatCardProps)");
    if (!card) {
      problems.push("src/sg/kit/stats.tsx: ChartStatCard is missing");
    } else {
      if (!/<If when=\{points\(\) !== undefined\}>/.test(card)) {
        problems.push("ChartStatCard must render nothing when points === undefined (<If when={points() !== undefined}>)");
      }
      if (!/role="button"/.test(card) || !/onPress=\{\(\) => open\.set\(true\)\}/.test(card)) {
        problems.push("ChartStatCard root must be one pressable role=button card that opens the detail");
      }
      if (!/const accessibleName = \(\): string => props\.accessibilityLabel \?\? `\$\{props\.label\}: \$\{labels\(\)\.accessibleHint\}`;/.test(card)) {
        problems.push("ChartStatCard accessible name must default to `${label}: ${labels().accessibleHint}`");
      }
      if (!/const MINI_HEIGHT = 40;/.test(code) || !/height: MINI_HEIGHT/.test(card)) {
        problems.push("ChartStatCard mini chart must stay 40 pt tall (MINI_HEIGHT = 40, no axes)");
      }
      if (!/const hasData = \(\): boolean => detailPoints\(\)\.some\(\(point\) => pointValue\(point\) > 0\);/.test(card) || !/function pointValue\(point: UsageSeriesPoint\): number \{\s+return Math\.max\(count\(point\.total\), count\(point\.delivered\) \+ count\(point\.failed\)\);\s+\}/.test(code)) {
        problems.push("ChartStatCard must derive hasData and chartScale from one pointValue predicate (max(total, delivered+failed))");
      }
      if (!/const mutedText = \(\): TextStyle => \(\{ fontSize: 11, fontVariant: \["tabular-nums"\], color: token\("muted-foreground"\) \}\);/.test(code) || /const mutedText: TextStyle =/.test(code)) {
        problems.push("ChartStatCard axis labels must build mutedText() per read (never a module-level style freezing token colours across theme switches)");
      }
      if (!/effect\(\(\) => \{\s+if \(points\(\) === undefined && open\(\)\) open\.set\(false\);\s+\}\);/.test(card)) {
        problems.push("ChartStatCard must close the detail when the series becomes undefined (open reset on a transient no-series gap)");
      }
      if (!/hoverStyle=\{hoverTint\(\)\}/.test(card) || !/const hoverTint = \(\): ViewStyle => \(\{\s+backgroundImage: liveBlurBlocked\(\)/.test(code)) {
        problems.push("ChartStatCard hover must tint over the pane() card fill (hoverTint gradient layers), never replace it with the airy bare hover fill");
      }
      if (!/<If[\s\S]*?when=\{hasData\(\)\}[\s\S]*?else=\{/.test(card) || !/labels\(\)\.emptyHint/.test(card)) {
        problems.push("ChartStatCard must show the empty hint instead of a 0% chart when the window has no data");
      }
      if (!/<Dialog\b[\s\S]*?icon="chart-candlestick"/.test(card) || !/<Table\b/.test(card) || !/labels\(\)\.table/.test(card)) {
        problems.push("ChartStatCard detail must be a kit Dialog with the chart-candlestick icon and a labelled kit Table");
      }
      if (!/<Canvas draw=\{drawMini\}/.test(card) || !/<Canvas draw=\{drawDetail\}/.test(card)) {
        problems.push("ChartStatCard must draw the mini and detail charts on Canvas (drawMini/drawDetail)");
      }
      if (/borderRadius/.test(code)) problems.push("ChartStatCard bars must stay square: no borderRadius in stats.tsx (legend swatch uses corners())");
    }
    const bars = functionDefinition(code, "function drawStackedBars(");
    if (!bars) {
      problems.push("src/sg/kit/stats.tsx: drawStackedBars is missing");
    } else {
      if (!/cx\.fillRect\(x, height - deliveredH, barWidth, deliveredH\);/.test(bars) || !/cx\.fillRect\(x, height - deliveredH - failedH, barWidth, failedH\);/.test(bars)) {
        problems.push("drawStackedBars must draw delivered and failed bars as square cx.fillRect calls");
      }
      if (/roundRect\(|arc\(|borderRadius/.test(bars)) problems.push("drawStackedBars must draw square bars only (no roundRect/arc/radius)");
    }
    const detail = functionDefinition(code, "const drawDetail = ");
    if (!detail) {
      problems.push("src/sg/kit/stats.tsx: drawDetail is missing");
    } else {
      if (!/drawStackedBars\(cx, list, width, height, \{ topMargin: CHART_TOP_MARGIN, tickMax: scale\.tickMax \}\);/.test(detail)) {
        problems.push("drawDetail must draw the same stacked square bars as the mini chart");
      }
      if (!/cx\.fillRect\(0, Math\.max\(0, Math\.min\(height - 1, y\)\), width, 1\);/.test(detail)) {
        problems.push("drawDetail must draw straight 1 pt horizontal grid lines with cx.fillRect");
      }
    }
    const mini = functionDefinition(code, "const drawMini = ");
    if (!mini || !/drawStackedBars\(cx, list, width, height, \{ topMargin: MINI_TOP_MARGIN, tickMax: scale\.tickMax \}\);/.test(mini)) {
      problems.push("drawMini must draw the stacked square bars with no axes");
    }
    if (!/const deliveredColor = token\("success"\);/.test(code) || !/const failedColor = token\("destructive"\);/.test(code) || !/token\("border"\)/.test(code)) {
      problems.push("ChartStatCard charts must colour bars with the semantic success/destructive tokens and grid lines with the border token");
    }
    if (!/const yTicks = \(\): number\[\] => \{[\s\S]*?return \[scale\.tickMax, scale\.tickMax \/ 2, 0\];/.test(card)) {
      problems.push("ChartStatCard detail chart must label integer y-axis ticks from the scale (tickMax, half, 0)");
    }
    if (!/const DEFAULT_CHART_STAT_CARD_LABELS: ChartStatCardLabels = \{/.test(code) || !/emptyHint: "No records in this window",/.test(code) || !/detail: "View details",/.test(code)) {
      problems.push("ChartStatCard must ship prop-driven English label defaults (ChartStatCardLabels)");
    }
  }
  if (statsBarrel) {
    const clean = statsBarrel.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    if (!/export\s*\{[^}]*\bChartStatCard\b[^}]*\}\s*from\s*["']\.\/kit\/stats["']/.test(clean)) {
      problems.push("src/sg/index.ts barrel must export ChartStatCard from the kit/stats module");
    }
    for (const name of ["buildUsageSeriesWindow", "usagePointsFromSeries", "utcDayKey", "utcDayStartMs"]) {
      if (!new RegExp(`export\\s*\\{[^}]*\\b${name}\\b[^}]*\\}\\s*from\\s*["']\\.\\/kit\\/stats["']`).test(clean)) {
        problems.push(`src/sg/index.ts barrel must export ${name} from the kit/stats module`);
      }
    }
    for (const typeName of ["ChartStatCardProps", "ChartStatCardLabels", "UsageSeriesBucket", "UsageSeriesPoint"]) {
      if (!new RegExp(`type\\s*\\{[^}]*\\b${typeName}\\b[^}]*\\}`).test(clean)) {
        problems.push(`src/sg/index.ts barrel must export the ${typeName} type from the kit/stats module`);
      }
    }
  }
  if (statsManifest) {
    // The manifest entry closes with `}),` (catalogEntry({ ... })), so the block
    // terminates at the entry's own closing line, not at a later `});` in the tail.
    const entry = block(statsManifest, 'id: "ChartStatCard"', "}),");
    if (!entry) problems.push("src/preview/manifest.ts: ChartStatCard entry is missing");
    else {
      if (/catalogEntry\(\{/.test(entry)) problems.push('src/preview/manifest.ts: ChartStatCard entry must close with "})," before the next catalogEntry (no tail scan)');
      if (!/covers: \[\s*"ChartStatCard"/.test(entry)) problems.push('src/preview/manifest.ts: ChartStatCard entry must cover ["ChartStatCard", …]');
      if (!/states: \["default", "empty"\]/.test(entry)) problems.push('src/preview/manifest.ts: ChartStatCard must declare the honest states it shows (default, empty)');
      if (!/id: "week"/.test(entry) || !/id: "sparse"/.test(entry)) problems.push("src/preview/manifest.ts: ChartStatCard variants must include week and sparse");
    }
  }
  if (statsSpecimen) {
    if (!/function ChartStatCardSpecimen\(props: PreviewRendererProps\): JSX\.Element \{/.test(statsSpecimen)) {
      problems.push("src/preview/specimens/display.tsx: ChartStatCardSpecimen is missing");
    }
    if (!/<ChartStatCard\b/.test(statsSpecimen)) problems.push("src/preview/specimens/display.tsx: ChartStatCard specimen must render the public ChartStatCard");
    if (!/buildUsageSeriesWindow\(empty \? STATS_ZERO : sparse \? STATS_SPARSE : STATS_WEEK, 7, STATS_NOW\)/.test(statsSpecimen)) {
      problems.push("src/preview/specimens/display.tsx: ChartStatCard specimen must build its 7-day window through buildUsageSeriesWindow");
    }
    if (!/testID="preview-chart-stat-card"/.test(statsSpecimen)) problems.push("src/preview/specimens/display.tsx: ChartStatCard specimen must carry testID preview-chart-stat-card");
  }
  // Rule (s): the public PreviewPanel boundary (feat-sg-preview-panel-public).
  // src/sg/preview/** is a self-contained public module: plain-string catalog
  // types, prop-driven English labels and pure helpers, plus the panel itself.
  // It never imports nsh/i18n, demo code or literal hex, and never references
  // the demo manifest/registry. The demo is a thin consumer.
  // Rule (s) boundary scan: every non-test/fixture file under src/sg/preview/
  // is scanned recursively (a new module at any depth cannot slip past a fixed
  // file list). All import forms count: static named/default, side-effect
  // (`import "…"`), re-exports (`export … from "…"`), dynamic `import("…")` /
  // `import(`…`)`, `require("…")` and non-literal dynamic imports. Specifiers
  // are read from code tokens (comments stripped, string/template literal
  // interiors never treated as import declarations, regex literals skipped
  // with the `skipRegexLiteral` heuristic). Query/hash suffixes are dropped
  // and paths normalized before checking: `nsh/i18n`, `nsh/i18n/*`,
  // `nsh/i18n?raw` and malformed `nsh/../…` specifiers are rejected; the
  // module may import only `nsh`, `nsh/<subpath>` (never `nsh/i18n`), and
  // local `./…` or `../…` specifiers that stay inside src/sg and never name a
  // preview/pages/shell tree (the demo `../preview` included).
  const boundarySources = new Map(previewFiles && typeof previewFiles === "object" ? Object.entries(previewFiles) : []);
  if (previewCatalog) boundarySources.set("src/sg/preview/catalog.ts", previewCatalog);
  if (previewPanel) boundarySources.set("src/sg/preview/panel.tsx", previewPanel);
  if (previewIndex) boundarySources.set("src/sg/preview/index.ts", previewIndex);
  for (const [rel, source] of boundarySources) {
    if (!source) continue;
    const name = rel.replace(/^src\/sg\/preview\//, "");
    const label = name;
    const clean = stripComments(source);
    for (const specifier of importSpecifiersOf(source)) {
      if (typeof specifier !== "string") {
        problems.push(`src/sg/preview/${name}: ${label} must not use a non-literal dynamic import or require (bad import)`);
        continue;
      }
      const bare = specifier.split(/[?#]/)[0];
      const normalized = posix.normalize(bare);
      const nshRelative = bare.startsWith("nsh/") ? posix.normalize(bare.slice(4)) : null;
      if (
        normalized === "nsh/i18n"
        || normalized.startsWith("nsh/i18n/")
        || (nshRelative !== null && (nshRelative === "i18n" || nshRelative.startsWith("i18n/")))
      ) {
        problems.push(`src/sg/preview/${name}: ${label} must not import nsh/i18n (copy is prop-driven with English defaults)`);
        continue;
      }
      if (bare === "nsh") continue;
      if (bare.startsWith("nsh/")) {
        if (bare.split("/").includes("..") || nshRelative === "." || nshRelative.startsWith("..")) {
          problems.push(`src/sg/preview/${name}: ${label} must import only nsh, nsh/<subpath> (malformed specifier "${specifier}")`);
          continue;
        }
        continue;
      }
      if (!bare.startsWith(".")) {
        problems.push(`src/sg/preview/${name}: ${label} must import only src/sg public modules (bad import "${specifier}")`);
        continue;
      }
      const normalizedPath = posix.normalize(posix.join(posix.dirname(rel), bare));
      const demoPath = /(?:^|\/)(?:preview|pages|shell)(?:\/|$)/.test(bare.replace(/^\.\//, ""))
        || normalizedPath.startsWith("src/preview")
        || normalizedPath.startsWith("src/pages")
        || normalizedPath.startsWith("src/shell")
        || normalizedPath.startsWith("..")
        || (rel.startsWith("src/sg/preview/") && !normalizedPath.startsWith("src/sg/"));
      if (demoPath) {
        problems.push(`src/sg/preview/${name}: ${label} must import only src/sg public modules (no src/preview, src/pages or src/shell imports; bad import "${specifier}")`);
      }
    }
    if (/#[0-9a-f]{3,8}\b/i.test(clean)) {
      problems.push(`src/sg/preview/${name}: ${label} must carry no literal hex colour (theme tokens only)`);
    }
    if (/\b(?:PREVIEW_ENTRIES|previewRenderers|rendererFor|PREVIEW_CATEGORY_ORDER|PREVIEW_CATEGORY_KEYS|CATEGORY_ICONS)\b/.test(clean) || /preview\/manifest/.test(clean)) {
      problems.push(`src/sg/preview/${name}: ${label} must not reference the demo manifest/registry (the panel is catalog-driven from props)`);
    }
  }
  if (previewCatalog) {
    const clean = stripComments(previewCatalog);
    if (!/export const PREVIEW_STATES = \["default", "hover", "focus", "disabled", "loading", "empty", "error"\] as const;/.test(clean)) {
      problems.push("src/sg/preview/catalog.ts must export the seven-state PREVIEW_STATES vocabulary (default, hover, focus, disabled, loading, empty, error)");
    }
    for (const [pattern, label] of [
      [/export type PreviewStateId = \(typeof PREVIEW_STATES\)\[number\];/, "PreviewStateId"],
      [/export type PreviewCatalogEntry = \{[^}]*readonly id: string;[^}]*readonly name: string;[^}]*readonly category: string;[^}]*readonly variants: readonly PreviewCatalogVariant\[\];[^}]*readonly states: readonly PreviewStateId\[\];[^}]*readonly explanations\?: Partial<Record<PreviewStateId, string>>;[^}]*\};/, "PreviewCatalogEntry (id/name/category/variants/states/explanations)"],
      [/export type PreviewCatalogCategory = \{[^}]*readonly id: string;[^}]*readonly label: string;[^}]*readonly icon\?: IconName;[^}]*\};/, "PreviewCatalogCategory (id/label/icon)"],
      [/export type PreviewRendererProps = \{\s*readonly variantId: string;\s*readonly state: PreviewStateId;\s*\};/, "PreviewRendererProps { variantId, state }"],
      [/export type PreviewRenderer = \(props: PreviewRendererProps\) => JSX\.Element;/, "PreviewRenderer"],
      [/export type PreviewPanelLabels = \{/, "PreviewPanelLabels"],
      [/export const DEFAULT_PREVIEW_PANEL_LABELS: PreviewPanelLabels = \{/, "DEFAULT_PREVIEW_PANEL_LABELS"],
      [/export function resolvePreviewPanelLabels\(partial\?: Partial<PreviewPanelLabels>\): PreviewPanelLabels \{[\s\S]{0,160}\.\.\.DEFAULT_PREVIEW_PANEL_LABELS, \.\.\.partial/, "resolvePreviewPanelLabels(partial) merges over the defaults"],
    ]) {
      if (!pattern.test(clean)) problems.push(`src/sg/preview/catalog.ts must declare ${label}`);
    }
    for (const name of [
      "previewResolveEntry", "previewResolveVariant", "previewResolveState", "previewSupportFor",
      "previewIsStateSupported", "previewStateOptions", "previewExplanationFor", "previewFilterEntries",
      "previewGroupEntries", "previewParseSelection",
    ]) {
      if (!new RegExp(`export function ${name}\\(`).test(clean)) {
        problems.push(`src/sg/preview/catalog.ts must export the pure helper ${name}()`);
      }
    }
    // Explicit support: only declared states are supported; an undeclared one
    // explains itself from explanations[state] or the generic reason.
    if (!/return entry\.states\.includes\(state\);/.test(clean)) {
      problems.push("previewIsStateSupported must read entry.states (support is explicit, never inferred)");
    }
    if (!/entry\.explanations\?\.\[state\] \?\? generic/.test(clean)) {
      problems.push("previewSupportFor must use explanations[state] when supplied, else the generic reason");
    }
    if (!/if \(isPreviewStateId\(id\)\) return id;/.test(clean) || !/if \(entry\.states\.includes\("default"\)\) return "default";/.test(clean)) {
      problems.push("previewResolveState must keep a valid undeclared state and fall back to default/first/declared safely");
    }
    if (!/return found \?\? entries\[0\];/.test(clean)) {
      problems.push("previewResolveEntry must fall back to the first entry for an unknown id (undefined for an empty catalog)");
    }
    if (!/query\.trim\(\)\.toLowerCase\(\)\.split\(\/\\s\+\/\)/.test(clean) || !/terms\.every\(/.test(clean)) {
      problems.push("previewFilterEntries must split the query into all-required whitespace terms over the lowercased haystack");
    }
    if (!/PREVIEW_OTHER_CATEGORY/.test(clean) || !/synthetic: true/.test(clean)) {
      problems.push("previewGroupEntries must append entries with an unknown category in one documented synthetic group (PREVIEW_OTHER_CATEGORY, synthetic: true)");
    }
    if (!/otherLabel: string = PREVIEW_OTHER_CATEGORY\.label/.test(clean) || !/label: otherLabel,/.test(clean)) {
      problems.push("previewGroupEntries must accept an otherLabel override for the synthetic group label (default PREVIEW_OTHER_CATEGORY.label)");
    }
    if (!/readonly otherCategory: string;/.test(clean) || !/otherCategory: "Other",/.test(clean)) {
      problems.push("PreviewPanelLabels must expose otherCategory with the English default \"Other\"");
    }
    if (!/theme === "light" \|\| theme === "dark" \? theme : null/.test(clean)) {
      problems.push("previewParseSelection must honour theme only as light or dark");
    }
  }
  if (previewPanel) {
    const clean = stripComments(previewPanel);
    const propsBlock = block(previewPanel, "export type PreviewPanelProps = {", "};");
    if (!propsBlock) problems.push("src/sg/preview/panel.tsx: PreviewPanelProps is missing");
    else {
      for (const [needle, label] of [
        ["readonly entries: readonly PreviewCatalogEntry[];", "entries"],
        ["readonly renderers: Readonly<Record<string, PreviewRenderer>>;", "renderers"],
        ["readonly categories?: readonly PreviewCatalogCategory[];", "categories"],
        ["readonly labels?: Partial<PreviewPanelLabels>;", "labels"],
        ["readonly testID?: string;", "testID"],
        ["readonly style?: ViewStyle;", "style (ViewStyle)"],
      ]) {
        if (!propsBlock.includes(needle)) problems.push(`PreviewPanelProps must declare ${label} (${needle})`);
      }
    }
    for (const [needle, label] of [
      ["const entries = (): readonly PreviewCatalogEntry[] => props.entries ?? [];", "props.entries read through an accessor"],
      ["const renderers = (): Readonly<Record<string, PreviewRenderer>> => props.renderers ?? {};", "props.renderers read through an accessor"],
      ["const labels = (): PreviewPanelLabels => resolvePreviewPanelLabels(props.labels);", "props.labels resolved through resolvePreviewPanelLabels"],
      ["const givenCategories = (): readonly PreviewCatalogCategory[] | undefined => props.categories;", "props.categories read through an accessor"],
      ["const prefix = (): string => props.testID ?? \"preview\";", "testID prefix defaulting to \"preview\""],
    ]) {
      if (!clean.includes(needle)) problems.push(`PreviewPanel must read ${label}`);
    }
    if (!/const NARROW_WIDTH = 820;/.test(clean) || !/q\.narrow\(NARROW_WIDTH\)/.test(clean) || !/q\.narrow\(520\)/.test(clean) || !/const q = containerQuery\(\);/.test(clean)) {
      problems.push("PreviewPanel must keep the measured container queries: rail under 820 pt and Variant/State stacking under 520 pt");
    }
    for (const suffix of [
      "-rail-panel", "-rail", "-rail-scroll", "-rail-content", "-rail-search", "-search-count",
      "-rail-blur-top", "-rail-blur-bottom", "-component-picker", "-variant-picker", "-state-picker", "-bay",
    ]) {
      if (!previewPanel.includes("`${prefix()}" + suffix + "`")) {
        problems.push(`PreviewPanel testIDs must derive from the testID prefix (missing \`\${prefix()}${suffix}\`)`);
        break;
      }
    }
    if (/testID="preview-/.test(clean)) {
      problems.push("PreviewPanel must not hard-code preview-* testIDs; derive them from the testID prefix");
    }
    // Rule (z): the specimen bay is a bounded scroll; tall host content
    // scrolls inside the well instead of clipping at the panel edge.
    if (!/const BAY_MIN_HEIGHT = 170;/.test(clean) || !/const BAY_MAX_HEIGHT = 420;/.test(clean)) {
      problems.push("PreviewPanel must declare BAY_MIN_HEIGHT = 170 and BAY_MAX_HEIGHT = 420");
    }
    if (!previewPanel.includes("`${prefix()}-bay-scroll`")) {
      problems.push("PreviewPanel bay scroll must derive its testID as `${prefix()}-bay-scroll`");
    }
    if (!/maxHeight: BAY_MAX_HEIGHT/.test(clean) || !/minHeight: BAY_MIN_HEIGHT/.test(clean)) {
      problems.push("PreviewPanel bay must cap at BAY_MAX_HEIGHT and keep the BAY_MIN_HEIGHT minimum");
    }
    if (!/contentStyle=\{\{ minHeight: BAY_MIN_HEIGHT, padding: 24, alignItems: "center", justifyContent: "center" \}\}/.test(clean)) {
      problems.push("PreviewPanel bay Scroll content must carry minHeight BAY_MIN_HEIGHT, padding 24 and the centered well layout");
    }
    if (!/flexDirection: "column", gap: 14, width: "100%", flexGrow: 1, flexShrink: 1, minHeight: 0/.test(clean)) {
      problems.push("PreviewPanel root must be a bounded flex column (flexGrow 1, flexShrink 1, minHeight 0)");
    }
    if (!/minHeight: BAY_MIN_HEIGHT, maxHeight: BAY_MAX_HEIGHT, flexShrink: 1, overflow: "hidden"/.test(clean)) {
      problems.push("PreviewPanel bay viewport must clamp minHeight BAY_MIN_HEIGHT and cap maxHeight BAY_MAX_HEIGHT with overflow hidden");
    }
    if (!/flexDirection: narrow\(\) \? "column" : "row", alignItems: "flex-start", flex: 1, minHeight: 0, width: "100%", gap: 14/.test(clean)) {
      problems.push("PreviewPanel mid row must stay a bounded flex row (flex 1, minHeight 0)");
    }
    if (!/flex: 1, minHeight: 0, alignSelf: "stretch", width: narrow\(\) \? "100%" : undefined, gap: 14/.test(clean)) {
      problems.push("PreviewPanel right column must stay a bounded flex column (flex 1, minHeight 0, alignSelf stretch)");
    }
    if (/alignSelf: "stretch", maxHeight: RAIL_MAX_HEIGHT|alignSelf: "stretch", maxHeight: RAIL_MAX_HEIGHT, flexShrink: 1/.test(clean) || /style=\{\{ position: "relative", flex: 1, minHeight: 0, maxHeight: RAIL_MAX_HEIGHT \}\}/.test(clean)) {
      problems.push("PreviewPanel wide rail must not stretch to accept full height (short lists keep their natural height)");
    }
    if (!/previewParseSelection\(entries\(\), previewSearch\(\)\)/.test(clean) || !/if \(initial\?\.scheme\) setColorScheme\(initial\.scheme\);/.test(clean) || !/if \(requested\.scheme\) setColorScheme\(requested\.scheme\);/.test(clean)) {
      problems.push("PreviewPanel must read ?entry/?variant/?state/?theme deep links from the address query and apply a light/dark theme");
    }
    if (!/function previewSearch\(\): string \{[\s\S]*UrlScheme\.url\(\)/.test(previewPanel) || !/globalThis as \{ location\?: \{ search\?: string \} \}\)/ .test(clean)) {
      problems.push("PreviewPanel must read the address from UrlScheme.url() with a globalThis.location fallback");
    }
    if (!/if \(touched\) return;/.test(clean) || !/setTimeout\(\(\) => \{/.test(clean)) {
      problems.push("PreviewPanel must re-apply a late address after mount without overriding a user pick (touched guard)");
    }
    if (!/const key = catalogKey\(\);/.test(clean) || !/let lastCatalogKey: string \| null = null;/.test(clean) || !/effect\(\(\) => \{/.test(clean)) {
      problems.push("PreviewPanel must sync entries/categories/labels swaps in an effect (catalogKey + lastCatalogKey)");
    }
    if (!/if \(!first\) \{/.test(clean) || !/entryId\.set\(first\.id\);/.test(clean) || !/stateId\.set\(previewResolveState\(first, "default"\)\);/.test(clean)) {
      problems.push("PreviewPanel must resolve an empty catalog to no selection and a missing selected entry to the new first entry (no stale id)");
    }
    if (!/const RENDERER_IDS = new WeakMap<PreviewRenderer, number>/.test(clean) || !/function rendererId\(renderer: PreviewRenderer \| undefined\): number/.test(clean) || !/const scenarioKey = \(\): string => `\$\{entry\(\)\?\.id \?\? ""\}:\$\{variant\(\)\?\.id \?\? ""\}:\$\{state\(\)\}:\$\{locale\(\)\}:\$\{rendererId\(renderer\(\)\)\}`/.test(clean) || !previewPanel.includes("<Each of={[scenarioKey()]}>") || !/variantId=\{variant\(\)\?\.id \?\? ""\} state=\{state\(\)\}/.test(clean)) {
      problems.push("PreviewPanel must remount the specimen bay per (entry, variant, state, locale, renderer identity) scenario and pass variantId/state to the host renderer");
    }
    // Optional entry-intent preload: declared as an optional prop, fired on rail
    // row hover/focus, on the narrow component picker opening and on selection.
    if (!/readonly onEntryIntent\?: \(entryId: string\) => void;/.test(propsBlock)) {
      problems.push("PreviewPanelProps must declare the optional onEntryIntent?: (entryId: string) => void prop");
    }
    if (!/onMouseEnter=\{props\.onIntent\}/.test(clean) || !/onFocusIn=\{props\.onIntent\}/.test(clean)) {
      problems.push("PreviewPanel rail rows must report intent on hover (onMouseEnter) and focus (onFocusIn)");
    }
    if (!/onIntent=\{props\.onEntryIntent \? \(\) => props\.onEntryIntent\?\.\(item\(\)\.id\) : undefined\}/.test(clean)) {
      problems.push("PreviewPanel rail rows must wire onEntryIntent to the row entry id");
    }
    if (!/onOpenChange=\{\(open\) => \{[^}]*if \(open && current\) props\.onEntryIntent\?\.\(current\.id\);/.test(clean)) {
      problems.push("PreviewPanel narrow component picker must report the selected entry when it opens");
    }
    if (!/const selectEntry = \(id: string\) => \{[^}]*props\.onEntryIntent\?\.\(next\.id\);/.test(clean)) {
      problems.push("PreviewPanel selection (selectEntry) must report onEntryIntent with the chosen entry id");
    }
    if (!/labels\(\)\.noRenderer\(current\.id\)/.test(clean) || !/labels\(\)\.registryDisagrees/.test(clean)) {
      problems.push("PreviewPanel must show the visible noRenderer failure (and registryDisagrees copy) when an entry has no renderer, never a blank bay");
    }
    if (!/previewIsStateSupported\(current, state\(\)\)/.test(clean) || !/previewExplanationFor\(current, state\(\), labels\(\)\.unsupportedGeneric\)/.test(clean)) {
      problems.push("PreviewPanel must show the unsupported explanation (host explanations[state] or the generic reason) for an undeclared state instead of rendering a default");
    }
    if (!/previewStateOptions\(current\)/.test(clean) || !/labels\(\)\.noVariants/.test(clean)) {
      problems.push("PreviewPanel must mark undeclared states in the state picker and show noVariants for an empty variants list");
    }
    if (!/previewGroupEntries\(filtered\(\), categories\(\), labels\(\)\.otherCategory\)/.test(clean) || !/label: labels\(\)\.otherCategory/.test(clean)) {
      problems.push("PreviewPanel must pass labels().otherCategory to previewGroupEntries and to the synthetic category fallback");
    }
    for (const [needle, label] of [
      [/entry\(\)\?\.source/, "source"],
      [/entry\(\)\?\.renderedBy/, "renderedBy"],
      [/entry\(\)\?\.summary/, "summary"],
      [/entry\(\)\?\.tags/, "tags"],
      [/entry\(\)\?\.covers/, "covers"],
      [/entry\(\)\?\.notes/, "notes"],
      [/entry\(\)\?\.runtimeNote/, "runtimeNote"],
    ]) {
      if (!needle.test(clean)) problems.push(`PreviewPanel metadata card must render the entry's ${label}`);
    }
    for (const [needle, label] of [
      [/<Select\b/, "kit Select pickers"],
      [/<GlassField\b/, "GlassField search overlay"],
      [/<ProgressiveBlur\b/, "progressive edge blur"],
      [/rampMounted\(/, "rampMounted overflow ramps"],
      [/buildRows\(/, "buildRows fallback/native ramp rows"],
      [/\.\.\.corners\(/, "continuous corners"],
      [/\.\.\.well\(\)/, "glass well bay"],
      [/motion\(MOTION\.base, MOTION\.ease,/, "shared motion()"],
    ]) {
      if (!needle.test(clean)) problems.push(`PreviewPanel must keep the fused Solid Glass layout (missing ${label})`);
    }
    if (/from "nsh\/i18n"/.test(previewPanel)) problems.push("PreviewPanel must not import nsh/i18n");
  }
  if (previewIndex) {
    const clean = stripComments(previewIndex);
    if (!/export\s*\{[^}]*\bPreviewPanel\b[^}]*\}\s*from\s*["']\.\/panel["']/.test(clean)) {
      problems.push("src/sg/preview/index.ts must export PreviewPanel from ./panel");
    }
    for (const name of [
      "PREVIEW_STATES", "DEFAULT_PREVIEW_PANEL_LABELS", "resolvePreviewPanelLabels",
      "previewResolveEntry", "previewResolveVariant", "previewResolveState", "previewSupportFor",
      "previewIsStateSupported", "previewStateOptions", "previewExplanationFor", "previewFilterEntries",
      "previewGroupEntries", "previewParseSelection",
    ]) {
      if (!new RegExp(`export\\s*\\{[^}]*\\b${name}\\b[^}]*\\}`).test(clean)) {
        problems.push(`src/sg/preview/index.ts must export ${name}`);
      }
    }
    for (const typeName of ["PreviewCatalogEntry", "PreviewCatalogCategory", "PreviewRenderer", "PreviewRendererProps", "PreviewPanelLabels", "PreviewPanelProps", "PreviewStateId"]) {
      if (!new RegExp(`type\\s*\\{[^}]*\\b${typeName}\\b[^}]*\\}`).test(clean)) {
        problems.push(`src/sg/preview/index.ts must export the ${typeName} type`);
      }
    }
  }
  if (previewBarrel) {
    const clean = previewBarrel.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    if (!/export\s*\{[^}]*\bPreviewPanel\b[^}]*\}\s*from\s*["']\.\/preview\/index["']/.test(clean)) {
      problems.push("src/sg/index.ts barrel must export PreviewPanel from ./preview/index");
    }
    for (const name of ["PREVIEW_STATES", "DEFAULT_PREVIEW_PANEL_LABELS", "resolvePreviewPanelLabels", "previewResolveEntry", "previewParseSelection"]) {
      if (!new RegExp(`export\\s*\\{[^}]*\\b${name}\\b[^}]*\\}`).test(clean)) {
        problems.push(`src/sg/index.ts barrel must export ${name} from ./preview/index`);
      }
    }
    for (const typeName of ["PreviewCatalogEntry", "PreviewPanelLabels", "PreviewPanelProps", "PreviewRenderer", "PreviewStateId"]) {
      if (!new RegExp(`type\\s*\\{[^}]*\\b${typeName}\\b[^}]*\\}`).test(clean)) {
        problems.push(`src/sg/index.ts barrel must export the ${typeName} type`);
      }
    }
  }
  if (previewManifest) {
    const entry = block(previewManifest, 'id: "PreviewPanel"', "});");
    if (!entry) problems.push("src/preview/manifest.ts: PreviewPanel entry is missing");
    else {
      if (!/category: "shell"/.test(entry)) problems.push('src/preview/manifest.ts: PreviewPanel entry must live in the shell category');
      if (!/covers: \[\s*"PreviewPanel"\s*\]/.test(entry)) problems.push('src/preview/manifest.ts: PreviewPanel entry must cover ["PreviewPanel"]');
      if (!/states: \["default", "empty"\]/.test(entry)) problems.push('src/preview/manifest.ts: PreviewPanel must declare the honest states it shows (default, empty)');
      if (!/src\/sg\/preview\/panel\.tsx/.test(entry)) problems.push("src/preview/manifest.ts: PreviewPanel source must name src/sg/preview/panel.tsx");
    }
  }
  if (previewSpecimen) {
    if (!/function PreviewPanelSpecimen\(props: PreviewRendererProps\): JSX\.Element \{/.test(previewSpecimen)) {
      problems.push("src/preview/specimens/preview.tsx: PreviewPanelSpecimen is missing");
    }
    if (!/<PreviewPanel\b/.test(previewSpecimen)) {
      problems.push("src/preview/specimens/preview.tsx: PreviewPanel specimen must render the public PreviewPanel");
    }
    if (!/entries=\{\[\]\}/.test(previewSpecimen) || !/props\.state === "empty"/.test(previewSpecimen)) {
      problems.push("src/preview/specimens/preview.tsx: PreviewPanel specimen must render the empty catalog for state=empty");
    }
    if (!/RevenueCard|RecentActivity/.test(previewSpecimen) || /\b(?:PREVIEW_ENTRIES|previewRenderers|rendererFor)\b/.test(stripComments(previewSpecimen))) {
      problems.push("src/preview/specimens/preview.tsx: PreviewPanel specimen must carry a private host-owned mini catalog (no demo manifest/registry)");
    }
  }
  if (previewDemoPanel) {
    const clean = stripComments(previewDemoPanel);
    if (!/import \{[^}]*\bPreviewPanel\b[^}]*\} from "\.\.\/sg\/preview"/.test(previewDemoPanel)) {
      problems.push("src/preview/ComponentsPreviewPanel.tsx must mount the public PreviewPanel from ../sg/preview");
    }
    if (!/<PreviewPanel\b[\s\S]{0,500}entries=\{entries\(\)\}[\s\S]{0,200}renderers=\{previewRenderers\}[\s\S]{0,200}categories=\{categories\(\)\}[\s\S]{0,200}labels=\{labels\(\)\}/.test(clean)) {
      problems.push("src/preview/ComponentsPreviewPanel.tsx must pass the demo entries, previewRenderers, categories and labels props into the public PreviewPanel");
    }
    if (!/demoCatalog\(translate\)/.test(clean) || !/demoCategories\(translate\)/.test(clean)) {
      problems.push("src/preview/ComponentsPreviewPanel.tsx must build its catalog/categories through the demo helpers (translated copy)");
    }
    for (const key of [
      "preview.panel.search", "preview.panel.count", "preview.panel.variant", "preview.panel.state",
      "preview.panel.noRenderer", "preview.panel.registryDisagrees", "preview.unsupported.generic", "catalog.panel.covers",
    ]) {
      if (!previewDemoPanel.includes(`t("${key}"`)) {
        problems.push(`src/preview/ComponentsPreviewPanel.tsx must pass the ${key} copy through t() into the public panel labels`);
      }
    }
    if (!/onEntryIntent=\{\(id\) => void preloadSpecimen\(id\)\}/.test(clean) || !/import \{[^}]*\bpreloadSpecimen\b[^}]*\} from "\.\/registry"/.test(clean)) {
      problems.push("src/preview/ComponentsPreviewPanel.tsx must pass onEntryIntent={(id) => void preloadSpecimen(id)} to the public panel");
    }
    if (/preview-rail-panel|preview-rail-scroll|preview-state-picker-select|preview-bay/.test(clean)) {
      problems.push("src/preview/ComponentsPreviewPanel.tsx must not keep the old panel layout; the fused layout lives in the public PreviewPanel");
    }
  }
  if (previewDemoHelpers) {
    const clean = stripComments(previewDemoHelpers);
    if (!/from "\.\.\/sg\/preview"/.test(previewDemoHelpers)) {
      problems.push("src/preview/helpers.ts must delegate to the public preview helpers (import from ../sg/preview)");
    }
    for (const name of [
      "previewResolveEntry", "previewResolveVariant", "previewResolveState", "previewIsStateSupported",
      "previewStateOptions", "previewExplanationFor", "previewFilterEntries", "previewGroupEntries",
      "previewParseSelection",
    ]) {
      if (!new RegExp(`\\b${name}\\(`).test(clean)) {
        problems.push(`src/preview/helpers.ts must delegate to the public helper ${name}() (one implementation)`);
      }
    }
    if (/function searchText\(/.test(clean)) {
      problems.push("src/preview/helpers.ts must not keep its own searchText implementation (delegate to previewFilterEntries)");
    }
  }
  // Rule (w): progressive-blur ramps — MagicUI band masks, scroll-driven
  // translate reveal and host-surface grounding (fix-sg-progressive-blur-ramps
  // + fix-sg-progressive-blur-regression). src/sg/progressive-blur.tsx:
  // buildRows emits the four-stop plateau mask per layer (MagicUI's
  // `start = k * 12.5`, `start + 12.5/25/37.5` stops, at count 8 the band
  // equals 100 / count), clips the last layer at the strong edge, doubles the
  // blur toward the edge (`maxBlur / 2 ** (count - 1 - k)`) and keeps the
  // fallback as one opaque tint; `rampMounted` / `rampProgress` are pure 0..1
  // reveal helpers; `ProgressiveBlur` slides a stack by `translate` with
  // `motion(MOTION.base, MOTION.ease, "transform, opacity")` — never an opacity
  // below 1 on an ancestor of masked backdrop-filter layers (it turns the
  // ancestor into a backdrop root and the blur stops sampling behind it). No
  // `rampBaseStyle` / `SidebarBlurBase` / injected band-base Views exist: the
  // white haze is fixed at the host surface itself through
  // `src/sg/ground.tsx` (`groundedFill` paints an opaque `token("background")`
  // ground with one flat `linear-gradient(token, token)` layer per fill/ground
  // layer; `groundedSurface` adds `blurStyle(blur)`; `PageGroundProvider` /
  // `pageGround()` supply the layers behind a page = the floating card's
  // `card` fill). PreviewPanel rail, shell sidebars, the ProgressiveBlur page
  // stages, the Layout page panels and the Preview specimen ground their own
  // host surface; the shell sidebars (`shell-core.tsx` `SidebarBlurRamps` and
  // `useSidebarBlur`) and PreviewPanel rail keep the stacks mounted while the
  // content overflows and slide them by the reveal progress. 61 probes + 55
  // self-test cases (691 → 705 self-checks; rule (x) adds its own probes and
  // cases on top).
  if (progressiveBlur) {
    const clean = stripComments(progressiveBlur);
    if (!/export function sidebarRampFor\(input: SidebarRampInput\): \{ top: boolean; bottom: boolean \}/.test(clean)) {
      problems.push("progressive-blur: sidebarRampFor must keep its boolean { top, bottom } contract");
    }
    if (/export function rampBaseStyle\b/.test(clean)) {
      problems.push("progressive-blur: rampBaseStyle must be removed (host surfaces ground themselves through ground.tsx, never an injected base style)");
    }
    const mountedFn = functionDefinition(clean, "export function rampMounted(");
    if (!mountedFn) problems.push("progressive-blur: rampMounted is missing");
    else {
      if (!/if \(input\.mode === "off"\) return false;/.test(mountedFn) || !/if \(input\.mode === "always"\) return true;/.test(mountedFn)) {
        problems.push("rampMounted must unmount off and mount always with content");
      }
      if (!/input\.contentHeight > input\.viewportHeight \+ 1/.test(mountedFn)) {
        problems.push("rampMounted must keep the 1 pt overflow slack");
      }
    }
    const progressFn = functionDefinition(clean, "export function rampProgress(");
    if (!progressFn) problems.push("progressive-blur: rampProgress is missing");
    else {
      if (!/input\.dir === "bottom" \|\| input\.dir === "right"/.test(progressFn)) {
        problems.push("rampProgress must split top/left (offset-driven) from bottom/right (remaining-content-driven)");
      }
      if (!/input\.contentHeight - \(offset \+ input\.viewportHeight\)/.test(progressFn) || !/offset \/ input\.height/.test(progressFn)) {
        problems.push("rampProgress must compute bottom = (contentHeight - offset - viewportHeight) / height and top = offset / height");
      }
      if (!/Math\.min\(1, Math\.max\(0, raw\)\)/.test(progressFn)) problems.push("rampProgress must clamp to 0..1");
      if (!/if \(input\.mode === "always"\) return 1;/.test(progressFn) || !/if \(input\.mode === "off"\) return 0;/.test(progressFn)) {
        problems.push("rampProgress must return 1 for always with content and 0 for off");
      }
    }
    const buildFn = functionDefinition(clean, "export function buildRows(");
    if (!buildFn) problems.push("progressive-blur: buildRows is missing");
    else {
      if (!/const band = 100 \/ count;/.test(buildFn)) problems.push("buildRows must derive the band from 100 / count");
      if (!/k === count - 1/.test(buildFn) || !/`linear-gradient\(\$\{axis\}, transparent \$\{start\}%, black 100%\)`/.test(buildFn)) {
        problems.push("buildRows must clip the last layer's mask at the strong edge (transparent (N-1)/N%, black 100%)");
      }
      if (!/black \$\{p2\(\(k \+ 1\) \* band\)\}%, black \$\{p2\(\(k \+ 2\) \* band\)\}%, transparent \$\{p2\(\(k \+ 3\) \* band\)\}%/.test(buildFn)) {
        problems.push("buildRows must emit the MagicUI four-stop plateau mask (transparent k/N, black (k+1)/N, black (k+2)/N, transparent (k+3)/N)");
      }
      if (!/const blur = p2\(maxBlur \/ 2 \*\* \(count - 1 - k\)\);/.test(buildFn)) {
        problems.push("buildRows must keep blur doubling toward the strong edge (maxBlur / 2 ** (count - 1 - k))");
      }
    }
    const component = functionDefinition(clean, "export function ProgressiveBlur(");
    if (!component) problems.push("progressive-blur: ProgressiveBlur is missing");
    else {
      if (!/reveal\?: \(\) => number;/.test(clean)) problems.push("ProgressiveBlurProps must declare the optional reveal?: () => number prop");
      if (!/dir\?: PBDirection\b/.test(clean)) problems.push("ProgressiveBlurProps must declare the optional dir?: PBDirection for the reveal slide");
      if (!/translate: revealTranslate\(dir\(\), progress\(\)\)/.test(component)) {
        problems.push("ProgressiveBlur must slide its stack with translate driven by the reveal progress");
      }
      if (!/\.\.\.motion\(MOTION\.base, MOTION\.ease, "transform, opacity"\)/.test(component)) {
        problems.push('ProgressiveBlur must animate the reveal with motion(MOTION.base, MOTION.ease, "transform, opacity")');
      }
      if (!/accessibilityValue=\{props\.reveal \? \{ text: progress\(\)\.toFixed\(2\) \} : undefined\}/.test(component)) {
        problems.push("ProgressiveBlur must expose the reveal progress as accessibilityValue.text for headless tests");
      }
      if (/opacity:.*progress\(/.test(component) || /opacity:.*\(1 - /.test(component)) {
        problems.push("ProgressiveBlur must not fade the ramp with opacity (an opacity below 1 turns an ancestor into a backdrop root and kills child backdrop-filter blur)");
      }
      if (!/function revealTranslate\(dir: PBDirection, progress: number\): string/.test(clean)) {
        problems.push("ProgressiveBlur must build the translate through revealTranslate(dir, progress)");
      }
    }
  }
  if (ground) {
    const clean = stripComments(ground);
    const fillFn = functionDefinition(clean, "export function groundedFill(");
    if (!fillFn) problems.push("ground: groundedFill is missing");
    else {
      if (!/backgroundColor: token\("background"\)/.test(fillFn)) problems.push('groundedFill must set an opaque backgroundColor: token("background")');
      if (!/\.map\(\(layer\) => `linear-gradient\(\$\{layer\}, \$\{layer\}\)`\)\.join\(\", \"\)/.test(fillFn)) {
        problems.push("groundedFill must paint each fill/ground layer as a flat linear-gradient over the opaque background");
      }
      if (!/const layers = \[fill, \.\.\.ground\];/.test(fillFn)) problems.push("groundedFill must put the fill over the ground layers");
    }
    const surfaceFn = functionDefinition(clean, "export function groundedSurface(");
    if (!surfaceFn) problems.push("ground: groundedSurface is missing");
    else {
      if (!/\.\.\.groundedFill\(fill, ground\)/.test(surfaceFn) || !/\.\.\.blurStyle\(blur\)/.test(surfaceFn)) {
        problems.push("groundedSurface must combine groundedFill(fill, ground) with blurStyle(blur)");
      }
    }
    if (!/<PageGroundContext\.Provider value=\{props\.layers\}>/.test(clean) || !/return PageGroundContext\(\)\(\);/.test(clean)) {
      problems.push("ground: PageGroundProvider/pageGround must provide and read the page ground layers through PageGroundContext");
    }
  }
  if (shellCore) {
    const clean = stripComments(shellCore);
    if (/SidebarBlurBase\b/.test(clean)) {
      problems.push("shell-core: SidebarBlurBase must be removed (the host sidebar panel grounds itself; no overlay base Views)");
    }
    if (/rampBaseStyle\b/.test(clean)) {
      problems.push("shell-core: rampBaseStyle must be removed (no injected base styles)");
    }
    const rampsFn = functionDefinition(clean, "export function SidebarBlurRamps(");
    if (!rampsFn) problems.push("shell-core: SidebarBlurRamps is missing");
    else {
      if (!/<If when=\{props\.blur\.mounted\(\)\}>/.test(rampsFn)) {
        problems.push("SidebarBlurRamps must keep the stacks mounted through props.blur.mounted() (overflow/always) instead of a boolean show");
      }
      if (/props\.blur\.ramps\(\)\.(top|bottom)/.test(rampsFn)) {
        problems.push("SidebarBlurRamps must not toggle on the boolean ramps().top/bottom (mount while overflow, slide by reveal progress)");
      }
      if (!/dir="top"/.test(rampsFn) || !/dir="bottom"/.test(rampsFn)) problems.push("SidebarBlurRamps must pass dir=\"top\"/\"bottom\" to the two stacks");
      if (!/reveal=\{\(\) => props\.blur\.progress\("top", topHeight\(\)\)\}/.test(rampsFn) || !/reveal=\{\(\) => props\.blur\.progress\("bottom", props\.blur\.height\(\)\)\}/.test(rampsFn)) {
        problems.push("SidebarBlurRamps must drive each stack's reveal from blur.progress(dir, height)");
      }
    }
    const useFn = functionDefinition(clean, "export function useSidebarBlur(");
    if (!useFn) problems.push("shell-core: useSidebarBlur is missing");
    else {
      if (!/const mounted = \(\) => rampMounted\(state\(\)\);/.test(useFn) || !/const progress = \(dir: "top" \| "bottom", edgeHeight: number\) => rampProgress\(\{ \.\.\.state\(\), height: edgeHeight, dir \}\);/.test(useFn)) {
        problems.push("useSidebarBlur must expose mounted() (rampMounted) and progress(dir, height) (rampProgress) over its measured state");
      }
      if (!/return \{ setting, height, rampMode, ramps, mounted, progress, rows, fallbackTint, scrollLayout, contentLayout, scrollEvent, edgeFade, edgeState \};/.test(useFn)) {
        problems.push("useSidebarBlur must return mounted and progress (plus edgeFade/edgeState) alongside the existing bindings");
      }
    }
    if (/PageGroundProvider\b/.test(clean)) {
      problems.push("shell-core must not mount PageGroundProvider as PageStack children (PageStack ignores children when renderPage is given; the provider belongs inside PageStack around renderPage)");
    }
    if ((clean.match(/ground=\{props\.ground \?\? \(\(\) => \[\]\)\}/g) ?? []).length < 2) {
      problems.push("shell-core PagedContent and FilledContent must pass ground={props.ground ?? (() => [])} to PageStack");
    }
  }
  if (pageTransition) {
    const clean = stripComments(pageTransition);
    if (!/ground\?: \(\) => readonly string\[\];/.test(clean)) {
      problems.push("PageStackProps must declare the optional ground?: () => readonly string[] prop");
    }
    if (!/<PageGroundProvider layers=\{props\.ground\}>/.test(clean)) {
      problems.push("PageStack must wrap the rendered page in <PageGroundProvider layers={props.ground}>");
    }
    if (!/const groundWrapped = \(id: string\): JSX\.Element => \{/.test(clean)) {
      problems.push("PageStack must route both the live page and the outgoing clone through groundWrapped(id)");
    }
    if (!/groundWrapped\(id\(\)\)/.test(clean) || !/groundWrapped\(outgoing\(/.test(clean)) {
      problems.push("PageStack must call groundWrapped() for both the live page and the outgoing clone");
    }
    if (!/\{\(\) => \(props\.renderPage \? props\.renderPage\(id\) : props\.children\)\}/.test(clean)) {
      problems.push("PageStack must pass a lazy function child to PageGroundProvider (an eager element created in the component body is evaluated in the parent context and reads pageGround() as [])");
    }
  }
  for (const [name, source, label] of [
    ["AppShell", shells.appShell || layoutSource, "sg"],
    ["NativeShell", shells.nativeShell || nativeShellSource, "native"],
    ["UnifiedShell", shells.unifiedShell || unifiedShellSource, "unified"],
  ]) {
    if (!source) continue;
    const code = stripComments(source);
    if (/SidebarBlurBase\b/.test(code)) problems.push(`${name} must not mount SidebarBlurBase (no overlay base Views)`);
    if (/rampBaseStyle\b/.test(code)) problems.push(`${name} must not use rampBaseStyle`);
    if (!/groundedSurface\(/.test(code)) problems.push(`${name} must ground its in-app sidebar surface through groundedSurface()`);
    if (!/ground=\{\(\) => \(floating\(\) \? \[token\("card"\)\]/.test(code)) {
      problems.push(`${name} must pass the page ground to PagedContent/FilledContent (floating canvas = card fill)`);
    }
  }
  if (previewPanel) {
    const clean = stripComments(previewPanel);
    if (!/const railState = \(\) => \(/.test(clean)) problems.push("PreviewPanel rail must build one measured state object (railState) for the ramp predicate/helpers");
    if (!/const railMounted = \(\) => rampMounted\(railState\(\)\);/.test(clean)) problems.push("PreviewPanel rail must mount the stacks while overflowing through rampMounted(railState())");
    if (!/const railProgress = \(dir: "top" \| "bottom"\) => rampProgress\(\{ \.\.\.railState\(\), height: dir === "top" \? railTopHeight : RAIL_BLUR_HEIGHT, dir \}\);/.test(clean)) {
      problems.push("PreviewPanel rail must drive each stack's reveal from rampProgress over the per-edge height");
    }
    if (/railBaseLayers|rail-blur-base|rampBaseStyle/.test(clean)) {
      problems.push("PreviewPanel rail must not inject base overlay Views or rampBaseStyle (ground the rail Panel itself)");
    }
    if (!/groundedSurface\(token\("panel"\), BLUR\.pane, pageGround\(\)\)/.test(clean)) {
      problems.push("PreviewPanel rail Panel must ground its own surface through groundedSurface(token(\"panel\"), BLUR.pane, pageGround())");
    }
    if (!/<If when=\{railMounted\(\)\}>/.test(clean)) problems.push("PreviewPanel rail must keep both stacks mounted through <If when={railMounted()}>");
    if (/<If when=\{railRamps\(\)\.(top|bottom)\}\)>/.test(clean)) {
      problems.push("PreviewPanel rail must not toggle the stacks on the boolean railRamps().top/bottom");
    }
    if (!/reveal=\{\(\) => railProgress\("top"\)\}/.test(clean) || !/reveal=\{\(\) => railProgress\("bottom"\)\}/.test(clean)) {
      problems.push("PreviewPanel rail stacks must pass reveal={() => railProgress(dir)} with dir=\"top\"/\"bottom\"");
    }
  }
  for (const [name, source, fillPattern] of [
    ["ProgressiveBlur page", pbPage, null],
    ["Layout page", layoutPage, null],
    ["shell specimen", shellSpecimen, null],
  ]) {
    if (!source) continue;
    const code = stripComments(source);
    if (/rampBaseStyle|pb-stage-base|pb-edges-base|layout-blur-base|preview-blur-base/.test(code)) {
      problems.push(`${name} must not inject base overlay Views or rampBaseStyle`);
    }
    if (!/groundedFill\(/.test(code)) {
      problems.push(`${name} must ground its ramp host surface through groundedFill()`);
    }
  }
  // Rule (x): opaque non-native drawer/overlay fallback + Android always
  // blur-less (nsh#8715) + shell back routing (fix-shell-android-back-fallback).
  // A drawer/overlay floating over page content on a non-native backend is an
  // opaque readable fill (`nativeSidebarTint(true)` / `sidebarFill(true)`)
  // with no backdrop blur and no edge ramps; Android at every API level in
  // nsh 0.11.1 is blur-less (backdrop blur / glassEffect leaks hundreds of MB
  // of native heap, longbridge/nsh#8715): `backdropBlurAvailable()` is false
  // there, no material recipe carries a raw `backdropFilter`/`glassEffect`
  // without the central blur gate, `smallWindowTier` sends Android to the
  // fallback and `liquidTier` drops Android's native tier; each shell
  // registers one `BackHandler.on("press")` listener that closes its own
  // overlay first, then reports `props.onBack?.() === true` (`onBack?: () =>
  // boolean`). Native material and Mica paths stay untouched.
  if (blurGate) {
    const code = stripComments(blurGate);
    if (!/export function blurBlocked\(/.test(code) || !/os === "android"/.test(code) || !/os === "linux"/.test(code) || !/idiom === "terminal"/.test(code)) {
      problems.push("blur-gate: blurBlocked must name Android, Linux/GTK and terminal as blur-less hosts");
    }
    if (!/export function blurStyle\(/.test(code) || !/export function surfaceStyle\(/.test(code) || !/export function liveBlurBlocked\(/.test(code)) {
      problems.push("blur-gate: liveBlurBlocked/blurStyle/surfaceStyle are the single blur gate for every material recipe");
    }
  }
  // Rule (x) docs guard: current-tree docs must not repeat the pre-#179
  // Android claims. Frozen pre-sg-v2.14.1 migration-note paragraphs and the
  // nsh type-doc quote (attributed to the nsh docs in liquid-glass.md §2.1)
  // stay verbatim and are skipped as passages. The allowed marker must be on
  // the same line within 200 chars of the match; a wrapped next line is not
  // consulted, and a stale phrase split across lines is outside the line-level
  // guard (documented in rule (x)'s header comment).
  if (docs) {
    const stale = /Android API 31|Android below API 31|blur from API 31|Android 13\b|Android 12\b|Android API 33|web\/Windows\/Android|Windows\/Android|web\/Android/g;
    const allowed = /8715|blur-less|blurless|fallback|opaque|no blur|no host|not drawn|no backdrop|no glassEffect|no system|superseded/g;
    const nearAllowed = (line, at) => {
      for (const m of line.matchAll(allowed)) {
        if (Math.abs(m.index - at) <= 200) return true;
      }
      return false;
    };
    for (const [file, text] of Object.entries(docs)) {
      if (typeof text !== "string") continue;
      const lines = text.split("\n");
      let inTypeDocQuote = false;
      let inFrozenNote = false;
      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        if (file === "research/liquid-glass.md") {
          if (/The type documentation is explicit:/.test(line)) {
            inTypeDocQuote = true;
            continue;
          }
          if (/There is \*\*no `glassEffect` availability accessor\*\*/.test(line)) {
            inTypeDocQuote = false;
            continue;
          }
          if (inTypeDocQuote) continue;
        }
        if (file === "INTEGRATION.md") {
          if (inFrozenNote) {
            // Continuation lines of a frozen migration-note paragraph (indented
            // wrap lines and nested sub-bullets, and blank lines inside it);
            // any top-level line ends the paragraph and is checked normally.
            if (line === "" || /^\s{2,}/.test(line)) continue;
            inFrozenNote = false;
          }
          const note = /^- \*\*Migration notes for `(sg-v[^`]*?)`/.exec(line);
          if (note && note[1] !== "sg-v2.14.1") {
            inFrozenNote = true;
            continue;
          }
        }
        let reported = false;
        for (const hit of line.matchAll(stale)) {
          if (nearAllowed(line, hit.index)) continue;
          problems.push(`${file}:${i + 1} stale Android blur/glass claim (${hit[0]}) — Android is blur-less at every API level in nsh 0.11.1, longbridge/nsh#8715`);
          reported = true;
        }
        if (reported) continue;
      }
    }
  }
  // Rule (ae): nsh#9376 docs notes — current-tree docs must name the guide's
  // Liquid Glass rules and SG's documented desktop-showing exception (the
  // AppShell floating canvas / NativeShell / SmallWindow keep the macOS
  // `backdrop: "sidebar"` behindWindow material, with the frame-rate cost
  // noted unmeasured here). Checked on the current-tree AGENTS.md,
  // INTEGRATION.md and research/liquid-glass.md.
  if (docs) {
    const docsText = ["AGENTS.md", "INTEGRATION.md", "research/liquid-glass.md"]
      .map((file) => (typeof docs[file] === "string" ? docs[file] : ""))
      .join("\n");
    if (!/nsh#9376/.test(docsText)) {
      problems.push("docs must record the nsh#9376 Liquid Glass design guide (AGENTS.md / INTEGRATION.md / research/liquid-glass.md)");
    }
    if (!/no glass as large as the window|window-sized glass|not as large as the window/.test(docsText)) {
      problems.push("docs must name nsh#9376's rule: no glass as large as the window or a pane");
    }
    if (!/backdrop: "sidebar"/.test(docsText) || !/(exception|desktop-showing)/.test(docsText)) {
      problems.push("docs must record SG's desktop-showing window-material exception (macOS backdrop: \"sidebar\" on AppShell floating canvas / NativeShell / SmallWindow)");
    }
    if (!/(unmeasured|frame-rate cost|frames a second)/.test(docsText)) {
      problems.push("docs must note the window-material frame-rate cost is unmeasured here (nsh#9376's ~55 vs ~115 fps measurement)");
    }
  }
  if (progressiveBlur) {
    const clean = stripComments(progressiveBlur);
    const blur = functionDefinition(clean, "export function backdropBlurAvailable(");
    if (!blur) problems.push("progressive-blur: backdropBlurAvailable is missing");
    else {
      if (!/platform\.os === "android"/.test(blur) || !/return false/.test(blur)) {
        problems.push("backdropBlurAvailable must return false on Android at every API level (nsh#8715)");
      }
      if (/androidApiLevel|>= 31|>=\s*31/.test(blur)) {
        problems.push("backdropBlurAvailable must not keep an Android API-level check (Android is blur-less in nsh 0.11.1, nsh#8715)");
      }
      if (!/platform\.os === "linux"/.test(blur) || !/platform\.idiom === "terminal"/.test(blur)) {
        problems.push("backdropBlurAvailable must keep Linux/GTK and terminal as no-blur backends");
      }
    }
    const builder = functionDefinition(clean, "export function buildRows(");
    if (!builder || !/liveBlurBlocked\(\)/.test(builder)) {
      problems.push("buildRows must force the fallback mode on a blur-less live host (Android/Linux/terminal) even when mode \"blur\" is passed");
    }
  }
  if (materials) {
    const code = stripComments(materials);
    const recipes = ["pane", "panel", "popover", "floatingSurface", "floatingChrome", "control", "barSurface", "field", "primary"];
    // The recipe slice: from its declaration to the next top-level `export`.
    const sliceOf = (name) => {
      const at = code.indexOf(`export const ${name} =`);
      if (at < 0) return "";
      const next = code.indexOf("\nexport ", at + 1);
      return code.slice(at, next < 0 ? code.length : next);
    };
    for (const name of recipes) {
      const recipe = sliceOf(name);
      if (!recipe) {
        if (code.includes("export const pane =")) problems.push(`src/sg/materials.ts: ${name} is missing`);
        continue;
      }
      if (/backdropFilter: BLUR\./.test(recipe) && !/surfaceStyle\(|blurStyle\(|liveBlurBlocked\(\)/.test(recipe)) {
        problems.push(`materials ${name} must gate backdropFilter through surfaceStyle/blurStyle/liveBlurBlocked (no raw backdropFilter: BLUR.* — Android is blur-less, nsh#8715)`);
      }
      if (name === "floatingChrome" ? !/liveBlurBlocked\(\)/.test(recipe) : name !== "floatingSurface" && !/surfaceStyle\(/.test(recipe)) {
        problems.push(`materials ${name} must composite an opaque fill through the blur gate on blur-less hosts`);
      }
    }
    if (code.includes("function hudBlurAvailable(")) {
      const hud = functionDefinition(code, "function hudBlurAvailable(");
      if (!/blurBlocked\(/.test(hud)) problems.push("hudBlurAvailable must delegate to the shared blur gate (Android blur-less, nsh#8715)");
      if (/majorVersion|>= 31|>=\s*31/.test(hud)) problems.push("hudBlurAvailable must not keep a stale Android API 31 check");
    }
  }
  for (const [name, source] of [
    ["ai", ai],
    ["solid-ai", solid],
    ["liquid", liquid],
  ]) {
    if (!source) continue;
    const code = stripComments(source);
    if (/backdropFilter: BLUR\./.test(code) && !/liveBlurBlocked|surfaceStyle|blurStyle/.test(code)) {
      problems.push(`${name} must gate its backdropFilter through blur-gate (Android blur-less, nsh#8715)`);
    }
    if (name === "ai" && /surfaceStyle\(token\(\"(?:panel|popover|field|secondary)\"\), BLUR\./.test(code) === false) {
      problems.push("ai must gate its bubble/InputGroup glass surfaces through surfaceStyle (Android blur-less, nsh#8715)");
    }
    if (name !== "ai" && name !== "liquid" && /surfaceStyle\(/.test(code) === false && /backdropFilter/.test(code)) {
      problems.push(`${name} must use surfaceStyle/blurStyle for its glass panel`);
    }
  }
  for (const [name, source, expectGated] of [
    ["AppShell", shells.appShell || layoutSource, true],
    ["NativeShell", shells.nativeShell || nativeShellSource, true],
    ["UnifiedShell", shells.unifiedShell || unifiedShellSource, true],
  ]) {
    if (!source) continue;
    const code = stripComments(source);
    if (!/surfaceStyle\(|blurStyle\(|sidebarBlurCapable\(/.test(code)) problems.push(`${name} must gate its chrome/toolbar blur through surfaceStyle/blurStyle/sidebarBlurCapable`);
    if (/backdropFilter: BLUR\.pane/.test(code) && !/liveBlurBlocked\(\)/.test(code) && !/surfaceStyle\(/.test(code) && !/sidebarBlurCapable\(/.test(code)) {
      problems.push(`${name} raw backdropFilter: BLUR.pane must be behind a liveBlurBlocked()/surfaceStyle/blurStyle gate`);
    }
  }
  if (smallWindow) {
    const tier = block(stripComments(smallWindow), "export function smallWindowTier(", "\n}\n");
    if (!tier) problems.push("src/sg/small-window.tsx: smallWindowTier is missing");
    else {
      if (!/if \(host\.os === "android"\) return "fallback";/.test(tier)) {
        problems.push('smallWindowTier must send Android to the opaque fallback at every API level (nsh#8715)');
      }
      if (/\?\s*"android"|:\s*"android"|return "android"/.test(tier)) {
        problems.push("smallWindowTier must not keep an android tier (Android is blur-less in nsh 0.11.1, nsh#8715)");
      }
    }
    if (/export type SmallWindowTier = [^;]*"android"/.test(smallWindow)) {
      problems.push("SmallWindowTier must not keep an android member (Android is blur-less in nsh 0.11.1, nsh#8715)");
    }
    const frame = functionDefinition(stripComments(smallWindow), "function windowFrameStyle(");
    if (!frame || !/blurStyle\(/.test(frame) || !/liveBlurBlocked\(\)/.test(frame)) {
      problems.push("SmallWindow windowFrameStyle must gate blur/glassEffect through blurStyle/liveBlurBlocked");
    }
  }
  // Rule (ae): nsh#9376 — the colour is the tint: a native Liquid Glass surface
  // keeps a transparent backgroundColor and borderWidth 0, gets its tint from
  // the guide's calibration table (≤ 0.8; the single main action 0.88 / cap
  // 0.9), draws its own 0.5 px hairline + 0 6px 20px soft shadow (the light
  // line an inset in dark), and is plain "regular" while disabled. Held in
  // tests: liquid = transparent background + tint ≤ 0.8 (main action ≤ 0.9);
  // blur = backdropFilter + fill ≤ 0.8; a menu keeps its hairline and shadow,
  // light and dark.
  if (liquid) {
    const code = stripComments(liquid);
    const tier = functionDefinition(code, "function nativeMaterialTier(");
    if (!tier) problems.push("src/sg/kit/liquid.tsx: nativeMaterialTier is missing");
    else if (/"android"/.test(tier) || /33|else.*android/.test(tier)) {
      problems.push("liquid nativeMaterialTier must have no Android native tier (Android glassEffect leaks native heap, nsh#8715)");
    }
    const control = functionDefinition(code, "export function liquidControl(");
    if (!control) {
      problems.push("src/sg/kit/liquid.tsx: liquidControl is missing");
    } else {
      if (!/backgroundColor:\s*"transparent"/.test(control) || !/borderWidth:\s*0/.test(control)) {
        problems.push('liquidControl native tier must keep backgroundColor: "transparent" and borderWidth: 0 (nsh#9376: a fill over glass flattens it)');
      }
      if (!/liquidEdgeShadow\(dark\)/.test(control)) {
        problems.push("liquidControl must draw its own edge through liquidEdgeShadow(dark) (0.5 px hairline + 0 6px 20px soft shadow, inset light line in dark)");
      }
      if (!/glassTintColor:\s*opts\.selected \? token\("glass-state"\) : \(opts\.tint \?\? liquidTint\(tone, undefined, dark\)\)/.test(control)) {
        problems.push("liquidControl must put the colour in glassTintColor (selected glass-state, else the calibrated liquidTint(tone, undefined, dark))");
      }
      if (!/surfaceStyle\(fill, BLUR\.pane\)/.test(control) || !/surfaceStyle\(tint, BLUR\.pane\)/.test(control) || !/liveBlurBlocked\(\)/.test(control)) {
        problems.push("liquidControl's blur/fallback tiers must gate through surfaceStyle + liveBlurBlocked (Android blur-less, nsh#8715)");
      }
      const nativeBranch = block(control, "if (effect && !blocked)", "const blurTier");
      if (nativeBranch && /surfaceStyle\(/.test(nativeBranch)) {
        problems.push("liquidControl must not keep a surfaceStyle fill on the native glass branch (the colour is the tint)");
      }
    }
    const effect = functionDefinition(code, "export function liquidGlassEffect(");
    if (!effect || !/&& !disabled/.test(effect)) {
      problems.push('liquidGlassEffect must fall back to plain "regular" while disabled (a disabled control must not swell, nsh#9376)');
    }
    const txFor = functionDefinition(code, "export function liquidTintFor(");
    if (!txFor || !/LIQUID_TINT_TABLE/.test(txFor)) {
      problems.push("liquidTintFor must read the calibrated LIQUID_TINT_TABLE");
    }
    const table = /export const LIQUID_TINT_TABLE = \{[\s\S]*?\} as const;/.exec(code)?.[0] ?? "";
    const compact = table.replace(/\s+/g, "");
    for (const needle of [
      "menu:{light:0.34,dark:0.42}",
      "composer:{light:0.32,dark:0.58}",
      "composerTyping:{light:0.5,dark:0.64}",
      "quiet:{light:0.56,dark:0.08}",
      "tone:{light:0.2,dark:0.26}",
      "pill:{light:0.78,dark:0.72}",
      "main:{light:0.88,dark:0.88}",
    ]) {
      if (!compact.includes(needle)) {
        problems.push(`LIQUID_TINT_TABLE must carry the nsh#9376 starting alpha ${needle}`);
      }
    }
    if (!/export const LIQUID_GLASS_TINT_MAX = 0\.8;/.test(code)) problems.push("LIQUID_GLASS_TINT_MAX must be 0.8 (above it the glass is a flat fill, nsh#9376)");
    if (!/export const LIQUID_GLASS_TINT_MAIN_MAX = 0\.9;/.test(code)) problems.push("LIQUID_GLASS_TINT_MAIN_MAX must be 0.9 for the main action (nsh#9376)");
    const edge = functionDefinition(code, "export function liquidEdgeShadow(");
    if (!edge || !/0 0 0 0\.5px/.test(edge) || !/0 6px 20px/.test(edge) || !/inset 0 0 0 0\.5px/.test(edge)) {
      problems.push("liquidEdgeShadow must draw one 0.5 px hairline and one 0 6px 20px soft shadow, the light line an inset in dark (nsh#9376)");
    }
    const pop = functionDefinition(code, "export function liquidPopover(");
    if (!pop) {
      problems.push("src/sg/kit/liquid.tsx: liquidPopover is missing");
    } else {
      if (!/backgroundColor:\s*"transparent"/.test(pop) || !/borderWidth:\s*0/.test(pop)) {
        problems.push('liquidPopover native tier must keep backgroundColor: "transparent" and borderWidth: 0 (nsh#9376)');
      }
      const popNative = block(pop, "if (effect && !blocked)", "if (opts.tier === \"css\"");
      if (!/boxShadow:\s*liquidEdgeShadow\(dark\)/.test(popNative)) {
        problems.push("liquidPopover must keep its own hairline + soft shadow through liquidEdgeShadow(dark) in both appearances (nsh#9376)");
      }
      if (!/glassTintColor:\s*opts\.tint \?\? liquidTintFor\("menu", dark\)/.test(pop)) {
        problems.push('liquidPopover must put the menu tint (0.34 / 0.42) in glassTintColor: liquidTintFor("menu", dark)');
      }
      if (!/surfaceStyle\(liquidBlurPopoverFill\(\), BLUR\.pane\)/.test(pop) || !/surfaceStyle\(token\("popover"\), BLUR\.pane\)/.test(pop) || !/liveBlurBlocked\(\)/.test(pop)) {
        problems.push("liquidPopover's blur/fallback tiers must gate through surfaceStyle + liveBlurBlocked (Android blur-less, nsh#8715)");
      }
      if (!/liquidGlassEffect\(opts\.tier, opts\.material, false\)/.test(pop)) {
        problems.push("liquidPopover must not request interactive glass (a popup is not a pressable control)");
      }
      const popNativeBranch = block(pop, "if (effect && !blocked)", "if (opts.tier === \"css\"");
      if (popNativeBranch && /surfaceStyle\(/.test(popNativeBranch)) {
        problems.push("liquidPopover must not keep a surfaceStyle fill on the native glass branch (the colour is the tint, nsh#9376)");
      }
    }
    // LiquidButton's seam: the pure liquidButtonControl recipe passes the
    // component's disabled/interactive/selected/tint wiring to liquidControl,
    // and LiquidButton calls it (not liquidControl directly) — a mutation
    // dropping disabled/interactive from the call fails here.
    const btnRecipe = functionDefinition(code, "export function liquidButtonControl(");
    if (!btnRecipe) {
      problems.push("src/sg/kit/liquid.tsx: liquidButtonControl is missing (LiquidButton's pure recipe seam)");
    } else {
      for (const key of ["disabled: Boolean(opts.disabled)", "interactive: opts.interactive", "selected: opts.selected", "tint: opts.tint", "material: opts.material", "shape: opts.shape", "dark: opts.dark"]) {
        if (!btnRecipe.includes(key)) problems.push(`liquidButtonControl must forward ${key} to liquidControl`);
      }
      if (!/return liquidControl\(\{/.test(btnRecipe)) problems.push("liquidButtonControl must return liquidControl(...)");
    }
    const btn = functionDefinition(code, "export function LiquidButton(");
    if (!btn) {
      problems.push("src/sg/kit/liquid.tsx: LiquidButton is missing");
    } else {
      if (!/liquidButtonControl\(\{/.test(btn)) problems.push("LiquidButton must build its surface through liquidButtonControl(...)");
      for (const key of ["disabled: Boolean(props.disabled)", "interactive: props.interactive", "selected: props.selected", "tint: props.tint"]) {
        if (!btn.includes(key)) problems.push(`LiquidButton must pass ${key} to liquidButtonControl`);
      }
    }
    // Fallback/unknown tier: keep the Solid Glass token tint behind liquidTintFallback.
    if (!/function liquidTintFallback\(/.test(code)) {
      problems.push("liquidTintFallback must keep the Solid Glass token tint for fallback tiers");
    }
  }
  if (shellCore) {
    const clean = stripComments(shellCore);
    const capable = functionDefinition(clean, "export function sidebarBlurCapable(");
    if (!capable) problems.push("shell-core: sidebarBlurCapable is missing");
    else {
      if (!/backdropBlurAvailable\(\)/.test(capable) || !/explicitNativeGlass !== false/.test(capable)) {
        problems.push("sidebarBlurCapable must combine backdropBlurAvailable() with explicitNativeGlass !== false");
      }
    }
  }
  for (const [name, source, opaqueFlag, blurExpr, drawerFlag, panelFlag, ownFlag] of [
    ["AppShell", shells.appShell || layoutSource, "const drawerOpaque = () => !nativeGlass;", "isDrawer() && drawer() && drawerOpaque() ? \"off\" : props.sidebarBlur", "isDrawer() && drawer()", "inDrawer && drawerOpaque()", "const own = isDrawer() && drawer();"],
    ["NativeShell", shells.nativeShell || nativeShellSource, "const drawerOpaque = () => !nativeGlass;", "mode() === \"drawer\" && drawer() && drawerOpaque() ? \"off\" : props.sidebarBlur", "mode() === \"drawer\" && drawer()", "inDrawer && drawerOpaque()", "const own = mode() === \"drawer\" && drawer();"],
    ["UnifiedShell", shells.unifiedShell || unifiedShellSource, "const overlayOpaque = () => overlay() && !nativeGlass;", "overlayOpaque() ? \"off\" : props.sidebarBlur", "overlay() && pinned()", "overlayOpaque()", "const own = overlay() && pinned();"],
  ]) {
    if (!source) continue;
    const code = stripComments(source);
    if (!/onBack\?: \(\) => boolean;/.test(code)) {
      problems.push(`${name}Props must declare the optional onBack?: () => boolean prop`);
    }
    if (!/import \{ BackHandler \} from "nsh\/mobile";/.test(code)) {
      problems.push(`${name} must import BackHandler from \"nsh/mobile\"`);
    }
    if (!/effect\(\(\) => \{[\s\S]*?const stop = BackHandler\.on\("press", \(\) => \{/.test(code) || !/return stop;\s*\}\);/.test(code)) {
      problems.push(`${name} must register one BackHandler.on(\"press\") listener in an effect and return its stop function`);
    }
    if ((code.match(/BackHandler\.on\("press"/g) ?? []).length !== 1) {
      problems.push(`${name} must register exactly one BackHandler.on(\"press\") listener`);
    }
    // Registration rule (`https://nsh.dev/docs/navigation/`): the listener is
    // registered only while the shell may take the press — its own overlay is
    // open OR the caller passed `onBack`. With neither, the effect returns
    // before `BackHandler.on("press")` so nsh's default back and Android's
    // predictive-back preview are untouched.
    const backEffect = code.match(/effect\(\(\) => \{[\s\S]*?BackHandler\.on\("press"[\s\S]*?return stop;\s*\}\);/)?.[0] ?? "";
    if (!backEffect.includes(ownFlag)) {
      problems.push(`${name} back effect must read its own overlay state before registering (${ownFlag})`);
    }
    if (!/const host = Boolean\(props\.onBack\);/.test(backEffect)) {
      problems.push(`${name} back effect must read props.onBack into host before registering (const host = Boolean(props.onBack);)`);
    }
    if (!/if \(!own && !host\) return;/.test(backEffect)) {
      problems.push(`${name} back effect must return before BackHandler.on("press") when neither the overlay is open nor onBack is provided (if (!own && !host) return;)`);
    }
    if (backEffect.indexOf("if (!own && !host) return;") > backEffect.indexOf("BackHandler.on(\"press\"")) {
      problems.push(`${name} back effect guard must come before BackHandler.on("press")`);
    }
    if (!code.includes(opaqueFlag)) {
      problems.push(`${name} must derive its opaque fallback flag (${opaqueFlag})`);
    }
    if (!code.includes(blurExpr)) {
      problems.push(`${name} must disable the sidebar ramps while its non-native fallback overlay is open (${blurExpr})`);
    }
    if (!new RegExp(`if \\(${drawerFlag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\) \\{[^}]*return true;`).test(backEffect)) {
      problems.push(`${name} must close its own overlay in the back listener before calling onBack (${drawerFlag})`);
    }
    if (!/return props\.onBack\?\.\(\) === true;/.test(backEffect)) {
      problems.push(`${name} back listener must return props.onBack?.() === true so false falls through`);
    }
    if (name === "UnifiedShell" && !/pinned\.set\(false\);\s*props\.onCollapsedChange\?\.\(true\);/.test(backEffect)) {
      problems.push(`${name} overlay close on back must report onCollapsedChange(true)`);
    }
    if (name !== "UnifiedShell") {
      const panelBranch = new RegExp(`${panelFlag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\?\\s*\\{\\s*backgroundColor:\\s*(?:nativeSidebarTint\\(true\\)|sidebarFill\\(true\\))\\s*\\}`);
      if (!panelBranch.test(code)) {
        problems.push(`${name} non-native drawer/overlay fallback branch must paint the opaque nativeSidebarTint(true) fill (inDrawer && drawerOpaque() -> nativeSidebarTint(true))`);
      }
    } else {
      const overlayBranch = /overlayOpaque\(\)\s*\?\s*\{\s*backgroundColor:\s*sidebarFill\(true\)\s*\}/;
      if (!overlayBranch.test(code)) {
        problems.push("UnifiedShell non-native overlay sidebar branch must paint the opaque sidebarFill(true) fill");
      }
    }
    if (/inDrawer\s*\?\s*\{\s*backgroundColor:\s*token\("sidebar"\)/.test(code)) {
      problems.push(`${name} non-native drawer must not fall back to the translucent token("sidebar") fill`);
    }
    if (name === "NativeShell" && !/\.\.\.\(nativeGlass \? \{\} : \{ backgroundColor: nativeSidebarTint\(true\) \}\)/.test(code)) {
      problems.push("NativeShell non-native drawer wrapper must paint the opaque nativeSidebarTint(true) fill so safe-area strips are not raw page content");
    }
  }
  // Rule (ab): NativeShell keeps the first-level navigation in the left
  // sidebar on every desktop platform, Windows included (Owner 2026-12-29,
  // issue #198). No horizontal top strip mode.
  if (shells.nativeShell) {
    const clean = stripComments(shells.nativeShell);
    if (!/type ShellMode = "full" \| "collapsed" \| "drawer" \| "mobile";/.test(clean)) {
      problems.push("NativeShell ShellMode must be full/collapsed/drawer/mobile (no horizontal strip mode)");
    }
    if (/\"horizontal\"|===\s*"horizontal"|return\s+"horizontal"/.test(clean)) {
      problems.push("NativeShell must not keep a horizontal strip mode (Windows uses the left sidebar)");
    }
    if (/native-nav-strip|navStrip|stripButton/.test(clean)) {
      problems.push("NativeShell must not render the native-nav-strip horizontal top strip");
    }
    if (/platform\.os\s*===\s*"windows"\s*\)\s*return/.test(clean)) {
      problems.push("NativeShell mode() must not branch on platform.os === \"windows\" (Windows uses the same left sidebar modes as macOS)");
    }
    const modeBlock = functionDefinition(clean, "const mode = (): ShellMode =>");
    if (!modeBlock || !/if \(isMobile\(\)\) return "mobile";/.test(modeBlock) || !/if \(width < 760 \|\| horizontalSizeClass\(\) === "compact"\) return "drawer";/.test(modeBlock) || !/return pinned\(\) \? "full" : "collapsed";/.test(modeBlock)) {
      problems.push("NativeShell mode() must keep mobile → drawer (<760/compact) → full/collapsed (pinned) with no Windows branch");
    }
  }
  if (windowSource) {
    const clean = stripComments(windowSource);
    if (!/export function nativeToolbarBrandShown\(\s*mode: "full" \| "collapsed" \| "drawer" \| "mobile",/.test(clean)) {
      problems.push("nativeToolbarBrandShown mode union must be full/collapsed/drawer/mobile (no horizontal member)");
    }
    const brandFn = functionDefinition(clean, "export function nativeToolbarBrandShown(");
    if (!brandFn || /"horizontal"/.test(brandFn)) {
      problems.push("nativeToolbarBrandShown must not know a horizontal mode (Windows has a left sidebar)");
    }
  }
  // Rule (ac): edgeFade — immersive list edges (feat-sg-edge-fade, Owner
  // 2026-12-31, issue #206). `edgeFadeMask` is the pure vertical mask recipe
  // (percentage-only stops, `linear-gradient(to bottom, ...)`, 0 fade omits
  // its transparent stop, 0/0 undefined, clamped 0..100 with no calc()/px);
  // `edgeFadeMaskFor` derives the mask from the measured list over
  // rampMounted/rampProgress; `EdgeFade` applies it to the viewport wrapper as
  // `maskImage`; the three shells and the public PreviewPanel accept an
  // additive `edgeFade?: boolean` defaulting to false and apply the mask on
  // the nav viewport (wired even with `sidebarBlur="off"`).
  if (progressiveBlur) {
    const clean = stripComments(progressiveBlur);
    const maskFn = functionDefinition(clean, "export function edgeFadeMask(");
    if (!maskFn) problems.push("progressive-blur: edgeFadeMask is missing");
    else {
      if (!/top: number;/.test(clean) || !/bottom: number;/.test(clean)) {
        problems.push("edgeFadeMask input must carry top and bottom fade percentages (top: number; bottom: number)");
      }
      if (!/linear-gradient\(to bottom,/.test(maskFn)) {
        problems.push("edgeFadeMask must build a vertical linear-gradient(to bottom, ...) mask");
      }
      if (/calc\(/.test(maskFn) || /\d+px|\d+pt|\d+rem/.test(maskFn)) {
        problems.push("edgeFadeMask must use percentage-only stops (no calc(), no px/pt/rem) so nsh's gradient parser accepts it");
      }
      if (!/if \(top === 0 && bottom === 0\) return undefined;/.test(maskFn)) {
        problems.push("edgeFadeMask must return undefined for a 0/0 fade (fitting list draws no mask)");
      }
      if (!/stops\.push\(top > 0 \? `black \$\{pct\(top\)\}` : "black 0%"\);/.test(maskFn)) {
        problems.push("edgeFadeMask must omit transparent 0% when top is 0 (starts opaque black 0%)");
      }
      if (!/stops\.push\("transparent 100%"\);/.test(maskFn) || !/if \(bottom > 0\) \{/.test(maskFn)) {
        problems.push("edgeFadeMask must fade the bottom edge toward transparent 100% only when bottom > 0");
      }
      if (!/Number\.isFinite\(n\) \? Math\.min\(100, Math\.max\(0, n\)\) : 0/.test(clean)) {
        problems.push("edgeFadeMask must clamp fades to 0..100 and treat non-finite values as 0");
      }
      if (!/top \+ bottom > 100/.test(maskFn)) {
        problems.push("edgeFadeMask must clamp top + bottom to 100% so the opaque band never inverts");
      }
    }
    const forFn = functionDefinition(clean, "export function edgeFadeMaskFor(");
    if (!forFn) problems.push("progressive-blur: edgeFadeMaskFor is missing");
    else {
      if (!/clampSidebarBlurHeight\(input\.height\)/.test(forFn)) {
        problems.push("edgeFadeMaskFor must clamp the fade depth with clampSidebarBlurHeight (8-48, default 18)");
      }
      if (!/if \(!rampMounted\(state\)\) return undefined;/.test(forFn)) {
        problems.push("edgeFadeMaskFor must return undefined when the list does not overflow (rampMounted)");
      }
      if (!/rampProgress\(\{ \.\.\.state, height, dir: "top" \}\)/.test(forFn) || !/rampProgress\(\{ \.\.\.state, height, dir: "bottom" \}\)/.test(forFn)) {
        problems.push("edgeFadeMaskFor must derive top and bottom fades from rampProgress (top: offset/height, bottom: (content - offset - viewport)/height)");
      }
      if (!/Math\.min\(50, \(height \/ state\.viewportHeight\) \* 100\)/.test(forFn)) {
        problems.push("edgeFadeMaskFor must convert the fade depth to a percentage of the viewport and cap each edge at 50%");
      }
      if (!/return edgeFadeMask\(/.test(forFn)) {
        problems.push("edgeFadeMaskFor must delegate to edgeFadeMask for the mask string");
      }
      if (/liveBlurBlocked|backdropBlurAvailable|backdropFilter/.test(forFn)) {
        problems.push("edgeFadeMaskFor must be independent of blur availability (maskImage draws on blur-less hosts; GPUI drops it)");
      }
    }
    const edgeFn = functionDefinition(clean, "export function EdgeFade(");
    if (!edgeFn) problems.push("progressive-blur: EdgeFade component is missing");
    else {
      if (!/props\.enabled && !props\.enabled\(\)/.test(edgeFn) || !/edgeFadeMaskFor\(props\.state\(\)\)/.test(edgeFn)) {
        problems.push("EdgeFade must read its state accessor and enabled opt-in (no mask when disabled)");
      }
      if (!/accessibilityValue=\{\{ text: mask\(\) \?\? "none" \}\}/.test(edgeFn)) {
        problems.push("EdgeFade must expose its mask (or \"none\") as accessibilityValue.text so a headless test can read it");
      }
      if (!/style=\{edgeFadeViewStyle\(mask\(\), props\.style\)\}/.test(edgeFn)) {
        problems.push("EdgeFade must build its wrapper style through edgeFadeViewStyle(mask(), props.style) (maskImage applied on the viewport wrapper)");
      }
      const viewStyleFn = functionDefinition(clean, "export function edgeFadeViewStyle(");
      if (!viewStyleFn) problems.push("progressive-blur: edgeFadeViewStyle is missing");
      else {
        if (!/mask: string \| undefined/.test(viewStyleFn) || !/\.\.\.\(mask \? \{ maskImage: mask \} : \{\}\)/.test(viewStyleFn)) {
          problems.push("edgeFadeViewStyle must add maskImage only when a mask exists (no maskImage key on a fit/disabled host)");
        }
        if (!/export function edgeFadeViewStyle\(mask: string \| undefined, base\?: object\): object/.test(clean)) {
          problems.push("edgeFadeViewStyle must be a pure exported helper (mask, base?) => object, unit-testable without a renderer");
        }
      }
      if (!/Testability boundary|unit-tested through `edgeFadeViewStyle`/.test(clean) && !/blocked|Testability/.test(edgeFn)) {
        // the doc note is on the component comment; probe the source contract below
      }
      if (/motion\(|transition/.test(edgeFn)) {
        problems.push("EdgeFade must not animate the mask (static per state; no motion tokens)");
      }
      if (/backdropFilter/.test(edgeFn)) {
        problems.push("EdgeFade must not use backdropFilter (it is a maskImage fade, not a blur)");
      }
    }
    if (!/export type EdgeFadeProps = \{[\s\S]*?state: \(\) => EdgeFadeInput;/.test(clean) || !/enabled\?: \(\) => boolean;/.test(clean)) {
      problems.push("EdgeFadeProps must declare state: () => EdgeFadeInput and the optional enabled?: () => boolean opt-in");
    }
  }
  if (shellCore) {
    const clean = stripComments(shellCore);
    if (!/edgeFade: \(\) => boolean;/.test(clean) || !/edgeState: \(\) => EdgeFadeInput;/.test(clean)) {
      problems.push("SidebarBlurBindings must expose edgeFade() and edgeState()");
    }
    const useFn = functionDefinition(clean, "export function useSidebarBlur(");
    if (useFn) {
      if (!/const edgeFade = \(\): boolean => opts\.edgeFade\?\.\(\) === true;/.test(useFn)) {
        problems.push("useSidebarBlur must read edgeFade through its accessor (default false)");
      }
      if (!/const edgeState = \(\): EdgeFadeInput => \(\{ offsetY: offsetY\(\), contentHeight: contentHeight\(\), viewportHeight: viewportHeight\(\), height: height\(\) \}\);/.test(useFn)) {
        problems.push("useSidebarBlur edgeState must read the measured offset/content/viewport and the clamped height");
      }
      if (!/edgeFade\?: \(\) => boolean;/.test(clean)) {
        problems.push("useSidebarBlur opts must declare the optional edgeFade accessor");
      }
    }
    const measuringFn = /const measuring = computed\(\(\) => setting\(\) !== "off" \|\| edgeFade\(\)\);/.test(clean);
    const resetEffect = /effect\(\(\) => \{\s*if \(measuring\(\) && untracked\(\(\) => offsetY\(\)\) !== 0\) offsetY\.set\(0\);\s*\}\);/.test(clean);
    if (!measuringFn) {
      problems.push("useSidebarBlur must declare measuring as a computed memo (computed(() => setting() !== \"off\" || edgeFade())) so same-while-measuring toggles do not notify");
    }
    if (!resetEffect) {
      problems.push("useSidebarBlur must reset the measured offset only on the measuring() false->true transition (effect(() => { if (measuring() && untracked(() => offsetY()) !== 0) offsetY.set(0); })) — an unconditional reset snaps a mid-scroll ramp/mask to the top on blur auto<->always<->off");
    }
  }
  for (const [name, source, fadeId] of [
    ["AppShell", shells.appShell || layoutSource, "sg-shell-rail-edge-fade"],
    ["NativeShell", shells.nativeShell || nativeShellSource, "native-sidebar-edge-fade"],
    ["UnifiedShell", shells.unifiedShell || unifiedShellSource, "unified-sidebar-edge-fade"],
  ]) {
    if (!source) continue;
    const code = stripComments(source);
    if (!/edgeFade\?: boolean;/.test(code)) {
      problems.push(`${name}Props must declare the additive optional edgeFade?: boolean prop`);
    }
    if (!code.includes("edgeFade: () => props.edgeFade === true,")) {
      problems.push(`${name} must pass edgeFade: () => props.edgeFade === true into useSidebarBlur (default false)`);
    }
    if (!code.includes('blur.setting() === "off" && !blur.edgeFade()') || !code.includes('blur.setting() !== "off" || blur.edgeFade()')) {
      problems.push(`${name} must keep the nav measurements wired when edgeFade is true even with sidebarBlur="off" (blur.setting() === "off" && !blur.edgeFade() / blur.setting() !== "off" || blur.edgeFade())`);
    }
    const edgeUse = code.match(/<EdgeFade[\s\S]*?<\/EdgeFade>/)?.[0] ?? "";
    if (!edgeUse) {
      problems.push(`${name} must wrap its nav Scroll viewport in <EdgeFade>`);
    } else {
      if (!edgeUse.includes("state={blur.edgeState}") || !edgeUse.includes("enabled={blur.edgeFade}")) {
        problems.push(`${name} EdgeFade must take state={blur.edgeState} and enabled={blur.edgeFade}`);
      }
      if (!/style=\{\{ flex: 1, minHeight: 0 \}\}/.test(edgeUse)) {
        problems.push(`${name} EdgeFade wrapper must keep the viewport box style ({ flex: 1, minHeight: 0 })`);
      }
      const fadeAt = edgeUse.indexOf("<EdgeFade");
      const scrollAt = edgeUse.indexOf("<Scroll");
      if (!(fadeAt >= 0 && scrollAt > fadeAt)) {
        problems.push(`${name} EdgeFade must wrap the Scroll (EdgeFade opens before Scroll)`);
      }
      if (!edgeUse.includes(fadeId) && !edgeUse.includes("-edge-fade`")) {
        problems.push(`${name} EdgeFade wrapper must derive its derived testID (${fadeId})`);
      }
    }
  }
  if (previewPanel) {
    const clean = stripComments(previewPanel);
    if (!/readonly edgeFade\?: boolean;/.test(clean)) {
      problems.push("PreviewPanelProps must declare the additive optional edgeFade?: boolean prop (default false)");
    }
    if (!/const railEdgeFade = \(\): boolean => props\.edgeFade === true;/.test(clean)) {
      problems.push("PreviewPanel must read edgeFade through its accessor (default false)");
    }
    if (!/const railEdgeState = \(\): EdgeFadeInput => \(\{ offsetY: railOffset\(\), contentHeight: railContent\(\), viewportHeight: railViewport\(\), height: RAIL_BLUR_HEIGHT \}\);/.test(clean)) {
      problems.push("PreviewPanel rail edge fade must read the measured rail offset/content/viewport and RAIL_BLUR_HEIGHT");
    }
    const edgeUse = clean.match(/<EdgeFade[\s\S]*?<\/EdgeFade>/)?.[0] ?? "";
    if (!edgeUse) problems.push("PreviewPanel must wrap its rail Scroll viewport in <EdgeFade>");
    else {
      if (!edgeUse.includes("enabled={railEdgeFade}") || !edgeUse.includes("state={railEdgeState}")) {
        problems.push("PreviewPanel EdgeFade must take enabled={railEdgeFade} and state={railEdgeState}");
      }
      if (!/testID=\{`\$\{prefix\(\)\}-rail-edge-fade`\}/.test(edgeUse)) {
        problems.push("PreviewPanel EdgeFade testID must derive as `${prefix()}-rail-edge-fade`");
      }
      if (edgeUse.indexOf("<EdgeFade") > edgeUse.indexOf("<Scroll")) {
        problems.push("PreviewPanel EdgeFade must wrap the rail Scroll (EdgeFade opens before Scroll)");
      }
    }
  }
  // Rule (ad): one unified header block per shell — the brand lives in the
  // top header (never the sidebar body or its overlay), `brandMode` selects
  // none / logo / full (default full, mark only on narrow bars), and the page
  // title block is centered in the middle region on wide desktops with a
  // left-aligned narrow fallback. (feat-sg-shell-header-brand, issue #206.)
  if (windowSource) {
    const clean = stripComments(windowSource);
    const brandFn = functionDefinition(clean, "export function nativeToolbarBrandShown(");
    if (!brandFn || !/return true;/.test(brandFn) || /mode !== "full"/.test(brandFn)) {
      problems.push("nativeToolbarBrandShown must return true for every mode (feat-sg-native-topbar-brand: the main toolbar row always carries the brand)");
    }
    const fitFn = functionDefinition(clean, "export function shellSidebarBrandForm(");
    if (!fitFn) {
      problems.push("window.ts: shellSidebarBrandForm is missing (the sidebar-pane brand fitting helper)");
    } else {
      if (!/if \(opts\.mode === "none"\) return "none";/.test(fitFn) || !/if \(opts\.mode === "logo" \|\| opts\.narrow\) return "logo";/.test(fitFn)) {
        problems.push("shellSidebarBrandForm must keep none for brandMode none, logo for logo/narrow");
      }
      if (!/Number\.isFinite\(opts\.leftInset\)/.test(fitFn) || !/leftInset/.test(fitFn)) {
        problems.push("shellSidebarBrandForm must subtract the runtime titleBar().left inset (treating non-finite as 0) from the pane's leftover room");
      }
      if (!/const slot = opts\.slot \? SHELL_BRAND_SLOT_WIDTH : 0;/.test(fitFn)) {
        problems.push("shellSidebarBrandForm must reserve room for a sidebarHeader slot");
      }
      if (!/leftover >= full \? "full" : "logo"/.test(fitFn)) {
        problems.push("shellSidebarBrandForm must return full only when the leftover room holds the full brand block, else logo");
      }
    }
  }
  if (shellCore) {
    const clean = stripComments(shellCore);
    if (!/export type ShellBrandMode = "none" \| "logo" \| "full";/.test(clean)) {
      problems.push("shell-core must export ShellBrandMode = \"none\" | \"logo\" | \"full\"");
    }
    if (!/export const DEFAULT_BRAND_MODE: ShellBrandMode = "full";/.test(clean)) {
      problems.push("shell-core DEFAULT_BRAND_MODE must be the default \"full\" brand mode");
    }
    const blockFn = functionDefinition(clean, "export function ShellBrandBlock(");
    if (!blockFn) problems.push("shell-core: ShellBrandBlock is missing (the shared brand block helper)");
    else {
      if (!/if \(mode === "none"\) return "none";/.test(blockFn) || !/if \(mode === "logo" \|\| props\.compact\?\.\(\)\) return "logo";/.test(blockFn) || !/return "full";/.test(blockFn)) {
        problems.push("ShellBrandBlock must resolve none / logo (and compact) / full in that order");
      }
      if (!/shellBrandMark\(props\.brand, props\.size, props\.markTestID\)/.test(blockFn)) {
        problems.push("ShellBrandBlock must draw the skin mark through shellBrandMark(brand, size, markTestID)");
      }
      if (!/<View style=\{\{ flexShrink: 0, flexDirection: "row", alignItems: "center" \}\}>\{shellBrandMark\(props\.brand, props\.size, props\.markTestID\)\}<\/View>/.test(blockFn)) {
        problems.push("ShellBrandBlock must wrap the mark in a non-shrinking flexShrink: 0 holder so a narrow brand wrapper never collapses the mark to width 0");
      }
      if (!/<View style=\{\{ gap: 0, minWidth: 0, flexShrink: 1 \}\}>/.test(blockFn)) {
        problems.push("ShellBrandBlock title column must be shrinkable (minWidth: 0, flexShrink: 1) so a long brand name ellipsizes instead of overflowing the pane");
      }
      if (!/<If when=\{show\(\) === "full"\}>/.test(blockFn) || !/\{props\.brand\(\)\.name\}/.test(blockFn) || !/\{props\.brand\(\)\.subtitle \?\? ""\}/.test(blockFn)) {
        problems.push("ShellBrandBlock full mode must draw the brand name and optional subtitle beside the mark");
      }
    }
  }
  for (const [shellName, key, prefix] of [
    ["AppShell", "appShell", "sg"],
    ["NativeShell", "nativeShell", "native"],
    ["UnifiedShell", "unifiedShell", "unified"],
  ]) {
    const source = shells[key] ?? "";
    if (!source) continue;
    const code = stripComments(source);
    if (!/brandMode\?: ShellBrandMode;/.test(code)) {
      problems.push(`${shellName} props must declare optional brandMode?: ShellBrandMode`);
    }
    if (!/const brandMode = \(\) => shellBrandMode\(props\.brandMode\);/.test(code)) {
      problems.push(`${shellName} must read brandMode through shellBrandMode(props.brandMode) (default full)`);
    }
    if (!/import \{[^}]*\bShellBrandBlock\b[^}]*\} from "\.\/shell-core";/.test(source)) {
      problems.push(`${shellName} must import ShellBrandBlock from the shared shell-core`);
    }
    if (/\bbrandRow\b/.test(code)) {
      problems.push(`${shellName} must not keep a sidebar brandRow (the brand lives in the top header)`);
    }
    if (!new RegExp(`<ShellBrandBlock[^]*?markTestID="${prefix}-brand-mark"`).test(code)) {
      problems.push(`${shellName} must render ShellBrandBlock with its own mark testID (${prefix}-brand-mark)`);
    }
  }
  if (shells.appShell) {
    const clean = stripComments(shells.appShell);
    const barBlock = block(clean, "const barContent = (", "const barStyle = () =>");
    if (!barBlock) problems.push("AppShell barContent is missing");
    else {
      if (!/testID="sg-bar-left"/.test(barBlock) || !/testID="sg-bar-brand"/.test(barBlock)) {
        problems.push("AppShell bar left cluster must hold the toggle and the brand block (sg-bar-left / sg-bar-brand)");
      }
      if (barBlock.indexOf('testID="sg-bar-left"') > barBlock.indexOf('testID="sg-bar-brand"')) {
        problems.push("AppShell bar left cluster must be [toggle][brand block][toolbarLeading] (sg-bar-brand inside sg-bar-left)");
      }
      if (!/<If when=\{brandShown\(\)\}>\s*<View testID="sg-bar-brand"/.test(barBlock)) {
        problems.push("AppShell bar brand must be gated on brandShown() (brandMode !== \"none\")");
      }
      if (!/compact=\{narrowBar\}/.test(barBlock)) {
        problems.push("AppShell brand block must shrink to the mark on a narrow/compact bar (compact={narrowBar} — not the pinned rail state)");
      }
      if (!/testID="sg-shell-title-region"/.test(barBlock) || !/justifyContent: titleCentered\(\) \|\| hasTopBar\(\) \? "center" : "flex-start"/.test(barBlock)) {
        problems.push("AppShell title region must center on wide widths and left-align on narrow/drawer ones");
      }
      if (!/titleCentered\(\) \? \{ textAlign: "center" \} : \{\}/.test(barBlock)) {
        problems.push("AppShell centered title/subtitle must set textAlign center on wide widths");
      }
      if (!/testID="sg-shell-title-block"/.test(barBlock) || /titleCentered\(\) \? \{\} : \{ flex: 1 \}/.test(barBlock)) {
        problems.push("AppShell title column must be content-sized (sg-shell-title-block, never flex:1) so its frame center is the content's center");
      }
    }
    if (!/const brandShown = \(\) => brandMode\(\) !== "none";/.test(clean)) {
      problems.push("AppShell must gate the bar brand on brandShown() (brandMode !== \"none\")");
    }
    if (!/const titleCentered = \(\) => titleShown\(\) && !hasTopBar\(\) && !narrowBar\(\);/.test(clean)) {
      problems.push("AppShell must center only the plain wide title block (titleCentered = titleShown && !hasTopBar && !narrowBar)");
    }
    const railHeaderBlock = block(clean, "const railHeader = (full: () => boolean, inDrawer: boolean) => (", "const railPanel = (");
    if (!railHeaderBlock) problems.push("AppShell railHeader is missing");
    else if (/brandRow|ShellBrandBlock|brandShown/.test(railHeaderBlock)) {
      problems.push("AppShell railHeader overlay must carry the search row only (no brand block in the rail)");
    }
    if (!/const railHeaderHeight = \(full: boolean, withSearch = false\) =>\s*railPanelPadding\(full\) \+ \(withSearch \? RAIL_HEADER_PAD_TOP \+ RAIL_SEARCH_HEIGHT \+ RAIL_SEARCH_MARGIN_BOTTOM : 0\) \+ RAIL_HEADER_GAP;/.test(clean)) {
      problems.push("AppShell railHeaderHeight must be the search-only overlay height (no brand row height)");
    }
  }
  if (shells.nativeShell) {
    const clean = stripComments(shells.nativeShell);
    const sidebarHeaderBlock = block(clean, "const sidebarHeaderBar = (", "// A split title bar:");
    if (!sidebarHeaderBlock) problems.push("NativeShell sidebarHeaderBar is missing");
    else {
      // feat-sg-native-topbar-brand: the sidebar TitleBar pane keeps ONLY the
      // collapse toggle + sidebarHeader slot — no brand (the main toolbar row
      // carries it on every mode).
      if (/native-sidebar-brand|ShellBrandBlock|sidebarBrandMode|brandShown/.test(sidebarHeaderBlock)) {
        problems.push("NativeShell sidebar TitleBar pane must carry only the collapse toggle and the sidebarHeader slot (no brand block: the toolbar carries the brand)");
      }
      if (!/testID="native-sidebar-header"/.test(sidebarHeaderBlock) || !/testID="native-sidebar-slot"/.test(sidebarHeaderBlock)) {
        problems.push("NativeShell sidebar TitleBar pane must keep native-sidebar-header and native-sidebar-slot");
      }
      if (!/<View style=\{\{ flexShrink: 0, flexDirection: "row", alignItems: "center" \}\}>\{circleButton\("panel-left"/.test(sidebarHeaderBlock)) {
        problems.push("NativeShell sidebar toggle wrapper must be non-shrinking (flexShrink: 0)");
      }
      if (!/<View testID="native-sidebar-slot" style=\{\{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, overflow: "hidden", flexDirection: "row", alignItems: "center" \}\}>\s*\{props\.sidebarHeader\}/.test(sidebarHeaderBlock)) {
        problems.push("NativeShell sidebar slot container must be shrinkable and clipping (flexGrow: 1, flexShrink: 1, flexBasis: auto, minWidth: 0, overflow: hidden) so a wide sidebarHeader slot never overflows the pane");
      }
      // The band's own left padding (8 pt at the expanded width) but NO baked
      // system inset: the runtime TitleBar adds titleBar().left itself.
      if (!/paddingLeft: nativePanelPadding\(true\)/.test(sidebarHeaderBlock)) {
        problems.push("NativeShell sidebar header band must sit at the pane padding (paddingLeft: nativePanelPadding(true)) with no hard-coded macOS inset");
      }
      if (/paddingLeft: (?:77|80|86)\b/.test(sidebarHeaderBlock)) {
        problems.push("NativeShell sidebar header band must not bake a macOS traffic-light inset (titleBar().left is runtime-owned)");
      }
    }
    const overlayBlock = block(clean, "const sidebarHeaderOverlay = (full: () => boolean, inDrawer: boolean) => (", "const sidebarPanel = ");
    if (!overlayBlock) problems.push("NativeShell sidebarHeaderOverlay is missing");
    else if (/ShellBrandBlock|brandShown|brandRow/.test(overlayBlock)) {
      problems.push("NativeShell sidebar overlay header must carry the search row only (no brand block)");
    }
    if (!/const brandCompact = \(\) => compactToolbar\(\) \|\| mode\(\) === "drawer" \|\| mode\(\) === "mobile";/.test(clean)) {
      problems.push("NativeShell must shrink the brand to the mark on compact/drawer/mobile bars (brandCompact)");
    }
    if (!/compact=\{brandCompact\}/.test(clean)) {
      problems.push("NativeShell toolbar brand block must pass compact={brandCompact}");
    }
    // feat-sg-native-topbar-brand: NativeShell no longer runs the sidebar-pane
    // brand fitting (shellSidebarBrandForm stays for UnifiedShell); the brand
    // is in the toolbar in every mode and its wrapper stays shrinkable with the
    // mark in a non-shrinking holder. The sidebar band bakes no system inset:
    // the runtime TitleBar adds titleBar().left itself (0 on Windows/Linux/web).
    if (/sidebarBrandMode|shellSidebarBrandForm/.test(clean)) {
      problems.push("NativeShell must not keep sidebarBrandMode / call shellSidebarBrandForm (the brand lives in the toolbar; the sidebar pane carries only the toggle + slot)");
    }
    if (/: number => \(platform\.desktop && platform\.idiom !== "terminal" \? Math\.max\(0, titleBar\(\)\.left\) : 0\)/.test(clean)) {
      problems.push("NativeShell must not read titleBar().left into its own layout (the split TitleBar panes own the runtime insets; no macOS room is baked)");
    }
    if (/\b(?:77|80|86)\b/.test(clean.replace(/nativePanelPadding/g, ""))) {
      problems.push("NativeShell must not bake a macOS traffic-light inset literal (77/80/86): titleBar().left is runtime-owned");
    }
    if (!/const nativeHeaderHeight = \(full: boolean, withSearch: boolean\) =>\s*nativePanelPadding\(full\) \+ \(withSearch \? NATIVE_HEADER_PAD_TOP \+ NATIVE_SEARCH_HEIGHT \+ NATIVE_SEARCH_MARGIN_BOTTOM : 0\) \+ NATIVE_HEADER_GAP;/.test(clean)) {
      problems.push("NativeShell nativeHeaderHeight must be the search-only overlay height (no brand row height)");
    }
    const toolbarBlock = block(clean, "const toolbar = (", "const sidebarHeaderBar = (");
    if (!toolbarBlock) problems.push("NativeShell toolbar is missing");
    else {
      if (!/<If when=\{brandShown\(\) && nativeToolbarBrandShown\(mode\(\), compactToolbar\(\), drawer\(\)\)\}>\s*<View testID="native-toolbar-brand"/.test(toolbarBlock)) {
        problems.push("NativeShell toolbar must show the brand block in every mode (brandShown() && nativeToolbarBrandShown(mode(), compactToolbar(), drawer()))");
      }
      if (!/<View testID="native-toolbar-brand" style=\{\{ flexDirection: "row", alignItems: "center", minWidth: 24, flexShrink: 1 \}\}>\s*<ShellBrandBlock brand=\{brand\} mode=\{brandMode\} compact=\{brandCompact\} markTestID="native-brand-mark"/.test(toolbarBlock)) {
        problems.push("NativeShell toolbar brand wrapper must stay shrinkable with the mark's 24 pt floor (minWidth: 24, flexShrink: 1), mode={brandMode}, compact={brandCompact} and the non-shrinking mark holder inside ShellBrandBlock (a 0 floor lets the 24 pt mark paint over the leading capsule; PR #217 final delta)");
      }
      if (!/testID="native-title-region"/.test(toolbarBlock) || !/justifyContent: brandCompact\(\) \? "flex-start" : "center"/.test(toolbarBlock)) {
        problems.push("NativeShell title region must center on wide widths and left-align on compact/drawer/mobile bars");
      }
    }
    // The capsule wrapper supplies the capsule context: its content is a thunk
    // evaluated inside a lazy CapsuleGroupProvider child (a selected action
    // follows the pill's inner curve).
    if (!/const capsule = \(testID: string, content: \(\) => JSX\.Element\) =>/.test(clean) || !/<View\s+testID=\{testID\}\s+style=\{\{\s*flexDirection: "row",/.test(clean) || !/<CapsuleGroupProvider>\{\(\) => <View style=\{\{ flexDirection: "row", alignItems: "center", gap: 2 \}\}>\{content\(\)\}<\/View>\}<\/CapsuleGroupProvider>/.test(clean)) {
      problems.push("NativeShell capsule must take (testID, thunk) and wrap a lazy CapsuleGroupProvider around its thunk content (actions follow the pill curve; geometry tests measure the wrapper)");
    }
        if (!/import \{ CapsuleGroupProvider \} from "\.\/capsule";/.test(clean)) {
      problems.push("NativeShell must import CapsuleGroupProvider from ./capsule");
    }
    if (!/capsule\("native-capsule-actions", \(\) => props\.toolbarActions as JSX\.Element\)/.test(clean) || !/capsule\("native-capsule-leading", \(\) => props\.toolbarLeading as JSX\.Element\)/.test(clean)) {
      problems.push("NativeShell toolbar capsules must pass a testID and the slot as a thunk (capsule(\"native-capsule-actions\", () => props.toolbarActions as JSX.Element)) so the provider context reaches the actions");
    }
    // P1 review fix (PR #217): the title region keeps a 72 pt floor so the
    // brand yields first and the title never collapses at 760/800.
    if (!/testID="native-title-region"\s+style=\{\{\s*flex: 1,\s*minWidth: 72,/.test(clean)) {
      problems.push("NativeShell title region must keep a 72 pt floor (minWidth: 72) so the brand yields and the title never collapses at narrow widths with a long brand");
    }
  }
  if (shells.unifiedShell) {
    const clean = stripComments(shells.unifiedShell);
    const sidebarBarBlock = block(clean, "const sidebarBar = () => (", "const mainBar = () => (");
    if (!sidebarBarBlock) problems.push("UnifiedShell sidebarBar is missing");
    else {
      if (!/testID="unified-sidebar-toggle"/.test(sidebarBarBlock) || !/testID="unified-sidebar-brand"/.test(sidebarBarBlock) || !/markTestID="unified-brand-mark"/.test(sidebarBarBlock)) {
        problems.push("UnifiedShell sidebar control row must carry [toggle][brand block][sidebarHeader] (unified-sidebar-brand)");
      }
      if (!/<If when=\{brandShown\(\)\}>\s*<View testID="unified-sidebar-brand"/.test(sidebarBarBlock)) {
        problems.push("UnifiedShell sidebar control row must gate its brand block on brandShown()");
      }
      if (!/compact=\{\(\) => narrow\(\)\}/.test(sidebarBarBlock)) {
        problems.push("UnifiedShell sidebar brand block must shrink to the mark on narrow bars (compact={() => narrow()})");
      }
    }
    if (!/const titleLeft = \(\): number => \(platform\.desktop && platform\.idiom !== "terminal" \? Math\.max\(0, titleBar\(\)\.left\) : 0\);/.test(clean)) {
      problems.push("UnifiedShell must read the runtime titleBar().left inset reactively through titleLeft() (it settles after mount)");
    }
    const sidebarBarWiring = block(clean, "const sidebarBar = () => (", "const mainBar = () => (");
    if (!sidebarBarWiring) problems.push("UnifiedShell sidebarBar is missing");
    else {
      // P1 residual: see NativeShell — non-shrinking toggle/brand wrapper and a
      // shrinkable, clipping slot container.
      if (!/testID="unified-sidebar-toggle" style=\{\{ flexShrink: 0 \}\}/.test(sidebarBarWiring)) {
        problems.push("UnifiedShell sidebar toggle wrapper must be non-shrinking (flexShrink: 0)");
      }
      if (!/testID="unified-sidebar-brand" style=\{\{ flexDirection: "row", alignItems: "center", minWidth: 20, flexShrink: 1 \}\}/.test(sidebarBarWiring)) {
        problems.push("UnifiedShell sidebar brand wrapper must stay shrinkable with minWidth 20 (flexShrink: 1) so a long brand name ellipsizes inside the pane without letting a wide slot collapse the mark");
      }
      if (!/<View testID="unified-sidebar-slot" style=\{\{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, overflow: "hidden", flexDirection: "row", alignItems: "center" \}\}>\s*\{props\.sidebarHeader\}/.test(sidebarBarWiring)) {
        problems.push("UnifiedShell sidebar slot container must be shrinkable and clipping (flexGrow: 1, flexShrink: 1, flexBasis: auto, minWidth: 0, overflow: hidden) so a wide sidebarHeader slot never overlaps the mark nor overflows the pane");
      }
      if (!/unified-sidebar-brand[\s\S]*unified-sidebar-slot/.test(sidebarBarWiring)) {
        problems.push("UnifiedShell sidebar control row must render the brand before the slot container (the slot takes the leftover room)");
      }
    }
    if (!/const sidebarBrandMode = \(\) =>\s*shellSidebarBrandForm\(\{[^}]*paneWidth: UNIFIED_SIDEBAR_WIDTH \+ insets\(\)\.left,[^}]*leftInset: titleLeft\(\),?[^}]*slot: Boolean\(props\.sidebarHeader\),?[^}]*\}\);/.test(clean)) {
      problems.push("UnifiedShell sidebar control-row brand must go through shellSidebarBrandForm with the titleBar().left inset (titleLeft()) and the sidebarHeader slot");
    }
    if (!/<ShellBrandBlock brand=\{brand\} mode=\{sidebarBrandMode\}/.test(clean)) {
      problems.push("UnifiedShell sidebar brand block must use mode={sidebarBrandMode} (fitted to the pane room)");
    }
    const mainBarBlock = block(clean, "const mainBar = () => (", "// The bar frame's style is passed");
    if (!mainBarBlock) problems.push("UnifiedShell mainBar is missing");
    else {
      if (!/<If when=\{!sidebarShown\(\) && brandShown\(\)\}>\s*<View testID="unified-main-brand"/.test(mainBarBlock)) {
        problems.push("UnifiedShell main bar must carry the brand block when the sidebar is hidden (collapsed/narrow) and brandMode !== none");
      }
      if (!/testID="unified-title-region"/.test(mainBarBlock) || !/justifyContent: narrow\(\) \? "flex-start" : "center"/.test(mainBarBlock)) {
        problems.push("UnifiedShell title region must center on wide widths and left-align on narrow ones");
      }
    }
    if (/const brandRow = \(\) => /.test(clean)) {
      problems.push("UnifiedShell must remove the sidebar brandRow (the brand lives in the control row)");
    }
  }
  // Rule (af): PreviewPanel variant → state sync (fix-sg-preview-variant-state,
  // issue #215). `previewVariantState` validates variant.props.previewState
  // against PREVIEW_STATES; the additive `syncStateToVariant` prop (default
  // false) makes the Variant picker also set stateId when the entry declares
  // the mapped state.
  if (previewCatalog) {
    const clean = stripComments(previewCatalog);
    const helperFn = functionDefinition(clean, "export function previewVariantState(");
    if (!helperFn) {
      problems.push("src/sg/preview/catalog.ts must export the pure helper previewVariantState(variant)");
    } else {
      if (!/variant\?\.props\?\.previewState/.test(helperFn)) {
        problems.push("previewVariantState must read variant.props.previewState");
      }
      if (!/typeof raw === "string"/.test(helperFn)) {
        problems.push("previewVariantState must accept only a string previewState value (numbers/booleans ignored)");
      }
      if (!/isPreviewStateId\(raw\)/.test(helperFn)) {
        problems.push("previewVariantState must validate the string against PREVIEW_STATES (isPreviewStateId(raw))");
      }
      if (!/\? raw : undefined/.test(helperFn)) {
        problems.push("previewVariantState must return the mapped state or undefined (never a fallback state)");
      }
    }
  }
  if (previewPanel) {
    const clean = stripComments(previewPanel);
    const propsBlock = block(previewPanel, "export type PreviewPanelProps = {", "};");
    if (propsBlock && !/readonly syncStateToVariant\?: boolean;/.test(propsBlock)) {
      problems.push("PreviewPanelProps must declare the additive optional syncStateToVariant?: boolean prop");
    }
    if (!/const syncStateToVariant = \(\): boolean => props\.syncStateToVariant === true;/.test(clean)) {
      problems.push("PreviewPanel must read syncStateToVariant through the accessor syncStateToVariant = (): boolean => props.syncStateToVariant === true (default false)");
    }
    if (!/const mapped = previewVariantState\(chosen\);/.test(clean)) {
      problems.push("PreviewPanel Variant picker must resolve the chosen variant through previewVariantState(chosen)");
    }
    if (!/const chosen = current \? current\.variants\.find\(\(item\) => item\.id === value\) : undefined;/.test(clean)) {
      problems.push("PreviewPanel Variant picker must resolve the chosen variant object from the current entry");
    }
    if (!/syncStateToVariant\(\) && current && mapped !== undefined && current\.states\.includes\(mapped\)/.test(clean)) {
      problems.push("PreviewPanel Variant picker must sync only when syncStateToVariant() is true and the entry declares the mapped state (current.states.includes(mapped))");
    }
    if (!/batch\(\(\) => \{\s*variantId\.set\(value\);\s*stateId\.set\(mapped\);\s*\}\);/.test(clean)) {
      problems.push("PreviewPanel Variant picker must set variantId and stateId together in one batch when the mapped state syncs");
    }
    if (!/import \{[^}]*\bpreviewVariantState\b[^}]*\} from "\.\/catalog";/.test(previewPanel)) {
      problems.push("PreviewPanel must import previewVariantState from ./catalog");
    }
  }
  if (previewIndex) {
    const clean = stripComments(previewIndex);
    if (!/export\s*\{[^}]*\bpreviewVariantState\b[^}]*\}/.test(clean)) {
      problems.push("src/sg/preview/index.ts must export previewVariantState");
    }
  }
  if (previewBarrel) {
    const clean = previewBarrel.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    if (!/export\s*\{[^}]*\bpreviewVariantState\b[^}]*\}\s*from\s*["']\.\/preview\/index["']/.test(clean)) {
      problems.push("src/sg/index.ts barrel must export previewVariantState from ./preview/index");
    }
  }
  // Rule (ag): NativeShell top-bar brand + Windows top-band inset + capsule
  // selected radius (feat-sg-native-topbar-brand, issue #214; Owner 2027-01-01).
  // The capsule context module is internal (not exported from the barrel):
  // `CapsuleGroupContext` defaults to false, `inCapsule()` reads it,
  // `capsuleSelectedRadius()` is `concentric(R.pill, CAPSULE_PAD)` = 996 (a
  // pill); `Btn` (ui.tsx) and the kit `Button`/`IconButton` (kit/base.tsx)
  // spread `corners(capsuleSelectedRadius())` at the end of their style array
  // ONLY when the button is selected and `inCapsule()` is true — the default
  // (no provider) keeps every existing radius. The Windows band contract: the
  // sidebar top band's left padding is the pane's own 8 pt with NO baked macOS
  // inset (no 77/80/86 literal, no `titleBar().left` read in the shell); the
  // runtime `TitleBar` adds `titleBar().left` itself. The brand leaves the
  // sidebar pane and stays in the main toolbar on every mode.
  if (capsule) {
    const clean = stripComments(capsule);
    if (!/export const CapsuleGroupContext = createContext<boolean>\(false\);/.test(clean)) {
      problems.push("src/sg/capsule.tsx must export CapsuleGroupContext defaulting to false (outside a capsule every button keeps its radius)");
    }
    if (!/export function inCapsule\(\): boolean \{\s*return CapsuleGroupContext\(\);\s*\}/.test(clean)) {
      problems.push("capsule.tsx must export inCapsule() reading CapsuleGroupContext()");
    }
    const radiusFn = functionDefinition(clean, "export function capsuleSelectedRadius(");
    if (!radiusFn || !/concentric\(R\.pill, CAPSULE_PAD\)/.test(radiusFn)) {
      problems.push("capsuleSelectedRadius must be concentric(R.pill, CAPSULE_PAD) (the pill's inner curve, never R.control)");
    }
    if (!/export const CAPSULE_PAD = 3;/.test(clean)) {
      problems.push("CAPSULE_PAD must be 3 (the capsule's horizontal padding)");
    }
    if (!/export function CapsuleGroupProvider\(props: \{ children\?: JSX\.Element \}\) \{\s*return <CapsuleGroupContext\.Provider value=\{true\}>\{props\.children\}<\/CapsuleGroupContext\.Provider>;\s*\}/.test(clean)) {
      problems.push("capsule.tsx must export CapsuleGroupProvider providing true");
    }
  }
  if (barrelSource) {
    const clean = barrelSource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    if (/from "\/capsule"|\.\/capsule"/.test(clean)) {
      problems.push("src/sg/index.ts must not export ./capsule (internal context module, like ./ground and ./shell-core)");
    }
  }
  if (uiSource) {
    const clean = stripComments(uiSource);
    if (!/import \{[^}]*\binCapsule[^}]*\} from "\.\/capsule";/.test(uiSource)) {
      problems.push("src/sg/ui.tsx must import capsuleSelectedRadius/inCapsule from ./capsule");
    }
    // PR #217 review: hover and selected share the pill outline — every
    // in-capsule button (selected or not) takes the capsule radius, gated only
    // on inCapsule(); outside a capsule nothing changes.
    if (!/\.\.\.\(inCapsule\(\) \? \[corners\(capsuleSelectedRadius\(\)\)\] : \[\]\)/.test(clean)) {
      problems.push("Btn (ui.tsx) must spread corners(capsuleSelectedRadius()) whenever inCapsule() (selected and hover share the pill outline)");
    }
    if (/props\.selected && inCapsule\(\)/.test(clean)) {
      problems.push("Btn capsule radius must not be gated on props.selected (unselected hover inside a capsule also wears the pill outline)");
    }
    if (!/props\.style \?\? \{\},\s*\.\.\.\(inCapsule\(\) \? \[corners\(capsuleSelectedRadius\(\)\)\] : \[\]\)/.test(clean)) {
      problems.push("Btn capsule radius must come after props.style in the style array (so the pill radius overrides the button's own R.control)");
    }
  }
  if (base) {
    const clean = stripComments(base);
    if (!/import \{[^}]*\b(inCapsule|capsuleSelectedRadius)[^}]*\} from "\.\.\/capsule";/.test(base)) {
      problems.push("src/sg/kit/base.tsx must import capsuleSelectedRadius/inCapsule from ../capsule");
    }
    const hits = (clean.match(/\.\.\.\(inCapsule\(\) \? \[corners\(capsuleSelectedRadius\(\)\)\] : \[\]\)/g) || []).length;
    if (hits < 2) {
      problems.push(`Button and IconButton (kit/base.tsx) must both spread corners(capsuleSelectedRadius()) whenever inCapsule() (found ${hits}, need 2)`);
    }
    if (/isSelected\(\) && inCapsule\(\)/.test(clean)) {
      problems.push("Button/IconButton capsule radius must not be gated on isSelected() (unselected hover inside a capsule also wears the pill outline)");
    }
    // Each spread must sit at the END of its style array (after props.style) so
    // the capsule pill radius wins over buttonSurface's R.control.
    const styleEnds = clean.match(/props\.style \?\? \{\},\s*\.\.\.\(inCapsule\(\) \? \[corners\(capsuleSelectedRadius\(\)\)\] : \[\]\)/g) || [];
    if (styleEnds.length < 2) {
      problems.push("Button/IconButton capsule radius must come after props.style in the style array (so it overrides buttonSurface R.control)");
    }
  }
  if (shellSpecimen) {
    const nativeSpecimen = block(shellSpecimen, "function NativeShellSpecimen(", "function UnifiedShellSpecimen(");
    if (!nativeSpecimen) {
      problems.push("src/preview/specimens/shell.tsx: NativeShellSpecimen is missing");
    } else {
      const actions = block(nativeSpecimen, "toolbarActions={", "floatingPanels={");
      if (!actions || !/<Btn\b/.test(actions) || !/\bselected\b/.test(actions)) {
        problems.push("src/preview/specimens/shell.tsx NativeShell specimen must pass toolbarActions with a selected Btn (Preview shows the capsule selected radius)");
      }
    }
  }
  // Rule (ah): Button head/tail icon slots + rounded-end optical padding
  // (feat-sg-button-icon-slots, issue #225; additive public API; no theme/
  // motion/runtime/version change). Internal `src/sg/button-slots.tsx` (not
  // exported from the barrel, like `./capsule`/`./ground`) holds the shared
  // `ButtonIcon = IconName | JSX.Element`, `ButtonShape = "control" | "pill"`,
  // `BUTTON_LINE_HEIGHT = 1.2`, the pure geometric `opticalEndInset(radius,
  // height, contentHeight)` (cap = min(radius, height/2), top = (height -
  // min(contentHeight, height))/2, depth = max(0, cap - top), inset = cap -
  // sqrt(max(0, cap^2 - depth^2)), rounded to whole points, non-finite/non-
  // positive -> 0) and the fixed icon box (`IconSlot`: a string draws through
  // `Icon`; any custom node renders inside a size x size centred, non-
  // shrinking, pointer-transparent View). `ButtonProps`/`IconButtonProps`/
  // `Btn`/`LiquidButtonProps` take `ButtonIcon` on `icon`/`iconRight`/`icon`;
  // `Button`/`Btn` add `shape?: ButtonShape` and compute `paddingLeft`/
  // `paddingRight` from `buttonEndPadding` (control ends add
  // `opticalEndInset(R.control, ...)`, pill icon ends use `height/2 -
  // iconSize/2`, pill content ends add the half-height cap inset, an empty
  // end keeps the base padding); `Button`/`Btn` override the surface radius
  // with `corners(buttonRadius(shape()))`/`corners(shape() === "pill" ?
  // R.pill : R.control)`; `LiquidButtonProps` omits `shape` and maps capsule
  // -> `shape="pill"` on its fallback `<Button shape={shape === "capsule" ?
  // "pill" : "control"} ...>` and its own end padding; the capsule spread
  // stays LAST in every style array (rule ag). `opticalEndInset` is
  // re-exported from `kit/base.tsx` (allowlisted in check-kit-coverage), not
  // from `./button-slots` directly. Preview: `BUTTON_VARIANTS` gains
  // `custom-icon` and `pill` with `preview.variant.customIcon`. Probes +
  // self-test negatives: dropping a type/field, the line-height constant, the
  // cap formula/clamp, the IconSlot custom box or string branch, a loading
  // iconRight branch, the shape radius, the per-end padding, the Btn or
  // LiquidButton mapping, the capsule ordering, the barrel exclusion, the
  // base re-export, the Preview variant or the docs mentions all fail.
  if (buttonSlots) {
    const clean = stripComments(buttonSlots);
    if (!/export const BUTTON_LINE_HEIGHT = 1\.2;/.test(clean)) {
      problems.push("src/sg/button-slots.tsx must export BUTTON_LINE_HEIGHT = 1.2 (the real laid-out label line box the optical inset measures against; the label sets no lineHeight)");
    }
    if (!/export type ButtonShape = "control" \| "pill";/.test(clean)) {
      problems.push("src/sg/button-slots.tsx must export type ButtonShape = \"control\" | \"pill\"");
    }
    if (!/export type ButtonIcon = IconName \| JSX\.Element;/.test(clean)) {
      problems.push("src/sg/button-slots.tsx must export type ButtonIcon = IconName | JSX.Element");
    }
    const insetFn = functionDefinition(clean, "export function opticalEndInset(");
    if (!insetFn) {
      problems.push("src/sg/button-slots.tsx must export opticalEndInset(radius, height, contentHeight)");
    } else {
      if (!/Math\.min\(radius, height \/ 2\)/.test(insetFn)) {
        problems.push("opticalEndInset must clamp the cap radius to min(radius, height / 2)");
      }
      if (!/\/ 2/.test(insetFn) || !/Math\.sqrt\(Math\.max\(0,/.test(insetFn) || !/Math\.round\(/.test(insetFn)) {
        problems.push("opticalEndInset must compute cap - sqrt(max(0, cap^2 - depth^2)) rounded to whole points");
      }
      if (!/Number\.isFinite\(radius\)/.test(insetFn) || !/Number\.isFinite\(height\)/.test(insetFn) || !/Number\.isFinite\(contentHeight\)/.test(insetFn)) {
        problems.push("opticalEndInset must return 0 for non-finite inputs");
      }
      if (!/radius <= 0 \|\| height <= 0 \|\| contentHeight <= 0/.test(insetFn)) {
        problems.push("opticalEndInset must return 0 for non-positive inputs");
      }
    }
    const contentFn = functionDefinition(clean, "export function buttonContentHeight(");
    if (!contentFn || !/Math\.max\(fontSize \* BUTTON_LINE_HEIGHT, iconSize\)/.test(contentFn)) {
      problems.push("buttonContentHeight must be max(fontSize * BUTTON_LINE_HEIGHT, iconSize)");
    }
    if (!/if \(kind === "icon"\) return Math\.round\(Math\.max\(0, height \/ 2 - iconSize \/ 2\)\);/.test(clean)) {
      problems.push("buttonEndPadding must place a pill icon end at max(0, height / 2 - iconSize / 2) (the icon centre on the cap centre)");
    }
    if (!/if \(kind === "none"\) return basePad;/.test(clean)) {
      problems.push("buttonEndPadding must keep the base padding on an empty end");
    }
    if (!/opticalEndInset\(R\.control, height, contentHeight\)/.test(clean) || !/opticalEndInset\(height \/ 2, height, contentHeight\)/.test(clean)) {
      problems.push("buttonEndPadding must apply opticalEndInset(R.control, ...) on control ends and opticalEndInset(height / 2, ...) on pill content ends");
    }
    const iconSlot = functionDefinition(clean, "export function IconSlot(");
    if (!iconSlot) {
      problems.push("src/sg/button-slots.tsx must export IconSlot");
    } else {
      if (!/typeof props\.icon === "string"/.test(iconSlot)) {
        problems.push("IconSlot must draw a string icon name through Icon and any other value as-is");
      }
      if (!/<Icon name=\{props\.icon as IconName\} size=\{props\.size\} tint=\{props\.tint\} \/>/.test(iconSlot)) {
        problems.push("IconSlot must render a string IconName through <Icon name={...} size={...} tint={...} />");
      }
      if (!/width: props\.size,/.test(iconSlot) || !/height: props\.size,/.test(iconSlot) || !/flexShrink: 0/.test(iconSlot) || !/pointerEvents: "none"/.test(iconSlot) || !/alignItems: "center"/.test(iconSlot) || !/justifyContent: "center"/.test(iconSlot)) {
        problems.push("IconSlot must wrap a custom node in a fixed size x size box (width/height = size, centred, non-shrinking, pointer-transparent)");
      }
    }
  }
  if (barrelSource) {
    const clean = barrelSource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    if (/from "\.\/button-slots"/.test(clean)) {
      problems.push("src/sg/index.ts must not export ./button-slots directly (internal module, like ./capsule and ./ground; opticalEndInset re-exports from ./kit/base)");
    }
  }
  if (base) {
    const clean = stripComments(base);
    if (!/export \{ opticalEndInset \} from "\.\.\/button-slots";/.test(clean)) {
      problems.push("src/sg/kit/base.tsx must re-export opticalEndInset from ../button-slots (the barrel exposes it through ./kit/base)");
    }
    if (!/export type \{ ButtonIcon, ButtonShape \} from "\.\.\/button-slots";/.test(clean)) {
      problems.push("src/sg/kit/base.tsx must re-export the ButtonIcon and ButtonShape types from ../button-slots");
    }
    const buttonProps = block(base, "export interface ButtonProps {", "\n}");
    if (!buttonProps) problems.push("src/sg/kit/base.tsx: ButtonProps is missing");
    else {
      if (!/icon\?: ButtonIcon;/.test(buttonProps)) problems.push("ButtonProps.icon must be ButtonIcon (IconName | JSX.Element)");
      if (!/iconRight\?: ButtonIcon;/.test(buttonProps)) problems.push("ButtonProps.iconRight must be ButtonIcon (IconName | JSX.Element)");
      if (!/shape\?: ButtonShape;/.test(buttonProps)) problems.push("ButtonProps must offer additive shape?: ButtonShape");
    }
    const iconProps = block(base, "export interface IconButtonProps {", "\n}");
    if (!iconProps || !/icon: ButtonIcon;/.test(iconProps)) {
      problems.push("IconButtonProps.icon must be ButtonIcon (IconName | JSX.Element)");
    }
    const buttonFn = functionDefinition(base, "export function Button(props: ButtonProps)");
    if (!buttonFn) {
      problems.push("src/sg/kit/base.tsx: Button is missing");
    } else {
      if (!/const shape = \(\) => props\.shape \?\? "control";/.test(buttonFn)) {
        problems.push("Button must default shape to \"control\"");
      }
      if (!/buttonContentHeight\(m\.fontSize, m\.icon\)/.test(buttonFn)) {
        problems.push("Button must compute its content height from buttonContentHeight(fontSize, icon)");
      }
      if (!/paddingLeft: buttonEndPadding\(shape\(\), left, m\.height, m\.paddingHorizontal, content, m\.icon\)/.test(buttonFn) || !/paddingRight: buttonEndPadding\(shape\(\), right, m\.height, m\.paddingHorizontal, content, m\.icon\)/.test(buttonFn) || !/\.\.\.endPad\(\)/.test(buttonFn)) {
        problems.push("Button must compute paddingLeft/paddingRight from buttonEndPadding(shape(), end, height, basePad, contentHeight, iconSize)");
      }
      if (/paddingHorizontal: metrics\(\)\.paddingHorizontal/.test(buttonFn)) {
        problems.push("Button must not keep a flat paddingHorizontal (each end carries its optical padding)");
      }
      if (!/\.\.\.corners\(buttonRadius\(shape\(\)\)\)/.test(buttonFn)) {
        problems.push("Button must apply corners(buttonRadius(shape())) so a pill wears R.pill while a control keeps R.control");
      }
      if (!/<IconSlot icon=\{props\.icon as ButtonIcon\} size=\{metrics\(\)\.icon\} tint=\{ink\(\)\}/.test(buttonFn) || !/<IconSlot icon=\{props\.iconRight as ButtonIcon\} size=\{metrics\(\)\.icon\} tint=\{ink\(\)\}/.test(buttonFn)) {
        problems.push("Button must render icon and iconRight through IconSlot (custom-node capable on both ends)");
      }
      if (!/<If when=\{isBusy\(\)\}>/.test(buttonFn) || !/<If when=\{!isBusy\(\) && hasButtonSlot\(props\.icon\)\}>/.test(buttonFn) || !/<If when=\{hasButtonSlot\(props\.iconRight\)\}>/.test(buttonFn)) {
        problems.push("Button must keep the spinner in only the head slot while loading and keep iconRight rendering");
      }
      if (!/buttonLeftEnd\(\{[\s\S]*?leading: hasButtonSlot\(props\.leading\)/.test(buttonFn) || !/buttonRightEnd\(\{[\s\S]*?trailing: hasButtonSlot\(props\.trailing\)/.test(buttonFn)) {
        problems.push("Button must derive its end kinds through buttonLeftEnd/buttonRightEnd");
      }
      const capsuleEnds = buttonFn.match(/props\.style \?\? \{\},\s*\.\.\.\(inCapsule\(\) \? \[corners\(capsuleSelectedRadius\(\)\)\] : \[\]\)/g) || [];
      if (capsuleEnds.length < 1) {
        problems.push("Button must keep the capsule radius spread at the end of its style array (after props.style)");
      }
    }
    const iconFn = functionDefinition(base, "export function IconButton(props: IconButtonProps)");
    if (!iconFn) {
      problems.push("src/sg/kit/base.tsx: IconButton is missing");
    } else {
      if (!/<IconSlot icon=\{props\.icon\} size=\{metrics\(\)\.icon\} tint=\{ink\(\)\}/.test(iconFn)) {
        problems.push("IconButton must render its icon through IconSlot (custom-node capable)");
      }
      if (!/shape\(\) === "circle" \? corners\(R\.pill\) : corners\(R\.control\)/.test(iconFn)) {
        problems.push("IconButton must keep its square/circle corner choice");
      }
    }
  }
  if (uiSource) {
    const clean = stripComments(uiSource);
    const btnProps = block(uiSource, "export function Btn(props: {", "}) {");
    if (!btnProps) problems.push("src/sg/ui.tsx: Btn props are missing");
    else {
      if (!/icon\?: ButtonIcon;/.test(btnProps)) problems.push("Btn props must take icon?: ButtonIcon");
      if (!/iconRight\?: ButtonIcon;/.test(btnProps)) problems.push("Btn props must take additive iconRight?: ButtonIcon");
      if (!/shape\?: ButtonShape;/.test(btnProps)) problems.push("Btn props must take additive shape?: ButtonShape");
    }
    const btnFn = functionDefinition(uiSource, "export function Btn(props: {");
    if (btnFn) {
      if (!/buttonContentHeight\(fontSize, icon\)/.test(btnFn) || !/paddingLeft: buttonEndPadding\(shape\(\), left, metrics\.height, metrics\.padX, metrics\.content, metrics\.icon\)/.test(btnFn) || !/paddingRight: buttonEndPadding\(shape\(\), right, metrics\.height, metrics\.padX, metrics\.content, metrics\.icon\)/.test(btnFn) || !/\.\.\.endPad\(\)/.test(btnFn)) {
        problems.push("Btn must compute its per-end padding from buttonEndPadding with the control/pill shape");
      }
      if (!/height: Math\.round\(content \+ padY \* 2\)/.test(btnFn)) {
        problems.push("Btn must fix its height to Math.round(content + padY * 2) (sm 24, md 33) so the pill cap-centre rule matches the rendered box");
      }
      if (!/\.\.\.corners\(shape\(\) === "pill" \? R\.pill : R\.control\)/.test(btnFn)) {
        problems.push("Btn must apply corners(shape() === \"pill\" ? R.pill : R.control)");
      }
      if (!/<IconSlot icon=\{props\.icon as ButtonIcon\} size=\{m\(\)\.icon\} tint=\{ink\(\)\}/.test(btnFn) || !/<IconSlot icon=\{props\.iconRight as ButtonIcon\} size=\{m\(\)\.icon\} tint=\{ink\(\)\}/.test(btnFn)) {
        problems.push("Btn must render both icons through IconSlot");
      }
    }
  }
  if (liquid) {
    const lclean = stripComments(liquid);
    if (!/export interface LiquidButtonProps extends Omit<ButtonProps, "variant" \| "shape">/.test(lclean)) {
      problems.push("LiquidButtonProps must omit shape from ButtonProps before declaring its own LiquidShape (ButtonShape and LiquidShape are different unions)");
    }
    const lfn = functionDefinition(liquid, "export function LiquidButton(props: LiquidButtonProps)");
    if (!lfn) {
      problems.push("src/sg/kit/liquid.tsx: LiquidButton is missing");
    } else {
      if (!/shape=\{shape === "capsule" \? "pill" : "control"\}/.test(lfn)) {
        problems.push("LiquidButton must pass shape={shape === \"capsule\" ? \"pill\" : \"control\"} to its fallback Button");
      }
      if (!/const geometryShape = \(\): ButtonShape => \(shape === "capsule" \? "pill" : "control"\);/.test(lfn) || !/paddingLeft: buttonEndPadding\(geometryShape\(\), left, metrics\.height, metrics\.paddingHorizontal, content, metrics\.icon\)/.test(lfn)) {
        problems.push("LiquidButton must compute its native per-end padding with the capsule->pill / rounded->control shape");
      }
      if (!/<IconSlot icon=\{props\.icon as ButtonIcon\} size=\{metrics\.icon\} tint=\{ink\(\)\}/.test(lfn) || !/<IconSlot icon=\{props\.iconRight as ButtonIcon\} size=\{metrics\.icon\} tint=\{ink\(\)\}/.test(lfn)) {
        problems.push("LiquidButton must render both icon slots through IconSlot on its native tier");
      }
      if (!/liquidButtonControl\(\{[\s\S]*?shape,\s*tone,/.test(lfn)) {
        problems.push("LiquidButton must keep passing shape to liquidButtonControl (rule ae)");
      }
    }
  }
  if (previewManifest) {
    if (!/id: "custom-icon", labelKey: "preview\.variant\.customIcon"/.test(previewManifest)) {
      problems.push("src/preview/manifest.ts BUTTON_VARIANTS must include the custom-icon variant (preview.variant.customIcon)");
    }
    if (!/id: "pill", labelKey: "preview\.variant\.pill", props: \{ shape: "pill"/.test(previewManifest)) {
      problems.push("src/preview/manifest.ts BUTTON_VARIANTS must include the pill variant (shape: pill)");
    }
  }
  if (docs) {
    const source = Object.values(docs).join("\n");
    if (!/feat-sg-button-icon-slots/.test(source) || !/opticalEndInset/.test(source)) {
      problems.push("docs must mention feat-sg-button-icon-slots and opticalEndInset");
    }
  }
  return problems;
}

function selfTest() {
  // The sidebar brand/slot snippets rule (ac) pins in the good fixtures (kept
  // as single-string constants so the negative cases replace them verbatim).
  const NATIVE_SLOT_SNIPPET = '<If when={Boolean(props.sidebarHeader)}><View testID="native-sidebar-slot" style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, overflow: "hidden", flexDirection: "row", alignItems: "center" }}>{props.sidebarHeader}</View></If>';
  const UNIFIED_SLOT_SNIPPET = '<If when={Boolean(props.sidebarHeader)}><View testID="unified-sidebar-slot" style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, overflow: "hidden", flexDirection: "row", alignItems: "center" }}>{props.sidebarHeader}</View></If>';
  const UNIFIED_BRAND_SNIPPET = '<If when={brandShown()}><View testID="unified-sidebar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 20, flexShrink: 1 }}><ShellBrandBlock brand={brand} mode={sidebarBrandMode} compact={() => narrow()} markTestID="unified-brand-mark" /></View></If>';
  const goodAIChatView = [
    'export interface AIChatTranscriptApi { messages: () => AIChatMessage[]; hasOlder: () => boolean; hasNewer: () => boolean; loading: () => "older" | "newer" | "around" | null; ensureLoaded: (target: "older" | "newer" | { aroundId: string }) => Promise<boolean>; setAnchor: (messageId: string | null) => void; renderMessage: (message: AIChatMessage) => JSX.Element; labels: () => AIChatLabels; testID: string; }',
    'export type AIChatRenderers = { renderModelPicker?: (api: AIChatModelPickerApi) => JSX.Element; };',
    'export interface AIChatViewSlots { composer?: JSX.Element; }',
    'export interface AIChatViewProps extends AIChatRenderers { renderTranscript?: (api: AIChatTranscriptApi) => JSX.Element; }',
    'function renderersOf(props: AIChatViewProps): AIChatRenderers { return { renderModelPicker: props.renderModelPicker }; }',
    'const autoLoadedControllers = new WeakSet<AIChatController>();',
    'function AIChatTranscriptDefault(props) { const listRef = signal<ListRef | null>(null); const onViewable = (info: { viewableItems: ViewToken<AIChatMessage>[]; changed: ViewToken<AIChatMessage>[] }) => { const atNewest = items.some((tokenItem) => tokenItem.key === lastId); const first = items.reduce((a, b) => (a.index < b.index ? a : b)); controller().setAnchor(atNewest ? null : first.key); }; const loadOlder = () => { ensureLoaded("older"); }; return (<List testID={`${prefix()}-list`} role="region" each={messages()} keyExtractor={(message) => message.id} initialScrollAtEnd maintainVisibleContentPosition={{ autoscrollToBottomThreshold: FOLLOW_THRESHOLD }} onScroll={onScroll} onContentSizeChange={onContentSize} onViewableItemsChange={onViewable} onLoadMoreAtStart={loadOlder} ref={(node) => listRef.set(node)} header={<Button testID={`${prefix()}-load-earlier`} loading={controller().loading() === "older"} />}><AIChatLoadingSkeleton /></List>); listRef()?.scrollToEnd(); }\n    const onContentSize = (event: { size: { height: number } }) => { const height = event.size.height; if (lastScroll && height < lastContentHeight) { const near = nearBottom(lastScroll.offsetY, lastScroll.viewportHeight, height); if (near !== atEnd()) atEnd.set(near); } lastContentHeight = height; };\n/** One row slot',
    'function AIChatLoadingSkeleton(props) { return token("hover-faint") + ...corners(5); }',
    'function AIChatToolDefault(props) { const testID = () => `${props.prefix}-tool-${part().id}`; return <Tool testID={testID()} status={part().status} />; }',
    'function AIChatApprovalDefault(props) { const testID = () => `${props.prefix}-approval-${part().id}`; return null; }',
    'export function aiChatStatusText(labels: AIChatLabels, status: AIChatStatus, messageCount: number): string { return labels.statusStreaming + labels.messageCount(messageCount); }',
    'export function AIChatView(props: AIChatViewProps) { const slots = (): AIChatViewSlots => props.slots ?? {}; const headerSlot = computed<JSX.Element | null>(() => slots().header ?? null); const prefix = () => testID() ?? "ai-chat"; effect(() => { const current = props.controller; if (autoLoadedControllers.has(current)) return; if (!current.autoLoadInitialPage()) return; if (current.messages().length > 0) return; autoLoadedControllers.add(current); void current.ensureLoaded("older"); }); return <View testID={`${prefix()}-status`} role="status" accessibilityLiveRegion="polite" style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Text>{aiChatStatusText(controller()!.labels(), controller()!.status(), messages().length)}</Text></View>; }',
    'export function AIChatMessageRow(props) { return <Message testID={`${props.prefix}-message-${message().id}`}><Each of={message().parts} key={(part) => `${part.kind}:${part.id}`}><AIChatMessagePartView /></Each><Text testID={`${props.prefix}-streaming-${message().id}`} /></Message>; }',
    'export function AIChatMessagePartView(props) { return null; }',
    'function AIChatMessagePartDefault(props): JSX.Element { const part = () => props.part; const kind = () => part().kind; const id = () => part().id; return (<><If when={kind() === "text"} /><If when={kind() === "tool"} /><If when={kind() === "approval"} /><Text testID={`${prefix()}-notice-${id()}`} /><Text testID={`${prefix()}-data-${id()}`} /></>); }',
    'export function attachmentThumbnailSource(attachment: AIChatAttachment): AttachmentThumbnailSource { const status = attachment.status ?? "done"; if (status === "uploading" || status === "processing") return { kind: "spinner" }; const thumbnail = (attachment.thumbnailUri ?? "").trim(); if (thumbnail) return { kind: "thumb", src: thumbnail }; const uri = (attachment.uri ?? "").trim(); const mime = (attachment.mimeType ?? "").trim().toLowerCase(); if (uri && mime.startsWith("image/")) return { kind: "thumb", src: uri }; return { kind: "icon" }; }',
    'export function AIChatAttachmentCard(props) { const attachment = () => props.attachment; const prefix = () => props.prefix ?? "ai-chat"; const source = () => attachmentThumbnailSource(attachment()); const failedSrc = signal<string | null>(null); const candidateSrc = (): string | null => { const current = source(); return current.kind === "thumb" ? current.src : null; }; let lastCandidate: string | null = candidateSrc(); effect(() => { const next = candidateSrc(); if (next !== lastCandidate) { lastCandidate = next; failedSrc.set(null); } }); const thumbSrc = (): string | null => { const current = candidateSrc(); return current !== null && failedSrc() !== current ? current : null; }; const onThumbError = (attempted: string) => { if (attempted) failedSrc.set(attempted); }; return <View testID={`${prefix()}-attachment-${attachment().id}`}><AttachmentMedia size="xs" state={attachmentStatus(attachment())} icon={attachment().icon} variant={thumbSrc() !== null ? "image" : "icon"}><If when={thumbSrc() !== null}><Each of={[thumbSrc()]}><Image testID={`${prefix()}-attachment-${attachment().id}-thumb`} src={src() ?? ""} accessible={false} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={() => onThumbError(src() ?? "")} /></Each></If></AttachmentMedia></View>; }',
    'export function AIChatComposerSlot(props) { const slots = () => props.slots?.() ?? {}; const composer = computed<JSX.Element | null>(() => slots().composer ?? null); return <If when={composer() !== null} />; }',
    'export function AIChatErrorSlot(props) { const slot = computed<JSX.Element | null>(() => props.slot?.() ?? null); return <If when={slot() !== null} />; }',
  ].join("\n");
  const goodAIChatSpecimen = 'const empty = variant === "empty" || props.state === "empty"; const failed = props.state === "error"; const initialMessages: AIChatMessage[] = empty || variant === "paged" ? [] : rows; createAIChat({ autoLoadInitialPage: variant === "paged" && !empty && !failed }); return () => { clearTimeout(timer); controller.release(); };';
  const goodAIChatManifest = 'catalogEntry({ id: "AIChatView", states: ["default", "empty", "error"] });';
  const goodAIChatCommand = [
    '// AIChatCommandView',
    'export const COMMAND_RESULT_LIMIT = 4;',
    'export function aiChatCommandSlice(messages: readonly AIChatMessage[]): AIChatMessage[] {',
    '  if (messages.length === 0) return [];',
    '  let start = -1;',
    '  for (let index = messages.length - 1; index >= 0; index -= 1) {',
    '    if (messages[index].role === "user") { start = index; break; }',
    '  }',
    '  if (start < 0) return messages.slice(-1);',
    '  return messages.slice(start, start + COMMAND_RESULT_LIMIT);',
    '}',
    'export type AIChatCommandRenderers = Omit<AIChatRenderers, "renderModelPicker">;',
    'export interface AIChatCommandViewSlots { header?: JSX.Element; leading?: JSX.Element; trailing?: JSX.Element; result?: JSX.Element; empty?: JSX.Element; footer?: JSX.Element; error?: JSX.Element; }',
    'export interface AIChatCommandViewProps extends AIChatCommandRenderers { controller?: AIChatController; options?: AIChatOptions; slots?: AIChatCommandViewSlots; testID?: string; style?: ViewStyle; }',
    'export function AIChatCommandView(props: AIChatCommandViewProps): JSX.Element {',
    '  const parentController = useAIChat();',
    '  const owned = props.options && !props.controller && !parentController ? createAIChat(props.options) : null;',
    '  if (owned) {',
    '    effect(() => () => owned.release());',
    '  }',
    '  const controller = () => props.controller ?? owned ?? parentController;',
    '  const messages = () => controller()?.messages() ?? [];',
    '  const slots = (): AIChatCommandViewSlots => props.slots ?? {};',
    '  const testID = () => props.testID;',
    '  const prefix = () => testID() ?? "ai-chat-command";',
    '  const headerSlot = computed<JSX.Element | null>(() => slots().header ?? null);',
    '  const resultSlot = computed<JSX.Element | null>(() => slots().result ?? null);',
    '  const footerSlot = computed<JSX.Element | null>(() => slots().footer ?? null);',
    '  return (<AIChatProvider controller={controller()!}><View testID={testID()}><AIChatCommandInput controller={controller()!} labels={labels} slots={slots} prefix={prefix()} /><AIChatErrorSlot slot={() => slots().error} testID={`${prefix()}-error`} /><View testID={`${prefix()}-result`}><AIChatCommandResultDefault controller={controller()!} labels={labels} renderers={renderers} slots={slots} prefix={prefix()} /></View><View testID={`${prefix()}-status`} role="status" accessibilityLiveRegion="polite" style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Text>{aiChatStatusText(controller()!.labels(), controller()!.status(), messages().length)}</Text></View></View></AIChatProvider>);',
    '}',
    'function AIChatCommandInput(props) {',
    '  const controller = () => props.controller;',
    '  const running = () => controller().status() === "streaming" || controller().status() === "awaiting-approval";',
    '  const composition = compositionGate();',
    '  const send = (text?: string) => { if (composition.blocked()) return; if (!controller().canSubmit()) return; controller().submit(text); };',
    '  const stop = () => { controller().stop(); };',
    '  const leadingSlot = computed<JSX.Element | null>(() => props.slots().leading ?? null);',
    '  const trailingSlot = computed<JSX.Element | null>(() => props.slots().trailing ?? null);',
    '  return (<InputGroup orientation="inline" testID={`${props.prefix}-input-row`}><If when={leadingSlot() !== null}><InputGroupAddon align="inline-start">{leadingSlot()}</InputGroupAddon></If><InputGroupInput testID={`${props.prefix}-input`} value={controller().draft()} onChange={(value) => controller().setDraft(value)} onSubmit={(text) => send(text)} onCompositionChange={composition.handler} /><InputGroupAddon align="inline-end"><IconButton testID={`${props.prefix}-send`} onPress={() => send()} /><IconButton testID={`${props.prefix}-stop`} onPress={stop} /></InputGroupAddon></InputGroup>);',
    '}',
    'function AIChatCommandResultDefault(props) {',
    '  const result = computed<AIChatMessage[]>(() => aiChatCommandSlice(props.controller.messages()));',
    '  const emptySlot = computed<JSX.Element | null>(() => props.slots().empty ?? null);',
    '  return (<View testID={`${props.prefix}-result-pane`}><If when={result().length === 0}><Empty testID={`${props.prefix}-empty`} /></If><Each of={result()} key={(message) => message.id}>{(message) => (<View testID={`${props.prefix}-result-message-${message().id}`}><AIChatCommandMessageSlot message={message()} /></View>)}</Each></View>);',
    '}',
    'function AIChatCommandMessageSlot(props) {',
    '  const custom = computed<JSX.Element | null>(() => { const render = props.renderers().renderMessage; return render ? render(props.message) : null; });',
    '  return <If when={custom() !== null} else={<AIChatMessageRow message={props.message} renderers={props.renderers} layout="compact" prefix={props.prefix} />}>{custom() ?? null}</If>;',
    '}',
  ].join("\n");
  const goodAIChatCommandSpecimen = 'function AIChatCommandViewSpecimen(props: PreviewRendererProps): JSX.Element { const empty = variant === "empty" || props.state === "empty"; const failed = props.state === "error"; const timer = setTimeout(() => {}, 0); return () => { clearTimeout(timer); controller.release(); }; return <AIChatCommandView testID="preview-ai-chat-command" controller={controller} />; }';
  const goodAIChatCommandManifest = 'catalogEntry({ id: "AIChatCommandView", covers: ["AIChatCommandView"], states: ["default", "empty", "error"] });';
  const goodAIBarrel = 'export { AIChatCommandView, AIChatProvider, AIChatView, aiChatCommandSlice, useAIChat } from "./views/ai-chat/index"; export type { AIChatCommandRenderers, AIChatCommandViewProps, AIChatCommandViewSlots } from "./views/ai-chat/index";';
  const goodDecision = [
    'const CARD_RADIUS = R.floating;',
    'const CARD_PADDING = 6;',
    'const ROW_RADIUS = concentric(CARD_RADIUS, CARD_PADDING);',
    'const ROW_HEIGHT = 56;',
    'export type DecisionCardStatus = "open" | "answered" | "timeout" | "cancelled";',
    'export type DecisionCardLabels = { showSensitive: string; hideSensitive: string; sensitiveHint: string; };',
    'export interface DecisionCardProps {',
    '  title: string;',
    '  description?: string;',
    '  status?: DecisionCardStatus;',
    '  prompt?: string;',
    '  options?: DecisionOption[];',
    '  allowFreeText?: boolean;',
    '  skipAllowed?: boolean;',
    '  questions?: DecisionQuestion[];',
    '  answers?: Record<string, DecisionAnswerRecord>;',
    '  readOnly?: boolean;',
    '  readOnlyReason?: string;',
    '  conflict?: string | null;',
    '  submitting?: boolean;',
    '  receipt?: DecisionReceipt;',
    '  canSkip?: boolean;',
    '  activeOptionId?: string | null;',
    '  onActiveOptionChange?: (optionId: string | null, questionId: string | null) => void;',
    '  deadline?: number;',
    '  paused?: boolean;',
    '  pausedAt?: number;',
    '  adjusting?: boolean;',
    '  canAdjust?: boolean;',
    '  onAdjustDeadline?: (mode: "pause" | "resume") => void;',
    '  onExpire?: () => void;',
    '  deadlineLabel?: (remainingSeconds: number) => string;',
    '  deadlineControl?: JSX.Element;',
    '  pauseOnTyping?: boolean;',
    '  sensitive?: boolean;',
    '  onSelectOption?: (optionId: string, questionId: string | null) => void;',
    '  onSubmit?: (answer: DecisionAnswer) => void;',
    '  onSkip?: (questionId: string | null) => void;',
    '  onSensitiveRevealChange?: (revealed: boolean, questionId: string | null) => void;',
    '  labels?: Partial<DecisionCardLabels>;',
    '  accessibilityLabel?: string;',
    '  testID?: string;',
    '  style?: ViewStyle;',
    '}',
    '// ---------------------------------------------------------------------------',
    '// Inner free-text field',
    'export function DecisionCard(props: DecisionCardProps) {',
    '  const canSkip = () => props.canSkip !== false;',
    '  const stopTimer = () => {};',
    '  cleanup(stopTimer);',
    '  const remainingCount = (): number => (props.questions ?? []).filter((question) => answers()[question.questionId] === undefined).length;',
    '  const tick = () => { setInterval(tick, 100); if (expiredFor !== deadline) { props.onExpire?.(); } };',
    '  const flush = () => { if (adjusting()) return; effectiveDeadline = Date.now() + frozenRemaining; const frozen = lastRunning ?? Math.max(0, deadline - Date.now()); pendingMode.set("resume"); };',
    '  const requestTypingPause = () => { if (wantPause() || ownedPause || paused()) return; };',
    '  const requestTypingResume = () => { if (!wanted && !ownedPause) return; };',
    '  effect(() => { if (lifecycle() !== "background") return; });',
    '  effect(() => { if (status() === "open" && !readOnly()) return; });',
    '  effect(() => () => { if (!ownedPause) return; pendingMode.set(null); props.onAdjustDeadline?.("resume"); });',
    '  const selectOption = (optionId: string, questionId: string | null) => { if (!interactive() || !canSkip() || !props.onSkip) return; };',
    '  const locked = () => record() !== undefined;',
    '  const answerable = () => !locked() && status() === "open";',
    '  const disabled = () => !interactive(); const row = <View testID={`${rowTestID()}-cursor`} disabled={disabled()} style={{ minHeight: ROW_HEIGHT, opacity: disabled() ? 0.55 : 1 }}><Text>{option.recommended}</Text><Input masked={props.masked()} /></View>;',
    '  const receiptBlock = () => receipt.answerSummary !== undefined && receipt.answeredBy !== undefined && receipt.answeredAt !== undefined && receipt.irreversibleNote !== undefined;',
    '  const statusWord = () => { const st = status(); if (st === "answered") return "a"; if (st === "timeout") return "t"; if (st === "cancelled") return "c"; return ""; };',
    '  return (',
    '    <View role="group" accessibilityLabel={props.accessibilityLabel ?? props.title}>',
    '      <View testID={`${prefix()}-time-left`} />',
    '      <View testID={`${prefix()}-paused`} />',
    '      <View testID={`${prefix()}-remaining`} />',
    '      <View testID={`${prefix()}-status`} />',
    '      <View testID={`${prefix()}-submitting`} />',
    '      <View testID={`${prefix()}-readonly`} />',
    '      <View testID={`${prefix()}-conflict`} />',
    '      <View testID={`${prefix()}-receipt`} />',
    '      <View testID={`${prefix()}-receipt-answer`} />',
    '      <View testID={`${prefix()}-receipt-by`} />',
    '      <View testID={`${prefix()}-receipt-at`} />',
    '      <View testID={`${prefix()}-receipt-irreversible`} />',
    '      <View testID={`${prefix()}-question-${qid()}`} />',
    '      <View testID={`${prefix()}-answer-${questionId}`} />',
    '      <View testID={`${prefix()}-input-${questionId}`} />',
    '      <View testID={`${prefix()}-sensitive-toggle-${questionId}`} />',
    '      <View testID={`${prefix()}-input`} />',
    '      <View testID={`${prefix()}-sensitive-toggle`} />',
    '      <View testID={`${prefix()}-skip-${questionId}`} />',
    '      <View testID={`${prefix()}-submit-${questionId}`} />',
    '      <View testID={`${prefix()}-skip`} />',
    '      <View testID={`${prefix()}-submit`} />',
    '      <View testID={`${prefix()}-pause`} />',
    '      <View testID={`${prefix()}-resume`} />',
    '      <View testID={`${prefix()}-option-${option.optionId}`} />',
    '      <View testID={`${prefix()}-option-${questionId}-${option.optionId}`} />',
    '    </View>',
    '  );',
    '}',
    'const labels = () => ({ showSensitive: "Show answer", hideSensitive: "Hide answer", sensitiveHint: "Masked.", pause: "Pause timer", resume: "Resume timer" });',
  ].join("\n");
  const goodDecisionManifest = 'catalogEntry({ id: "DecisionCard", covers: ["DecisionCard"], states: ["default", "disabled", "loading", "error"] });';
  const goodDecisionSpecimen = 'function DecisionCardSpecimen(props: PreviewRendererProps): JSX.Element { const stateProps = () => { if (state === "disabled") return { readOnly: true, readOnlyReason: t("catalog.spec.ai.decisionReadOnlyReason") }; if (state === "loading") return { submitting: true }; if (state === "error") return { conflict: t("catalog.spec.ai.decisionConflict") }; return {}; }; return <View testID="preview-decision-default"><DecisionCard /></View>; } function Batch() { return <View testID="preview-decision-batch" />; }';
  const goodDecisionBarrel = 'export { DecisionCard } from "./kit/decision"; export type { DecisionCardLabels, DecisionCardProps } from "./kit/decision";';
  const goodNavigation = [
    'import { Radio as BaseRadio, RadioGroup as BaseRadioGroup } from "nsh/base";',
    'export function Segmented(props: SegmentedProps) {',
    '  const segmentStyle = (checked: boolean, disabled?: boolean): ViewStyle => ({ height: 30, paddingHorizontal: 12, ...corners(concentric(12, 3)), flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, opacity: disabled ? 0.45 : 1, ...(checked ? selected() : {}), ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor, boxShadow") });',
    '  return (',
    '    <View testID={props.testID} style={{ position: "relative", alignSelf: "flex-start", ...(props.style ?? {}) }}>',
    '      <BaseRadioGroup axis="horizontal" accessibilityLabel={props.accessibilityLabel} style={{ flexDirection: "row", gap: 2, padding: 3, ...corners(12), ...well() }}>',
    '        <Each of={props.items} key={(item) => item.id}>',
    '          {(item) => {',
    '            const active = () => props.value === item().id;',
    '            return (',
    '              <BaseRadio checked={active()} disabled={item().disabled} onChange={(event) => { if (event.checked) props.onChange(item().id); }} accessibilityLabel={item().label} testID={item().testID} style={segmentStyle(active(), item().disabled)}>',
    '                <If when={Boolean(item().icon)}><NavIcon name={item().icon ?? "circle-check"} size={14} active={active()} /></If>',
    '                <Text style={{ fontSize: 13, fontWeight: active() ? "600" : "450" }}>{item().label}</Text>',
    '                <If when={item().count !== undefined}><Text style={{ fontSize: 11, fontWeight: "500" }}>{item().count ?? 0}</Text></If>',
    '              </BaseRadio>',
    '            );',
    '          }}',
    '        </Each>',
    '      </BaseRadioGroup>',
    '    </View>',
    '  );',
    '}',
    'export type CollapsibleVariant = "framed" | "bare";',
    'export type CollapsibleProps = { open: boolean; onOpenChange: (open: boolean) => void; title: string; variant?: CollapsibleVariant; };',
    'const COLLAPSIBLE_FRAME_INSET = 6;',
    'function collapsibleFrameStyle(variant: CollapsibleVariant, style?: ViewStyle): ViewStyle {',
    '  return variant === "bare" ? { ...(style ?? {}) } : { ...panel(), padding: COLLAPSIBLE_FRAME_INSET, ...(style ?? {}) };',
    '}',
    'function collapsibleRowRadius(variant: CollapsibleVariant): number {',
    '  return variant === "bare" ? R.control : concentric(R.card, COLLAPSIBLE_FRAME_INSET);',
    '}',
    'export function Collapsible(props: CollapsibleProps) {',
    '  const variant = (): CollapsibleVariant => props.variant ?? "framed";',
    '  return (',
    '    <View testID={props.testID} style={collapsibleFrameStyle(variant(), props.style)}>',
    '      <BaseCollapsible open={props.open} reveal={props.reveal ?? true} content={<View>{props.children}</View>}>',
    '        <View role="button" accessibilityLabel={props.accessibilityLabel ?? props.title} accessibilityState={{ expanded: props.open, disabled: props.disabled }} onPress={() => { if (!props.disabled) props.onOpenChange(!props.open); }} hoverStyle={props.disabled ? undefined : hovered()} activeStyle={pressed} style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 42, paddingHorizontal: 10, paddingVertical: 7, ...corners(collapsibleRowRadius(variant())), opacity: props.disabled ? 0.45 : 1, ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity") }}>',
    '          <View style={{ ...control(), width: 28, height: 28, ...corners(concentric(collapsibleRowRadius(variant()), 1)), alignItems: "center", justifyContent: "center" }}>',
    '            <Icon name={props.icon ?? "circle-check"} size={15} tint={props.open ? toneInk("brand") : token("muted-foreground")} />',
    '          </View>',
    '          <View style={{ flex: 1, gap: 1, minWidth: 0 }}><Text style={{ fontSize: 13.5, fontWeight: "500", color: token("foreground") }}>{props.title}</Text></View>',
    '          <View style={{ width: 16, height: 16, alignItems: "center", justifyContent: "center", rotate: props.open ? 90 : 0, ...motion(MOTION.base, MOTION.float, "transform") }}>',
    '            <Icon name="chevron-right" size={14} tint={token("muted-foreground")} />',
    '          </View>',
    '        </View>',
    '      </BaseCollapsible>',
    '    </View>',
    '  );',
    '}',
  ].join("\n");

  const goodPreviewCatalog = [
    'export const PREVIEW_STATES = ["default", "hover", "focus", "disabled", "loading", "empty", "error"] as const;',
    'export type PreviewStateId = (typeof PREVIEW_STATES)[number];',
    'export type PreviewCatalogVariant = { readonly id: string; readonly label: string; };',
    'export type PreviewCatalogEntry = {',
    '  readonly id: string;',
    '  readonly name: string;',
    '  readonly category: string;',
    '  readonly tags?: readonly string[];',
    '  readonly variants: readonly PreviewCatalogVariant[];',
    '  readonly states: readonly PreviewStateId[];',
    '  readonly explanations?: Partial<Record<PreviewStateId, string>>;',
    '};',
    'export type PreviewCatalogCategory = { readonly id: string; readonly label: string; readonly icon?: IconName; };',
    'export type PreviewRendererProps = { readonly variantId: string; readonly state: PreviewStateId; };',
    'export type PreviewRenderer = (props: PreviewRendererProps) => JSX.Element;',
    'export const PREVIEW_OTHER_CATEGORY = { id: "__other", label: "Other" };',
    'export type PreviewPanelLabels = { readonly search: string; readonly otherCategory: string; };',
    'export const DEFAULT_PREVIEW_PANEL_LABELS: PreviewPanelLabels = { search: "Search", otherCategory: "Other", };',
    'export function resolvePreviewPanelLabels(partial?: Partial<PreviewPanelLabels>): PreviewPanelLabels {',
    '  return partial ? { ...DEFAULT_PREVIEW_PANEL_LABELS, ...partial } : DEFAULT_PREVIEW_PANEL_LABELS;',
    '}',
    'function isPreviewStateId(value: string | null | undefined): value is PreviewStateId { return value === "default"; }',
    'export function previewResolveEntry(entries: readonly PreviewCatalogEntry[], id: string | null | undefined): PreviewCatalogEntry | undefined {',
    '  const found = id ? entries.find((entry) => entry.id === id) : undefined;',
    '  return found ?? entries[0];',
    '}',
    'export function previewResolveVariant(entry: PreviewCatalogEntry, id: string | null | undefined): PreviewCatalogVariant | undefined { return entry.variants[0]; }',
    'export function previewVariantState(variant: PreviewCatalogVariant | null | undefined): PreviewStateId | undefined {',
    '  const raw = variant?.props?.previewState;',
    '  return typeof raw === "string" && isPreviewStateId(raw) ? raw : undefined;',
    '}',
    'export function previewResolveState(entry: PreviewCatalogEntry, id: string | null | undefined): PreviewStateId {',
    '  if (isPreviewStateId(id)) return id;',
    '  if (entry.states.includes("default")) return "default";',
    '  return entry.states[0] ?? "default";',
    '}',
    'export function previewIsStateSupported(entry: PreviewCatalogEntry, state: PreviewStateId): boolean {',
    '  return entry.states.includes(state);',
    '}',
    'export function previewSupportFor(entry: PreviewCatalogEntry, state: PreviewStateId, generic: string = "Generic") {',
    '  return entry.explanations?.[state] ?? generic;',
    '}',
    'export function previewStateOptions(entry: PreviewCatalogEntry): PreviewStateOption[] { return []; }',
    'export function previewExplanationFor(entry: PreviewCatalogEntry, state: PreviewStateId): string { return ""; }',
    'export function previewFilterEntries(entries: readonly PreviewCatalogEntry[], query: string) {',
    '  const terms = query.trim().toLowerCase().split(/\\s+/).filter(Boolean);',
    '  return entries.filter((entry) => terms.every((term) => true));',
    '}',
    'export function previewGroupEntries(entries: readonly PreviewCatalogEntry[], categories: readonly PreviewCatalogCategory[], otherLabel: string = PREVIEW_OTHER_CATEGORY.label) {',
    '  return [{ synthetic: true, label: otherLabel, }];',
    '}',
    'export function previewParseSelection(entries: readonly PreviewCatalogEntry[], search: string) {',
    '  const theme = search;',
    '  return theme === "light" || theme === "dark" ? theme : null;',
    '}',
  ].join("\n");
  const goodPreviewPanel = [
    'import { previewVariantState } from "./catalog";',
    'function EntryRow(props: { entry: PreviewCatalogEntry; active: boolean; onPress: () => void; onIntent?: () => void }) {',
    '  return <View role="button" onPress={props.onPress} onMouseEnter={props.onIntent} onFocusIn={props.onIntent} />;',
    '}',
    'const RENDERER_IDS = new WeakMap<PreviewRenderer, number>();',
    'let nextRendererId = 1;',
    'function rendererId(renderer: PreviewRenderer | undefined): number {',
    '  if (!renderer) return 0;',
    '  let id = RENDERER_IDS.get(renderer);',
    '  if (id === undefined) { id = nextRendererId; nextRendererId += 1; RENDERER_IDS.set(renderer, id); }',
    '  return id;',
    '}',
    'export type PreviewPanelProps = {',
    '  readonly entries: readonly PreviewCatalogEntry[];',
    '  readonly renderers: Readonly<Record<string, PreviewRenderer>>;',
    '  readonly categories?: readonly PreviewCatalogCategory[];',
    '  readonly labels?: Partial<PreviewPanelLabels>;',
    '  readonly testID?: string;',
    '  readonly onEntryIntent?: (entryId: string) => void;',
    '  readonly syncStateToVariant?: boolean;',
    '  readonly edgeFade?: boolean;',
    '  readonly style?: ViewStyle;',
    '};',
    'export function PreviewPanel(props: PreviewPanelProps): JSX.Element {',
    '  const entries = (): readonly PreviewCatalogEntry[] => props.entries ?? [];',
    '  const renderers = (): Readonly<Record<string, PreviewRenderer>> => props.renderers ?? {};',
    '  const labels = (): PreviewPanelLabels => resolvePreviewPanelLabels(props.labels);',
    '  const givenCategories = (): readonly PreviewCatalogCategory[] | undefined => props.categories;',
    '  const prefix = (): string => props.testID ?? "preview";',
    '  const syncStateToVariant = (): boolean => props.syncStateToVariant === true;',
    '  const NARROW_WIDTH = 820;',
    '  const BAY_MIN_HEIGHT = 170;',
    '  const BAY_MAX_HEIGHT = 420;',
    '  const q = containerQuery();',
    '  const narrow = (): boolean => q.narrow(NARROW_WIDTH);',
    '  const compact = (): boolean => q.narrow(520);',
    '  const initial = previewParseSelection(entries(), previewSearch());',
    '  if (initial?.scheme) setColorScheme(initial.scheme);',
    '  let touched = false;',
    '  setTimeout(() => { if (touched) return; const requested = previewParseSelection(entries(), previewSearch()); if (requested.scheme) setColorScheme(requested.scheme); }, 0);',
    '  function previewSearch(): string { const url = UrlScheme.url(); return url ? new URL(url, "http://local").search : ((globalThis as { location?: { search?: string } }).location?.search ?? ""); }',
    '  const catalogKey = (): string => entries().map((item) => item.id).join("|");',
    '  let lastCatalogKey: string | null = null;',
    '  effect(() => {',
    '    const key = catalogKey();',
    '    if (key === lastCatalogKey) return;',
    '    lastCatalogKey = key;',
    '    const list = entries();',
    '    const first = list[0];',
    '    if (!first) {',
    '      entryId.set("");',
    '      stateId.set("default");',
    '      return;',
    '    }',
    '    entryId.set(first.id);',
    '    stateId.set(previewResolveState(first, "default"));',
    '  });',
    '  const current = entry();',
    '  const selectEntry = (id: string) => {',
    '    touched = true;',
    '    const next = previewResolveEntry(entries(), id);',
    '    if (!next) return;',
    '    props.onEntryIntent?.(next.id);',
    '    batch(() => {',
    '      entryId.set(next.id);',
    '    });',
    '  };',
    '  const isSupported = (): boolean => previewIsStateSupported(current, state());',
    '  const supportNote = (): string => previewExplanationFor(current, state(), labels().unsupportedGeneric);',
    '  const states = previewStateOptions(current);',
    '  const railState = () => ({ mode: "auto" as const, offsetY: 0, contentHeight: 0, viewportHeight: 0 });',
    '  const railMounted = () => rampMounted(railState());',
    '  const railTopHeight = RAIL_SEARCH_HEIGHT;',
    '  const railProgress = (dir: "top" | "bottom") => rampProgress({ ...railState(), height: dir === "top" ? railTopHeight : RAIL_BLUR_HEIGHT, dir });',
    '  const railEdgeFade = (): boolean => props.edgeFade === true;',
    '  const railEdgeState = (): EdgeFadeInput => ({ offsetY: railOffset(), contentHeight: railContent(), viewportHeight: railViewport(), height: RAIL_BLUR_HEIGHT });',
    '  const grouped = (): PreviewCatalogGroup[] => previewGroupEntries(filtered(), categories(), labels().otherCategory);',
    '  const otherCategory = (): PreviewCatalogCategory => ({ id: "__other", label: labels().otherCategory });',
    '  const variantLabel = variant()?.label ?? labels().noVariants;',
    '  const scenarioKey = (): string => `${entry()?.id ?? ""}:${variant()?.id ?? ""}:${state()}:${locale()}:${rendererId(renderer())}`;',
    '  return (',
    '    <View testID={prefix()} style={{ flexDirection: "column", gap: 14, width: "100%", flexGrow: 1, flexShrink: 1, minHeight: 0 }} onLayout={q.onLayout}>',
    '      <View style={{ flexDirection: narrow() ? "column" : "row", alignItems: "flex-start", flex: 1, minHeight: 0, width: "100%", gap: 14 }}>',
    '      <Panel testID={`${prefix()}-rail-panel`} style={{ ...groundedSurface(token("panel"), BLUR.pane, pageGround()) }}>',
    '        <View testID={`${prefix()}-rail`}>',
    '          <EdgeFade enabled={railEdgeFade} state={railEdgeState} testID={`${prefix()}-rail-edge-fade`} style={{ maxHeight: RAIL_MAX_HEIGHT, flexShrink: 1, minHeight: 0 }}>',
    '            <Scroll testID={`${prefix()}-rail-scroll`}><View testID={`${prefix()}-rail-content`} /></Scroll>',
    '          </EdgeFade>',
    '          <If when={railMounted()}>',
    '            <ProgressiveBlur rows={buildRows({ mode: nativeMode() })} dir="top" reveal={() => railProgress("top")} testID={`${prefix()}-rail-blur-top`} />',
    '            <ProgressiveBlur rows={buildRows({ mode: nativeMode() })} dir="bottom" reveal={() => railProgress("bottom")} testID={`${prefix()}-rail-blur-bottom`} />',
    '          </If>',
    '          <View testID={`${prefix()}-rail-search`}><GlassField /><Text testID={`${prefix()}-search-count`} /></View>',
    '        </View>',
    '      </Panel>',
    '      <Picker testID={`${prefix()}-component-picker`} items={entryItems()} onChange={selectEntry} onOpenChange={(open) => {',
    '        const current = entry();',
    '        if (open && current) props.onEntryIntent?.(current.id);',
    '      }} />',
    '      <View style={{ flex: 1, minHeight: 0, alignSelf: "stretch", width: narrow() ? "100%" : undefined, gap: 14 }}>',
    '      <Picker testID={`${prefix()}-variant-picker`} onChange={(value) => { touched = true; const current = entry(); const chosen = current ? current.variants.find((item) => item.id === value) : undefined; const mapped = previewVariantState(chosen); if (syncStateToVariant() && current && mapped !== undefined && current.states.includes(mapped)) { batch(() => { variantId.set(value); stateId.set(mapped); }); } else { variantId.set(value); } }} />',
    '      <Picker testID={`${prefix()}-state-picker`} />',
    '      <Select items={[]} />',
    '      <View testID={`${prefix()}-bay`} style={{ ...well(), ...corners(10), width: "100%", minHeight: BAY_MIN_HEIGHT, maxHeight: BAY_MAX_HEIGHT, flexShrink: 1, overflow: "hidden", flexDirection: "column", ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow") }}>',
    '        <Scroll testID={`${prefix()}-bay-scroll`} style={{ flex: "1 1 auto", minHeight: 0, width: "100%" }} contentStyle={{ minHeight: BAY_MIN_HEIGHT, padding: 24, alignItems: "center", justifyContent: "center" }}>',
    '        <Each of={[scenarioKey()]}>{(scenario) => <Specimen />}</Each>',
    '        <Each of={[current.id]}>{(item) => <EntryRow entry={item()} active={entry()?.id === item().id} onPress={() => selectEntry(item().id)} onIntent={props.onEntryIntent ? () => props.onEntryIntent?.(item().id) : undefined} />}</Each>',
    '        <Render variantId={variant()?.id ?? ""} state={state()} />',
    '        <Text>{labels().noRenderer(current.id)}</Text>',
    '        <Text>{labels().registryDisagrees}</Text>',
    '        <Text>{entry()?.source ?? ""}{entry()?.renderedBy ?? ""}{entry()?.summary ?? ""}{entry()?.tags ?? ""}{entry()?.covers ?? ""}{entry()?.notes ?? ""}{entry()?.runtimeNote ?? ""}</Text>',
    '        </Scroll>',
    '      </View>',
    '      </View>',
    '      </View>',
    '    </View>',
    '  );',
    '}',
  ].join("\n");
  const goodPreviewIndex = 'export { DEFAULT_PREVIEW_PANEL_LABELS, PREVIEW_OTHER_CATEGORY, PREVIEW_STATES, previewExplanationFor, previewFilterEntries, previewGroupEntries, previewIsStateSupported, previewParseSelection, previewResolveEntry, previewResolveState, previewResolveVariant, previewStateOptions, previewSupportFor, previewVariantState, resolvePreviewPanelLabels } from "./catalog"; export type { PreviewCatalogCategory, PreviewCatalogEntry, PreviewCatalogGroup, PreviewCatalogVariant, PreviewPanelLabels, PreviewRenderer, PreviewRendererProps, PreviewSelection, PreviewStateId, PreviewStateOption } from "./catalog"; export { PreviewPanel } from "./panel"; export type { PreviewPanelProps } from "./panel";';
  const goodPreviewBarrel = 'export { DEFAULT_PREVIEW_PANEL_LABELS, PREVIEW_OTHER_CATEGORY, PREVIEW_STATES, PreviewPanel, previewExplanationFor, previewFilterEntries, previewGroupEntries, previewIsStateSupported, previewParseSelection, previewResolveEntry, previewResolveState, previewResolveVariant, previewStateOptions, previewSupportFor, previewVariantState, resolvePreviewPanelLabels } from "./preview/index"; export type { PreviewCatalogCategory, PreviewCatalogEntry, PreviewCatalogGroup, PreviewCatalogVariant, PreviewPanelLabels, PreviewPanelProps, PreviewRenderer, PreviewRendererProps, PreviewSelection, PreviewStateId, PreviewStateOption } from "./preview/index";';
  const goodPreviewManifest = 'catalogEntry({ id: "PreviewPanel", category: "shell", covers: ["PreviewPanel"], source: "src/sg/preview/panel.tsx PreviewPanel · src/sg/preview/catalog.ts", states: ["default", "empty"], variants: [{ id: "mini", label: "Mini showcase" }] }); const BUTTON_VARIANTS = [{ id: "pill", labelKey: "preview.variant.pill", props: { shape: "pill" } }, { id: "custom-icon", labelKey: "preview.variant.customIcon", props: { icon: "custom-node" } }];';
  const goodPreviewSpecimen = 'function PreviewPanelSpecimen(props: PreviewRendererProps): JSX.Element { function RevenueCard() { return <View />; } function RecentActivity() { return <View />; } if (props.state === "empty") return <PreviewPanel entries={[]} renderers={{}} />; return <PreviewPanel entries={[RevenueCard, RecentActivity]} renderers={renderers} />; }';
  const goodPreviewDemoPanel = 'import { t } from "nsh/i18n"; import { PreviewPanel } from "../sg/preview"; import { demoCatalog, demoCategories } from "./helpers"; import { preloadSpecimen, previewRenderers } from "./registry"; export function ComponentsPreviewPanel() { const entries = computed(() => demoCatalog(translate)); const categories = computed(() => demoCategories(translate)); const labels = computed(() => ({ search: t("preview.panel.search"), count: t("preview.panel.count"), variant: t("preview.panel.variant"), state: t("preview.panel.state"), noRenderer: t("preview.panel.noRenderer"), registryDisagrees: t("preview.panel.registryDisagrees"), unsupportedGeneric: t("preview.unsupported.generic"), covers: t("catalog.panel.covers") })); return <PreviewPanel entries={entries()} renderers={previewRenderers} categories={categories()} labels={labels()} onEntryIntent={(id) => void preloadSpecimen(id)} />; }';
  const goodPreviewDemoHelpers = 'import { previewResolveEntry, previewResolveVariant, previewResolveState, previewIsStateSupported, previewStateOptions, previewExplanationFor, previewFilterEntries, previewGroupEntries, previewParseSelection } from "../sg/preview"; export function resolveEntry(entries, id) { return previewResolveEntry(entries, id); } export function resolveVariant(entry, id) { return previewResolveVariant(entry, id); } export function resolveState(entry, id) { return previewResolveState(entry, id); } export function isStateSupported(entry, state) { return previewIsStateSupported(entry, state); } export function stateOptions(entry) { return previewStateOptions(entry); } export function explanationFor(entry, state, translate) { return previewExplanationFor(entry, state, translate("preview.unsupported.generic")); } export function filterEntries(entries, query, translate) { return previewFilterEntries(entries, query); } export function groupEntries(entries) { return previewGroupEntries(entries, []); } export function parsePreviewSelection(entries, search) { return previewParseSelection(entries, search); }';

  const goodProgressiveBlur = [
    'export type EdgeFadeMaskInput = {',
    '  top: number;',
    '  bottom: number;',
    '};',
    'export function edgeFadeMask(input: EdgeFadeMaskInput): string | undefined {',
    '  const top = clampEdgeFadePct(input.top);',
    '  let bottom = clampEdgeFadePct(input.bottom);',
    '  if (top + bottom > 100) bottom = 100 - top;',
    '  if (top === 0 && bottom === 0) return undefined;',
    '  const stops: string[] = [];',
    '  if (top > 0) stops.push("transparent 0%");',
    '  stops.push(top > 0 ? `black ${pct(top)}` : "black 0%");',
    '  const opaqueFrom = top > 0 ? top : 0;',
    '  if (bottom > 0) {',
    '    const opaqueUntil = 100 - bottom;',
    '    if (opaqueUntil > opaqueFrom) stops.push(`black ${pct(opaqueUntil)}`);',
    '    stops.push("transparent 100%");',
    '  } else if (opaqueFrom < 100) {',
    '    stops.push("black 100%");',
    '  }',
    '  return `linear-gradient(to bottom, ${stops.join(", ")})`;',
    '}',
    'const clampEdgeFadePct = (n: number): number =>',
    '  Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;',
    'const pct = (n: number): string => `${Math.round(n * 100) / 100}%`;',
    'export type EdgeFadeInput = {',
    '  offsetY: number;',
    '  contentHeight: number;',
    '  viewportHeight: number;',
    '  height?: number;',
    '};',
    'export function edgeFadeMaskFor(input: EdgeFadeInput): string | undefined {',
    '  const height = clampSidebarBlurHeight(input.height);',
    '  const state: SidebarRampInput = {',
    '    mode: "auto",',
    '    offsetY: input.offsetY,',
    '    contentHeight: input.contentHeight,',
    '    viewportHeight: input.viewportHeight,',
    '  };',
    '  if (!rampMounted(state)) return undefined;',
    '  const depth = Math.min(50, (height / state.viewportHeight) * 100);',
    '  const top = rampProgress({ ...state, height, dir: "top" });',
    '  const bottom = rampProgress({ ...state, height, dir: "bottom" });',
    '  const p2 = (n: number) => Math.round(n * 100) / 100;',
    '  return edgeFadeMask({ top: p2(depth * top), bottom: p2(depth * bottom) });',
    '}',
    'export type EdgeFadeProps = {',
    '  state: () => EdgeFadeInput;',
    '  enabled?: () => boolean;',
    '  style?: object;',
    '  testID?: string;',
    '  children?: JSX.Element;',
    '};',
    'export function edgeFadeViewStyle(mask: string | undefined, base?: object): object {',
    '  return { ...(base ?? {}), ...(mask ? { maskImage: mask } : {}) };',
    '}',
    'export function EdgeFade(props: EdgeFadeProps): JSX.Element {',
    '  const mask = (): string | undefined => (props.enabled && !props.enabled() ? undefined : edgeFadeMaskFor(props.state()));',
    '  return (',
    '    <View',
    '      testID={props.testID}',
    '      accessibilityValue={{ text: mask() ?? "none" }}',
    '      style={edgeFadeViewStyle(mask(), props.style)}',
    '    >',
    '      {props.children}',
    '    </View>',
    '  );',
    '}',
    'export function sidebarRampFor(input: SidebarRampInput): { top: boolean; bottom: boolean } {',
    '  if (input.mode === "off") return { top: false, bottom: false };',
    '  if (input.mode === "always") { const on = input.contentHeight > 0; return { top: on, bottom: on }; }',
    '  const overflow = input.overflow ?? input.contentHeight > input.viewportHeight + 1;',
    '  if (!overflow) return { top: false, bottom: false };',
    '  return { top: true, bottom: true };',
    '}',
    'export function rampMounted(input: SidebarRampInput): boolean {',
    '  if (input.mode === "off") return false;',
    '  if (!(input.contentHeight > 0)) return false;',
    '  if (input.mode === "always") return true;',
    '  if (input.viewportHeight <= 0) return false;',
    '  const overflow = input.overflow ?? input.contentHeight > input.viewportHeight + 1;',
    '  return overflow;',
    '}',
    'export function rampProgress(input: RampProgressInput): number {',
    '  if (input.mode === "off") return 0;',
    '  if (!(input.contentHeight > 0)) return 0;',
    '  if (input.mode === "always") return 1;',
    '  const offset = Math.max(0, input.offsetY);',
    '  const raw = input.dir === "bottom" || input.dir === "right" ? (input.contentHeight - (offset + input.viewportHeight)) / input.height : offset / input.height;',
    '  return Math.round(Math.min(1, Math.max(0, raw)) * 1000) / 1000;',
    '}',
    'export function backdropBlurAvailable(): boolean { if (platform.os === "linux" || platform.os === "android" || platform.idiom === "terminal") return false; return true; }',
    'function revealTranslate(dir: PBDirection, progress: number): string {',
    '  const off = Math.round((1 - progress) * 1000) / 10;',
    '  return `0 ${-off}%`;',
    '}',
    'export function buildRows(opts: BuildOptions): PBRow[] {',
    '  const mode: PBMode = liveBlurBlocked() ? "fallback" : (opts.mode ?? nativeMode());',
    '  if (mode === "fallback") return fallbackRows({ dir: opts.dir, tint: opts.tint });',
    '  const count = Math.min(16, Math.max(1, Math.round(opts.count)));',
    '  const band = 100 / count;',
    '  for (let k = 0; k < count; k++) {',
    '    const blur = p2(maxBlur / 2 ** (count - 1 - k));',
    '    const start = p2(k * band);',
    '    const mask = k === count - 1',
    '      ? `linear-gradient(${axis}, transparent ${start}%, black 100%)`',
    '      : `linear-gradient(${axis}, transparent ${start}%, black ${p2((k + 1) * band)}%, black ${p2((k + 2) * band)}%, transparent ${p2((k + 3) * band)}%)`;',
    '    rows.push({ id: `${opts.dir}:blur:${count}:${k}`, style: { backdropFilter: `blur(${blur}px)`, maskImage: mask }, meta: { layer: k + 1, blur, reach: 100 - start, on: true, fallback: false } });',
    '  }',
    '  return rows;',
    '}',
    'export type ProgressiveBlurProps = { rows: () => PBRow[]; style?: object; testID?: string; reveal?: () => number; dir?: PBDirection };',
    'export function ProgressiveBlur(props: ProgressiveBlurProps): JSX.Element {',
    '  const progress = (): number => { if (!props.reveal) return 1; return Math.min(1, Math.max(0, Number(props.reveal()))); };',
    '  return (',
    '    <View testID={props.testID} accessibilityValue={props.reveal ? { text: progress().toFixed(2) } : undefined}>',
    '      <View style={{ translate: revealTranslate(dir(), progress()), ...motion(MOTION.base, MOTION.ease, "transform, opacity") }}>',
    '        <Each of={props.rows()} key={(row) => (row as PBRow).id}>{(row) => <View style={row().style} />}</Each>',
    '      </View>',
    '    </View>',
    '  );',
    '}',
  ].join("\n");
  const goodGround = [
    'export const PageGroundContext = createContext<GroundLayers>(() => []);',
    'export function pageGround(): readonly string[] {',
    '  return PageGroundContext()();',
    '}',
    'export function PageGroundProvider(props: { layers: GroundLayers; children?: JSX.Element }) {',
    '  return <PageGroundContext.Provider value={props.layers}>{props.children}</PageGroundContext.Provider>;',
    '}',
    'export function groundedFill(fill: string, ground: readonly string[] = pageGround()): { backgroundColor: string; backgroundImage: string } {',
    '  const layers = [fill, ...ground];',
    '  return {',
    '    backgroundColor: token("background"),',
    '    backgroundImage: layers.map((layer) => `linear-gradient(${layer}, ${layer})`).join(", "),',
    '  };',
    '}',
    'export function groundedSurface(fill: string, blur: string, ground: readonly string[] = pageGround()): { backgroundColor: string; backgroundImage: string; backdropFilter?: string } {',
    '  return { ...groundedFill(fill, ground), ...blurStyle(blur) };',
    '}',
  ].join("\n");
  const goodPageTransition = [
    'export type PageStackProps = {',
    '  activeId: string;',
    '  renderPage?: (id: string) => JSX.Element;',
    '  children?: JSX.Element;',
    '  ground?: () => readonly string[];',
    '};',
    'export function PageStack(props: PageStackProps) {',
    '  const groundWrapped = (id: string): JSX.Element => {',
    '    if (!props.ground) return props.renderPage ? props.renderPage(id) : props.children;',
    '    return (',
    '      <PageGroundProvider layers={props.ground}>',
    '        {() => (props.renderPage ? props.renderPage(id) : props.children)}',
    '      </PageGroundProvider>',
    '    );',
    '  };',
    '  return (',
    '    <View>',
    '      <View testID="sg-page-shared">{groundWrapped(id())}</View>',
    '      {outgoing() !== null ? groundWrapped(outgoing() as string) : null}',
    '    </View>',
    '  );',
    '}',
  ].join("\n");
  const goodBlurGate = 'export function blurBlocked(os: string | undefined, idiom?: string): boolean { return os === "linux" || os === "android" || idiom === "terminal"; }\nexport function liveBlurBlocked(): boolean { try { return blurBlocked(platform.os, platform.idiom); } catch { return false; } }\nexport function blurStyle(blur: string | undefined): { backdropFilter?: string } { return blur && !liveBlurBlocked() ? { backdropFilter: blur } : {}; }\nexport function surfaceStyle(fill: string, blur?: string): { backgroundColor: string; backgroundImage?: string; backdropFilter?: string } { if (liveBlurBlocked()) return { backgroundColor: token("background"), backgroundImage: `linear-gradient(${fill}, ${fill})` }; return { backgroundColor: fill, ...(blur ? { backdropFilter: blur } : {}) }; }';
  const goodLiquid = [
    'export interface LiquidButtonProps extends Omit<ButtonProps, "variant" | "shape"> { shape?: LiquidShape }',
    'function nativeMaterialTier(os: OS, version: string): LiquidTier | null { if (os === "ios") { const major = majorVersion(version); if (major >= 26) return "interactive"; return null; } if (os === "macos") { const major = majorVersion(version); if (major >= 27) return "interactive"; if (major >= 26) return "material"; return null; } return null; }',
    'export const LIQUID_TINT_TABLE = { menu: { light: 0.34, dark: 0.42 }, composer: { light: 0.32, dark: 0.58 }, composerTyping: { light: 0.5, dark: 0.64 }, quiet: { light: 0.56, dark: 0.08 }, tone: { light: 0.2, dark: 0.26 }, pill: { light: 0.78, dark: 0.72 }, main: { light: 0.88, dark: 0.88 } } as const;',
    'export const LIQUID_GLASS_TINT_MAX = 0.8;',
    'export const LIQUID_GLASS_TINT_MAIN_MAX = 0.9;',
    'export function liquidGlassEffect(tier, material = "regular", interactive = true, disabled = false) { if (!liquidNative(tier)) return undefined; return tier === "interactive" && interactive && !disabled ? `${material} interactive` : material; }',
    'export function liquidTintFor(surface, dark, typing = false) { const row = typing && surface === "composer" ? LIQUID_TINT_TABLE.composerTyping : LIQUID_TINT_TABLE[surface]; const alpha = dark ? row.dark : row.light; if (surface === "main") return `rgba(${dark ? "255, 255, 255" : "0, 0, 0"}, ${alpha})`; return `rgba(255, 255, 255, ${alpha})`; }',
    'export function liquidEdgeShadow(dark) { return dark ? "0 0 0 0.5px rgba(0,0,0,0.48), 0 6px 20px rgba(0,0,0,0.42), inset 0 0 0 0.5px rgba(255,255,255,0.14)" : "0 0 0 0.5px rgba(0,0,0,0.16), 0 6px 20px rgba(0,0,0,0.10)"; }',
    'export function liquidButtonControl(opts) { return liquidControl({ tier: opts.tier, material: opts.material, shape: opts.shape, tone: opts.tone, tint: opts.tint, interactive: opts.interactive, disabled: Boolean(opts.disabled), selected: opts.selected, dark: opts.dark }); }',
    'export function LiquidButton(props: LiquidButtonProps) { const surface = () => liquidButtonControl({ tier, material, shape, tone, tint: props.tint, interactive: props.interactive, disabled: Boolean(props.disabled), selected: props.selected }); const geometryShape = (): ButtonShape => (shape === "capsule" ? "pill" : "control"); const endPad = () => ({ paddingLeft: buttonEndPadding(geometryShape(), left, metrics.height, metrics.paddingHorizontal, content, metrics.icon), paddingRight: buttonEndPadding(geometryShape(), right, metrics.height, metrics.paddingHorizontal, content, metrics.icon) }); return <Button shape={shape === "capsule" ? "pill" : "control"} icon={<IconSlot icon={props.icon as ButtonIcon} size={metrics.icon} tint={ink()} />} iconRight={<IconSlot icon={props.iconRight as ButtonIcon} size={metrics.icon} tint={ink()} />} />; }',
    'function liquidTintFallback(tone, tint) { if (tint) return tint; if (tone === "primary") return "x"; return token("glass-control"); }',
    'export function liquidControl(opts) { const dark = liquidDark(opts.dark); const effect = liquidGlassEffect(opts.tier, opts.material, opts.interactive, opts.disabled); const blocked = liveBlurBlocked(); if (effect && !blocked) { return { backgroundColor: "transparent", borderWidth: 0, ...corners(radius), boxShadow: liquidEdgeShadow(dark), glassEffect: effect, glassTintColor: opts.selected ? token("glass-state") : (opts.tint ?? liquidTint(tone, undefined, dark)), ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity, transform") }; } const blurTier = opts.tier === "css" || opts.tier === "shader"; if (blurTier) { const fill = opts.selected ? token("glass-state") : liquidBlurTint(tone, opts.tint); return { ...surfaceStyle(fill, BLUR.pane), ...corners(radius), boxShadow: liquidEdgeShadow(dark) }; } const tint = opts.selected ? token("glass-state") : liquidTintFallback(tone, opts.tint); return { ...surfaceStyle(tint, BLUR.pane), ...corners(radius), boxShadow: `inset 0 1px 0 ${token("glass-rim")}` }; }',
    'export function liquidPopover(opts) { const dark = liquidDark(opts.dark); const effect = liquidGlassEffect(opts.tier, opts.material, false); const blocked = liveBlurBlocked(); if (effect && !blocked) { return { backgroundColor: "transparent", borderWidth: 0, ...corners(R.card), boxShadow: liquidEdgeShadow(dark), glassEffect: effect, glassTintColor: opts.tint ?? liquidTintFor("menu", dark), ...popupMotion() }; } if (opts.tier === "css" || opts.tier === "shader") { return { ...surfaceStyle(liquidBlurPopoverFill(), BLUR.pane), ...corners(R.card), boxShadow: liquidEdgeShadow(dark), ...popupMotion() }; } return { ...surfaceStyle(token("popover"), BLUR.pane), ...corners(R.card), boxShadow: `inset 0 1px 0 ${token("glass-rim")}`, ...popupMotion() }; }',
  ].join("\n");
  // Docs fixture: current-tree wording, one frozen pre-sg-v2.10.0 migration
  // note carrying the old API 31 claim and the nsh type-doc quote carry
  // Android 13+ — both exempt, so the valid fixture proves the exemptions.
  const goodDocs = {
    "AGENTS.md": "Linux/terminal/Android at every API level in nsh 0.11.1 (longbridge/nsh#8715)/Windows 10 opt-outs = opaque `background` + `hud-fill`, no `backdropFilter`, no host band. Liquid Glass follows nsh#9376: no glass as large as the window or a pane; the desktop-showing exception keeps macOS `backdrop: \"sidebar\"` (frame-rate cost unmeasured here).",
    "INTEGRATION.md": "- **Migration notes for `sg-v1.10.1`:** Android platform facts now state Android 8+ support with blur from API 31.\n| Android 8+ (blur-less in nsh 0.11.1) | none: no `backdropFilter` or `glassEffect` at every API level (longbridge/nsh#8715) |",
    "research/liquid-glass.md": "The type documentation is explicit:\n\n- Drawn on **iOS 26+**, **macOS 26+**, and as a matching glass material on **Android 13+**.\n- `glassTintColor` tints the material on iOS 26, macOS 26 and Android 13+; `null`\n\nThere is **no `glassEffect` availability accessor** in 0.11.1. Android draws no backdrop blur or glass at any API level (longbridge/nsh#8715).",
    "research/platform-matrix-0.10.md": "| **Android 8+ (blur-less in nsh 0.11.1)** | no `backdropFilter` or `glassEffect` at every API level (longbridge/nsh#8715) |",
    "research/reactbits.md": "| **Android 8+** | no backdrop/filter blur drawn in nsh 0.11.1 (longbridge/nsh#8715; opaque fallback) |",
    "skills/nsh-solid-glass/SKILL.md": "# Skill\nAndroid is blur-less at every API level in nsh 0.11.1 (longbridge/nsh#8715). feat-sg-button-icon-slots opticalEndInset\n",
    "skills/nsh-solid-glass/references/layout-and-theming.md": "# Layout\nLinux/GTK, Android (every API level in nsh 0.11.1, longbridge/nsh#8715) and terminals are blur-less.\n",
    "llms.txt": "# nsh-solid-glass\nAndroid at every API level in nsh 0.11.1 (longbridge/nsh#8715) gets the opaque fallback.\n",
  };
  const goodStats = [
    'export function utcDayStartMs(now: Date = new Date()): number { return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()); }',
    'export function utcDayKey(date: Date): string { const y = date.getUTCFullYear(); return `${y}-01-01`; }',
    'function count(value: number | undefined): number {',
    '  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : 0;',
    '}',
    'function toPoint(day: string, bucket: UsageSeriesBucket | undefined): UsageSeriesPoint {',
    '  return {',
    '    day,',
    '    label: day.slice(5),',
    '    total: count(bucket?.total),',
    '    delivered: count(bucket?.delivered),',
    '    failed: count(bucket?.failed) + count(bucket?.deliveryFailed),',
    '    segments: count(bucket?.segments),',
    '  };',
    '}',
    'export function usagePointsFromSeries(series: readonly UsageSeriesBucket[]): UsageSeriesPoint[] { return series.map((bucket) => toPoint(bucket.day, bucket)); }',
    'export function buildUsageSeriesWindow(series: readonly UsageSeriesBucket[] | undefined, days: number, now: Date = new Date()): UsageSeriesPoint[] | undefined {',
    '  if (series === undefined) return undefined;',
    '  const byDay = new Map<string, UsageSeriesBucket>();',
    '  for (const bucket of series) {',
    '    const prior = byDay.get(bucket.day);',
    '    if (!prior) {',
    '      byDay.set(bucket.day, bucket);',
    '    } else {',
    '      byDay.set(bucket.day, {',
    '        day: bucket.day,',
    '        total: count(prior.total) + count(bucket.total),',
    '        delivered: count(prior.delivered) + count(bucket.delivered),',
    '        failed: count(prior.failed) + count(bucket.failed),',
    '        deliveryFailed: count(prior.deliveryFailed) + count(bucket.deliveryFailed),',
    '        segments: count(prior.segments) + count(bucket.segments),',
    '      });',
    '    }',
    '  }',
    '  const end = utcDayStartMs(now);',
    '  const span = Number.isFinite(days) ? Math.max(0, Math.floor(days)) : 0;',
    '  const points: UsageSeriesPoint[] = [];',
    '  for (let offset = span - 1; offset >= 0; offset -= 1) {',
    '    const day = utcDayKey(new Date(end - offset * DAY_MS));',
    '    points.push(toPoint(day, byDay.get(day)));',
    '  }',
    '  return points;',
    '}',
    'function pointValue(point: UsageSeriesPoint): number {',
    '  return Math.max(count(point.total), count(point.delivered) + count(point.failed));',
    '}',
    'const MINI_HEIGHT = 40; const MINI_TOP_MARGIN = 2;',
    'const deliveredColor = token("success");',
    'const failedColor = token("destructive");',
    'const border = token("border");',
    'const mutedText = (): TextStyle => ({ fontSize: 11, fontVariant: ["tabular-nums"], color: token("muted-foreground") });',
    'const hoverTint = (): ViewStyle => ({',
    '  backgroundImage: liveBlurBlocked()',
    '    ? `linear-gradient(${token("hover")}, ${token("hover")}), linear-gradient(${token("card")}, ${token("card")})`',
    '    : `linear-gradient(${token("hover")}, ${token("hover")})`,',
    '});',
    'const DEFAULT_CHART_STAT_CARD_LABELS: ChartStatCardLabels = { detail: "View details", emptyHint: "No records in this window", accessibleHint: "x" };',
    'function drawStackedBars(cx: CanvasRenderingContext2D, points: readonly UsageSeriesPoint[], width: number, height: number, opts: { topMargin: number; tickMax: number }): void {',
    '  cx.fillStyle = deliveredColor;',
    '  cx.fillRect(x, height - deliveredH, barWidth, deliveredH);',
    '  cx.fillStyle = failedColor;',
    '  cx.fillRect(x, height - deliveredH - failedH, barWidth, failedH);',
    '}',
    'export function ChartStatCard(props: ChartStatCardProps) {',
    '  const points = (): UsageSeriesPoint[] | undefined => props.points;',
    '  const detailPoints = (): UsageSeriesPoint[] => points() ?? [];',
    '  const hasData = (): boolean => detailPoints().some((point) => pointValue(point) > 0);',
    '  const labels = (): ChartStatCardLabels => ({ ...DEFAULT_CHART_STAT_CARD_LABELS, ...(props.labels ?? {}) });',
    '  const accessibleName = (): string => props.accessibilityLabel ?? `${props.label}: ${labels().accessibleHint}`;',
    '  const open = signal(false);',
    '  effect(() => {',
    '    if (points() === undefined && open()) open.set(false);',
    '  });',
    '  const drawMini = (cx: CanvasRenderingContext2D, { width, height }: { width: number; height: number }) => { drawStackedBars(cx, list, width, height, { topMargin: MINI_TOP_MARGIN, tickMax: scale.tickMax }); };',
    '  const drawDetail = (cx: CanvasRenderingContext2D, { width, height }: { width: number; height: number }) => {',
    '    cx.fillStyle = token("border");',
    '    cx.fillRect(0, Math.max(0, Math.min(height - 1, y)), width, 1);',
    '    drawStackedBars(cx, list, width, height, { topMargin: CHART_TOP_MARGIN, tickMax: scale.tickMax });',
    '  };',
    '  const yTicks = (): number[] => {',
    '    const scale = chartScale(detailPoints());',
    '    return [scale.tickMax, scale.tickMax / 2, 0];',
    '  };',
    '  return (',
    '    <If when={points() !== undefined}>',
    '      <>',
    '        <View testID={props.testID} role="button" accessibilityLabel={accessibleName()} onPress={() => open.set(true)} hoverStyle={hoverTint()}>',
    '          <View testID={`${prefix()}-mini-chart`} style={{ width: "100%", height: MINI_HEIGHT, position: "relative" }}><Canvas draw={drawMini} /></View>',
    '        </View>',
    '        <Dialog open={open()} onOpenChange={(next) => open.set(next)} title={props.label} icon="chart-candlestick" testID={`${prefix()}-detail`}>',
    '          <If when={hasData()} else={<View testID={`${prefix()}-detail-empty`}><Text>{labels().emptyHint}</Text></View>}>',
    '            <View testID={`${prefix()}-detail-content`}>',
    '              <View testID={`${prefix()}-detail-chart`}><Canvas draw={drawDetail} /><Text style={mutedText()}>0</Text></View>',
    '              <Table testID={`${prefix()}-detail-table`} accessibilityLabel={labels().table} />',
    '            </View>',
    '          </If>',
    '        </Dialog>',
    '      </>',
    '    </If>',
    '  );',
    '}',
  ].join("\n");
  const goodStatsManifest = [
    'catalogEntry({',
    '  id: "ChartStatCard",',
    '  category: "display",',
    '  covers: ["ChartStatCard", "buildUsageSeriesWindow"],',
    '  states: ["default", "empty"],',
    '  variants: [{ id: "week" }, { id: "sparse" }],',
    '}),',
    'catalogEntry({ id: "NextEntry", states: ["default"] }),',
  ].join("\n");
  const goodStatsSpecimen = 'function ChartStatCardSpecimen(props: PreviewRendererProps): JSX.Element { const points = buildUsageSeriesWindow(empty ? STATS_ZERO : sparse ? STATS_SPARSE : STATS_WEEK, 7, STATS_NOW) ?? []; return <View testID="preview-chart-stat-card"><ChartStatCard points={points} /></View>; }';
  const goodStatsBarrel = 'export { ChartStatCard, buildUsageSeriesWindow, usagePointsFromSeries, utcDayKey, utcDayStartMs } from "./kit/stats"; export type { ChartStatCardLabels, ChartStatCardProps, UsageSeriesBucket, UsageSeriesPoint } from "./kit/stats";';
  const goodCapsule = [
    'import { context as createContext, type JSX } from "nsh";',
    'import { R } from "./materials";',
    'import { concentric } from "./motion";',
    'export const CAPSULE_PAD = 3;',
    'export const CapsuleGroupContext = createContext<boolean>(false);',
    'export function inCapsule(): boolean { return CapsuleGroupContext(); }',
    'export function capsuleSelectedRadius(): number { return concentric(R.pill, CAPSULE_PAD); }',
    'export function CapsuleGroupProvider(props: { children?: JSX.Element }) { return <CapsuleGroupContext.Provider value={true}>{props.children}</CapsuleGroupContext.Provider>; }',
  ].join("\n");
  const goodButtonSlots = [
    'import { View, type JSX } from "nsh";',
    'import { Icon, type IconName } from "./Icon";',
    'import { R } from "./materials";',
    'export const BUTTON_LINE_HEIGHT = 1.2;',
    'export type ButtonShape = "control" | "pill";',
    'export type ButtonIcon = IconName | JSX.Element;',
    'export function opticalEndInset(radius: number, height: number, contentHeight: number): number {',
    '  if (!Number.isFinite(radius) || !Number.isFinite(height) || !Number.isFinite(contentHeight)) return 0;',
    '  if (radius <= 0 || height <= 0 || contentHeight <= 0) return 0;',
    '  const cap = Math.min(radius, height / 2);',
    '  const content = Math.min(contentHeight, height);',
    '  const top = (height - content) / 2;',
    '  const depth = Math.max(0, cap - top);',
    '  const inset = cap - Math.sqrt(Math.max(0, cap * cap - depth * depth));',
    '  return Math.round(inset);',
    '}',
    'export function buttonContentHeight(fontSize: number, iconSize: number): number { return Math.max(fontSize * BUTTON_LINE_HEIGHT, iconSize); }',
    'export function buttonEndPadding(shape: ButtonShape, kind: string, height: number, basePad: number, contentHeight: number, iconSize: number): number {',
    '  if (kind === "none") return basePad;',
    '  if (shape === "pill") { if (kind === "icon") return Math.round(Math.max(0, height / 2 - iconSize / 2)); return basePad + opticalEndInset(height / 2, height, contentHeight); }',
    '  return basePad + opticalEndInset(R.control, height, contentHeight);',
    '}',
    'export function IconSlot(props: { icon: ButtonIcon; size: number; tint: string; testID?: string }) {',
    '  return <If when={typeof props.icon === "string"} else={<View testID={props.testID} style={{ width: props.size, height: props.size, alignItems: "center", justifyContent: "center", flexShrink: 0, pointerEvents: "none" }}>{props.icon}</View>}><Icon name={props.icon as IconName} size={props.size} tint={props.tint} /></If>;',
    '}',
  ].join("\n");
  const goodBase = [
    'import { Icon, type IconName } from "../Icon";',
    'import { buttonContentHeight, buttonEndPadding, buttonLeftEnd, buttonRightEnd, hasButtonSlot, IconSlot, type ButtonIcon, type ButtonShape } from "../button-slots";',
    'export { opticalEndInset } from "../button-slots";',
    'export type { ButtonIcon, ButtonShape } from "../button-slots";',
    'export interface ButtonProps { label?: string; icon?: ButtonIcon; iconRight?: ButtonIcon; leading?: JSX.Element; trailing?: JSX.Element; shape?: ButtonShape; }',
    'export interface IconButtonProps { icon: ButtonIcon; accessibilityLabel: string; shape?: "square" | "circle"; }',
    'function buttonRadius(shape: ButtonShape): number { return shape === "pill" ? R.pill : R.control; }',
    'export function Button(props: ButtonProps) {',
    '  const shape = () => props.shape ?? "control";',
    '  const endPad = () => { const content = buttonContentHeight(m.fontSize, m.icon); const left = buttonLeftEnd({ leading: hasButtonSlot(props.leading), icon: hasButtonSlot(props.icon), loading: isBusy(), label: hasButtonSlot(props.label), children: hasButtonSlot(props.children) }); const right = buttonRightEnd({ trailing: hasButtonSlot(props.trailing), iconRight: hasButtonSlot(props.iconRight), label: hasButtonSlot(props.label), children: hasButtonSlot(props.children) }); return { paddingLeft: buttonEndPadding(shape(), left, m.height, m.paddingHorizontal, content, m.icon), paddingRight: buttonEndPadding(shape(), right, m.height, m.paddingHorizontal, content, m.icon) }; };',
    '  return <BaseButton style={[buttonSurface(variant(), isSelected()), { flexDirection: "row", gap: metrics().gap, height: metrics().height, ...corners(buttonRadius(shape())), ...endPad() }, props.style ?? {}, ...(inCapsule() ? [corners(capsuleSelectedRadius())] : [])]}>',
    '    {props.leading}',
    '    <If when={isBusy()}><Spinner size={size()} tint={ink()} decorative /></If>',
    '    <If when={!isBusy() && hasButtonSlot(props.icon)}><IconSlot icon={props.icon as ButtonIcon} size={metrics().icon} tint={ink()} /></If>',
    '    {props.children}',
    '    <If when={hasButtonSlot(props.iconRight)}><IconSlot icon={props.iconRight as ButtonIcon} size={metrics().icon} tint={ink()} /></If>',
    '    {props.trailing}',
    '  </BaseButton>;',
    '}',
    'export function IconButton(props: IconButtonProps) {',
    '  return <BaseButton style={[buttonSurface(variant(), isSelected()), { width: metrics().box, height: metrics().box, ...(shape() === "circle" ? corners(R.pill) : corners(R.control)) }, props.style ?? {}, ...(inCapsule() ? [corners(capsuleSelectedRadius())] : [])]}>',
    '    <If when={!props.loading}><IconSlot icon={props.icon} size={metrics().icon} tint={ink()} /></If>',
    '  </BaseButton>;',
    '}',
  ].join("\n");
  const goodBarrel = 'export * from "./materials"; export { NativeShell } from "./native-shell"; export * from "./window";';
  const goodUi = [
    'import { corners } from "./materials";',
    'import { capsuleSelectedRadius, inCapsule } from "./capsule";',
    'export function Btn(props: { icon?: ButtonIcon; iconRight?: ButtonIcon; shape?: ButtonShape; children?: JSX.Element }) {',
    '  const content = buttonContentHeight(fontSize, icon);',
    '  return { content, height: Math.round(content + padY * 2) };',
    '  const endPad = () => ({ paddingLeft: buttonEndPadding(shape(), left, metrics.height, metrics.padX, metrics.content, metrics.icon), paddingRight: buttonEndPadding(shape(), right, metrics.height, metrics.padX, metrics.content, metrics.icon) });',
    '  return <BaseButton style={[kind() === "primary" ? primary() : control(), ...(props.selected ? [selected()] : []), pad(), { flexDirection: "row", ...endPad(), ...corners(shape() === "pill" ? R.pill : R.control) }, props.style ?? {}, ...(inCapsule() ? [corners(capsuleSelectedRadius())] : [])]}><IconSlot icon={props.icon as ButtonIcon} size={m().icon} tint={ink()} /><IconSlot icon={props.iconRight as ButtonIcon} size={m().icon} tint={ink()} />{props.children}</BaseButton>;',
    '}',
  ].join("\n");
  const good = {
    progressiveBlur: goodProgressiveBlur,
    capsule: goodCapsule,
    buttonSlots: goodButtonSlots,
    barrelSource: goodBarrel,
    uiSource: goodUi,
    ground: goodGround,
    pageTransition: goodPageTransition,
    pbPage: 'const stage = () => ({ ...groundedFill(token("field"), [token("card")]), overflow: "hidden" }); const ramp = <ProgressiveBlur rows={specRows} style={{ top: 0 }} />;',
    layoutPage: 'const p = <View style={{ ...panel(), ...groundedFill(token("panel"), [token("card")]), overflow: "hidden" }}><ProgressiveBlur rows={rows} /></View>;',
    blurGate: goodBlurGate,
    docs: goodDocs,
    liquid: goodLiquid,
    previewCatalog: goodPreviewCatalog,
    previewPanel: goodPreviewPanel,
    previewIndex: goodPreviewIndex,
    previewFiles: { "src/sg/preview/catalog.ts": goodPreviewCatalog, "src/sg/preview/panel.tsx": goodPreviewPanel, "src/sg/preview/index.ts": goodPreviewIndex },
    previewBarrel: goodPreviewBarrel,
    previewManifest: goodPreviewManifest,
    previewSpecimen: goodPreviewSpecimen,
    shellSpecimen: 'function NativeShellSpecimen(props) { return <NativeShell toolbarActions={<Btn selected onPress={() => {}} />} floatingPanels={undefined} />; } function SmallWindowSpecimen(props) { const openNative = () => { Window.open(() => <SmallWindow windowDrag={false} />, { ...(nativeVariant === "bottom" ? { transparent: true } : {}) }); }; return <SmallWindow windowDrag={false} variant="top" />; } function ProgressiveBlurSpecimen() { return <View style={{ ...groundedFill(token("field"), [token("card")]) }}><ProgressiveBlur rows={rows} /></View>; }',
    previewDemoPanel: goodPreviewDemoPanel,
    previewDemoHelpers: goodPreviewDemoHelpers,
    navigation: goodNavigation,
    aiChatView: goodAIChatView,
    aiChatSpecimen: goodAIChatSpecimen,
    aiChatManifest: goodAIChatManifest,
    aiChatCommand: goodAIChatCommand,
    aiChatCommandSpecimen: goodAIChatCommandSpecimen,
    aiChatCommandManifest: goodAIChatCommandManifest,
    aiBarrel: goodAIBarrel,
    decision: goodDecision,
    decisionManifest: goodDecisionManifest,
    decisionSpecimen: goodDecisionSpecimen,
    decisionBarrel: goodDecisionBarrel,
    stats: goodStats,
    statsManifest: goodStatsManifest,
    statsSpecimen: goodStatsSpecimen,
    statsBarrel: goodStatsBarrel,
    navPageSpecimen: 'function NavStackSpecimen(): JSX.Element { const guarded = signal(false); const state = createNavStack(["library", "details"]); return <View testID="preview-navstack"><NavStack state={state}>{(route) => <NavPage popOnBack={!guarded()} onBackPress={() => {}} onDismiss={() => {}} header={<View><If when={state.routes().length > 1}><Button icon="chevron-left" accessibilityLabel={t("catalog.spec.navStack.back")} testID="preview-navstack-back" onPress={() => state.pop()} /></If></View>}><View /></NavPage>}</NavStack><Button testID="preview-navstack-discard" onPress={() => state.pop()} /></View>; }',
    aiChatIndex: 'export { AIChatProvider, AIChatView, useAIChat } from "./view"; export { AIChatCommandView, aiChatCommandSlice } from "./command-view"; export { DEFAULT_AI_CHAT_LABELS, createAIChat, resolveAIChatLabels } from "./controller";',
    aiChatController: 'export interface AIChatModel { id: string; title: string; data?: unknown; }\nexport interface AIChatApprovalPart { kind: "approval"; details?: unknown; }\nexport interface AIChatDataPart {}\nconst part = { details: call.details, status: "pending" };\nexport interface AIChatApprovalRequest { title: string; details?: unknown; }\nexport type AIChatEvent = {};\nexport interface AIChatOptions { autoLoadInitialPage?: boolean; }\nconst max = 1; const autoLoadInitialPage = options.autoLoadInitialPage !== false;\nconst load = async () => { const items = []; if (items.length === 0) return false; };\nmessageCount: (count: number) => (count === 1 ? "1 message" : `${count} messages`),',
    controls: 'export function progressIndicatorStyle() { return { width: "100%", transformOrigin: "left center", scale: [ratio(), 1] }; }\nexport function GlassProgress() { const step = progressIndicatorStyle(); const track = { trackStyle: { overflow: "hidden" } }; return { ...step, ...track, ...motion(MOTION.medium, MOTION.float, "transform, backgroundColor") }; }\nexport function GlassShortcutInput(props: { value?: string; defaultValue?: string; onChange?: (value: string) => void; placeholder?: string; disabled?: boolean; accessibilityLabel?: string; onFocus?: () => void; onBlur?: () => void; testID?: string; style?: ViewStyle; }) {\n  return (\n    <ShortcutInput\n      testID={props.testID}\n      value={props.value ?? null}\n      defaultValue={props.defaultValue ?? null}\n      placeholder={props.placeholder ?? "Record shortcut"}\n      disabled={props.disabled}\n      accessibilityLabel={props.accessibilityLabel}\n      onChange={({ value }) => props.onChange?.(value)}\n      onFocus={() => props.onFocus?.()}\n      onBlur={() => props.onBlur?.()}\n      class="truncate text-[14px] leading-5 text-foreground data-empty:text-muted-foreground"\n      style={{ ...glassFieldStyle(), flexDirection: "row", alignItems: "center", height: 36, paddingHorizontal: 12, opacity: disabledOpacity(props.disabled), ...(props.style ?? {}) }}\n      focusStyle={{ ...fieldFocus(false), ...motion(MOTION.base, MOTION.ease, "boxShadow, opacity") }}\n    />\n  );\n}\nexport function Other() {}',
    overlays: [
      'function placementAlignment() { const isLeft = placement.startsWith("left") || placement.endsWith("Left"); const isRight = placement.startsWith("right") || placement.endsWith("Right"); }',
      'function OverlayButton(props: { label: string; ref?: ViewRef | ((node: ViewRef) => void); }) {\n  return <Button ref={props.ref}>{props.label}</Button>;\n}',
      '// ---------------------------------------------------------------------------',
      '// Popover',
      'export type DialogLayer = "window" | "container";',
      'export interface DialogProps { layer?: DialogLayer; }',
      'function ScopedDialog(props: DialogProps) {',
      '  let closeRef: ViewRef | null = null;',
      '  const close = () => props.onOpenChange?.(false);',
      '  effect(() => { closeRef?.focus(); });',
      '  effect(() => { let stop; try { stop = keymap.bind("escape", close); } catch {} return () => stop?.(); });',
      '  return (',
      '    <View testID={props.testID} role={props.role ?? "dialog"} accessibilityLabel={props.title} accessibilityDescription={props.description} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, flexDirection: "column" }}>',
      '      <View testID={props.testID ? `${props.testID}-backdrop` : undefined} onPress={close} />',
      '      <View style={{ ...popover(), margin: "auto" }}><CloseButton ref={(node) => { closeRef = node; }} onPress={close} /></View>',
      '    </View>',
      '  );',
      '}',
      'export function Dialog(props: DialogProps) {',
      '  return (',
      '    <If when={props.layer === "container"} else={<BaseDialog open={props.open} style={[{ ...popover(), margin: "auto" }]} />}>',
      '      <If when={props.open}><ScopedDialog {...props} /></If>',
      '    </If>',
      '  );',
      '}',
      'export interface ConfirmDialogProps { layer?: DialogLayer; }',
      'export function ConfirmDialog(props: ConfirmDialogProps) {\n  let cancelRef: ViewRef | null = null;\n  let focusOpen = false;\n  let focusPending = false;\n  let focusDone = false;\n  let lastOpen = false;\n  effect(() => {\n    const open = props.open;\n    focusOpen = open;\n    if (!open) {\n      lastOpen = false;\n      focusDone = false;\n      return;\n    }\n    if (lastOpen && focusDone) return;\n    lastOpen = true;\n    focusPending = true;\n    queueMicrotask(() => {\n      if (!focusPending || !focusOpen) return;\n      focusPending = false;\n      focusDone = true;\n      cancelRef?.focus();\n    });\n    return () => {\n      focusPending = false;\n      focusOpen = false;\n    };\n  });\n  return <Dialog open={props.open} layer={props.layer}><OverlayButton ref={(node) => {\n    cancelRef = node;\n  }} label={props.cancelLabel ?? "Cancel"} /></Dialog>;\n}',
      '/** The glass alert: `ConfirmDialog` under the name an app expects. */',
      'function MenuActionRow(props: { item: MenuAction }) { return <MenuSeparator />; }',
      '\nfunction menuPopupStyle() {}',
      'export interface SheetProps {',
      '  open?: boolean;',
      '  onOpenChange?: (open: boolean) => void;',
      '  defaultOpen?: boolean;',
      '  side?: OverlayPlacement;',
      '  title?: string;',
      '  description?: string;',
      '  icon?: IconName;',
      '  children?: JSX.Element;',
      '  footer?: JSX.Element;',
      '  grabber?: boolean;',
      '  fullscreen?: boolean;',
      '  width?: number;',
      '  closeLabel?: string;',
      '  accessibilityLabel?: string;',
      '  popupStyle?: ViewStyle;',
      '  backdropStyle?: ViewStyle;',
      '  layer?: DialogLayer;',
      '  testID?: string;',
      '}',
      'function SheetPane(props: { side: OverlayPlacement; fullscreen: () => boolean; closeLabel?: string; onClose: () => void; testID?: string }) {',
      '  const horizontal = () => props.side === "left" || props.side === "right";',
      '  const topEdge = () => props.fullscreen() || props.side !== "bottom";',
      '  const desktopChrome = platform.desktop && platform.os !== "web" && platform.idiom !== "terminal";',
      '  const topInset = () =>',
      '    sheetWindowInset({',
      '      desktop: desktopChrome,',
      '      titleBarHeight: desktopChrome ? titleBar().height : 0,',
      '      safeTop: insets().top,',
      '      topEdge: topEdge(),',
      '    }).top;',
      '  return <View testID={props.testID ? `${props.testID}-panel` : undefined} style={{ ...popover(), padding: 0, gap: 0, ...(props.fullscreen() ? { width: "100%", height: "100%" } : horizontal() ? { width: 360, height: "100%" } : { width: "100%" }) }}><View style={{ padding: 20, ...(topEdge() ? { paddingTop: 20 + topInset() } : {}), gap: 14 }}><CloseButton label={props.closeLabel ?? "Close"} onPress={props.onClose} /></View></View>;',
      '}',
      'function ScopedSheet(props: { side: OverlayPlacement; onClose: () => void; testID?: string }) {',
      '  let closeRef: ViewRef | null = null;',
      '  effect(() => { closeRef?.focus(); });',
      '  effect(() => { let stop; try { stop = keymap.bind("escape", props.onClose); } catch {} return () => stop?.(); });',
      '  return (',
      '    <View testID={props.testID} role="dialog" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>',
      '      <View testID={props.testID ? `${props.testID}-backdrop` : undefined} onPress={props.onClose} />',
      '      <View insetWindow={false}><CloseButton ref={(node) => { closeRef = node; }} onPress={props.onClose} /></View>',
      '    </View>',
      '  );',
      '}',
      'export function Sheet(props: SheetProps) {',
      '  const side = (): OverlayPlacement => props.side ?? "bottom";',
      '  const horizontal = () => side() === "left" || side() === "right";',
      '  const fullscreen = () => Boolean(props.fullscreen);',
      '  const openState = signal(Boolean(props.defaultOpen) || Boolean(props.open));',
      '  const isOpen = () => props.open ?? openState();',
      '  const close = () => {',
      '    if (props.open === undefined) openState.set(false);',
      '    props.onOpenChange?.(false);',
      '  };',
      '  return (',
      '    <If when={props.layer === "container"} else={',
      '    <BaseDialog',
      '      open={isOpen()}',
      '      onOpenChange={(event) => {',
      '        openState.set(event.open);',
      '        props.onOpenChange?.(event.open);',
      '      }}',
      '      animation={fullscreen() || side() === "bottom" ? "slide" : "fade"}',
      '      role="dialog"',
      '      accessibilityLabel={props.accessibilityLabel ?? props.title ?? props.closeLabel ?? "Sheet"}',
      '      accessibilityDescription={props.description}',
      '      backdropTestID={props.testID ? `${props.testID}-backdrop` : undefined}',
      '      testID={props.testID}',
      '      style={{ width: "100%", height: "100%", pointerEvents: "box-none", flexDirection: horizontal() ? "row" : "column" }}',
      '    >',
      '      <SheetPane side={side()} fullscreen={fullscreen} closeLabel={props.closeLabel} onClose={close} testID={props.testID} />',
      '    </BaseDialog>',
      '      }>',
      '      <If when={isOpen()}><ScopedSheet side={side()} onClose={close} testID={props.testID} /></If>',
      '    </If>',
      '  );',
      '}',
      'export function ToastViewport(props) { const placement = () => props.placement ?? "bottomRight"; return null; }',
      'export const ToastStack = ToastViewport;',
      'export function MenuSectionHeading(props: MenuSectionHeadingProps) { return <View testID={props.testID} role="header" accessibilityLevel={3} style={{ paddingHorizontal: 9 }}><Text style={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground"), ...(props.style ?? {}) }}>{props.label}</Text></View>; }',
      '// Re-export the menu parts',
    ].join('\n'),
    motionExtras: 'export function FluidHighlight() { const s = { paddingTop: 3, paddingBottom: 3, paddingLeft: 3, paddingRight: 3 }; }\nconst x = 1;',
    collections: 'styles={{ headerCell: { paddingHorizontal: 12, color: token("muted-foreground") } }}',
    base: 'export function Select(props: SelectProps) { const c = <Icon name="chevron-down" />; return c; }\nexport interface ComboboxProps {}\nexport function Combobox(props: ComboboxProps) { const trigger = <View><Icon name="chevron-down" /></View>; return trigger; }\nfunction gradientTextStops(tone: GradientTextTone): string[] { if (tone === "shimmer") return [`${token("muted-foreground")} 35%`, `${token("foreground")} 50%`, `${token("muted-foreground")} 65%`]; return [`${toneInk("brand")} 0%`, `${toneInk("signal")} 100%`]; }\nexport function gradientTextStyle(options?: GradientTextStyleOptions): TextStyle { const stops = gradientTextStops(tone); const angle = 90; return { color: "transparent", backgroundImage: `linear-gradient(${angle}deg, ${stops.join(", ")})`, backgroundClip: "text" }; }\nimport { GlassCheckbox, GlassShortcutInput } from "../controls"; import { capsuleSelectedRadius, inCapsule } from "../capsule";\nexport const ShortcutInput = GlassShortcutInput;\n' + goodBase,
    effects: [
      'function withAlpha(color, alpha) { return color.slice(0, 7) + alpha; }',
      'export function BorderBeam() { const g = cx.createConicGradient(0, 0, 0); return g; }',
      '// ---------------------------------------------------------------------------',
      '// CountUp',
      'export function BlurText() { const frame = requestAnimationFrame(() => {}); const s = { verticalAlign: "baseline" }; return [frame, s]; }',
      '// ---------------------------------------------------------------------------',
      '// SpotlightCard',
      'export function SpotlightCard() { const d = Math.hypot(1, 2); return requestAnimationFrame(() => d); }',
    ].join("\n"),
    windowSource: [
      'export const WINDOW_CAPTION_BUTTON = 46;',
      'export const WINDOW_CAPTION_WIDTH = WINDOW_CAPTION_BUTTON * 3;',
      'export function appWindowControls(opts) { const nativeRight = opts.nativeRight; const shown = opts.os === "windows" && opts.desktop && opts.idiom !== "terminal" && nativeRight <= 0 && !opts.fullScreen; return { shown, right: shown ? WINDOW_CAPTION_WIDTH : nativeRight }; }',
      'export function sheetWindowInset(opts: {',
      '  desktop: boolean;',
      '  titleBarHeight: number;',
      '  safeTop: number;',
      '  topEdge: boolean;',
      '}): { top: number } {',
      '  if (!opts.topEdge) return { top: 0 };',
      '  const safe = Number.isFinite(opts.safeTop) ? Math.max(0, opts.safeTop) : 0;',
      '  const native = Number.isFinite(opts.titleBarHeight) ? opts.titleBarHeight : 0;',
      '  const desktopBand = opts.desktop ? windowBarHeight(true, native, 0) : 0;',
      '  return { top: desktopBand + safe };',
      '}',
      'export function nativeToolbarBrandShown(mode: "full" | "collapsed" | "drawer" | "mobile", _compactToolbar = false, _drawerOpen = false): boolean { return true; }',
      'export function shellSidebarBrandForm(opts: { mode: "none" | "logo" | "full"; narrow: boolean; paneWidth: number; toggleWidth: number; pad: number; leftInset: number; slot: boolean; fullWidth?: number; }): "none" | "logo" | "full" { if (opts.mode === "none") return "none"; if (opts.mode === "logo" || opts.narrow) return "logo"; const width = Number.isFinite(opts.paneWidth) ? Math.max(0, opts.paneWidth) : 0; const toggle = Number.isFinite(opts.toggleWidth) ? Math.max(0, opts.toggleWidth) : 0; const pad = Number.isFinite(opts.pad) ? Math.max(0, opts.pad) : 0; const inset = Number.isFinite(opts.leftInset) ? Math.max(0, opts.leftInset) : 0; const slot = opts.slot ? SHELL_BRAND_SLOT_WIDTH : 0; const full = opts.fullWidth ?? SHELL_BRAND_FULL_WIDTH; const leftover = width - inset - toggle - pad - slot - SHELL_BRAND_FIT_SLACK; return leftover >= full ? "full" : "logo"; }',
    ].join("\n"),
    shells: {
      appShell: 'edgeFade?: boolean; edgeFade: () => props.edgeFade === true, <If when={blur.setting() === "off" && !blur.edgeFade()}>{sidebarNavScroll(full, inDrawer, false)}</If> <If when={blur.setting() !== "off" || blur.edgeFade()}>{sidebarNavScroll(full, inDrawer, true)}</If> <EdgeFade enabled={blur.edgeFade} state={blur.edgeState} testID={inDrawer ? "sg-shell-drawer-edge-fade" : "sg-shell-rail-edge-fade"} style={{ flex: 1, minHeight: 0 }}><Scroll testID={inDrawer ? "sg-shell-drawer-nav" : "sg-shell-rail-nav"} /></EdgeFade> const mica = () => micaWindow(nativeGlass, props.windowBackdrop); const bar = () => mica() ? floatingWindowChrome() : barSurface(); windows={chromeWindowsBlur(mica())} const barHeightInitial =\n    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);\n  const barHeight = () => barHeightInitial;\n  const drawerOpaque = () => !nativeGlass; const blurStyle = { backgroundColor: nativeSidebarTint(true) }; onBack?: () => boolean; import { BackHandler } from "nsh/mobile"; effect(() => { const own = isDrawer() && drawer(); const host = Boolean(props.onBack); if (!own && !host) return; const stop = BackHandler.on("press", () => { if (isDrawer() && drawer()) { drawer.set(false); return true; } return props.onBack?.() === true; }); return stop; }); inDrawer && drawerOpaque() ? { backgroundColor: nativeSidebarTint(true) } : sidebarBlurCapable(props.nativeGlass) ? { ...groundedSurface(token("sidebar"), BLUR.pane, []) } : { backgroundColor: nativeSidebarTint(true) }; ...surfaceStyle(barSurface("bottom").backgroundColor, BLUR.pane); blur sidebarBlur: () => (isDrawer() && drawer() && drawerOpaque() ? "off" : props.sidebarBlur); <PagedContent ground={() => (floating() ? [token("card")] : [])} /> type P = { brandMode?: ShellBrandMode; }; const brandMode = () => shellBrandMode(props.brandMode); const brandShown = () => brandMode() !== "none"; const titleCentered = () => titleShown() && !hasTopBar() && !narrowBar(); import { ShellBrandBlock } from "./shell-core"; const barContent = ( <View testID="sg-bar-left"><Btn /><If when={brandShown()}><View testID="sg-bar-brand"><ShellBrandBlock brand={brand} mode={brandMode} compact={narrowBar} markTestID="sg-brand-mark" /></View></If></View><View testID="sg-shell-title-region" style={{ justifyContent: titleCentered() || hasTopBar() ? "center" : "flex-start" }}><View testID="sg-shell-title-block"><Text style={{ ...(titleCentered() ? { textAlign: "center" } : {}) }} /></View></View> ); const barStyle = () => ({}); const railHeader = (full: () => boolean, inDrawer: boolean) => ( <View testID="sg-shell-rail-header"><If when={hasSidebarSearch(full)}><View /></If></View> ); const railPanel = (full: () => boolean, inDrawer = false) => (<View />); const railHeaderHeight = (full: boolean, withSearch = false) =>\n  railPanelPadding(full) + (withSearch ? RAIL_HEADER_PAD_TOP + RAIL_SEARCH_HEIGHT + RAIL_SEARCH_MARGIN_BOTTOM : 0) + RAIL_HEADER_GAP;',
      nativeShell: 'edgeFade?: boolean; edgeFade: () => props.edgeFade === true, <If when={blur.setting() === "off" && !blur.edgeFade()}>{sidebarNavScroll(full, inDrawer, false)}</If> <If when={blur.setting() !== "off" || blur.edgeFade()}>{sidebarNavScroll(full, inDrawer, true)}</If> <EdgeFade enabled={blur.edgeFade} state={blur.edgeState} testID={inDrawer ? "native-drawer-edge-fade" : "native-sidebar-edge-fade"} style={{ flex: 1, minHeight: 0 }}><Scroll testID={inDrawer ? "native-drawer-sidebar-nav" : "native-sidebar-nav"} /></EdgeFade> const mica = () => micaWindow(nativeGlass, props.windowBackdrop); const bar = () => mica() ? floatingWindowChrome() : toolbarFill(); windows={chromeWindowsBlur(mica())} const barHeightInitial =\n    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);\n  const barHeight = () => barHeightInitial;\n  const drawerOpaque = () => !nativeGlass; const blurStyle = { backgroundColor: nativeSidebarTint(true) }; onBack?: () => boolean; import { BackHandler } from "nsh/mobile"; effect(() => { const own = mode() === "drawer" && drawer(); const host = Boolean(props.onBack); if (!own && !host) return; const stop = BackHandler.on("press", () => { if (mode() === "drawer" && drawer()) { drawer.set(false); return true; } return props.onBack?.() === true; }); return stop; }); ...blurStyle(BLUR.pane); const drawWrap = { ...(nativeGlass ? {} : { backgroundColor: nativeSidebarTint(true) }) }; blur sidebarBlur: () => (mode() === "drawer" && drawer() && drawerOpaque() ? "off" : props.sidebarBlur); const panel = (inDrawer = false) => (inDrawer && drawerOpaque() ? { backgroundColor: nativeSidebarTint(true) } : sidebarBlurCapable(props.nativeGlass) ? { ...groundedSurface(sidebarFill(), BLUR.pane, []) } : { backgroundColor: nativeSidebarTint(true) });\n  type ShellMode = "full" | "collapsed" | "drawer" | "mobile"; const mode = (): ShellMode => { if (isMobile()) return "mobile"; const width = windowSize().width; if (width < 760 || horizontalSizeClass() === "compact") return "drawer"; return pinned() ? "full" : "collapsed"; }; const railShown = () => mode() === "full";\n  const barFrame = (testID: string, style: () => object, content: JSX.Element, sidebar = false) =>\n    platform.idiom === "terminal" ? (<View testID={testID} style={style()}>{content}</View>) : (<TitleBar testID={testID} style={style()} macos={floating() ? undefined : { backdrop: { material: sidebar ? "sidebar" : "titlebar", blending: "behindWindow" } }} windows={floating() ? undefined : chromeWindowsBlur(mica())}>{content}</TitleBar>);\n  const sidebarBarStyle = () => ({});\n  const toolbarBarStyle = () => ({});\n  const topRow = (<View style={{ flexDirection: "row", minWidth: 0 }}><If when={railShown()}>{barFrame("native-sidebar-bar", sidebarBarStyle, sidebarHeaderBar, true)}</If>{barFrame("native-toolbar-bar", toolbarBarStyle, toolbar)}</View>); <PagedContent ground={() => (floating() ? [token("card")] : [contentFillFor()])} /> type P = { brandMode?: ShellBrandMode; }; const brandMode = () => shellBrandMode(props.brandMode); const brandShown = () => brandMode() !== "none"; const brandCompact = () => compactToolbar() || mode() === "drawer" || mode() === "mobile"; import { ShellBrandBlock } from "./shell-core"; const nativeHeaderHeight = (full: boolean, withSearch: boolean) =>\n  nativePanelPadding(full) + (withSearch ? NATIVE_HEADER_PAD_TOP + NATIVE_SEARCH_HEIGHT + NATIVE_SEARCH_MARGIN_BOTTOM : 0) + NATIVE_HEADER_GAP; import { CapsuleGroupProvider } from "./capsule"; const capsule = (testID: string, content: () => JSX.Element) => (<View testID={testID} style={{ flexDirection: "row", gap: 2 }}><CapsuleGroupProvider>{() => <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>{content()}</View>}</CapsuleGroupProvider></View>); const tl = capsule("native-capsule-leading", () => props.toolbarLeading as JSX.Element); const ta = capsule("native-capsule-actions", () => props.toolbarActions as JSX.Element); const toolbar = (<View testID="native-toolbar"><If when={brandShown() && nativeToolbarBrandShown(mode(), compactToolbar(), drawer())}><View testID="native-toolbar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 24, flexShrink: 1 }}><ShellBrandBlock brand={brand} mode={brandMode} compact={brandCompact} markTestID="native-brand-mark" /></View></If><View testID="native-title-region" style={{ flex: 1, minWidth: 72, justifyContent: brandCompact() ? "flex-start" : "center" }} /></View>); const sidebarHeaderBar = (<View testID="native-sidebar-header" style={{ paddingLeft: nativePanelPadding(true) }}><View style={{ flexShrink: 0, flexDirection: "row", alignItems: "center" }}>{circleButton("panel-left", label("collapseSidebar"), toggleSidebar)}</View><If when={Boolean(props.sidebarHeader)}><View testID="native-sidebar-slot" style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, overflow: "hidden", flexDirection: "row", alignItems: "center" }}>{props.sidebarHeader}</View></If></View>);\n// A split title bar:\nconst sidebarHeaderOverlay = (full: () => boolean, inDrawer: boolean) => (<View testID="native-sidebar-overlay-header"><If when={full() && Boolean(props.sidebarSearch)}><View /></If></View>); const sidebarPanel = (full: () => boolean, inDrawer = false) => (<View />);',
      unifiedShell: 'edgeFade?: boolean; edgeFade: () => props.edgeFade === true, <If when={blur.setting() === "off" && !blur.edgeFade()}>{sidebarNavScroll(false)}</If> <If when={blur.setting() !== "off" || blur.edgeFade()}>{sidebarNavScroll(true)}</If> <EdgeFade enabled={blur.edgeFade} state={blur.edgeState} testID="unified-sidebar-edge-fade" style={{ flex: 1, minHeight: 0 }}><Scroll testID="unified-sidebar-scroll" /></EdgeFade> const mica = () => micaWindow(nativeGlass, props.windowBackdrop); const side = () => mica() ? floatingWindowChrome() : {}; windows={chromeWindowsBlur(mica())} const barHeightInitial =\n    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);\n  const barHeight = () => barHeightInitial;\n  const overlayOpaque = () => overlay() && !nativeGlass; const blurStyle = { backgroundColor: nativeSidebarTint(true) }; onBack?: () => boolean; import { BackHandler } from "nsh/mobile"; effect(() => { const own = overlay() && pinned(); const host = Boolean(props.onBack); if (!own && !host) return; const stop = BackHandler.on("press", () => { if (overlay() && pinned()) { pinned.set(false); props.onCollapsedChange?.(true); return true; } return props.onBack?.() === true; }); return stop; }); overlayOpaque() ? { backgroundColor: sidebarFill(true) } : sidebarBlurCapable(props.nativeGlass) ? { ...groundedSurface(sidebarFill(false), BLUR.pane, []) } : { backgroundColor: sidebarFill(true) }; blur sidebarBlur: () => (overlayOpaque() ? "off" : props.sidebarBlur);\n  const barFrame = (testID: string, style: () => object, content: JSX.Element) =>\n    platform.idiom === "terminal" ? (<View testID={testID} style={style()}>{content}</View>) : (<TitleBar testID={testID} style={style()}>{content}</TitleBar>);\n  const controls = (<View testID="unified-controls"><If when={sidebarShown()}>{barFrame("unified-sidebar-bar", () => ({ width: sidebarWidth(), height: barHeight() }), sidebarBar())}</If>{barFrame("unified-main-bar", () => ({ flex: 1, height: barHeight() }), mainBar())}</View>); <PagedContent ground={() => (floating() ? [token("card")] : [contentFillFor()])} /> type P = { brandMode?: ShellBrandMode; }; const brandMode = () => shellBrandMode(props.brandMode); const brandShown = () => brandMode() !== "none"; import { ShellBrandBlock } from "./shell-core"; const titleLeft = (): number => (platform.desktop && platform.idiom !== "terminal" ? Math.max(0, titleBar().left) : 0); const sidebarBrandMode = () => shellSidebarBrandForm({ mode: brandMode(), narrow: false, paneWidth: UNIFIED_SIDEBAR_WIDTH + insets().left, toggleWidth: 34, pad: 36, leftInset: titleLeft(), slot: Boolean(props.sidebarHeader), fullWidth: 117 }); const sidebarBar = () => (<View testID="unified-sidebar-toggle" style={{ flexShrink: 0 }}>{toggleButton()}</View><If when={brandShown()}><View testID="unified-sidebar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 20, flexShrink: 1 }}><ShellBrandBlock brand={brand} mode={sidebarBrandMode} compact={() => narrow()} markTestID="unified-brand-mark" /></View></If><If when={Boolean(props.sidebarHeader)}><View testID="unified-sidebar-slot" style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, overflow: "hidden", flexDirection: "row", alignItems: "center" }}>{props.sidebarHeader}</View></If>); const mainBar = () => (<If when={!sidebarShown() && brandShown()}><View testID="unified-main-brand"><ShellBrandBlock brand={brand} mode={brandMode} compact={() => narrow()} markTestID="unified-brand-mark" /></View></If><View testID="unified-title-region" style={{ justifyContent: narrow() ? "flex-start" : "center" }} />); const mainBarEnd = 1;',
    },
    kitLayout: '/** Official back contract (`https://nsh.dev/docs/navigation/`): popOnBack, onBackPress, onDismiss, popOnSwipe; desktop header back calls state.pop(); iOS/Android headerBackVisible/headerBackTitle. */\nexport function NavPage(props: NavPageProps) { return <BaseNavPage {...props} />; } const barHeightInitial =\n    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, safeAreaInsets()().top);\n  const barHeight = () => barHeightInitial; style={[titleBarStyle(barHeight()), props.style ?? {}]}',
    shellCore: [
      'export function micaWindow(nativeGlass: boolean, windowBackdrop?: "blur" | "window", os: string = platform.os): boolean { return nativeGlass && os === "windows" && (windowBackdrop ?? "blur") === "window"; }',
      'export function sidebarBlurCapable(explicitNativeGlass?: boolean): boolean { return backdropBlurAvailable() && explicitNativeGlass !== false; }',
      'export function micaChrome(floating: boolean, nativeGlass: boolean, windowBackdrop?: "blur" | "window"): boolean { return floating && micaWindow(nativeGlass, windowBackdrop); }',
      'export function chromeWindowsBlur(mica: boolean): { backdrop: { material: "blur" } } | undefined {',
      '  return mica ? undefined : { backdrop: { material: "blur" } };',
      '}',
      'function CaptionButton(props: { control: "minimize" | "maximize" | "close"; icon: any; label: string; height: number }) {',
      '  const close = props.control === "close";',
      '  const over = signal(false);',
      '  const glyph = () => (close && over() ? token("primary-foreground") : token("foreground"));',
      '  return <View desktop={{ windowControl: props.control }} onMouseEnter={() => over.set(true)} onMouseLeave={() => over.set(false)} hoverStyle={{ ...(close ? { backgroundColor: token("destructive") } : { backgroundColor: token("hover") }), ...motion(MOTION.fast, MOTION.ease, "background-color") }} style={{ width: WINDOW_CAPTION_BUTTON, height: props.height }} />;',
      '}',
      'export function SidebarBlurRamps(props) { const topHeight = () => Math.max(props.blur.height(), props.headerHeight?.() ?? 0); return <If when={props.blur.mounted()}><ProgressiveBlur rows={props.blur.rows("top")} dir="top" reveal={() => props.blur.progress("top", topHeight())} style={{ top: 0, height: topHeight() }} /><ProgressiveBlur rows={props.blur.rows("bottom")} dir="bottom" reveal={() => props.blur.progress("bottom", props.blur.height())} style={{ bottom: 0, height: props.blur.height() }} /></If>; }',
      'type SidebarBlurBindingsFixture = { edgeFade: () => boolean; edgeState: () => EdgeFadeInput; }; type UseSidebarBlurOptsFixture = { edgeFade?: () => boolean; };',
      'const measuring = computed(() => setting() !== "off" || edgeFade()); effect(() => { if (measuring() && untracked(() => offsetY()) !== 0) offsetY.set(0); }); export function useSidebarBlur(opts) { const state = () => ({ mode: setting(), offsetY: offsetY(), contentHeight: contentHeight(), viewportHeight: viewportHeight() }); const mountable = () => rampMounted(state()); const mounted = () => rampMounted(state()); const progress = (dir: "top" | "bottom", edgeHeight: number) => rampProgress({ ...state(), height: edgeHeight, dir }); const edgeFade = (): boolean => opts.edgeFade?.() === true; const edgeState = (): EdgeFadeInput => ({ offsetY: offsetY(), contentHeight: contentHeight(), viewportHeight: viewportHeight(), height: height() }); return { setting, height, rampMode, ramps, mounted, progress, rows, fallbackTint, scrollLayout, contentLayout, scrollEvent, edgeFade, edgeState }; }',
      'import { rampMounted, rampProgress } from "./progressive-blur";',
      'export function PagedContent(props) { return <Scroll><View><PageStack activeId={props.activeId()} renderPage={props.renderPage()} ground={props.ground ?? (() => [])}>{props.body()}</PageStack></View></Scroll>; }',
      'export function FilledContent(props) { return <View><PageStack fill activeId={props.activeId()} renderPage={props.renderPage()} ground={props.ground ?? (() => [])}>{props.body()}</PageStack></View>; }',
      'export type ShellBrandMode = "none" | "logo" | "full"; export const DEFAULT_BRAND_MODE: ShellBrandMode = "full"; export function shellBrandMode(mode?: ShellBrandMode): ShellBrandMode { return mode ?? DEFAULT_BRAND_MODE; }',
      'export function ShellBrandBlock(props: { brand: () => ShellBrand; mode: () => ShellBrandMode; compact?: () => boolean; markTestID: string; size: number; }) { const show = (): "none" | "logo" | "full" => { const mode = props.mode(); if (mode === "none") return "none"; if (mode === "logo" || props.compact?.()) return "logo"; return "full"; }; return <If when={show() !== "none"}><View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}><View style={{ flexShrink: 0, flexDirection: "row", alignItems: "center" }}>{shellBrandMark(props.brand, props.size, props.markTestID)}</View><If when={show() === "full"}><View style={{ gap: 0, minWidth: 0, flexShrink: 1 }}><Text>{props.brand().name}</Text><If when={Boolean(props.brand().subtitle)}><Text>{props.brand().subtitle ?? ""}</Text></If></View></If></View></If>; }',
      '/** The three caption buttons\' controls, icons and label keys, in Windows 11\'s',
      '/** The three app-drawn Windows caption buttons',
      'export function WindowCaptionControls(props) {',
      '  const maximized = () => windowState()?.mode === "maximized";',
      '  return <View><CaptionButton control="minimize" /><CaptionButton control="maximize" icon={maximized() ? "copy" : "square"} /><CaptionButton control="close" /></View>;',
      '}',
    ].join("\n"),
    smallWindow: [
      'export function smallWindowTier(opts) { const host = hostFacts(opts); if (opts.nativeGlass === false || host.idiom === "terminal") return "fallback"; if (host.os === "macos") return majorVersion(host.version) >= 26 ? "mac26" : "macpre"; if (host.os === "windows") return opts.windowBackdrop === "window" ? "windows-mica" : "windows-acrylic"; if (host.os === "android") return "fallback"; return "web"; }',
      'export function smallWindowWindow(opts) { const variant = opts.variant ?? "top"; if (variant === "bottom") return { titleBar: { style: "hidden", height: SMALL_WINDOW_TOP_BAND, controls: "app" } }; const titleBar = { style: "hidden", height: SMALL_WINDOW_TOP_BAND, controls: "system" }; if (host.idiom === "terminal") { return { titleBar }; } if (opts.nativeGlass === false) { return host.os === "macos" ? { transparent: true, titleBar } : { titleBar }; } if (host.os === "macos") return { transparent: true, titleBar }; if (tier === "windows-mica") return { transparent: false, backdrop: "window", titleBar }; return { transparent: true, backdrop: "popover", frame: "none", titleBar }; }',
      'export function smallWindowBand(opts) { const caption = isBottom || !nativeGlass ? { shown: false, right: isBottom ? 0 : nativeRight } : appWindowControls({ os: host.os, desktop: host.desktop, idiom: host.idiom, nativeRight, fullScreen: opts.fullScreen }); const left = isBottom ? BAND_INSET : Math.max(BAND_INSET, nativeLeft); const right = isBottom ? BAND_INSET : caption.shown ? caption.right || WINDOW_CAPTION_WIDTH : 16; return { left, right, captionControls: caption.shown }; }',
      'function windowFrameStyle(opts) { const material = smallWindowMaterial({ ...opts.tier, dark: opts.dark }); const style = { ...smallWindowFrameSurface() }; if (material.opaque) style.backgroundColor = token("background"); else { if (material.washAlpha > 0) style.backgroundColor = smallWindowWash(opts); Object.assign(style, blurStyle(material.blur)); if (material.usesGlassEffect && !liveBlurBlocked()) { style.glassEffect = material.glassEffect; } } return style; }',
      'export function smallWindowMaterial(opts) { const tier = smallWindowTier(opts); if (tier === "mac26" || tier === "macpre") return { tier, washAlpha: 0, tintAlpha: 0, glassEffect: undefined, blur: undefined, windowsBlur: false, opaque: false, blurRadius: 0, saturation: 100, usesGlassEffect: false }; if (tier === "windows-acrylic") return { tier, washAlpha: 0, tintAlpha: 0, glassEffect: undefined, blur: undefined, windowsBlur: true, opaque: false, blurRadius: 0, saturation: 100, usesGlassEffect: false }; if (tier === "windows-mica") return { tier, washAlpha: 0.4, tintAlpha: 0, glassEffect: undefined, blur: undefined, windowsBlur: false, opaque: false, blurRadius: 0, saturation: 100, usesGlassEffect: false }; if (tier === "ios") return { tier, washAlpha: 0, tintAlpha: 0, glassEffect: undefined, blur: BLUR.pane, windowsBlur: false, opaque: false, blurRadius: 26, saturation: 180, usesGlassEffect: false }; if (tier === "web") return { tier, washAlpha: 0.78, tintAlpha: 0, glassEffect: undefined, blur: BLUR.pane, windowsBlur: false, opaque: false, blurRadius: 26, saturation: 180, usesGlassEffect: false }; return { tier: "fallback", washAlpha: 1, tintAlpha: 0, glassEffect: undefined, blur: undefined, windowsBlur: false, opaque: true, blurRadius: 0, saturation: 100, usesGlassEffect: false }; }',
      'export function SmallWindow(props) { const frame = windowFrameStyle(); const root = { ...smallWindowFrameSurface() }; const face = { ...smallWindowFaceSurface(SMALL_WINDOW_FACE_INSET) }; const windowDrag = (): boolean => props.windowDrag !== false; const host = { macos: { backdrop: { material: "sidebar", blending: "behindWindow" } }, windows: chromeWindowsBlur(false), ios: { backdropMaterial: "regular" } }; if (tier === "mac26" || tier === "macpre") host.macos = { backdrop: { material: "sidebar", blending: "behindWindow" } }; const band = () => smallWindowBand({ ...tierOptions() }); const bar = titleBar(); const st = windowState(); const controls = <If when={band().captionControls}><WindowCaptionControls /></If>; const bottom = <View desktop={{ windowDrag: windowDrag() }} />; return <View testID="x" desktop={{ windowDrag: windowDrag() }} />; }',
      '<If when={band().captionControls}><View testID="small-window-controls-wrap" desktop={{ windowDrag: false }}><WindowCaptionControls /></View></If>',
      'export function smallWindowWash() { return "transparent"; }',
    ].join("\n"),
    appSource: [
      'const windowsMica = platform.desktop && platform.os === "windows" && platform.idiom !== "terminal";',
      'mount(() => (',
      '  <Window id="main" transparent={windowsMica ? false : undefined} backdrop={windowsMica ? "window" : undefined}>',
      '    <Shell />',
      '  </Window>',
      '));',
    ].join("\n"),
    nshConfig: JSON.stringify({ capabilities: { windows: true, application: true }, application: { quitMode: "lastWindowClosed" } }),
    materials: [
      'export const pane = () => ({ ...surfaceStyle(token("card"), BLUR.pane), ...corners(R.card) });',
      'export const panel = () => ({ ...surfaceStyle(token("panel"), BLUR.pane), ...corners(R.card) });',
      'export const popover = () => ({ ...surfaceStyle(token("popover"), BLUR.pane), ...corners(R.card) });',
      'export const floatingSurface = () => ({ backgroundColor: token("background"), ...blurStyle(BLUR.pane), ...corners(R.floating) });',
      'export const floatingChrome = (opaque = false) => opaque || liveBlurBlocked() ? { backgroundColor: token("background") } : { backgroundColor: "color-mix(in oklab, token 78%, transparent)", backdropFilter: BLUR.pane };',
      'export const control = () => ({ ...surfaceStyle(token("glass-control"), BLUR.control), ...corners(R.control) });',
      'export const barSurface = (edge = "bottom") => ({ ...surfaceStyle(token("background"), BLUR.pane), boxShadow: "inset 0 1px 0 red" });',
      'export const field = () => ({ ...surfaceStyle(token("field"), BLUR.control), ...corners(R.control) });',
      'export const primary = () => ({ ...surfaceStyle(token("primary"), BLUR.control), ...corners(R.control) });',
      'function hudBlurAvailable(opts: HudSurfaceOptions, os: OS): boolean { if (opts.nativeGlass === false || opts.opaque) return false; if (blurBlocked(os)) return false; return true; }',
      'export const HUD_SHADOW_MARGIN = 12;',
      'export const HUD_SHADOW_EXTENT = 12;',
      'export const HUD_SHADOW_LAYERS = [',
      '  { x: 0, y: 1, blur: 2, spread: 0 },',
      '  { x: 0, y: 2, blur: 10, spread: -5 },',
      '  { x: 0, y: 1, blur: 6, spread: -2 },',
      '] as const;',
      '// 3σ Gaussian tail bound',
      'export function shadowLayerReach(layer) { return Math.max(0, 1.5 * layer.blur + layer.spread + Math.abs(layer.x), 1.5 * layer.blur + layer.spread + Math.abs(layer.y)); }',
      'export const smallWindowFrameSurface = () => ({ ...corners(R.floating), boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("glass-inner")}, inset 0 -1px 0 ${token("popover-under")}` });',
      'export const smallWindowFaceSurface = (inset = 4) => ({ ...corners(concentric(R.floating, inset)), backgroundColor: token("background"), backgroundImage: `linear-gradient(${token("glass-rim")}, ${token("glass-rim")})` });',
    ].join("\n"),
    ai: [
      'export function InputGroup(props: InputGroupProps) { const orientation = () => props.orientation ?? "stacked"; const inline = () => orientation() === "inline"; return <InputGroupContext.Provider value={value}><View style={[{ ...(inline() ? { flexDirection: "row", alignItems: "center", gap: 8, height: 36, paddingHorizontal: 11 } : { padding: 8, gap: 7 }) }]} /></InputGroupContext.Provider>; }',      'export interface InputGroupInputProps { onCompositionChange?: (composing: boolean) => void; }\n' +
      'export function InputGroupInput(props: InputGroupInputProps) { return <InputSurface onCompositionChange={props.onCompositionChange} multiline={false} />; }',
      'function InputSurface(props: any) { const inline = inputGroupOrientation(); const inner = (): InputStyle => { if (props.multiline) return { fontSize: 13.5 }; if (inline() === "inline") return { height: 34, fontSize: 14 }; return { minHeight: 30, fontSize: 13.5 }; }; return <BaseTextInput onCompositionChange={({ composing }) => props.onCompositionChange?.(composing)} onSubmit={({ text }) => props.onSubmit?.(text)} />; }',
      'export interface InputGroupTextareaProps { onCompositionChange?: (composing: boolean) => void; }',
      'export function InputGroupTextarea(props: InputGroupTextareaProps) { return <InputSurface onCompositionChange={props.onCompositionChange} multiline />; }',
      'export interface PromptInputProps { onCompositionChange?: (composing: boolean) => void; }',
      'export function PromptInput(props: PromptInputProps) { const composition = compositionGate((composing) => props.onCompositionChange?.(composing)); const canSend = () => true; const submit = () => { if (composition.blocked()) return; if (!canSend()) return; }; return <InputGroupTextarea onCompositionChange={composition.handler} onSubmit={submit} />; }',
      'export type InputGroupAddonAlign = "inline-start" | "inline-end";',
      'export function InputGroupAddon(props: InputGroupAddonProps) { const inlineSlot = () => inline() === "inline" && (align() === "inline-start" || align() === "inline-end"); return <View style={{ ...(inlineSlot() ? { flexShrink: 0 } : { minHeight: 26 }) }} />; }',
      'export interface InputGroupButtonProps {}',
      '<If when={streaming()}>\n  <GradientText label={summary()} tone="shimmer" fontSize={12.5} lineHeight={18} />\n</If>',
      'export interface ModelSelectorSlots { header?: JSX.Element; empty?: JSX.Element; note?: JSX.Element; footer?: JSX.Element; }\n' +
      'export interface ModelSelectorOptionState { selected: () => boolean; active: () => boolean; disabled: boolean; }\n' +
      'export interface ModelSelectorProps { open?: boolean; onOpenChange?: (open: boolean) => void; slots?: ModelSelectorSlots; renderOption?: (option: ModelOption, state: ModelSelectorOptionState) => JSX.Element; }',
      'export function ModelSelector(props: ModelSelectorProps) { const internalOpen = signal(false); const open = () => props.open ?? internalOpen(); const slots = (): ModelSelectorSlots => props.slots ?? {}; const headerSlot = computed<JSX.Element | null>(() => slots().header ?? null); const emptySlot = computed<JSX.Element | null>(() => slots().empty ?? null); const noteSlot = computed<JSX.Element | null>(() => slots().note ?? null); const footerSlot = computed<JSX.Element | null>(() => slots().footer ?? null); const setOpen = (next: boolean) => { if (props.open === undefined) internalOpen.set(next); props.onOpenChange?.(next); }; const choose = () => setOpen(false); if (!open() || (!triggerFocused() && !inside())) return; const off = []; off.push(keymap.bind("down", () => move(1), { when: "always", forFocus: true })); off.push(keymap.bind("up", () => move(-1), { when: "always", forFocus: true })); off.push(keymap.bind("home", () => focusId(enabledIds()[0]), { when: "always", forFocus: true })); off.push(keymap.bind("end", () => focusId(enabledIds()[enabledIds().length - 1]), { when: "always", forFocus: true })); off.push(keymap.bind("enter", chooseActive, { when: "always", forFocus: true })); off.push(keymap.bind("space", chooseActive, { when: "always", forFocus: true })); return <Popover open={open()} onOpenChange={setOpen} popupStyle={{ width: 268 }} trigger={<Text style={{ maxWidth: props.compact ? 110 : 170 }}>{props.modelLabel ?? "Model"}</Text>}><View>{headerSlot()}{noteSlot()}{footerSlot()}<If when={props.models.length === 0 && emptySlot() !== null} else={<Each of={props.models}>{(candidate) => { const entry = candidate(); const chosen = () => entry.id === model(); const optionState: ModelSelectorOptionState = { selected: chosen, active: () => active() === entry.id, disabled: Boolean(entry.disabled), }; return <View role="menuitem" testID={props.testID ? `${props.testID}-model-${entry.id}` : undefined} focusable={!entry.disabled}><If when={Boolean(props.renderOption)} else={<ModelOptionContent option={entry} selected={chosen} />}>{props.renderOption ? props.renderOption(entry, optionState) : <ModelOptionContent option={entry} selected={chosen} />}</If></View>; }}</Each>}>{emptySlot()}</If><Text>{props.effortLabel ?? "Effort"}</Text></View></Popover>; }',
      'export interface MessageScrollerScrollFacts {\n  offsetY: number;\n  viewportHeight: number;\n  contentHeight: number;\n}\ninterface ScrollerValue { atEnd: Accessor<boolean>; }',
      'export interface BubbleReactionsProps { reactions: BubbleReaction[]; onToggle?: (id: string) => void; align?: BubbleAlign; side?: BubbleReactionSide; testID?: string; }\n' +
      'export function BubbleReactions(props: BubbleReactionsProps) { const align = () => props.align; return <View testID={props.testID} style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4, padding: 2, width: "fit-content", maxWidth: "100%", alignSelf: align() === "end" ? "flex-end" : align() === "start" ? "flex-start" : undefined, ...corners(R.pill), ...surfaceStyle(token("popover"), BLUR.pane), boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 -1px 0 ${token("popover-under")}, 0 0 0 1px ${token("popover-edge")}, 0 1px 2px ${token("glass-contact")}`, ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"), }}><Each of={props.reactions}>{(reaction) => (<View role="button" accessibilityLabel={`${reaction().label}${reaction().count !== undefined ? `, ${reaction().count}` : ""}`} accessibilityState={{ selected: Boolean(reaction().active) }} hoverStyle={hovered()} activeStyle={{ opacity: 0.72 }} focusVisibleStyle={focusRing()} onPress={() => props.onToggle?.(reaction().id)} style={[{ flexDirection: "row", alignItems: "center", gap: 4, minHeight: 28, paddingHorizontal: 8, paddingVertical: 4, maxWidth: "100%", minWidth: 0, flexShrink: 1, ...corners(R.pill), ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"), }, reaction().active ? selected() : {}]}><If when={Boolean(reaction().icon)}><Icon name={reaction().icon ?? "sparkles"} size={13} tint={token("muted-foreground")} /></If><Text style={{ fontSize: 13, lineHeight: 18, color: token("foreground") }}>{reaction().label}</Text><If when={reaction().count !== undefined}><Text style={{ fontSize: 13, lineHeight: 18, fontVariant: ["tabular-nums"], color: token("muted-foreground") }}>{String(reaction().count ?? 0)}</Text></If></View>)}</Each></View>; }\n',
      'const BubbleAlignContext = createContext<() => BubbleAlign>(() => "start");\n' +
      'export function Bubble(props: BubbleProps) { const align = () => props.align ?? "start"; const ghost = () => props.variant === "ghost"; return <BubbleAlignContext.Provider value={align}><View testID={props.testID} style={{ position: "relative", flexDirection: "column", alignItems: align() === "end" ? "flex-end" : "flex-start", alignSelf: align() === "end" ? "flex-end" : "flex-start", gap: 4, minWidth: 0, width: "fit-content", maxWidth: ghost() ? "100%" : "80%" }}>{props.children}</View></BubbleAlignContext.Provider>; }\n' +
      'export function BubbleContent(props: BubbleContentProps) { const variant = () => props.variant ?? "default"; const parentAlign = BubbleAlignContext(); const align = () => props.align ?? parentAlign(); return <View testID={props.testID} style={[bubbleSurface(variant()), { minWidth: 0, maxWidth: "100%", width: "fit-content", alignSelf: align() === "end" ? "flex-end" : "flex-start", paddingHorizontal: variant() === "ghost" ? 0 : 12, paddingVertical: variant() === "ghost" ? 0 : 8 }]}>{props.children}</View>; }\n' +
      'export interface MessageScrollerProps<T = unknown> {\n  children?: JSX.Element;\n  items?: readonly T[];\n  renderItem?: (item: () => T, index: () => number) => JSX.Element;\n  keyExtractor?: (item: T, index: number) => string;\n  estimatedItemSize?: number;\n  contentStyle?: ListContentStyle;\n  header?: JSX.Element;\n  footer?: JSX.Element;\n  empty?: JSX.Element;\n  accessibilityLabel?: string;\n  onAtEndChange?: (atEnd: boolean) => void;\n  onScroll?: (facts: MessageScrollerScrollFacts) => void;\n  onViewableItemsChange?: (info: { viewableItems: ViewToken<T>[]; changed: ViewToken<T>[] }) => void;\n  onLoadMore?: () => void;\n  onLoadMoreAtStart?: () => void;\n}',
      'export function MessageScroller<T = unknown>(props: MessageScrollerProps<T>) {\n  const atEnd = signal(true);\n  const viewport = signal<ScrollRef | null>(null);\n  const list = signal<ListRef | null>(null);\n  let reportedAtEnd: boolean | null = null;\n  const reportAtEnd = (next: boolean) => { if (reportedAtEnd === next) return; reportedAtEnd = next; props.onAtEndChange?.(next); };\n  effect(() => { reportAtEnd(atEnd()); });\n  const value: ScrollerValue = {\n    reportScroll: (facts) => props.onScroll?.(facts),\n    followToEnd: () => {\n      const target = list();\n      if (target) target.scrollToEnd({ animated: false });\n      else viewport()?.scrollTo({ y: 1_000_000, animated: false });\n    },\n    jumpToLatest: () => {\n      const target = list();\n      if (target) target.scrollToEnd({ animated: !reduceMotion() });\n      else viewport()?.scrollTo({ y: 1_000_000, animated: true });\n    },\n  };\n  return <View><If when={props.items !== undefined}><MessageScrollerList items={props.items ?? []} /></If>{props.children}</View>;\n}',
      'function MessageScrollerList<T = unknown>(props: { items: readonly T[]; renderItem?: (item: () => T, index: () => number) => JSX.Element; keyExtractor?: (item: T, index: number) => string; estimatedItemSize?: number; contentStyle?: ListContentStyle; header?: JSX.Element; footer?: JSX.Element; empty?: JSX.Element; accessibilityLabel?: string; onViewableItemsChange?: (info: { viewableItems: ViewToken<T>[]; changed: ViewToken<T>[] }) => void; onLoadMore?: () => void; onLoadMoreAtStart?: () => void; testID?: string; }) {\n  const shared = ScrollerContext();\n  const threshold = () => shared?.threshold() ?? 32;\n  let lastScroll: { offsetY: number; viewportHeight: number } | null = null;\n  let lastContentHeight = 0;\n  const nearBottom = (offsetY: number, viewportHeight: number, contentHeight: number) => offsetY + viewportHeight >= contentHeight - threshold();\n  const onScroll = (event: ScrollEvent) => { lastScroll = { offsetY: event.offset.y, viewportHeight: event.size.height }; lastContentHeight = event.contentSize.height; if (!shared) return; shared.setAtEnd(nearBottom(event.offset.y, event.size.height, event.contentSize.height)); reportScroll(event.offset.y, event.size.height, event.contentSize.height); };\n  const onContentSize = (event: { size: { height: number } }) => { const height = event.size.height; if (lastScroll && shared) { if (height < lastContentHeight) shared.setAtEnd(nearBottom(lastScroll.offsetY, lastScroll.viewportHeight, height)); } lastContentHeight = height; };\n  return <List role="region" accessibilityLabel={props.accessibilityLabel ?? "Conversation"} each={props.items} keyExtractor={props.keyExtractor} estimatedItemSize={props.estimatedItemSize ?? 96} initialScrollAtEnd alignment="bottom" maintainVisibleContentPosition={{ autoscrollToBottomThreshold: threshold() }} contentStyle={props.contentStyle ?? { gap: 24 }} onScroll={onScroll} onContentSizeChange={onContentSize} onViewableItemsChange={props.onViewableItemsChange} onLoadMore={props.onLoadMore} onLoadMoreAtStart={props.onLoadMoreAtStart} header={props.header} footer={props.footer} empty={props.empty} ref={(node) => shared?.setList(node)}>{(item, index) => (props.renderItem ? props.renderItem(item, index) : <View />)}</List>;\n}',
      'export function MessageScrollerViewport(props: MessageScrollerViewportProps) {\n  const shared = ScrollerContext();\n  return <Scroll ref={(node) => shared?.setViewport(node)} onScroll={(event) => { if (!shared) return; shared.setAtEnd(event.offset.y + event.size.height >= event.contentSize.height - (props.threshold ?? shared.threshold() ?? 32)); shared.reportScroll({ offsetY: event.offset.y, viewportHeight: event.size.height, contentHeight: event.contentSize.height }); }}><View onLayout={(event) => shared?.reportScroll({ offsetY: 0, viewportHeight: 0, contentHeight: event.bounds.size.height })}>{props.children}</View></Scroll>;\n}',
      'export function Chat(props: ChatProps) { return <View><MessageScroller style={{ flex: 1 }}><MessageScrollerViewport testID="chat-viewport"><MessageScrollerContent>{props.children}</MessageScrollerContent></MessageScrollerViewport><MessageScrollerButton label={props.jumpLabel} /></MessageScroller></View>; }',
    ].join("\n"),
    composition: 'export function compositionGate(onChange?: (composing: boolean) => void): CompositionGate { const active = signal(false); let pendingEnd = false; let endTimer: ReturnType<typeof setTimeout> | null = null; const cancelEnd = () => { if (endTimer !== null) { clearTimeout(endTimer); endTimer = null; } pendingEnd = false; }; cleanup(cancelEnd); const handler = (composing: boolean) => { if (composing) { cancelEnd(); active.set(true); return; } if (!active()) return; pendingEnd = true; if (endTimer !== null) clearTimeout(endTimer); endTimer = setTimeout(() => { endTimer = null; pendingEnd = false; }, 0); active.set(false); }; return { composing: () => active(), blocked: () => active() || pendingEnd, handler, eventHandler: (event) => handler(event.composing) }; }',
    solid: [
      'const glassPanelSurface = (style?: ViewStyle): ViewStyle => ({ ...surfaceStyle(token("panel"), BLUR.pane), ...corners(RADIUS_MD), ...(style ?? {}) });',
      '<GradientText label={props.label ?? ""} tone="shimmer" fontSize={12.5} lineHeight={18} numberOfLines={1} style={{ flexShrink: 1, minWidth: 0 }} />',
      'export interface ComposerProps { onCompositionChange?: (composing: boolean) => void; }',
      'export function Composer(props: ComposerProps) { const ready = () => false; const composition = compositionGate((composing) => props.onCompositionChange?.(composing)); const submit = () => { if (composition.blocked()) return; if (!ready()) return; props.onSubmit?.(props.value); }; return <BaseTextInput onCompositionChange={composition.eventHandler} onSubmit={() => submit()} />; }',
      'export function StepGroup(props: StepGroupProps) { const summaryText = () => props.summary ?? "Ran"; return <View role="button" accessibilityLabel={props.accessibilityLabel ?? summaryText()} accessibilityState={{ expanded: open() }}><Text>{summaryText()}</Text></View>; }',
      'export function QuestionnaireChoice(props: QuestionnaireChoiceProps) { const children = computed(() => props.children); return <View role="radio" accessibilityLabel={props.accessibilityLabel ?? (typeof children() === "string" ? (children() as string) : undefined)} accessibilityState={{ checked: checked(), disabled: Boolean(props.disabled) }} />; }',
      'export function ComposerPick(props) { if (!open() || (!triggerFocused() && !inside())) return; const off = []; off.push(keymap.bind("down", () => move(1), { when: "always", forFocus: true })); off.push(keymap.bind("up", () => move(-1), { when: "always", forFocus: true })); off.push(keymap.bind("home", () => focusValue(enabledValues()[0]), { when: "always", forFocus: true })); off.push(keymap.bind("end", () => focusValue(enabledValues()[enabledValues().length - 1]), { when: "always", forFocus: true })); off.push(keymap.bind("enter", chooseActive, { when: "always", forFocus: true })); off.push(keymap.bind("space", chooseActive, { when: "always", forFocus: true })); return <View role="button" focusable={!entry.disabled} />; }',
    ].join("\n"),
    consumer: [
      'export function Item(props: ItemProps) { const isSelected = () => Boolean(props.selected); const isDisabled = () => Boolean(props.disabled); return <View role="button" hoverStyle={isDisabled() ? undefined : isSelected() ? selected() : hovered()} style={[{ ...corners(R.control), opacity: isDisabled() ? 0.55 : 1, ...motion(MOTION.base, MOTION.ease, "backgroundColor") }]} />; }',
      'export interface ItemGroupProps {}',
      'export function Listbox(props: ListboxProps) { const active = signal(null); const enabledItems = () => props.items.filter((item) => !item.disabled); const focusId = () => {}; effect(() => { off.push(keymap.bind("down", () => move(current, 1), { when: "always", forFocus: true })); off.push(keymap.bind("up", () => move(current, -1), { when: "always", forFocus: true })); off.push(keymap.bind("home", () => focusId(enabledItems()), { when: "always", forFocus: true })); off.push(keymap.bind("end", () => focusId(), { when: "always", forFocus: true })); off.push(keymap.bind("enter", chooseFocused, { when: "always", forFocus: true })); off.push(keymap.bind("space", chooseFocused, { when: "always", forFocus: true })); }); return <View role="listbox" style={[selected()]}><View role="option" /></View>; }',
      '// ---------------------------------------------------------------------------',
      '// Status',
      'export function Status(props: StatusProps) { const busy = () => tone() === "busy"; return <View role="status" accessibilityLiveRegion={busy() ? "polite" : undefined}><Dot tone={tone()} /></View>; }',
      '// ---------------------------------------------------------------------------',
      '// PasswordInput',
      'export function PasswordInput(props: PasswordInputProps) { const revealed = signal(false); const revealLabel = () => props.labels?.reveal ?? "Show password"; const hideLabel = () => props.labels?.hide ?? "Hide password"; return <Input masked={!revealed()} trailing={<IconButton icon={revealed() ? "eye-off" : "eye"} selected={revealed()} />} />; }',
      '// ---------------------------------------------------------------------------',
      '// PageHeader',
      'export function PageHeader(props: PageHeaderProps) { const q = containerQuery(); const stacked = () => q.narrow(520); return <View onLayout={q.onLayout}><Text role="header" accessibilityLevel={1} /></View>; }',
      '// ---------------------------------------------------------------------------',
      '// SearchField',
      'export function SearchField(props: SearchFieldProps) {',
      '  const query = () => props.value ?? internal();',
      '  const isDisabled = () => Boolean(props.disabled);',
      '  const isLoading = () => Boolean(props.loading);',
      '  const clearable = () => props.clearable !== false;',
      '  const showClear = () => clearable() && !isDisabled() && query().length > 0;',
      '  const fieldLabel = () => props.accessibilityLabel?.trim() || props.placeholder?.trim() || "Search";',
      '  effect(() => {',
      '    if (!focused() || !showClear()) return;',
      '    const off = keymap.bind("escape", () => clearFromEscape(), { when: "always", overFocused: true, forFocus: true });',
      '    return () => { off(); };',
      '  });',
      '  return <Input icon="search" role={props.role ?? "search"} accessibilityLabel={fieldLabel()} accessibilityState={isLoading() ? { busy: true } : undefined} trailing={<If when={hasTrailing()}><View><If when={isLoading()}><Spinner accessibilityLabel={props.labels?.loading ?? "Searching"} /></If><If when={showClear()}><IconButton icon="x" accessibilityLabel={props.labels?.clear ?? "Clear search"} onPress={clear} /></If></View></If>} />;',
      '}',
    ].join("\n"),
    hud: [
      'export const AudioLevel = { rms() {}, level() {}, normalize() {}, smooth() {}, envelope() {}, staticLevel() {}, bars() {} };',
      '/** The reduced-motion accessor */',
      'function lessMotion() { return false; }',
      'export function Waveform() { const frameWidth = () => 94; const frameHeight = () => 28; const style = { width: frameWidth(), height: frameHeight() }; const live = () => !lessMotion(); const frozen = still(); smoothed = AudioLevel.normalize(0, 0, 1); effect(() => { if (!live()) return; frame = requestAnimationFrame(step); return () => cancelAnimationFrame(frame); }); cx.globalAlpha = WAVEFORM_BAR_ALPHA; return [style, frozen]; }',
      '// ---------------------------------------------------------------------------',
      '// LiveTranscript',
      'export function LiveTranscript() { return { accessibilityLiveRegion={props.ariaLive ?? "polite"} numberOfLines={isExpanded() ? 0 : maxLines()} onLayout={(event) => fullHeight.set(event.bounds.size.height)} }; }',
      '// ---------------------------------------------------------------------------',
      '// InlineConfirm',
      'const CONFIRM_BAR_ALPHA = 1;',
      'const barInk = () => toneInk("warning");',
      'const FORBIDDEN_CONFIRM_KEYS = new Set(["enter", "return", "numpadenter", "space", "spacebar", "escape", "esc", "tab"]);',
      'export function isForbiddenConfirmKey(confirmKey) {',
      '  if (!confirmKey) return true;',
      '  const raw = String(confirmKey).trim().toLowerCase();',
      '  const plain = raw.split("+").pop() ?? raw;',
      '  return FORBIDDEN_CONFIRM_KEYS.has(raw) || FORBIDDEN_CONFIRM_KEYS.has(plain);',
      '}',
      'function confirmKeystroke(confirmKey) {',
      '  if (isForbiddenConfirmKey(confirmKey)) return null;',
      '  const raw = String(confirmKey).trim().toLowerCase();',
      '  if (!/^[a-z0-9+_-]+$/.test(raw)) return null;',
      '  return raw;',
      '}',
      'export function InlineConfirm() {',
      '  const track = () => ({ backgroundColor: `color-mix(in oklab, ${barInk()} 15%, transparent)` });',
      '  const fill = () => ({ backgroundColor: barInk(),\n    opacity: CONFIRM_BAR_ALPHA, });',
      '  let initialFocusApplied = false;',
      '  let cardFocused = false;',
      '  const focus = () => (props.initialFocus === "confirm" ? "confirm" : "deny");',
      '  const finish = (outcome) => { if (finished !== null) return; finished = outcome; };',
      '  timer = setInterval(() => { if (finished !== null) { stopTimer(); return; } finish("timeout"); }, 100);',
      '  effect(() => { const key = confirmKeystroke(props.confirmKey); if (key) off.push(keymap.bind(key, () => finish("confirm"))); return () => off.forEach((stop) => stop()); });',
      '  return <View role="alertdialog" onFocusIn={() => { cardFocused = true; }} onFocusOut={() => { cardFocused = false; }} disabled={resolved() !== null} disabled={resolved() !== null} />;',
      '}',
      '// ---------------------------------------------------------------------------',
      '// RingMeter',
      'export const RING_METER_TICKS = 60;',
      'export const RING_METER_SIZES = [96, 196] as const;',
      'export const RING_METER_MARK_ALPHA = 1;',
      'export function ringMeterTicks(opts) { const amplitudes = AudioLevel.bars(state, { count, level, t, still }); const angle = -Math.PI / 2 + (Math.PI * 2 * index) / count; const tick = { angle: -Math.PI / 2 + (Math.PI * 2 * index) / count }; return [amplitudes, angle, tick]; }',
      '/** The voice states that animate a RingMeter */',
      'export function RingMeter() { const frameSize = () => 96; const style = { width: frameSize(), height: frameSize() }; const live = () => !lessMotion(); const frozen = still(); const level = AudioLevel.bars; const still = frozen; smoothed = AudioLevel.normalize(0, 0, 1); effect(() => { if (!live()) return; frame = requestAnimationFrame(step); return () => cancelAnimationFrame(frame); }); const draw = () => { cx.globalAlpha = RING_METER_MARK_ALPHA; cx.strokeStyle = token("signal-line"); cx.fillStyle = token("signal-soft"); const ticks = ringMeterTicks({ count: tickCount(), progress: progress(), state, level, t, still: frozen }); return ticks; }; return <View role="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent(), text: valueText() }} style={style} />; }',
    ].join("\n"),
  };
  const cases = [
    ["valid contract fixture", contractProblems(good).length, 0],
    ["progress scale missing", contractProblems({ ...good, controls: good.controls.replace("scale: [ratio(), 1]", "") }).length > 0, true],
    ["progress track does not clip", contractProblems({ ...good, controls: good.controls.replace('overflow: "hidden"', 'overflow: "visible"') }).length > 0, true],
    ["progress helper unwired", contractProblems({ ...good, controls: good.controls.replace("progressIndicatorStyle();", "{};") }).length > 0, true],
    ["toast leftCenter bug", contractProblems({ ...good, overlays: 'function placementAlignment() { const align = placement.endsWith("Left"); }\nexport function ToastViewport(props) { const placement = () => props.placement ?? "bottomRight"; return null; }\nexport const ToastStack = ToastViewport;' }).length > 0, true],
    ["toast placement snapshot", contractProblems({ ...good, overlays: good.overlays.replace("const placement = () => props.placement ?? \"bottomRight\";", "const placement = props.placement ?? \"bottomRight\";") }).length > 0, true],
    ["fluid asymmetric padding", contractProblems({ ...good, motionExtras: good.motionExtras.replace("paddingBottom: 3", "paddingBottom: 5") }).length > 0, true],
    ["datatable header missing colour", contractProblems({ ...good, collections: 'styles={{ headerCell: { paddingHorizontal: 12 } }}' }).length > 0, true],
    ["select arrow bug", contractProblems({ ...good, base: good.base.replace('name="chevron-down"', 'name="arrow-down"') }).length > 0, true],
    ["combobox chevron arrow bug", contractProblems({ ...good, base: good.base.replace('<View><Icon name="chevron-down" /></View>', '<View><Icon name="arrow-down" /></View>') }).length > 0, true],
    ["combobox chevron missing", contractProblems({ ...good, base: good.base.replace('<View><Icon name="chevron-down" /></View>', '<View />') }).length > 0, true],
    ["dialog off-center", contractProblems({ ...good, overlays: good.overlays.replaceAll(', margin: "auto"', "") }).length > 0, true],
    ["dialog css motion", contractProblems({ ...good, overlays: good.overlays.replace('style={[{ ...popover(), margin: "auto" }]}', 'style={[{ ...popover(), ...popupMotion(), margin: "auto" }]}') }).length > 0, true],
    ["sheet css motion", contractProblems({ ...good, overlays: good.overlays.replace("return <View testID={props.testID ? `${props.testID}-panel` : undefined} style={{ ...popover(), padding: 0, gap: 0,", "return <View testID={props.testID ? `${props.testID}-panel` : undefined} style={{ ...popover(), ...popupMotion(), padding: 0, gap: 0,") }).length > 0, true],
    ["sheet in-tree popup layer reverted", contractProblems({ ...good, overlays: good.overlays.replace("<BaseDialog", "<BaseSheet").replace("</BaseDialog>", "</BaseSheet>").replace("import { CloseButton", "import { Sheet as BaseSheet, CloseButton") }).length > 0, true],
    ["sheet missing native dialog", contractProblems({ ...good, overlays: good.overlays.replace("<BaseDialog", "<View").replace("</BaseDialog>", "</View>") }).length > 0, true],
    ["sheet pane drops popover surface", contractProblems({ ...good, overlays: good.overlays.replace("style={{ ...popover(), padding: 0, gap: 0,", "style={{ ...popupSurface(), padding: 0, gap: 0,") }).length > 0, true],
    ["sheet missing window inset", contractProblems({ ...good, overlays: good.overlays.replace("sheetWindowInset({", "noInset({") }).length > 0, true],
    ["sheet missing titleBar height read", contractProblems({ ...good, overlays: good.overlays.replace("titleBar().height", "0") }).length > 0, true],
    ["sheet layer intercepts backdrop presses", contractProblems({ ...good, overlays: good.overlays.replace('pointerEvents: "box-none"', 'pointerEvents: "auto"') }).length > 0, true],
    ["sheet dialog animation missing", contractProblems({ ...good, overlays: good.overlays.replace('animation={fullscreen() || side() === "bottom" ? "slide" : "fade"}', "") }).length > 0, true],
    ["sheet animation side branch wrong", contractProblems({ ...good, overlays: good.overlays.replace('"slide" : "fade"', '"fade" : "slide"') }).length > 0, true],
    ["sheet top panel animation slide regression", contractProblems({ ...good, overlays: good.overlays.replace('animation={fullscreen() || side() === "bottom" ? "slide" : "fade"}', 'animation={fullscreen() || !horizontal() ? "slide" : "fade"}') }).length > 0, true],
    ["sheet side panels skip title-bar band", contractProblems({ ...good, overlays: good.overlays.replace('const topEdge = () => props.fullscreen() || props.side !== "bottom";', 'const topEdge = () => props.fullscreen() || props.side === "top";') }).length > 0, true],
    ["sheet topEdge param hardcoded false", contractProblems({ ...good, overlays: good.overlays.replace("topEdge: topEdge(),", "topEdge: false,") }).length > 0, true],
    ["sheet desktop band on web regression", contractProblems({ ...good, overlays: good.overlays.replace('const desktopChrome = platform.desktop && platform.os !== "web" && platform.idiom !== "terminal";', "const desktopChrome = platform.desktop;") }).length > 0, true],
    ["sheet desktop flag missing web/terminal exclusion", contractProblems({ ...good, overlays: good.overlays.replace("desktop: desktopChrome,", "desktop: platform.desktop,").replace("titleBarHeight: desktopChrome ? titleBar().height : 0,", "titleBarHeight: platform.desktop ? titleBar().height : 0,") }).length > 0, true],
    ["sheet topEdge padding routing dropped", contractProblems({ ...good, overlays: good.overlays.replace("...(topEdge() ? { paddingTop: 20 + topInset() } : {}),", "") }).length > 0, true],
    ["sheet controlled open not authoritative", contractProblems({ ...good, overlays: good.overlays.replace("const isOpen = () => props.open ?? openState();", "const isOpen = () => openState();") }).length > 0, true],
    ["sheet missing backdrop test id", contractProblems({ ...good, overlays: good.overlays.replace('backdropTestID={props.testID ? `${props.testID}-backdrop` : undefined}', "") }).length > 0, true],
    ["sheet close control drops onOpenChange(false)", contractProblems({ ...good, overlays: good.overlays.replace("\n    props.onOpenChange?.(false);", "\n") }).length > 0, true],
    ["sheet close control does not close uncontrolled sheet", contractProblems({ ...good, overlays: good.overlays.replace("if (props.open === undefined) openState.set(false);", "") }).length > 0, true],
    ["sheet onOpenChange not wired", contractProblems({ ...good, overlays: good.overlays.replace("openState.set(event.open);", "openState.set(true);").replace("props.onOpenChange?.(event.open);", "") }).length > 0, true],
    ["sheet open prop missing", contractProblems({ ...good, overlays: good.overlays.replace("open={isOpen()}", "") }).length > 0, true],
    ["sheet SheetProps prop dropped", contractProblems({ ...good, overlays: good.overlays.replace("  onOpenChange?: (open: boolean) => void;\n", "") }).length > 0, true],
    ["sheet SheetProps fullscreen dropped", contractProblems({ ...good, overlays: good.overlays.replace("  fullscreen?: boolean;\n", "") }).length > 0, true],
    ["window inset side panel clears band", contractProblems({ ...good, windowSource: good.windowSource.replace("if (!opts.topEdge) return { top: 0 };", "") }).length > 0, true],
    ["window inset ignores desktop band", contractProblems({ ...good, windowSource: good.windowSource.replace("opts.desktop ? windowBarHeight(true, native, 0) : 0", "native") }).length > 0, true],
    ["window inset adds band off desktops", contractProblems({ ...good, windowSource: good.windowSource.replace("opts.desktop ? windowBarHeight(true, native, 0) : 0", "windowBarHeight(true, native, 0)") }).length > 0, true],
    ["window inset drops safe top", contractProblems({ ...good, windowSource: good.windowSource.replace("return { top: desktopBand + safe };", "return { top: desktopBand };") }).length > 0, true],
    ["window inset non-finite titleBar not guarded", contractProblems({ ...good, windowSource: good.windowSource.replace("const native = Number.isFinite(opts.titleBarHeight) ? opts.titleBarHeight : 0;", "const native = opts.titleBarHeight;") }).length > 0, true],
    ["window inset non-finite safe top not guarded", contractProblems({ ...good, windowSource: good.windowSource.replace("const safe = Number.isFinite(opts.safeTop) ? Math.max(0, opts.safeTop) : 0;", "const safe = opts.safeTop;") }).length > 0, true],
    ["menu row button border", contractProblems({ ...good, overlays: good.overlays.replace("return <MenuSeparator />;", "return <View style={{ borderTopWidth: 1 }} />;") }).length > 0, true],
    ["border beam dashed", contractProblems({ ...good, effects: good.effects.replace("createConicGradient(0, 0, 0)", "setLineDash([4, 4])") }).length > 0, true],
    ["border beam alpha ignored", contractProblems({ ...good, effects: good.effects.replace("color.slice(0, 7)", "color") }).length > 0, true],
    ["blur double delay", contractProblems({ ...good, effects: good.effects.replace('verticalAlign: "baseline"', "transitionDelay: 10") }).length > 0, true],
    ["spotlight snaps", contractProblems({ ...good, effects: good.effects.replace("Math.hypot(1, 2)", "Math.abs(1)") }).length > 0, true],
    ["hud audio helper missing", contractProblems({ ...good, hud: good.hud.replace("bars() {}", "") }).length > 0, true],
    ["hud waveform no reduced motion", contractProblems({ ...good, hud: good.hud.replace("const live = () => !lessMotion();", "const live = () => true;") }).length > 0, true],
    ["hud waveform no rAF cleanup", contractProblems({ ...good, hud: good.hud.replace("cancelAnimationFrame(frame)", "0") }).length > 0, true],
    ["hud transcript no live region", contractProblems({ ...good, hud: good.hud.replace("accessibilityLiveRegion=", "ariaHidden=") }).length > 0, true],
    ["hud transcript timer", contractProblems({ ...good, hud: good.hud.replace("export function LiveTranscript() {", "export function LiveTranscript() { setInterval(() => {}, 100);") }).length > 0, true],
    ["hud confirm not alertdialog", contractProblems({ ...good, hud: good.hud.replace('role="alertdialog"', 'role="dialog"') }).length > 0, true],
    ["hud confirm initial focus confirm", contractProblems({ ...good, hud: good.hud.replace('props.initialFocus === "confirm" ? "confirm" : "deny"', '"confirm"') }).length > 0, true],
    ["hud confirm allows enter key", contractProblems({ ...good, hud: good.hud.replace('"enter", ', "") }).length > 0, true],
    ["hud confirm global enter bind", contractProblems({ ...good, hud: good.hud.replace('keymap.bind(key,', 'keymap.bind("enter",') }).length > 0, true],
    ["hud confirm two clocks", contractProblems({ ...good, hud: good.hud.replace("timer = setInterval(", "timer = setInterval(() => {}, 1); other = setInterval(") }).length > 0, true],
    ["hud confirm no timeout", contractProblems({ ...good, hud: good.hud.replace('finish("timeout")', 'finish("deny")') }).length > 0, true],
    ["hud confirm not idempotent", contractProblems({ ...good, hud: good.hud.replace("if (finished !== null) return;", "") }).length > 0, true],
    ["hud confirm buttons stay enabled", contractProblems({ ...good, hud: good.hud.replace(/disabled=\{resolved\(\) !== null\}/g, "") }).length > 0, true],
    ["hud confirm gates timer on reduced motion", contractProblems({ ...good, hud: good.hud.replace("  timer = setInterval(", "  if (reduceMotion()) return;\n  timer = setInterval(") }).length > 0, true],
    ["hud confirm allows escape key", contractProblems({ ...good, hud: good.hud.replace('"escape", ', "") }).length > 0, true],
    ["hud confirm allows tab key", contractProblems({ ...good, hud: good.hud.replace('"tab"', '""') }).length > 0, true],
    ["hud confirm bind site bypasses confirmKeystroke", contractProblems({ ...good, hud: good.hud.replace("confirmKeystroke(props.confirmKey)", "props.confirmKey") }).length > 0, true],
    ["hud confirm helper space bypass fails", contractProblems({ ...good, hud: good.hud.replace("function confirmKeystroke(confirmKey) {", 'function confirmKeystroke(confirmKey) {\n  if (confirmKey === "space") return confirmKey;') }).length > 0, true],
    ["hud confirm helper space regex bypass fails", contractProblems({ ...good, hud: good.hud.replace("if (isForbiddenConfirmKey(confirmKey)) return null;", 'if (/space/i.test(String(confirmKey))) return String(confirmKey);\n  if (isForbiddenConfirmKey(confirmKey)) return null;') }).length > 0, true],
    ["hud confirm helper unvalidated return fails", contractProblems({ ...good, hud: good.hud.replace("return raw;", "return confirmKey;") }).length > 0, true],
    ["hud confirm forbidden helper space bypass fails", contractProblems({ ...good, hud: good.hud.replace("if (!confirmKey) return true;", 'if (confirmKey === "space") return false;\n  if (!confirmKey) return true;') }).length > 0, true],
    ["hud confirm enter ternary before confirmKeystroke", contractProblems({ ...good, hud: good.hud.replace("const key = confirmKeystroke(props.confirmKey);", 'const key = props.confirmKey === "enter" ? "enter" : confirmKeystroke(props.confirmKey);') }).length > 0, true],
    ["hud confirm enter nullish fallback after confirmKeystroke", contractProblems({ ...good, hud: good.hud.replace("const key = confirmKeystroke(props.confirmKey);", 'const key = confirmKeystroke(props.confirmKey) ?? (props.confirmKey === "enter" ? "enter" : null);') }).length > 0, true],
    ["hud confirm extra literal enter bind", contractProblems({ ...good, hud: good.hud.replace('  return <View role="alertdialog"', '  off.push(keymap.bind("enter", () => finish("confirm")));\n  return <View role="alertdialog"') }).length > 0, true],
    ["hud confirm dynamic key expression bind", contractProblems({ ...good, hud: good.hud.replace("keymap.bind(key,", 'keymap.bind("en" + "ter",') }).length > 0, true],
    ["hud confirm no focus tracking", contractProblems({ ...good, hud: good.hud.replace(' onFocusOut={() => { cardFocused = false; }}', "") }).length > 0, true],
    ["hud confirm no initial focus guard", contractProblems({ ...good, hud: good.hud.replace("let initialFocusApplied = false;", "") }).length > 0, true],
    ["hud waveform value-scaled alpha fails", contractProblems({ ...good, hud: good.hud.replace("cx.globalAlpha = WAVEFORM_BAR_ALPHA;", "cx.globalAlpha = clamp(0.5 + value * 0.46, 0, 1);") }).length > 0, true],
    ["hud waveform no smoothed reset", contractProblems({ ...good, hud: good.hud.replace("smoothed = AudioLevel.normalize(0, 0, 1);", "") }).length > 0, true],
    ["hud waveform width captured once fails", contractProblems({ ...good, hud: good.hud.replace("const frameWidth = () => 94;", "const frameWidth = 94;") }).length > 0, true],
    ["hud waveform style reads constants fails", contractProblems({ ...good, hud: good.hud.replace("width: frameWidth(), height: frameHeight()", "width: frameWidth, height: frameHeight") }).length > 0, true],
    ["hud ring meter tick default changed fails", contractProblems({ ...good, hud: good.hud.replace("export const RING_METER_TICKS = 60;", "export const RING_METER_TICKS = 32;") }).length > 0, true],
    ["hud ring meter sizes changed fail", contractProblems({ ...good, hud: good.hud.replace("export const RING_METER_SIZES = [96, 196] as const;", "export const RING_METER_SIZES = [96, 256] as const;") }).length > 0, true],
    ["hud ring meter mark alpha changed fails", contractProblems({ ...good, hud: good.hud.replace("export const RING_METER_MARK_ALPHA = 1;", "export const RING_METER_MARK_ALPHA = 0.6;") }).length > 0, true],
    ["hud ring meter draw alpha bypass fails", contractProblems({ ...good, hud: good.hud.replace("cx.globalAlpha = RING_METER_MARK_ALPHA;", "cx.globalAlpha = 0.5;") }).length > 0, true],
    ["hud ring meter no static freeze fails", contractProblems({ ...good, hud: good.hud.replace("const frozen = still();", "const frozen = false;") }).length > 0, true],
    ["hud ring meter no reduced motion fails", contractProblems({ ...good, hud: good.hud.replace("const live = () => !lessMotion();", "const live = () => true;") }).length > 0, true],
    ["hud ring meter no rAF cleanup fails", contractProblems({ ...good, hud: good.hud.replace("cancelAnimationFrame(frame)", "0") }).length > 0, true],
    ["hud ring meter no rAF fails", contractProblems({ ...good, hud: good.hud.replace("frame = requestAnimationFrame(step);", "frame = 0;") }).length > 0, true],
    ["hud ring meter no smoothed reset fails", contractProblems({ ...good, hud: good.hud.replace("smoothed = AudioLevel.normalize(0, 0, 1);", "") }).length > 0, true],
    ["hud ring meter second tick source fails", contractProblems({ ...good, hud: good.hud.replace("ringMeterTicks({ count: tickCount(), progress: progress(), state, level, t, still: frozen })", "ringMeterTicks({ count, progress, state, level, t, still: frozen })") }).length > 0, true],
    ["hud ring meter not progressbar fails", contractProblems({ ...good, hud: good.hud.replace('role="progressbar"', 'role="image"') }).length > 0, true],
    ["hud ring meter value missing fails", contractProblems({ ...good, hud: good.hud.replace("accessibilityValue={{ min: 0, max: 100, now: percent(), text: valueText() }}", "") }).length > 0, true],
    ["hud ring meter size captured once fails", contractProblems({ ...good, hud: good.hud.replace("const frameSize = () => 96;", "const frameSize = 96;") }).length > 0, true],
    ["hud ring meter style reads constants fails", contractProblems({ ...good, hud: good.hud.replace("width: frameSize(), height: frameSize()", "width: frameSize, height: frameSize") }).length > 0, true],
    ["hud ring meter pending track token reverted fails", contractProblems({ ...good, hud: good.hud.replace('token("signal-line")', 'token("signal")') }).length > 0, true],
    ["hud ring meter core well token reverted fails", contractProblems({ ...good, hud: good.hud.replace('token("signal-soft")', 'token("secondary")') }).length > 0, true],
    ["hud ring ticks amplitudes not from AudioLevel fails", contractProblems({ ...good, hud: good.hud.replace("AudioLevel.bars(state, { count, level, t, still })", "Array.from({ length: count }, () => level)") }).length > 0, true],
    ["hud ring ticks wrong origin fails", contractProblems({ ...good, hud: good.hud.replace("const tick = { angle: -Math.PI / 2 + (Math.PI * 2 * index) / count };", "const tick = { angle: (Math.PI * 2 * index) / count };") }).length > 0, true],
    ["hud ring ticks timer fails", contractProblems({ ...good, hud: good.hud.replace("const angle = -Math.PI / 2", "const timer = setInterval(() => {}, 1); const angle = -Math.PI / 2") }).length > 0, true],
    ["HUD shadow wider than margin fails", contractProblems({ ...good, materials: good.materials.replace("{ x: 0, y: 2, blur: 10, spread: -5 }", "{ x: 0, y: 4, blur: 16, spread: -4 }") }).length > 0, true],
    ["HUD old half-blur shade layer fails 3σ gate", contractProblems({ ...good, materials: good.materials.replace("{ x: 0, y: 2, blur: 10, spread: -5 }", "{ x: 0, y: 4, blur: 16, spread: -4 }") }).length > 0, true],
    ["HUD shadow extent above margin fails", contractProblems({ ...good, materials: good.materials.replace("HUD_SHADOW_EXTENT = 12", "HUD_SHADOW_EXTENT = 14") }).length > 0, true],
    ["HUD shadow reach formula wrong fails", contractProblems({ ...good, materials: good.materials.replace("1.5 * layer.blur + layer.spread + Math.abs(layer.x)", "1.5 * layer.blur - layer.spread + Math.abs(layer.x)").replace("1.5 * layer.blur + layer.spread + Math.abs(layer.y)", "1.5 * layer.blur - layer.spread + Math.abs(layer.y)") }).length > 0, true],
    ["HUD shadow old blur/2 formula fails", contractProblems({ ...good, materials: good.materials.replace(/1\.5 \* layer\.blur/g, "layer.blur / 2") }).length > 0, true],
    ["hud confirm bar raw status ink fails", contractProblems({ ...good, hud: good.hud.replace('const barInk = () => toneInk("warning");', 'const barInk = () => token("status-interrupted");') }).length > 0, true],
    ["hud confirm bar opacity 0.9 fails", contractProblems({ ...good, hud: good.hud.replace("opacity: CONFIRM_BAR_ALPHA,", "opacity: 0.9,") }).length > 0, true],
    ["hud confirm bar missing alpha fails", contractProblems({ ...good, hud: good.hud.replace("const CONFIRM_BAR_ALPHA = 1;", "") }).length > 0, true],
    ["window caption view not a windowControl fails", contractProblems({ ...good, shellCore: good.shellCore.replace("desktop={{ windowControl: props.control }}", "") }).length > 0, true],
    ["window caption own press handler fails", contractProblems({ ...good, shellCore: good.shellCore.replace("desktop={{ windowControl: props.control }}", "desktop={{ windowControl: props.control }} onPress={() => {}}") }).length > 0, true],
    ["window caption wrong order fails", contractProblems({ ...good, shellCore: good.shellCore.replace('<CaptionButton control="minimize" /><CaptionButton control="maximize" icon={maximized() ? "copy" : "square"} /><CaptionButton control="close" />', '<CaptionButton control="close" /><CaptionButton control="minimize" /><CaptionButton control="maximize" icon={maximized() ? "copy" : "square"} />') }).length > 0, true],
    ["window caption no restore glyph fails", contractProblems({ ...good, shellCore: good.shellCore.replace('icon={maximized() ? "copy" : "square"}', 'icon="square"') }).length > 0, true],
    ["window caption close hover raw token fails", contractProblems({ ...good, shellCore: good.shellCore.replace('token("destructive")', 'token("status-interrupted")') }).length > 0, true],
    ["window caption decision ignores native room fails", contractProblems({ ...good, windowSource: good.windowSource.replace("nativeRight <= 0", "true") }).length > 0, true],
    ["window caption decision ignores full screen fails", contractProblems({ ...good, windowSource: good.windowSource.replace("&& !opts.fullScreen", "") }).length > 0, true],
    ["window caption decision non-Windows fails", contractProblems({ ...good, windowSource: good.windowSource.replace('opts.os === "windows"', "true") }).length > 0, true],
    ["window caption width not 46 fails", contractProblems({ ...good, windowSource: good.windowSource.replace("WINDOW_CAPTION_BUTTON = 46", "WINDOW_CAPTION_BUTTON = 40") }).length > 0, true],
    ["window caption decision wrong reserve fails", contractProblems({ ...good, windowSource: good.windowSource.replace("right: shown ? WINDOW_CAPTION_WIDTH : nativeRight", "right: nativeRight") }).length > 0, true],
    ["app main window without Window wrapper fails", contractProblems({ ...good, appSource: good.appSource.replace(/<Window[^>]*>/, "").replace("</Window>", "") }).length > 0, true],
    ["app main window without Mica override fails", contractProblems({ ...good, appSource: good.appSource.replace('transparent={windowsMica ? false : undefined}', "").replace('backdrop={windowsMica ? "window" : undefined}', "") }).length > 0, true],
    ["app main window without Windows gate fails", contractProblems({ ...good, appSource: good.appSource.replace('platform.desktop && platform.os === "windows" && platform.idiom !== "terminal"', "false") }).length > 0, true],
    ["nsh.json without windows grant fails", contractProblems({ ...good, nshConfig: JSON.stringify({ capabilities: { application: true }, application: { quitMode: "lastWindowClosed" } }) }).length > 0, true],
    ["nsh.json without application grant fails", contractProblems({ ...good, nshConfig: JSON.stringify({ capabilities: { windows: true }, application: { quitMode: "lastWindowClosed" } }) }).length > 0, true],
    ["nsh.json without lastWindowClosed quit mode fails", contractProblems({ ...good, nshConfig: JSON.stringify({ capabilities: { windows: true, application: true } }) }).length > 0, true],
    ["window caption close glyph rest primary-foreground fails", contractProblems({ ...good, shellCore: good.shellCore.replace('const glyph = () => (close && over() ? token("primary-foreground") : token("foreground"));', 'const glyph = () => (close ? token("primary-foreground") : token("foreground"));') }).length > 0, true],
    ["window caption close glyph no hover tracking fails", contractProblems({ ...good, shellCore: good.shellCore.replace(' onMouseEnter={() => over.set(true)} onMouseLeave={() => over.set(false)}', "") }).length > 0, true],
    ["micaWindow drops the nativeGlass gate fails", contractProblems({ ...good, shellCore: good.shellCore.replace("return nativeGlass && os === \"windows\"", "return os === \"windows\"") }).length > 0, true],
    ["micaWindow drops the OS gate fails", contractProblems({ ...good, shellCore: good.shellCore.replace("nativeGlass && os === \"windows\"", "nativeGlass") }).length > 0, true],
    ["micaWindow defaults to window instead of blur fails", contractProblems({ ...good, shellCore: good.shellCore.replace('(windowBackdrop ?? "blur") === "window"', 'windowBackdrop !== "blur"') }).length > 0, true],
    ["micaChrome bypasses micaWindow fails", contractProblems({ ...good, shellCore: good.shellCore.replace("floating && micaWindow(nativeGlass, windowBackdrop)", "floating") }).length > 0, true],
    ["chromeWindowsBlur always blurs on the Mica path fails", contractProblems({ ...good, shellCore: good.shellCore.replace("mica ? undefined : { backdrop: { material: \"blur\" } }", "{ backdrop: { material: \"blur\" } }") }).length > 0, true],
    ["AppShell hard-coded Windows blur fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace("windows={chromeWindowsBlur(mica())}", 'windows={{ backdrop: { material: "blur" } }}') } }).length > 0, true],
    ["NativeShell ignores the Mica decision fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace("micaWindow(nativeGlass, props.windowBackdrop)", "false") } }).length > 0, true],
    ["UnifiedShell drops the Mica wash fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace("floatingWindowChrome()", "{}") } }).length > 0, true],
    ["AppShell single-brace ternary Windows blur fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace("windows={chromeWindowsBlur(mica())}", 'windows={floating() ? undefined : { backdrop: { material: "blur" } }}') } }).length > 0, true],
    ["NativeShell single-brace ternary Windows blur fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace("windows={chromeWindowsBlur(mica())}", 'windows={floating() ? undefined : { backdrop: { material: "blur" } }}') } }).length > 0, true],
    ["UnifiedShell single-brace ternary Windows blur fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace("windows={chromeWindowsBlur(mica())}", 'windows={floating() ? undefined : { backdrop: { material: "blur" } }}') } }).length > 0, true],
    ["shell-core single-brace ternary Windows blur fails", contractProblems({ ...good, shellCore: good.shellCore + '\nconst leak = <View windows={floating() ? undefined : { backdrop: { material: "blur" } }} />;' }).length > 0, true],
    // Non-confounded: the required chromeWindowsBlur(mica()) route stays in
    // place, so only the literal rule can fire.
    ["AppShell extra literal Windows blur with route intact fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell + '\nconst leak = <View windows={floating() ? undefined : { backdrop: { material: "blur" } }} />;' } }).length > 0, true],
    ["NativeShell extra literal Windows blur with route intact fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell + '\nconst leak = <View windows={floating() ? undefined : { backdrop: { material: "blur" } }} />;' } }).length > 0, true],
    ["UnifiedShell extra literal Windows blur with route intact fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell + '\nconst leak = <View windows={floating() ? undefined : { backdrop: { material: "blur" } }} />;' } }).length > 0, true],
    // Shape variants: trailing comma, multiline, extra prop, `as const`, single quotes.
    ["AppShell trailing-comma Windows blur fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell + '\nconst leak = <View windows={floating() ? undefined : { backdrop: { material: "blur", } }} />;' } }).length > 0, true],
    ["NativeShell multiline Windows blur fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell + '\nconst leak = <View windows={floating() ? undefined : { backdrop: {\n  material: "blur",\n} }} />;' } }).length > 0, true],
    ["UnifiedShell extra-prop Windows blur fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell + '\nconst leak = <View windows={floating() ? undefined : { backdrop: { material: "blur", blending: "behindWindow" } }} />;' } }).length > 0, true],
    ["shell-core trailing-comma as-const Windows blur fails", contractProblems({ ...good, shellCore: good.shellCore + '\nconst leak = <View windows={floating() ? undefined : { backdrop: { material: "blur" as const, } }} />;' }).length > 0, true],
    ["AppShell single-quote Windows blur fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell + "\nconst leak = <View windows={floating() ? undefined : { backdrop: { material: 'blur' } }} />;" } }).length > 0, true],
    // A one-line chromeWindowsBlur reformat must not make the exemption run to
    // the end of shell-core (the old `\n}\n` terminator overran here).
    ["shell-core one-line chromeWindowsBlur still scans later code fails", contractProblems({ ...good, shellCore: good.shellCore.replace(/export function chromeWindowsBlur[\s\S]*?\n\}/, 'export function chromeWindowsBlur(mica: boolean): { backdrop: { material: "blur" } } | undefined { return mica ? undefined : { backdrop: { material: "blur" } }; }') + '\nconst leak = <View windows={floating() ? undefined : { backdrop: { material: "blur" } }} />;' }).length > 0, true],
    // A literal inside chromeWindowsBlur's own definition stays exempt (the
    // `good` fixture already proves the multi-line form); the one-line
    // reformat is clean too and only the leaked literal below it fires.
    ["shell-core one-line chromeWindowsBlur stays exempt", contractProblems({ ...good, shellCore: good.shellCore.replace(/export function chromeWindowsBlur[\s\S]*?\n\}/, 'export function chromeWindowsBlur(mica: boolean): { backdrop: { material: "blur" } } | undefined { return mica ? undefined : { backdrop: { material: "blur" } }; }') }).length > 0, false],
    ["consumer Item missing role button fails", contractProblems({ ...good, consumer: good.consumer.replace('role="button"', 'role="listitem"') }).length > 0, true],
    ["consumer Item missing corners(control) fails", contractProblems({ ...good, consumer: good.consumer.replace("...corners(R.control)", "") }).length > 0, true],
    ["consumer Item wrong disabled fade fails", contractProblems({ ...good, consumer: good.consumer.replace("opacity: isDisabled() ? 0.55 : 1", "opacity: isDisabled() ? 0.4 : 1") }).length > 0, true],
    ["consumer Listbox missing listbox role fails", contractProblems({ ...good, consumer: good.consumer.replace('role="listbox"', 'role="list"') }).length > 0, true],
    ["consumer Listbox missing option role fails", contractProblems({ ...good, consumer: good.consumer.replace('role="option"', "") }).length > 0, true],
    ["consumer Listbox missing arrow binding fails", contractProblems({ ...good, consumer: good.consumer.replace('keymap.bind("down"', 'keymap.bindUp("down"') }).length > 0, true],
    ["consumer Listbox missing space binding fails", contractProblems({ ...good, consumer: good.consumer.replace('keymap.bind("space"', 'keymap.bindSpace("space"') }).length > 0, true],
    ["consumer Listbox missing forFocus fails", contractProblems({ ...good, consumer: good.consumer.replace(/forFocus: true/g, "") }).length > 0, true],
    ["consumer Listbox ignores disabled options fails", contractProblems({ ...good, consumer: good.consumer.replace("enabledItems()", "props.items") }).length > 0, true],
    ["consumer Listbox missing selected pane fails", contractProblems({ ...good, consumer: good.consumer.replace("selected()", "{}") }).length > 0, true],
    ["consumer Status not using Dot fails", contractProblems({ ...good, consumer: good.consumer.replace('<Dot tone={tone()} />', '<View />') }).length > 0, true],
    ["consumer Status missing live region fails", contractProblems({ ...good, consumer: good.consumer.replace('accessibilityLiveRegion={busy() ? "polite" : undefined}', "") }).length > 0, true],
    ["consumer Status animating fails", contractProblems({ ...good, consumer: good.consumer.replace("return <View role=\"status\"", "setInterval(() => {}, 10); return <View role=\"status\"") }).length > 0, true],
    ["consumer PasswordInput unmasked by default fails", contractProblems({ ...good, consumer: good.consumer.replace("masked={!revealed()}", "masked={false}") }).length > 0, true],
    ["consumer PasswordInput wrong icon fails", contractProblems({ ...good, consumer: good.consumer.replace('revealed() ? "eye-off" : "eye"', '"eye"') }).length > 0, true],
    ["consumer PasswordInput missing labels fails", contractProblems({ ...good, consumer: good.consumer.replace(/Show password|Hide password/g, "Reveal") }).length > 0, true],
    ["consumer PasswordInput not selected reports fails", contractProblems({ ...good, consumer: good.consumer.replace("selected={revealed()}", "") }).length > 0, true],
    ["consumer PasswordInput not on Input fails", contractProblems({ ...good, consumer: good.consumer.replace("<Input ", "<View ") }).length > 0, true],
    ["consumer PageHeader missing containerQuery fails", contractProblems({ ...good, consumer: good.consumer.replace("containerQuery()", "measure()") }).length > 0, true],
    ["consumer PageHeader wrong threshold fails", contractProblems({ ...good, consumer: good.consumer.replace("q.narrow(520)", "q.narrow(400)") }).length > 0, true],
    ["consumer PageHeader missing onLayout fails", contractProblems({ ...good, consumer: good.consumer.replace("onLayout={q.onLayout}", "") }).length > 0, true],
    ["consumer PageHeader missing header role fails", contractProblems({ ...good, consumer: good.consumer.replace('role="header"', "") }).length > 0, true],
    ["consumer SearchField missing Input fails", contractProblems({ ...good, consumer: good.consumer.replace("<Input icon=\"search\"", "<View icon=\"search\"") }).length > 0, true],
    ["consumer SearchField wrong default role fails", contractProblems({ ...good, consumer: good.consumer.replace('role={props.role ?? "search"}', 'role={props.role ?? "textbox"}') }).length > 0, true],
    ["consumer SearchField label fallback missing fails", contractProblems({ ...good, consumer: good.consumer.replace('accessibilityLabel={fieldLabel()}', 'accessibilityLabel={props.accessibilityLabel}') }).length > 0 && contractProblems({ ...good, consumer: good.consumer.replace('props.accessibilityLabel?.trim() || props.placeholder?.trim() || "Search"', 'props.accessibilityLabel ?? props.placeholder ?? "Search"') }).length > 0, true],
    ["consumer SearchField busy state missing fails", contractProblems({ ...good, consumer: good.consumer.replace("accessibilityState={isLoading() ? { busy: true } : undefined}", "") }).length > 0, true],
    ["consumer SearchField missing escape binding fails", contractProblems({ ...good, consumer: good.consumer.replace('keymap.bind("escape"', 'keymap.bindUp("escape"') }).length > 0, true],
    ["consumer SearchField escape missing forFocus fails", contractProblems({ ...good, consumer: good.consumer.replace("overFocused: true, forFocus: true", "overFocused: true") }).length > 0, true],
    ["consumer SearchField clear visibility lax fails", contractProblems({ ...good, consumer: good.consumer.replace("clearable() && !isDisabled() && query().length > 0", "query().length > 0") }).length > 0, true],
    ["consumer SearchField clear icon not x fails", contractProblems({ ...good, consumer: good.consumer.replace('icon="x"', 'icon="circle-x"') }).length > 0, true],
    ["consumer SearchField clear label default missing fails", contractProblems({ ...good, consumer: good.consumer.replace('?? "Clear search"', '?? "Clear"') }).length > 0, true],
    ["consumer SearchField spinner missing fails", contractProblems({ ...good, consumer: good.consumer.replace('<Spinner accessibilityLabel={props.labels?.loading ?? "Searching"} />', '<View />') }).length > 0, true],
    ["consumer SearchField literal hex fails", contractProblems({ ...good, consumer: good.consumer.replace('trailing={<If', 'style={{ backgroundColor: "#ffffff" }} trailing={<If') }).length > 0, true],
    ["consumer i18n import fails", contractProblems({ ...good, consumer: 'import { t } from "nsh/i18n";\n' + good.consumer }).length > 0, true],
    ["ai InputGroup default orientation changed fails", contractProblems({ ...good, ai: good.ai.replace('props.orientation ?? "stacked"', 'props.orientation ?? "inline"') }).length > 0, true],
    ["ai InputGroup inline frame changed fails", contractProblems({ ...good, ai: good.ai.replace("flexDirection: \"row\", alignItems: \"center\", gap: 8, height: 36, paddingHorizontal: 11", "flexDirection: \"row\", gap: 6, height: 32, paddingHorizontal: 8") }).length > 0, true],
    ["ai InputGroup context provider missing fails", contractProblems({ ...good, ai: good.ai.replace(/InputGroupContext\.Provider/g, "Fragment") }).length > 0, true],
    ["ai InputGroup stacked frame changed fails", contractProblems({ ...good, ai: good.ai.replace("padding: 8, gap: 7", "padding: 9, gap: 7") }).length > 0, true],
    ["ai InputSurface missing inline branch fails", contractProblems({ ...good, ai: good.ai.replace('inline() === "inline"', "false") }).length > 0, true],
    ["ai InputSurface inline size changed fails", contractProblems({ ...good, ai: good.ai.replace("height: 34, fontSize: 14", "height: 30, fontSize: 13.5") }).length > 0, true],
    ["ai InputGroupAddon no inline slot detection fails", contractProblems({ ...good, ai: good.ai.replace("inlineSlot()", "false") }).length > 0, true],
    ["ai InputGroupAddon shrinkable fails", contractProblems({ ...good, ai: good.ai.replace("flexShrink: 0", "flexShrink: 1") }).length > 0, true],
    ["ai InputGroupAddon block strip missing fails", contractProblems({ ...good, ai: good.ai.replace("minHeight: 26", "minHeight: 0") }).length > 0, true],
    ["overlays MenuSectionHeading raw ink fails", contractProblems({ ...good, overlays: good.overlays.replace('color: token("muted-foreground"), ...(props.style ?? {}) }}>{props.label}</Text></View>; }', 'color: token("foreground"), ...(props.style ?? {}) }}>{props.label}</Text></View>; }') }).length > 0, true],
    ["overlays MenuSectionHeading missing header role fails", contractProblems({ ...good, overlays: good.overlays.replace('return <View testID={props.testID} role="header" accessibilityLevel={3}', 'return <View testID={props.testID}') }).length > 0, true],
    ["overlays MenuSectionHeading wrong type scale fails", contractProblems({ ...good, overlays: good.overlays.replace("fontSize: 10.5, fontWeight", "fontSize: 12, fontWeight") }).length > 0, true],
    ["SmallWindow literal hex fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("export function SmallWindow(props) {", "export function SmallWindow(props) { const hex = \"#abcdef\";") }).length > 0, true],
    ["SmallWindow drops the macOS 26 gate fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("majorVersion(host.version) >= 26", "true") }).length > 0, true],
    ["SmallWindow Mica without windowBackdrop fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace('opts.windowBackdrop === "window" ? "windows-mica" : "windows-acrylic"', '"windows-mica"') }).length > 0, true],
    ["SmallWindow bottom keeps system controls fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace('controls: "app"', 'controls: "system"') }).length > 0, true],
    ["SmallWindow Acrylic path not popover fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace('backdrop: "popover", frame: "none"', 'backdrop: "none"') }).length > 0, true],
    ["SmallWindow Mica path transparent fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("transparent: false, backdrop: \"window\"", "transparent: true, backdrop: \"window\"") }).length > 0, true],
    ["SmallWindow hard-coded Windows blur fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("chromeWindowsBlur(false)", 'windows={{ backdrop: { material: "blur" } }}') }).length > 0, true],
    ["SmallWindow caption controls gated on the band fails", contractProblems({ ...good, smallWindow: good.smallWindow.split('<If when={band().captionControls}><View testID="small-window-controls-wrap" desktop={{ windowDrag: false }}><WindowCaptionControls /></View></If>').join("<WindowCaptionControls />") }).length > 0, true],
    ["SmallWindow hard-coded 80 reserve fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("Math.max(BAND_INSET, nativeLeft)", "80") }).length > 0, true],
    ["SmallWindow bottom draws captions fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("isBottom || !nativeGlass", "!nativeGlass") }).length > 0, true],
    ["SmallWindow face card not composed from materials fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("smallWindowFaceSurface(SMALL_WINDOW_FACE_INSET)", "R.floating") }).length > 0, true],
    ["SmallWindow materials frame surface missing fails", contractProblems({ ...good, materials: good.materials.replace("export const smallWindowFrameSurface", "export const moved") }).length > 0, true],
    ["SmallWindow materials frame surface not continuous fails", contractProblems({ ...good, materials: good.materials.replace("...corners(R.floating), boxShadow: `inset 0 1px 0 ${token(\"glass-rim\")}", "boxShadow: `inset 0 1px 0 ${token(\"glass-rim\")}") }).length > 0, true],
    ["SmallWindow frame outer shade revived fails", contractProblems({ ...good, materials: good.materials.replace('inset 0 -1px 0 ${token("popover-under")}` });', 'inset 0 -1px 0 ${token("popover-under")}, 0 24px 60px -18px ${token("glass-shade")}` });') }).length > 0, true],
    ["SmallWindow frame outer ring revived fails", contractProblems({ ...good, materials: good.materials.replace('inset 0 -1px 0 ${token("popover-under")}` });', 'inset 0 -1px 0 ${token("popover-under")}, 0 0 0 1px ${token("popover-edge")}` });') }).length > 0, true],
    ["SmallWindow materials face surface not concentric fails", contractProblems({ ...good, materials: good.materials.replace("concentric(R.floating, inset)", "R.floating") }).length > 0, true],
    ["SmallWindow materials face surface raw colour fails", contractProblems({ ...good, materials: good.materials.replace('...corners(concentric(R.floating, inset)), backgroundColor: token("background")', '...corners(concentric(R.floating, inset)), backgroundColor: "#fff"') }).length > 0, true],
    ["SmallWindow window attrs dead key fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("export function smallWindowWindow(opts) {", "export function smallWindowWindow(opts) { const extra = { iosSheetChrome: true }; return extra;") }).length > 0, true],
    ["SmallWindow iOS material missing fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace('backdropMaterial: "regular"', "{}") }).length > 0, true],
    ["SmallWindow sidebar material dropped fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace('material: "sidebar", blending: "behindWindow"', 'material: "underWindowBackground", blending: "behindWindow"') }).length > 0, true],
    ["SmallWindow macOS 26 tier glassEffect revived fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace('if (tier === "windows-mica")', 'if (tier === "mac26") return { tier, glassEffect: "regular", glassTintColor: tint }; if (tier === "windows-mica")') }).length > 0, true],
    ["SmallWindow Mica wash dropped fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("washAlpha: 0.4", "washAlpha: 0.86") }).length > 0, true],
    ["SmallWindow web wash dropped fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("washAlpha: 0.78", "washAlpha: 0.8") }).length > 0, true],
    ["SmallWindow web dark wash fork revived fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("washAlpha: 0.78", "washAlpha: dark ? 0.78 : 0.8") }).length > 0, true],
    ["SmallWindow Android material tier revived fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace('if (tier === "web")', 'if (tier === "android" || tier === "web")') }).length > 0, true],
    ["SmallWindow fallback blur revived fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace('opaque: true, blurRadius: 0', 'opaque: true, blur: "blur(26px)", blurRadius: 26') }).length > 0, true],
    ["SmallWindow root windowDrag dropped fails", contractProblems({ ...good, smallWindow: good.smallWindow.replaceAll("desktop={{ windowDrag: windowDrag() }}", "") }).length > 0, true],
    ["SmallWindow root windowDrag hard-coded true fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("const windowDrag = (): boolean => props.windowDrag !== false;", "const windowDrag = (): boolean => true;") }).length > 0, true],
    ["SmallWindow non-reactive windowDrag revived fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("const windowDrag = (): boolean => props.windowDrag !== false;", "const windowDrag = props.windowDrag !== false;") }).length > 0, true],
    ["SmallWindow band-only drag revived fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace('return <View testID="x" desktop={{ windowDrag: windowDrag() }} />;', 'return <View testID="x" desktop={{ windowDrag: true }} />;') }).length > 0, true],
    ["SmallWindow caption wrapper drag exclusion dropped fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace('testID="small-window-controls-wrap" desktop={{ windowDrag: false }}', 'testID="small-window-controls-wrap"') }).length > 0, true],
    ["SmallWindow preview specimen drag not disabled fails", contractProblems({ ...good, shellSpecimen: good.shellSpecimen.replaceAll(" windowDrag={false}", "") }).length > 0, true],
    ["SmallWindow preview bottom native transparency dropped fails", contractProblems({ ...good, shellSpecimen: good.shellSpecimen.replace('...(nativeVariant === "bottom" ? { transparent: true } : {})', "{}") }).length > 0, true],
    ["SmallWindow no runtime titleBar fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace("const bar = titleBar();", "const bar = { left: 80 };") }).length > 0, true],
    ["GradientText without backgroundClip text fails", contractProblems({ ...good, base: good.base.replace('backgroundClip: "text"', 'backgroundClip: "border-box"') }).length > 0, true],
    ["GradientText without transparent colour fails", contractProblems({ ...good, base: good.base.replace('color: "transparent"', 'color: "foreground"') }).length > 0, true],
    ["GradientText raw brand stop fails", contractProblems({ ...good, base: good.base.replace('toneInk("brand")', 'token("brand")') }).length > 0, true],
    ["GradientText shimmer palette reverted fails", contractProblems({ ...good, base: good.base.replace('token("muted-foreground")} 35%', 'token("muted-foreground")} 30%') }).length > 0, true],
    ["TurnStatus plain label fails", contractProblems({ ...good, solid: good.solid.replace('<GradientText label={props.label ?? ""}', '<Text label={props.label ?? ""}') }).length > 0, true],
    ["Reasoning streaming plain summary fails", contractProblems({ ...good, ai: good.ai.replace('<GradientText label={summary()}', '<Text label={summary()}') }).length > 0, true],
    ["StepGroup label missing fails", contractProblems({ ...good, solid: good.solid.replace("accessibilityLabel={props.accessibilityLabel ?? summaryText()}", "") }).length > 0, true],
    ["StepGroup summary derivation missing fails", contractProblems({ ...good, solid: good.solid.replace("const summaryText = () => props.summary ?? \"Ran\";", "") }).length > 0, true],
    ["StepGroup expanded state missing fails", contractProblems({ ...good, solid: good.solid.replace("accessibilityState={{ expanded: open() }}", "") }).length > 0, true],
    ["QuestionnaireChoice label missing fails", contractProblems({ ...good, solid: good.solid.replace(/accessibilityLabel=\{props\.accessibilityLabel \?\? \(typeof children\(\) === "string"/, "accessibilityLabel={typeof children() === \"string\"") }).length > 0, true],
    ["QuestionnaireChoice string child default dropped fails", contractProblems({ ...good, solid: good.solid.replace('typeof children() === "string" ? (children() as string) : undefined', "undefined") }).length > 0, true],
    ["ComposerPick roving down missing fails", contractProblems({ ...good, solid: good.solid.replace('keymap.bind("down"', 'keymap.bindUp("down"') }).length > 0, true],
    ["ComposerPick roving without gate fails", contractProblems({ ...good, solid: good.solid.replace('if (!open() || (!triggerFocused() && !inside())) return; ', "") }).length > 0, true],
    ["ComposerPick roving without forFocus fails", contractProblems({ ...good, solid: good.solid.replace('keymap.bind("up", () => move(-1), { when: "always", forFocus: true })', 'keymap.bind("up", () => move(-1), { when: "always" })') }).length > 0, true],
    ["ComposerPick roving enter missing fails", contractProblems({ ...good, solid: good.solid.replace('keymap.bind("enter"', 'keymap.bindEnter("enter"') }).length > 0, true],
    ["ComposerPick disabled rows focusable fails", contractProblems({ ...good, solid: good.solid.replace("focusable={!entry.disabled}", "focusable") }).length > 0, true],
    ["ModelSelector roving up missing fails", contractProblems({ ...good, ai: good.ai.replace('keymap.bind("up"', 'keymap.bindUp("up"') }).length > 0, true],
    ["ModelSelector roving without gate fails", contractProblems({ ...good, ai: good.ai.replace('if (!open() || (!triggerFocused() && !inside())) return; ', "") }).length > 0, true],
    ["ModelSelector roving without forFocus fails", contractProblems({ ...good, ai: good.ai.replace('keymap.bind("down", () => move(1), { when: "always", forFocus: true })', 'keymap.bind("down", () => move(1), { when: "always" })') }).length > 0, true],
    ["ModelSelector roving home missing fails", contractProblems({ ...good, ai: good.ai.replace('keymap.bind("home"', 'keymap.bindHome("home"') }).length > 0, true],
    ["ModelSelector roving space missing fails", contractProblems({ ...good, ai: good.ai.replace('keymap.bind("space"', 'keymap.bindSpace("space"') }).length > 0, true],
    ["ModelSelector disabled rows focusable fails", contractProblems({ ...good, ai: good.ai.replace("focusable={!entry.disabled}", "focusable") }).length > 0, true],
    ["ModelSelector controlled open prop undocumented fails", contractProblems({ ...good, ai: good.ai.replace("open?: boolean; onOpenChange?: (open: boolean) => void; ", "") }).length > 0, true],
    ["ModelSelector slots prop undocumented fails", contractProblems({ ...good, ai: good.ai.replace("slots?: ModelSelectorSlots; ", "") }).length > 0, true],
    ["ModelSelector renderOption prop undocumented fails", contractProblems({ ...good, ai: good.ai.replace("renderOption?: (option: ModelOption, state: ModelSelectorOptionState) => JSX.Element;", "") }).length > 0, true],
    ["ModelSelector slot field missing fails", contractProblems({ ...good, ai: good.ai.replace("note?: JSX.Element; ", "") }).length > 0, true],
    ["ModelSelector option state stale boolean fails", contractProblems({ ...good, ai: good.ai.replace("selected: () => boolean; active: () => boolean;", "selected: boolean; active: boolean;") }).length > 0, true],
    ["ModelSelector controlled open not following prop fails", contractProblems({ ...good, ai: good.ai.replace("const open = () => props.open ?? internalOpen();", "const open = () => internalOpen();") }).length > 0, true],
    ["ModelSelector uncontrolled write guard missing fails", contractProblems({ ...good, ai: good.ai.replace("if (props.open === undefined) internalOpen.set(next); ", "") }).length > 0, true],
    ["ModelSelector onOpenChange report missing fails", contractProblems({ ...good, ai: good.ai.replace("props.onOpenChange?.(next); ", "") }).length > 0, true],
    ["ModelSelector popover binding to setOpen missing fails", contractProblems({ ...good, ai: good.ai.replace("onOpenChange={setOpen}", "onOpenChange={() => {}}") }).length > 0, true],
    ["ModelSelector choose closing without setOpen fails", contractProblems({ ...good, ai: good.ai.replace("const choose = () => setOpen(false);", "const choose = () => { internalOpen.set(false); };") }).length > 0, true],
    ["ModelSelector slots accessor missing fails", contractProblems({ ...good, ai: good.ai.replace("const slots = (): ModelSelectorSlots => props.slots ?? {}; ", "") }).length > 0, true],
    ["ModelSelector header slot computed missing fails", contractProblems({ ...good, ai: good.ai.replace("const headerSlot = computed<JSX.Element | null>(() => slots().header ?? null); ", "") }).length > 0, true],
    ["ModelSelector empty slot condition missing fails", contractProblems({ ...good, ai: good.ai.replace("props.models.length === 0 && emptySlot() !== null", "false") }).length > 0, true],
    ["ModelSelector renderOption branch removed fails", contractProblems({ ...good, ai: good.ai.replace("when={Boolean(props.renderOption)}", "when={false}") }).length > 0, true],
    ["ModelSelector renderOption state not reactive fails", contractProblems({ ...good, ai: good.ai.replace("active: () => active() === entry.id", "active: active() === entry.id") }).length > 0, true],
    ["ModelSelector default row content dropped fails", contractProblems({ ...good, ai: good.ai.replace(/<ModelOptionContent option=\{entry\} selected=\{chosen\} \/>/g, "<View />") }).length > 0, true],
    ["ModelSelector row testID changed fails", contractProblems({ ...good, ai: good.ai.replace("-model-${entry.id}", "-option-${entry.id}") }).length > 0, true],
    ["ModelSelector popup width changed fails", contractProblems({ ...good, ai: good.ai.replace("popupStyle={{ width: 268 }}", "popupStyle={{ width: 280 }}") }).length > 0, true],
    ["ModelSelector literal hex fails", contractProblems({ ...good, ai: good.ai.replace("popupStyle={{ width: 268 }}", 'popupStyle={{ width: 268, backgroundColor: "#ffffff" }}') }).length > 0, true],
    ["AppShell reactive bar height fails", contractProblems({ ...good, shells: { ...good.shells, appShell: 'const barHeight = () =>\n    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);' } }).length > 0, true],
    ["NativeShell reactive bar height fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: 'const barHeight = () =>\n    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);' } }).length > 0, true],
    ["UnifiedShell reactive bar height fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: 'const barHeight = () =>\n    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);' } }).length > 0, true],
    ["kit TitleBar reactive bar height fails", contractProblems({ ...good, kitLayout: 'function titleBarStyle() { return { height: platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, safeAreaInsets()().top) }; }' }).length > 0, true],
    ["AppShell bar height snapshot missing fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace("const barHeightInitial =", "const barHeightNow =") } }).length > 0, true],
    ["NativeShell barHeight accessor not snapshot fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace("const barHeight = () => barHeightInitial;", "const barHeight = () => windowBarHeight(platform.desktop, titleBar().height, insets().top);") } }).length > 0, true],
    ["kit TitleBar titleBar height read in style fails", contractProblems({ ...good, kitLayout: good.kitLayout + ' style={{ height: titleBar().height }}' }).length > 0, true],
    ["NativeShell eager bar style call fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('barFrame("native-toolbar-bar", toolbarBarStyle,', 'barFrame("native-toolbar-bar", toolbarBarStyle(),') } }).length > 0, true],
    ["NativeShell eager sidebar bar style call fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('barFrame("native-sidebar-bar", sidebarBarStyle,', 'barFrame("native-sidebar-bar", sidebarBarStyle(),') } }).length > 0, true],
    ["NativeShell barFrame eager style param fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('(testID: string, style: () => object, content: JSX.Element, sidebar = false)', '(testID: string, style: object, content: JSX.Element, sidebar = false)') } }).length > 0, true],
    ["NativeShell barFrame titlebar style not getter fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replaceAll('style={style()}', 'style={props.style}') } }).length > 0, true],
    ["NativeShell bar frame accessor call missing fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('{barFrame("native-toolbar-bar", toolbarBarStyle, toolbar)}', '') } }).length > 0, true],
    ["UnifiedShell eager bar style fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('barFrame("unified-main-bar", () => ({ flex: 1, height: barHeight() }),', 'barFrame("unified-main-bar", { flex: 1, height: barHeight() },') } }).length > 0, true],
    ["UnifiedShell eager sidebar bar style fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('barFrame("unified-sidebar-bar", () => ({ width: sidebarWidth(), height: barHeight() }),', 'barFrame("unified-sidebar-bar", { width: sidebarWidth(), height: barHeight() },') } }).length > 0, true],
    ["UnifiedShell barFrame eager style param fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('(testID: string, style: () => object, content: JSX.Element)', '(testID: string, style: object, content: JSX.Element)') } }).length > 0, true],
    ["UnifiedShell barFrame titlebar style not getter fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replaceAll('style={style()}', 'style={props.style}') } }).length > 0, true],
    ["UnifiedShell barFrame terminal View style not getter fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('<View testID={testID} style={style()}>{content}</View>', '<View testID={testID} style={props.style}>{content}</View>') } }).length > 0, true],
    ["UnifiedShell bar frame accessor call missing fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('{barFrame("unified-main-bar", () => ({ flex: 1, height: barHeight() }), mainBar())}', '') } }).length > 0, true],

    // MessageScroller virtualized List body (rule (n))
    ["MessageScroller items prop undocumented fails", contractProblems({ ...good, ai: good.ai.replace("  items?: readonly T[];\n", "") }).length > 0, true],
    ["MessageScroller renderItem prop undocumented fails", contractProblems({ ...good, ai: good.ai.replace("  renderItem?: (item: () => T, index: () => number) => JSX.Element;\n", "") }).length > 0, true],
    ["MessageScroller onAtEndChange prop undocumented fails", contractProblems({ ...good, ai: good.ai.replace("  onAtEndChange?: (atEnd: boolean) => void;\n", "") }).length > 0, true],
    ["MessageScroller onScroll prop undocumented fails", contractProblems({ ...good, ai: good.ai.replace("  onScroll?: (facts: MessageScrollerScrollFacts) => void;\n", "") }).length > 0, true],
    ["MessageScroller viewable prop undocumented fails", contractProblems({ ...good, ai: good.ai.replace("  onViewableItemsChange?: (info: { viewableItems: ViewToken<T>[]; changed: ViewToken<T>[] }) => void;\n", "") }).length > 0, true],
    ["MessageScroller facts field missing fails", contractProblems({ ...good, ai: good.ai.replace("  viewportHeight: number;\n", "") }).length > 0, true],
    ["MessageScroller items branch removed fails", contractProblems({ ...good, ai: good.ai.replace("<If when={props.items !== undefined}>", "<If when={true}>") }).length > 0, true],
    ["MessageScroller list body dropped fails", contractProblems({ ...good, ai: good.ai.replace("<MessageScrollerList items={props.items ?? []} />", "") }).length > 0, true],
    ["MessageScroller raw Scroll mounted fails", contractProblems({ ...good, ai: good.ai.replace("export function MessageScroller<T = unknown>(props: MessageScrollerProps<T>) {", "export function MessageScroller<T = unknown>(props: MessageScrollerProps<T>) { const stray = <Scroll />;") }).length > 0, true],
    ["MessageScroller initial atEnd report missing fails", contractProblems({ ...good, ai: good.ai.replace("effect(() => { reportAtEnd(atEnd()); });", "") }).length > 0, true],
    ["MessageScroller atEnd report dedupe missing fails", contractProblems({ ...good, ai: good.ai.replace("if (reportedAtEnd === next) return; ", "") }).length > 0, true],
    ["MessageScroller atEnd callback unwired fails", contractProblems({ ...good, ai: good.ai.replace("props.onAtEndChange?.(next);", "") }).length > 0, true],
    ["MessageScroller follow List scrollToEnd missing fails", contractProblems({ ...good, ai: good.ai.replace("if (target) target.scrollToEnd({ animated: false });", "") }).length > 0, true],
    ["MessageScroller follow raw fallback missing fails", contractProblems({ ...good, ai: good.ai.replace("else viewport()?.scrollTo({ y: 1_000_000, animated: false });", "") }).length > 0, true],
    ["MessageScroller jump List scrollToEnd missing fails", contractProblems({ ...good, ai: good.ai.replace("if (target) target.scrollToEnd({ animated: !reduceMotion() });", "") }).length > 0, true],
    ["MessageScroller jump raw fallback missing fails", contractProblems({ ...good, ai: good.ai.replace("else viewport()?.scrollTo({ y: 1_000_000, animated: true });", "") }).length > 0, true],
    ["MessageScroller reportScroll unwired fails", contractProblems({ ...good, ai: good.ai.replace("reportScroll: (facts) => props.onScroll?.(facts),", "reportScroll: (facts) => {}, ") }).length > 0, true],
    ["MessageScrollerList List missing fails", contractProblems({ ...good, ai: good.ai.replace("return <List role=\"region\"", "return <View role=\"region\"") }).length > 0, true],
    ["MessageScrollerList region missing fails", contractProblems({ ...good, ai: good.ai.replace("<List role=\"region\"", "<List") + '\nconst stray = <View role="region" />;' }).length > 0, true],
    ["MessageScrollerList label default missing fails", contractProblems({ ...good, ai: good.ai.replace('accessibilityLabel={props.accessibilityLabel ?? "Conversation"}', 'accessibilityLabel={props.accessibilityLabel}') }).length > 0, true],
    ["MessageScrollerList initialScrollAtEnd missing fails", contractProblems({ ...good, ai: good.ai.replace("initialScrollAtEnd ", "") }).length > 0, true],
    ["MessageScrollerList alignment bottom missing fails", contractProblems({ ...good, ai: good.ai.replace('alignment="bottom" ', "") }).length > 0, true],
    ["MessageScrollerList follow threshold missing fails", contractProblems({ ...good, ai: good.ai.replace("maintainVisibleContentPosition={{ autoscrollToBottomThreshold: threshold() }} ", "") }).length > 0, true],
    ["MessageScrollerList onScroll unwired fails", contractProblems({ ...good, ai: good.ai.replace("onScroll={onScroll} ", "") }).length > 0, true],
    ["MessageScrollerList onContentSizeChange unwired fails", contractProblems({ ...good, ai: good.ai.replace("onContentSizeChange={onContentSize} ", "") }).length > 0, true],
    ["MessageScrollerList viewable forwarding missing fails", contractProblems({ ...good, ai: good.ai.replace("onViewableItemsChange={props.onViewableItemsChange} ", "") }).length > 0, true],
    ["MessageScrollerList loadMoreAtStart forwarding missing fails", contractProblems({ ...good, ai: good.ai.replace("onLoadMoreAtStart={props.onLoadMoreAtStart} ", "") }).length > 0, true],
    ["MessageScrollerList keyExtractor forwarding missing fails", contractProblems({ ...good, ai: good.ai.replace("keyExtractor={props.keyExtractor} ", "") }).length > 0, true],
    ["MessageScrollerList estimatedItemSize default missing fails", contractProblems({ ...good, ai: good.ai.replace("estimatedItemSize={props.estimatedItemSize ?? 96} ", "") }).length > 0, true],
    ["MessageScrollerList contentStyle default missing fails", contractProblems({ ...good, ai: good.ai.replace("contentStyle={props.contentStyle ?? { gap: 24 }} ", "") }).length > 0, true],
    ["MessageScrollerList onLoadMore forwarding missing fails", contractProblems({ ...good, ai: good.ai.replace("onLoadMore={props.onLoadMore} ", "") }).length > 0, true],
    ["MessageScrollerList header slot forwarding missing fails", contractProblems({ ...good, ai: good.ai.replace("header={props.header} ", "") }).length > 0, true],
    ["MessageScrollerList footer slot forwarding missing fails", contractProblems({ ...good, ai: good.ai.replace("footer={props.footer} ", "") }).length > 0, true],
    ["MessageScrollerList empty slot forwarding missing fails", contractProblems({ ...good, ai: good.ai.replace("empty={props.empty} ", "") }).length > 0, true],
    ["MessageScroller items default list missing fails", contractProblems({ ...good, ai: good.ai.replace("<MessageScrollerList items={props.items ?? []} />", "<MessageScrollerList items={props.items} />") }).length > 0, true],
    ["MessageScrollerList ref setList missing fails", contractProblems({ ...good, ai: good.ai.replace("ref={(node) => shared?.setList(node)}", "ref={(node) => {}}") }).length > 0, true],
    ["MessageScrollerList atEnd from scroll missing fails", contractProblems({ ...good, ai: good.ai.replace("shared.setAtEnd(nearBottom(event.offset.y, event.size.height, event.contentSize.height)); ", "") }).length > 0, true],
    ["MessageScrollerList shrink recheck missing fails", contractProblems({ ...good, ai: good.ai.replace("if (height < lastContentHeight) shared.setAtEnd(nearBottom(lastScroll.offsetY, lastScroll.viewportHeight, height)); ", "") }).length > 0, true],
    ["MessageScrollerList scroll report missing fails", contractProblems({ ...good, ai: good.ai.replace("reportScroll(event.offset.y, event.size.height, event.contentSize.height); ", "") }).length > 0, true],
    ["MessageScrollerViewport raw Scroll missing fails", contractProblems({ ...good, ai: good.ai.replace("return <Scroll ref={(node) => shared?.setViewport(node)}", "return <View ref={(node) => shared?.setViewport(node)}") }).length > 0, true],
    ["MessageScrollerViewport setViewport wiring missing fails", contractProblems({ ...good, ai: good.ai.replace("ref={(node) => shared?.setViewport(node)}", "ref={(node) => {}}") }).length > 0, true],
    ["MessageScrollerViewport atEnd rule changed fails", contractProblems({ ...good, ai: good.ai.replace("shared.setAtEnd(event.offset.y + event.size.height >= event.contentSize.height - (props.threshold ?? shared.threshold() ?? 32));", "shared.setAtEnd(true);") }).length > 0, true],
    ["MessageScrollerViewport scroll facts unreported fails", contractProblems({ ...good, ai: good.ai.replace("shared.reportScroll({ offsetY: event.offset.y, viewportHeight: event.size.height, contentHeight: event.contentSize.height });", "0;") }).length > 0, true],
    ["Chat raw viewport changed fails", contractProblems({ ...good, ai: good.ai.replace("<MessageScrollerViewport testID=\"chat-viewport\">", "<View>") }).length > 0, true],
    ["Chat virtualized items added fails", contractProblems({ ...good, ai: good.ai.replace("<MessageScroller style={{ flex: 1 }}>", "<MessageScroller style={{ flex: 1 }} items={[]}>") }).length > 0, true],
    ["MessageScroller literal hex fails", contractProblems({ ...good, ai: good.ai.replace("<If when={props.items !== undefined}>", '<If when={props.items !== undefined}><View style={{ color: "#fff" }} />') }).length > 0, true],
    ["ai kit i18n import fails", contractProblems({ ...good, ai: 'import { t } from "nsh/i18n";\n' + good.ai }).length > 0, true],

    ["AI Chat View missing List fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("<List testID", "<Scroll testID") }).length > 0, true],
    ["AI Chat View missing keyExtractor fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("keyExtractor={(message) => message.id}", "") }).length > 0, true],
    ["AI Chat View missing follow threshold fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("maintainVisibleContentPosition={{ autoscrollToBottomThreshold: FOLLOW_THRESHOLD }}", "") }).length > 0, true],
    ["AI Chat View missing setAnchor fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("controller().setAnchor(atNewest ? null : first.key)", "") }).length > 0, true],
    ["AI Chat View first array anchor fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("const first = items.reduce((a, b) => (a.index < b.index ? a : b));", "const first = items[0];") }).length > 0, true],
    ["AI Chat View region landmark not on List fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('<List testID={`${prefix()}-list`} role="region"', '<List testID={`${prefix()}-list`}') + '\nconst stray = <View role="region" />;' }).length > 0, true],
    ["AI Chat View missing onContentSize fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("onContentSizeChange={onContentSize}", "") }).length > 0, true],
    ["AI Chat View onContentSize no shrink branch fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("height < lastContentHeight", "false") }).length > 0, true],
    ["AI Chat View hard-coded row testID via testID prop fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("testID={`${props.prefix}-message-${message().id}`}", "testID={`ai-chat-message-${message().id}`}").replace("testID={`${props.prefix}-message-${message().id}`}", "testID={`ai-chat-message-${message().id}`}") }).length > 0, true],
    ["AI Chat View legitimate default testID literals pass", contractProblems({ ...good, aiChatView: good.aiChatView.replace('const prefix = () => testID() ?? "ai-chat";', 'const prefix = () => testID() ?? "ai-chat"; const fallback = "ai-chat-composer"; const err = "ai-chat-error";') }).length > 0, false],
    ["AI Chat composer slot non-accessor slots prop fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("const slots = () => props.slots?.() ?? {};", "const slots = () => props.slots ?? {};") }).length > 0, true],
    ["AI Chat View duplicate region landmark fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("const prefix = () => testID() ?? \"ai-chat\";", "const prefix = () => testID() ?? \"ai-chat\"; return <View role=\"region\" />;") }).length > 0, true],
    ["AI Chat View captured part kind fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("const kind = () => part().kind;", "const kind = part().kind;") .replace(/when=\{kind\(\) ===/g, 'when={kind ===') }).length > 0, true],
    ["AI Chat View part key without kind fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("key={(part) => `${part.kind}:${part.id}`}", "key={(part) => part.id}") }).length > 0, true],
    ["AI Chat View hard-coded row testID fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("testID={`${props.prefix}-message-${message().id}`}", "testID={`ai-chat-message-${message().id}`}") }).length > 0, true],
    ["AI Chat View status opacity 0 fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('style={{ flexDirection: "row", alignItems: "center", gap: 4 }}', 'style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0 }}') }).length > 0, true],
    ["AI Chat View status 1x1 node fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('style={{ flexDirection: "row", alignItems: "center", gap: 4 }}', 'style={{ width: 1, height: 1 }}') }).length > 0, true],
    ["AI Chat View missing auto-load fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace(/if \(!current\.autoLoadInitialPage\(\)\) return;/g, "") }).length > 0, true],
    ["AI Chat View non-reactive composer slot fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("const composer = computed<JSX.Element | null>(() => slots().composer ?? null);", "const composer = () => slots().composer ?? null;") }).length > 0, true],
    ["AI Chat View non-reactive header slot fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("const headerSlot = computed<JSX.Element | null>(() => slots().header ?? null);", "const headerSlot = () => slots().header ?? null;") }).length > 0, true],
    ["AI Chat View non-reactive error slot fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("const slot = computed<JSX.Element | null>(() => props.slot?.() ?? null);", "const slot = () => props.slot?.() ?? null;") }).length > 0, true],
    ["AI Chat specimen state=empty ignored fails", contractProblems({ ...good, aiChatSpecimen: good.aiChatSpecimen.replace('const empty = variant === "empty" || props.state === "empty";', 'const empty = variant === "empty";') }).length > 0, true],
    ["AI Chat specimen dead variant=error branch fails", contractProblems({ ...good, aiChatSpecimen: good.aiChatSpecimen.replace('const failed = props.state === "error";', 'const failed = props.state === "error" || variant === "error";') }).length > 0, true],
    ["AI Chat specimen missing controller release fails", contractProblems({ ...good, aiChatSpecimen: good.aiChatSpecimen.replace("controller.release();", "") }).length > 0, true],
    ["AI Chat manifest missing empty state fails", contractProblems({ ...good, aiChatManifest: good.aiChatManifest.replace('"empty", ', "") }).length > 0, true],
    ["AI Chat index comment-only export fails", contractProblems({ ...good, aiChatIndex: '// AIChatView export { DEFAULT_AI_CHAT_LABELS, createAIChat, resolveAIChatLabels } from "./controller"; export { AIChatProvider, useAIChat } from "./view";' }).length > 0, true],
    ["AI Chat controller missing auto-load option fails", contractProblems({ ...good, aiChatController: good.aiChatController.replace("autoLoadInitialPage?: boolean;", "") }).length > 0, true],
    ["AI Chat controller missing empty page guard fails", contractProblems({ ...good, aiChatController: good.aiChatController.replace("if (items.length === 0) return false;", "") }).length > 0, true],
    ["AI Chat controller singular plural missing fails", contractProblems({ ...good, aiChatController: good.aiChatController.replace('(count === 1 ? "1 message" : `${count} messages`)', '`${count} messages`') }).length > 0, true],
    ["AI Chat controller unused you key fails", contractProblems({ ...good, aiChatController: good.aiChatController.replace("export interface AIChatOptions", "you: string; export interface AIChatOptions") }).length > 0, true],
    ["AI Chat View missing onLoadMoreAtStart fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("onLoadMoreAtStart={loadOlder}", "") }).length > 0, true],
    ["AI Chat View keyed remount hack fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("function AIChatToolDefault", "const hack = <Each of={[rowKey()]} />; function AIChatToolDefault") }).length > 0, true],
    ["AIChatCommandView i18n import fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("// AIChatCommandView", 'import { t } from "nsh/i18n";\n// AIChatCommandView') }).length > 0, true],
    ["AIChatCommandView literal hex fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("gap: 4", 'gap: 4, color: "#fff"') }).length > 0, true],
    ["AIChatCommandView owned release missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("effect(() => () => owned.release());", "") }).length > 0, true],
    ["AIChatCommandView own controller factory fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("const owned = props.options && !props.controller && !parentController ? createAIChat(props.options) : null;", "const owned = createAIChat(props.options);") }).length > 0, true],
    ["AIChatCommandView provider missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("<AIChatProvider controller={controller()!}>", "<View>").replace("</AIChatProvider>", "</View>") }).length > 0, true],
    ["AIChatCommandView slice unbounded fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("return messages.slice(start, start + COMMAND_RESULT_LIMIT);", "return messages.slice(start);") }).length > 0, true],
    ["AIChatCommandView slice starts at first message fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace('for (let index = messages.length - 1; index >= 0; index -= 1) {', 'for (let index = 0; index < messages.length; index += 1) {') }).length > 0, true],
    ["AIChatCommandView slice empty guard missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("if (messages.length === 0) return [];", "") }).length > 0, true],
    ["AIChatCommandView slice assistant fallback missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("if (start < 0) return messages.slice(-1);", "") }).length > 0, true],
    ["AIChatCommandView slice helper missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("export function aiChatCommandSlice", "function sliceOld") }).length > 0, true],
    ["AIChatCommandView limit too large fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("export const COMMAND_RESULT_LIMIT = 4;", "export const COMMAND_RESULT_LIMIT = 50;") }).length > 0, true],
    ["AIChatCommandView result not computed fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("const result = computed<AIChatMessage[]>(() => aiChatCommandSlice(props.controller.messages()));", "const result = () => aiChatCommandSlice(props.controller.messages());") }).length > 0, true],
    ["AIChatCommandView result not sliced fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("aiChatCommandSlice(props.controller.messages())", "props.controller.messages()") }).length > 0, true],
    ["AIChatCommandView mounts List fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("function AIChatCommandResultDefault(props) {", "function AIChatCommandResultDefault(props) { const l = <List />;") }).length > 0, true],
    ["AIChatCommandView inline InputGroup missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace('<InputGroup orientation="inline" testID={`${props.prefix}-input-row`}>', "<InputGroup>") }).length > 0, true],
    ["AIChatCommandView InputGroupInput missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("<InputGroupInput testID={`${props.prefix}-input`}", "<View testID={`${props.prefix}-input`}").replace("onCompositionChange={composition.handler} />", " />") }).length > 0, true],
    ["AIChatCommandView composition gate missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("const composition = compositionGate();", "const composition = staleGate();") }).length > 0, true],
    ["AIChatCommandView composition handler missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("onCompositionChange={composition.handler}", "") }).length > 0, true],
    ["AIChatCommandView composition gate not checked fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("if (composition.blocked()) return;", "") }).length > 0, true],
    ["AIChatCommandView submit handler missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("onSubmit={(text) => send(text)}", "") }).length > 0, true],
    ["AIChatCommandView send mark testID missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("testID={`${props.prefix}-send`}", 'testID="send"') }).length > 0, true],
    ["AIChatCommandView stop mark testID missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("testID={`${props.prefix}-stop`}", 'testID="stop"') }).length > 0, true],
    ["AIChatCommandView running detect missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace('const running = () => controller().status() === "streaming" || controller().status() === "awaiting-approval";', "const running = () => false;") }).length > 0, true],
    ["AIChatCommandView stop action missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("onPress={stop}", "onPress={() => undefined}") }).length > 0, true],
    ["AIChatCommandView status role missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace('role="status" accessibilityLiveRegion="polite"', "") }).length > 0, true],
    ["AIChatCommandView status live region missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace('accessibilityLiveRegion="polite"', "") }).length > 0, true],
    ["AIChatCommandView status words missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("aiChatStatusText(controller()!.labels(), controller()!.status(), messages().length)", "status=${controller()!.status()}") }).length > 0, true],
    ["AIChatCommandView prefix default missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace('const prefix = () => testID() ?? "ai-chat-command";', 'const prefix = () => testID() ?? "ai-chat";') }).length > 0, true],
    ["AIChatCommandView header slot not computed fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("const headerSlot = computed<JSX.Element | null>(() => slots().header ?? null);", "const headerSlot = () => slots().header ?? null;") }).length > 0, true],
    ["AIChatCommandView result slot not computed fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("const resultSlot = computed<JSX.Element | null>(() => slots().result ?? null);", "const resultSlot = () => slots().result ?? null;") }).length > 0, true],
    ["AIChatCommandView footer slot not computed fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("const footerSlot = computed<JSX.Element | null>(() => slots().footer ?? null);", "const footerSlot = () => slots().footer ?? null;") }).length > 0, true],
    ["AIChatCommandView error slot missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("<AIChatErrorSlot slot={() => slots().error} testID={`${prefix()}-error`} />", "") }).length > 0, true],
    ["AIChatCommandView status opacity 0 fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace('style={{ flexDirection: "row", alignItems: "center", gap: 4 }}', 'style={{ flexDirection: "row", alignItems: "center", gap: 4, opacity: 0 }}') }).length > 0, true],
    ["AIChatCommandView slots missing leading fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("leading?: JSX.Element; ", "") }).length > 0, true],
    ["AIChatCommandView slots missing trailing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("trailing?: JSX.Element; ", "") }).length > 0, true],
    ["AIChatCommandView slots missing result fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("result?: JSX.Element; ", "") }).length > 0, true],
    ["AIChatCommandView renderers not Omit fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace('export type AIChatCommandRenderers = Omit<AIChatRenderers, "renderModelPicker">;', "export type AIChatCommandRenderers = AIChatRenderers;") }).length > 0, true],
    ["AIChatCommandView props missing controller fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("controller?: AIChatController; ", "") }).length > 0, true],
    ["AIChatCommandView props missing options fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("options?: AIChatOptions; ", "") }).length > 0, true],
    ["AIChatCommandView row not compact fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace('layout="compact"', 'layout="full"') }).length > 0, true],
    ["AIChatCommandView renderMessage not computed fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("const custom = computed<JSX.Element | null>(() => { const render = props.renderers().renderMessage; return render ? render(props.message) : null; });", "const custom = () => props.renderers().renderMessage?.(props.message) ?? null;") }).length > 0, true],
    ["AIChatCommandView empty slot not computed fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("const emptySlot = computed<JSX.Element | null>(() => props.slots().empty ?? null);", "const emptySlot = () => props.slots().empty ?? null;") }).length > 0, true],
    ["AIChatCommandView empty testID unprefixed fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("testID={`${props.prefix}-empty`}", 'testID="ai-chat-command-empty"') }).length > 0, true],
    ["AIChatCommandView result row testID unprefixed fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("testID={`${props.prefix}-result-message-${message().id}`}", 'testID="result-row"') }).length > 0, true],
    ["AIChatCommandView leading slot not computed fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("const leadingSlot = computed<JSX.Element | null>(() => props.slots().leading ?? null);", "const leadingSlot = () => props.slots().leading ?? null;") }).length > 0, true],
    ["AIChatCommandView trailing slot not computed fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("const trailingSlot = computed<JSX.Element | null>(() => props.slots().trailing ?? null);", "const trailingSlot = () => props.slots().trailing ?? null;") }).length > 0, true],
    ["AIChatCommandView result pane testID missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("testID={`${prefix()}-result`}", 'testID="result"') }).length > 0, true],
    ["AIChatCommandView status testID missing fails", contractProblems({ ...good, aiChatCommand: good.aiChatCommand.replace("testID={`${prefix()}-status`}", 'testID="status"') }).length > 0, true],
    ["AIChatCommandView barrel view export missing fails", contractProblems({ ...good, aiBarrel: good.aiBarrel.replace(/AIChatCommandView, /, "") }).length > 0, true],
    ["AIChatCommandView barrel slice export missing fails", contractProblems({ ...good, aiBarrel: good.aiBarrel.replace(", aiChatCommandSlice", "") }).length > 0, true],
    ["AIChatCommandView barrel type export missing fails", contractProblems({ ...good, aiBarrel: good.aiBarrel.replace("AIChatCommandViewProps, ", "") }).length > 0, true],
    ["AIChatCommandView manifest entry missing fails", contractProblems({ ...good, aiChatCommandManifest: good.aiChatCommandManifest.replace('id: "AIChatCommandView"', 'id: "Other"') }).length > 0, true],
    ["AIChatCommandView manifest covers missing fails", contractProblems({ ...good, aiChatCommandManifest: good.aiChatCommandManifest.replace('covers: ["AIChatCommandView"], ', "") }).length > 0, true],
    ["AIChatCommandView manifest states missing fails", contractProblems({ ...good, aiChatCommandManifest: good.aiChatCommandManifest.replace('states: ["default", "empty", "error"]', 'states: ["default"]') }).length > 0, true],
    ["AIChatCommandView specimen empty ignored fails", contractProblems({ ...good, aiChatCommandSpecimen: good.aiChatCommandSpecimen.replace('const empty = variant === "empty" || props.state === "empty";', 'const empty = variant === "empty";') }).length > 0, true],
    ["AIChatCommandView specimen dead error variant fails", contractProblems({ ...good, aiChatCommandSpecimen: good.aiChatCommandSpecimen.replace('const failed = props.state === "error";', 'const failed = props.state === "error" || variant === "error";') }).length > 0, true],
    ["AIChatCommandView specimen release missing fails", contractProblems({ ...good, aiChatCommandSpecimen: good.aiChatCommandSpecimen.replace("controller.release();", "") }).length > 0, true],
    ["AIChatCommandView specimen timer clear missing fails", contractProblems({ ...good, aiChatCommandSpecimen: good.aiChatCommandSpecimen.replace("clearTimeout(timer);", "") }).length > 0, true],
    ["AIChatCommandView specimen render missing fails", contractProblems({ ...good, aiChatCommandSpecimen: good.aiChatCommandSpecimen.replace("<AIChatCommandView testID=\"preview-ai-chat-command\" controller={controller} />", "<View />") }).length > 0, true],
    ["AIChatCommandView index export missing fails", contractProblems({ ...good, aiChatIndex: good.aiChatIndex.replace("AIChatCommandView, ", "") }).length > 0, true],
    ["AIChatCommandView index slice export missing fails", contractProblems({ ...good, aiChatIndex: good.aiChatIndex.replace(", aiChatCommandSlice", "") }).length > 0, true],
    ["AI Chat View skeleton animation fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('function AIChatLoadingSkeleton(props) {', 'function AIChatLoadingSkeleton(props) { setInterval(() => {}, 10);') }).length > 0, true],
    ["AI Chat View placeholder status fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("aiChatStatusText(controller()!.labels(), controller()!.status(), messages().length)", "status=${controller()!.status()}") }).length > 0, true],
    ["AI Chat View missing renderTranscript fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("renderTranscript?: (api: AIChatTranscriptApi) => JSX.Element;", "") }).length > 0, true],
    ["AI Chat View missing renderModelPicker fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("renderModelPicker?: (api: AIChatModelPickerApi) => JSX.Element;", "") }).length > 0, true],
    ["AI Chat View missing composer slot fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace("composer?: JSX.Element;", "") }).length > 0, true],
    ["AI Chat controller missing approval details fails", contractProblems({ ...good, aiChatController: good.aiChatController.replace("details?: unknown;", "") }).length > 0, true],
    ["AI Chat controller missing model data fails", contractProblems({ ...good, aiChatController: good.aiChatController.replace("data?: unknown;", "") }).length > 0, true],
    ["AI Chat index missing createAIChat fails", contractProblems({ ...good, aiChatIndex: good.aiChatIndex.replace("createAIChat", "makeChat") }).length > 0, true],
    ["AI Chat attachment card without image variant fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('variant={thumbSrc() !== null ? "image" : "icon"}', 'variant="icon"') }).length > 0, true],
    ["AI Chat attachment card ignores uploading state fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('state={attachmentStatus(attachment())}', 'state="done"') }).length > 0, true],
    ["AI Chat attachment card thumbnail without Image fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace(/src=\{src\(\) \?\? ""\}/, 'src={source()}') }).length > 0, true],
    ["AI Chat attachment card thumbnail not cover fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('objectFit: "cover"', 'objectFit: "contain"') }).length > 0, true],
    ["AI Chat attachment card thumbnail testID unprefixed fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('testID={`${prefix()}-attachment-${attachment().id}-thumb`}', 'testID="ai-chat-thumb"') }).length > 0, true],
    ["AI Chat attachment card without error fallback fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace(' onError={() => onThumbError(src() ?? "")}', '') }).length > 0, true],
    ["AI Chat attachment card error fallback not keyed by src fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('failedSrc() !== current', 'failedSrc() !== null') }).length > 0, true],
    ["AI Chat attachment card no reset on URI change fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('failedSrc.set(null);', '') }).length > 0, true],
    ["AI Chat attachment card thumbnail not keyed by src fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('<Each of={[thumbSrc()]}>', '<Each of={[thumbSrc()]}>').replace(/<Each of=\{\[thumbSrc\(\)\]\}>/, '').replace('<Image testID={`${prefix()}-attachment-${attachment().id}-thumb`}', '<If when={thumbSrc() !== null}><Image testID={`${prefix()}-attachment-${attachment().id}-thumb`}') }).length > 0, true],
    ["AI Chat attachment card thumbnail timer fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('const failedSrc = signal<string | null>(null);', 'const failedSrc = signal<string | null>(null); setInterval(() => {}, 10);') }).length > 0, true],
    ["AI Chat attachment thumbnail helper missing spinner precedence fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('if (status === "uploading" || status === "processing") return { kind: "spinner" };', '') }).length > 0, true],
    ["AI Chat attachment thumbnail helper ignores thumbnailUri fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('if (thumbnail) return { kind: "thumb", src: thumbnail };', '') }).length > 0, true],
    ["AI Chat attachment thumbnail helper non-image uri fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('if (uri && mime.startsWith("image/")) return { kind: "thumb", src: uri };', 'if (uri) return { kind: "thumb", src: uri };') }).length > 0, true],
    ["AI Chat attachment thumbnail helper missing icon fallback fails", contractProblems({ ...good, aiChatView: good.aiChatView.replace('return { kind: "icon" };', 'return { kind: "thumb", src: "" };') }).length > 0, true],

    // IME / CJK composition gating (rule (k))
    ["composition gate helper missing fails", contractProblems({ ...good, composition: good.composition.replace("export function compositionGate", "export function gateOld") }).length > 0, true],
    ["composition gate no active signal fails", contractProblems({ ...good, composition: good.composition.replace("const active = signal(false);", "") }).length > 0, true],
    ["composition gate no pending-end hold fails", contractProblems({ ...good, composition: good.composition.replace("pendingEnd = true;", "") }).length > 0, true],
    ["composition gate no pending-end release fails", contractProblems({ ...good, composition: good.composition.replaceAll("pendingEnd = false;", "") }).length > 0, true],
    ["composition gate no cleanup fails", contractProblems({ ...good, composition: good.composition.replace("cleanup(cancelEnd);", "") }).length > 0, true],
    ["composition gate blocked ignores pending end fails", contractProblems({ ...good, composition: good.composition.replace("blocked: () => active() || pendingEnd", "blocked: () => active()") }).length > 0, true],
    ["composition gate literal hex fails", contractProblems({ ...good, composition: good.composition + '\nconst bad = "#123456";' }).length > 0, true],
    ["composition gate i18n import fails", contractProblems({ ...good, composition: 'import { t } from "nsh/i18n";\n' + good.composition }).length > 0, true],
    ["Composer composition gate missing fails", contractProblems({ ...good, solid: good.solid.replace("const composition = compositionGate(", "const composition = staleGate(") }).length > 0, true],
    ["Composer composition event handler missing fails", contractProblems({ ...good, solid: good.solid.replace("onCompositionChange={composition.eventHandler}", "") }).length > 0, true],
    ["Composer submit gate missing fails", contractProblems({ ...good, solid: good.solid.replace("if (composition.blocked()) return;", "") }).length > 0, true],
    ["Composer composition prop undocumented fails", contractProblems({ ...good, solid: good.solid.replace("onCompositionChange?: (composing: boolean) => void;", "") }).length > 0, true],
    ["PromptInput composition gate missing fails", contractProblems({ ...good, ai: good.ai.replace("const composition = compositionGate(", "const composition = staleGate(") }).length > 0, true],
    ["PromptInput composition handler missing fails", contractProblems({ ...good, ai: good.ai.replace("onCompositionChange={composition.handler}", "") }).length > 0, true],
    ["PromptInput submit gate missing fails", contractProblems({ ...good, ai: good.ai.replace("if (composition.blocked()) return;", "") }).length > 0, true],
    ["InputSurface composition forwarding missing fails", contractProblems({ ...good, ai: good.ai.replace("onCompositionChange={({ composing }) => props.onCompositionChange?.(composing)}", "") }).length > 0, true],
    ["InputGroupTextarea composition prop undocumented fails", contractProblems({ ...good, ai: good.ai.replace("export interface InputGroupTextareaProps { onCompositionChange?: (composing: boolean) => void; }", "export interface InputGroupTextareaProps {}") }).length > 0, true],
    ["InputGroupInput composition prop undocumented fails", contractProblems({ ...good, ai: good.ai.replace("export interface InputGroupInputProps { onCompositionChange?: (composing: boolean) => void; }", "export interface InputGroupInputProps {}") }).length > 0, true],
    ["InputGroupInput composition forwarding missing fails", contractProblems({ ...good, ai: good.ai.replace("onCompositionChange={props.onCompositionChange} multiline={false}", "multiline={false}") }).length > 0, true],
    ["InputGroupTextarea composition forwarding missing fails", contractProblems({ ...good, ai: good.ai.replace("onCompositionChange={props.onCompositionChange} multiline", "multiline") }).length > 0, true],
    ["shortcut wrapper not built on base fails", contractProblems({ ...good, controls: good.controls.replace("<ShortcutInput", "<View") }).length > 0, true],
    ["shortcut wrapper field recipe missing fails", contractProblems({ ...good, controls: good.controls.replace("...glassFieldStyle(),", "") }).length > 0, true],
    ["shortcut wrapper height changed fails", contractProblems({ ...good, controls: good.controls.replace("height: 36", "height: 40") }).length > 0, true],
    ["shortcut wrapper text size missing fails", contractProblems({ ...good, controls: good.controls.replace("text-[14px]", "text-sm") }).length > 0, true],
    ["shortcut wrapper disabled dim removed fails", contractProblems({ ...good, controls: good.controls.replace("opacity: disabledOpacity(props.disabled),", "") }).length > 0, true],
    ["shortcut wrapper empty ink missing fails", contractProblems({ ...good, controls: good.controls.replace("data-empty:text-muted-foreground", "data-empty:opacity-70") }).length > 0, true],
    ["shortcut wrapper root color overrides placeholder fails", contractProblems({ ...good, controls: good.controls.replace("height: 36,", 'height: 36, color: token("foreground"),') }).length > 0, true],
    ["shortcut wrapper focus edge missing fails", contractProblems({ ...good, controls: good.controls.replace("...fieldFocus(false),", "") }).length > 0, true],
    ["shortcut wrapper focus motion missing fails", contractProblems({ ...good, controls: good.controls.replace('...motion(MOTION.base, MOTION.ease, "boxShadow, opacity")', "") }).length > 0, true],
    ["shortcut wrapper onChange event shape fails", contractProblems({ ...good, controls: good.controls.replace("onChange={({ value }) => props.onChange?.(value)}", "onChange={props.onChange}") }).length > 0, true],
    ["shortcut wrapper placeholder default missing fails", contractProblems({ ...good, controls: good.controls.replace('props.placeholder ?? "Record shortcut"', "props.placeholder") }).length > 0, true],
    ["shortcut wrapper value default null missing fails", contractProblems({ ...good, controls: good.controls.replace("value={props.value ?? null}", "value={props.value}") }).length > 0, true],
    ["shortcut wrapper literal hex fails", contractProblems({ ...good, controls: good.controls.replace("height: 36,", 'height: 36, backgroundColor: "#ffffff",') }).length > 0, true],
    ["shortcut alias missing fails", contractProblems({ ...good, base: good.base.replace("export const ShortcutInput = GlassShortcutInput;", "") }).length > 0, true],
    ["shortcut alias import missing fails", contractProblems({ ...good, base: good.base.replace("import { GlassCheckbox, GlassShortcutInput } from \"../controls\";", "") }).length > 0, true],
    ["DecisionCard keymap binding fails", contractProblems({ ...good, decision: good.decision.replace("const selectOption = (optionId: string, questionId: string | null) => {", "keymap.bind(\"enter\", () => selectOption(\"x\", null)); const selectOption = (optionId: string, questionId: string | null) => {") }).length > 0, true],
    ["DecisionCard autoFocus fails", contractProblems({ ...good, decision: good.decision.replace("const stopTimer = () => {};", "const stopTimer = () => {}; autoFocus;") }).length > 0, true],
    ["DecisionCard focus() call fails", contractProblems({ ...good, decision: good.decision.replace("const stopTimer = () => {};", "const stopTimer = () => {}; node.focus();") }).length > 0, true],
    ["DecisionCard alertdialog root fails", contractProblems({ ...good, decision: good.decision.replace('role="group"', 'role="alertdialog"') }).length > 0, true],
    ["DecisionCard unlabelled root fails", contractProblems({ ...good, decision: good.decision.replace("accessibilityLabel={props.accessibilityLabel ?? props.title}", "") }).length > 0, true],
    ["DecisionCard countdown timer missing fails", contractProblems({ ...good, decision: good.decision.replace("setInterval(tick, 100)", "setTimeout(tick, 100)") }).length > 0, true],
    ["DecisionCard timer cleanup missing fails", contractProblems({ ...good, decision: good.decision.replace("cleanup(stopTimer);", "") }).length > 0, true],
    ["DecisionCard expire guard missing fails", contractProblems({ ...good, decision: good.decision.replace(/if \(expiredFor !== deadline\)/, "if (true)") }).length > 0, true],
    ["DecisionCard paused freeze missing fails", contractProblems({ ...good, decision: good.decision.replace("effectiveDeadline = Date.now() + frozenRemaining;", "") }).length > 0, true],
    ["DecisionCard typing pause guard missing fails", contractProblems({ ...good, decision: good.decision.replace("if (wantPause() || ownedPause || paused()) return;", "") }).length > 0, true],
    ["DecisionCard typing resume ownership guard missing fails", contractProblems({ ...good, decision: good.decision.replace("if (!wanted && !ownedPause) return;", "") }).length > 0, true],
    ["DecisionCard adjusting defer missing fails", contractProblems({ ...good, decision: good.decision.replace("if (adjusting()) return;", "") }).length > 0, true],
    ["DecisionCard background resume missing fails", contractProblems({ ...good, decision: good.decision.replace('if (lifecycle() !== "background") return;', "") }).length > 0, true],
    ["DecisionCard unmount resume missing fails", contractProblems({ ...good, decision: good.decision.replace('effect(() => () => { if (!ownedPause) return; pendingMode.set(null); props.onAdjustDeadline?.("resume"); });', "") }).length > 0, true],
    ["DecisionCard settle forget missing fails", contractProblems({ ...good, decision: good.decision.replace('if (status() === "open" && !readOnly()) return;', "") }).length > 0, true],
    ["DecisionCard sensitive masked missing fails", contractProblems({ ...good, decision: good.decision.replace("masked={props.masked()}", "") }).length > 0, true],
    ["DecisionCard sensitive labels missing fails", contractProblems({ ...good, decision: good.decision.replace("showSensitive: \"Show answer\", hideSensitive: \"Hide answer\", sensitiveHint: \"Masked.\", ", "") }).length > 0, true],
    ["DecisionCard row height changed fails", contractProblems({ ...good, decision: good.decision.replace("const ROW_HEIGHT = 56;", "const ROW_HEIGHT = 44;") }).length > 0, true],
    ["DecisionCard row radius not concentric fails", contractProblems({ ...good, decision: good.decision.replace("const ROW_RADIUS = concentric(CARD_RADIUS, CARD_PADDING);", "const ROW_RADIUS = 12;") }).length > 0, true],
    ["DecisionCard recommended marker missing fails", contractProblems({ ...good, decision: good.decision.replace("<Text>{option.recommended}</Text>", "") }).length > 0, true],
    ["DecisionCard cursor marker missing fails", contractProblems({ ...good, decision: good.decision.replace("`${rowTestID()}-cursor`", "`${rowTestID()}`") }).length > 0, true],
    ["DecisionCard receipt invented field fails", contractProblems({ ...good, decision: good.decision.replace("const stopTimer = () => {};", 'const stopTimer = () => {}; const invented = { answeredBy: "Ada" };') }).length > 0, true],
    ["DecisionCard receipt conditional missing fails", contractProblems({ ...good, decision: good.decision.replace("receipt.answeredBy !== undefined", "true") }).length > 0, true],
    ["DecisionCard cancel status missing fails", contractProblems({ ...good, decision: good.decision.replace('if (st === "cancelled") return "c";', "") }).length > 0, true],
    ["DecisionCard option testID missing fails", contractProblems({ ...good, decision: good.decision.replace("      <View testID={`${prefix()}-option-${option.optionId}`} />\n", "") }).length > 0, true],
    ["DecisionCard hard-coded testID fails", contractProblems({ ...good, decision: good.decision.replace("testID={`${prefix()}-conflict`}", 'testID="decision-card-conflict"') }).length > 0, true],
    ["DecisionCard remaining count wrong fails", contractProblems({ ...good, decision: good.decision.replace("const remainingCount = (): number => (props.questions ?? []).filter((question) => answers()[question.questionId] === undefined).length;", "const remainingCount = (): number => (props.questions ?? []).length;") }).length > 0, true],
    ["DecisionCard skip capability gate missing fails", contractProblems({ ...good, decision: good.decision.replace("const canSkip = () => props.canSkip !== false;", "const canSkip = () => true;") }).length > 0, true],
    ["DecisionCard independent lock missing fails", contractProblems({ ...good, decision: good.decision.replace("const answerable = () => !locked() && status() === \"open\";", "const answerable = () => status() === \"open\";") }).length > 0, true],
    ["DecisionCard i18n import fails", contractProblems({ ...good, decision: 'import { t } from "nsh/i18n";\n' + good.decision }).length > 0, true],
    ["DecisionCard literal hex fails", contractProblems({ ...good, decision: good.decision.replace("const CARD_RADIUS = R.floating;", 'const CARD_RADIUS = "#fff";') }).length > 0, true],
    ["DecisionCard status union wrong fails", contractProblems({ ...good, decision: good.decision.replace('export type DecisionCardStatus = "open" | "answered" | "timeout" | "cancelled";', 'export type DecisionCardStatus = "pending" | "approved" | "denied";') }).length > 0, true],
    ["DecisionCard manifest state lies fails", contractProblems({ ...good, decisionManifest: goodDecisionManifest.replace('states: ["default", "disabled", "loading", "error"]', 'states: ["default"]') }).length > 0, true],
    ["DecisionCard specimen dead state branch fails", contractProblems({ ...good, decisionSpecimen: goodDecisionSpecimen.replace('if (state === "error") return { conflict: t("catalog.spec.ai.decisionConflict") };', 'if (variant === "error") return {};') }).length > 0, true],
    ["DecisionCard barrel export missing fails", contractProblems({ ...good, decisionBarrel: 'export type { DecisionCardLabels } from "./kit/consumer";' }).length > 0, true],

    // Rule (p): ConfirmDialog initial focus on Cancel.
    ["ConfirmDialog OverlayButton ref type missing fails", contractProblems({ ...good, overlays: good.overlays.replace("ref?: ViewRef | ((node: ViewRef) => void);", "ref?: unknown;") }).length > 0, true],
    ["ConfirmDialog OverlayButton ref not forwarded fails", contractProblems({ ...good, overlays: good.overlays.replace("<Button ref={props.ref}>", "<Button>") }).length > 0, true],
    ["ConfirmDialog cancelRef missing fails", contractProblems({ ...good, overlays: good.overlays.replace("let cancelRef: ViewRef | null = null;", "let cancelRef = null;") }).length > 0, true],
    ["ConfirmDialog cancel ref not on Cancel action fails", contractProblems({ ...good, overlays: good.overlays.replace('ref={(node) => {\n    cancelRef = node;\n  }} label={props.cancelLabel ?? "Cancel"}', 'label={props.cancelLabel ?? "Cancel"}') }).length > 0, true],
    ["ConfirmDialog focus effect not keyed on open fails", contractProblems({ ...good, overlays: good.overlays.replace("const open = props.open;", "const open = true;") }).length > 0, true],
    ["ConfirmDialog microtask missing fails", contractProblems({ ...good, overlays: good.overlays.replace("queueMicrotask(() => {", "Promise.resolve().then(() => {") }).length > 0, true],
    ["ConfirmDialog focus guard missing fails", contractProblems({ ...good, overlays: good.overlays.replace("if (!focusPending || !focusOpen) return;", "if (!focusOpen) return;") }).length > 0, true],
    ["ConfirmDialog focusDone marker missing fails", contractProblems({ ...good, overlays: good.overlays.replace("      focusPending = false;\n      focusDone = true;\n      cancelRef?.focus();", "      focusPending = false;\n      cancelRef?.focus();") }).length > 0, true],
    ["ConfirmDialog reschedule guard missing fails", contractProblems({ ...good, overlays: good.overlays.replace("if (lastOpen && focusDone) return;", "if (lastOpen) return;") }).length > 0, true],
    ["ConfirmDialog close reset missing fails", contractProblems({ ...good, overlays: good.overlays.replace("      lastOpen = false;\n      focusDone = false;", "      lastOpen = false;") }).length > 0, true],
    ["ConfirmDialog focus call missing fails", contractProblems({ ...good, overlays: good.overlays.replace("cancelRef?.focus();", "") }).length > 0, true],
    ["ConfirmDialog cleanup missing fails", contractProblems({ ...good, overlays: good.overlays.replace("    return () => {\n      focusPending = false;\n      focusOpen = false;\n    };\n", "") }).length > 0, true],
    ["ConfirmDialog cleanup does not clear focusOpen fails", contractProblems({ ...good, overlays: good.overlays.replace("    return () => {\n      focusPending = false;\n      focusOpen = false;\n    };\n", "    return () => {\n      focusPending = false;\n    };\n") }).length > 0, true],
    ["ConfirmDialog timer added fails", contractProblems({ ...good, overlays: good.overlays.replace("let cancelRef: ViewRef | null = null;", "let cancelRef: ViewRef | null = null; setTimeout(() => {}, 0);") }).length > 0, true],
    ["ConfirmDialog autoFocus false bypass fails", contractProblems({ ...good, overlays: good.overlays.replace("<Dialog open={props.open} layer={props.layer}>", "<Dialog open={props.open} layer={props.layer} autoFocus={false}>") }).length > 0, true],

    // Rule (q): Segmented radio semantics.
    ["Segmented reverted to Tabs fails", contractProblems({ ...good, navigation: good.navigation.replace(/return \([\s\S]*\n  \);\n\}/, 'return <Tabs items={props.items} value={props.value} onChange={props.onChange} variant="pill" accessibilityLabel={props.accessibilityLabel} testID={props.testID} style={props.style} />;\n}') }).length > 0, true],
    ["Segmented tablist role added fails", contractProblems({ ...good, navigation: good.navigation.replace("<BaseRadioGroup axis=", 'role="tablist" <BaseRadioGroup axis=') }).length > 0, true],
    ["Segmented missing RadioGroup fails", contractProblems({ ...good, navigation: good.navigation.replace(/<BaseRadioGroup\b/g, "<View").replace(/<\/BaseRadioGroup>/g, "</View>") }).length > 0, true],
    ["Segmented missing Radio fails", contractProblems({ ...good, navigation: good.navigation.replace(/<BaseRadio\b/g, "<View").replace(/<\/BaseRadio>/g, "</View>") }).length > 0, true],
    ["Segmented missing horizontal axis fails", contractProblems({ ...good, navigation: good.navigation.replace(' axis="horizontal"', "") }).length > 0, true],
    ["Segmented missing accessibilityLabel fails", contractProblems({ ...good, navigation: good.navigation.replace(" accessibilityLabel={props.accessibilityLabel}", "") }).length > 0, true],
    ["Segmented missing checked fails", contractProblems({ ...good, navigation: good.navigation.replace("checked={active()}", "checked={false}") }).length > 0, true],
    ["Segmented missing disabled fails", contractProblems({ ...good, navigation: good.navigation.replace(" disabled={item().disabled}", "") }).length > 0, true],
    ["Segmented ungated onChange fails", contractProblems({ ...good, navigation: good.navigation.replace("if (event.checked) props.onChange(item().id);", "props.onChange(item().id);") }).length > 0, true],
    ["Segmented missing selected pane fails", contractProblems({ ...good, navigation: good.navigation.replace("...(checked ? selected() : {})", "...(checked ? {} : {})") }).length > 0, true],
    ["Segmented non-concentric radius fails", contractProblems({ ...good, navigation: good.navigation.replace("concentric(12, 3)", "9") }).length > 0, true],
    ["Segmented missing well fails", contractProblems({ ...good, navigation: good.navigation.replace("...well()", "") }).length > 0, true],
    ["Segmented segment height changed fails", contractProblems({ ...good, navigation: good.navigation.replace("height: 30", "height: 28") }).length > 0, true],
    ["Segmented label weight changed fails", contractProblems({ ...good, navigation: good.navigation.replace('fontWeight: active() ? "600" : "450"', 'fontWeight: "500"') }).length > 0, true],
    ["Segmented literal hex fails", contractProblems({ ...good, navigation: good.navigation.replace('fontSize: 13,', 'fontSize: 13, color: "#fff",') }).length > 0, true],
    ["Segmented i18n import fails", contractProblems({ ...good, navigation: 'import { t } from "nsh/i18n";\n' + good.navigation }).length > 0, true],

    // Rule (y): Collapsible framed/bare face.
    ["Collapsible missing variant type fails", contractProblems({ ...good, navigation: good.navigation.replace('export type CollapsibleVariant = "framed" | "bare";', "") }).length > 0, true],
    ["Collapsible missing variant prop fails", contractProblems({ ...good, navigation: good.navigation.replace(" variant?: CollapsibleVariant;", "") }).length > 0, true],
    ["Collapsible default variant changed fails", contractProblems({ ...good, navigation: good.navigation.replace('props.variant ?? "framed"', 'props.variant ?? "bare"') }).length > 0, true],
    ["Collapsible bare keeps panel fails", contractProblems({ ...good, navigation: good.navigation.replace('return variant === "bare" ? { ...(style ?? {}) } : { ...panel(), padding: COLLAPSIBLE_FRAME_INSET, ...(style ?? {}) };', 'return { ...panel(), padding: COLLAPSIBLE_FRAME_INSET, ...(style ?? {}) };') }).length > 0, true],
    ["Collapsible bare branch spreads panel fails", contractProblems({ ...good, navigation: good.navigation.replace('return variant === "bare" ? { ...(style ?? {}) } : { ...panel(), padding: COLLAPSIBLE_FRAME_INSET, ...(style ?? {}) };', 'return variant === "bare" ? { ...panel(), ...(style ?? {}) } : { ...panel(), padding: COLLAPSIBLE_FRAME_INSET, ...(style ?? {}) };') }).length > 0, true],
    ["Collapsible framed drops panel fails", contractProblems({ ...good, navigation: good.navigation.replace('return variant === "bare" ? { ...(style ?? {}) } : { ...panel(), padding: COLLAPSIBLE_FRAME_INSET, ...(style ?? {}) };', 'return { ...(style ?? {}) };') }).length > 0, true],
    ["Collapsible framed row non-concentric fails", contractProblems({ ...good, navigation: good.navigation.replace("concentric(R.card, COLLAPSIBLE_FRAME_INSET)", "9") }).length > 0, true],
    ["Collapsible bare row radius not control fails", contractProblems({ ...good, navigation: good.navigation.replace("variant === \"bare\" ? R.control :", "variant === \"bare\" ? 9 :") }).length > 0, true],
    ["Collapsible body spreads panel fails", contractProblems({ ...good, navigation: good.navigation.replace("style={collapsibleFrameStyle(variant(), props.style)}", "style={{ ...panel(), ...(props.style ?? {}) }}") }).length > 0, true],
    ["Collapsible literal hex fails", contractProblems({ ...good, navigation: good.navigation.replace('fontSize: 13.5,', 'fontSize: 13.5, color: "#fff",') }).length > 0, true],
    ["Collapsible trigger drops expanded state fails", contractProblems({ ...good, navigation: good.navigation.replace("accessibilityState={{ expanded: props.open, disabled: props.disabled }}", "") }).length > 0, true],

    // Rule (z): PreviewPanel bounded scroll bay + container-layer modals.
    ["PreviewPanel bay constant changed fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("const BAY_MAX_HEIGHT = 420;", "const BAY_MAX_HEIGHT = 900;") }).length > 0, true],
    ["PreviewPanel bay scroll testID hardcoded fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('testID={`${prefix()}-bay-scroll`}', 'testID="preview-bay-scroll"') }).length > 0, true],
    ["PreviewPanel bay cap dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("maxHeight: BAY_MAX_HEIGHT, ", "") }).length > 0, true],
    ["PreviewPanel bay min height dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("minHeight: BAY_MIN_HEIGHT, ", "") }).length > 0, true],
    ["PreviewPanel root flex chain dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("flexGrow: 1, flexShrink: 1, minHeight: 0", "") }).length > 0, true],
    ["DialogLayer type missing fails", contractProblems({ ...good, overlays: good.overlays.replace('export type DialogLayer = "window" | "container";', "") }).length > 0, true],
    ["DialogProps layer prop missing fails", contractProblems({ ...good, overlays: good.overlays.replace("export interface DialogProps { layer?: DialogLayer; }", "export interface DialogProps {}") }).length > 0, true],
    ["SheetProps layer prop missing fails", contractProblems({ ...good, overlays: good.overlays.replace("  layer?: DialogLayer;\n", "") }).length > 0, true],
    ["ScopedDialog absolute layer dropped fails", contractProblems({ ...good, overlays: good.overlays.replace('style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, flexDirection: "column" }}', 'style={{ flexDirection: "column" }}') }).length > 0, true],
    ["ScopedDialog backdrop press dropped fails", contractProblems({ ...good, overlays: good.overlays.replace("      <View testID={props.testID ? `${props.testID}-backdrop` : undefined} onPress={close} />", "      <View />") }).length > 0, true],
    ["ScopedDialog escape bind dropped fails", contractProblems({ ...good, overlays: good.overlays.replace('stop = keymap.bind("escape", close);', "stop = undefined;") }).length > 0, true],
    ["Dialog container branch dropped fails", contractProblems({ ...good, overlays: good.overlays.replace('props.layer === "container"', "false") }).length > 0, true],
    ["Dialog native BaseDialog dropped fails", contractProblems({ ...good, overlays: good.overlays.replace("else={<BaseDialog open={props.open} style={[{ ...popover(), margin: \"auto\" }]} />}", "else={<View />}") }).length > 0, true],
    ["ConfirmDialog layer not forwarded fails", contractProblems({ ...good, overlays: good.overlays.replace("<Dialog open={props.open} layer={props.layer}>", "<Dialog open={props.open}>") }).length > 0, true],
    ["ScopedSheet backdrop press dropped fails", contractProblems({ ...good, overlays: good.overlays.replace("      <View testID={props.testID ? `${props.testID}-backdrop` : undefined} onPress={props.onClose} />", "      <View />") }).length > 0, true],
    ["ScopedDialog focus dropped fails", contractProblems({ ...good, overlays: good.overlays.replace('  effect(() => { closeRef?.focus(); });\n', '', 1) }).length > 0, true],
    ["ScopedSheet absolute layer dropped fails", contractProblems({ ...good, overlays: good.overlays.replace('style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}', 'style={{ top: 0, left: 0, right: 0, bottom: 0 }}') }).length > 0, true],
    ["PreviewPanel bay overflow hidden dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('flexShrink: 1, overflow: "hidden", flexDirection: "column"', 'flexShrink: 1, flexDirection: "column"') }).length > 0, true],
    ["PreviewPanel mid row flex dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('flexDirection: narrow() ? "column" : "row", alignItems: "flex-start", flex: 1, minHeight: 0, width: "100%", gap: 14', 'flexDirection: narrow() ? "column" : "row", alignItems: "flex-start", width: "100%", gap: 14') }).length > 0, true],
    ["PreviewPanel right column flex dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('flex: 1, minHeight: 0, alignSelf: "stretch", width: narrow() ? "100%" : undefined, gap: 14', 'width: narrow() ? "100%" : undefined, gap: 14') }).length > 0, true],
    ["PreviewPanel rail stretched fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('<Panel testID={`${prefix()}-rail-panel`} style={{ ...groundedSurface(token("panel"), BLUR.pane, pageGround()) }}>', '<Panel testID={`${prefix()}-rail-panel`} style={{ alignSelf: "stretch", maxHeight: RAIL_MAX_HEIGHT, flexShrink: 1, ...groundedSurface(token("panel"), BLUR.pane, pageGround()) }}>') }).length > 0, true],
    ["ScopedDialog role/name dropped fails", contractProblems({ ...good, overlays: good.overlays.replace('role={props.role ?? "dialog"} accessibilityLabel={props.title} accessibilityDescription={props.description} ', "") }).length > 0, true],
    ["ScopedSheet escape bind dropped fails", contractProblems({ ...good, overlays: good.overlays.replace('stop = keymap.bind("escape", props.onClose);', "stop = undefined;") }).length > 0, true],
    ["ScopedSheet focus dropped fails", contractProblems({ ...good, overlays: good.overlays.replace("  effect(() => { closeRef?.focus(); });\n  effect(() => { let stop; try { stop = keymap.bind(\"escape\", props.onClose);", "  effect(() => { let stop; try { stop = keymap.bind(\"escape\", props.onClose);") }).length > 0, true],
    ["ScopedSheet insetWindow dropped fails", contractProblems({ ...good, overlays: good.overlays.replace("      <View insetWindow={false}><CloseButton", "      <View><CloseButton") }).length > 0, true],

    // Rule (s): the public PreviewPanel boundary.
    ["PreviewPanel hex literal fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('const narrow = (): boolean => q.narrow(NARROW_WIDTH);', 'const narrow = (): boolean => q.narrow(NARROW_WIDTH); const bad = "#fff";') }).length > 0, true],
    ["PreviewPanel i18n import fails", contractProblems({ ...good, previewPanel: 'import { t } from "nsh/i18n";\n' + good.previewPanel }).length > 0, true],
    ["PreviewPanel demo import fails", contractProblems({ ...good, previewPanel: 'import { PREVIEW_ENTRIES } from "../../preview/manifest";\n' + good.previewPanel }).length > 0, true],
    ["PreviewPanel demo catalog reference fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('const entries = (): readonly PreviewCatalogEntry[] => props.entries ?? [];', 'const entries = (): readonly PreviewCatalogEntry[] => PREVIEW_ENTRIES;') }).length > 0, true],
    ["PreviewPanel non-prop catalog read fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('const entries = (): readonly PreviewCatalogEntry[] => props.entries ?? [];', 'const entries = (): readonly PreviewCatalogEntry[] => [];') }).length > 0, true],
    ["PreviewPanel hardcoded testID fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('testID={`${prefix()}-bay`}', 'testID="preview-bay"') }).length > 0, true],
    ["PreviewPanel missing no-renderer failure fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('<Text>{labels().noRenderer(current.id)}</Text>', '') }).length > 0, true],
    ["PreviewPanel missing narrow breakpoint fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('const NARROW_WIDTH = 820;', 'const NARROW_WIDTH = 640;') }).length > 0, true],
    ["PreviewPanel missing search fallback fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('const url = UrlScheme.url();', 'const url = null;').replace('((globalThis as { location?: { search?: string } }).location?.search ?? "")', '""') }).length > 0, true],
    ["PreviewPanel missing catalog sync fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('const key = catalogKey();', 'const key = "fixed";').replace('if (key === lastCatalogKey) return;', 'if (key === lastCatalogKey) { entryId.set("stale"); return; }') }).length > 0, true],
    ["PreviewPanel missing explicit support check fails", contractProblems({ ...good, previewCatalog: good.previewCatalog.replace('return entry.states.includes(state);', 'return true;') }).length > 0, true],
    ["PreviewPanel missing generic explanation fallback fails", contractProblems({ ...good, previewCatalog: good.previewCatalog.replace('return entry.explanations?.[state] ?? generic;', 'return entry.explanations?.[state] ?? "";') }).length > 0, true],
    ["PreviewPanel missing synthetic group fails", contractProblems({ ...good, previewCatalog: good.previewCatalog.replace('return [{ synthetic: true, label: otherLabel, }];', 'return [];') }).length > 0, true],
    ["PreviewPanel missing theme guard fails", contractProblems({ ...good, previewCatalog: good.previewCatalog.replace('return theme === "light" || theme === "dark" ? theme : null;', 'return theme;') }).length > 0, true],
    ["PreviewPanel index missing export fails", contractProblems({ ...good, previewIndex: good.previewIndex.replace(' export { PreviewPanel } from "./panel";', '') }).length > 0, true],
    ["PreviewPanel barrel export missing fails", contractProblems({ ...good, previewBarrel: good.previewBarrel.replace('PreviewPanel, ', '') }).length > 0, true],
    ["PreviewPanel manifest cover lie fails", contractProblems({ ...good, previewManifest: goodPreviewManifest.replace('covers: ["PreviewPanel"]', 'covers: ["Other"]') }).length > 0, true],
    ["PreviewPanel specimen missing empty catalog fails", contractProblems({ ...good, previewSpecimen: goodPreviewSpecimen.replace('entries={[]}', 'entries={hostEntries}') }).length > 0, true],
    ["PreviewPanel demo panel bypass fails", contractProblems({ ...good, previewDemoPanel: goodPreviewDemoPanel.replace(/<PreviewPanel[\s\S]*?\/>/, '<View testID="preview-rail-panel" />') }).length > 0, true],
    ["PreviewPanel demo helper bypass fails", contractProblems({ ...good, previewDemoHelpers: goodPreviewDemoHelpers.replace('return previewFilterEntries(entries, query);', 'const searchText = () => ""; return entries;') }).length > 0, true],
    ["PreviewPanel side-effect i18n import fails", contractProblems({ ...good, previewPanel: 'import "nsh/i18n";\n' + good.previewPanel }).length > 0, true],
    ["PreviewPanel dynamic i18n import fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('const scenarioKey =', 'const localePack = import("nsh/i18n"); const scenarioKey =') }).length > 0, true],
    ["PreviewPanel side-effect demo import fails", contractProblems({ ...good, previewPanel: 'import "../../preview/manifest";\n' + good.previewPanel }).length > 0, true],
    ["PreviewPanel ../preview import fails", contractProblems({ ...good, previewPanel: 'import { helper } from "../preview/helpers";\n' + good.previewPanel }).length > 0, true],
    ["PreviewPanel ../pages import fails", contractProblems({ ...good, previewPanel: 'import { page } from "../pages/registry";\n' + good.previewPanel }).length > 0, true],
    ["PreviewPanel dynamic demo import fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('const scenarioKey =', 'const demo = import("../../preview/manifest"); const scenarioKey =') }).length > 0, true],
    ["PreviewPanel external package import fails", contractProblems({ ...good, previewPanel: 'import { x } from "lodash";\n' + good.previewPanel }).length > 0, true],
    ["PreviewPanel fourth-file boundary leak fails", contractProblems({ ...good, previewFiles: { ...good.previewFiles, "src/sg/preview/extra.ts": 'import { manifest } from "../../preview/manifest";\n' + good.previewPanel } }).length > 0, true],
    ["PreviewPanel fourth-file i18n leak fails", contractProblems({ ...good, previewFiles: { ...good.previewFiles, "src/sg/preview/extra.ts": 'import { t } from "nsh/i18n";\nexport const x = t;' } }).length > 0, true],
    ["PreviewPanel nested fourth-file i18n leak fails", contractProblems({ ...good, previewFiles: { ...good.previewFiles, "src/sg/preview/nested/leak.ts": 'import { t } from "nsh/i18n";\nexport const x = t;' } }).length > 0, true],
    ["PreviewPanel fourth-file valid public import passes", contractProblems({ ...good, previewFiles: { ...good.previewFiles, "src/sg/preview/extra.ts": 'import { Icon } from "../Icon";\nimport { token } from "nsh";\nexport const x = Icon;' } }).length === 0, true],
    ["PreviewPanel string literal import-looking text passes", contractProblems({ ...good, previewPanel: 'export const z = "export { t } from \'nsh/i18n\'";\nexport const y = "import \'something\'";\n' + good.previewPanel }).length === 0, true],
    ["PreviewPanel regex literal with slashes does not mask i18n import fails", contractProblems({ ...good, previewPanel: 'const re = /\\/\\//; import { t } from "nsh/i18n";\n' + good.previewPanel }).length > 0, true],
    ["PreviewPanel nsh/i18n query specifier fails", contractProblems({ ...good, previewPanel: 'import { t } from "nsh/i18n?raw";\n' + good.previewPanel }).length > 0, true],
    ["PreviewPanel nsh/../i18n malformed specifier fails", contractProblems({ ...good, previewPanel: 'import { t } from "nsh/../i18n";\n' + good.previewPanel }).length > 0, true],
    ["PreviewPanel require i18n fails", contractProblems({ ...good, previewPanel: 'const pack = require("nsh/i18n");\n' + good.previewPanel }).length > 0, true],
    ["PreviewPanel non-literal dynamic i18n import fails", contractProblems({ ...good, previewPanel: 'const name = "i18n"; const pack = import(`nsh/${name}`);\n' + good.previewPanel }).length > 0, true],
    ["PreviewPanel renderer identity missing fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('const scenarioKey = (): string => `${entry()?.id ?? ""}:${variant()?.id ?? ""}:${state()}:${locale()}:${rendererId(renderer())}`;', 'const scenarioKey = (): string => `${entry()?.id ?? ""}:${variant()?.id ?? ""}:${state()}:${locale()}`;') }).length > 0, true],
    ["PreviewPanel otherCategory not passed to grouping fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('previewGroupEntries(filtered(), categories(), labels().otherCategory)', 'previewGroupEntries(filtered(), categories())').replace('label: labels().otherCategory', 'label: "Other"') }).length > 0, true],
    ["PreviewPanel otherCategory label missing from catalog fails", contractProblems({ ...good, previewCatalog: good.previewCatalog.replace('readonly otherCategory: string;', '') }).length > 0, true],
    ["PreviewPanel otherLabel override missing fails", contractProblems({ ...good, previewCatalog: good.previewCatalog.replace(', otherLabel: string = PREVIEW_OTHER_CATEGORY.label', '') }).length > 0, true],
    ["PreviewPanel onEntryIntent prop missing fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('readonly onEntryIntent?: (entryId: string) => void;\n', '') }).length > 0, true],
    ["PreviewPanel rail hover intent missing fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('onMouseEnter={props.onIntent} onFocusIn={props.onIntent}', '') }).length > 0, true],
    ["PreviewPanel rail row intent wiring missing fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('onIntent={props.onEntryIntent ? () => props.onEntryIntent?.(item().id) : undefined}', 'onIntent={undefined}') }).length > 0, true],
    ["PreviewPanel picker open intent missing fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('if (open && current) props.onEntryIntent?.(current.id);', '') }).length > 0, true],
    ["PreviewPanel select intent missing fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('props.onEntryIntent?.(next.id);\n', '') }).length > 0, true],
    ["PreviewPanel demo onEntryIntent missing fails", contractProblems({ ...good, previewDemoPanel: goodPreviewDemoPanel.replace(' onEntryIntent={(id) => void preloadSpecimen(id)}', '') }).length > 0, true],
    // Rule (af): PreviewPanel variant → state sync (fix-sg-preview-variant-state, issue #215).
    ["previewVariantState helper missing fails", contractProblems({ ...good, previewCatalog: good.previewCatalog.replace(/export function previewVariantState\([\s\S]*?\n\}/, "") }).length > 0, true],
    ["previewVariantState validation dropped fails", contractProblems({ ...good, previewCatalog: good.previewCatalog.replace('return typeof raw === "string" && isPreviewStateId(raw) ? raw : undefined;', "return raw as PreviewStateId | undefined;") }).length > 0, true],
    ["previewVariantState non-string accepted fails", contractProblems({ ...good, previewCatalog: good.previewCatalog.replace('typeof raw === "string" && isPreviewStateId(raw)', "isPreviewStateId(String(raw))") }).length > 0, true],
    ["previewVariantState props read dropped fails", contractProblems({ ...good, previewCatalog: good.previewCatalog.replace('const raw = variant?.props?.previewState;', "const raw = undefined;") }).length > 0, true],
    ["PreviewPanel syncStateToVariant prop missing fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("  readonly syncStateToVariant?: boolean;\n", "") }).length > 0, true],
    ["PreviewPanel syncStateToVariant default flipped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("const syncStateToVariant = (): boolean => props.syncStateToVariant === true;", "const syncStateToVariant = (): boolean => props.syncStateToVariant !== false;") }).length > 0, true],
    ["PreviewPanel variant picker sync dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("const mapped = previewVariantState(chosen);", "const mapped = undefined;") }).length > 0, true],
    ["PreviewPanel variant picker entry.states check dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace(" && current.states.includes(mapped)", "") }).length > 0, true],
    ["PreviewPanel variant picker stateId sync dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("variantId.set(value); stateId.set(mapped);", "variantId.set(value);") }).length > 0, true],
    ["PreviewPanel variant picker sync not batched fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("batch(() => { variantId.set(value); stateId.set(mapped); });", "variantId.set(value); stateId.set(mapped);") }).length > 0, true],
    ["PreviewPanel variant picker chosen variant not resolved fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("const chosen = current ? current.variants.find((item) => item.id === value) : undefined;", "const chosen = undefined;") }).length > 0, true],
    ["PreviewPanel previewVariantState import dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('import { previewVariantState } from "./catalog";\n', '') }).length > 0, true],
    ["PreviewPanel index previewVariantState export dropped fails", contractProblems({ ...good, previewIndex: good.previewIndex.replace('previewVariantState, ', '') }).length > 0, true],
    ["PreviewPanel barrel previewVariantState export dropped fails", contractProblems({ ...good, previewBarrel: good.previewBarrel.replace('previewVariantState, ', '') }).length > 0, true],
    // BubbleReactions in-flow (rule (u))
    ["BubbleReactions absolute overlay fails", contractProblems({ ...good, ai: good.ai.replace('return <View testID={props.testID} style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4, padding: 2,', 'return <View testID={props.testID} style={{ position: "absolute", flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4, padding: 2,') }).length > 0, true],
    ["BubbleReactions translate fails", contractProblems({ ...good, ai: good.ai.replace('const align = () => props.align;', 'const align = () => props.align; const lift = { transform: [{ translateY: 20 }] };') }).length > 0, true],
    ["BubbleReactions string translate fails", contractProblems({ ...good, ai: good.ai.replace('const align = () => props.align;', 'const align = () => props.align; const lift = { transform: "translateY(20px)" };') }).length > 0, true],
    ["BubbleReactions edge pin fails", contractProblems({ ...good, ai: good.ai.replace('padding: 2, width: "fit-content"', 'padding: 2, bottom: 0, left: 12, width: "fit-content"') }).length > 0, true],
    ["BubbleReactions float zIndex fails", contractProblems({ ...good, ai: good.ai.replace('padding: 2, width: "fit-content"', 'padding: 2, zIndex: 10, width: "fit-content"') }).length > 0, true],
    ["BubbleReactions nested padding fails", contractProblems({ ...good, ai: good.ai.replace('padding: 2, width: "fit-content"', 'paddingHorizontal: 6, paddingVertical: 2, width: "fit-content"') }).length > 0, true],
    ["BubbleReactions missing wrap fails", contractProblems({ ...good, ai: good.ai.replace('flexWrap: "wrap", ', '') }).length > 0, true],
    ["BubbleReactions small button fails", contractProblems({ ...good, ai: good.ai.replace('minHeight: 28, paddingHorizontal: 8, paddingVertical: 4,', 'minHeight: 24, paddingHorizontal: 4, paddingVertical: 2,') }).length > 0, true],
    ["BubbleReactions missing button shrink fails", contractProblems({ ...good, ai: good.ai.replace('maxWidth: "100%", minWidth: 0, flexShrink: 1, ', '') }).length > 0, true],
    ["BubbleReactions 14 pt label fails", contractProblems({ ...good, ai: good.ai.replace('fontSize: 13, lineHeight: 18, color: token("foreground")', 'fontSize: 14, lineHeight: 20, color: token("foreground")') }).length > 0, true],
    ["BubbleReactions non-tabular count fails", contractProblems({ ...good, ai: good.ai.replace('fontVariant: ["tabular-nums"], color: token("muted-foreground")', 'color: token("muted-foreground")') }).length > 0, true],
    ["BubbleReactions dropped selected pane fails", contractProblems({ ...good, ai: good.ai.replace('reaction().active ? selected() : {}', '{}') }).length > 0, true],
    ["BubbleReactions dropped label/count name fails", contractProblems({ ...good, ai: good.ai.replace('accessibilityLabel={`${reaction().label}${reaction().count !== undefined ? `, ${reaction().count}` : ""}`}', 'accessibilityLabel={reaction().label}') }).length > 0, true],
    ["BubbleReactions side-based alignment default fails", contractProblems({ ...good, ai: good.ai.replace('const align = () => props.align;', 'const side = () => props.side ?? "bottom"; const align = () => props.align ?? (side() === "top" ? "start" : undefined);') }).length > 0, true],
    ["BubbleReactions dropped edge recipe fails", contractProblems({ ...good, ai: good.ai.replace('boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 -1px 0 ${token("popover-under")}, 0 0 0 1px ${token("popover-edge")}, 0 1px 2px ${token("glass-contact")}`', 'boxShadow: `0 24px 60px -18px ${token("glass-shade")}, 0 6px 16px -6px ${token("glass-lift")}`') }).length > 0, true],
    ["BubbleReactions literal hex fails", contractProblems({ ...good, ai: good.ai.replace('...surfaceStyle(token("popover"), BLUR.pane)', 'backgroundColor: "#ffffff", ...surfaceStyle(token("popover"), BLUR.pane)') }).length > 0, true],
    ["Bubble align context missing fails", contractProblems({ ...good, ai: good.ai.replace('<BubbleAlignContext.Provider value={align}>', '<View>').replace('</BubbleAlignContext.Provider>', '</View>') }).length > 0, true],
    ["BubbleContent align context default missing fails", contractProblems({ ...good, ai: good.ai.replace('const parentAlign = BubbleAlignContext(); const align = () => props.align ?? parentAlign();', 'const align = () => props.align ?? "start";') }).length > 0, true],
    ["BubbleReactions valid fixture passes", contractProblems(good).length, 0],
    // Rule (w): progressive-blur ramps (fix-sg-progressive-blur-ramps).
    ["ProgressiveBlur last-layer mask not clipped fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("`linear-gradient(${axis}, transparent ${start}%, black 100%)`", "`linear-gradient(${axis}, transparent ${start}%, black ${p2((k + 1) * band)}%, transparent ${p2((k + 2) * band)}%)`") }).length > 0, true],
    ["ProgressiveBlur plateau mask missing fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("black ${p2((k + 1) * band)}%, black ${p2((k + 2) * band)}%, transparent ${p2((k + 3) * band)}%", "black ${p2((k + 1) * band)}%") }).length > 0, true],
    ["ProgressiveBlur blur not doubling fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("const blur = p2(maxBlur / 2 ** (count - 1 - k));", "const blur = p2(maxBlur);") }).length > 0, true],
    ["ProgressiveBlur band not derived from count fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("const band = 100 / count;", "const band = 20;") }).length > 0, true],
    ["ProgressiveBlur extra old ramp mask fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace(": `linear-gradient(${axis}, transparent ${start}%, black ${p2((k + 1) * band)}%, black ${p2((k + 2) * band)}%, transparent ${p2((k + 3) * band)}%)`;", ": `linear-gradient(${axis}, transparent ${start}%, black ${p2((k + 1) * band)}%)`;") }).length > 0, true],
    ["rampProgress bottom formula dropped fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("(input.contentHeight - (offset + input.viewportHeight)) / input.height", "offset / input.height") }).length > 0, true],
    ["rampProgress no top/bottom split fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('input.dir === "bottom" || input.dir === "right" ? (input.contentHeight - (offset + input.viewportHeight)) / input.height : offset / input.height', "offset / input.height") }).length > 0, true],
    ["rampProgress no clamp fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("Math.round(Math.min(1, Math.max(0, raw)) * 1000) / 1000", "raw") }).length > 0, true],
    ["rampProgress always not 1 fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('if (input.mode === "always") return 1;', 'if (input.mode === "always") return 0;') }).length > 0, true],
    ["rampProgress off not 0 fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('if (input.mode === "off") return 0;', 'if (input.mode === "off") return 1;') }).length > 0, true],
    ["rampMounted always unmounted fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('if (input.mode === "always") return true;', 'if (input.mode === "always") return false;') }).length > 0, true],
    ["rampMounted off mounted fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace(/export function rampMounted([\s\S]*?)if \(input\.mode === "off"\) return false;/, "export function rampMounted$1if (input.mode === \"off\") return true;") }).length > 0, true],
    ["rampMounted slack dropped fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace(/export function rampMounted([\s\S]*?)\+ 1/, "export function rampMounted$1") }).length > 0, true],
    ["ProgressiveBlur reveal prop missing fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("reveal?: () => number;", "") }).length > 0, true],
    ["ProgressiveBlur dir prop missing fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("dir?: PBDirection; ", "").replace("dir?: PBDirection };", "};") }).length > 0, true],
    ["ProgressiveBlur translate reveal missing fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("translate: revealTranslate(dir(), progress())", "opacity: progress()") }).length > 0, true],
    ["ProgressiveBlur reveal motion missing fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('...motion(MOTION.base, MOTION.ease, "transform, opacity")', "...motion(MOTION.base, MOTION.ease, \"opacity\")") }).length > 0, true],
    ["ProgressiveBlur opacity fade fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("translate: revealTranslate(dir(), progress())", "opacity: progress()") }).length > 0, true],
    ["ProgressiveBlur accessibility progress readout missing fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("accessibilityValue={props.reveal ? { text: progress().toFixed(2) } : undefined}", "") }).length > 0, true],
    ["ProgressiveBlur revealTranslate missing fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("function revealTranslate(dir: PBDirection, progress: number): string {", "function translateFor(dir: PBDirection, progress: number): string {").replace("revealTranslate(dir(), progress())", "translateFor(dir(), progress())") }).length > 0, true],
    ["sidebarRampFor boolean contract broken fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("export function sidebarRampFor(input: SidebarRampInput): { top: boolean; bottom: boolean } {", "export function sidebarRampFor(input: SidebarRampInput): number {") }).length > 0, true],
    // shell-core + shells + PreviewPanel rail
    ["SidebarBlurRamps boolean toggle fails", contractProblems({ ...good, shellCore: good.shellCore.replace("<If when={props.blur.mounted()}>", "<If when={props.blur.ramps().top}>") }).length > 0, true],
    ["SidebarBlurRamps dir missing fails", contractProblems({ ...good, shellCore: good.shellCore.replace(' dir="top"', '') }).length > 0, true],
    ["SidebarBlurRamps progress reveal dropped fails", contractProblems({ ...good, shellCore: good.shellCore.replace('reveal={() => props.blur.progress("top", topHeight())}', 'reveal={() => 1}') }).length > 0, true],
    ["useSidebarBlur mounted missing fails", contractProblems({ ...good, shellCore: good.shellCore.replace("const mounted = () => rampMounted(state());", "const mounted = () => true;").replace("ramps, mounted, progress, rows", "ramps, rows") }).length > 0, true],
    ["rail reveal dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('reveal={() => railProgress("top")}', "") }).length > 0, true],
    ["rail initial reveal progress wrong fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('reveal={() => railProgress("bottom")}', 'reveal={() => 0}') }).length > 0, true],
    // Rule (w) regression: host-surface grounding, no injected base Views.
    ["groundedFill opaque background dropped fails", contractProblems({ ...good, ground: good.ground.replace('backgroundColor: token("background"),', "backgroundColor: undefined,") }).length > 0, true],
    ["groundedFill flat gradients dropped fails", contractProblems({ ...good, ground: good.ground.replace('backgroundImage: layers.map((layer) => `linear-gradient(${layer}, ${layer})`).join(", ")', "backgroundImage: layers.join(\", \")") }).length > 0, true],
    ["groundedFill fill-under-ground order fails", contractProblems({ ...good, ground: good.ground.replace("const layers = [fill, ...ground];", "const layers = [...ground, fill];") }).length > 0, true],
    ["groundedSurface blur gate dropped fails", contractProblems({ ...good, ground: good.ground.replace("return { ...groundedFill(fill, ground), ...blurStyle(blur) };", "return { ...groundedFill(fill, ground) };") }).length > 0, true],
    ["groundedSurface grounded fill dropped fails", contractProblems({ ...good, ground: good.ground.replace("return { ...groundedFill(fill, ground), ...blurStyle(blur) };", "return { ...blurStyle(blur) };") }).length > 0, true],
    ["PageGroundProvider missing fails", contractProblems({ ...good, ground: good.ground.replace("<PageGroundContext.Provider value={props.layers}>", "<View>") }).length > 0, true],
    ["progressive-blur rampBaseStyle resurrected fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur + '\nexport function rampBaseStyle(layers) { return { backgroundColor: token("background") }; }' }).length > 0, true],
    ["shell-core SidebarBlurBase resurrected fails", contractProblems({ ...good, shellCore: good.shellCore.replace('export function PagedContent', 'export function SidebarBlurBase(props) { return <View />; }\nexport function PagedContent') }).length > 0, true],
    ["shell-core dead PageGroundProvider child fails", contractProblems({ ...good, shellCore: good.shellCore.replace("ground={props.ground ?? (() => [])}>{props.body()}</PageStack>", "><PageGroundProvider layers={props.ground ?? (() => [])}>{props.body()}</PageGroundProvider></PageStack>") }).length > 0, true],
    ["shell-core PageStack ground prop dropped fails", contractProblems({ ...good, shellCore: good.shellCore.replaceAll(" ground={props.ground ?? (() => [])}", "") }).length > 0, true],
    ["PageStack ground prop missing fails", contractProblems({ ...good, pageTransition: good.pageTransition.replace("  ground?: () => readonly string[];\n", "") }).length > 0, true],
    ["PageStack provider outside renderPage fails", contractProblems({ ...good, pageTransition: good.pageTransition.replace("<PageGroundProvider layers={props.ground}>\n        {() => (props.renderPage ? props.renderPage(id) : props.children)}\n      </PageGroundProvider>", "() => (props.renderPage ? props.renderPage(id) : props.children)") }).length > 0, true],
    ["PageStack eager provider child fails", contractProblems({ ...good, pageTransition: good.pageTransition.replace("{() => (props.renderPage ? props.renderPage(id) : props.children)}", "{props.renderPage ? props.renderPage(id) : props.children}") }).length > 0, true],
    ["PageStack clone not grounded fails", contractProblems({ ...good, pageTransition: good.pageTransition.replace("{outgoing() !== null ? groundWrapped(outgoing() as string) : null}", "{outgoing() !== null ? props.renderPage?.(outgoing() as string) : null}") }).length > 0, true],
    ["PageStack live page not grounded fails", contractProblems({ ...good, pageTransition: good.pageTransition.replace('<View testID="sg-page-shared">{groundWrapped(id())}</View>', '<View testID="sg-page-shared">{props.renderPage ? props.renderPage(id()) : props.children}</View>') }).length > 0, true],
    ["AppShell overlay base View resurrected fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell + '\nconst x = <SidebarBlurBase idPrefix="sg" />;' } }).length > 0, true],
    ["NativeShell rampBaseStyle resurrected fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell + '\nconst x = rampBaseStyle([token("sidebar")]);' } }).length > 0, true],
    ["UnifiedShell grounded surface dropped fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('{ ...groundedSurface(sidebarFill(false), BLUR.pane, []) }', '{ backgroundColor: sidebarFill(false), backdropFilter: BLUR.pane }') } }).length > 0, true],
    ["AppShell page ground dropped fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('<PagedContent ground={() => (floating() ? [token("card")] : [])} />', '') } }).length > 0, true],
    ["NativeShell page ground dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('<PagedContent ground={() => (floating() ? [token("card")] : [contentFillFor()])} />', '') } }).length > 0, true],
    ["UnifiedShell page ground dropped fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('<PagedContent ground={() => (floating() ? [token("card")] : [contentFillFor()])} />', '') } }).length > 0, true],
    ["PreviewPanel rail base View resurrected fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('<Panel testID={`${prefix()}-rail-panel`}', 'const railBaseLayers = () => [token("card")];\n      <View testID={`${prefix()}-rail-blur-base-top`} style={rampBaseStyle(railBaseLayers())} />\n      <Panel testID={`${prefix()}-rail-panel`}') }).length > 0, true],
    ["PreviewPanel rail grounded surface dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('style={{ ...groundedSurface(token("panel"), BLUR.pane, pageGround()) }}', '') }).length > 0, true],
    ["ProgressiveBlur page base View resurrected fails", contractProblems({ ...good, pbPage: good.pbPage + '\nconst x = <View testID="pb-stage-base" style={rampBaseStyle([token("card")])} />;' }).length > 0, true],
    ["ProgressiveBlur page groundedFill dropped fails", contractProblems({ ...good, pbPage: good.pbPage.replace('...groundedFill(token("field"), [token("card")]), ', '') }).length > 0, true],
    ["Layout page groundedFill dropped fails", contractProblems({ ...good, layoutPage: good.layoutPage.replace('...groundedFill(token("panel"), [token("card")]), ', '') }).length > 0, true],
    ["shell specimen base View resurrected fails", contractProblems({ ...good, shellSpecimen: good.shellSpecimen + '\nconst x = <View testID="preview-blur-base" style={rampBaseStyle([token("card")])} />;' }).length > 0, true],
    ["shell specimen groundedFill dropped fails", contractProblems({ ...good, shellSpecimen: good.shellSpecimen.replace('...groundedFill(token("field"), [token("card")])', 'backgroundColor: token("field")') }).length > 0, true],
    // Rule (x): opaque non-native drawer/overlay fallback, Android always blur-less (nsh#8715), back routing.
    ["backdropBlurAvailable drops Android no-blur fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('if (platform.os === "linux" || platform.os === "android" || platform.idiom === "terminal") return false;', 'if (platform.os === "linux" || platform.idiom === "terminal") return false;') }).length > 0, true],
    ["backdropBlurAvailable keeps Android API 31 gate fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('if (platform.os === "linux" || platform.os === "android" || platform.idiom === "terminal") return false;', 'if (platform.os === "linux" || platform.idiom === "terminal") return false; if (platform.os === "android") return androidApiLevel() >= 31;') }).length > 0, true],
    ["backdropBlurAvailable drops Linux fallback fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('if (platform.os === "linux" || platform.os === "android" || platform.idiom === "terminal") return false;', 'if (platform.os === "android" || platform.idiom === "terminal") return false;') }).length > 0, true],
    ["buildRows ignores blur-less host fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('const mode: PBMode = liveBlurBlocked() ? "fallback" : (opts.mode ?? nativeMode());', 'const mode: PBMode = opts.mode ?? nativeMode();') }).length > 0, true],
    ["blurBlocked drops Android fails", contractProblems({ ...good, blurGate: good.blurGate.replace('return os === "linux" || os === "android" || idiom === "terminal";', 'return os === "linux" || idiom === "terminal";') }).length > 0, true],
    ["materials popover raw backdropFilter fails", contractProblems({ ...good, materials: good.materials.replace('...surfaceStyle(token("popover"), BLUR.pane)', 'backgroundColor: token("popover"), backdropFilter: BLUR.pane') }).length > 0, true],
    ["materials panel raw backdropFilter fails", contractProblems({ ...good, materials: good.materials.replace('...surfaceStyle(token("panel"), BLUR.pane)', 'backgroundColor: token("panel"), backdropFilter: BLUR.pane') }).length > 0, true],
    ["materials floatingChrome ignores blur-less host fails", contractProblems({ ...good, materials: good.materials.replace('opaque || liveBlurBlocked() ?', 'opaque ?') }).length > 0, true],
    ["hudBlurAvailable bypasses blur gate fails", contractProblems({ ...good, materials: good.materials.replace('if (blurBlocked(os)) return false;', 'if (os === "linux") return false;') }).length > 0, true],
    ["hudBlurAvailable stale Android API check fails", contractProblems({ ...good, materials: good.materials.replace('if (blurBlocked(os)) return false;', 'if (blurBlocked(os)) return false; if (os === "android" && majorVersion(version) < 31) return false;') }).length > 0, true],
    ["ai raw popover blur fails", contractProblems({ ...good, ai: good.ai.replace('...surfaceStyle(token("popover"), BLUR.pane)', 'backgroundColor: token("popover"), backdropFilter: BLUR.pane').replaceAll('surfaceStyle(', 'rawSurface(') }).length > 0, true],
    ["solid-ai raw panel blur fails", contractProblems({ ...good, solid: good.solid.replaceAll('surfaceStyle(token("panel"), BLUR.pane)', 'backgroundColor: token("panel"), backdropFilter: BLUR.pane') }).length > 0, true],
    ["liquid nativeMaterialTier Android tier fails", contractProblems({ ...good, liquid: good.liquid.replace('return null; }\nexport const LIQUID_TINT_TABLE', 'if (os === "android") return majorVersion(version) >= 33 ? "interactive" : null; return null; }\nexport const LIQUID_TINT_TABLE') }).length > 0, true],
    ["liquidControl native branch keeps a fill fails", contractProblems({ ...good, liquid: good.liquid.replace('if (effect && !blocked) { return { backgroundColor: "transparent", borderWidth: 0,', 'if (effect && !blocked) { return { ...surfaceStyle(tint, BLUR.pane), backgroundColor: "transparent", borderWidth: 0,') }).length > 0, true],
    ["liquidControl bypasses blur gate fails", contractProblems({ ...good, liquid: good.liquid.replace('...surfaceStyle(fill, BLUR.pane)', 'backgroundColor: fill, backdropFilter: BLUR.pane').replaceAll('surfaceStyle(', 'rawSurface(') }).length > 0, true],
    ["liquidControl native transparent background dropped fails", contractProblems({ ...good, liquid: good.liquid.replace('if (effect && !blocked) { return { backgroundColor: "transparent", borderWidth: 0,', 'if (effect && !blocked) { return { backgroundColor: token("glass-control"), borderWidth: 0,') }).length > 0, true],
    ["liquidControl native borderWidth dropped fails", contractProblems({ ...good, liquid: good.liquid.replace('if (effect && !blocked) { return { backgroundColor: "transparent", borderWidth: 0,', 'if (effect && !blocked) { return { backgroundColor: "transparent", borderWidth: 1,') }).length > 0, true],
    ["liquidControl edge shadow dropped fails", contractProblems({ ...good, liquid: good.liquid.replaceAll('boxShadow: liquidEdgeShadow(dark)', 'boxShadow: "none"') }).length > 0, true],
    ["liquidControl tint bypasses glassTintColor fails", contractProblems({ ...good, liquid: good.liquid.replace('glassTintColor: opts.selected ? token("glass-state") : (opts.tint ?? liquidTint(tone, undefined, dark))', 'backgroundColor: liquidTint(tone, undefined, dark)') }).length > 0, true],
    ["liquidGlassEffect disabled interactive fails", contractProblems({ ...good, liquid: good.liquid.replace('interactive && !disabled ? `${material} interactive` : material', 'interactive ? `${material} interactive` : material') }).length > 0, true],
    ["liquid tint table alpha drifts fails", contractProblems({ ...good, liquid: good.liquid.replace('quiet: { light: 0.56, dark: 0.08 }', 'quiet: { light: 0.64, dark: 0.08 }') }).length > 0, true],
    ["liquid tint cap missing fails", contractProblems({ ...good, liquid: good.liquid.replace('export const LIQUID_GLASS_TINT_MAX = 0.8;', 'export const LIQUID_GLASS_TINT_MAX = 0.95;') }).length > 0, true],
    ["liquid main action cap missing fails", contractProblems({ ...good, liquid: good.liquid.replace('export const LIQUID_GLASS_TINT_MAIN_MAX = 0.9;', 'export const LIQUID_GLASS_TINT_MAIN_MAX = 1;') }).length > 0, true],
    ["liquid edge shadow drops the inset light line fails", contractProblems({ ...good, liquid: good.liquid.replace(', inset 0 0 0 0.5px rgba(255,255,255,0.14)', '') }).length > 0, true],
    ["liquid edge shadow drops the soft shadow fails", contractProblems({ ...good, liquid: good.liquid.replace('0 6px 20px rgba(0,0,0,0.42), ', '').replace('0 6px 20px rgba(0,0,0,0.10)', '') }).length > 0, true],
    ["liquidPopover native fill returns fails", contractProblems({ ...good, liquid: good.liquid.replace('if (effect && !blocked) { return { backgroundColor: "transparent", borderWidth: 0, ...corners(R.card), boxShadow: liquidEdgeShadow(dark), glassEffect: effect, glassTintColor: opts.tint ?? liquidTintFor("menu", dark), ...popupMotion() }; }', 'if (effect && !blocked) { return { ...surfaceStyle(token("popover"), BLUR.pane), backgroundColor: "transparent", borderWidth: 0, ...corners(R.card), boxShadow: liquidEdgeShadow(dark), glassEffect: effect, glassTintColor: opts.tint ?? liquidTintFor("menu", dark), ...popupMotion() }; }') }).length > 0, true],
    ["liquidPopover edge dropped fails", contractProblems({ ...good, liquid: good.liquid.replace('boxShadow: liquidEdgeShadow(dark), glassEffect: effect, glassTintColor: opts.tint ?? liquidTintFor("menu", dark)', 'glassEffect: effect, glassTintColor: opts.tint ?? liquidTintFor("menu", dark)') }).length > 0, true],
    ["liquidPopover menu tint bypasses glassTintColor fails", contractProblems({ ...good, liquid: good.liquid.replace('glassTintColor: opts.tint ?? liquidTintFor("menu", dark)', 'backgroundColor: liquidTintFor("menu", dark)') }).length > 0, true],
    ["liquidPopover interactive glass fails", contractProblems({ ...good, liquid: good.liquid.replace('const effect = liquidGlassEffect(opts.tier, opts.material, false);', 'const effect = liquidGlassEffect(opts.tier, opts.material, true);') }).length > 0, true],
    ["liquidPopover blur tier bypasses gate fails", contractProblems({ ...good, liquid: good.liquid.replace('...surfaceStyle(liquidBlurPopoverFill(), BLUR.pane)', 'backgroundColor: liquidBlurPopoverFill(), backdropFilter: BLUR.pane').replaceAll('surfaceStyle(', 'rawSurface(') }).length > 0, true],
    ["liquidButtonControl disabled dropped fails", contractProblems({ ...good, liquid: good.liquid.replace('disabled: Boolean(opts.disabled)', 'disabled: false') }).length > 0, true],
    ["liquidButtonControl interactive dropped fails", contractProblems({ ...good, liquid: good.liquid.replace('interactive: opts.interactive', 'interactive: true') }).length > 0, true],
    ["liquidButtonControl returns liquidControl dropped fails", contractProblems({ ...good, liquid: good.liquid.replace('export function liquidButtonControl(opts) { return liquidControl({', 'export function liquidButtonControl(opts) { const x = ({') }).length > 0, true],
    ["LiquidButton drops liquidButtonControl call fails", contractProblems({ ...good, liquid: good.liquid.replace('const surface = () => liquidButtonControl({', 'const surface = () => liquidControl({') }).length > 0, true],
    ["LiquidButton disabled wiring dropped fails", contractProblems({ ...good, liquid: good.liquid.replace('liquidButtonControl({ tier, material, shape, tone, tint: props.tint, interactive: props.interactive, disabled: Boolean(props.disabled), selected: props.selected })', 'liquidButtonControl({ tier, material, shape, tone, tint: props.tint, interactive: props.interactive, selected: props.selected })') }).length > 0, true],
    ["LiquidButton interactive wiring dropped fails", contractProblems({ ...good, liquid: good.liquid.replace('liquidButtonControl({ tier, material, shape, tone, tint: props.tint, interactive: props.interactive, disabled: Boolean(props.disabled), selected: props.selected })', 'liquidButtonControl({ tier, material, shape, tone, tint: props.tint, disabled: Boolean(props.disabled), selected: props.selected })') }).length > 0, true],
    ["liquidTintFallback missing fails", contractProblems({ ...good, liquid: good.liquid.replace('function liquidTintFallback(tone, tint) {', 'function tintFallback(tone, tint) {') }).length > 0, true],
    ["SmallWindow Android kept on blur tier fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace('if (host.os === "android") return "fallback";', 'if (host.os === "android") return "android";') }).length > 0, true],
    ["SmallWindowTier keeps android member fails", contractProblems({ ...good, smallWindow: good.smallWindow + '\nexport type SmallWindowTier = "mac26" | "android" | "fallback";' }).length > 0, true],
    ["SmallWindow windowFrameStyle bypasses blur gate fails", contractProblems({ ...good, smallWindow: good.smallWindow.replace('Object.assign(style, blurStyle(material.blur)); if (material.usesGlassEffect && !liveBlurBlocked())', 'style.backdropFilter = material.blur; if (material.usesGlassEffect)') }).length > 0, true],
    ["shell-core sidebarBlurCapable missing fails", contractProblems({ ...good, shellCore: good.shellCore.replace('export function sidebarBlurCapable(explicitNativeGlass?: boolean): boolean { return backdropBlurAvailable() && explicitNativeGlass !== false; }', '') }).length > 0, true],
    ["sidebarBlurCapable drops nativeGlass opt-out fails", contractProblems({ ...good, shellCore: good.shellCore.replace('backdropBlurAvailable() && explicitNativeGlass !== false', 'backdropBlurAvailable()') }).length > 0, true],
    ["AppShell drawerOpaque missing fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('const drawerOpaque = () => !nativeGlass;', '') } }).length > 0, true],
    ["AppShell drawer blur stays on fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('isDrawer() && drawer() && drawerOpaque() ? "off" : props.sidebarBlur', 'props.sidebarBlur') } }).length > 0, true],
    ["AppShell back listener does not close drawer fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('if (isDrawer() && drawer()) { drawer.set(false); return true; }', '') } }).length > 0, true],
    ["AppShell back listener ignores onBack return fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('return props.onBack?.() === true;', 'return false;') } }).length > 0, true],
    ["AppShell onBack prop missing fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('onBack?: () => boolean;', '') } }).length > 0, true],
    ["AppShell BackHandler import missing fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('import { BackHandler } from "nsh/mobile";', '') } }).length > 0, true],
    ["AppShell drawer branch translucent token fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('inDrawer && drawerOpaque() ? { backgroundColor: nativeSidebarTint(true) }', 'inDrawer && drawerOpaque() ? { backgroundColor: token("sidebar") } : {}') } }).length > 0, true],
    ["UnifiedShell overlay branch translucent fill fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('overlayOpaque() ? { backgroundColor: sidebarFill(true) }', 'overlayOpaque() ? { backgroundColor: sidebarFill(false) }') } }).length > 0, true],
    ["NativeShell drawerOpaque missing fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('const drawerOpaque = () => !nativeGlass;', '') } }).length > 0, true],
    ["NativeShell drawer blur stays on fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('mode() === "drawer" && drawer() && drawerOpaque() ? "off" : props.sidebarBlur', 'props.sidebarBlur') } }).length > 0, true],
    ["NativeShell drawer blur drops drawer-mode guard fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('mode() === "drawer" && drawer() && drawerOpaque() ? "off" : props.sidebarBlur', 'drawer() && drawerOpaque() ? "off" : props.sidebarBlur') } }).length > 0, true],
    ["NativeShell drawer wrapper fill missing fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('...(nativeGlass ? {} : { backgroundColor: nativeSidebarTint(true) })', '(nativeGlass ? {} : {})') } }).length > 0, true],
    ["NativeShell back listener does not close drawer fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('if (mode() === "drawer" && drawer()) { drawer.set(false); return true; }', '') } }).length > 0, true],
    ["UnifiedShell overlayOpaque missing fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('const overlayOpaque = () => overlay() && !nativeGlass;', '') } }).length > 0, true],
    ["UnifiedShell overlay blur stays on fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('overlayOpaque() ? "off" : props.sidebarBlur', 'props.sidebarBlur') } }).length > 0, true],
    ["UnifiedShell back listener does not close overlay fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('if (overlay() && pinned()) { pinned.set(false); props.onCollapsedChange?.(true); return true; }', '') } }).length > 0, true],
    ["UnifiedShell back listener does not report onCollapsedChange fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('pinned.set(false); props.onCollapsedChange?.(true); return true;', 'pinned.set(false); return true;') } }).length > 0, true],
    ["Android docs guard stale HUD API 31 line fails", contractProblems({ ...good, docs: { ...good.docs, "AGENTS.md": `${good.docs["AGENTS.md"]}\nAndroid API 31+ keeps the surface blur.\n` } }).length > 0, true],
    ["Android docs guard stale liquid tier row fails", contractProblems({ ...good, docs: { ...good.docs, "INTEGRATION.md": `${good.docs["INTEGRATION.md"]}\n| Android 13+ (API 33+) | \`interactive\`: native material and press swell |\n` } }).length > 0, true],
    ["Android docs guard next-line opaque does not exempt fails", contractProblems({ ...good, docs: { ...good.docs, "AGENTS.md": `${good.docs["AGENTS.md"]}\nAndroid API 31+ keeps the surface blur.\nThe card is opaque.\n` } }).length > 0, true],
    ["Android docs guard web/Android claim fails", contractProblems({ ...good, docs: { ...good.docs, "research/liquid-glass.md": `${good.docs["research/liquid-glass.md"]}\nweb/Android draw it.\n` } }).length > 0, true],
    ["Android docs guard Android 12 claim fails", contractProblems({ ...good, docs: { ...good.docs, "research/liquid-glass.md": `${good.docs["research/liquid-glass.md"]}\nAndroid 12 draws the blur.\n` } }).length > 0, true],
    ["Android docs guard Android 13 claim fails", contractProblems({ ...good, docs: { ...good.docs, "research/liquid-glass.md": `${good.docs["research/liquid-glass.md"]}\n| Android 13 | system blur material |\n` } }).length > 0, true],
    ["Android docs guard frozen note continuation passes", contractProblems({ ...good, docs: { ...good.docs, "INTEGRATION.md": `${good.docs["INTEGRATION.md"]}\n- **Migration notes for \`sg-v1.10.1\`:** additive.\n  Android platform facts now state Android 8+ support with blur from API 31.\n` } }).length, 0],
    ["Android docs guard type-doc quote passes", contractProblems({ ...good, docs: { ...good.docs, "research/liquid-glass.md": `${good.docs["research/liquid-glass.md"]}\nThe type documentation is explicit:\n\n- Drawn on Android 13+.\n\nThere is **no \`glassEffect\` availability accessor** in 0.11.1.\n` } }).length, 0],
    ["Android docs guard scans the skill references (stale claim in references/layout-and-theming.md fails)", contractProblems({ ...good, docs: { ...good.docs, "skills/nsh-solid-glass/references/layout-and-theming.md": `${good.docs["skills/nsh-solid-glass/references/layout-and-theming.md"]}\nAndroid API 31+ keeps the surface blur.\n` } }).length > 0, true],
    ["Android docs guard scans SKILL.md (stale claim fails)", contractProblems({ ...good, docs: { ...good.docs, "skills/nsh-solid-glass/SKILL.md": `${good.docs["skills/nsh-solid-glass/SKILL.md"]}\nAndroid 13+ draws the native glass material.\n` } }).length > 0, true],
    ["Android docs guard scans llms.txt (stale claim fails)", contractProblems({ ...good, docs: { ...good.docs, "llms.txt": `${good.docs["llms.txt"]}\nweb/Android draw the blur.\n` } }).length > 0, true],
    ["Android docs guard skill claim with an allowed marker passes", contractProblems({ ...good, docs: { ...good.docs, "skills/nsh-solid-glass/references/layout-and-theming.md": `${good.docs["skills/nsh-solid-glass/references/layout-and-theming.md"]}\nAndroid at every API level in nsh 0.11.1 (longbridge/nsh#8715) is blur-less and uses the opaque fallback.\n` } }).length, 0],
    // Rule (x) conditional BackHandler registration (refactor-navpage-back).
    ["AppShell unconditional back listener fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('const own = isDrawer() && drawer(); const host = Boolean(props.onBack); if (!own && !host) return; ', '') } }).length > 0, true],
    ["AppShell back effect drops own overlay read fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('const own = isDrawer() && drawer(); const host = Boolean(props.onBack); if (!own && !host) return; ', 'const host = Boolean(props.onBack); if (!host) return; ') } }).length > 0, true],
    ["AppShell back effect drops onBack read fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('const own = isDrawer() && drawer(); const host = Boolean(props.onBack); if (!own && !host) return; ', 'const own = isDrawer() && drawer(); if (!own) return; ') } }).length > 0, true],
    ["NativeShell unconditional back listener fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('const own = mode() === "drawer" && drawer(); const host = Boolean(props.onBack); if (!own && !host) return; ', '') } }).length > 0, true],
    ["NativeShell back effect drops own overlay read fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('const own = mode() === "drawer" && drawer(); const host = Boolean(props.onBack); if (!own && !host) return; ', 'const host = Boolean(props.onBack); if (!host) return; ') } }).length > 0, true],
    ["UnifiedShell unconditional back listener fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('const own = overlay() && pinned(); const host = Boolean(props.onBack); if (!own && !host) return; ', '') } }).length > 0, true],
    ["UnifiedShell back effect drops own overlay read fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('const own = overlay() && pinned(); const host = Boolean(props.onBack); if (!own && !host) return; ', 'const host = Boolean(props.onBack); if (!host) return; ') } }).length > 0, true],
    ["back effect guard after listener fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('const own = isDrawer() && drawer(); const host = Boolean(props.onBack); if (!own && !host) return; const stop = BackHandler.on("press", () => { if (isDrawer() && drawer()) { drawer.set(false); return true; } return props.onBack?.() === true; }); return stop;', 'const own = isDrawer() && drawer(); const host = Boolean(props.onBack); const stop = BackHandler.on("press", () => { if (isDrawer() && drawer()) { drawer.set(false); return true; } return props.onBack?.() === true; }); if (!own && !host) return; return stop;') } }).length > 0, true],
    ["NavPage doc contract missing fails", contractProblems({ ...good, kitLayout: good.kitLayout.replace('Official back contract', 'Back docs') }).length > 0, true],
    ["NavPage doc contract drops onDismiss fails", contractProblems({ ...good, kitLayout: good.kitLayout.replace('onDismiss, ', '') }).length > 0, true],
    ["NavPage doc contract drops headerBackVisible fails", contractProblems({ ...good, kitLayout: good.kitLayout.replace('headerBackVisible/headerBackTitle', 'system header') }).length > 0, true],
    ["good NavStack specimen passes", contractProblems(good).length, 0],
    ["NavStack specimen hand-rolled external Back resurrected fails", contractProblems({ ...good, navPageSpecimen: good.navPageSpecimen.replace('testID="preview-navstack-discard"', 'label={t("catalog.spec.navStack.back")} onPress={() => state.pop()} testID="preview-navstack-discard"') }).length > 0, true],
    ["NavStack specimen popOnBack dropped fails", contractProblems({ ...good, navPageSpecimen: good.navPageSpecimen.replace('popOnBack={!guarded()}', '') }).length > 0, true],
    ["NavStack specimen header back dropped fails", contractProblems({ ...good, navPageSpecimen: good.navPageSpecimen.replace('<Button icon="chevron-left" accessibilityLabel={t("catalog.spec.navStack.back")} testID="preview-navstack-back" onPress={() => state.pop()} />', '<View />') }).length > 0, true],
    ["NavStack specimen discard dropped fails", contractProblems({ ...good, navPageSpecimen: good.navPageSpecimen.replace('<Button testID="preview-navstack-discard" onPress={() => state.pop()} />', '') }).length > 0, true],
    ["NavStack specimen unlocalized back label fails", contractProblems({ ...good, navPageSpecimen: good.navPageSpecimen.replace('accessibilityLabel={t("catalog.spec.navStack.back")}', 'accessibilityLabel="Back"') }).length > 0, true],
    ["NavStack specimen labelled back control fails", contractProblems({ ...good, navPageSpecimen: good.navPageSpecimen.replace('<Button icon="chevron-left" accessibilityLabel={t("catalog.spec.navStack.back")} testID="preview-navstack-back" onPress={() => state.pop()} />', '<Button icon="chevron-left" accessibilityLabel={t("catalog.spec.navStack.back")} testID="preview-navstack-back" onPress={() => state.pop()} label="Go back" />') }).length > 0, true],
    // Rule (aa): ChartStatCard traceable stats card.
    ["ChartStatCard undefined series returns card fails", contractProblems({ ...good, stats: good.stats.replace("if (series === undefined) return undefined;", "") }).length > 0, true],
    ["ChartStatCard window omits zero fill fails", contractProblems({ ...good, stats: good.stats.replace("total: count(bucket?.total),", "total: count(bucket?.total) + 1,") }).length > 0, true],
    ["ChartStatCard deliveryFailed fold dropped fails", contractProblems({ ...good, stats: good.stats.replace("failed: count(bucket?.failed) + count(bucket?.deliveryFailed),", "failed: count(bucket?.failed),") }).length > 0, true],
    ["ChartStatCard negative count not clamped fails", contractProblems({ ...good, stats: good.stats.replace("return typeof value === \"number\" && Number.isFinite(value) ? Math.max(0, value) : 0;", "return typeof value === \"number\" && Number.isFinite(value) ? value : 0;") }).length > 0, true],
    ["ChartStatCard duplicate day merge dropped fails", contractProblems({ ...good, stats: good.stats.replace("const prior = byDay.get(bucket.day);", "const prior = undefined;") }).length > 0, true],
    ["ChartStatCard hasData total-only lies fails", contractProblems({ ...good, stats: good.stats.replace("return Math.max(count(point.total), count(point.delivered) + count(point.failed));", "return count(point.total);") }).length > 0, true],
    ["ChartStatCard mutedText module constant fails", contractProblems({ ...good, stats: good.stats.replace('const mutedText = (): TextStyle => ({ fontSize: 11, fontVariant: ["tabular-nums"], color: token("muted-foreground") });', 'const mutedText: TextStyle = { fontSize: 11, fontVariant: ["tabular-nums"], color: token("muted-foreground") };').replace("<Text style={mutedText()}>0</Text>", "<Text style={mutedText}>0</Text>") }).length > 0, true],
    ["ChartStatCard open reset dropped fails", contractProblems({ ...good, stats: good.stats.replace("if (points() === undefined && open()) open.set(false);", "") }).length > 0, true],
    ["ChartStatCard hover replaces pane fill fails", contractProblems({ ...good, stats: good.stats.replace("hoverStyle={hoverTint()}", "hoverStyle={hovered()}") }).length > 0, true],
    ["ChartStatCard no-series guard dropped fails", contractProblems({ ...good, stats: good.stats.replace("<If when={points() !== undefined}>", "<If when={true}>") }).length > 0, true],
    ["ChartStatCard rounded bars fail", contractProblems({ ...good, stats: good.stats + "\nconst bad = () => cx.roundRect(0, 0, 1, 1, 2);" }).length > 0, true],
    ["ChartStatCard border radius bars fail", contractProblems({ ...good, stats: good.stats.replace('const MINI_HEIGHT = 40;', 'const MINI_HEIGHT = 40; const bad = { borderRadius: 2 };') }).length > 0, true],
    ["ChartStatCard fillRect bar dropped fails", contractProblems({ ...good, stats: good.stats.replace("cx.fillRect(x, height - deliveredH, barWidth, deliveredH);", "") }).length > 0, true],
    ["ChartStatCard grid line dropped fails", contractProblems({ ...good, stats: good.stats.replace("cx.fillRect(0, Math.max(0, Math.min(height - 1, y)), width, 1);", "") }).length > 0, true],
    ["ChartStatCard mini height changed fails", contractProblems({ ...good, stats: good.stats.replace("const MINI_HEIGHT = 40;", "const MINI_HEIGHT = 48;") }).length > 0, true],
    ["ChartStatCard empty hint dropped fails", contractProblems({ ...good, stats: good.stats.replace('emptyHint: "No records in this window"', 'emptyHint: "x"') }).length > 0, true],
    ["ChartStatCard role button dropped fails", contractProblems({ ...good, stats: good.stats.replace('role="button"', "") }).length > 0, true],
    ["ChartStatCard accessible name default dropped fails", contractProblems({ ...good, stats: good.stats.replace("const accessibleName = (): string => props.accessibilityLabel ?? `${props.label}: ${labels().accessibleHint}`;", "const accessibleName = (): string => props.label;") }).length > 0, true],
    ["ChartStatCard detail dialog dropped fails", contractProblems({ ...good, stats: good.stats.replace('<Dialog open={open()} onOpenChange={(next) => open.set(next)} title={props.label} icon="chart-candlestick" testID={`${prefix()}-detail`}>', "<View>").replace("</Dialog>", "</View>") }).length > 0, true],
    ["ChartStatCard table dropped fails", contractProblems({ ...good, stats: good.stats.replace("<Table testID={`${prefix()}-detail-table`} accessibilityLabel={labels().table} />", "") }).length > 0, true],
    ["ChartStatCard keymap binding fails", contractProblems({ ...good, stats: "keymap.bind(\"enter\", () => {});\n" + good.stats }).length > 0, true],
    ["ChartStatCard i18n import fails", contractProblems({ ...good, stats: 'import { t } from "nsh/i18n";\n' + good.stats }).length > 0, true],
    ["ChartStatCard literal hex fails", contractProblems({ ...good, stats: good.stats.replace('const deliveredColor = token("success");', 'const deliveredColor = "#0f0";') }).length > 0, true],
    ["ChartStatCard semantic token colour dropped fails", contractProblems({ ...good, stats: good.stats.replace('const failedColor = token("destructive");', 'const failedColor = token("foreground");') }).length > 0, true],
    ["ChartStatCard barrel export missing fails", contractProblems({ ...good, statsBarrel: 'export { DecisionCard } from "./kit/decision";' }).length > 0, true],
    ["ChartStatCard barrel helper export missing fails", contractProblems({ ...good, statsBarrel: good.statsBarrel.replace("buildUsageSeriesWindow, ", "") }).length > 0, true],
    ["ChartStatCard barrel type export missing fails", contractProblems({ ...good, statsBarrel: good.statsBarrel.replace("ChartStatCardProps, ", "") }).length > 0, true],
    ["ChartStatCard manifest cover lie fails", contractProblems({ ...good, statsManifest: good.statsManifest.replace('covers: ["ChartStatCard", "buildUsageSeriesWindow"]', 'covers: ["Other"]') }).length > 0, true],
    ["ChartStatCard manifest state lie fails", contractProblems({ ...good, statsManifest: good.statsManifest.replace('states: ["default", "empty"]', 'states: ["default"]') }).length > 0, true],
    ["ChartStatCard manifest entry closes without terminator fails", contractProblems({ ...good, statsManifest: good.statsManifest.replace('}),', '});') }).length > 0, true],
    ["ChartStatCard manifest tail entries cannot mask the state lie fails", contractProblems({ ...good, statsManifest: good.statsManifest.replace('states: ["default", "empty"]', 'states: ["default"]') + '\ncatalogEntry({ id: "Tail", states: ["default", "empty"] }),' }).length > 0, true],
    ["ChartStatCard specimen skips window helper fails", contractProblems({ ...good, statsSpecimen: good.statsSpecimen.replace("buildUsageSeriesWindow(empty ? STATS_ZERO : sparse ? STATS_SPARSE : STATS_WEEK, 7, STATS_NOW)", "[]") }).length > 0, true],
    ["ChartStatCard specimen missing component fails", contractProblems({ ...good, statsSpecimen: good.statsSpecimen.replace("<ChartStatCard points={points} />", "<View />") }).length > 0, true],
    // Rule (ae): nsh#9376 docs notes + Liquid Glass probe self-tests.
    ["liquid docs guard drops the nsh#9376 record fails", contractProblems({ ...good, docs: { ...good.docs, "AGENTS.md": good.docs["AGENTS.md"].replace("nsh#9376", "the design guide") } }).length > 0, true],
    ["liquid docs guard drops the window-size rule fails", contractProblems({ ...good, docs: { ...good.docs, "AGENTS.md": good.docs["AGENTS.md"].replace("no glass as large as the window or a pane", "glass is fine") } }).length > 0, true],
    ["liquid docs guard drops the sidebar exception fails", contractProblems({ ...good, docs: { ...good.docs, "AGENTS.md": good.docs["AGENTS.md"].replace('backdrop: "sidebar"', "windowBackdrop") } }).length > 0, true],
    ["liquid docs guard drops the unmeasured note fails", contractProblems({ ...good, docs: { ...good.docs, "AGENTS.md": good.docs["AGENTS.md"].replace("frame-rate cost unmeasured here", "fast") } }).length > 0, true],
    // Rule (ab): NativeShell Windows left sidebar.
    ["NativeShell Windows horizontal branch restored fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('if (isMobile()) return "mobile";', 'if (isMobile()) return "mobile"; if (platform.os === "windows") return "horizontal";') } }).length > 0, true],
    ["NativeShell horizontal strip reused fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell + '\nconst navStrip = <View testID="native-nav-strip" />;' } }).length > 0, true],
    ["NativeShell ShellMode horizontal member fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('type ShellMode = "full" | "collapsed" | "drawer" | "mobile";', 'type ShellMode = "full" | "collapsed" | "drawer" | "mobile" | "horizontal";') } }).length > 0, true],
    ["nativeToolbarBrandShown horizontal member fails", contractProblems({ ...good, windowSource: good.windowSource.replace('mode: "full" | "collapsed" | "drawer" | "mobile"', 'mode: "full" | "collapsed" | "drawer" | "mobile" | "horizontal"') }).length > 0, true],
    ["preview good fixture passes", contractProblems(good).length, 0],

    // Rule (ag): NativeShell top-bar brand + Windows top-band inset + capsule selected radius (feat-sg-native-topbar-brand).
    ["capsule default context false changed fails", contractProblems({ ...good, capsule: good.capsule.replace("createContext<boolean>(false)", "createContext<boolean>(true)") }).length > 0, true],
    ["capsule inCapsule dropped fails", contractProblems({ ...good, capsule: good.capsule.replace("return CapsuleGroupContext();", "return false;") }).length > 0, true],
    ["capsule selected radius R.control fails", contractProblems({ ...good, capsule: good.capsule.replace("concentric(R.pill, CAPSULE_PAD)", "R.control") }).length > 0, true],
    ["capsule pad not 3 fails", contractProblems({ ...good, capsule: good.capsule.replace("export const CAPSULE_PAD = 3;", "export const CAPSULE_PAD = 4;") }).length > 0, true],
    ["capsule provider dropped fails", contractProblems({ ...good, capsule: good.capsule.replace("<CapsuleGroupContext.Provider value={true}>{props.children}</CapsuleGroupContext.Provider>", "{props.children}") }).length > 0, true],
    ["capsule barrel exported fails", contractProblems({ ...good, barrelSource: good.barrelSource + ' export * from "./capsule";' }).length > 0, true],
    ["Btn capsule radius ungated fails", contractProblems({ ...good, uiSource: good.uiSource.replace("...(inCapsule() ? [corners(capsuleSelectedRadius())] : [])", "...(true ? [corners(capsuleSelectedRadius())] : [])") }).length > 0, true],
    ["Btn capsule radius selected-gated fails", contractProblems({ ...good, uiSource: good.uiSource.replace("inCapsule() ?", "props.selected && inCapsule() ?") }).length > 0, true],
    ["Btn capsule radius before props.style fails", contractProblems({ ...good, uiSource: good.uiSource.replace("props.style ?? {}, ...(inCapsule() ? [corners(capsuleSelectedRadius())] : [])", "...(inCapsule() ? [corners(capsuleSelectedRadius())] : []), props.style ?? {}") }).length > 0, true],
    ["IconButton capsule radius dropped fails", contractProblems({ ...good, base: good.base.replaceAll(" ...(inCapsule() ? [corners(capsuleSelectedRadius())] : [])", "") }).length > 0, true],
    ["IconButton capsule radius selected-gated fails", contractProblems({ ...good, base: good.base.replaceAll("...(inCapsule() ?", "...(isSelected() && inCapsule() ?") }).length > 0, true],
    ["NativeShell capsule testID dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('capsule("native-capsule-actions", () => props.toolbarActions as JSX.Element)', 'capsule(() => props.toolbarActions as JSX.Element)') } }).length > 0, true],
    ["NativeShell title region floor dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('style={{ flex: 1, minWidth: 72, justifyContent: brandCompact() ? "flex-start" : "center" }}', 'style={{ justifyContent: brandCompact() ? "flex-start" : "center" }}') } }).length > 0, true],
    ["NativeShell brand toolbar wrapper floor dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('testID="native-toolbar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 24, flexShrink: 1 }}', 'testID="native-toolbar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 0, flexShrink: 1 }}') } }).length > 0, true],
    ["NativeShell brand in toolbar wrapper non-shrinking fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('testID="native-toolbar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 24, flexShrink: 1 }}', 'testID="native-toolbar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 24, flexShrink: 0 }}') } }).length > 0, true],
    ["NativeShell sidebar header band hard-coded 77 fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('style={{ paddingLeft: nativePanelPadding(true) }}', 'style={{ paddingLeft: 77 }}') } }).length > 0, true],
    ["NativeShell sidebar header brand restored fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('<View testID="native-sidebar-header" style={{ paddingLeft: nativePanelPadding(true) }}>', '<View testID="native-sidebar-header" style={{ paddingLeft: nativePanelPadding(true) }}><If when={brandShown()}><View testID="native-sidebar-brand" /></If>') } }).length > 0, true],
    ["NativeShell capsule thunk provider dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('<CapsuleGroupProvider>{() => <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>{content()}</View>}</CapsuleGroupProvider>', '{content()}') } }).length > 0, true],
    ["NativeShell preview specimen selected toolbar action dropped fails", contractProblems({ ...good, shellSpecimen: good.shellSpecimen.replace('<Btn selected onPress={() => {}} />', '<Btn onPress={() => {}} />') }).length > 0, true],
    ["preview good fixture passes", contractProblems(good).length, 0],
    // Rule (ah): Button head/tail icon slots + rounded-end optical padding (feat-sg-button-icon-slots, issue #225).
    ["button line height constant changed fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace("BUTTON_LINE_HEIGHT = 1.2", "BUTTON_LINE_HEIGHT = 1.42") }).length > 0, true],
    ["ButtonShape union changed fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace('ButtonShape = "control" | "pill"', 'ButtonShape = "control" | "capsule"') }).length > 0, true],
    ["ButtonIcon union changed fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace("ButtonIcon = IconName | JSX.Element", "ButtonIcon = IconName") }).length > 0, true],
    ["opticalEndInset clamp dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace("Math.min(radius, height / 2)", "radius") }).length > 0, true],
    ["opticalEndInset sqrt dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace("Math.sqrt(Math.max(0, cap * cap - depth * depth))", "depth") }).length > 0, true],
    ["opticalEndInset round dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace("return Math.round(inset);", "return inset;") }).length > 0, true],
    ["opticalEndInset non-finite guard dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace("if (!Number.isFinite(radius) || !Number.isFinite(height) || !Number.isFinite(contentHeight)) return 0;", "") }).length > 0, true],
    ["opticalEndInset non-positive guard dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace("if (radius <= 0 || height <= 0 || contentHeight <= 0) return 0;", "") }).length > 0, true],
    ["buttonContentHeight formula dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace("Math.max(fontSize * BUTTON_LINE_HEIGHT, iconSize)", "fontSize") }).length > 0, true],
    ["buttonEndPadding pill icon end formula dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace('if (kind === "icon") return Math.round(Math.max(0, height / 2 - iconSize / 2));', 'if (kind === "icon") return basePad;') }).length > 0, true],
    ["buttonEndPadding empty end base dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace('if (kind === "none") return basePad;', "") }).length > 0, true],
    ["buttonEndPadding control optical dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace("opticalEndInset(R.control, height, contentHeight)", "0") }).length > 0, true],
    ["buttonEndPadding pill content optical dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace("opticalEndInset(height / 2, height, contentHeight)", "0") }).length > 0, true],
    ["IconSlot string branch dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace('typeof props.icon === "string"', "false") }).length > 0, true],
    ["IconSlot Icon draw dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace('<Icon name={props.icon as IconName} size={props.size} tint={props.tint} />', "{props.icon}") }).length > 0, true],
    ["IconSlot custom box pointer-events dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace('pointerEvents: "none"', 'pointerEvents: "auto"') }).length > 0, true],
    ["IconSlot custom box fixed width dropped fails", contractProblems({ ...good, buttonSlots: good.buttonSlots.replace("width: props.size,", "width: undefined,") }).length > 0, true],
    ["barrel exports button-slots fails", contractProblems({ ...good, barrelSource: good.barrelSource + ' export * from "./button-slots";' }).length > 0, true],
    ["base opticalEndInset re-export dropped fails", contractProblems({ ...good, base: good.base.replace('export { opticalEndInset } from "../button-slots";', "") }).length > 0, true],
    ["ButtonProps shape dropped fails", contractProblems({ ...good, base: good.base.replace("shape?: ButtonShape; }", "}") }).length > 0, true],
    ["ButtonProps icon type reverted fails", contractProblems({ ...good, base: good.base.replace("icon?: ButtonIcon;", "icon?: IconName;") }).length > 0, true],
    ["IconButtonProps icon type reverted fails", contractProblems({ ...good, base: good.base.replace("export interface IconButtonProps { icon: ButtonIcon;", "export interface IconButtonProps { icon: IconName;") }).length > 0, true],
    ["Button content height dropped fails", contractProblems({ ...good, base: good.base.replace("const content = buttonContentHeight(m.fontSize, m.icon);", "const content = m.fontSize;") }).length > 0, true],
    ["Button per-end padding dropped fails", contractProblems({ ...good, base: good.base.replace("...endPad()", "") }).length > 0, true],
    ["Button flat paddingHorizontal restored fails", contractProblems({ ...good, base: good.base.replace("gap: metrics().gap, height: metrics().height,", "gap: metrics().gap, height: metrics().height, paddingHorizontal: metrics().paddingHorizontal,") }).length > 0, true],
    ["Button shape radius dropped fails", contractProblems({ ...good, base: good.base.replace("...corners(buttonRadius(shape())),", "...corners(R.control),") }).length > 0, true],
    ["Button icon slot not IconSlot fails", contractProblems({ ...good, base: good.base.replace('<IconSlot icon={props.icon as ButtonIcon} size={metrics().icon} tint={ink()} />', '<Icon name={props.icon} />') }).length > 0, true],
    ["Button iconRight slot not IconSlot fails", contractProblems({ ...good, base: good.base.replace('<IconSlot icon={props.iconRight as ButtonIcon} size={metrics().icon} tint={ink()} />', '<Icon name={props.iconRight} />') }).length > 0, true],
    ["Button loading iconRight gated fails", contractProblems({ ...good, base: good.base.replace("<If when={hasButtonSlot(props.iconRight)}>", "<If when={!isBusy() && hasButtonSlot(props.iconRight)}>") }).length > 0, true],
    ["Button capsule last ordering dropped fails", contractProblems({ ...good, base: good.base.replace("props.style ?? {}, ...(inCapsule() ? [corners(capsuleSelectedRadius())] : [])]}>\n    {props.leading}", "...(inCapsule() ? [corners(capsuleSelectedRadius())] : []), props.style ?? {}]}>\n    {props.leading}") }).length > 0, true],
    ["IconButton icon slot not IconSlot fails", contractProblems({ ...good, base: good.base.replace('<IconSlot icon={props.icon} size={metrics().icon} tint={ink()} />', '<Icon name={props.icon} />') }).length > 0, true],
    ["Btn icon/iconRight types dropped fails", contractProblems({ ...good, uiSource: good.uiSource.replace("iconRight?: ButtonIcon;", "iconRight?: IconName;") }).length > 0, true],
    ["Btn shape prop dropped fails", contractProblems({ ...good, uiSource: good.uiSource.replace("shape?: ButtonShape;", "") }).length > 0, true],
    ["Btn content height dropped fails", contractProblems({ ...good, uiSource: good.uiSource.replace("const content = buttonContentHeight(fontSize, icon);", "const content = fontSize;") }).length > 0, true],
    ["Btn end padding dropped fails", contractProblems({ ...good, uiSource: good.uiSource.replace("...endPad(), ", "") }).length > 0, true],
    ["Btn shape corners dropped fails", contractProblems({ ...good, uiSource: good.uiSource.replace('...corners(shape() === "pill" ? R.pill : R.control)', "...corners(R.control)") }).length > 0, true],
    ["Btn fixed rounded height dropped fails", contractProblems({ ...good, uiSource: good.uiSource.replace("height: Math.round(content + padY * 2)", "height: content + padY * 2") }).length > 0, true],
    ["Btn icon slot not IconSlot fails", contractProblems({ ...good, uiSource: good.uiSource.replace('<IconSlot icon={props.icon as ButtonIcon} size={m().icon} tint={ink()} />', '<Icon name={props.icon} />') }).length > 0, true],
    ["LiquidButtonProps omits shape dropped fails", contractProblems({ ...good, liquid: good.liquid.replace('Omit<ButtonProps, "variant" | "shape">', 'Omit<ButtonProps, "variant">') }).length > 0, true],
    ["LiquidButton fallback shape mapping dropped fails", contractProblems({ ...good, liquid: good.liquid.replace('shape={shape === "capsule" ? "pill" : "control"}', "") }).length > 0, true],
    ["LiquidButton geometry helper dropped fails", contractProblems({ ...good, liquid: good.liquid.replace('const geometryShape = (): ButtonShape => (shape === "capsule" ? "pill" : "control");', "") }).length > 0, true],
    ["LiquidButton native end padding dropped fails", contractProblems({ ...good, liquid: good.liquid.replace("paddingLeft: buttonEndPadding(geometryShape(), left, metrics.height, metrics.paddingHorizontal, content, metrics.icon)", "paddingLeft: metrics.paddingHorizontal") }).length > 0, true],
    ["LiquidButton native icon slot not IconSlot fails", contractProblems({ ...good, liquid: good.liquid.replace('<IconSlot icon={props.icon as ButtonIcon} size={metrics.icon} tint={ink()} />', '<Icon name={props.icon} />') }).length > 0, true],
    ["LiquidButton liquidButtonControl shape dropped fails", contractProblems({ ...good, liquid: good.liquid.replace("liquidButtonControl({ tier, material, shape, tone,", "liquidButtonControl({ tier, material, tone,") }).length > 0, true],
    ["Preview custom-icon variant dropped fails", contractProblems({ ...good, previewManifest: good.previewManifest.replace('{ id: "custom-icon", labelKey: "preview.variant.customIcon", props: { icon: "custom-node" } }', "") }).length > 0, true],
    ["Preview pill variant shape dropped fails", contractProblems({ ...good, previewManifest: good.previewManifest.replace('props: { shape: "pill" }', "props: {}") }).length > 0, true],
    ["docs feature mention dropped fails", contractProblems({ ...good, docs: { ...good.docs, "skills/nsh-solid-glass/SKILL.md": good.docs["skills/nsh-solid-glass/SKILL.md"].replace("feat-sg-button-icon-slots opticalEndInset", "") } }).length > 0, true],
    // Rule (ac): edgeFade — immersive list edges.
    ["edgeFadeMask percentage unit fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("return `linear-gradient(to bottom, ${stops.join(\", \")})`;", "return `linear-gradient(90deg, ${stops.join(\", \")})`;") }).length > 0, true],
    ["edgeFadeMask calc fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("stops.push(top > 0 ? `black ${pct(top)}` : \"black 0%\");", "stops.push(top > 0 ? `black calc(${pct(top)} - 1px)` : \"black 0%\");") }).length > 0, true],
    ["edgeFadeMask px stop fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('if (top > 0) stops.push("transparent 0%");', 'if (top > 0) stops.push("transparent 0px");') }).length > 0, true],
    ["edgeFadeMask 0/0 not undefined fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("if (top === 0 && bottom === 0) return undefined;", "if (top === 0 && bottom === 0) return \"linear-gradient(to bottom, black 0%, black 100%)\";") }).length > 0, true],
    ["edgeFadeMask clamp non-finite dropped fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0", "n") }).length > 0, true],
    ["edgeFadeMask top+bottom clamp dropped fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("if (top + bottom > 100) bottom = 100 - top;", "") }).length > 0, true],
    ["edgeFadeMask top transparent omit fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('if (top > 0) stops.push("transparent 0%");', 'stops.push("transparent 0%");').replace('stops.push(top > 0 ? `black ${pct(top)}` : "black 0%");', 'stops.push(`black ${pct(top)}`);') }).length > 0, true],
    ["edgeFadeMaskFor rampMounted dropped fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("if (!rampMounted(state)) return undefined;", "") }).length > 0, true],
    ["edgeFadeMaskFor rampProgress dropped fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('const top = rampProgress({ ...state, height, dir: "top" });', "const top = 1;") }).length > 0, true],
    ["edgeFadeMaskFor 50% cap dropped fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("Math.min(50, (height / state.viewportHeight) * 100)", "(height / state.viewportHeight) * 100") }).length > 0, true],
    ["edgeFadeMaskFor blur gate added fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("if (!rampMounted(state)) return undefined;", "if (liveBlurBlocked()) return undefined; if (!rampMounted(state)) return undefined;") }).length > 0, true],
    ["EdgeFade enabled dropped fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("props.enabled && !props.enabled() ? undefined : edgeFadeMaskFor(props.state())", "edgeFadeMaskFor(props.state())") }).length > 0, true],
    ["EdgeFade accessibilityValue readout dropped fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace('accessibilityValue={{ text: mask() ?? "none" }}', "") }).length > 0, true],
    ["EdgeFade maskImage dropped fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("style={edgeFadeViewStyle(mask(), props.style)}", "style={props.style}") }).length > 0, true],
    ["EdgeFade direct maskImage style fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("style={edgeFadeViewStyle(mask(), props.style)}", "style={{ ...(props.style ?? {}), ...(mask() ? { maskImage: mask() } : {}) }}") }).length > 0, true],
    ["edgeFadeViewStyle unconditional maskImage fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("...(mask ? { maskImage: mask } : {})", 'maskImage: mask ?? "none"') }).length > 0, true],
    ["edgeFadeViewStyle missing fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace(/export function edgeFadeViewStyle[\s\S]*?\n\}/, "") }).length > 0, true],
    ["EdgeFade motion added fails", contractProblems({ ...good, progressiveBlur: "import { motion } from './motion';\n" + good.progressiveBlur.replace("export function EdgeFade(", "export function EdgeFade(props: EdgeFadeProps): JSX.Element { const t = motion(120, 'ease-out', 'mask-image'); return <View />; }\nexport function EdgeFadeOld(") }).length > 0, true],
    ["EdgeFade backdropFilter fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace("const mask = (): string | undefined => (props.enabled && !props.enabled() ? undefined : edgeFadeMaskFor(props.state()));", "const mask = (): string | undefined => { const b = { backdropFilter: 'blur(2px)' }; return props.enabled && !props.enabled() ? undefined : edgeFadeMaskFor(props.state()); };") }).length > 0, true],
    ["EdgeFade missing fails", contractProblems({ ...good, progressiveBlur: good.progressiveBlur.replace(/export function EdgeFade\(props: EdgeFadeProps\): JSX\.Element \{[\s\S]*?\n\}/, "") }).length > 0, true],
    ["useSidebarBlur edgeFade dropped fails", contractProblems({ ...good, shellCore: good.shellCore.replaceAll("const edgeFade = (): boolean => opts.edgeFade?.() === true;", "const edgeFade = (): boolean => false;") }).length > 0, true],
    ["useSidebarBlur edgeState dropped fails", contractProblems({ ...good, shellCore: good.shellCore.replace("const edgeState = (): EdgeFadeInput => ({ offsetY: offsetY(), contentHeight: contentHeight(), viewportHeight: viewportHeight(), height: height() });", "const edgeState = (): EdgeFadeInput => ({ offsetY: 0, contentHeight: 0, viewportHeight: 0 });") }).length > 0, true],
    ["useSidebarBlur remount offset reset dropped fails", contractProblems({ ...good, shellCore: good.shellCore.replace('const measuring = computed(() => setting() !== "off" || edgeFade()); effect(() => { if (measuring() && untracked(() => offsetY()) !== 0) offsetY.set(0); }); ', '') }).length > 0, true],
    ["useSidebarBlur measuring ignores edgeFade fails", contractProblems({ ...good, shellCore: good.shellCore.replace('const measuring = computed(() => setting() !== "off" || edgeFade());', 'const measuring = computed(() => setting() !== "off");') }).length > 0, true],
    ["useSidebarBlur measuring ignores blur off fails", contractProblems({ ...good, shellCore: good.shellCore.replace('const measuring = computed(() => setting() !== "off" || edgeFade());', 'const measuring = computed(() => edgeFade());') }).length > 0, true],
    ["useSidebarBlur unconditional measuring reset (the P1 regression) fails", contractProblems({ ...good, shellCore: good.shellCore.replace('const measuring = computed(() => setting() !== "off" || edgeFade()); effect(() => { if (measuring() && untracked(() => offsetY()) !== 0) offsetY.set(0); });', 'const measuring = (): boolean => setting() !== "off" || edgeFade(); effect(() => { measuring(); if (untracked(() => offsetY()) !== 0) offsetY.set(0); });') }).length > 0, true],
    ["useSidebarBlur measuring as a plain accessor fails", contractProblems({ ...good, shellCore: good.shellCore.replace('const measuring = computed(() => setting() !== "off" || edgeFade());', 'const measuring = (): boolean => setting() !== "off" || edgeFade();') }).length > 0, true],
    ["useSidebarBlur reset ignores the measuring transition fails", contractProblems({ ...good, shellCore: good.shellCore.replace('if (measuring() && untracked(() => offsetY()) !== 0) offsetY.set(0);', 'if (untracked(() => offsetY()) !== 0) offsetY.set(0);') }).length > 0, true],
    ["AppShell edgeFade prop missing fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace("edgeFade?: boolean; ", "") } }).length > 0, true],
    ["AppShell edgeFade default not false fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace("edgeFade: () => props.edgeFade === true,", "edgeFade: () => true,") } }).length > 0, true],
    ["AppShell edgeFade without blur-off wiring fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('blur.setting() === "off" && !blur.edgeFade()', 'blur.setting() === "off"') } }).length > 0, true],
    ["AppShell edgeFade off branch missing fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('<If when={blur.setting() !== "off" || blur.edgeFade()}>', '<If when={blur.setting() !== "off"}>') } }).length > 0, true],
    ["AppShell EdgeFade wrapper dropped fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace(/<EdgeFade[\s\S]*?<\/EdgeFade>/, '<Scroll testID={inDrawer ? "sg-shell-drawer-nav" : "sg-shell-rail-nav"} />') } }).length > 0, true],
    ["AppShell EdgeFade around content not viewport fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('<EdgeFade enabled={blur.edgeFade} state={blur.edgeState} testID={inDrawer ? "sg-shell-drawer-edge-fade" : "sg-shell-rail-edge-fade"} style={{ flex: 1, minHeight: 0 }}><Scroll testID={inDrawer ? "sg-shell-drawer-nav" : "sg-shell-rail-nav"} /></EdgeFade>', '<Scroll testID={inDrawer ? "sg-shell-drawer-nav" : "sg-shell-rail-nav"}><EdgeFade enabled={blur.edgeFade} state={blur.edgeState} testID="sg-shell-rail-edge-fade" style={{ flex: 1, minHeight: 0 }} /></Scroll>') } }).length > 0, true],
    ["AppShell EdgeFade state binding dropped fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('state={blur.edgeState}', "") } }).length > 0, true],
    ["NativeShell edgeFade prop missing fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace("edgeFade?: boolean; ", "") } }).length > 0, true],
    ["NativeShell edgeFade wiring dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace("edgeFade: () => props.edgeFade === true,", "") } }).length > 0, true],
    ["NativeShell EdgeFade wrapper dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace(/<EdgeFade[\s\S]*?<\/EdgeFade>/, '<Scroll testID={inDrawer ? "native-drawer-sidebar-nav" : "native-sidebar-nav"} />') } }).length > 0, true],
    ["UnifiedShell edgeFade prop missing fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace("edgeFade?: boolean; ", "") } }).length > 0, true],
    ["UnifiedShell edgeFade without blur-off wiring fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('blur.setting() === "off" && !blur.edgeFade()', 'blur.setting() === "off"') } }).length > 0, true],
    ["UnifiedShell EdgeFade wrapper dropped fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace(/<EdgeFade[\s\S]*?<\/EdgeFade>/, '<Scroll testID="unified-sidebar-scroll" />') } }).length > 0, true],
    ["PreviewPanel edgeFade prop missing fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("  readonly edgeFade?: boolean;\n", "") }).length > 0, true],
    ["PreviewPanel railEdgeFade not default false fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("const railEdgeFade = (): boolean => props.edgeFade === true;", "const railEdgeFade = (): boolean => true;") }).length > 0, true],
    ["PreviewPanel railEdgeState dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace("const railEdgeState = (): EdgeFadeInput => ({ offsetY: railOffset(), contentHeight: railContent(), viewportHeight: railViewport(), height: RAIL_BLUR_HEIGHT });", "") }).length > 0, true],
    ["PreviewPanel rail EdgeFade wrapper dropped fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace(/<EdgeFade[\s\S]*?<\/EdgeFade>/, '<Scroll testID={`${prefix()}-rail-scroll`}><View testID={`${prefix()}-rail-content`} /></Scroll>') }).length > 0, true],
    ["PreviewPanel rail EdgeFade testID hardcoded fails", contractProblems({ ...good, previewPanel: good.previewPanel.replace('testID={`${prefix()}-rail-edge-fade`}', 'testID="preview-rail-edge-fade"') }).length > 0, true],
    ["preview good fixture with edgeFade passes", contractProblems(good).length, 0],

    // Rule (ad): unified shell header brand (feat-sg-shell-header-brand).
    ["ShellBrandMode union wrong fails", contractProblems({ ...good, shellCore: good.shellCore.replace('export type ShellBrandMode = "none" | "logo" | "full";', 'export type ShellBrandMode = "none" | "mark" | "full";') }).length > 0, true],
    ["DEFAULT_BRAND_MODE wrong fails", contractProblems({ ...good, shellCore: good.shellCore.replace('export const DEFAULT_BRAND_MODE: ShellBrandMode = "full";', 'export const DEFAULT_BRAND_MODE: ShellBrandMode = "logo";') }).length > 0, true],
    ["ShellBrandBlock missing fails", contractProblems({ ...good, shellCore: good.shellCore.replace(/export function ShellBrandBlock\([\s\S]*$/, "") }).length > 0, true],
    ["ShellBrandBlock compact not shrinking fails", contractProblems({ ...good, shellCore: good.shellCore.replace('if (mode === "logo" || props.compact?.()) return "logo";', 'if (mode === "logo") return "logo";') }).length > 0, true],
    ["ShellBrandBlock not using shellBrandMark fails", contractProblems({ ...good, shellCore: good.shellCore.replace("shellBrandMark(props.brand, props.size, props.markTestID)", "<GlassMark size={24} />") }).length > 0, true],
    ["ShellBrandBlock full name dropped fails", contractProblems({ ...good, shellCore: good.shellCore.replace("<Text>{props.brand().name}</Text>", "") }).length > 0, true],
    ["ShellBrandBlock mark holder shrinkable fails", contractProblems({ ...good, shellCore: good.shellCore.replace('<View style={{ flexShrink: 0, flexDirection: "row", alignItems: "center" }}>{shellBrandMark(props.brand, props.size, props.markTestID)}</View>', '{shellBrandMark(props.brand, props.size, props.markTestID)}') }).length > 0, true],
    ["ShellBrandBlock title column not shrinking fails", contractProblems({ ...good, shellCore: good.shellCore.replace('<View style={{ gap: 0, minWidth: 0, flexShrink: 1 }}>', '<View style={{ gap: 0 }}>') }).length > 0, true],
    ["AppShell brandMode prop missing fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace("brandMode?: ShellBrandMode;", "") } }).length > 0, true],
    ["AppShell brandMode not via helper fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace("const brandMode = () => shellBrandMode(props.brandMode);", "const brandMode = () => props.brandMode ?? \"full\";") } }).length > 0, true],
    ["AppShell ShellBrandBlock import dropped fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('import { ShellBrandBlock } from "./shell-core";', "") } }).length > 0, true],
    ["AppShell sidebar brandRow restored fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell + "\nconst brandRow = (full: () => boolean) => <View />;" } }).length > 0, true],
    ["AppShell branded mark testID wrong fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('markTestID="sg-brand-mark"', 'markTestID="brand-mark"') } }).length > 0, true],
    ["AppShell bar brand ungated fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('<If when={brandShown()}><View testID="sg-bar-brand">', '<View testID="sg-bar-brand">') } }).length > 0, true],
    ["AppShell compact brand not shrinking fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace("compact={narrowBar}", "compact={() => false}") } }).length > 0, true],
    ["AppShell compact brand keyed on pinned rail state fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace("compact={narrowBar}", "compact={() => !fullRail()}") } }).length > 0, true],
    ["AppShell title column flex:1 restored fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('testID="sg-shell-title-block"', 'testID="sg-shell-title-block" style={titleCentered() ? {} : { flex: 1 }}') } }).length > 0, true],
    ["AppShell title block testID dropped fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('testID="sg-shell-title-block"', "") } }).length > 0, true],
    ["AppShell title centering dropped fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('justifyContent: titleCentered() || hasTopBar() ? "center" : "flex-start"', 'justifyContent: "flex-start"') } }).length > 0, true],
    ["AppShell centered title textAlign dropped fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('...(titleCentered() ? { textAlign: "center" } : {})', "") } }).length > 0, true],
    ["AppShell titleCentered rule changed fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace("const titleCentered = () => titleShown() && !hasTopBar() && !narrowBar();", "const titleCentered = () => titleShown();") } }).length > 0, true],
    ["AppShell rail header brand restored fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace('<View testID="sg-shell-rail-header"><If when={hasSidebarSearch(full)}>', '<View testID="sg-shell-rail-header"><ShellBrandBlock /><If when={hasSidebarSearch(full)}>') } }).length > 0, true],
    ["AppShell railHeaderHeight brand height restored fails", contractProblems({ ...good, shells: { ...good.shells, appShell: good.shells.appShell.replace("railPanelPadding(full) + (withSearch ? RAIL_HEADER_PAD_TOP", "railPanelPadding(full) + RAIL_BRAND_HEIGHT + (withSearch ? RAIL_HEADER_PAD_TOP") } }).length > 0, true],
    ["NativeShell brandMode prop missing fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace("brandMode?: ShellBrandMode;", "") } }).length > 0, true],
    ["NativeShell brandMode not via helper fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace("const brandMode = () => shellBrandMode(props.brandMode);", "const brandMode = () => props.brandMode ?? \"full\";") } }).length > 0, true],
    ["NativeShell ShellBrandBlock import dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('import { ShellBrandBlock } from "./shell-core";', "") } }).length > 0, true],
    ["NativeShell sidebar brandRow restored fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell + "\nconst brandRow = (full: () => boolean) => <View />;" } }).length > 0, true],
    ["NativeShell brandCompact rule changed fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('const brandCompact = () => compactToolbar() || mode() === "drawer" || mode() === "mobile";', "const brandCompact = () => false;") } }).length > 0, true],
    ["NativeShell compact={brandCompact} dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace("compact={brandCompact}", "compact={() => false}") } }).length > 0, true],
    ["NativeShell nativeHeaderHeight brand height restored fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace("nativePanelPadding(full) + (withSearch ? NATIVE_HEADER_PAD_TOP", "nativePanelPadding(full) + NATIVE_BRAND_HEIGHT + (withSearch ? NATIVE_HEADER_PAD_TOP") } }).length > 0, true],
    ["NativeShell toolbar brand gate dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace("brandShown() && nativeToolbarBrandShown(mode(), compactToolbar(), drawer())", "brandShown()") } }).length > 0, true],
    ["NativeShell title centering dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('justifyContent: brandCompact() ? "flex-start" : "center"', 'justifyContent: "flex-start"') } }).length > 0, true],
    ["UnifiedShell brandMode prop missing fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace("brandMode?: ShellBrandMode;", "") } }).length > 0, true],
    ["UnifiedShell brandMode not via helper fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace("const brandMode = () => shellBrandMode(props.brandMode);", "const brandMode = () => props.brandMode ?? \"full\";") } }).length > 0, true],
    ["UnifiedShell ShellBrandBlock import dropped fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('import { ShellBrandBlock } from "./shell-core";', "") } }).length > 0, true],
    ["UnifiedShell sidebar brandRow restored fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell + "\nconst brandRow = () => <View />;" } }).length > 0, true],
    ["UnifiedShell sidebar brand missing fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('<View testID="unified-sidebar-brand"', '<View testID="other-brand"') } }).length > 0, true],
    ["UnifiedShell sidebar brand ungated fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('<If when={brandShown()}><View testID="unified-sidebar-brand"', '<View testID="unified-sidebar-brand"') } }).length > 0, true],
    ["UnifiedShell narrow compact brand dropped fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace("compact={() => narrow()}", "compact={() => false}") } }).length > 0, true],
    ["UnifiedShell main brand missing fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('<If when={!sidebarShown() && brandShown()}><View testID="unified-main-brand">', '<If when={!sidebarShown()}><View testID="unified-main-brand">') } }).length > 0, true],
    ["UnifiedShell narrow title alignment dropped fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('justifyContent: narrow() ? "flex-start" : "center"', 'justifyContent: "flex-start"') } }).length > 0, true],
    ["nativeToolbarBrandShown old full-mode exclusion restored fails", contractProblems({ ...good, windowSource: good.windowSource.replace('return true;', 'return mode !== "full";') }).length > 0, true],
    ["shellSidebarBrandForm missing fails", contractProblems({ ...good, windowSource: good.windowSource.replace(/export function shellSidebarBrandForm\([\s\S]*$/, "") }).length > 0, true],
    ["shellSidebarBrandForm left inset dropped fails", contractProblems({ ...good, windowSource: good.windowSource.replace("const inset = Number.isFinite(opts.leftInset) ? Math.max(0, opts.leftInset) : 0;", "const inset = 0;") }).length > 0, true],
    ["shellSidebarBrandForm slot room dropped fails", contractProblems({ ...good, windowSource: good.windowSource.replace("const slot = opts.slot ? SHELL_BRAND_SLOT_WIDTH : 0;", "const slot = 0;") }).length > 0, true],
    ["shellSidebarBrandForm always full fails", contractProblems({ ...good, windowSource: good.windowSource.replace('return leftover >= full ? "full" : "logo";', 'return "full";') }).length > 0, true],
    ["NativeShell sidebar brand fitting restored fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell + " const sidebarBrandMode = () => shellSidebarBrandForm({});" } }).length > 0, true],
    ["NativeShell toolbar brand wrapper non-shrinking fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('<View testID="native-toolbar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 24, flexShrink: 1 }}>', '<View testID="native-toolbar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 24, flexShrink: 0 }}>') } }).length > 0, true],
    ["NativeShell sidebar brand restored fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('<View testID="native-sidebar-header" style={{ paddingLeft: nativePanelPadding(true) }}>', '<View testID="native-sidebar-header" style={{ paddingLeft: nativePanelPadding(true) }}><If when={brandShown()}><View testID="native-sidebar-brand" /></If>') } }).length > 0, true],
    ["NativeShell sidebar band hard-coded macOS inset fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('paddingLeft: nativePanelPadding(true)', 'paddingLeft: 77') } }).length > 0, true],
    ["NativeShell sidebar band padding dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('style={{ paddingLeft: nativePanelPadding(true) }}', '') } }).length > 0, true],
    ["NativeShell capsule provider dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('<CapsuleGroupProvider>{() => <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>{content()}</View>}</CapsuleGroupProvider>', '{content()}') } }).length > 0, true],
    ["NativeShell sidebar toggle shrinkable fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('<View style={{ flexShrink: 0, flexDirection: "row", alignItems: "center" }}>{circleButton("panel-left"', '<View style={{ flexDirection: "row", alignItems: "center" }}>{circleButton("panel-left"') } }).length > 0, true],
    ["NativeShell sidebar slot wrapper dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace(NATIVE_SLOT_SNIPPET, "{props.sidebarHeader}") } }).length > 0, true],
    ["NativeShell sidebar slot not clipping fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('testID="native-sidebar-slot" style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, overflow: "hidden", flexDirection: "row", alignItems: "center" }}', 'testID="native-sidebar-slot" style={{ flexDirection: "row", alignItems: "center" }}') } }).length > 0, true],
    ["NativeShell sidebar slot minWidth dropped fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('testID="native-sidebar-slot" style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, overflow: "hidden"', 'testID="native-sidebar-slot" style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", overflow: "hidden"') } }).length > 0, true],
    ["UnifiedShell sidebar brand wrapper non-shrinking fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('testID="unified-sidebar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 20, flexShrink: 1 }}', 'testID="unified-sidebar-brand" style={{ flexDirection: "row", alignItems: "center", flexShrink: 0 }}') } }).length > 0, true],
    ["UnifiedShell sidebar toggle shrinkable fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('<View testID="unified-sidebar-toggle" style={{ flexShrink: 0 }}>', '<View testID="unified-sidebar-toggle">') } }).length > 0, true],
    ["UnifiedShell sidebar slot wrapper dropped fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace(UNIFIED_SLOT_SNIPPET, "{props.sidebarHeader}") } }).length > 0, true],
    ["UnifiedShell sidebar slot not clipping fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('testID="unified-sidebar-slot" style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, overflow: "hidden", flexDirection: "row", alignItems: "center" }}', 'testID="unified-sidebar-slot" style={{ flexDirection: "row", alignItems: "center" }}') } }).length > 0, true],
    ["UnifiedShell sidebar slot minWidth dropped fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace('testID="unified-sidebar-slot" style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, overflow: "hidden"', 'testID="unified-sidebar-slot" style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", overflow: "hidden"') } }).length > 0, true],
    ["UnifiedShell titleLeft reactive read dropped fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace("const titleLeft = (): number => (platform.desktop && platform.idiom !== \"terminal\" ? Math.max(0, titleBar().left) : 0);", "const titleLeft = (): number => 0;") } }).length > 0, true],
    ["UnifiedShell sidebar brand fitting dropped fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace(/const sidebarBrandMode = \(\) => shellSidebarBrandForm\([^;]*\);/, 'const sidebarBrandMode = () => brandMode();') } }).length > 0, true],
    ["UnifiedShell sidebar brand mode not fitted fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace("<ShellBrandBlock brand={brand} mode={sidebarBrandMode}", "<ShellBrandBlock brand={brand} mode={brandMode}") } }).length > 0, true],
    ["preview good fixture passes", contractProblems(good).length, 0],
    ["NativeShell sidebar overlay brand restored fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('<View testID="native-sidebar-overlay-header"><If when={full() && Boolean(props.sidebarSearch)}>', '<View testID="native-sidebar-overlay-header"><ShellBrandBlock /><If when={full() && Boolean(props.sidebarSearch)}>') } }).includes("NativeShell sidebar overlay header must carry the search row only (no brand block)"), true],
    ["NativeShell sidebar header brand restored fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('<View testID="native-sidebar-header" style={{ paddingLeft: nativePanelPadding(true) }}>', '<View testID="native-sidebar-header" style={{ paddingLeft: nativePanelPadding(true) }}><If when={brandShown()}><View testID="native-sidebar-brand" /></If>') } }).includes("NativeShell sidebar TitleBar pane must carry only the collapse toggle and the sidebarHeader slot (no brand block: the toolbar carries the brand)"), true],
    ["NativeShell titleBar().left read restored fails", contractProblems({ ...good, shells: { ...good.shells, nativeShell: good.shells.nativeShell.replace('const brandShown = () => brandMode() !== "none";', 'const titleLeft = (): number => (platform.desktop && platform.idiom !== "terminal" ? Math.max(0, titleBar().left) : 0); const brandShown = () => brandMode() !== "none";') } }).length > 0, true],
    ["UnifiedShell sidebar slot before brand fails", contractProblems({ ...good, shells: { ...good.shells, unifiedShell: good.shells.unifiedShell.replace(UNIFIED_BRAND_SNIPPET + UNIFIED_SLOT_SNIPPET, UNIFIED_SLOT_SNIPPET + UNIFIED_BRAND_SNIPPET) } }).length > 0, true],



  ];
  for (const [name, got, expected] of cases) {
    if (got !== expected) {
      console.error(`FAIL ${name}: expected ${expected}, got ${got}`);
      if (name === "valid contract fixture") console.error(contractProblems(good));
      process.exit(1);
    }
    console.log(`ok   ${name}`);
  }
  console.log(`kit contracts self-test: ${cases.length} checks passed`);
  process.exit(0);
}

if (process.argv.includes("--self-test")) selfTest();
if (process.argv.includes("--help")) {
  console.log("usage: node scripts/check-kit-contracts.mjs [--self-test]");
  process.exit(0);
}

let repo;
try {
  repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
} catch {
  console.error("kit contracts: not a git repository");
  process.exit(2);
}
// Every non-test/non-fixture TypeScript file under src/sg/preview/ at any
// depth, keyed by repo-relative posix path, so rule (s) scans the whole module
// recursively (a 4th file, or a nested module, is not missed by a flat read or
// a fixed list).
const previewModuleFiles = (repo) => {
  const dir = "src/sg/preview";
  const files = {};
  const walk = (rel) => {
    for (const name of readdirSync(resolve(repo, rel), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const childRel = `${rel}/${name.name}`;
      if (name.isDirectory()) {
        // Skip generated/tooling dot-directories (`.nsh` type output, `.git`, …).
        if (!name.name.startsWith(".") && name.name !== "node_modules") walk(childRel);
        continue;
      }
      if (!name.isFile() || !/\.(?:ts|tsx)$/.test(name.name)) continue;
      if (/\.test\.(?:ts|tsx)$/.test(name.name) || /\.fixture\.(?:ts|tsx)$/.test(name.name)) continue;
      files[childRel] = readFileSync(resolve(repo, childRel), "utf8");
    }
  };
  walk(dir);
  return files;
};
// The consumer agent docs — SKILL.md, every references/*.md and the generated
// llms.txt / llms-full.txt — keyed by repo-relative posix path, so rule (x)'s
// Android docs guard covers the files consumers/agents read first (a flat
// fixed list missed the skill tree; an unlisted new reference is still read).
const skillDocFiles = (repo) => {
  const dir = "skills/nsh-solid-glass";
  const files = {};
  const walk = (rel) => {
    for (const name of readdirSync(resolve(repo, rel), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const childRel = `${rel}/${name.name}`;
      if (name.isDirectory()) {
        if (!name.name.startsWith(".") && name.name !== "node_modules") walk(childRel);
        continue;
      }
      if (!name.isFile() || !/\.md$/.test(name.name)) continue;
      files[childRel] = readFileSync(resolve(repo, childRel), "utf8");
    }
  };
  if (existsSync(resolve(repo, dir))) walk(dir);
  for (const name of ["llms.txt", "llms-full.txt"]) {
    const path = resolve(repo, name);
    if (existsSync(path)) files[name] = readFileSync(path, "utf8");
  }
  return files;
};
const read = (rel) => {
  const path = resolve(repo, rel);
  if (!existsSync(path)) {
    console.error(`kit contracts: missing ${rel}`);
    process.exit(1);
  }
  return readFileSync(path, "utf8");
};
const problems = contractProblems({
  controls: read("src/sg/controls.tsx"),
  overlays: read("src/sg/kit/overlays.tsx"),
  motionExtras: read("src/sg/kit/motion-extras.tsx"),
  collections: read("src/pages/Collections.tsx"),
  base: read("src/sg/kit/base.tsx"),
  effects: read("src/sg/kit/effects.tsx"),
  hud: read("src/sg/kit/hud.tsx"),
  materials: read("src/sg/materials.ts"),
  blurGate: read("src/sg/blur-gate.ts"),
  liquid: read("src/sg/kit/liquid.tsx"),
  shellCore: read("src/sg/shell-core.tsx"),
  capsule: read("src/sg/capsule.tsx"),
  buttonSlots: read("src/sg/button-slots.tsx"),
  barrelSource: read("src/sg/index.ts"),
  uiSource: read("src/sg/ui.tsx"),
  windowSource: read("src/sg/window.ts"),
  smallWindow: read("src/sg/small-window.tsx"),
  shells: {
    appShell: read("src/sg/layout.tsx"),
    nativeShell: read("src/sg/native-shell.tsx"),
    unifiedShell: read("src/sg/unified-shell.tsx"),
  },
  kitLayout: read("src/sg/kit/layout.tsx"),
  navPageSpecimen: read("src/preview/specimens/batch2.tsx"),
  appSource: read("App.tsx"),
  nshConfig: read("nsh.json"),
  consumer: read("src/sg/kit/consumer.tsx"),
  ai: read("src/sg/kit/ai.tsx"),
  solid: read("src/sg/kit/solid-ai.tsx"),
  composition: read("src/sg/kit/composition.ts"),
  aiChatView: read("src/sg/views/ai-chat/view.tsx"),
  aiChatIndex: read("src/sg/views/ai-chat/index.ts"),
  aiChatController: read("src/sg/views/ai-chat/controller.ts"),
  aiChatCommand: read("src/sg/views/ai-chat/command-view.tsx"),
  aiChatCommandSpecimen: read("src/preview/specimens/ai.tsx"),
  aiChatCommandManifest: read("src/preview/manifest.ts"),
  aiBarrel: read("src/sg/index.ts"),
  decision: read("src/sg/kit/decision.tsx"),
  decisionManifest: read("src/preview/manifest.ts"),
  decisionSpecimen: read("src/preview/specimens/ai.tsx"),
  decisionBarrel: read("src/sg/index.ts"),
  stats: read("src/sg/kit/stats.tsx"),
  statsManifest: read("src/preview/manifest.ts"),
  statsSpecimen: read("src/preview/specimens/display.tsx"),
  statsBarrel: read("src/sg/index.ts"),
  navigation: read("src/sg/kit/navigation.tsx"),
  previewCatalog: read("src/sg/preview/catalog.ts"),
  previewPanel: read("src/sg/preview/panel.tsx"),
  previewIndex: read("src/sg/preview/index.ts"),
  previewFiles: previewModuleFiles(repo),
  previewBarrel: read("src/sg/index.ts"),
  previewManifest: read("src/preview/manifest.ts"),
  previewSpecimen: read("src/preview/specimens/preview.tsx"),
  shellSpecimen: read("src/preview/specimens/shell.tsx"),
  previewDemoPanel: read("src/preview/ComponentsPreviewPanel.tsx"),
  previewDemoHelpers: read("src/preview/helpers.ts"),
  progressiveBlur: read("src/sg/progressive-blur.tsx"),
  ground: read("src/sg/ground.tsx"),
  pageTransition: read("src/sg/page-transition.tsx"),
  pbPage: read("src/pages/ProgressiveBlur.tsx"),
  layoutPage: read("src/pages/Layout.tsx"),
  docs: {
    "AGENTS.md": read("AGENTS.md"),
    "INTEGRATION.md": read("INTEGRATION.md"),
    "research/liquid-glass.md": read("research/liquid-glass.md"),
    "research/platform-matrix-0.10.md": read("research/platform-matrix-0.10.md"),
    "research/reactbits.md": read("research/reactbits.md"),
    ...skillDocFiles(repo),
  },
});
if (problems.length > 0) {
  for (const problem of problems) console.error(`kit contracts: ${problem}`);
  process.exit(1);
}
console.log("kit contracts: clean — progress steps, toast placements, symmetric fluid highlight, themed table header, HUD safety/reduced-motion");
process.exit(0);
