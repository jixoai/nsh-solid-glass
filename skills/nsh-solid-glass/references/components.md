# Choosing and composing kit components

Everything is imported from the app's thin barrel (`import { … } from "./ui/solid-glass"` — never
`nsh/base` controls directly). The full export list with props, defaults and limits is
`INTEGRATION.md` §1 "Component catalog" and §1 "Consumer API details (sg-v1.4.0)"; this page is
the map.

## Shells (pick one)

| Skin | Export | Use it for |
| --- | --- | --- |
| Glass Shell (Floating Canvas is its opt-in card variant) | `AppShell` | Galleries, dev tools, dashboards; full-width native `TitleBar`, glass rail (full / compact / drawer), 34 pt glass dock |
| Native Vibrancy | `NativeShell` | Desktop apps mirroring platform chrome: grouped vibrancy sidebar with counts/search/collapse, pill toolbar, phone bottom bar + More sheet; Windows uses the same left sidebar |
| Unified Toolbar | `UnifiedShell` | Split-view apps: no top bar, full-height sidebar (expanded or unmounted), floating native window controls, main content card in `floatingCanvas` |

Shared contract (identical names in all three): `items`, `activeId`, `onNavigate`, `onItemIntent`,
`onBack`, `brand`, `title`/`subtitle`, `headerActions`, `headerMeta`, `labels`, `languageControl`,
`railFooter`, `appearanceToggle`/`onAppearanceChange`, `ambientLight`, `contentMaxWidth`,
`nativeGlass`, `sidebarSearch`, `toolbarLeading`, `contentMode: "padded" | "fill"`,
`statusLeft`/`statusRight`/`showStatusBar`, `defaultCollapsed`/`onCollapsedChange`, `sidebarBlur`/
`sidebarBlurHeight`/`sidebarBlurMode`, `floatingCanvas`/`floatingPanels`/`windowBackdrop`,
additive `brandMode: "none" | "logo" | "full"` (default `"full"`; narrow bars shrink to the mark) and
`edgeFade` (mask-only fade of the scrolling nav edge; no blur). The brand sits in the header/toolbar,
never the rail body; `NativeShell` shows it in the top toolbar on every mode.
Skin-specific slots are intentionally not cross-wired (`topBar` on AppShell; `toolbarActions`,
`toolbarSearch`, `secondaryNav`, `mobileNav`, `forceMobile` on NativeShell; `sidebarHeader` on
NativeShell/UnifiedShell) — see `INTEGRATION.md` §1 for the table.

## `SmallWindow` — the compact native-material window

The native dialog window for login, OTP, confirm and AI Live: a separate OS window with real window
controls and system material. `Dialog`/`ConfirmDialog`/`AlertDialog` are **not** this — they stay
in-window modals over the native `Dialog`.

```tsx
import { SmallWindow, smallWindowWindow } from "./ui/solid-glass";
import { Window } from "nsh/desktop";

const attrs = smallWindowWindow({ variant: "top" });
<Window id="login" defaultSize={{ width: 420, height: 420 }} title="Sign in" {...attrs}>
  <SmallWindow variant="top" title="Northwind" kindLabel={t("login.kind")} footer={<Button label={t("login.submit")} onPress={submit} />}>
    <LoginForm />
  </SmallWindow>
</Window>
```

Variants: `top` (44 pt glass band with platform controls + face card inset 4 pt), `bottom` (no
window controls at top, exposed ≥ 64 pt bottom glass action band), `whole` (whole-window material,
content directly on it). Slots only: `header?`, `children`, `footer`; plus `brand`, `title`,
`kindLabel`, `labels`, `nativeGlass`, `webGlass`, `windowBackdrop`, `onClose`, `windowDrag`
(default `true`; pass `false` when hosted inside another window as in-app content).
`smallWindowWindow()` returns only real nsh `WindowAttributes` fields (`transparent`, `backdrop`,
`frame`, `titleBar`) — spread it on the `<Window>`. Platform material follows the AppShell floating
canvas: macOS `sidebar` behindWindow, Windows 11 Acrylic (default) or Mica (`windowBackdrop="window"`),
iOS material + blur, web 78% wash + blur, opaque everywhere else (incl. Android at every API level,
Linux/GTK, GPUI, TUI, `nativeGlass={false}`). Windows 10: pass `nativeGlass={false}`.

## `PreviewPanel` — a private showcase

`PreviewPanel` renders a host-owned catalog (plain strings: `PreviewCatalogEntry` with `id`, `name`,
`category`, `variants`, `states`, `tags`, `summary`, …) in the same fused layout as the demo's
Components Preview:

```tsx
import { PreviewPanel, type PreviewCatalogEntry, type PreviewRenderer } from "./ui/solid-glass";

const entries: PreviewCatalogEntry[] = [
  { id: "RevenueCard", name: "Revenue card", category: "billing", variants: [{ id: "full", label: "Full" }],
    states: ["default", "empty"], covers: ["RevenueCard"] },
];
const renderers: Record<string, PreviewRenderer> = {
  RevenueCard: ({ variantId, state }) => <RevenueCard compact={variantId === "compact"} empty={state === "empty"} />,
};
<PreviewPanel entries={entries} renderers={renderers} categories={[{ id: "billing", label: "Billing widgets", icon: "activity" }]} testID="showcase" />
```

Props: `entries`, `renderers`, `categories?`, `labels?`, `testID?` (default `"preview"`),
`onEntryIntent?(entryId)` (hover/focus/picker-open/selection), additive `syncStateToVariant?`
(default `false`: picking a variant whose `props.previewState` maps to a declared state also
switches the State tab — `previewVariantState(variant)`), `edgeFade?` (default `false`), `style?`. States are the fixed set
`default | hover | focus | disabled | loading | empty | error`; a state is honest only when declared
— undeclared states show `explanations[state]` or the generic reason. Keep renderer functions stable
(a module-level map) so the bay does not remount on every re-render. Deep links read
`?entry=&variant=&state=&theme=`. The public module imports no i18n; pass translated `labels`
(every field of `PreviewPanelLabels`).

## AI

- **`AIChatView` + `createAIChat` (controller)** — a full chat surface on the headless controller.
  The host owns transport, history and protocol state:

  ```tsx
  import { AIChatView, type AIChatTransport } from "./ui/solid-glass";

  const transport: AIChatTransport = {
    capabilities: { tools: true, approvals: true, attachments: true, models: false },
    async send(request, run) {
      // stream events into `run.emit(...)`, honour `run.signal`, ask via run.requestApproval(...)
    },
    async loadPage(request) { /* older / newer history page */ },
  };

  <AIChatView options={{ transport, models: [], defaultModel: "default" }} layout="full" />
  ```

  `options` creates and owns a controller (released on unmount); alternatively pass a `controller`
  you own (call `release()` on unmount) or provide it via `AIChatProvider`/`useAIChat`. Slots/seams:
  `renderTranscript`, `renderModelPicker`, `renderApproval`, `renderMessage`, `renderMessagePart`,
  `composer`, `slots` (`header`, `empty`, `footer`, error, …). The transcript is a virtualized
  `nsh` `List` (only visible rows mount; `maintainVisibleContentPosition`). IME composition is gated
  in the default composer (Enter during composition never submits). A second view,
  `AIChatCommandView`, renders a single-line command row + bounded latest-exchange result pane on
  the same controller. Copy is prop-driven (`AIChatLabels`; English defaults) — pass `t(...)` per
  field.
- **`DecisionCard`** — the server-owned approval/question protocol card (not a chat pattern): host
  owns `status`/`answers`/`deadline`/`paused`/`submitting`/`receipt`; the card renders and reports.
  Default-deny: no keymap binding, no auto-selected option, no auto-focus; 56 pt option rows;
  `onSelectOption`, `onSubmit`, `onSkip`, `onAdjustDeadline`, `onExpire`, `onSensitiveRevealChange`.
  Single-question mode (`prompt`/`options`) or batch (`questions` + `answers`). The card binds no
  arrow keys itself — a host keyboard cursor feeds `activeOptionId`/`onActiveOptionChange`.
  `sensitive` free text is masked with a reveal toggle. `Confirmation`/`AskCard`/`Questionnaire`
  stay for lighter in-chat prompts.
- **`ChartStatCard`** — a traceable statistics card. **Rule:** a statistics card must carry a
  backend-traceable, bucket-aggregated series; without a series there is no card (`points ===
  undefined` renders nothing). Build the window with the pure helpers and pass the points:

  ```tsx
  import { ChartStatCard, buildUsageSeriesWindow, type UsageSeriesBucket } from "./ui/solid-glass";

  const series: UsageSeriesBucket[] | undefined = /* backend buckets: { day: "YYYY-MM-DD", total, delivered, failed, segments } */;
  const points = buildUsageSeriesWindow(series, 7, new Date());
  <ChartStatCard label="Last 7 days" value={total} sub={`Delivery rate ${rate}%`} points={points} />
  ```

  The card is one `role="button"` press target with a 40 pt mini chart that opens a read-only
  detail `Dialog` (full chart, axis labels, legend, per-day `Table`). Omitted UTC days are
  zero-filled, duplicate days sum, negative/non-finite counts clamp to 0; all-zero windows show the
  empty hint. The host computes `value`/`sub` from the same points.

## Actions, display, forms

`Button`, `IconButton`, `Btn`, `Chip`, `Link`, `Toggle`, `ToggleGroup`, `Badge`, `Card` (+
`CardHeader`/`CardTitle`/`CardDescription`/`CardContent`/`CardFooter`), `Separator`, `Kbd`,
`GradientText`, `Avatar`/`AvatarGroup`, `Skeleton`, `Spinner`, `Alert`, `Empty`, `Table` family,
`Label`, `FormField`, `Input`, `Textarea`, `Select`, `Combobox`, `Item`/`ItemGroup`/`ItemSeparator`,
`Listbox`, `Status`, `PasswordInput`, `SearchField`, `PageHeader`, `Switch`/`Checkbox`/`Radio`/
`RadioGroup`/`NumberInput`/`OtpInput`/`ShortcutInput`/`Slider`/`Progress` (normalized aliases over
the `Glass*` controls), plus `GlassField`, `GlassSwitch`, `GlassCheckbox`, `GlassRadio`,
`GlassNumberInput`, `GlassOtpInput`, `GlassShortcutInput`, `GlassProgress`, `GlassSlider`.
`Button` slots: `leading`, `icon`, `label`, `children`, `iconRight`, `trailing`; `icon`/`iconRight`
take a Lucide name or any custom node (`ButtonIcon`, fixed icon box), `shape: "control" | "pill"`
(per-end optical padding, pure `opticalEndInset`); `tooltip` attaches the glass bubble to the
control itself. `Input`/`Textarea` are controlled (`value` + `onChange`) or uncontrolled
(`defaultValue`), with `invalid` and `error`.

## Navigation, overlays, collections

`Tabs`/`Tab`, `Segmented` (radio semantics), `PanelTabs`, `Accordion` parts, `Collapsible`
(`variant: "framed" | "bare"` — use `bare` inside a caller `Card`/dialog), `Breadcrumb`,
`Pagination`, `ScrollArea`, `ResizablePanelGroup`/`ResizablePanel`, `SplitView`, `DockArea`,
`NavStack`/`NavPage` (`popOnBack` reactive boolean, `onBackPress`, `onDismiss`, `popOnSwipe`;
desktop header is app-drawn, iOS/Android system header back), `TitleBar`, `Popover`, `Dialog`,
`ConfirmDialog`/`AlertDialog` (initial focus on footer Cancel), `DropdownMenu`, `ContextMenu`,
`Menu`/`MenuItem`/`MenuSeparator`, `MenuSectionHeading`, `Toolbar`/`MenuBar`/`MenuButton`/
`Submenu`, `Sheet`/`Drawer` (native `Dialog` layer; `fullscreen`/`left`/`right`/`top`/`bottom`),
`HoverCard`, `Tooltip`, `Command`, `ToastCard`/`ToastViewport`, `Calendar`/`DatePicker`/`TimeField`,
`ColorPicker` family, `EmojiPicker`, `Carousel` family, `DataTable`, `Tree`, `TileGrid`,
`AspectRatio`, `Scrollbar`, `Editor`, `RichEditor`, `TextView`.

`Dialog`/`ConfirmDialog`/`AlertDialog`/`Sheet` take `layer?: "window" | "container"` (default
`"window"`, the native modal layer with focus trap/restore). `"container"` renders in-tree over the
nearest positioned ancestor (`position: "relative"`) — Escape works through a `keymap` binding, but
nsh 0.11.1 has no scoped focus trap there (Tab not trapped, focus not restored).

## HUD, effects, motion, Liquid Glass

- HUD: `Waveform`/`AudioLevel`, `LiveTranscript`, `InlineConfirm` (default-deny consent bar; kit
  `sm` buttons; `onConfirm`/`onDeny`), `RingMeter`. Surfaces via `hudSurface()`/`hudBackdrop()`
  (30 pt blur, 26 pt radius, 12 pt transparent shadow margin; `hudWindow()` is the separate pure
  window-layout helper for the floating HUD window, taking size + `visibleBounds`); blur-less hosts
  and reduce-transparency get the opaque `hud-fill` fallback, and Windows 10 / GPUI / reduced-power
  hosts pass `opaque: true`.
- Effects: `SpotlightCard`, `BlurText`, `CountUp`, … (ReactBits-inspired, tokens only).
- Motion pieces: `NumberFlow`, `BlurReveal`, `FluidHighlight`, `MorphSwitch`, `formatFixed`.
- Liquid Glass: `LiquidButton`, `LiquidMenu`, helpers `liquidTier`/`liquidControl`/`liquidPopover`/
  `liquidTint`/`liquidInk` — see [liquid-glass.md](liquid-glass.md).

## What the app still owns

Application workspaces/domain pages, routing, app state, networking, product widgets built from
`nsh/base` parts, the app's own i18n catalogs and copy, and its `nsh.json` theme overrides — the
library is application-neutral. Product-domain composites belong in the app; reusable pieces are
contributed back through an OpenSpec change and a new tag.
