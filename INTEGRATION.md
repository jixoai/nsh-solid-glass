# Integration contract — Solid Glass on nsh

This is the executable contract for consuming the Solid Glass layer from another nsh app. It mirrors
the cross-repo contract behind issue #17 and is kept true to this repository: every import path, command
and platform limit below is what the repo actually provides.

## 1. The public layer

The versioned public layer is exactly:

- `src/sg/**` — the entry `src/sg/index.ts`, materials, primitives, icons, progressive blur, window helpers, the
  three window shells (`src/sg/layout.tsx`, `src/sg/native-shell.tsx`, `src/sg/unified-shell.tsx`) over the internal
  shared core (`src/sg/shell-core.tsx`) and the compact native-material window `SmallWindow` (`src/sg/small-window.tsx`);
- `theme/solid-glass.json` — the pinned theme tokens;
- `INTEGRATION.md` — this contract.

`src/pages/**`, `src/shell/**`, `src/preview/**`, `App.tsx` and the tests are the demo gallery. They are
specimens, not a component library: do not import them, copy implementations out of them, or include them in the
public version. `src/shell/AppShell.tsx`, `src/shell/NativeShellDemo.tsx` and `src/shell/UnifiedShellDemo.tsx` are demo wrappers
that pass this repository's registry to the public layouts.

`src/sg/index.ts` is the single import. It re-exports every public symbol once:

| Module | Public symbols |
| --- | --- |
| `src/sg/ui.tsx` | `Pane`, `Panel`, `PopoverPane`, `Btn`, `Chip`, `Field`, `Section`, `Demo`, `Divider`, `Dot`, `Row`, `Swatch` (`Kbd` is exported from the kit) |
| `src/sg/materials.ts` | `R` (including `R.floating = 18`), `BLUR`, `HUD_BLUR` (30 pt HUD backdrop blur), `cornerCurve`, `corners`, `pane`, `panel`, `popover`, `control`, `barSurface`, `field`, `primary`, `primaryDown`, `ink`, `well`, `knob`, `selected`, `hovered`, `pressed`, `badge`, `text`, `toneToken`, `toneInk`, `SemanticTone`, the floating canvas: `FLOATING_INSET` 12, `FLOATING_COMPACT_INSET` 8, `FLOATING_PANEL_GAP` 10, `floatingSurface()`, `floatingChrome()`, `floatingWindowChrome()`, `floatingPanel()`, and the HUD material: `HUD_SHADOW_MARGIN` 12, `HUD_SHADOW_EXTENT` 12, `HUD_SHADOW_LAYERS`, `shadowLayerReach()`, `hudShadowExtent()`, `hudSurface()`, `hudBackdrop()`, `HudSurfaceOptions` |
| `src/sg/motion.ts` | `MOTION` (fast 120 / base 150 / medium 200 / slow 240 / flow 300 / page 240 / hud 220 / hudMorph 280 / hudPanel 260 / breath 4800 ms; ease-out, ease-in-out, move, float, spring), `motion()`, `concentric()`, `blurReveal()`, `popupMotion()`, `POPUP_START`, `POPUP_END`, `POPUP_EXIT` |
| `src/sg/brand.tsx` + `src/sg/assets/icon.ts` | `GlassMark` (the Solid Glass icon rendered through `<Image>` from the generated inline data URI; the default layout brand mark; `src/sg/**` imports no file assets and `src/sg/assets/icon.svg` is the readable baseline) |
| `src/sg/language.tsx` | `LanguageSwitcher`, `applyLocalePreference`, `localePreference`, `LocalePreference` (follow system / English / 简体中文 via `nsh/i18n`) |
| `src/sg/controls.tsx` | `GlassSwitch`, `GlassCheckbox`, `GlassRadio`, `GlassRadioGroup`, `GlassField`, `glassFieldStyle`, `GlassNumberInput`, `GlassOtpInput`, `GlassShortcutInput`, `GlassProgress`, `GlassSlider` |
| `src/sg/page-transition.tsx` | `PageStack`, `pageMotion`, `nextDirection`, `PAGE_MOTION_MS` 280, `PAGE_EXIT_MS` 200, `PAGE_TRAVEL` 14, `PAGE_BLUR` 14, `PAGE_SHARED` (200ms float bezier), `PageDirection`, `PageStackProps` |
| `src/sg/kit/base.tsx` | `Button`, `IconButton`, `Link`, `Toggle`, `ToggleGroup`, `Badge`, `Card` + `CardHeader`/`CardTitle`/`CardDescription`/`CardContent`/`CardFooter`, `Separator`, `Kbd`, `GradientText` + `gradientTextStyle`, `Avatar`, `AvatarGroup`, `Skeleton`, `Spinner`, `Alert`, `Empty`, `Table` + `TableHeader`/`TableBody`/`TableFooter`/`TableRow`/`TableHead`/`TableCell`/`TableCaption`, `Label`, `FormField`, `Input`, `Textarea`, `Select`, `Combobox`, and the normalized aliases `Switch`, `Checkbox`, `Radio`, `RadioGroup`, `NumberInput`, `OtpInput`, `ShortcutInput`, `Slider`, `Progress` |
| `src/sg/kit/navigation.tsx` | `Tabs`, `Tab`, `NavIcon`, `Segmented`, `PanelTabs`, `Accordion`, `AccordionHeader`, `AccordionItem`, `AccordionTrigger`, `AccordionPanel`, `Collapsible`, `Breadcrumb`, `Pagination`, `pageSlots`, `ScrollArea`, `ResizablePanelGroup`, `ResizablePanel` |
| `src/sg/kit/grid.tsx` | `TileGrid` |
| `src/sg/kit/overlays.tsx` | `Popover`, `Dialog`, `ConfirmDialog`, `AlertDialog`, `DropdownMenu`, `ContextMenu`, `Menu`, `MenuSectionHeading`, `Sheet`, `HoverCard`, `Tooltip`, `Command`, `ToastCard`/`Toast`, `ToastViewport`/`ToastStack`, `MenuItem`, `MenuSeparator`, `DialogLayer` (`"window" | "container"`) |
| `src/sg/kit/liquid.tsx` | `LiquidButton`, `LiquidMenu`, `liquidTier`, `liquidNative`, `liquidRimmed`, `liquidControl`, `liquidPopover`, `liquidGlassEffect`, `liquidMenuOrigin`, `liquidTint`, `liquidTintFor`, `liquidEdgeShadow`, `liquidButtonControl`, `liquidInk`, `LIQUID_TINT_TABLE`, `LIQUID_GLASS_TINT_MAX`, `LIQUID_GLASS_TINT_MAIN_MAX`, `LiquidMaterial`, `WebLiquidMode`, `LiquidTier`, `LiquidTierOptions`, `LiquidShape`, `LiquidTintSurface`, `LiquidButtonProps`, `LiquidMenuProps` |
| `src/sg/kit/date.tsx` | `Calendar`, `DatePicker`, `TimeField`, `CalendarLabels` and the nsh date/time prop/value types |
| `src/sg/kit/color.tsx` | `ColorPicker`, `ColorArea`, `ColorSlider`, `ColorField`, `ColorSwatch`, `ColorEyeDropper` |
| `src/sg/kit/pickers.tsx` | `EmojiPicker` and the emoji entry/group/skin-tone types |
| `src/sg/kit/carousel.tsx` | `Carousel`, `CarouselContent`, `CarouselItem`, `CarouselPrevious`, `CarouselNext`, `CarouselPagination`, `CarouselPaginationItem` |
| `src/sg/kit/data.tsx` | `DataTable`, `Tree`, and the table/tree column, sort, selection and ref types |
| `src/sg/kit/toolbar.tsx` | `Toolbar`, `ToolbarGroup`, `ToolbarSeparator`, `MenuBar`, `MenuButton`, `Submenu` |
| `src/sg/kit/layout.tsx` | `SplitView`, `DockArea`, `NavStack`, `NavPage`, `createNavStack` (native re-export), `TitleBar` and the nsh split/dock/nav/title-bar prop and ref types |
| `src/sg/kit/layout-parts.tsx` | `AspectRatio`, `Drawer`, `Scrollbar` (SG compositions over View / Sheet / native Scrollbar) |
| `src/sg/kit/editors.tsx` | `Editor`, `RichEditor`, `TextView` and their nsh editor/document prop, ref, part-style and value types |
| `src/sg/kit/hud.tsx` | `Waveform`, `AudioLevel`, `WAVEFORM_BAR_ALPHA`, `LiveTranscript`, `InlineConfirm`, `isForbiddenConfirmKey`, `RingMeter`, `ringMeterTicks`, `RING_METER_TICKS`, `RING_METER_SIZES`, `RING_METER_MARK_ALPHA` and the HUD prop/state types (`WaveformProps`, `WaveformState`, `WaveformTone`, `AudioLevelBarsOptions`, `LiveTranscriptProps`, `InlineConfirmProps`, `InlineConfirmDenyReason`, `InlineConfirmOutcome`, `RingMeterProps`, `RingMeterCore`, `RingMeterTick`, `RingMeterTickOptions`, `RingMeterTickStatus`) |
| `src/sg/kit/consumer.tsx` | `Item`, `ItemGroup`, `ItemSeparator`, `Listbox`, `Status`, `PasswordInput`, `SearchField`, `PageHeader` and their prop/item/tone/label types (`ItemProps`, `ItemGroupProps`, `ItemSeparatorProps`, `ListboxItem`, `ListboxProps`, `StatusProps`, `StatusTone`, `PasswordInputProps`, `PasswordInputLabels`, `SearchFieldProps`, `SearchFieldLabels`, `PageHeaderProps`) |
| `src/sg/kit/stats.tsx` | `ChartStatCard` + pure `utcDayStartMs`, `utcDayKey`, `usagePointsFromSeries`, `buildUsageSeriesWindow` and types `ChartStatCardProps`, `ChartStatCardLabels`, `UsageSeriesBucket`, `UsageSeriesPoint` (the traceable statistics card, issue #190) |
| `src/sg/kit/motion-extras.tsx` | `NumberFlow`, `BlurReveal`, `FluidHighlight`, `MorphSwitch`, `formatFixed` |
| `src/sg/Icon.tsx` | `Icon`, `IconName` |
| `src/sg/progressive-blur.tsx` | `ProgressiveBlur`, `EdgeFade`, `buildRows`, `fallbackRows`, `nativeMode`, `backdropBlurAvailable`, `sidebarRampFor`, `rampMounted`, `rampProgress`, `clampSidebarBlurHeight`, `edgeFadeMask`, `edgeFadeMaskFor`, `PBDirection`, `PBMode`, `PBRow`, `BuildOptions`, `SidebarBlur`, `SidebarRampInput`, `RampProgressInput`, `ProgressiveBlurProps`, `EdgeFadeMaskInput`, `EdgeFadeInput`, `EdgeFadeProps` |
| `src/sg/version.ts` | `SG_VERSION`, `SG_RELEASE`, `SG_RELEASES_URL` (shown in the shell headers alongside the nsh runtime version) |
| `src/sg/shell-core.tsx` | Internal shared shell core (not re-exported from the barrel): `selectedPane`, `shellBrandMark`, `ShellBrandBlock` (the shared header brand block, `brandMode` per shell), `ShellAppearanceButton`, `ShellAppearanceCircle`, `WindowCaptionControls`/`CaptionButton`/`captionButtons`, `useSidebarBlur`/`SidebarBlurRamps`, `useContentScroll`, `AmbientLight`, `PagedContent`/`FilledContent`, `FloatingChromeLayer`, `FloatingCard`, `StatusDock`, `SlimStatusBar`, `floatingChromeStyle`, `useFloatingPanels`, `groupItems`, `DEFAULT_SHELL_LABELS`, `shellLabel`, `DEFAULT_BRAND`, `DEFAULT_BRAND_MODE`, `shellBrandMode`, `resolveNativeGlass`, and the `ShellItem`/`ShellBrand`/`ShellBrandMode`/`ShellLabels`/`ShellStatus`/`ShellContentMode`/`FloatingPanels`/`CaptionButtonSpec` types |
| `src/sg/ground.tsx` | Internal host-surface grounding helper (not re-exported from the barrel): `PageGroundContext`, `PageGroundProvider`, `pageGround`, `groundedFill`, `groundedSurface`, `GroundLayers` — the white-haze fix at the host surface itself (opaque `background` ground + flat fill/ground gradient layers, no overlay base Views) |
| `src/sg/layout.tsx` | `AppShell`, `AppShellProps` (incl. `brandMode?: ShellBrandMode`); re-exports `DEFAULT_SHELL_LABELS`, `groupItems`, `FloatingPanels`, `ShellBrand`, `ShellBrandMode`, `ShellContentMode`, `ShellGroup`, `ShellItem`, `ShellLabels`, `ShellStatus` from the shared shell core |
| `src/sg/native-shell.tsx` | `NativeShell`, `NativeShellProps` (incl. `brandMode?: ShellBrandMode`), `NativeShellSecondaryNav`, `SecondaryNavItem` (re-exports the shared shell types) |
| `src/sg/unified-shell.tsx` | `UnifiedShell`, `UnifiedShellProps` (incl. `brandMode?: ShellBrandMode`) (re-exports the shared shell types) |
| `src/sg/small-window.tsx` | `SmallWindow`, `SmallWindowProps` + types; pure helpers `smallWindowTier`, `smallWindowMaterial`, `smallWindowWash`, `smallWindowTint` (compat: always `undefined`), `smallWindowWindow`, `smallWindowBand`, `smallWindowLabel`; `windowDrag` prop; constants `SMALL_WINDOW_TOP_BAND`, `SMALL_WINDOW_BOTTOM_BAND`, `SMALL_WINDOW_FACE_INSET`, `DEFAULT_SMALL_WINDOW_LABELS` |
| `src/sg/window.ts` | `APP_BAR_HEIGHT`, `WINDOW_CAPTION_BUTTON`, `WINDOW_CAPTION_WIDTH`, `appWindowControls`, `WindowControlsDecision`, `nativeToolbarBrandShown` (true for every mode: the NativeShell toolbar always carries the brand since `feat-sg-native-topbar-brand`), `shellSidebarBrandForm` (the sidebar-pane brand fitting helper, UnifiedShell's control row: the full brand block only when the pane's leftover room after the runtime's `titleBar().left` inset, the toggle, the pane padding and any `sidebarHeader` slot holds it, else the mark only), `RAIL_FULL_WIDTH`, `RAIL_ICON_WIDTH`, `RAIL_DRAWER_WIDTH`, `RAIL_COMPACT_BREAKPOINT`, `RAIL_DRAWER_BREAKPOINT`, `DOCK_HEIGHT`, `DOCK_RAMP_HEIGHT`, `systemGlassAvailable`, `railModeFor`, `railWidthFor`, `windowBarHeight`, `sheetWindowInset`, `titleBarRoom`, `toolbarControlInset`, `insetsLabel`, `contentPaddingFor`, `hudWindow`, `HudWindowAnchor`, `HudWindowBounds`, `HudWindowInput`, `HudWindowLayout`, `HudWindowRect`, `SizeClass`, `RailMode` |
| `src/sg/views/ai-chat/` | `AIChatView`, `AIChatCommandView`, `AIChatProvider`, `useAIChat`, `createAIChat`, `DEFAULT_AI_CHAT_LABELS`, `resolveAIChatLabels`, `aiChatCommandSlice` and the public controller/view/slot/renderer types (`AIChatViewProps`, `AIChatViewSlots`, `AIChatRenderers`, `AIChatTranscriptApi`, `AIChatModelPickerApi`, `AIChatCommandViewProps`, `AIChatCommandViewSlots`, `AIChatCommandRenderers`, `AIChatController`, `AIChatOptions`, `AIChatTransport`, `AIChatRequest`, `AIChatRun`, `AIChatEvent`, `AIChatMessage` + part types, `AIChatLabels`, `AIChatCapabilities`, `AIChatModel`, `AIChatAttachment`, `AIChatError`, `AIChatCacheStats`, `AIChatCoalesceOptions`, `AIChatTelemetryEvent`, `AIChatStatus`) |
| `src/sg/preview/` | `PreviewPanel` (props incl. optional `onEntryIntent` and additive `syncStateToVariant`), `PreviewPanelProps`, `PreviewCatalogEntry`, `PreviewCatalogVariant`, `PreviewCatalogCategory`, `PreviewCatalogGroup`, `PreviewRenderer`, `PreviewRendererProps`, `PreviewPanelLabels`, `PreviewStateId`, `PreviewStateOption`, `PreviewSelection`, `PREVIEW_STATES`, `PREVIEW_OTHER_CATEGORY`, `DEFAULT_PREVIEW_PANEL_LABELS`, `resolvePreviewPanelLabels`, `previewResolveEntry`, `previewResolveVariant`, `previewResolveState`, `previewSupportFor`, `previewIsStateSupported`, `previewStateOptions`, `previewExplanationFor`, `previewFilterEntries`, `previewGroupEntries`, `previewParseSelection`, `previewVariantState` |

`selected` and `pressed` are materials, not primitives; the barrel exports them once, from
`./materials`. `src/sg/lucide.ts` is the generated icon table behind `Icon` (1.61.0 icons plus `github` from the pinned legacy 1.0.0 package); it is implementation, not a
separate public surface.

### Which layout

The layer exports **three window shells on one contract** — one nav, label, content, status,
sidebar-blur and floating-canvas contract; three distinct chrome skins — plus **`SmallWindow`**, the
separate compact native-material layout for login, dialogs and no-form pages (below). They are not three
unrelated components: pick one by product shape, and everything on the shared list below works
the same way in all three. The shared core (`src/sg/shell-core.tsx`, internal) implements the
behaviour once; `src/sg/layout.tsx`, `src/sg/native-shell.tsx` and `src/sg/unified-shell.tsx`
are skins plus their responsive chrome.

| Pick | Skin | Lines up with | Use it for |
| --- | --- | --- | --- |
| **`AppShell`** | **Glass Shell** (Floating Canvas as its card variant) | Tool / gallery | A full-width native `TitleBar`, a glass rail (full / compact icon rail / drawer), the 34 pt glass dock with its ramp, an optional `topBar` slot inside the bar and a full-bleed fill mode. Pick it for galleries, dev tools, dashboards and apps with a persistent rail; `floatingCanvas` is its own opt-in card skin (the demo's window uses it). |
| **`NativeShell`** | **Native Vibrancy** | Mail / App Store | Two adjacent `TitleBar` panes (sidebar-vibrancy band + toolbar band), a grouped vibrancy sidebar with counts, search and a collapsing state, a pill toolbar with leading/actions/search clusters, an optional second nav column, a real phone layout (bottom bar + More sheet), and the same left sidebar as macOS on Windows. Pick it for desktop apps that mirror the platform's own chrome and need a phone path. |
| **`UnifiedShell`** | **Unified Toolbar** | Notes / editor split view | No top-bar band: a full-height sidebar (240 pt, or an overlay below 760 pt / compact) beside the main content, and an absolute topmost row of native `TitleBar` panes whose controls migrate between the sidebar and main edges. Sidebar states are binary — expanded or unmounted, never an icon rail. Pick it for split-view apps where the sidebar is shown or gone. |
| **`SmallWindow`** | **Small window** (native dialog window) | Login, 2FA/OTP, confirm, AI Live | A compact native-material window (not a page shell): `variant` `top` (44 pt glass band with the platform's real window controls + face card), `bottom` (face card inset 4 pt top/sides + >= 64 pt glass action band, no window controls at the top) or `whole` (whole-window material, no face card). Slots only (`header?`, `children`, `footer`) plus `brand`/`title`/`kindLabel`; material follows the AppShell floating canvas (`sidebar` behindWindow on macOS, Windows host blur/Mica wash, iOS material, web 78% wash + blur, opaque fallback incl. Android at every API level) and the whole non-interactive surface drags via root `desktop={{ windowDrag }}` (`windowDrag={false}` for in-app hosts). It is the native dialog window — `Dialog`/`ConfirmDialog`/`AlertDialog` stay in-window modals. Default mapping: login → `top`/`whole`, dialog → `bottom`. |

```tsx
// AppShell — Glass Shell
import { AppShell, type ShellItem } from "./ui/solid-glass";
<AppShell items={items} activeId={route()} onNavigate={route.set}>
  <Page />
</AppShell>
```

```tsx
// NativeShell — Native Vibrancy
import { NativeShell, type ShellItem } from "./ui/solid-glass";
<NativeShell items={items} activeId={route()} onNavigate={route.set}>
  <Page />
</NativeShell>
```

```tsx
// UnifiedShell — Unified Toolbar
import { UnifiedShell, type ShellItem } from "./ui/solid-glass";
<UnifiedShell items={items} activeId={route()} onNavigate={route.set}>
  <Page />
</UnifiedShell>
```

#### Three skins, one contract

The shared contract — identical name and meaning in `AppShell`, `NativeShell` and `UnifiedShell`:

- **Nav and chrome slots:** `items` (`ShellItem`: `id`, `title`, `icon`, `group`, optional `detail`,
  `badge`, `count` — `count` now renders in all three sidebars/rails), `activeId`, `onNavigate`,
  `onItemIntent?: (id: string) => void` (optional intent preload: fired with the item id when a nav
  row is hovered (`onMouseEnter`) or takes keyboard focus (`onFocusIn`) — rail/sidebar rows and NativeShell's
  phone tabs (Windows uses the same left sidebar); report-only, look and behaviour unchanged when omitted; e.g. a
  consumer preloads a lazy page chunk there), `onBack?: () => boolean` (optional app-level back
  routing for flat in-shell routing: each shell registers ONE `nsh/mobile` `BackHandler.on("press")`
  listener in an `effect` only while it may take the press — its own overlay is open (AppShell/NativeShell
  drawer, UnifiedShell overlay sidebar) OR `onBack` is provided — and returns before registering when
  neither applies, so nsh's default back (the top `NavStack` pop, else the app exit) and Android's
  predictive-back preview stay untouched; while the overlay is open the listener closes it and returns
  true without calling `onBack`, otherwise it returns `props.onBack?.() === true` so `false`/omitted
  falls through (pinned nsh 0.11.1; the 0.12.0 regression `longbridge/nsh#9242`, where a listener
  returning false suppresses the stack pop, is tracked upstream); the phone More sheet is a native
  Dialog that takes the press before listeners; iOS keeps listeners but never calls them on a device.
  Page-level back interception is the official `NavPage` contract (`popOnBack` reactive boolean,
  `onBackPress`, `onDismiss`, `popOnSwipe` — `https://nsh.dev/docs/navigation/`), not `onBack`; see the
  kit `NavPage` doc), `brand` (`ShellBrand`: `name`, optional `subtitle`, `glyph`,
  `logo`), `brandMode?: "none" | "logo" | "full"` (default `"full"`: `"none"` no brand,
  `"logo"` mark only, `"full"` mark + name + subtitle; narrow bars shrink `"full"` to the
  mark (AppShell keys this on `narrowBar`; a collapsed wide rail keeps full); UnifiedShell's
  sidebar control row shrinks further to the mark when `titleBar().left` (≈77 pt) plus the
  toggle and any `sidebarHeader` slot leave too little room (`shellSidebarBrandForm`); the
  mark holder is non-shrinking, the brand wrapper shrinkable (`minWidth` = the mark) with a
  `minWidth: 0, flexShrink: 1` title column so a long name ellipsizes, and the slot
  container clips its line; the brand always renders in the top header — AppShell bar left
  cluster, NativeShell main toolbar row (every mode, expanded sidebar included; the
  sidebar `TitleBar` pane carries only the collapse toggle + `sidebarHeader` slot),
  UnifiedShell control row (or main bar when hidden) — never in the sidebar body or its
  overlay), `title`/`subtitle`
  (default to the active item; centered in the header's middle region on wide desktops,
  left-aligned on narrow/drawer bars), `headerActions`, `headerMeta`, `children`,
  `renderPage`, `labels` (`Partial<ShellLabels>`; `DEFAULT_SHELL_LABELS` is one shared set),
  `languageControl`, `railFooter`, `appearanceToggle`, `onAppearanceChange`, `ambientLight`,
  `contentMaxWidth`, `nativeGlass`, `sidebarSearch`, `toolbarLeading`.
- **Content mode:** `contentMode?: "padded" | "fill"` (`ShellContentMode`, default `"padded"`).
  `"padded"` keeps the shell-owned scrolling, padded, `contentMaxWidth`-capped page area. `"fill"`
  renders no outer `Scroll`, no page padding and no width cap; the page fills the content region
  (safe-area sides/bottom and the status row / phone nav stay clear) and owns its own scrolling.
- **Status area:** `statusLeft?: JSX.Element`, `statusRight?: JSX.Element`, `showStatusBar?: boolean`
  (default true). The status area shows when `showStatusBar !== false` and at least one slot is set
  (AppShell additionally shows its default left dot + page title whenever `showStatusBar` is true).
  Each skin keeps its own presentation: AppShell a 34 pt glass dock + progressive ramp with the
  rail-mode readout appended; NativeShell a slim row under the content (desktop only; hidden on
  phones); UnifiedShell a slim row inside main (the floating card in `floatingCanvas`).
- **Collapse state:** `defaultCollapsed` and `onCollapsedChange?: (collapsed: boolean) => void` on
  all three. Pinned toggles report; AppShell and NativeShell drawer open/close toggles do not;
  UnifiedShell also reports the overlay sidebar closing on navigation.
- **Sidebar edge blur:** `sidebarBlur?: "auto" | "always" | "off"` (default `"auto"`),
  `sidebarBlurHeight` (18 pt, clamped 8–48), `sidebarBlurMode?: "blur" | "fallback"` — on all three.
  UnifiedShell's sidebar measures its own scroll and shows the same ramps (its panel carries no
  overlaid header, so the top ramp is `sidebarBlurHeight` deep).
- **Immersive list edges (`edgeFade`):** additive `edgeFade?: boolean` (default `false`) on all
  three shells and the public `PreviewPanel`. When true the scrolling nav/rail viewport wears a
  vertical `maskImage` fade (`edgeFadeMask`/`edgeFadeMaskFor` via the `EdgeFade` wrapper): the
  bottom edge fades while content continues past the viewport, the top edge once content has left
  the top edge, both mid-scroll; a fitting nav draws no mask. It is independent of `sidebarBlur` —
  with `sidebarBlur="off"` the layout still measures the nav for the mask; nsh 0.11.1's source
  draws `maskImage` on macOS, iOS, Windows, Linux/GTK and the web, and Android's encoder includes
  it (no Android host run here), while GPUI drops `maskImage` (documented boundary). The mask
  fades the viewport wrapper around the `Scroll` (not the scrolling content: its box moves with
  the scroll). Look unchanged when omitted.
- **Floating canvas:** `floatingCanvas`, `floatingPanels` (`right`, `bottom`, `rightWidth` default
  300, `bottomHeight` default 200, `collapseBelow` default 1100), `windowBackdrop?: "blur" | "window"`
  — on all three. One `floatingSurface()` card; in UnifiedShell the sidebar stays on the window
  chrome and the **main content** becomes the inset card (the floating control row clears it by
  `barHeight() + inset`), so `floatingPanels` right/bottom live inside that card.

**Skin-specific props** (intentionally not cross-wired; the reason is part of the contract):

| Prop | Skin | Why |
| --- | --- | --- |
| `topBar`, `topBarPlacement` | `AppShell` only | They render inside a full-width `TitleBar` band. `NativeShell` splits its bar into two `TitleBar` panes (a toolbar slot there is `toolbarLeading`/`toolbarActions`/`toolbarSearch`), and `UnifiedShell` has no top-bar band — its controls are the floating overlay row. |
| `toolbarActions`, `toolbarSearch` | `NativeShell` only | The full-pill action capsule and 31 pt search pill are the vibrancy toolbar's own cluster; AppShell and UnifiedShell express actions with `headerActions`/`headerMeta`. |
| `secondaryNav` (`NativeShellSecondaryNav`) | `NativeShell` only | The second nav column is part of its vibrancy workspace (sits beside sidebar and content, survives collapse and Windows, drops on phones). In the other two, a right-hand pane is `floatingPanels.right`. |
| `mobileNav`, `mobileNavMax`, `forceMobile` | `NativeShell` only | Only NativeShell has a phone bottom bar + More sheet; AppShell's narrow path is the drawer, UnifiedShell's is an overlay sidebar. |
| `sidebarHeader` | `NativeShell`, `UnifiedShell` | Extra content in the sidebar's top band, after the toggle (NativeShell sidebar `TitleBar` pane, which carries no brand since `feat-sg-native-topbar-brand` — the toolbar brand is the NativeShell brand; UnifiedShell sidebar control row, after the toggle and brand block). AppShell's rail overlay carries only `sidebarSearch`; its extra rail controls are `railFooter`. |

#### Workspace options

`onAppearanceChange?: (scheme: "light" | "dark") => void` (all three shells) runs after the built-in sun/moon
toggle has already called `setColorScheme`. The default is unchanged; persist the value wherever your app keeps
its preference (no storage is imposed by the layer). A custom toggle keeps working with `appearanceToggle={false}`.

`contentMode?: "padded" | "fill"` (default `"padded"`) chooses what owns scrolling in every shell.
`"padded"` is the existing one padded, `contentMaxWidth`-capped page area. `"fill"` renders no outer
`Scroll` and no default padding/width cap: `children` (and `PageStack`/`renderPage`, which keep their
BlurIn/BlurOut) fill the content column's remaining height below the toolbar and above the status row /
phone bottom nav. Side and bottom safe-area insets, the status row and the phone nav placement are
preserved. Use it when the page is a workspace of independent scroll columns; otherwise keep the default.

`secondaryNav?: NativeShellSecondaryNav` adds an independent, scrollable second column between the primary
sidebar and the content on every desktop/non-mobile mode — including a collapsed primary rail (Windows included). Its rows use the same selected glass pane, continuous corners and motion as the primary nav.
`SecondaryNavItem` is `{ id, title, icon?, count?, badge?, detail?, disabled? }`; the group is
`{ items, activeId, onNavigate, title?, accessibilityLabel?, width?, header? }` (default width 200 pt,
clamped to the window). `activeId`/`onNavigate` are consumer content state: the primary `activeId` still drives
`PageStack` page transitions, so a secondary section changes inside the current page rather than routing.
Disabled rows are inert. On phones the column is not rendered (the bottom bar and More sheet are the phone nav),
so design the secondary sections to also be reachable inside the page on narrow screens. `secondaryNav` is a
`NativeShell` option: the other two skins cover right-hand panes with `floatingPanels.right`.

#### Rail collapse state (`defaultCollapsed` / `onCollapsedChange`)

All three shells accept `defaultCollapsed?: boolean` (start with the sidebar/rail collapsed) and
`onCollapsedChange?: (collapsed: boolean) => void` (called when the user toggles the collapse
control, with the new collapsed state). `AppShell`'s `collapsed` means the rail is pinned off:
it reports compact at a wide width (and remains drawer below 600 pt or with a compact size class);
drawer open/close toggles are not reported. `NativeShell` reports its pinned sidebar state the same
way (`defaultCollapsed` starts it collapsed; drawer toggles are not reported; the phone bar has no collapse toggle). `UnifiedShell` reports its binary sidebar state (and also when a
navigation closes an overlay sidebar on a narrow window). Persist the value where the app keeps its
preference and pass it back as `defaultCollapsed`.

#### Immersive content and top-bar slot

`contentMode="fill"` hands the right content region to the page edge-to-edge: no outer `Scroll`, no
page padding and no `contentMaxWidth` cap; `PageStack fill` (and `renderPage`) fills the region's full
width and height so the page owns its own scrolling and columns. It works in classic and
`floatingCanvas` (the card's inset, corners and ambient light still bound the page) and honors
safe-area sides/bottom. The status area is separate — pass `showStatusBar={false}` (or omit both
status slots in NativeShell/UnifiedShell) when the page should be fully immersive. The default
`"padded"` branch is unchanged. Works the same in all three shells; in UnifiedShell the fill region is
the main column below the floating control row.

`topBar?: JSX.Element | ((activeId: string) => JSX.Element)` renders inside the native
`TitleBar` beside the rail toggle, so window drag, traffic-light/caption-button insets and safe
areas stay intact. `topBarPlacement="center"` (default) keeps the title/subtitle and gives the
slot the flexible center; `"replaceTitle"` replaces the title/subtitle block. On narrow windows
(below the compact-rail breakpoint) or a compact size class with a `topBar`, title/subtitle give
way to the slot while the toggle and `headerActions` remain; a wide window with a deliberately
collapsed rail keeps the title. The function form receives the current `activeId`; because it
re-evaluates on route changes, keep stateful toolbar contents in the element form or their own
signal. `topBar`/`topBarPlacement` are `AppShell`-specific: `NativeShell` splits its title bar into
two panes and exposes `toolbarLeading`/`toolbarActions`/`toolbarSearch`, and `UnifiedShell` has no
top-bar band at all.

A full-bleed workspace (canvas, editor, browser) pairs this with a split `PanelTabs`: the strip
lives in the top bar and the panels fill the body, sharing one controlled tab list.

```tsx
import { PanelTabs, type PanelTab } from "./ui/solid-glass";

const tabs: PanelTab[] = [
  { id: "canvas", label: t("tabs.canvas"), icon: "palette" },
  { id: "browser", label: t("tabs.browser"), icon: "globe" },
];
const activeTab = signal("canvas");

<AppShell
  items={items}
  activeId={route()}
  onNavigate={route.set}
  contentMode="fill"
  showStatusBar={false}
  topBarPlacement="replaceTitle"
  topBar={(activeId) => (
    <PanelTabs
      parts="strip"
      tabs={tabs}
      value={activeTab()}
      onChange={activeTab.set}
      tooltipDelay={350}
      testID="workspace-tabs"
    />
  )}
>
  <PanelTabs
    parts="panels"
    tabs={tabs}
    value={activeTab()}
    onChange={activeTab.set}
    renderPanel={(tab) => <WorkspaceSurface tab={tab} />}
    panelStyle={{ flex: 1, minHeight: 0 }}
  />
</AppShell>
```

The same composition works for a browser panel: give each tab `status` (`"idle" | "ok" |
"busy" | "warn" | "error"`), `statusLabel` and a rich `tooltip` (URL/binding, fps, lease or
failure reason) and put the connection state on the tab instead of inside the body:

```tsx
const browserTabs: PanelTab[] = [
  {
    id: "docs",
    label: t("browser.docs"),
    icon: "globe",
    status: "ok",
    statusLabel: t("browser.online"),
    tooltipLabel: t("browser.docsTooltipLabel"),
    tooltip: (
      <View style={{ gap: 2 }}>
        <Text>{t("browser.url", { url: "docs.example.test" })}</Text>
        <Text>{t("browser.lease", { id: "studio-1" })}</Text>
      </View>
    ),
  },
  {
    id: "preview",
    label: t("browser.preview"),
    icon: "eye",
    status: "busy",
    tooltip: t("browser.previewTooltip"),
  },
];

<PanelTabs
  parts="strip"
  tabs={browserTabs}
  value={activeBrowser()}
  onChange={activeBrowser.set}
  onAddTab={addBrowser}
  actions={<BrowserTools />}
  testID="browser-tabs"
/>
```

`PanelTabs` renders the strip only (`parts="strip"`, sized to fill the top-bar row), the panels
only (`parts="panels"`, fills its container), or both (`parts="all"`, default). All copy is
prop-driven; pass localized `labels.status` labels for the status descriptions.

A complete `NativeShell` workspace wiring (no demo code): three independently scrolling columns, a secondary
settings column, a status row and an appearance preference. `Scroll`, `View` and `signal` come from `nsh`.

```tsx
import { Scroll, setColorScheme, signal, View } from "nsh";
import {
  NativeShell,
  type NativeShellSecondaryNav,
  type SecondaryNavItem,
  type ShellItem,
} from "./ui/solid-glass";

const items: ShellItem[] = [
  { id: "workspace", title: t("nav.workspace"), icon: "list", group: t("nav.groupStart") },
  { id: "settings", title: t("nav.settings"), icon: "settings", group: t("nav.groupStart") },
];

const sections: SecondaryNavItem[] = [
  { id: "general", title: t("settings.general"), icon: "sliders-horizontal" },
  { id: "appearance", title: t("settings.appearance"), icon: "sun" },
  { id: "advanced", title: t("settings.advanced"), icon: "circle-x" },
];

// Consumer-owned state: routing for the page transition, and the secondary
// section + appearance inside the current page.
const section = signal("general");
const appearance = signal(loadAppearancePreference()); // "light" | "dark"
setColorScheme(appearance());              // apply the persisted scheme at launch

const secondary: NativeShellSecondaryNav = {
  items: sections,
  activeId: section(),                     // primary activeId still drives page transitions
  onNavigate: section.set,
  title: t("settings.sections"),
  accessibilityLabel: t("settings.sections"),
};

function WorkspacePage(props: { pageId: string }) {
  return (
    <View style={{ flex: 1, flexDirection: "row", minHeight: 0 }}>
      <Scroll style={{ flex: 1 }}>
        <SessionList />
      </Scroll>
      <Scroll style={{ flex: 1 }}>
        <Conversation pageId={props.pageId} section={section()} />
      </Scroll>
      <Scroll style={{ flex: 1 }}>
        <Detail section={section()} />
      </Scroll>
    </View>
  );
}

<NativeShell
  items={items}
  activeId={route()}
  onNavigate={route.set}
  contentMode="fill"
  secondaryNav={secondary}
  statusLeft={<StatusRow />}
  appearanceToggle
  onAppearanceChange={(scheme) => {
    appearance.set(scheme);
    saveAppearancePreference(scheme);      // your persistence (key, file, user defaults)
  }}
  renderPage={(id) => <WorkspacePage pageId={id} />}
/>
```

With `renderPage`, `children` is ignored for the page body (the stack needs both pages for the BlurOut/BlurIn).
Pass one or the other. On phones `secondaryNav` is not rendered, so the same sections must also be reachable
inside the page (a segmented control or a list); `contentMode="fill"` still keeps the content above the bottom
bar and inside the safe-area insets. `statusLeft`/`statusRight` render in the slim status row (desktop; hidden
on phones).

Read `props.activeId`, `props.title` and the other changing props where they are used (the layout does); do not
destructure a consumer component's props. Pass `activeId={route()}` and `onNavigate={route.set}`; the layout
follows the signal.

#### Sidebar edge blur

All three shells give the sidebar/rail the same progressive edge blur as the dock and phone bar, on by default
only when it does something (`sidebarBlur` is supported by `AppShell`, `NativeShell` and `UnifiedShell`):

```ts
sidebarBlur?: "auto" | "always" | "off";  // default "auto"
sidebarBlurHeight?: number;               // default 18 pt, clamped 8–48: bottom ramp depth / top ramp minimum
sidebarBlurMode?: PBMode;                 // default nativeMode(); GPUI passes "fallback"
```

`sidebarBlurMode` is shared by every progressive ramp in that layout: the sidebar edge ramps and the
AppShell dock ramp / NativeShell phone bottom-bar ramp. UnifiedShell's sidebar has no overlaid header over
its scroll (its search row sits above the scroll in flow, and the brand moved to the control row), so its
top ramp stays `sidebarBlurHeight` deep; the blur bindings are the same shared core. A GPUI embed that passes `"fallback"` gets the
opaque tint on all of them instead of masked blur layers.

`"auto"` measures the nav scroll viewport and content through `onLayout`/`onScroll` (`offset`, `contentSize`,
`size`) and mounts a ramp only while the content overflows: bottom at the top, both mid-scroll, top at the end,
with 1 pt hysteresis at both edges and the overflow threshold. Short navs mount no ramp and no mask; hidden
sidebars (collapsed, closed drawer, phones) do not measure. `"always"` draws both ramps whenever the sidebar has
content, for a demo or a brand that wants the chrome fixed. `"off"` mounts no ramp and attaches no measurement
handlers; the nav Scroll is remounted when it is turned back on so the first decision uses fresh measurements.

The nav `Scroll` reaches the sidebar panel's top edge in AppShell and NativeShell (including drawers and the
compact rail), with the optional `sidebarSearch` row painted as an absolute overlay above it (the brand moved to
the top header, so the overlay no longer carries a brand row; AppShell became the third shell with `sidebarSearch`
in the unification release). Both the overlay and the scroll content use the same fixed top clearance (`paddingTop`
for the scroll content), so the first row rests below the search row at offset 0 while scrolled rows pass beneath
the overlay header and the top edge ramp. The top ramp is at least as tall as the overlaid search header so
scrolled rows soften behind the search rather than reading as raw text under the overlay. UnifiedShell's sidebar
carries no overlay header: its sidebar `Scroll` starts below the in-flow search row (the brand moved to the
control row), and its `sidebarBlur` ramps measure the scroll and span the sidebar's true edges.

Each ramp is three layers (the same restrained stack the dock and phone bars use, drawn over the sidebar band) of the same masked
`backdropFilter` stack (MagicUI band masks per layer, the last layer clipped at the strong edge; blur
`maxBlur / 2 ** (N - 1 - k)`): the bottom ramp is `sidebarBlurHeight` deep (18 pt, clamped 8–48) and the top ramp is
`max(sidebarBlurHeight, overlay header height)` so it covers the search header. While the nav overflows the stacks stay
mounted and slide along their edge by a pure 0..1 `rampProgress` (`translate` + `motion(MOTION.base, MOTION.ease,
"transform, opacity")`; reduced motion snaps), instead of toggling on a boolean; fits and `off` unmount them. On the
in-app token-fill + blur path (non-native, non-Mica, non-floating) the host sidebar pane itself is grounded
(`groundedSurface(fill, BLUR.pane, [])` from `src/sg/ground.tsx`: an opaque `token("background")` ground plus the
sidebar fill as a flat gradient layer on the same element) so the masked blur samples a flat surface instead of the
sidebar pane's translucent fill pulled in by the nested backdrop-filter group; no overlay base Views exist; the native
material paths keep their system material. On macOS/iOS the masked blur draws alone over the native
sidebar material (the drawer keeps `withinWindow`); on web/Windows it is the same CSS stack. `"fallback"` (selected
by `nativeMode()` on Linux/GTK, Android at every API level in nsh 0.11.1 (longbridge/nsh#8715) and in a terminal,
passed explicitly by a GPUI host) paints the opaque
`fallbackRows` tint in the sidebar's own fill colour. The pure `sidebarRampFor` decision and the height clamp are
exported for tests and custom chrome.

#### Immersive list edges (`edgeFade`)

`edgeFade?: boolean` (default `false`) is supported by `AppShell`, `NativeShell`, `UnifiedShell` and the
public `PreviewPanel`. When true the scrolling nav/rail viewport wears a vertical edge fade mask that melts
the list's edges into the background (Owner 2026-12-31 request):

```ts
edgeFade?: boolean; // default false; the nav/rail viewport wears the edgeFadeMask fade
```

`edgeFadeMask({ top, bottom })` is the pure recipe: a `maskImage` `linear-gradient(to bottom, transparent 0%,
black <top>%, black <100-bottom>%, transparent 100%)` with percentage-only stops (no `calc()`, no lengths) so
nsh's CSS gradient parser accepts it on every backend; a 0 fade omits its `transparent` stop, both 0 yields
`undefined`, negatives/non-finite clamp to 0 and top + bottom to 100%. `edgeFadeMaskFor({ offsetY,
contentHeight, viewportHeight, height? })` derives the mask from the measured list over
`rampMounted`/`rampProgress` (a fit or unmeasured list draws none; top fades only after content leaves the
top edge, bottom while content continues past the viewport, both mid-scroll; fade depth is
`sidebarBlurHeight` clamped 8–48, converted to a percentage of the viewport and capped at 50% per edge).
`EdgeFade` is the exported wrapper (`state`, `enabled?`, `style?`, `testID?`, `children?`): a `View` around
a `Scroll` viewport that applies `maskImage` when a mask exists — its style comes from the pure
`edgeFadeViewStyle(mask, base)` helper (maskImage key only when a mask exists) — and exposes the mask (or
`"none"`) as `accessibilityValue.text`. **Testability boundary (nsh 0.11.1):** live tests pin the
recipe/decision (the mask value, the scroll state, the wrapper presence, the shell wiring and the a11y
readout); `maskImage` application on the viewport wrapper is verified by the static contract gate rule (ac)
plus a source read (and unit-tested through `edgeFadeViewStyle`), because nsh 0.11.1 `app.viewStyle` does
not expose `maskImage` — a dropped `maskImage` style fails the gate, not the live readout. Shells derive
the mask from the same measurement as the sidebar ramps and keep measuring the nav with `sidebarBlur="off"`
when `edgeFade` is true; the measured scroll offset resets only on the `measuring()` false→true transition
(`const measuring = computed(() => setting() !== "off" || edgeFade())` — the measured Scroll actually
mounts/remounts: an `edgeFade` off↔on toggle with blur off, or blur off→auto with `edgeFade` off, starts at
the top), while same-while-measuring toggles (blur auto↔always↔off with `edgeFade` on, auto↔always with
`edgeFade` off, blur off→auto with `edgeFade` on) never remount and keep the mid-scroll offset/ramp/mask. `PreviewPanel` builds `railEdgeState` from its rail measurements (`RAIL_BLUR_HEIGHT` depth).
The mask is static per state (no motion tokens) and does not use `backdropFilter`; nsh 0.11.1's source
draws `maskImage` on macOS, iOS, Windows, Linux/GTK and the web (Android's encoder includes it; no Android
host run here), and GPUI drops `maskImage` (documented boundary). On web a role-less wrapper carrying
`accessibilityValue` gets nsh's hidden `-value` description node + `aria-describedby` (not focusable, not
audible on its own; low impact). `EdgeFade` testIDs: `${prefix}-rail-edge-fade` (PreviewPanel),
`sg-shell-rail-edge-fade`/`sg-shell-drawer-edge-fade`, `native-sidebar-edge-fade`/`native-drawer-edge-fade`,
`unified-sidebar-edge-fade`.

#### Floating canvas (opt-in)

`floatingCanvas?: boolean` (default `false`) is supported by all three shells. In `AppShell` and `NativeShell`
it swaps the classic top bar / rail / content split for one full-window chrome layer plus one large floating
content card; in `UnifiedShell` the sidebar stays on the window chrome and the main content becomes the inset
card (the floating control row clears it by `barHeight() + inset`), so its sidebar remains the skin's
full-height pane. The classic layout — structure, testIDs, fills, drawer, phone bar, safe areas and
`nativeGlass` — is unchanged when the prop is absent or false, so existing pins need no migration.

```tsx
<AppShell
  items={items}
  activeId={route()}
  onNavigate={route.set}
  sidebarBlur="auto"          // add sidebarBlurMode="fallback" on a GPUI embed
  floatingCanvas
  floatingPanels={{
    right: <Inspector />,          // optional
    bottom: <Timeline />,          // optional
    rightWidth: 300,               // default 300
    bottomHeight: 200,             // default 200
    collapseBelow: 1100,           // default 1100
  }}
>
  <Page />
</AppShell>
```

- **One chrome, one card.** The chrome layer (`sg-shell-chrome` / `native-chrome` / `unified-chrome`) spans the whole window and
  carries the material: macOS `sidebar` + `behindWindow`, Windows blur, iOS `backdropMaterial` + a positive
  `backdropFilter`. The top bar and docked rail/sidebar paint no app fill over it. The card
  (`sg-shell-canvas` / `native-canvas` / `unified-canvas`) uses `floatingSurface()` (18 pt continuous corners, high-opacity `card`
  fill over the opaque background, rim, inner hairline, edge, contact, shade) and is inset 12 pt (8 pt when the
  window is compact); it is clipped, carries ambient light, the page scroll and the status dock/status bar.
- **Windows 11 Mica (`windowBackdrop="window"`).** All three shells accept `windowBackdrop?: "blur" | "window"`
  (default `"blur"`, the existing per-view Windows host blur). On Windows with `nativeGlass` (classic
  or `floatingCanvas`), `"window"` reads the window-level system backdrop instead — the host window sets
  `"backdrop": "window"`, `"transparent": false` and a hidden title bar (the demo's `App.tsx` mounts
  `<Window id="main" transparent={false} backdrop="window">` on Windows over the transparent `nsh.json`
  launch defaults),
  so Windows 11 paints Mica behind the whole client area and the framed window keeps its native caption
  controls — and every chrome/navigation surface (the floating chrome layer and, classic too, the title
  bar, the docked rail/sidebar and its band, the toolbar and its band) paints
  `floatingWindowChrome()` (a 40% `background` token wash, no `backdropFilter`, no per-view
  `windows={{ backdrop }}`); a drawer or overlay sidebar floating over the page keeps an opaque readable
  fill, and the content column/card keeps its opaque readable fill. macOS, other platforms, the default and
  `nativeGlass={false}` are unchanged.
- **Grid parity.** Inside the card the content padding subtracts the outer inset (and the card owns the side safe
  areas), so the padded scroll page keeps the classic layout's width at every breakpoint; the dock/status bar/phone nav
  inside the card drop their own side safe-area padding. The chrome carries no divider lines between the top bar
  and the left column or between the sidebar and the card — elevation and the card rim are the separation.
- **Optional panels.** `floatingPanels` is absent by default. `right` and `bottom` mount only on a desktop at or
  above `collapseBelow`; below it they are not mounted at all (no fake pane, no separator, no reserved space) and
  the page takes the space back. Panes use `floatingPanel()` (concentric corners, `border` hairline) and scroll
  independently. On a phone the card keeps the 8 pt inset, NativeShell's bottom bar floats over the card, and no
  panel renders.
- **Fallbacks are honest.** No system material but a backdrop blur (web only — the blur-capable
  non-native fallback; native Windows uses the system material): `floatingChrome()` paints a 78%
  `background` tint + `BLUR.pane`. Linux/GTK, Android (every API level in nsh 0.11.1: backdrop blur
  leaks native heap, longbridge/nsh#8715), a terminal and any host passing `nativeGlass={false}`
  (a GPUI embed, or Windows `nativeGlass={false}`) get `floatingChrome(true)`, an opaque background
  tint with no blur; the card stays a readable high-opacity pane. A `windowBackdrop="window"` chrome on a backend without a window
  material (non-Windows) falls back to the ordinary native-glass or fallback branch. No transparent-window or
  system-material claim is made there.
- **Theme and motion.** No new theme token and no hex: the surfaces derive from `card`, `background`, `panel`,
  `border` and `glass-*`. Corners go through `corners()`, nested panes through `concentric()`, transitions through
  `motion()`. Page transitions still run through `PageStack` inside the card.
- **Demo-only switches.** The demo's own wrappers (`src/shell/AppShell.tsx`, `NativeShellDemo.tsx`) pass
  `floatingCanvas` so the app window uses the design; the public prop stays opt-in and the preview's
  AppShell/NativeShell `floating` and `floating-with-panels` variants mount both real layouts. There is no public
  URL flag for the canvas.

### Component catalog

The kit is the generic layer for consumer apps; only business-semantic composites (composer, conversation column,
workspace/settings shells) belong in a consumer. Every component is styled with the same materials, tokens,
continuous/concentric corners and motion helpers, and every visible label is a prop.

- **Actions:** `Button` (primary/secondary/outline/ghost/destructive; sm/md/lg; `shape: "control" | "pill"`;
  loading/selected; `leading`/`icon`/`label`/`children`/`iconRight`/`trailing` slots; `icon`/`iconRight` take a
  Lucide name or any custom node (`ButtonIcon`); rounded-end optical padding via `opticalEndInset`; `tooltip`),
  `IconButton` (`icon: ButtonIcon`, `tooltip`), `Btn` (`icon`/`iconRight: ButtonIcon`, `shape`), `Link`, `Toggle`,
  `ToggleGroup`, `LiquidButton` (native `glassEffect` where nsh has it, the Solid Glass `Button` everywhere
  else; capsule maps to the pill shape and rounded to control; see below).
- **Display:** `Badge` (default/secondary/outline/destructive/success/warning/info), `Card` family, `Separator`, `Kbd`,
  `GradientText` (a theme-token gradient painted inside the glyphs with `backgroundClip: "text"`; presets
  `brand`/`signal`/`foreground`/`shimmer`, `angle`, type props and `gradientTextStyle()` for a caller's own
  `Text`), `Avatar`/`AvatarGroup`, `Skeleton`, `Spinner`, `Alert`, `Empty`, `Table` family.
- **Traceable statistics card — `ChartStatCard` (`feat-sg-chart-stat-card`, additive on `sg-v2.11.0`, issue #190):**
  a statistics/KPI card is only legitimate when the backend returns a traceable, bucket-aggregated historical series;
  with no series there is no card. `src/sg/kit/stats.tsx` (barrel exports `ChartStatCard`, the pure helpers
  `utcDayStartMs`, `utcDayKey`, `usagePointsFromSeries`, `buildUsageSeriesWindow(series, days, now)` and the types
  `ChartStatCardProps`, `ChartStatCardLabels`, `UsageSeriesBucket`, `UsageSeriesPoint`). `points === undefined`
  renders nothing (no shell, no zero chart); `buildUsageSeriesWindow` lays the backend's day buckets (empty buckets
  omitted) into the contiguous last `days` UTC-day window ending at `now`'s UTC day, oldest first, filling omitted
  days with zero-height points and folding `deliveryFailed` into `failed` — never inventing values — and returns
  `undefined` for an undefined series. Props: `label`, `value` (`string | number`), `sub?` (`JSX.Element | string`),
  `points`, `detailSummary?`, `accessibilityLabel?`, `labels?: Partial<ChartStatCardLabels>`, `testID?` (default
  prefix `chart-stat-card`; derived `-label`, `-value`, `-sub`, `-mini-chart`, `-empty`, `-detail`, `-detail-summary`,
  `-detail-content`, `-detail-empty`, `-detail-chart`, `-detail-plot`, `-detail-yaxis`, `-detail-xaxis`,
  `-detail-legend`, `-detail-table`, `-detail-close`), `style?`. The whole card is one keyboard-reachable
  `role="button"` press target named `${label}: ${labels().accessibleHint}` (default hint "click to view statistics
  detail"): title row + `View details` + chevron, the big tabular value + sub-line, and a 40 pt read-only Canvas mini
  stacked-bar chart with no axes and square `cx.fillRect` bars (`token("success")` delivered, `token("destructive")`
  failed); an all-zero window shows the empty hint ("No records in this window") inside the card instead of a 0% chart.
  Pressing opens a read-only kit `Dialog` (`chart-candlestick` icon, size `lg` 640, `maxHeight` 560, header Close +
  footer Close): detail summary line, full stacked Canvas chart with integer y-axis ticks (`tickMax` = even ceiling of
  the max, half and 0), straight 1 pt `fillRect` grid lines, `MM-DD` x-axis labels (stride ≤ 8) and legend, and a kit
  `Table` per-day detail (Date / Total / Delivered / Failed / Segments) from the same points; an all-zero window shows
  the empty hint with no chart or table. Copy is prop-driven (`ChartStatCardLabels`, English defaults); no `nsh/i18n`
  import, no literal hex, no theme/motion/runtime/version change. Preview `display` entry `ChartStatCard` (covers the
  component + helpers + types; variants `week`/`sparse`; states `default`/`empty`; specimen builds the 7-day window
  through `buildUsageSeriesWindow` and sums the value/sub/summary from the same points). Tests: `stats.fixture.tsx` +
  `stats.test.tsx` (8) + one panel test; contract gate rule (aa) 46 probes + 33 self-test cases (724 → 757 self-checks; 782 total with rule (z)). **Chart deviation (standard rule 6):** the standard names a chart library and `nsh/base/plot`
  (`Plot`/`Bar` stack/`Grid`/`PlotAxis`/`PlotLabel`) ships in nsh 0.11.1; `ChartStatCard` deliberately keeps a static
  Canvas primitive — it is the Solid Glass component the standard names for NSH consumers and draws like the kit's
  existing Canvas primitives (`Waveform`/`RingMeter`: same theme tokens, deterministic geometry, one shared
  `chartScale` for mini and detail, square `fillRect` bars, straight 1 pt grid lines, no hover/tooltip/keyboard-row
  machinery in a read-only card). `nsh/base/plot` stays the upstream option to re-evaluate if/when a no-axis mini +
  read-only detail mode fits; consumers use this SG component, not a hand-rolled chart engine. Full notes in the
  chart-stat-card migration note below.
- **Forms:** `Label`, `FormField`, `Input`, `Textarea` (both controlled `value`/`onChange` or uncontrolled
  `defaultValue`; `invalid` merges with `error`; `onFocus`/`onBlur`; native `Input` host props pass through —
  `autoComplete` including `"one-time-code"`, `keyboardType` including `"numeric"`, `returnKeyType`,
  `autoCapitalize`, `autoCorrect`, `autoFocus`, `readonly` and accessibility/platform host fields), `Select` (optional localized `empty` node for
  the no-matches state; forwards `SelectItem` `group`/`detail`/`icon`, headings styled by the kit's muted heading),
  `Combobox` (single/multiple; forwards `SelectItem` `group`/`detail`/`icon`; controlled
  `query`/`onQueryChange`/`defaultQuery`, `filterable` (off shows the host's `items` as given while `onQueryChange`
  reports every edit), `loading` (busy list, empty state hidden), `open`/`onOpenChange`, `autoFocus`; caller
  `prefix`/`suffix` slots — the prefix renders beside `multiple` chips, which stay when no prefix is given, and
  `suffix` sits after the clear/trigger buttons as in `nsh/base`; optional `renderItem(item)`/`renderGroup(group)`
  replacing the default `OptionRow`/muted heading, with `groupStyle` on the heading, swapped reactively while the
  list is open; free-text commit via
  `commitQuery(query)` or its alias `onEnter(query)` — Enter pressed in the combobox input itself (focus inside a
  caller `prefix`/`suffix` control keeps that control's own Enter: a focused slot button presses, a slot input
  submits) with a non-empty query and no
  enabled item the list could choose (no local title match, or no item with `filterable={false}`) calls the callback
  with the typed query and closes the list, while a matching suggestion still chooses; the wrapper writes neither
  `value` nor the controlled `query` — the callback owns the commit; an uncontrolled query follows `defaultQuery`
  again whenever the list closes (even with a controlled `open`); disabling an open uncontrolled list closes it for
  good (re-enabling does not reopen; the base reports no close and the kit emits none); without a callback Enter
  commits nothing; with
  `filterable={false}` + `commitQuery`, supply only the current query's suggestions because any enabled item makes
  Enter choose the highlighted row), `Calendar` (single/range, keyboard, disabled matcher, localized `CalendarLabels`),
  `DatePicker` (glass trigger, popup/sheet, ranges, presets, optional time row), `TimeField` (segment editing,
  12/24-hour cycle), the color family (`ColorPicker`, `ColorArea`, `ColorSlider`, `ColorField`, `ColorSwatch`,
  `ColorEyeDropper`), `EmojiPicker` (search, groups, skin tones, annotations, ref, overridable
  `emptyLabel`/`loadingLabel`, default accessible label `"Emoji picker"`), plus the normalized
  `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`ShortcutInput`/`Slider`/`Progress`
  aliases (the `Glass*` names remain exported from `src/sg/controls.tsx`). Disabled normalized controls dim
  once at `opacity: 0.55`
  (matching `Input`/`Textarea`/`Select`) on the row or frame: Checkbox indicator and label/detail, Radio
  (per radio inside a `RadioGroup`), NumberInput field and steppers (without compounding the min/max spent
  dim), Field frame/icon/input/trailing, OtpInput row/cells/caret, ShortcutInput frame, Slider
  root/groove/range/thumb, and Switch track, label and detail. `GlassShortcutInput` wraps `nsh/base`
  `ShortcutInput` in the shared glass field (`glassFieldStyle()`, 36 pt, paddingHorizontal 12, 14 pt,
  `truncate` so a long label never overflows): `value`/`defaultValue` (keystroke text as `nsh/keymap`
  writes it, `""` none), `onChange(value: string)` (the base `({ value }) => …` event flattened to the
  kit's string shape), `placeholder` (English `"Record shortcut"` default), `disabled`, `accessibilityLabel`,
  `onFocus`/`onBlur`, `testID` and `style`; the base owns recording (focus starts it, the next key with its
  modifiers is the value shown as menus show it — `⌃⇧T` on Apple platforms, `Ctrl+Shift+T` elsewhere —
  modifier-only presses change nothing, Escape stops recording and keeps the value, Backspace/Delete alone
  clears with `onChange("")`, Tab/Shift+Tab move focus, app shortcuts are suspended while recording — the base component's own contract; the live tests cover Tab, Backspace and Delete clear), the
  wrapper paints the focus `focus-line` edge through `focusStyle` and colours an empty placeholder with
  `data-empty:text-muted-foreground`.
  `GlassSwitch.label` is optional for a bare switch: a switch row with no label or
  detail paints no top divider (labeled rows keep theirs unless `first` is set); `GlassSwitch.accessibilityLabel`
  names a bare or detail-only switch for screen readers and falls back to `label`.
- **Navigation:** `Tabs` (pill/underline, horizontal or vertical, native spring indicator, optional `scrollable`
  strip with hidden scrollbars and fading edges), `Tab`, `Segmented` (a single-choice radio group on `nsh/base` `RadioGroup`/`Radio`: `radiogroup`/`radio` roles, checked/disabled, horizontal Left/Right wrap with disabled skip, Space check, same glass well and selected pane), `PanelTabs` (add/close, dirty markers,
  orientation toggle, overflow scrolling and independently mounted panels; `parts`, `actions`, tab `status`
  and rich `tooltip`), `Accordion`, `Collapsible` (`variant?: "framed" | "bare"`, default `"framed"`: one `panel()` face with the row concentric at `concentric(R.card, 6)` and no ring on the row; `"bare"` drops the panel, padding and ring and uses the `R.control` row for a disclosure inside a caller `Card`/dialog),
  `Breadcrumb`, `Pagination`, `ScrollArea` (`height` fixed, `maxHeight` capped, otherwise fills the parent;
  the glass bar sits in a reserved `SCROLLBAR_GUTTER` column beside the viewport, never over the rows),
  `ResizablePanelGroup`/`ResizablePanel`, `Carousel` family (slides, previous/next, pagination), `Toolbar`/
  `ToolbarGroup`/`ToolbarSeparator`, `MenuBar`/`MenuButton`/`Submenu`, `SplitView` (native two/three-column
  split with controlled `columnVisibility`, `sidebarWidth`/`contentWidth` and `sidebar`/`content`/`detail`),
  `DockArea` (native dockable workspace with controlled `layout`, part callbacks and ref; SG part styles merged
  under caller `*Style` overrides), `NavStack`/`NavPage` with `createNavStack` (native routes/push/pop and
  system header props; SG page surface and token default header colours; the official back contract passes
  through: `popOnBack` reactive boolean prop default true, `onBackPress`, `onDismiss`, `popOnSwipe` —
  desktop/web draw the app `header` with a back control calling `state.pop()`, iOS/Android draw the system
  header back button `headerBackVisible`/`headerBackTitle`), `AccordionHeader`/`AccordionItem`/
  `AccordionTrigger`/`AccordionPanel` (the styled accordion parts for custom sections), and `TitleBar` (standalone
  SG title bar over the native `TitleBar` with the shell `barSurface` fill and native title-bar material).
- **Data collections:** `DataTable` (virtualized rows/columns, sort/selection/column resize-move, themed
  classes/styles maps, loading/empty slots, ref/callbacks; `scrollbar` defaults to `false` in this wrapper
  vs base's `true`; the inline `styles` map carries SG token colours and applies over `classes`, so consumers
  overriding colours pass `styles`, while layout/state classes can merge), `Tree` (virtualized expandable rows,
  keyboard, typeahead, ref, default row renderer; `reveal` defaults to `true` in this wrapper vs base's off),
  `Scrollbar` (standalone glass bar over a native `Scroll`/list ref; an overlay that must sit in the target's
  trailing gutter — reserve `paddingRight`/`paddingEnd` of `SCROLLBAR_GUTTER`, or use `ScrollArea`; static
  `Scrollbar.setTheme(...)` stays available, and the default thumb uses hover/active opacity classes).
- **Editors:** `Editor` (Glass field surface, continuous corners, focus edge and token gutter/line/selection/
  diagnostics/completion styles; every `nsh/base` Editor prop, `EditorRef`, value/onChange, selections, folds,
  search, scroll and commands forwarded; default accessible label `"Code editor"`), `RichEditor` (Glass field
  surface plus token document typography, node/mark styles and task checkbox — checked boxes fill with
  `primary` and mark with `primary-foreground`, AA in both schemes; session, ref, placeholder(s),
  bubble menu, content layer and callbacks forwarded; default accessible label `accessibilityLabel ?? placeholder ??
  "Rich text editor"`), `TextView` (Glass panel surface and token reading styles; markdown/html/document, render
  hooks, callbacks and `TextViewRef` forwarded; static `TextView.parse`/`parseHtml`/`plainText` remain attached;
  default accessible label `"Document"`). Kit `styles` maps apply before the consumer's (part by part; `nodes`/
  `marks` merge name by name).
- **Layout:** `TileGrid` — a responsive row-major grid with explicit or auto-derived columns, `colSpan`/`rowSpan`,
  deterministic `TileGridMetrics.rects`, a coordinate-matched non-interactive-by-default overlay, and an inner
  scroll when `height`/`maxHeight` constrains it. It mounts every cell (no virtualization); the caller renders the
  cells and owns their lifecycle.
- **Overlays:** `Popover`, `Dialog` (`size`/`maxHeight`; optional `layer?: "window" | "container"` — default
  `"window"` on the native `nsh/base` `Dialog` layer, `"container"` draws the same glass pane as an in-tree
  absolute layer inside the caller's positioned container), `ConfirmDialog`/`AlertDialog` (same sizing and
  `layer`), `DropdownMenu`,
  `ContextMenu`, `Menu` (the native `nsh/base` `Menu` in the SG popover pane with `popupMotion()` and the shared
  start/end styles; items are `MenuItem`/`MenuSeparator`/`Submenu`), `Sheet` (`fullscreen`, optional
  `layer?: "window" | "container"`; presented on the native `nsh/base` `Dialog` layer by default — see the Sheet
  notes below), `HoverCard`, `Tooltip`,
  `Command` (`onCancel` fires on Escape with an empty query — pass it to close a host `Dialog`; `autoFocus`
  focuses the search field, default off; `loading` marks the list busy and hides the empty state;
  `searchPrefix`/`searchSuffix` replace the search icon / default `esc` pill), `ToastCard`/`Toast`,
  `ToastViewport`/`ToastStack` (`toasts`/`onDismiss`; `ToastItem`) (popups use native
  `popupStartingStyle`/`popupEndingStyle` with `popupMotion()`), `LiquidMenu` (native `Menu` where nsh has
  glass, `DropdownMenu` elsewhere).
- **Consumer components (issue #135, additive on top of `sg-v2.1.1`):** the small pieces a consumer application
  composes on the public layer, all on the shared tokens, materials and motion.
  - `Item` (`title`, `description?`, `leading?`, `trailing?`, `icon?`, `selected?`, `disabled?`, `onPress?`,
    `accessibilityLabel?`, `testID?`, `style?`): a pressable row (`role="button"`, `accessibilityState`
    `{selected, disabled}`) on `corners(R.control)` with the shared hover pane, `pressed`, the one `selected()`
    pane and a 0.55 disabled fade; `ItemGroup` stacks rows with an optional muted small-caps `title` heading
    and `role="group"`; `ItemSeparator` is a `token("border")` hairline.
  - `Listbox` (`items: readonly ListboxItem[]`, `value: string | string[] | null`, `onChange`, `multiple?`,
    `accessibilityLabel`, `disabled?`, `testID?`, `style?`, `empty?`; `ListboxItem = { id, label, description?,
    icon?, disabled?, group? }`): an inline, headless-testable `role="listbox"` with `role="option"` rows and
    group headings parsed from `item.group`. ArrowDown/ArrowUp move focus between enabled options (clamped at
    the first/last — no wrapping; disabled options are skipped), Home/End jump, Enter/Space select (single:
    `onChange(id)`, multiple: `onChange(nextArray)` toggling the id). The focused option wears `selected()`,
    the chosen option keeps it and shows a check mark; a disabled list or option refuses presses and the
    root reports `accessibilityState={{ disabled }}`.
  - `Status` (`label`, `tone?: "ok" | "warn" | "bad" | "muted" | "busy"`, `detail?`, `size?: "sm" | "md"`,
    `accessibilityLabel?`, `testID?`, `style?`): the shared `Dot` (decorative, hidden from screen readers) + a
    13/12.5 pt label + an optional 11.5 pt muted detail, `role="status"`; the `busy` tone reports
    `accessibilityState={{ busy: true }}` with `accessibilityLiveRegion="polite"`. No animation loop.
  - `PasswordInput` (`value`, `onChange`, `placeholder?`, `disabled?`, `error?`, `invalid?`, `size?`,
    `labels?: { reveal?: string; hide?: string }`, `accessibilityLabel?`, `testID?`, `style?`): the kit `Input`
    with `masked={!revealed}` and an eye/eye-off `IconButton` in its trailing slot (`Show password` /
    `Hide password` English defaults, `accessibilityState.selected` while revealed, internal uncontrolled
    `revealed` signal), plus its own destructive error line under the field.
  - `PageHeader` (`title`, `description?`, `eyebrow?: JSX.Element | string`, `leading?`, `actions?`, `style?`,
    `testID?`, `titleTestID?`): a pure layout wrapper — eyebrow, a 22 pt bold `role="header"` level-1 title,
    13 pt muted description, optional leading node and actions; its `containerQuery` measures its own width
    and stacks the actions below the title block under 520 pt.
  - `SearchField` (`value?`, `defaultValue?`, `placeholder?`, `onChange?`, `onSubmit?`, `clearable?`,
    `disabled?`, `loading?`, `role?: "search" | "textbox"`, `size?: "sm" | "md"`, `autoFocus?`,
    `labels?: { clear?: string; loading?: string }`, `accessibilityLabel?`, `onFocus?`, `onBlur?`, `testID?`,
    `style?`): the kit `Input` with a leading `search` mark, a trailing clear `IconButton` (`x`, `Clear
    search` default) that appears only while the query is non-empty, the field is enabled and `clearable`
    is not false, and a trailing `Spinner` (`Searching` default, `progressbar`) while `loading`. The input
    exposes `role="search"` (a searchbox; pass `role="textbox"` for a plain filter field), names itself
    from `accessibilityLabel` then `placeholder` then `"Search"` (an empty or whitespace-only label or
    placeholder falls through), and reports `accessibilityState={{ busy:
    true }}` while loading. Escape clears a focused non-empty query through a `forFocus` + `overFocused`
    `keymap` binding (nothing bound while empty or `clearable={false}`, so a surrounding dialog keeps its
    Escape) and restores the focus to the field; Return submits via `onSubmit(query)` and keeps focus; the
    clear control reports `onChange("")`, refocuses the input and is reachable by keyboard (`role="button"`).
    Uncontrolled (`defaultValue`) and controlled (`value`) both work. Copy is prop-driven with English
    defaults; no i18n import, no literal hex. Preview `form` entry `SearchField` (variants `filled` md /
    `compact` sm; states default/focus/disabled/loading/empty).
  - `InputGroup` gains an additive `orientation?: "stacked" | "inline"` (`"stacked"` default, unchanged
    composer frame): `"inline"` is the single-line form frame — one row (`flexDirection: "row"`, gap 8,
    height 36, paddingHorizontal 11), the same `field` surface/rim/focus edge and 0.55 disabled fade; the
    inner `InputGroupInput` is borderless (height 34, 14 pt ink) and `InputGroupAddon` `inline-start` /
    `inline-end` become prefix/suffix attachments (6 pt gap, `flexShrink: 0`, no 26 pt strip) while block
    alignments keep their stacked strips. An internal context carries the orientation to the parts.
  - `MenuSectionHeading` (`label`, `style?: TextStyle`, `testID?`): a muted, non-focusable 10.5 pt
    small-caps heading row (the Combobox group recipe: `muted-foreground`, `letterSpacing: 0.5`,
    padding 9/8/3, `role="header"` level 3) for `Menu` / `DropdownMenu` / `ContextMenu` children.
- **Motion extras (SmoothUI-inspired, nsh-native):** `NumberFlow`, `BlurReveal`, `FluidHighlight`, `MorphSwitch`.
- **AI Elements (Solid Glass's own agent/AI set, traced from upstream solid-glass at the pinned commit):**
  base — `BubbleGroup`, `Bubble`, `BubbleContent`, `BubbleReactions`, `MessageGroup`, `Message`,
  `MessageAvatar`, `MessageContent`, `MessageHeader`, `MessageFooter`, `MessageScroller`,
  `MessageScrollerViewport`, `MessageScrollerContent`, `MessageScrollerItem`, `MessageScrollerButton`,
  `AttachmentGroup`, `Attachment`, `AttachmentTrigger`, `AttachmentMedia`, `AttachmentContent`,
  `AttachmentTitle`, `AttachmentDescription`, `AttachmentActions`, `AttachmentAction`, `Composer`,
  `ComposerFooter`, `ComposerFooterEnd`, `ComposerPick`, `InputGroup`, `InputGroupInput`,
  `InputGroupTextarea`, `InputGroupAddon`, `InputGroupButton`, `InputGroupText`, `CodeBlock`,
  `CodeBlockHeader`, `CodeBlockTitle`, `CodeBlockActions`, `CodeBlockCopyButton`, `CodeBlockLine`,
  `CodeBlockContent`, `CodeBlockFooter`, `Trace`, `TraceLine`, `TraceIcon`, `TraceTitle`, `TraceDescription`,
  `TraceCollapsible`, `TraceCollapsibleTrigger`, `TraceCollapsibleContent`, `Marker`, `MarkerIcon`,
  `MarkerContent`, `StatusGlyph`, `RollingNumber`, `TurnStatus`, `DotLoader`, `Tag`, `StepGroup`, `StepList`,
  `StepRow`, `OutputBlock`, `DiffView`, `DiffStats`, `AskCard`, `ContextRing`, `TaskNotice`, `AgentPanel`,
  `PanelRow` (upstream's `Panel`, renamed so the primitive `Panel` keeps its name), `Questionnaire`,
  `QuestionnaireProgress`, `QuestionnaireItem`, `QuestionnaireTitle`, `QuestionnaireDescription`,
  `QuestionnaireChoices`, `QuestionnaireChoice`, `QuestionnaireChoiceDescription`, `QuestionnaireInput`,
  `QuestionnaireError`, `QuestionnaireActions`, `QuestionnairePrevious`, `QuestionnaireSkip`,
  `QuestionnaireNext`, `QuestionnaireSubmit`; patterns — `Reasoning`,
  `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`, `Sources`, `InlineCitation`, `Context`, `Confirmation`,
  `DecisionCard`, `ModelSelector`, `Checkpoint`, `Suggestion`, `StackTrace`, `Subagent`, `Terminal`, `TestResults`, `FileTree`,
  `PromptInput`, `Chat`. All copy is prop-driven for localization. `BubbleReactions` (fix-sg-bubble-reactions) is an in-flow flat glass pill row inside the `Bubble` column — `corners(R.pill)`, 2 pt inset, `popover()` fill + `BLUR.pane`, flat edge recipe (no floating drop shade), `flexWrap: "wrap"` with shrinking 28 pt buttons owning 8/4 padding, 13 pt label and tabular muted count, `selected()` active pane; `side`/`align` stay API compatible (`side="top"` only marks the upper-edge row rendered as the first child and never changes alignment) and a following sibling never sits under the row. `BubbleContent` defaults its `align` to the enclosing `Bubble`'s `align` through an internal `BubbleAlignContext`. The upstream-to-native parity matrix,
  metrics and remaining gaps live in `research/solid-glass-ai-parity.md`. A11y additions (`sg-v2.3.1`,
  issue #33): `StepGroup` optional `accessibilityLabel` (defaults to the summary line, not the diff
  stats), `QuestionnaireChoice` optional `accessibilityLabel` (string children still the default),
  `ModelOption.disabled` / `ComposerPickOption.disabled`, and ArrowDown/ArrowUp/Home/End roving plus
  Enter/Space choosing in the `ModelSelector` / `ComposerPick` popups (Escape closes back to the trigger).
  Consumer-asks additions (first-consumer alignment, `sg-v2.3.2`): `Suggestion` gains
  `layout?: "pills" | "rows"` (default `"pills"`, pills values unchanged; `rows` stacks full-width
  touch rows with `corners(R.control)`, gap 8, padding 12/10, 14 pt icon, 13 pt label and
  `rowMinHeight?: number` default 44 — pass 56 for welcome rows), `SuggestionOption.description?`
  (second line, rows layout only, 12 pt `muted-foreground`) and `SuggestionOption.testID?` (both
  layouts); `AttachmentMedia` accepts `children` rendered inside its clipped square when
  `variant="image"` (uploading still shows the spinner instead; icon fallback unchanged without
  children or off `image`); `MessageHeader` and `MessageFooter` accept `testID` on their roots.
  Preview `Suggestion` gains `pills`/`rows` variants.
  **ModelSelector slots, controlled open and `renderOption` (`feat-sg-model-selector-slots`, additive on
  `sg-v2.5.0`):** `ModelSelector` (`src/sg/kit/ai.tsx`) accepts additive `open?: boolean` +
  `onOpenChange?: (open: boolean) => void` (controlled open; omit both and the selector owns its state as
  before — when `open` is passed the popup follows it, choose/Escape/trigger press/outside press each
  report `onOpenChange(false)` once, and a controlled close clears the roving target), `slots?:
  ModelSelectorSlots` (`header?` above the model section, `empty?` in place of the rows when `models` is
  empty, `note?` between the model list and the effort row, `footer?` below the effort row; each slot is
  read through a `computed` memo so the host can swap it while the selector is mounted), and
  `renderOption?: (option: ModelOption, state: ModelSelectorOptionState) => JSX.Element` replacing only
  the row's inner content inside the kit's roving row — the row keeps `role="menuitem"`, the
  `-model-<id>` testID, `focusable={!entry.disabled}`, its disabled/focus/hover/selected styling, press
  and `accessibilityState`; without `renderOption` the default `ModelOptionContent` (icon, title,
  detail, check) renders. `ModelSelectorOptionState = { selected: () => boolean; active: () => boolean;
  disabled: boolean }`: call the accessors inside the returned JSX so a selection change updates the
  custom row without a stale capture. The trigger look, `popupStyle={{ width: 268 }}`, English defaults,
  keymap roving, disabled skip and `-model-<id>`/`-effort-<name>` testIDs are unchanged. Preview
  `ModelSelector` adds `slots` (controlled open; header/note/footer + a Reset action) and `custom`
  (`renderOption`) variants; `model-selector-slots.fixture.tsx` + `model-selector-slots.test.tsx` add 6
  live tests; contract gate 19 probes (424 self-checks).
  **MessageScroller virtualized List body (`feat-sg-message-scroller-list`, additive on `sg-v2.7.0`):** `MessageScroller`
  (`src/sg/kit/ai.tsx`) accepts an optional virtualized body — `items?: readonly T[]` + `renderItem?: (item: () => T,
  index: () => number) => JSX.Element`, plus `keyExtractor?`, `estimatedItemSize?` (default 96), `contentStyle?` (default
  `{ gap: 24 }`), `header?`/`footer?`/`empty?` slots, `accessibilityLabel?` (default `"Conversation"`), `onViewableItemsChange?`,
  `onLoadMore?` and `onLoadMoreAtStart?`. When `items` is provided the scroller renders the recycling `nsh` `List` body
  (`initialScrollAtEnd`, `alignment="bottom"`, `maintainVisibleContentPosition={{ autoscrollToBottomThreshold: threshold ?? 32 }}`,
  `role="region"`, ListRef handed to the scroller) instead of mounting every child, so a long transcript mounts only the rows near
  the viewport; omit `items` and the raw `MessageScrollerViewport` + `MessageScrollerContent` + `MessageScrollerItem`
  composition is unchanged. Report-only props: `onAtEndChange?: (atEnd: boolean) => void` (once on mount and on every
  follow-state change, deduped; `atEnd` derives from the List's scroll facts — `offsetY + viewportHeight >= contentHeight -
  threshold` — and is re-evaluated when content shrinks through `onContentSizeChange`) and `onScroll?: (facts:
  MessageScrollerScrollFacts) => void` with `{ offsetY, viewportHeight, contentHeight }` (both bodies report; a host reads it
  for a top veil or a per-session restore). `MessageScrollerButton` jumps through `ListRef.scrollToEnd({ animated:
  !reduceMotion() })`; the raw viewport keeps `scrollTo({ y: 1_000_000, animated: true })`. On the List body the
  follow is nsh `List`'s `maintainVisibleContentPosition` (the raw viewport keeps its follow timer); the shared
  `followToEnd` targets `ListRef.scrollToEnd({ animated: false })`. No new public value or component;
  `Chat` stays on the raw viewport (no `items`). Preview `MessageScroller` gains a `virtual` variant (240 rows in a 230 pt
  window; live visible-row readout from `catalog.spec.ai.scrollerVisible` plus `virtualHeader`/`virtualFooter`/`virtualRow`
  and `catalog.variant.virtual`, en + zh-CN). Tests: `scroller-list.fixture.tsx` + `scroller-list.test.tsx` (5 live tests:
  bounded mounted rows, open-at-end, jump over `scrollToEnd`, `onAtEndChange` true→false→true, scroll facts, viewable tokens,
  load-more-at-start, header/footer, empty slot, content growth keeping follow) and one panel variant test in
  `panel.test.tsx`; contract gate rule (n) 45 probes + 47 self-test cases (377 → 424 self-checks).
  **IME composition gating (`fix-sg-composer-ime-composition`, nsh 0.11.0):** `Composer` and `PromptInput`
  build `compositionGate()` (`src/sg/kit/composition.ts`) from the `nsh/base` Input's `onCompositionChange`
  and refuse `onSubmit` while `blocked()` — composing, or the turn a composition ends (nsh ends a
  composition synchronously before the programmatic submit it delivers). Both accept additive
  `onCompositionChange?: (composing: boolean) => void`; `InputGroupInput`/`InputGroupTextarea` accept and
  forward that boolean prop to their native input (note: the boolean prop is the kit's shape on these two
  inputs; the kit `Input`/`Textarea` wrappers forward the native `{ composing, text }` event). Measured
  headless: a keyboard Enter during composition commits the marked text natively and does not submit, while
  a programmatic submit or a send press ends the composition and then fires `onSubmit` with the pre-commit
  value — the gate refuses those; after the composition ends, Enter/Send work normally. The `AIChatView` default composer inherits the gate through the kit
  `Composer`; a host-supplied `slots.composer` owns its own gating (bind `useAIChat()` only when ready).

- **Decision card protocol — `DecisionCard` (`feat-sg-decision-card`, additive on `sg-v2.8.0`):** a
  server-owned approval/question card for the protocol states `Confirmation` / `AskCard` / `Questionnaire*`
  cannot express. `src/sg/kit/decision.tsx` (`DecisionCard` + the public types `DecisionCardStatus`,
  `DecisionOption`, `DecisionQuestion`, `DecisionAnswer`, `DecisionAnswerRecord`, `DecisionReceipt`,
  `DecisionCardLabels`, `DecisionCardProps`; exported from the barrel; `Confirmation` is unchanged). The
  host owns every protocol field (`status: "open" | "answered" | "timeout" | "cancelled"`, `deadline`,
  `paused`/`pausedAt`, `answers`, `submitting`, `conflict`, `readOnly`/`readOnlyReason`, `receipt`) and the
  card renders it and reports actions (`onSelectOption`, `onSubmit`, `onSkip`, `onAdjustDeadline`,
  `onExpire` once at zero, `onSensitiveRevealChange`, `onActiveOptionChange`). Details: one `Date.now()`
  100 ms countdown (`role="timer"`, pause freezes / resume continues, reduced motion still counts, timer
  cleaned up, one expiry; `readOnly` stops the clock with no tick and no `onExpire` and hides the
  countdown/paused badges); the typing-pause lifecycle (first free-text change pauses once, blur /
  background / submit / skip / unmount resume the pause the card owns, writes defer while `adjusting` and
  retry, settle forgets without a resume write); 56 pt option rows (`recommended`, `disabled`, active
  cursor; a focused option that unmounts on settle/lock reports `onActiveOptionChange(null, …)`);
  sensitive free text through the kit `Input` `masked` with a reveal toggle and hint; batch
  `questions` + controlled `answers` with independent locks, a `remaining` count and skip gating
  (`skipAllowed` + `canSkip` + `onSkip`); an answered receipt that renders only host-supplied fields; and
  the read-only / conflict / submitting faces. Default deny: the root is a labelled `role="group"`, no
  keymap binding exists (no global Enter/Space approve), no option is auto-focused or auto-selected. Copy
  is prop-driven (`DecisionCardLabels`, English defaults); no i18n import, no literal hex, no new theme or
  motion token. Preview `ai` entry `DecisionCard` (variants default/sensitive/deadline/batch; states
  default/disabled/loading/error mapped to readOnly/submitting/conflict; hover/focus refused). Tests:
  `decision-card.fixture.tsx` + `decision-card.test.tsx` (20 live tests) + one panel test; contract gate
  rule (o) 47 probes + 35 self-test cases (459 self-checks). The full notes live in the `sg-v2.9.0`
  migration notes below.

- **AI Chat View (feat-sg-ai-chat-view-public, 36th module `src/sg/views/ai-chat/`):** the complete
  out-of-the-box AI chat screen built as headless controller/runtime + context-reading primitives + slot
  view with defaults. Barrel exports `AIChatView`, `AIChatProvider`, `useAIChat`, `createAIChat`,
  `DEFAULT_AI_CHAT_LABELS`, `resolveAIChatLabels` and the public types (`AIChatController`, `AIChatOptions`,
  `AIChatTransport`, `AIChatRequest`, `AIChatRun`, `AIChatEvent`, `AIChatMessage`, `AIChatMessagePart` and
  all part interfaces, `AIChatMessagePage`, `AIChatPageRequest`, `AIChatApprovalRequest`, `AIChatModel`,
  `AIChatAttachment`, `AIChatCapabilities`, `AIChatLabels`, `AIChatError`, `AIChatCacheStats`,
  `AIChatCoalesceOptions`, `AIChatTelemetryEvent`, `AIChatStatus`, `AIChatViewProps`, `AIChatViewSlots`,
  `AIChatRenderers`, `AIChatTranscriptApi`, `AIChatModelPickerApi`).
  - **Controller/runtime:** `createAIChat(options)` owns optimistic send, streaming coalescing, stop/abort,
    error + retry, tool steps (`running -> done | error | denied`), default-deny approvals, the bounded
    attachment queue, model selection, capabilities (`tools`/`approvals`/`attachments`/`models`, options
    override transport claims, `approvals` requires `tools`), paged history with a bounded window
    (`maxMessages` default 200, `maxChars` default 200 000, `pageSize` 50), eviction anchored by
    `setAnchor(messageId)` (null = newest), streaming part/char ceilings, lazy `loadPart` LRU, telemetry
    ring and `release()`/`clearCache({ keep })`. No rendering, no i18n import; copy comes from
    `Partial<AIChatLabels>` over English `DEFAULT_AI_CHAT_LABELS` (`messageCount` pluralizes: `1 message` /
    `3 messages`; the unused `you` key is not part of the API).
  - **First-page auto-load:** `AIChatOptions.autoLoadInitialPage` (default `true`) is the contract: when the
    window starts empty and the transport provides `loadPage`, `AIChatView` calls `ensureLoaded("older")`
    once per controller (a WeakSet guard; it never fights an explicit `ensureLoaded`) to load the newest
    page, so a paged host needs no manual bootstrap. An empty server page is the end of history: it returns
    `false`, leaves the window and its cursors untouched, and does not loop. Pass `autoLoadInitialPage: false`
    when the host drives history loading itself.
  - **Unique ids:** message ids must be unique across the window (the List keys rows by message id;
    `setAnchor`/`loadAround` address messages by id; the controller mints its own `mN` ids for turns it
    creates, and host-supplied `initialMessages`/pages should likewise use unique message ids and unique
    part ids). The view tolerates colliding part ids across messages and kinds: each part row is keyed on
    `kind` + `id` and the default part dispatches on the live `part().kind` through reactive `If` branches,
    so a recycled List cell whose part id matches another message's part still renders the right branch.
  - **View:** `AIChatView` (`controller` or owned `options`, `layout: "full" | "compact"`, `testID`,
    `style`) renders header slot, transcript, error slot, composer slot and a small visible polite status
    line (`role="status"`, `Ready · 2 messages` / `Responding · ...` / `Waiting for approval · ...` /
    `Error · ...` from `labels.status*`/`messageCount`; no `opacity: 0` and no 1x1 node). The default
    transcript is a virtualized recycling **`nsh` `List`** over `controller.messages()` (only near-viewport
    rows exist; rows keyed by message id; the `List` is the single `role="region"` transcript landmark, the
    wrapper carries no role; `initialScrollAtEnd` + `alignment="bottom"`;
    `maintainVisibleContentPosition={{ autoscrollToBottomThreshold: 48 }}` so auto-follow happens only near
    the bottom; `onViewableItemsChange` calls `controller.setAnchor` with the lowest-index viewable
    message id, or null at the newest edge or with no viewable items; `onLoadMoreAtStart` and the
    `load-earlier` button in the list header at the start edge call `ensureLoaded("older")` — the control
    scrolls with the content, so scroll to the start to reach it; the static muted skeleton
    `loading-older` shows while `loading() === "older"`; a jump-to-latest button appears once the reader
    leaves the bottom and calls `ListRef.scrollToEnd`, with `atEnd` re-evaluated on scroll and on a
    shrinking content size). Tool steps use the controlled kit `Tool` (status, input, output, error, patch
    update in place without a keyed remount); approvals use the kit `Confirmation` or `renderApproval`.
    `empty` slot replaces `Empty`; `renderMessage`, `renderMessagePart`, `renderToolStep`, `renderApproval`,
    `renderAttachment`, `renderData` replace the defaults as before. `header`, `composer` and `error` slots
    are read through accessors/computed, so a host can swap them after mount. Row/part testIDs derive from
    the view `testID` prefix (`<prefix>-message-<id>`, `<prefix>-tool-<id>`, `<prefix>-approval-<id>`,
    `<prefix>-notice-<id>`, `<prefix>-data-<id>`, `<prefix>-attachment-<id>`,
    `<prefix>-attachment-<id>-thumb`, `<prefix>-streaming-<id>`, default prefix `ai-chat`). The error banner keeps its own polite live region beside the status line.
  - **Second view — `AIChatCommandView` (`feat-sg-ai-chat-command-view`, additive on `sg-v2.6.0`):** the
    command/result view on the **same** headless controller validates the View convention (controller +
    context-reading primitives + slot view). Barrel exports `AIChatCommandView` and the pure
    `aiChatCommandSlice` helper (coverage-allowlisted) plus the types `AIChatCommandViewProps`,
    `AIChatCommandViewSlots`, `AIChatCommandRenderers` (`AIChatRenderers` minus `renderModelPicker`). Same
    controller ownership as `AIChatView` (`controller` prop or `AIChatProvider` = caller owns and releases;
    `options` = created once in the view and released in an `effect` cleanup on unmount). One single-line
    command row at the top — the kit `InputGroup orientation="inline"` + `InputGroupInput` bound to
    `controller.draft()`/`setDraft`, Enter sends, Send/Stop marks (Stop while `status()` is `streaming` or
    `awaiting-approval`), IME composition gated through `compositionGate()`, optional `leading`/`trailing`
    slot attachments — above a bounded result pane that shows only the latest exchange
    (`aiChatCommandSlice`: from the last `user` message onward, capped at `COMMAND_RESULT_LIMIT` 4, newest
    message only when no user message is in the window). Rows render through the shared
    `AIChatMessageRow`/part primitives in compact density over the kit `MessageScroller`, so tool rows,
    default-deny approvals, notices, data and attachment parts match `AIChatView`; the view never mounts the
    virtualized `List` and never pages history (the full transcript stays `AIChatView`'s job). Slots:
    `header`, `leading`, `trailing`, `result` (replaces the default result pane; the outer `<prefix>-result`
    surface stays), `empty`, `footer`, `error` (reuses the shared `AIChatErrorSlot` default banner with
    Retry/Dismiss); each read through a `computed` accessor so it stays reactive after mount. Renderers:
    `renderMessage`, `renderMessagePart`, `renderToolStep`, `renderApproval`, `renderAttachment`,
    `renderData`. A small visible polite `role="status"` line announces `aiChatStatusText` words (no
    `opacity: 0`/1x1 node). TestIDs derive from the view prefix (`testID`, default `ai-chat-command`):
    `<prefix>-input-row`, `<prefix>-input`, `<prefix>-send`, `<prefix>-stop`, `<prefix>-error`,
    `<prefix>-empty`, `<prefix>-result`, `<prefix>-result-pane`, `<prefix>-result-scroller`,
    `<prefix>-result-scroll`, `<prefix>-result-message-<id>`, `<prefix>-status`, plus the shared
    `AIChatMessageRow`/part testIDs (`<prefix>-message-<id>`, `<prefix>-tool-<id>`,
    `<prefix>-approval-<id>`, ...). No i18n import, no literal hex, no new theme or motion token; no preset
    API (presets wait for a consumer ask). Preview `ai` entry `AIChatCommandView` (variants
    default/empty/streaming/tools/approval; states default/empty/error — `state=empty` and `state=error`
    honoured; loading/disabled/hover/focus refused) with a deterministic scripted transport (deferred 0 ms
    action cleared and controller released in the cleanup) and `catalog.entry.AIChatCommandView.*` en/zh-CN
    copy; tests `command-view.test.tsx` (7) + `command-view.ime.test.tsx` (1); contract gate rule (m) 57 probes + 61 self-test cases
    (316 → 377 self-checks).
  - **Attachment thumbnails (default card):** `AIChatAttachment` carries metadata and host URIs only (no
    bytes). The default `AIChatAttachmentCard` decides the media square through the pure
    `attachmentThumbnailSource(attachment)` (exported from the module, not the barrel): `uploading`/`processing`
    -> the kit `AttachmentMedia` spinner (wins over every URI); otherwise a non-empty `thumbnailUri` -> the
    thumbnail; otherwise `uri` only when `mimeType` starts with `image/`; otherwise the type icon. The thumbnail
    is the kit `AttachmentMedia variant="image"` with an nsh `Image` child (`objectFit: "cover"`, filling the
    28 pt square, `testID="<prefix>-attachment-<id>-thumb"`, `accessible={false}`). The host supplies a
    reachable URI: `data:` URIs work offline, `https:` hosts need the consumer's `capabilities.network` grant,
    and the view keeps no local image cache. `Image.onError` records the exact failed src and the card falls
    back to the type icon (never a broken image box); a changed URI retries. `renderAttachment` still overrides
    the whole card.
  - **Default composer IME gate:** the default composer is the kit `Composer`, so a submit or Send press
    while an IME composition is active (or in the turn it ends) is refused by `compositionGate`; a keyboard
    Enter during composition commits natively without sending, and a send after the composition ends
    reaches `controller.submit()`. Nothing is sent pre-commit and no composed text is dropped by the gate.
  - **Seams for hosts (first-consumer alignment):**
    - `renderTranscript?: (api: AIChatTranscriptApi) => JSX.Element` replaces the whole default list —
      `api` carries `messages()`, `hasOlder()`, `hasNewer()`, `loading()`, `ensureLoaded(target)`,
      `setAnchor(id | null)`, `renderMessage(message)` (the view's message slot, so host rows keep every
      configured renderer), `labels()` and `testID`. A host's own virtualized list calls `api.renderMessage`
      in its cell.
    - `renderModelPicker?: (api: AIChatModelPickerApi) => JSX.Element` replaces the default
      `ModelSelector` while `api` binds `models()`, `model()`, `setModel(id)`, `labels()`,
      `capabilities()`, `testID`; `AIChatModel.data?: unknown` carries opaque host facts (provider,
      session vs default) by reference.
    - `slots.composer?: JSX.Element` replaces the default composer (draft, attachments, submit/stop,
      capability gating stay on the controller through `useAIChat()`); `composerLeading`,
      `composerActions`, `error`, `header`, `empty`, `footer` remain.
    - `AIChatApprovalRequest.details?: unknown` is copied to `AIChatApprovalPart.details?: unknown` for
      `renderApproval` (deadline, questions, receipts); state and `approveTool`/`denyTool` stay.
    - **Not yet exposed:** data gaps stay data parts (`renderData`/`renderMessagePart` only); no invented
      capability.
  - **Preview:** `ai` category entry `AIChatView` (variants default/empty/streaming/tools/approval/paged/
    compact; states default/empty/error — `state=empty` renders the empty window with no rows and
    `state=error` the failed turn; loading/disabled/hover/focus refused with reasons), deterministic
    scripted transport with no network (one deferred 0 ms action whose `effect` cleanup clears it and
    releases the controller) and `.test`-free copy, all visible strings via `t()` and
    `catalog.spec.aiChat.*` en/zh-CN keys, and `labels` mapped from `t()` (the view itself stays
    prop-driven). The default variant's first user message carries an inline-SVG data-URI thumbnail
    attachment and a plain document attachment, so the card shows both the thumbnail and the icon fallback.
    The paged variant leaves the newest-page load to the view's auto-load. Live tests:
    `controller.test.ts` (36) + `view.test.tsx` (11) + `view.features.test.tsx` (5) + `ime.test.tsx` (1) +
    `command-view.test.tsx` (7) + `command-view.ime.test.tsx` (1) = 61 in `src/sg/views/ai-chat/` (full
    suite 622 tests in 69 files; catalog 136 entries / 276 components / 36 modules; contract gate 424
    self-checks).
- **Effects (ReactBits-inspired, nsh Canvas/Shader/native motion):** `Aurora` (WGSL Shader + Canvas 2D/opaque
  fallback), `Particles` (Canvas 2D), `BorderBeam` (Canvas 2D continuous conic-gradient beam, no dashed seams),
  `CountUp` (finite native tween), `BlurText` (one paragraph with inline units resolving from blur/travel),
  `SpotlightCard` (pointer radial light with distance-eased follow and fade-out release); all honor reduced
  motion (static frame) and clean up timers/loops. Attribution and platform fallback matrix: `research/reactbits.md`.
- **HUD primitives (voice HUD, issues #104–#108):** `Waveform` (Canvas 60 fps voice waveform on
  `token("signal")`; states `idle | wake | listening | transcribing | speaking | permission | done | error |
  offline`; optional real `level` 0..1 with attack 0.24 / release 0.10 smoothing; `bands` override; `tone`;
  `width`/`height` are accessors read by the root style, so signal-backed sizes re-layout after mount (a
  NaN/Infinity size keeps the 94 × 28 default); bars paint at `WAVEFORM_BAR_ALPHA` 1 so every waveform tone
  stays ≥3:1 as a mark in both schemes and over the black/white desktop endpoints (light raw warning
  3.06:1 over black; dark/white warning 6.43:1, success 6.38:1 and destructive 4.78:1); reduced motion draws one
  deterministic static frame and releases the rAF loop; the static frame uses the centred static level at
  `t = 0` rather than per-state fixed bar tables — deviations from the handoff prototype are recorded in
  `openspec/changes/feat-sg-hud-primitives/design.md`), `AudioLevel` (pure helpers:
  `rms`, `level`, `normalize`, `smooth`, `envelope`, `staticLevel`, `bars`), `LiveTranscript` (at most
  `maxLines` 2 lines with a stable block top, native CJK/long-word wrapping, `ariaLive` →
  `accessibilityLiveRegion` polite by default, `partial` busy state, expand/collapse toggle with prop-driven
  labels, no view for empty text), `InlineConfirm` (inline `alertdialog` consent bar on the `hudSurface()`
  face: initial focus on deny applied once per mount, one clock for the monospace warning countdown
  digit and 2 px `scaleX` bar (fill `toneInk("warning")` at `CONFIRM_BAR_ALPHA` 1 over a 15%
  warning-ink track, 6.80–8.88:1 on its track across light/dark and the black/white desktop endpoints; the
  6 pt warning dot and its 16% halo are decorative and accessibility-hidden — dot-to-halo 2.63:1 in light
  while the warning-ink title/countdown carry the state), timeout/Esc/deny → `onDeny(reason)` once,
  Tab/Shift+Tab trapped between deny
  and confirm (and returning to deny when focus was outside the card), both buttons disabled after the
  outcome, `confirmKey` defaults to `null` and Enter/Return/Space/Escape/Tab are refused as global approve
  bindings; reduced motion still runs the countdown), `isForbiddenConfirmKey`, `hudSurface()` and `hudBackdrop()`
  (the platform material band: macOS `hudWindow` vibrancy `behindWindow`, Windows per-view `blur` on a
  transparent window — never the window-level Mica — iOS `regular` material; Linux, terminals,
  Android (every API level in nsh 0.11.1: backdrop blur leaks native heap, longbridge/nsh#8715),
  Windows 10 hosts that pass `opaque: true`, and GPUI embeds that pass `nativeGlass: false` take an
  opaque `background` + `hud-fill` fallback with no `backdropFilter`), and `hudWindow()` (pure
  anchor/shadow-margin/clamp helper: `visibleBounds` accepts nsh's `Bounds` (`{ origin, size }`) or a flat
  rect; window = surface + 12 pt transparent margin per side; `bottom-center` or `bottom-right`, `inset` 24
  by default, clamped to the display; `window.ts` imports the shared `HUD_SHADOW_MARGIN`). `hudSurface()`
  sizes its outer shadow layers (`HUD_SHADOW_LAYERS`) so their conservative 3σ Gaussian reach
  (`1.5 * blur + spread + |offset|`, signed spread; `HUD_SHADOW_EXTENT` 12 pt) fits the 12 pt
  `HUD_SHADOW_MARGIN`; ~99.7% of CSS blur mass lies within 3σ and the sub-0.3% residual tail beyond is
  clipped at the host window bounds. The prototype's `0 20px 52px -20px` shade (nominal reach 26 pt, 3σ
  reach 78 pt) is a recorded deviation: it exceeds the 12 pt transparent margin. Windows 10/11 both report `platform.version`
  `"10.0"`, so the Windows 10 no-blur case is an explicit caller opt-out (`opaque: true` /
  `nativeGlass: false`), not an automatic version branch; GPUI hosts likewise pass `nativeGlass: false`.
  `RingMeter` (issue #109, direction B only: additive on top of `sg-v2.1.0`) is a 60-tick Canvas dial
  (`RING_METER_TICKS` 60) on the same HUD tokens: `ringMeterTicks()` is the single source for each tick's
  angle (12 o'clock, clockwise), radial amplitude (`AudioLevel.bars` of `state`/`level`/`t`/`still`), and
  completion (`progress` 0..1 — completed ticks, one head tick, pending ticks); `level` and `progress` share
  the same tick list. `size` defaults to 96, design sizes are 96 and 196 (`RING_METER_SIZES`, a 196 pt
  Canvas stays crisp), read through an accessor so signal-backed resizes re-layout; `core` is `dot`
  (breathing signal dot while active), `icon` (Lucide via `Icon`, `icon` prop default `activity`) or
  `count` (tabular progress text, formatted by `valueLabel`). Pending ticks draw `token("signal-line")`,
  lit ticks/dot/icon draw the readable tone ink (`toneInk("brand")` by default, `toneInk("warning")` for
  `permission`, `toneInk("success")`/`toneInk("destructive")` tones) at `RING_METER_MARK_ALPHA` 1
  (≥3:1 mark on `hud-fill` and over the `signal-soft` core well), and the core well/breath halo use
  `token("signal-soft")`; no new theme token, no hex. The root is an accessible `progressbar` with
  `accessibilityValue` `min 0 / max 100 / now percent / text valueLabel(percent)`. Active states (wake,
  listening, transcribing, speaking, permission) animate at the `MOTION.breath` cadence with rAF cancelled
  on unmount; idle/done/error/offline and reduced motion draw one deterministic static frame with no loop.
  `StepRail` is deliberately not a primitive: compose it from `GlassProgress` or a row of pill `View`s over
  `well()`, completed segments `token("signal")`, the current segment `token("signal-line")` +
  `motion(MOTION.hud)`, waiting segments `well()`.
- **Shell/branding/utility:** `GlassMark`, `AppShell`, `NativeShell`, `UnifiedShell`, `PageStack`,
  `LanguageSwitcher`, `ProgressiveBlur`, materials, motion helpers, window helpers, Lucide `Icon`.
- **Responsive primitives:** `Demo` and `Row` measure their own container width (the internal
  `src/sg/container.ts` `onLayout` helper, not exported from the barrel) and stack below 360 / 300 pt;
  `FluidHighlight` items use 8 pt horizontal padding so the control fits a 288 pt phone column.

**Panel workspace tabs.** `PanelTabs` takes `tabs` (`id`, `label`, `icon`, `count`, `dirty`, `closable`,
`disabled`, optional `status`/`statusLabel`/`tooltip`/`tooltipLabel`), a controlled `value`/`onChange`, optional
`onAddTab`/`onCloseTab`, `orientation` with `onOrientationChange` (the toggle's labels come from `labels`),
`parts` (`"all"` default, `"strip"` or `"panels"`), trailing `actions`, `tooltipDelay` (default 350 ms) and
`renderPanel(tab)` (optional when `parts="strip"`). `parts="strip"` fits a top-bar row; `parts="panels"` fills its
container — the split form shares `tabs`/`value`/`onChange` between an `AppShell.topBar` strip and a full-bleed
body. `keepMounted` (default true) keeps every visited panel mounted; hidden panels are `display: none`, out of
the accessibility tree and take no presses, so an editor or web view keeps its state.

`PanelTab.status?: PanelTabStatus` (`"idle" | "ok" | "busy" | "warn" | "error"`) draws a small accessible signal
beside the title in both orientations; `statusLabel` overrides its accessible text, otherwise
`PanelTabsLabels.status` or the English defaults apply, and the state joins the tab's accessibility description.
`PanelTab.tooltip?: JSX.Element | string` opens a rich `HoverCard` on desktop pointer platforms only (delay
`tooltipDelay`, close 100 ms; below horizontal tabs, right of vertical tabs; `tooltipLabel` names a JSX tooltip;
a string is its own label) without taking the tab's press or keyboard navigation. On touch platforms a tab press
only switches tabs (no card pops over the panel); the status/tooltip label stays in the accessibility description.
Status, dirty dot, count, close and tooltip work in both orientations; every tab's close button and strip reveal
use the tab's own wrapper bounds, so a tab with a tooltip lands exactly like any other. All copy is prop-driven
(`PanelTabsLabels`: `list`, `add`, `close(label)`, `dirty(label)`, `orientation`, `horizontal`, `vertical`,
`status`); English defaults exist, and a partial `labels` overrides only the keys it names. The strip scrolls
natively at both orientations and reveals the selected or newly added tab; `parts="strip"` fills a horizontal
top-bar row and keeps its content height in a column (a vertical strip keeps its rail max height and is meant for
a side rail).

**Tile grid geometry.** `TileGrid` measures its own width through `onLayout`; `columns` may be explicit or left to
`minColumnWidth`/`maxColumns`. Cells are packed row-major first-fit with `colSpan`/`rowSpan` and absolutely
positioned, so `onMetricsChange` and `renderCell(item, { index, rect, selected })` receive the same
`TileGridMetrics.rects` the `overlay` does. The overlay is drawn above the cells in the same content coordinates
and is `pointerEvents: "none"` unless `overlayInteractive` is set. With no `height`/`maxHeight` the grid takes its
intrinsic content height; otherwise it scrolls inside itself and the overlay scrolls with the content. Every cell
is mounted (no virtualization), so the caller decides how expensive views live.

### Consumer API details (sg-v1.4.0)

- **Action slots and tooltips.** `Button` renders, in order, `leading`, `icon`, `label`, `children`, `iconRight`,
  `trailing`; `leading`/`trailing` take any node (an avatar, a glyph, a shortcut), keep the button's press and
  disabled/selected states, and add no wrapper. While `loading`, the spinner takes the `icon` slot only; every
  other slot keeps rendering. `Button` and `IconButton` accept `tooltip?: string`: the glass bubble is attached to
  the control's own host (`glassTooltipBubble`), so there is no extra layout View, and the string is both the
  visible hint and its accessible label. The standalone `Tooltip` component remains for wrapping non-controls.
- **Custom icon slots and rounded-end optical padding (`feat-sg-button-icon-slots`, issue #225, on top of `sg-v2.14.1`; additive, no breaking change, no theme/motion/runtime/version change).** `ButtonIcon = IconName | JSX.Element`: `Button.icon`/`iconRight`, `IconButton.icon`, `Btn.icon`/`iconRight` and `LiquidButton` (fallback and native tiers) take a Lucide name (drawn through `Icon` exactly as before) or any custom node, rendered as-is inside a fixed `metrics.icon` box (width/height = size, centred, non-shrinking, `pointerEvents: "none"` so the button keeps the press). `Button`/`Btn` gain additive `shape?: "control" | "pill"` (default `"control"`; `"pill"` is `corners(R.pill)`). Every horizontal end carries per-end padding instead of a flat `paddingHorizontal`: an empty end keeps the base padding; a control end adds the corner wedge `opticalEndInset(11, height, contentHeight)`; a pill's icon end puts the icon centre on the cap centre `max(0, height / 2 - iconSize / 2)`; a pill's content end adds the cap wedge `opticalEndInset(height / 2, height, contentHeight)`. `opticalEndInset(radius, height, contentHeight)` is the pure geometric helper (exported from the barrel through `kit/base`, allowlisted in `check-kit-coverage`): cap `r' = min(radius, height / 2)`, content block `fontSize * 1.2` (the real laid-out label line box in headless nsh 0.11.1; the label sets no lineHeight — measured 12.5 pt -> 15, 14 pt -> 16–17, 15 pt -> 18; or the icon size when larger), top `(height - content) / 2`, depth `max(0, r' - top)`, inset `round(r' - sqrt(max(0, r'^2 - depth^2)))`; non-finite or non-positive -> 0. Measured end gaps (kit `icon-slots.test.tsx`, real `app.layout` numbers): control sm 11 / md 14 / lg 18; pill content sm 12 / md 16 / lg 20; pill icon sm 7 / md 9 / lg 11 (the video's 40 pt pill text 16 -> 20 becomes our base 18 -> 20 with an 18 pt label block; an icon end 40/2 - 18/2 = 11; the video's 24 px icon gives 20 - 12 = 8). `Btn` uses its natural layout height (sm 25, md 33) and an optical height `round(content + 2 * padY)` (sm 24, md 33) for the padding: ends control sm 12 / md 14, pill content sm 12 / md 16, pill icon sm 5 / md 9. A control end always takes the content wedge, even an icon-only end (the simple pinned rule: md icon-only control 44 pt = 14 + 16 + 14). `LiquidButton` maps `shape: "capsule"` -> pill geometry (fallback `<Button shape={shape === "capsule" ? "pill" : "control"} ...>` and its native end padding) and `"rounded"` -> control (11 pt). A square custom node at a pill end must inset itself and use `concentric(R.pill, pad)` radii (video guideline, not auto-drawn); `leading`/`trailing` stay unwrapped arbitrary nodes and take the content end rule on a pill (`pill-leading`: 16 pt left gap at md). `LiquidButton`'s fallback has its own measured gaps and the native tier is exercised by `icon-slots-native.fixture.tsx` on macOS 27 (transparent, borderWidth 0, inset light line). The capsule spread stays last in every style array; `opticalEndInset` is never exported from `src/sg/button-slots.tsx` directly. Preview: `Button` variants `pill` and `custom-icon` (5 -> 7; `preview.variant.customIcon`, en + zh-CN). Limits: headless nsh 0.11.1 geometry; no real-host screenshot re-measure.
- **Controlled and uncontrolled fields.** `Input` and `Textarea` take either `value` + `onChange` (controlled) or
  `defaultValue` alone (uncontrolled; the native input keeps its own text). Both accept `onFocus`/`onBlur` and
  `invalid?: boolean`; `invalid` merges with `error?: string`, either one paints the destructive edge at rest and
  while focused and sets `accessibilityState.invalid`. `Textarea` keeps its `rows`, `height`, `autoGrow` and
  `maxHeight` behaviour in both modes.
- **ConfirmDialog initial focus.** `ConfirmDialog`/`AlertDialog` open with the keyboard focus on the footer Cancel action (safe default-deny) instead of the header Close: the base dialog's open focus runs first, then a `queueMicrotask` moves focus to Cancel once per open (no timer; close/unmount cancels a pending move; later re-renders do not steal focus; Tab from Cancel reaches Confirm). Escape, the header Close, the backdrop and Cancel keep cancelling once; Confirm still confirms; no new prop and `Dialog`/`Sheet` are unchanged.
- **Dialog sizing.** `Dialog` takes `size?: "sm" | "md" | "lg"` → 360 / 420 / 640 pt (`md` is the default) and an
  explicit `width` still wins over it. `maxHeight?: number` caps the panel; a longer body scrolls inside the panel
  while the header and footer stay fixed (`popupStyle` still overrides the surface). `ConfirmDialog`/`AlertDialog`
  expose the same `size`/`maxHeight`; without `size` their default width stays 400 pt.
- **Sheet on the native Dialog layer (issue #167).** `Sheet` (and `Drawer`, a `Sheet` preset) is presented
  on `nsh/base`'s native `Dialog` (`BaseDialog`) — the platform's own layer/order, focus trap, focus restore,
  Escape/back/backdrop close and iOS sheet presentation — instead of the in-tree `nsh/base` `Sheet` popup layer. The
  layer is a full-window transparent `pointerEvents: "box-none"` container; the Solid Glass pane (`popover()` surface,
  header/icon/title/description/close, body, footer, grabber, continuous `corners()`, `MOTION`) sits at its edge:
  `fullscreen` fills the window, `left`/`right` take `width ?? 360` at full height, `top`/`bottom` take the full width
  at content height. The native Dialog owns the animation (`animation="slide"` for `bottom`/`fullscreen`,
  `"fade"` for `left`/`right`/`top`) — the pane carries no CSS `popupMotion()`. `SheetProps` is unchanged and
  controlled (`open`/`onOpenChange`) / uncontrolled (`defaultOpen`) opening both work: the close control and native
  close events report `onOpenChange(false)` and close an uncontrolled sheet; `onOpenChange(true)` never auto-fires.
  - **Native window inset.** A real desktop's `safeAreaInsets()` is 0 (`Edges::default()`), so every panel that
    starts at the window's top edge (`fullscreen`, `top`, `left` and `right` — `fullscreen || side !== "bottom"`)
    reserves the desktop title-bar band as well as the safe top: `sheetWindowInset({ desktop: desktopChrome,
    titleBarHeight: desktopChrome ? titleBar().height : 0, safeTop: insets().top, topEdge: topEdge() }).top` from
    `src/sg/window.ts` (desktop band = `windowBarHeight(true, titleBar().height, 0)`, i.e. `max(44,
    titleBar().height)`; off the desktops no band, only the safe top). `desktopChrome` is `platform.desktop &&
    platform.os !== "web" && platform.idiom !== "terminal"`: web and terminals report `platform.desktop` true but
    `titleBar()` is 0 there, so the 44 pt floor would only add blank space. The header, title, close control and
    body start below the band, so a right panel's Close never sits inside the Windows 138 × 44 caption zone and a
    left panel's icon tile never sits under the macOS traffic lights; the footer keeps the bottom/left/right safe
    insets. A `bottom` panel sits at the bottom edge and keeps no top band (its header is not at y=0), and
    off-desktop fullscreen keeps the existing `safeAreaInsets()` padding. `testID` is on the Dialog layer, and
    `-panel` (the pane), `-body` (the pane body) and `-backdrop` (the backdrop) are **new** derived testIDs, not
    the old BaseSheet ones: the base `testID` moved from the old sheet popup to the full-window Dialog layer, so
    a consumer's `layout("id:<testID>")` now measures the full window layer instead of the panel — use
    `<testID>-panel` for the panel's box.
- **Container-layer modals (issue #189).** `Dialog`, `ConfirmDialog`/`AlertDialog` and `Sheet` take the
  additive optional `layer?: DialogLayer` (`"window" | "container"`, default `"window"`; `DialogLayer` is exported
  from the barrel). `"window"` is unchanged: `nsh/base` `Dialog`'s native window layer (full-window layer, focus
  trap, focus restore, Escape/backdrop/swipe close). `"container"` renders `ScopedDialog`/`ScopedSheet` in-tree: the
  same `popover()` glass pane, backdrop tint, `role`/accessible name/description (`dialog`/`alertdialog`), header,
  body, footer, close controls and `testID`/`-panel`/`-backdrop` derivatives as an absolutely positioned layer
  filling the nearest positioned ancestor (`position: "relative"` canvas or card viewport — set one on the host
  container). Focus moves to the header Close on open (ConfirmDialog's existing post-open move then takes it to the
  footer Cancel); the backdrop press and close controls call `onOpenChange(false)` (uncontrolled sheets still
  close); Escape cancels through a window `keymap` binding while the layer is open. Boundary (nsh 0.11.1): no
  scoped modal host exists — nsh's focus scope, focus restore, Tab trap, Escape/back swipe routing and `aria-modal`
  inerting only exist on its native modal window layer, and JS has no focused-node accessor, so the in-tree layer
  does not trap Tab, restore focus on close, or block Escape from other controls; the consumer's canvas stays a
  normal focus root while the dialog is up. A real scoped dialog host is the upstream `longbridge/nsh` follow-up
  tracked on issue #189 (no issue filed in `longbridge/nsh` yet); the container layer ignores `animation`
  (no CSS popup motion or native slide; the layer appears at once). `ScopedSheet` keeps no desktop title-bar band (the canvas
  is not the window edge). `sheetWindowInset`/`Sheet`'s default window path is unchanged. Tests:
  `src/sg/kit/container-layer.fixture.tsx`, `overlays.test.tsx` (3 live tests: dialog/sheet containment, confirm
  containment + Tab, mocked-title-bar sheet inset) and the `CONTAINER LAYER` fixture cell; contract gate rule (z).
- **ScrollArea height and gutter.** `height` fixes the viewport in points; `maxHeight` caps a content-sized
  viewport and scrolls inside it; with neither the view fills its parent's height (`height: "100%"`), so the
  parent must be a fixed-height container or a flex track. `contentStyle` pads the scrolling content. The outer
  row lays the `Scroll` and a `SCROLLBAR_GUTTER` (12 pt) track column side by side, so the kit's own rounded
  thumb replaces the native indicator without covering the rows; height and `maxHeight` include the gutter.
- **Scroll gutters (native scroll views).** `SCROLLBAR_GUTTER` (exported from `materials`) is the trailing space
  a scrollbar occupies. A native `Scroll`/`List` indicator is 3–4 pt at 2 pt from the edge, so content whose
  trailing controls end flush with the viewport must reserve `paddingRight` (or `paddingEnd`) — 8 pt clears the
  indicator, 12 pt matches the kit track — or pass `scrollbarInset` when the bar should sit further in. Places
  that deliberately hide the indicator (`DataTable` default `scrollbar={false}`, `Tabs`/`PanelTabs` strips with
  fading edges, `Dialog` bodies, the AI transcript and code block) keep scrolling by wheel/trackpad and document
  the hidden bar; `scripts/check-scroll-gutter.mjs` fails a `ScrollArea` that overlays its bar or an overlay
  `Scrollbar` without a named trailing reserve.
- **Data-driven toasts.** `ToastViewport` takes `toasts?: readonly ToastItem[]` and
  `onDismiss?: (id: string) => void`; `ToastItem` is
  `{ id, title, description?, tone?, icon?, action?, closeLabel?, onClose? }`. Data cards render oldest first and
  before `children`, so both forms coexist in one stack. Closing (the close control or a native swipe) calls
  `onDismiss(id)` first, then `item.onClose()`; the caller removes the item. There is no auto-dismiss timer:
  nsh's toast stack lays toasts out and reports dismissal requests but owns no clock, so a consumer timer removes
  the item through `onDismiss`.
- **Tabs compound decision.** The public path is items-driven: `Tabs` takes `items` + `value` + `onChange` and owns
  no content, while `PanelTabs` adds `renderPanel(tab)` with independent panels and close/add controls. There is
  deliberately no shadcn-style `TabsList`/`TabsContent` children API. The low-level `Tab` export exists for a list
  that needs a tab the items do not describe; keep it inside `nsh/base`'s `Tabs` so keyboard and screen-reader
  semantics stay native.

### Motion, page transition, language and labels

- **Motion tokens:** import `MOTION`, `motion`, `concentric`, `popupMotion`, `POPUP_START`, `POPUP_END`,
  `POPUP_EXIT`, `blurReveal` from the barrel (HUD: `MOTION.hud` 220, `MOTION.hudMorph` 280, `MOTION.hudPanel` 260,
  `MOTION.breath` 4800 ms — the HUD morph transition uses `motion(MOTION.hudMorph)`). Use `motion(MOTION.base)` on stateful styles, `concentric(outer, inset)`
  for nested radii, and pair `popupStyle={{ ...popover(), ...popupMotion() }}` with
  `popupStartingStyle={POPUP_START}` / `popupEndingStyle={POPUP_EXIT}` on popup surfaces. Raw transition durations
  outside `src/sg/motion.ts` are rejected by the motion gate.
- **Page transition:** pass `renderPage={(id) => renderYourPage(id)}` alongside `activeId`; the layout renders the
  page through `PageStack`, pairing leaving/entering views with `sharedBounds="sg-page"` + `sharedTransition` and a
  280ms BlurIn/BlurOut (14px blur, 14pt travel, alternating down/up). Without `renderPage` the content still
  resolves in, but there is no outgoing clone. The outgoing clone is a **fresh `renderPage(previous)` instance**:
  nsh 0.11.1 has no live-tree snapshot, so its state starts fresh, its own scroll starts at 0, and its mount effects
  run once more for the ~280 ms exit; the live page is authoritative as soon as the swap commits. In classic
  scroll mode the layouts feed the content `Scroll`'s offset to `PageStack` as the additive `scrollY` prop and
  `PageStack` latches it at the navigation start, offsetting the clone from the top by that amount so the leaving
  page stays visually anchored while the outer scroll resets to 0; a page that owns its own scroll (fill mode)
  starts the clone at its top. Reduced motion skips the clone and the timers: the new page is placed and the
  scroll reset at once; the effect tracks `reduceMotion()`, so switching it on mid-transition settles entering/
  outgoing immediately (`settleSelection()` is the pure unit-tested rule — nsh 0.11.1's test API exposes
  `reducedMotion` only at `open()`, has no runtime setter, and `modules` stubs do not override the runtime's `nsh`
  accessor). Custom chrome can spread `pageMotion(direction, phase)` or use
  `cloneTop(scrollY)`; `nextDirection()` supplies the alternating direction.
- **Language:** `LanguageSwitcher` is self-contained (labels follow the resolved locale; it calls `setLocale`).
  Pass it as `languageControl={<LanguageSwitcher />}` from your own translated app; the shells themselves carry
  no locale files. Localize the shell's own controls with `labels={{ ... }}` (`ShellLabels`: collapse/expand, menus,
  light/dark, more, all pages, close, and the app-drawn Windows caption buttons `minimizeWindow`/`maximizeWindow`/
  `restoreWindow`/`closeWindow`; one shared label set for all three shells). The demo's copy lives in `locales/*.en.yml` + `*.zh-CN.yml` and every
  visible string goes through `t()` from `nsh/i18n`; `?lang=` / `NSH_SG_LOCALE` selects a launch locale.
- **Brand:** with no `logo` or `glyph`, all three shells render `GlassMark`, an `<Image>` of the inline `data:image/svg+xml;base64` URI in `src/sg/assets/icon.ts`. `node scripts/gen-icon-data.mjs` generates it from the canonical `assets/icon.svg` (byte-identical); the public layer imports no file assets, so a submodule outside the app root builds. A consumer can pass its own `brand.logo`. The demo's app icon lives in `assets/icon.png` / `assets/icon-macos.png` and `nsh.json` `icon`; the recommended way to make your own is Vitro from one LOGO — see [docs/ICONS.md](docs/ICONS.md) and §3 "App icon — Vitro standard (recommended)".

## 2. Consume it: git submodule + one local barrel

This repo is not published to npm. Pin it as a git submodule at a tag:

**Solid Glass is NSH-only.** The public layer (`src/sg/**`) is nsh TSX compiled and run by `nsh`; there is
no npm package, React component library or DOM adapter, and non-NSH React/Vite/DOM applications are not a
supported consumption path. An existing React/Vite app should migrate to the nsh `web` target
(`nsh package --target web`) and consume Solid Glass through the submodule + barrel below like any other
nsh app. The primitives build on nsh's native style model, `nsh/base` headless components and the
runtime's platform backends, so no React shim can preserve them.

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v2.1.0
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v2.1.0"
```

`sg-v2.15.0` is the current pin: additive minor on top of `sg-v2.14.1` — `feat-sg-button-icon-slots` (PR #227, issue #225): Button/Btn `ButtonIcon` head+tail custom icon slots, `shape: "control" | "pill"`, pure `opticalEndInset` + per-end optical padding, `LiquidButton` capsule→pill/rounded→control, Preview `pill`/`custom-icon` variants, rule (ah) 54 probes + 47 self-test negatives → 1032 self-checks; 1109 tests / 83 files, i18n 4002 keys, 281 components / 39 modules, 140 entries, `llms.txt` 10 570 B / `llms-full.txt` 153 421 B. On top of `sg-v2.14.1`, patch on top of `sg-v2.14.0` — `feat-sg-native-topbar-brand` (PR #217, issue #214): NativeShell top-bar brand, Windows sidebar band with no macOS inset, capsule all-pill selected radius, rule (ag) 16 probes + 19 self-test cases plus rule (ad) 68 → 70 self-test cases → 985 self-checks; `fix-sg-preview-variant-state` (PR #216, issue #215): PreviewPanel additive `syncStateToVariant` opt-in + pure `previewVariantState` helper, rule (af) 14 self-test cases; 1098 tests / 82 files, i18n 4001 keys, 281 components / 39 modules, 140 entries, `llms.txt` 10 570 B / `llms-full.txt` 153 421 B. On top of `sg-v2.14.0` (additive minor on top of `sg-v2.13.2`) — `feat-sg-shell-header-brand` (PR #207, issue #206): unified header block per shell, additive `brandMode`, `shellSidebarBrandForm`, centered page title, rule (ad) 68 self-test cases (855 → 923 self-checks), 1062 tests / 81 files; `feat-sg-edge-fade` (PR #210, issue #206): additive `edgeFade` on the three shells + public `PreviewPanel`, `edgeFadeMask`/`edgeFadeMaskFor`/`edgeFadeViewStyle`, `EdgeFade`, rule (ac) 47 self-test cases (808 → 855 self-checks), 1014 tests / 80 files; `feat-sg-liquid-glass-9376` (PR #211, issue #206): nsh#9376 tint-only Liquid Glass recipe, `liquidButtonControl`, rule (ae) 27 self-test cases (923 → 950 self-checks), contrast 97 self-tests, 1070 tests / 81 files; `docs-vitro-icon-standard` (PR #209, issue #206): `docs/ICONS.md`, `assets/icon.icon` template, `check-icon` rule (d) 54 → 70; `docs-agent-and-library-docs` (PR #208, issue #206): consumer skill `skills/nsh-solid-glass/SKILL.md` + references, `llms.txt`/`llms-full.txt`, docs-site staging, `check-docs-distribution`, `nsh add` audit, docs guard 808; 12 README screenshots recaptured 2026-12-31 on `sg-v2.14.0` / nsh 0.11.1; 1070 tests / 81 files, contract gate 950 self-checks, i18n 4000 keys, 140 entries / 281 components / 39 modules, state matrix 61/99/160. On top of `sg-v2.13.2`, patch on top of `sg-v2.13.1` — `fix-test-practice-alias-blind-spot` (PR #204, issue #203): `scripts/check-test-practice.mjs` follows simple `test`/`it` aliases (direct bindings, `?:` ternaries, logical fallbacks, multi-declarator and type-annotated declarations, named import aliases from `nsh/test`) with a scoped binding model (nested `const`/`let`/`var`/destructuring/parameters/`function` and loop-header declarations shadow only their own block/function body/loop body; uninitialized `let`/`var` shadow their block; two same-name aliases both stay test calls; `var` hoisting and use-before-declaration are not modelled), `describe` bindings need no alias, `--self-test` 31 → 75 checks; consumer dry-run on a 172-file `web` root recognises 5 test-alias files / 8 call sites with the same 9 pre-existing findings and no new ones; gate/docs/test-only, no `src/sg/**` product change, no theme/motion/runtime/version change; and `sg-readme-screenshots-2131` (PR #202, docs/assets-only): the 12 README screenshots recaptured 2026-12-31 on `sg-v2.13.1` / nsh `0.11.1` (`9b9260c`) with macOS Reduce Transparency/Motion off (restored afterwards), evidence lines updated. On top of `sg-v2.13.1`, patch on top of `sg-v2.13.0` — `feat-sg-testing-best-practice` (PR #197, issue #196): the repository adopts the upstream `longbridge/nsh#9240` "one app per test" practice (every `test(...)`/`it(...)` callback calls `open(` at most once; matrices declare `for (...) test(...)` cases; no `open(` in `beforeAll`/`afterAll`; `beforeEach` may open once), `scripts/check-test-practice.mjs` (+ `--self-test` 31 checks; `--root <consumer-root>` consumer mode skipping pinned sg copies) is the gate wired into CI, the suite is refactored from base `fd32d9d` (78 files / 731 tests / 71 multi-open tests) to 1001 tests / 79 files, and `research/testing-practice.md` + the Testing section below document the rule; test/docs/gate-only, no `src/sg/**` product change, no theme/motion/runtime/version change. On top of `sg-v2.13.0`, additive minor on top of `sg-v2.12.0` — `fix-native-windows-left-rail` (PR #199, issue #198) and `refactor-navpage-back` (PR #195, issue #194): `NativeShell` `mode()` drops the Windows-only `"horizontal"` top strip so Windows desktop uses the same left sidebar as macOS — `full` (pinned), `collapsed` (rail hidden, 31 pt toggle in the toolbar), `drawer` below 760 pt / compact size class — with the phone `mobile` bottom bar unchanged; `ShellMode` drops `"horizontal"`; `nativeToolbarBrandShown`'s mode union narrows from 5 members to `"full" | "collapsed" | "drawer" | "mobile"` (public TS type narrowing; consumers exhaustively switching on the 5-member union must drop the `"horizontal"` branch); `native-nav-strip`/`navStrip`/`stripButton` and the unused `controlsInset`/`toolbarControlInset` import are removed; Windows chrome stays (split two-pane `TitleBar`, frameless `WindowCaptionControls` 138 pt reserve, framed Mica `windowBackdrop="window"` wash, `chromeWindowsBlur(mica())`); the three shells register their `nsh/mobile` `BackHandler.on("press")` listener in an `effect` only while their own overlay is open or `props.onBack` is provided (the overlay closes first and returns true without calling `onBack`; UnifiedShell also reports `onCollapsedChange(true)`), otherwise no listener exists so nsh's default back and Android's predictive-back preview stay untouched; `onBack?: () => boolean` stays as app-level routing for flat shells; page-level interception is the official `NavPage` contract (`popOnBack` reactive boolean default true, `onBackPress`, `onDismiss`, `popOnSwipe`; desktop/web `header` back calls `state.pop()`; iOS/Android draw the system header back button `headerBackVisible`/`headerBackTitle`), now stated in its doc comment with no API change; the Preview `NavStack` specimen drops its hand-rolled external Back button for the `chevron-left` header back control (`preview-navstack-back`, shown while `state.routes().length > 1`), a `Guard leaving` toggle driving `popOnBack={!guarded()}`, `onBackPress`/`onDismiss` readouts and `Discard and go back`; rule (ab) 8 probes + 4 self-test cases (800 → 804 self-checks) and rule (x) conditional-registration/NavPage-doc/Preview-specimen probes + 18 self-test cases (782 → 800 self-checks); 735 tests / 79 files. Limits: headless Windows simulation only — no real Windows host run; Android predictive-back preview headless-only; upstream `longbridge/nsh#9242` (the 0.12.0 regression where a listener returning false suppresses the stack pop) is tracked upstream and the pin stays nsh 0.11.1. On top of `sg-v2.12.0`, which is additive minor on top of `sg-v2.11.0` — `fix-sg-preview-bay-scroll-and-scoped-dialog` (PR #191, issue #189): `PreviewPanel` specimen bay is a bounded scroll (`BAY_MIN_HEIGHT` 170 / `BAY_MAX_HEIGHT` 420, `${prefix}-bay-scroll` inner `Scroll`, bounded flex chain `minHeight: 0`, wide rail natural height up to 540) and `Dialog`/`ConfirmDialog`/`AlertDialog`/`Sheet` gain the additive optional `layer?: DialogLayer` (`"window"` default unchanged; `"container"` in-tree `ScopedDialog`/`ScopedSheet` over the nearest positioned ancestor, focus Close/Cancel, Escape keymap, backdrop press, no title-bar band; nsh 0.11.1 has no scoped modal host — Tab trap/focus restore stay upstream); rule (z) 32 probes + 25 self-test cases; 722 tests / 77 files at the PR; `feat-sg-chart-stat-card` (PR #192, issue #190): new 39th module `src/sg/kit/stats.tsx` — `ChartStatCard` (whole-card button, 40 pt Canvas mini stacked bars, read-only detail `Dialog` with full chart/legend/table, `points === undefined` renders nothing, empty window hint, hover tint over `pane()`, `open` reset on no-series gap) + `buildUsageSeriesWindow`/`usagePointsFromSeries`/`utcDayKey`/`utcDayStartMs` (UTC-day zero fill, duplicate-day sum, non-finite clamp), types `ChartStatCardProps`/`ChartStatCardLabels`/`UsageSeriesBucket`/`UsageSeriesPoint`, Preview `display` entry (variants `week`/`sparse`, states default/empty), Canvas-vs-`nsh/base/plot` deviation recordedrule (aa) 46 probes + 33 self-test cases; 731 tests / 78 files, contract gate 782 self-checks, 140 entries / 280 components / 39 modules, state matrix 61/99/160. On top of `sg-v2.11.0`, which is additive minor on top of `sg-v2.10.0` — `fix-sg-collapsible-bare` (PR #186): `Collapsible` gains optional `variant?: "framed" | "bare"` (default `framed`: one `panel()` face, trigger row concentric at `concentric(R.card, 6)` = 8, icon tile 7; `bare`: no root panel/padding/ring, row `R.control` = 11 for embedding in a caller `Card`/dialog; all stored props, a11y, content region and motion unchanged; preview variants `framed`/`bare`; rule (y) 11 probes + 11 self-test cases → 724 self-checks; 717 tests / 77 files; OpenSpec `fix-sg-collapsible-bare`). On top of `sg-v2.10.0`, which is additive minor with one explicit breaking removal on top of `sg-v2.9.13` — progressive-blur regression fix (`fix-sg-progressive-blur-regression` PR #181: removed every injected band-base View plus `rampBaseStyle`/`SidebarBlurBase` — breaking, `rampBaseStyle` was public in sg-v2.9.12–v2.9.13; host ramp panes ground themselves through internal `src/sg/ground.tsx` (`groundedFill`/`groundedSurface`/`PageGroundProvider`/`pageGround`, `PageStack.ground`), MagicUI `buildRows` unchanged, rule (w) 61 probes + 55 self-test cases → 705 self-checks, 713 with the rule (x) Android docs guard); SmallWindow floating-canvas material + whole-surface drag (`fix-sg-small-window-material` PR #180: macOS `sidebar` behindWindow, Windows host blur/Mica 40%, iOS material + `BLUR.pane`, web 78% + `BLUR.pane`, opaque fallback, inset-only frame finish, `windowDrag` default true + additive prop, Preview native-window action; public types unchanged, exported helper values/look change; rule (h) → 691); Android always blur-less + opaque non-native drawer/overlay fallback + shell `onBack` (`fix-shell-android-back-fallback` PR #179: `src/sg/blur-gate.ts`, Android no `backdropFilter`/`glassEffect` at any API level per nsh#8715, `SmallWindowTier` drops `android` (public type change), `smallWindowTier` Android → `fallback`, `onBack?: () => boolean` on AppShell/NativeShell/UnifiedShell via one `BackHandler.on("press")` listener, rule (x) 41 probes + 36 self-test cases → 676); demo GitHub link top-right + additive `IconName` member `github` (`feat-sg-github-link` PR #178); macOS masked-blur sampling research (`research-macos-blur-sampling` PR #177); 715 tests / 77 files; on top of `sg-v2.9.13`, patch on top of `sg-v2.9.12` — SearchField label fallback (`fix-sg-search-label-fallback` PR #174: `fieldLabel()` trim/|| chain so empty or whitespace-only label/placeholder falls back to `"Search"`; rule (v) 12 probes + 12 self-test cases → 640 self-checks; 715 tests / 77 files, 279 components / 139 entries; current tree adds `fix-sg-small-window-material`: SmallWindow floating-canvas material (macOS `sidebar` behindWindow, Windows host blur/Mica 40%, iOS material + `BLUR.pane`, web 78% + `BLUR.pane`, opaque fallback incl. Android), inset-only frame finish, whole-surface root `windowDrag`, additive `windowDrag` prop, Preview native-window action, rule (h) probes → 691 self-checks); on top of `sg-v2.9.12`, patch on top of `sg-v2.9.11` — SearchField + progressive-blur ramps (`feat-sg-search-field` PR #172: `SearchField` glass search field; `fix-sg-progressive-blur-ramps` PR #173: MagicUI four-stop band masks, scroll-driven translate reveal, opaque `rampBaseStyle` underlay behind rows on the in-app blur path (skipped floating/Mica/native/blur-less fallback), `rampMounted`/`rampProgress` helpers; fixes the dark-mode ramp white haze; 715 tests / 77 files, 139 entries / 279 components / 38 modules, state matrix 60/98/158, contract gate 640, ai-parity 114); on top of `sg-v2.9.11`, patch on top of `sg-v2.9.10` — nsh 0.11.1 runtime pin bump (`nsh-0111-runtime-pin`, PR #170: the current tree pins nsh `0.11.1` (`9b9260c`, the `v0.11.1` tag) — a fix/performance release for 0.11 with no API change (the 0.11.1 stubs declare the same 86 `nsh/base` component exports as 0.11.0; only doc comments differ); current-tree references moved together: CI (`version: "0.11.1"`), `scripts/check-nsh-release.mjs` (optional `[pinnedVersion] [pinnedHash]` arguments), `scripts/check-i18n.mjs` allowlist + self-test, README ×12, AGENTS, INTEGRATION, runtime chips (`NSH 0.11.1`), `App.test.tsx`, current-runtime `locales/**` labels, `src/pages/platform-facts.ts`, research notes (`liquid-glass.md`, `platform-matrix-0.10.md` — filename kept, `reactbits.md`, `solid-glass-ai-parity.md`) and current-runtime comments in `src/sg/**` (`container.ts`, `window.ts`, `kit/liquid.tsx`, `page-transition.tsx`, `small-window.tsx`); frozen history (migration notes, archived OpenSpec changes, `feat-sg-ai-chat-view` stage docs, `sg-v2.3.0` limitations, 0.11.0 measurement provenance) and 0.11.0-introduced API attributions (`backgroundClip: "text"`, `clipPath`, `fontVariationSettings`, `ShortcutInput`) stay as they were; no public API, theme, motion, `SG_VERSION` default or test-count change — 701 tests / 76 files, 138 entries / 278 components / 38 modules, state matrix 59/94/153, contract gate 586, ai-parity 114; verified on the 0.11.1 CLI (`nsh check`, 701/701 tests in 76 files, `nsh build`, `nsh package --target web` 60 chunks); limitations: headless macOS + web package build only, no real Windows/Linux/iOS/Android host run or macOS GUI re-capture); on top of `sg-v2.9.10`, patch on top of `sg-v2.9.9` — BubbleReactions in-flow flat glass pill row (`fix-sg-bubble-reactions`: no absolute/translate overlap; one `popover()` pane padding 2, buttons min 28 px 8 / py 4, 13 pt label and tabular muted count, active `selected()` pane, `flexWrap` with shrinking buttons, `BubbleAlignContext` default alignment, `align`/`side` semantics kept; intentional divergence from upstream's absolute overlay; parity 112 → 114; contract rule (u) 30 probes + 19 cases, 567 → 586) and Sheet on the native Dialog layer with desktop title-bar inset (`fix-sg-sheet-native-dialog`, issue #167 / #657: `Sheet`/`Drawer` render on `nsh/base` `Dialog`, `sheetWindowInset` reserves `max(44, titleBar().height)` for top-edge panels `fullscreen`/`top`/`left`/`right` on desktop non-web non-terminal, bottom/fullscreen `slide` and side/top `fade`, `SheetProps` unchanged, new `-panel`/`-body`/`-backdrop` testIDs, 11 live tests + `sheetWindowInset` unit; contract rule (t) 42 probes + 28 negatives, 539 → 567); 701 tests / 76 files (688 → 700 → 701), 138 entries / 278 components / 38 modules, state matrix 59/94/153, contract gate 586 self-checks; on top of `sg-v2.9.9`, test/docs-only patch on top of `sg-v2.9.8` — NativeShell Windows-strip and phone-bottom-bar `onItemIntent` live tests (`test-sg-intent-paths`: 3 new live headless tests — Windows strip hover + Tab focus + press; phone layout forced via `forceMobile` on a desktop engine hover + focus + press with the first Tab stop pinned as the appearance toggle by a Space label flip; phone idiom press only because headless iOS delivers neither hover nor Tab focus; `src/sg/intent.fixture.tsx` `NSH_SG_INTENT_MOBILE=1` switch; mutation-checked; tests 685 → 688 in 75 files (files stay 75); no production code, public API, theme, motion, runtime or version change; contract gate 539); on top of `sg-v2.9.8`, additive minor on top of `sg-v2.9.7` — lazy page/specimen loading, preload-on-intent and Solid Glass boot spinner (`feat-sg-lazy-page-loading`; `src/pages/registry.tsx` over `src/lazy.tsx`, 17 lazy specimen groups in `src/preview/registry.tsx`, Solid Glass loading pane + error face/Retry, cached resolve, preload on intent and idle warm-up; additive `onItemIntent` on the three shells (`Btn` optional `onMouseEnter`/`onFocusIn` forwarding), additive `PreviewPanel.onEntryIntent`; `scripts/web-boot.mjs` dark-only `sg-boot.css` from the fixed `nsh.json` appearance, packaged browser-host guard rejecting `browser.e3b0c44298`, `#status` spinner swap, `.br`/`.gz` recompression; `scripts/check-lazy-loading.mjs` 49 self-tests, `web-boot --self-test` 38; 685 tests / 75 files, 138 entries / 278 components / 38 modules, state matrix 59/94/153, contract gate 539 self-checks; web package wasm 12.23 MB → 4.76 MB, app.js 1.70 MB → 0.75 MB / 60 chunks; no theme/motion/runtime/version change); on top of `sg-v2.9.7`, additive minor on top of `sg-v2.9.6` — public `PreviewPanel` over a host-owned plain-string catalog (`feat-sg-preview-panel-public`; `src/sg/preview/`: `PreviewPanel`, catalog types, `PREVIEW_STATES`, `DEFAULT_PREVIEW_PANEL_LABELS`/`resolvePreviewPanelLabels` incl. `otherCategory`, pure helpers; explicit barrel exports; Preview `shell` entry `PreviewPanel` with a private mini catalog; demo wrapper + helper delegation one implementation; reactive props incl. renderer-swap bay remount; contract gate rule (s) 59 probes + 41 self-test cases (39 negatives + 2 positives) → 533 self-checks; catalog 138 entries / 278 components / 38 modules, 669 tests / 72 files, state matrix 59/94/153; no theme/motion/runtime/version change); on top of `sg-v2.9.6`, lint/docs-only on top of `sg-v2.9.5` — consumer lint edges (`fix-sg-consumer-lint-edges`: `scripts/lint-solid-glass.mjs` `standard-select` skips type-only imports/re-exports, flags namespace-import member uses (optional chaining, `$`-leading names, comments stripped, string/template literal contents blanked, usage line), named/aliased/multiline re-exports and wildcard `export *`/`export * as` from `nsh/base`; self-test 7 → 28 checks; manual-review boundary documented; no `src/sg`/theme/motion/runtime/version change, tests 644/70 unchanged); on top of `sg-v2.9.5`, test/contract/docs-only on top of `sg-v2.9.4` — recorded sg-v1.7.0 P3 test gaps closed (`test-sg-p3-test-gaps`: Dialog viewport centering assertion; BlurText stable layout across hidden/mid/settled/replay; SpotlightCard light layer additive derived `testID` `<testID>-light` with a settled-baseline off-centre hover trace and reduce-motion static assertion; Combobox `chevron-down` contract probe rule (r) 3 probes + 2 self-test negatives → 492 self-checks; tests stay 644/70); on top of `sg-v2.9.3` — Segmented radio semantics (`fix-sg-segmented-radio`: `Segmented` now renders `nsh/base` `RadioGroup`/`Radio` — `role="radiogroup"` named by `accessibilityLabel`, `role="radio"` per segment with `checked`/`disabled`, Tab enters at the checked segment, Left/Right move and check wrapping and skipping disabled, Space checks, disabled refuses presses; same glass well/selected pane look and `SegmentedProps`; `Tab`/`Tabs`/`FluidHighlight` unchanged; `sg-v2.3.0` recorded limitation "`Segmented` exposes `tablist`/`tab` roles, not radio" fixed; tests 644/70 unchanged; contract gate rule (q) 18 probes + 8 look needles + 16 self-test negatives → 490 self-checks); on top of `sg-v2.9.3`, test/docs-only on top of `sg-v2.9.2` — Submenu keyboard verification (`test-sg-submenu-keyboard`: the `sg-v2.3.0` recorded limitation "`Submenu` arrow roving does not reach headless default-list rows" re-verified on the pinned nsh 0.11.0 (`02c8f4f`) runtime and pinned in a new live sibling test in `src/sg/kit/overlay-a11y.test.tsx` (17 tests in the file; full suite 644 tests / 70 files); no `src/sg/**` source other than the test, theme, motion, runtime or version change); on top of `sg-v2.9.2`, additive patch on `sg-v2.9.1` — field/OTP cell contrast gate (`fix-sg-field-contrast-gate`: `scripts/check-contrast.mjs` `measure()` adds `field foreground` (4.5:1), `field muted` (4.5:1) and `field focus edge` (3:1) over the composited `field` pane plus `cell foreground` (4.5:1) over the composited `card` (the filled OTP cell), per scheme and page surface; measured at `sg-v2.9.1` — light field foreground 17.80 / 18.50 / 18.26, muted 6.26 / 6.51 / 6.42, focus edge 3.36 / 3.39 / 3.38, cell 17.18 / 17.86 / 17.63; dark 16.37 / 13.59 / 14.51, 6.89 / 5.72 / 6.11, 3.80 / 3.58 / 3.67, 16.09 / 14.50 / 15.02; self-test 80 → 85; `FIXTURE_THEME` gains the real `field` values; gate/test/docs-only, no public API/theme/motion/runtime/version change, tests 643/70 unchanged); on top of `sg-v2.9.1`, additive patch on `sg-v2.9.0` — `ConfirmDialog` initial focus (`fix-sg-confirm-dialog-initial-focus`: `ConfirmDialog`/`AlertDialog` open with the keyboard focus on the footer Cancel action (safe default-deny) instead of the header Close; `OverlayButton` forwards an optional `ref` to the base `Button`; one `queueMicrotask` focus move per `open` transition with `focusOpen`/`focusPending`/`focusDone`/`lastOpen` guards, no timers, no `autoFocus={false}` bypass, cleanup cancels pending on close/unmount; Escape/Close/backdrop/Cancel still cancel once, Confirm still confirms; `Dialog`/`Sheet` and the prop set unchanged; 1 extended live test (643 tests / 70 files unchanged), contract gate rule (p) 14 probes + 15 self-test negatives (459 → 474 self-checks)); on top of `sg-v2.9.0`, additive minor on `sg-v2.8.0` — `DecisionCard` decision-card protocol (`feat-sg-decision-card`: new 37th public module `src/sg/kit/decision.tsx`, host-owned protocol state + report-only actions, single 56 pt option rows and batch questions with independent locks, `allowFreeText`/`sensitive` free text, one 100 ms deadline clock with pause/resume/expiry and `readOnly` stop, typing-pause self-heal, skip gating, read-only/conflict/submitting faces and answered receipt; default-deny; Preview `ai` entry `DecisionCard` variants default/sensitive/deadline/batch + states default/disabled/loading/error; 20 live tests + panel test; 137 entries / 277 components / 37 modules, 643 tests / 70 files, state matrix 58/93/151, 459 self-checks); on top of `sg-v2.8.0`, additive minor on `sg-v2.7.0` — `MessageScroller` virtualized List body (`feat-sg-message-scroller-list`: `items`/`renderItem` + `keyExtractor`/`estimatedItemSize`/`contentStyle`/slots, recycling `nsh` `List` with `maintainVisibleContentPosition`, `ListRef.scrollToEnd` jump, report-only `onAtEndChange`/`onScroll` facts; 5 live tests + panel variant test; 136 entries / 276 components / 36 modules, 622 tests / 69 files, 424 self-checks); on top of `sg-v2.7.0`, additive minor on `sg-v2.6.0` — `AIChatCommandView` (second view on the same AI Chat controller: IME-gated inline command row, bounded latest-exchange result pane via `aiChatCommandSlice` (`COMMAND_RESULT_LIMIT` 4), slots `header`/`leading`/`trailing`/`result`/`empty`/`footer`/`error`, `AIChatCommandRenderers` minus `renderModelPicker`, visible status line, error Retry/Dismiss; Preview `ai` entry `AIChatCommandView`; 8 live tests + pure slice unit; 136 entries / 276 components / 36 modules, 622 tests / 69 files, state matrix 57/90/147, 424 self-checks); on top of `sg-v2.6.0`, additive minor on `sg-v2.5.0` — `ModelSelector` slots, `renderOption` and controlled open (`feat-sg-model-selector-slots`: additive `open`/`onOpenChange` controlled open; `slots: { header?, empty?, note?, footer? }`; `renderOption(option, state)` with reactive `selected()`/`active()` accessors while the row keeps role/testID/press/styling; Preview `slots`/`custom` variants; 6 live tests; 135 entries / 275 components / 36 modules, 607 tests / 66 files, 316 self-checks); on top of `sg-v2.5.0`, additive minor on `sg-v2.4.3` — ShortcutInput wrapper (`feat-sg-shortcut-input`: `GlassShortcutInput` in `src/sg/controls.tsx` over `nsh/base` `ShortcutInput` in the shared glass field — 36 pt, `glassFieldStyle()`, `onChange(value: string)`, `focusStyle` focus-line edge, 0.55 disabled, `data-empty:text-muted-foreground` placeholder; aliased `ShortcutInput = GlassShortcutInput` in `src/sg/kit/base.tsx`; Preview `form` entry `ShortcutInput`; 9 live tests) — 135 catalog entries / 275 components / 36 modules, 600 tests in 65 files, contract gate 297 self-checks; on top of `sg-v2.4.3`, additive patch on `sg-v2.4.2` — Preview state honesty round 2 (`fix-sg-preview-state-honesty-round2`: `gallery.test.tsx` audits every declared non-default `(entry, state)` pair — 55 multi-state entries / 87 non-default pairs / 142 state cells — against `state=default` through accessibility names, accessibility semantics, keyed views, node types, layout geometry and resolved `viewStyle`, failing by name when a specimen ignores `props.state`; dedicated probes pin the `Button` focus ring, the error field edge, the filled `Textarea` default (`filled` is now the first variant), `InlineConfirm`'s focus readout and the real Preview panel's Enter behavior) — demo/test only, 591 tests in 64 files, contract gate 282 self-checks; on top of `sg-v2.4.2`, additive patch on `sg-v2.4.1` — IME composition gating (`fix-sg-composer-ime-composition`: `compositionGate()` in `Composer`/`PromptInput` refuses submit while composing or in the turn a composition ends; additive `onCompositionChange?: (composing: boolean) => void`) — 134 catalog entries / 273 components / 36 modules, 589 tests in 64 files, contract gate 282 self-checks; on top of `sg-v2.4.1`, AI Chat View default attachment thumbnails (`attachmentThumbnailSource`; `AIChatAttachmentCard` renders `thumbnailUri`/image `uri` through `Image` in `AttachmentMedia variant="image"` with uploading spinner precedence and icon/error fallback; Preview default variant thumbnail) — the `sg-v2.4.1` tag shipped 585 tests in 62 files, contract gate 262 self-checks; on top of `sg-v2.4.0`, additive minor on `sg-v2.3.2` — AI Chat View (36th module `src/sg/views/ai-chat/`: `AIChatView`/`AIChatProvider`/`useAIChat`/`createAIChat`/`DEFAULT_AI_CHAT_LABELS`/`resolveAIChatLabels` + public types, virtualized `nsh` `List` transcript, visible status line, auto-load initial page, `renderTranscript`/`renderModelPicker`/`composer` seams, approval `details`, model `data`, Preview entry `AIChatView`) — the `sg-v2.4.0` tag shipped 134 catalog entries / 273 components / 36 modules, 583 tests in 62 files, contract gate 248 self-checks; on top of `sg-v2.3.2`, AI-elements consumer asks (first-consumer alignment: `Suggestion` `layout: "pills" | "rows"` + `rowMinHeight` + `SuggestionOption.description`/`testID`, `AttachmentMedia` image `children`, `MessageHeader`/`MessageFooter` `testID`) and the UnifiedShell lazy bar-frame style for the resize node-replacement follow-up (#141; `barFrame` style accessor, rule (j) extended) — 133 catalog entries / 271 components / 35 modules at the tag, 571 tests in 61 files, contract gate 208 self-checks; on top of `sg-v2.3.1`, AI a11y follow-up (issue #33: `StepGroup`/`QuestionnaireChoice` `accessibilityLabel`, `ModelSelector`/`ComposerPick` arrow/Home/End roving + `ModelOption.disabled`/`ComposerPickOption.disabled`) and the NativeShell lazy bar-frame fix for the appearance-toggle press loss (#141 follow-up); on top of `sg-v2.3.0`, nsh 0.11.0 runtime pin + `GradientText`/`gradientTextStyle` (`TurnStatus`/`Reasoning` shimmer) + native `TitleBar` height snapshot (#141) + a11y/state-matrix test coverage slices — 523 tests in 58 files at `sg-v2.3.0`, contract gate 181; on top of `sg-v2.2.0`, SmallWindow (`src/sg/small-window.tsx`: compact native-material window with `top`/`bottom`/`whole` variants, platform material tiers, pure `smallWindowTier`/`Material`/`Wash`/`Tint`/`Window`/`Band`/`Label` helpers, `smallWindowWindow()` host attributes — 132 catalog entries / 270 components / 35 modules at `sg-v2.2.0`, Preview `shell` entry SmallWindow) plus the issue #135 consumer components (`src/sg/kit/consumer.tsx`: `Item`/`ItemGroup`/`ItemSeparator`, `Listbox`, `Status`, `PasswordInput`, `PageHeader`; `InputGroup` inline orientation; `MenuSectionHeading`); on top of `sg-v2.1.1`, the Windows framed Mica window fix (PR #130 — `<Window id="main" transparent={false} backdrop="window">` on Windows giving framed hidden-title-bar Mica with native captions, macOS/others keeping transparent launch defaults, `capabilities.windows`/`capabilities.application` + `application.quitMode: "lastWindowClosed"`, all navigation chrome washed over Mica with no per-view blur) plus RingMeter (#109, PR #128: 60-tick Canvas dial, one-source `ringMeterTicks`, 96/196, core dot/icon/count, accessible progressbar, reduced-motion static frame, Preview hud entry); on top of `sg-v2.1.0`, the Windows frameless caption port (PR #126 — `appWindowControls()`, `WindowCaptionControls` as `desktop={{ windowControl }}` views, 138 pt reserve, `ShellLabels` caption keys, close glyph foreground at rest / primary-foreground hover), the HUD primitives (PR #117, #104–#108: `Waveform`/`AudioLevel`, `LiveTranscript`, `InlineConfirm`, `hudSurface()`/`hudWindow()`, HUD tokens and motion constants) plus the #123 follow-up (PR #125), overlay single-construction children (PR #114), visible disabled states (PR #120, PR #124), Combobox parity (PR #119: controlled query/open, free-text `commitQuery`/`onEnter`, `prefix`/`suffix`, `renderItem`/`renderGroup`, `SelectItem.group`) and the SmallWindow design (PR #121); on top of `sg-v2.0.0`, **breaking shell unification** (shared internal `shell-core.tsx`, unified `contentMode: "padded" | "fill"` and `statusLeft`/`statusRight`/`showStatusBar` across all three shells, NativeShell `onCollapsedChange`, AppShell `count`/`sidebarSearch`/`toolbarLeading`/`windowBackdrop`, UnifiedShell `contentMode`/`sidebarBlur`/`floatingCanvas`/`floatingPanels`/`windowBackdrop`/status, preview shell category first — see the `sg-v2.0.0` migration notes), plus the edge-ramp and scroll-gutter fixes; on top of `sg-v1.11.1`, i18n scanner edge hardening (shared `skipRegexLiteral` incl. `stripComments`, comparison string operands skipped, offset-keyed dedupe; self-test 114), demo `View role="button"` icon actions replaced with kit `IconButton` (Showcase Store/Downloads, Overlays toast; new headless test), Kit full scroll-set evidence and documentation corrections (kept-anatomy rationales, `AGENTS.md` `SG_VERSION` wording); on top of `sg-v1.11.0`, i18n scanner hardening (string-safe JSX element walker covering expression children, slot props, handler bodies, object values and mixed text; self-test 91), `PageStack` outgoing clone scroll anchor (additive `scrollY` prop fed by all three shells, exported `cloneTop`/`settleSelection`; contract documented), and `Command` additive props (`onCancel`, `autoFocus`, `loading`, `searchPrefix`/`searchSuffix`) plus the Preview `dialog` variant, on top of `sg-v1.10.1`, contrast follow-ups (#69 — Link hover/active opacity 0.94/0.92 clearing AA for all tones, selected glass pane + foreground ink instead of raw brand class utilities in Collections/Forms/kit Calendar, `focus-line` focus edges, primary/primary-foreground RichEditor task checkbox, `toneInk("brand")` marks, new contrast-gate state/class probes and class-string scanner with 42 self-tests, AI FileTree renamed-row evidence) and platform/layout follow-ups (#14 — Android 8+ facts with blur from API 31 as then shipped, since superseded: Android is blur-less at every API level in nsh 0.11.1, longbridge/nsh#8715; `AppShell` `defaultCollapsed`/`onCollapsedChange` with the live Layout `Shell rail` readout, Layout narrow threshold 840 pt, drawer/More-sheet side safe areas, `sidebarBlurMode` shared by the dock/phone ramps, readout/title-bar honesty tests; #75 NSH-only consumption boundary note). `sg-v1.10.0` added Batch 2 kit wrappers — editors (`Editor`, `RichEditor`, `TextView`) and layout/navigation (`SplitView`, `DockArea`, `NavStack`/`NavPage`, `TitleBar`, Accordion parts, `Menu`) — plus review follow-ups (honest `Input`/`Textarea` prop types and host-prop forwarding through `split()`, caller `accessibilityState` merge, DataTable sort-chevron opacity). `sg-v1.9.0` added the Windows 11 Mica path for `NativeShell` (`windowBackdrop?: "blur" | "window"` + exported `floatingWindowChrome()`, no per-view blur, opaque readable card); default `"blur"` and all other platforms are unchanged. `sg-v1.8.1` was a demo-only patch on top of `sg-v1.8.0` — Components Preview’s search is overlaid on the left component rail scroll list with progressive top/bottom edge blur (`sidebarRampFor`/`buildRows`/`ProgressiveBlur`, opaque fallback tint, scroll-reset on filter, narrow layout search above picker). `sg-v1.8.0` added the Batch 1 component families (`Calendar`/`DatePicker`/`TimeField`, color picker family, `EmojiPicker`, `Carousel` family, `DataTable`, `Tree`, `Scrollbar`, `Toolbar` family, `MenuBar`/`MenuButton`/`Submenu`, `AspectRatio`, `Drawer`). `sg-v1.7.2` made the left navigation scroll reach the sidebar top edge and pass beneath an overlaid brand/header row (with scroll content top padding for clearance), with the top `sidebarBlur` ramp anchored at the panel top and covering the overlaid header height; AppShell and NativeShell share this geometry (UnifiedShell keeps its previous layout). `sg-v1.7.1` added signal-reactive appearance props on `Badge`/`Dot`/`Button` and the supporting kit controls, Badge `info` tone, localized NativeShell collapse label, `testID` forwarding on Tabs items and Card text, and `monitor`/`arrow-up-right`/`log-out` icons. `sg-v1.7.0` made the demo's own window wrappers use the Glass Shell + Floating Canvas and added immersive `AppShell`/`PanelTabs` APIs. `sg-v1.5.3` first put the Glass Shell + Floating Canvas in the demo window.
**Minimum compliant pin:** `sg-v1.4.0` (first tag that ships the MIT `LICENSE`); `sg-v1.6.0` also ships `NOTICE`, and the current pin is `sg-v2.15.0` (1109 tests / 83 files, contract gate 1032 self-checks, i18n 4002 keys, `llms.txt` 10 570 B / `llms-full.txt` 153 421 B). `sg-v1.3.2` and earlier tags predate the license files and must not be pinned for new work.

`sg-v1.8.1` was a demo-only patch on top of `sg-v1.8.0` — Components Preview’s search is overlaid on the left component rail scroll list with progressive top/bottom edge blur (`sidebarRampFor`/`buildRows`/`ProgressiveBlur`, opaque fallback tint, scroll-reset on filter, narrow layout search above picker). `sg-v1.8.0` added the Batch 1 component families (`Calendar`/`DatePicker`/`TimeField`, color picker family, `EmojiPicker`, `Carousel` family, `DataTable`, `Tree`, `Scrollbar`, `Toolbar` family, `MenuBar`/`MenuButton`/`Submenu`, `AspectRatio`, `Drawer`). `sg-v1.7.2` made the left navigation scroll reach the sidebar top edge and pass beneath an overlaid brand/header row (with scroll content top padding for clearance), with the top `sidebarBlur` ramp anchored at the panel top and covering the overlaid header height; AppShell and NativeShell share this geometry (UnifiedShell keeps its previous layout). `sg-v1.7.1` added signal-reactive appearance props on `Badge`/`Dot`/`Button` and the supporting kit controls, Badge `info` tone, localized NativeShell collapse label, `testID` forwarding on Tabs items and Card text, and `monitor`/`arrow-up-right`/`log-out` icons. `sg-v1.7.0` made the demo's own window wrappers use the Glass Shell + Floating Canvas and added immersive `AppShell`/`PanelTabs` APIs. `sg-v1.5.3` first put the Glass Shell + Floating Canvas in the demo window.
`sg-v1.5.2` added accessible brand/running ink and a hardened icon gate + CI data check. `sg-v1.5.1` added
`filter`, `eye` and `eye-off` to `IconName`; `sg-v1.5.0` added the Glass Shell opt-in floating canvas + `floatingPanels`, `LiquidButton`/`LiquidMenu` with
native `glassEffect` tiers/fallback/web opt-in, and sidebar `sidebarBlur` auto progressive edges; on top of
`sg-v1.4.0`, Solid Glass AI parity traced from upstream's own agent components, public `PanelTabs` and `TileGrid`,
NativeShell `contentMode`/`secondaryNav`/`onAppearanceChange`, accessible semantic tone ink and 26 additional
Lucide icon names. `sg-v1.3.2` inlined the brand icon as a data URI for out-of-app-root submodules and added MIT
LICENSE; `sg-v1.3.1` added 320px mobile polish and container-query refinements; `sg-v1.3.0` added AI Elements +
ReactBits-inspired effects + Preview home + Motion page + kit polish (progress animation, themed table headers,
AvatarGroup ring/overlap, all toast placements, version export); `sg-v1.2.2` added the transparent native root +
`behindWindow` sidebar material (iOS blur pairing, sidebar-band material, opaque light content); `sg-v1.2.1` made
the brand mark a real SVG asset through `Image` with one brand per screen; `sg-v1.2.0` added the complete
component kit, motion/concentric helpers, `PageStack` BlurIn/BlurOut transition, `GlassMark`,
`LanguageSwitcher`/`ShellLabels`; `sg-v1.1.1` added the native sidebar material; `sg-v1.1.0` added the two
layouts; `sg-v1.0.0` is the earlier primitives-only pin. Pin a tag or an explicit commit — never a floating
branch.

Create one thin barrel in the consumer and import only through it:

```ts
// src/ui/solid-glass.ts
export * from "../../vendor/nsh-solid-glass/src/sg/index";
```

```ts
import { Btn, corners, panel } from "./ui/solid-glass";
```

`ui.tsx`'s relative imports (`./Icon`, `./materials`, `./lucide`) resolve inside the submodule; no
copies or path rewriting are needed. Do not rely on a `tsconfig` `paths` alias until `nsh check` has
been run in the consumer with that alias — path mapping support has not been verified.

Theme wiring in `nsh.json`:

```json
{ "theme": "./vendor/nsh-solid-glass/theme/solid-glass.json" }
```

The demo's `window` block is for this demo; a consumer needs the hidden title bar the layouts draw into. The
transparent window is what lets the macOS `behindWindow` sidebar material and the Windows 11 system blur show
through, so keep it on unless the app draws its own opaque chrome. The demo itself keeps these transparent
launch defaults on macOS, Linux, iOS, Android and the web, and overrides them on a Windows desktop with its
own `<Window id="main" transparent={false} backdrop="window">` (see the window material block below):

```json
{
  "window": {
    "title": "Northwind",
    "defaultSize": { "width": 1440, "height": 900 },
    "minSize": { "width": 760, "height": 560 },
    "titleBar": { "style": "hidden", "height": 44 },
    "transparent": true
  }
}
```

A transparent window is frameless on Windows, so nsh draws no caption strip there and `titleBar().right`
reports 0. Each shell detects that (`appWindowControls()`): on a Windows desktop with no native caption room
and outside full screen it draws the three Windows caption buttons at the right end of its bar as
`desktop={{ windowControl: "minimize" | "maximize" | "close" }}` views — the system hit-tests and performs them
(minimize, maximize/restore, close, snap layouts over maximize) — and reserves 138 pt (`WINDOW_CAPTION_WIDTH`)
so its content never runs under them. No consumer code or `nsh.json` change is needed for the frameless
`transparent: true` window.

**The window material on Windows 11 (Mica).** An opaque framed window with the hidden title bar and
`"backdrop": "window"` puts Windows 11's Mica behind the whole client area and keeps nsh's native caption
buttons (`titleBar().right` 138; an opaque window is not frameless on Windows). The demo does this per platform
from `App.tsx`: on a Windows desktop (`platform.desktop && platform.os === "windows" && platform.idiom !==
"terminal"`) it mounts `<Window id="main" transparent={false} backdrop="window">` around the selected shell —
framed, hidden title bar (the `nsh.json` defaults for `titleBar`, `defaultSize`, `minSize` still merge first),
so nsh draws the caption strip and the shell draws none — and passes `undefined` on every other platform so
nsh.json's transparent window applies unchanged. A `<Window>` of the app's own needs the `capabilities.windows`
grant in `nsh.json` (`"windows": true`), and `capabilities.application: true` + `application.quitMode:
"lastWindowClosed"` so closing the explicit `<Window>` quits the app on every platform (an explicit
`<Window>` otherwise defaults to the platform quit mode, where macOS would stay open with no window and
`DesktopCommand::Quit` is denied without the application grant); off the desktops `<Window>` renders its
children inline as the one surface. The demo's wrappers also pass `windowBackdrop={platform.os === "windows" ? "window" : undefined}` to
all three shells (classic and floating). On the Mica path every navigation/chrome surface — the floating
chrome layer, the classic title bar, the docked rail/sidebar and its top band, the toolbar and its band —
paints `floatingWindowChrome()` (40% `background` wash) with no per-view
`windows={{ backdrop: { material: "blur" } }}` (`micaWindow()`/`chromeWindowsBlur()` in `shell-core.tsx`); a
drawer or overlay sidebar floating over the page gets an opaque readable fill, and the content column/card
keeps its opaque readable fill. Built on the nsh.json defaults alone, a consumer declares the same material
and passes `windowBackdrop="window"` to any of the three shells:

```json
{
  "window": {
    "title": "Northwind",
    "defaultSize": { "width": 1080, "height": 720 },
    "minSize": { "width": 880, "height": 560 },
    "titleBar": { "style": "hidden", "height": 44 },
    "transparent": false,
    "backdrop": "window"
  }
}
```

All three layouts use the native `nsh/base` `TitleBar` chrome across the top row (`NativeShell` uses two adjacent `TitleBar` panes: sidebar band + toolbar band; `UnifiedShell` uses an absolute row of `TitleBar` panes; `AppShell` draws one full-width `TitleBar`). Without `titleBar.style: "hidden"` the
system keeps its own title bar above the app. `NativeShell` relies on the split `TitleBar` panes' runtime insets (`title_bar_insets`; it reads no `titleBar().left` into its own layout) to place the traffic lights
in the sidebar band; Windows reads `titleBar().right` for the runtime's caption buttons, and when that room is
0 on a frameless transparent window the shell draws the three caption buttons itself through
`WindowCaptionControls` (`appWindowControls()` decides; see the window block above). Off the desktops both are 0 and
the app bar adds `safeAreaInsets().top`.

**Do not set `titleBar.controlsOffset` when using any of the three layouts.** The layouts measure the runtime's
`titleBar().left` / `titleBar().right` themselves (and reserve those insets from the pane that owns each edge:
`NativeShell`'s sidebar band owns the traffic lights, its toolbar band ends at the caption buttons). Adding
`controlsOffset` on top would reserve the room twice. Only custom window chrome — a consumer drawing its own
bar without these layouts — should set it.

**Bar height is snapshotted at mount (issue #141).** Every shell and the kit `TitleBar` read
`titleBar().height` once in the component body (`barHeightInitial`) and pass that number to the `TitleBar`
host style instead of reading the reactive `titleBar()` memo inside a style function. On native macOS a reactive style patch on the native `TitleBar` host drops press handling (reproduced on nsh 0.10.1 and 0.11.0) for nested
Rust-component buttons (`Button`, `IconButton`, …) in its slots; a fixed height keeps header/toolbar slot
presses working. Trade-off: a system title-bar area change after mount (macOS full screen) is not followed
by the shell's bar height; the native `TitleBar` still reflows its own control padding. `check-kit-contracts.mjs`
enforces the snapshot in all three shells and the kit `TitleBar`.

**NativeShell's bar style is lazy (issue #141 appearance-toggle follow-up, fixed).** `NativeShell` builds its
two split `TitleBar` panes through `barFrame`, whose style argument is an accessor (`style: () => object`)
read inside the native `TitleBar` element (`style={style()}`); the call sites pass `sidebarBarStyle` /
`toolbarBarStyle` themselves rather than eager calls. With an eager call the scheme-reactive style
(`toolbarFill()`/`sidebarFill()` → `colorScheme()` + `token()`) tied the enclosing child effect to the
appearance scheme, so toggling the built-in appearance control re-ran the effect, replaced the native
`TitleBar` node and re-parented its stable slot children, dropping nested Rust-component presses in
`toolbarLeading`/`toolbarActions`/`headerMeta`/`headerActions` and the sidebar collapse control (reproduced
headless and on native macOS on nsh 0.10.1 and 0.11.0). With the lazy getter the component's props effect
patches the host style in place (as `AppShell`'s `style={barStyle()}` does) and the bar surface still
follows light/dark. `check-kit-contracts.mjs` rule (j) enforces the lazy style; the toggle step is pinned in
`src/sg/native-shell-header.test.tsx`.

**UnifiedShell's bar style is lazy (issue #141 resize follow-up, `sg-v2.3.2`).** `UnifiedShell`
builds its two floating bar panes through `barFrame`, whose style argument is an accessor (`style: () => object`)
read inside the native `TitleBar` element (`style={style()}`); the call sites pass
`() => ({ width: sidebarWidth(), height: barHeight() })` and `() => ({ flex: 1, height: barHeight() })` rather
than eager objects. `sidebarWidth()` reads the reactive `windowSize()`/`insets()`, so with an eager object the
controls child effect tracked the window width; resizing (including across the 760 pt narrow breakpoint and the
sidebarWidth clamp) re-ran it, replaced the native `TitleBar` node and re-parented its slot children (headless
trace: `Remove`/`Create` of the `unified-sidebar-bar` pane, +2 commits instead of 1 on a 1280 → 1100 resize).
With the lazy getter the component patches the host style in place and the bar nodes and slots stay mounted;
`src/sg/unified-shell-header.test.tsx` pins the commit-count guard (headless) and the slot/toggle presses (headless
and under `nsh test --target macos`). `AppShell`'s `style={barStyle()}` and the kit `TitleBar`'s inline style are
component props getters and were not changed. `check-kit-contracts.mjs` rule (j) enforces both NativeShell and
UnifiedShell.

The layer needs no network, webview or process access. `CodeBlockCopyButton`
uses `Clipboard.writeText`; grant `"capabilities": { "clipboard": true }` in `nsh.json` when you use copy actions (the
demo sets it). The button marks Copied only when the write resolves `"written"` or `"requested"`, ignores `"failed"`,
and clears the state after two seconds.

#### SmallWindow (compact native-material window)

`SmallWindow` is the sibling layout for login screens, native dialogs (confirm, OTP, progress) and modern
no-form AI Live pages — a compact native-material window, not a page shell. It is **the native dialog
window**: an independent OS window with real window controls and system material; `sg`'s `Dialog`,
`ConfirmDialog` and `AlertDialog` remain in-window modals over `nsh/base Dialog` and never open a window.

```tsx
import { SmallWindow, smallWindowWindow } from "./ui/solid-glass";
import { Window } from "nsh/desktop";

const attrs = smallWindowWindow({ variant: "top" });
<Window id="login" defaultSize={{ width: 420, height: 420 }} title="Sign in" {...attrs}>
  <SmallWindow
    variant="top"
    title="Northwind"
    kindLabel={t("login.kind")}
    footer={<Button label={t("login.submit")} onPress={submit} />}
  >
    <LoginForm />
  </SmallWindow>
</Window>
```

- **Slots only** (`header?`, `children`, `footer` plus `brand`/`title`/`kindLabel`, `labels`,
  `nativeGlass`, `webGlass`, `windowBackdrop`, `onClose`, `style`/`testID`/`accessibilityLabel`);
  no OTP/confirm/progress presets are baked in. When `header` is omitted the default brand/title/kind
  row renders (`GlassMark` or `brand.logo`, `title` defaulting to `brand.name`, trailing `kindLabel`).
- **Variants:** `top` (default) — 44 pt top glass band carrying the platform's real controls, a 14 pt
  face card inset 4 pt (`concentric(18, 4)`) with body + footer; `bottom` — no window controls anywhere
  at the top (no close, no captions, no grabber), face card inset 4 pt top/sides with its own 48 pt
  header row (drag region), body, and the exposed bottom glass action band (minimum 64 pt, grows with
  wrapped content) carrying `footer`; `whole` — whole-window material, content directly on the material
  (no face card), top band like `top`, footer in a 58 pt minimum glass band.
- **Native window chrome.** On macOS the runtime draws the traffic lights; the header reserves
  `titleBar().left` (≈77 pt on macOS 27.2 — never a hard-coded 80). On Windows Acrylic (frameless
  transparent window) `titleBar().right` is 0, so the layout draws the three `desktop.windowControl`
  caption buttons (`WindowCaptionControls`: 3 × 46 pt at band height, close hover `token("destructive")`
  with a `token("primary-foreground")` glyph, maximize → restore on `windowState().mode === "maximized"`)
  and reserves 138 pt (`WINDOW_CAPTION_WIDTH`). On Windows Mica the runtime draws the native captions
  (`titleBar().right` 138) and the layout draws none. iOS has no window buttons and no nsh sheet window
  kind: the layout draws the top safe-area inset (`safeAreaInsets().top`) plus a centered 36 × 5 pt
  grabber pill row above the header. Web (fallback only) draws a 30 pt simulated close at the top right
  calling `onClose`. The root pane is the drag region (`desktop={{ windowDrag }}`, on by default; see
  Drag region below) with a quiet 28 × 2 pt grip at band centre on desktop top/whole; the layout
  does not nest the native `TitleBar`, so the runtime's own control padding is not doubled.
- **Platform material follows the AppShell floating canvas** (`FloatingChromeLayer` +
  `floatingChromeStyle()` in `src/sg/shell-core.tsx`; Owner reference 2026-12-28 for native frosted
  glass). `smallWindowTier()` / `smallWindowMaterial()` are pure and exported; `smallWindowWash()`
  builds the token `color-mix` fill (or `transparent`); `smallWindowTint()` stays exported and
  always returns `undefined`:

| Tier | Window material | Wash | Blur / host props | Controls |
| --- | --- | --- | --- | --- |
| macOS 26+ (`mac26`) | `macos={{ backdrop: { material: "sidebar", blending: "behindWindow" } }}` over the transparent window (same `NSVisualEffectView` sidebar material as the floating canvas; no Liquid Glass `glassEffect`/`glassTintColor`; neither tier passes `state`, so active is the host default, as in `floatingChromeStyle()`) | none (`transparent`) | no app `backdropFilter` | native traffic lights; the material stays active (nsh `MacOsBackdropState::Active` default) while the window is inactive, same as `floatingChromeStyle()` |
| macOS < 26 (`macpre`) | same `sidebar` `behindWindow` material (recipe identical to `mac26`; the tier id stays for API compatibility) | none (`transparent`) | no app `backdropFilter` | native traffic lights |
| Windows 11 Acrylic (`windows-acrylic`, default) | transparent frameless window, `backdrop: "popover"` (Acrylic) | none (`transparent`) | `windows={{ backdrop: { material: "blur" } }}` via `chromeWindowsBlur(false)` | app-drawn `windowControl` captions, 138 pt reserve |
| Windows 11 Mica (`windows-mica`, `windowBackdrop="window"`) | opaque `backdrop: "window"`, hidden title bar | 40% (`floatingWindowChrome()`) | no per-view blur | nsh native captions (`titleBar().right` 138) |
| iOS (`ios`) | `ios={{ backdropMaterial: "regular" }}` + positive `backdropFilter: BLUR.pane` | none (`transparent`) | `backdropFilter: blur(26px) saturate(180%)` | app-drawn safe-area + grabber row |
| Web (`web`, default on web) | CSS blur; `webGlass: "off"` selects the opaque fallback | 78% (`floatingChrome()`) | `backdropFilter: BLUR.pane` | simulated close calling `onClose` |
| Android (every API level in nsh 0.11.1 — nsh#8715), Linux/GTK, GPUI, TUI, `nativeGlass={false}` | opaque `token("background")`; no `android` tier member (`smallWindowTier` → `fallback`) | 100% | no `backdropFilter`, no `glassEffect` | none |

- **Host `<Window>` wiring** (`smallWindowWindow({ variant, os?, ... })`, pure and tested): the result
  carries only real nsh 0.11.1 `WindowAttributes` fields (`transparent`, `backdrop`, `frame`,
  `titleBar`) — the layout derives the iOS grabber row and web simulated close from the host OS, so
  those are not window attributes. top/whole → macOS `{ transparent: true, titleBar: { style:
  "hidden", height: 44 } }`; Windows Acrylic `{ transparent: true, backdrop: "popover", frame:
  "none", titleBar: … }`; Windows Mica `{ transparent: false, backdrop: "window", titleBar: … }`;
  iOS, web, Android and Linux `{ titleBar }`; bottom → `{ titleBar: { style: "hidden", height: 44,
  controls: "app" } }` on every platform (no traffic lights, no caption strip, `titleBar()` reports
  0/0; a `titleBar` height of 0 is not representable in nsh 0.11.1, so the platform's height is kept;
  the host window keeps its own launch defaults — an app that wants the exposed bottom glass band
  over the desktop sets `transparent: true` on its window / `nsh.json`, as the demo does).
  `nativeGlass={false}` (or a terminal) only changes the content material to opaque — the window
  chrome stays the platform's: macOS keeps `{ transparent: true, titleBar }` (the runtime's traffic
  lights), Windows returns `{ titleBar }` only (no frameless transparent Acrylic override, so the
  default framed window keeps nsh's native captions `titleBar().right` 138 inside the hidden 44 pt
  bar), other platforms `{ titleBar }`. Spread the result onto the `<Window>` that hosts the layout;
  `title`/`defaultSize`/`minSize` stay the app's.
- **Windows 10:** Windows 10 and 11 both report `platform.version` `"10.0"` (the host cannot be told
  apart here), and Windows 10 lacks both the Acrylic (`backdrop: "popover"`) and Mica system
  backdrops (Windows 11 22H2+); a Windows 10 caller passes `nativeGlass={false}` and gets the opaque
  fallback content on the framed native window (same documented-only boundary as the shells/HUD).
- **Drag region:** the root `View` carries `desktop={{ windowDrag: windowDrag() }}` (default `true`
  through the reactive accessor `windowDrag = (): boolean => props.windowDrag !== false`; both the
  top/whole and bottom roots; the Windows caption wrapper `small-window-controls-wrap` is excluded
  with `desktop={{ windowDrag: false }}` so pressing a `windowControl` button never drags the window)
  so the whole non-interactive surface — glass bands, material frame, face card, header and footer
  — drags the window like a native frosted panel. nsh's `window_drag` walk stops at `Input`, press
  and touch handlers and returns the nearest `windowDrag` decision, so inputs, switches, buttons and
  press-handling views stay clickable without extra markers. An in-app host embedding `SmallWindow`
  as content passes `windowDrag={false}` (the Preview specimen does); the `windowDrag` prop is
  additive.
- **Surface recipes:** the root frame finish (`smallWindowFrameSurface()`) and the lifted face card
  (`smallWindowFaceSurface(inset, dark)`) live in `src/sg/materials.ts` beside `floatingSurface()`;
  `small-window.tsx` composes them. The root finish is **inset-only** (rim, inner hairline,
  under-rim — no outer edge/contact/shade/lift): it fills its host window, so an outer layer sits
  outside the window bounds (nsh pushes outside drawing to a child container; the host window owns
  its shadow) and macOS's window server re-blurred the masked shadow per move frame. This
  full-window-root is the documented exception to the usual outer finish. **Corners and motion:** root 18 pt (`corners(R.floating)`), face
  card 14 pt (`concentric(R.floating, 4)`), windows controls 46 pt wide, grabber and web close pills
  (999), state changes `motion(MOTION.base, MOTION.ease, …)`; no raw transition literals.
- **Preview:** `shell` category `SmallWindow` entry (variants `top`, `bottom`, `whole`, `ai`; states
  default/error), live specimen in `src/preview/specimens/shell.tsx` over a token wallpaper
  (`windowDrag={false}`: it is in-app content, so dragging the card never moves the host window),
  including the AI Live whole-glass specimen built on the Kit `Waveform` and `LiveTranscript`. On
  desktop hosts it also offers an `Open as a native window` action (`Window.open` with
  `smallWindowWindow()`, 420 × 392 top / 372 bottom, id `sg-small-window-preview`) so the sidebar
  behind-window material and the drag behaviour can be judged in a real window — an in-app specimen
  cannot show behind-window material, because the main window's content sits over it. `Window.open`
  does not inherit `nsh.json` window options (a fresh Normal window is opaque), so the bottom
  variant passes `transparent: true` beside `smallWindowWindow({ variant: "bottom" })` so its
  exposed glass band can show the desktop material; the native window always shows the login body
  (the Preview `error` state is the in-app specimen's, not a native-window state).
- **Verification boundary:** the layout is proved headlessly here (pure helpers + `viewStyle` alpha
  checks + control reserves). The macOS and web hosts are measured hosts for the shell chrome and the
  platform matrix (Windows 11 shell chrome was measured on a real host by PR #132); the SmallWindow
  native material tiers themselves — now the same `sidebar` behindWindow material / Windows host
  blur / Mica wash / iOS material as the shell floating canvas — remain headless-verified (props,
  `viewStyle` and helper recipes); the Preview's `Open as a native window` action exists so a real
  desktop host can judge the material and drag behaviour (the in-app specimen cannot show
  behind-window material). Drag: root `desktop={{ windowDrag: windowDrag() }}` props and inset-only
  frame finish are headless-verified; the macOS window-drag call itself (`performWindowDragWithEvent`) is nsh's,
  the 0.11.1 release does not include the late-press catch-up fix (#8527, only on an unmerged
  branch) and synthetic-drag host probes could not move a window here (nsh test `app.drag` does not
  move windows, #2274; the screen was locked), so real-host drag remains unmeasured.

#### Private showcase (`PreviewPanel`)

`PreviewPanel` is the Components Preview panel as a public Solid Glass component over a **host-owned plain-string catalog** — a consumer project can build a private showcase of its own composites (a `Sidebar`, a `SessionCard`, domain widgets) in the same fused rail/pickers/bay/metadata layout without importing the demo manifest, registry or any demo page. The demo's own Components Preview (`src/preview/ComponentsPreviewPanel.tsx`) is the first consumer: it adapts `PREVIEW_ENTRIES`, `previewRenderers`, its category order/icons and its locale copy into the public panel's props, and `src/preview/helpers.ts` delegates to the public helpers (one implementation).

```tsx
import { PreviewPanel, type PreviewCatalogEntry, type PreviewRenderer } from "./ui/solid-glass";

const entries: PreviewCatalogEntry[] = [
  {
    id: "RevenueCard",
    name: "Revenue card",
    category: "billing",
    tags: ["billing", "metric"],
    summary: "A private billing card.",
    source: "src/app/billing/RevenueCard.tsx",
    renderedBy: "The host's RevenueCard renderer reads variantId and state.",
    covers: ["RevenueCard"],
    variants: [{ id: "full", label: "Full card" }, { id: "compact", label: "Compact card" }],
    states: ["default", "empty"],
    explanations: { error: "Billing cards do not declare an error state." },
    notes: "Private notes.",
  },
];

const renderers: Record<string, PreviewRenderer> = {
  RevenueCard: ({ variantId, state }) => <RevenueCard compact={variantId === "compact"} empty={state === "empty"} />,
};

<PreviewPanel
  entries={entries}
  renderers={renderers}
  categories={[{ id: "billing", label: "Billing widgets", icon: "activity" }]}
  labels={{ search: "Search the private catalog", metadata: "Details" }}
  testID="showcase" // optional prefix, default "preview"
/>
```

- **Props:** `entries: readonly PreviewCatalogEntry[]`, `renderers: Readonly<Record<string, PreviewRenderer>>`, `categories?: readonly PreviewCatalogCategory[]`, `labels?: Partial<PreviewPanelLabels>`, `testID?: string` (default `"preview"`), `onEntryIntent?: (entryId: string) => void` (optional intent preload: called with the entry id when a rail row is hovered (`onMouseEnter`) or takes keyboard focus (`onFocusIn`), when the narrow component picker opens (for the selected entry) and when the selection changes; report-only, look and behaviour unchanged when omitted — e.g. a host preloads a lazy specimen chunk there), `style?: ViewStyle` (applied to the root), additive `edgeFade?: boolean` (default `false`; the rail's scrolling viewport wears the same `edgeFadeMask` fade as the shells via `EdgeFade`, testID `${prefix}-rail-edge-fade`, `railEdgeFade`/`railEdgeState`, mask-only, no blur; issue #206). Additive `syncStateToVariant?: boolean` (default `false`, reactive accessor; issue #215): when true, picking a Variant whose `props.previewState` is a valid `PreviewStateId` that the entry declares (`entry.states`) also sets `stateId` to it together with `variantId` (one `batch`), so the State picker/value and the rendered scenario follow the chosen variant on the same update; an unmapped variant or a mapped state the entry does not declare leaves the State tab unchanged; omitted → previous behaviour. The sync is on the Variant picker only: switching entries (rail row or narrow component picker) keeps its previous reset (variant first / default state), and deep links and a catalog swap are unchanged. All four data props are reactive: entries, categories, renderers and labels are read through accessors so swapping any of them while mounted re-renders in place. A catalog swap follows the selection (an empty catalog resolves to no selection; a missing selected id falls back to the new first entry / first variant / default state). A **renderer swap remounts the specimen bay**: the scenario key carries a stable per-function renderer identity (a module-level `WeakMap<PreviewRenderer, number>`, absent renderer = 0), so swapping `renderers` from `{ Widget: RenderA }` to `{ Widget: RenderB }` for the same selected entry redraws the bay with RenderB, and adding a renderer for a selected entry that had none replaces the no-renderer failure. Changing only the renderer object identity for an unchanged function does not remount. **Renderer identity caveat:** renderer function references are the identity key — a host that recreates renderer functions (e.g. inside a `computed(() => ({ Widget: () => ... }))`) remounts the specimen bay on each recomputation; keep renderer functions stable (a module-level map or memoized) to avoid remounts.
- **Catalog shape:** plain strings only — `PreviewCatalogEntry` (`id`, `name`, `category`, `tags?`, `summary?`, `source?`, `renderedBy?`, `covers?`, `variants` (`{ id, label, props? }`), `states` (subset of `PREVIEW_STATES` = `default | hover | focus | disabled | loading | empty | error`), `explanations?` (per-state refusal reasons), `notes?`, `runtimeNote?`), `PreviewCatalogCategory` (`id`, `label`, `icon?`) and `PreviewRendererProps` (`{ variantId, state }`). Unknown categories are appended in one synthetic group (`PREVIEW_OTHER_CATEGORY`, id `__other`, icon `layers`) whose visible label is `labels.otherCategory` (default `"Other"`); when `categories` is omitted, one is derived from the entries in first-appearance order. Variant `props` is descriptive metadata only — the renderer receives `variantId` and `state`.
- **Honest states:** a declared state renders the live specimen (remounted per `(entry, variant, state, locale, renderer identity)` scenario); an undeclared state shows the unsupported explanation — `explanations[state]` when supplied, else the generic reason — and the state picker marks it unsupported. An entry without a renderer shows the visible `noRenderer` + `registryDisagrees` failure; an entry without variants shows `noVariants`. Search matches id, name, category, tags, summary, notes, runtime note and variant labels, all whitespace terms required; a no-match query shows the query and a clear-search control.
- **Layout:** the same fused panel as the demo — 250 pt rail (natural height up to `maxHeight: 540`, unchanged for short lists) overlaid by the `GlassField` search with progressive top/bottom edge blur (`sidebarRampFor`/`buildRows`/`ProgressiveBlur`), grouped rows (category icon, name, runtime-note info icon, check), Variant/State Solid Glass `Select` pickers labelled with counts, specimen bay in a glass well, metadata card (id chip, declared-states chip, scenario, source/rendered by/summary, tags, covers, declared-live line, notes, runtime note). The specimen bay is a **bounded scroll** (issue #189): the `well()` View clamps `minHeight: BAY_MIN_HEIGHT = 170` and caps `maxHeight: BAY_MAX_HEIGHT = 420` (`overflow: "hidden"`) around a `Scroll` (`testID` `${testID}-bay-scroll`) whose content keeps the 24 pt well padding and `minHeight: BAY_MIN_HEIGHT`, so a short specimen shows at its minimum height and a tall host page/composite (e.g. 764–900 pt) scrolls inside the bay instead of being clipped at the panel edge; the panel root, mid row and right column are a bounded flex chain (`flexGrow: 1, flexShrink: 1, minHeight: 0`) so a host box shorter than the content shrinks the bay rather than overflowing (the 170 pt floor holds; a host box below the layout's usable height clips the surrounding pane rather than collapsing the well). `containerQuery`: below 820 pt the rail becomes the component `Select` picker and the columns stack; below 520 pt the Variant/State pickers stack; the bounded bay scroll works at all three widths. `${testID}-bay` stays the bay (well) testID; `${testID}-bay-scroll` is the new derived scroll testID.
- **Deep links:** `?entry=&variant=&state=&theme=` read from the runtime address (`UrlScheme.url()` with a `globalThis.location` fallback). Unknown ids fall back safely; a valid undeclared state stays selected to show its explanation; `theme` is honoured only as `light`/`dark` (`setColorScheme`); a late address is re-applied after mount unless the user has already picked.
- **Labels:** prop-driven with English defaults (`DEFAULT_PREVIEW_PANEL_LABELS`, every field incl. `otherCategory`); a partial `labels` object overrides only the named fields through `resolvePreviewPanelLabels`. The public module carries no `nsh/i18n` import; the demo passes every field through `t("preview.panel.*")` (`covers` via `catalog.panel.covers`, `unsupportedGeneric` via `preview.unsupported.generic`), and the Preview specimen passes every field through `t("catalog.spec.preview.*")` (its label copy lives under `catalog.spec.preview.label.*`), so a language switch relabels both in place.
- **Pure helpers (exported, allowlisted):** `previewResolveEntry`, `previewResolveVariant`, `previewResolveState`, `previewSupportFor`, `previewIsStateSupported`, `previewStateOptions`, `previewExplanationFor`, `previewFilterEntries`, `previewGroupEntries` (optional `otherLabel`, default `PREVIEW_OTHER_CATEGORY.label`; the panel passes `labels().otherCategory`), `previewParseSelection`, `previewVariantState` (reads `variant.props.previewState`, returns it only when it is a string in `PREVIEW_STATES`, else `undefined`).
- **Preview:** `shell` entry `PreviewPanel` (`states: ["default", "empty"]`, variant `mini`) with a private two-entry mini catalog (`RevenueCard`, `RecentActivity`) rendered by the public panel in `src/preview/specimens/preview.tsx`; the specimen bay is capped at `BAY_MAX_HEIGHT = 420` with an internal `Scroll` (`${testID}-bay-scroll`, a tall specimen scrolls inside the well), and `state=empty` renders an empty catalog (`0 of 0`, no selection).
- **Limits:** the host owns its entries, copy and renderers; the panel never ships a consumer's catalog, exports or fetches anything. Deep links only read the address query (no router dependency, no history writes). Headless verification on nsh 0.11.1; real-host visual capture stays at the demo's existing evidence level.

### Demo and harness switches

The layouts themselves read no environment or URL. This repository's demo entry and wrappers do, for screenshots
and previews only:

| Switch | Where | What it does |
| --- | --- | --- |
| `NSH_SG_PAGE`, `?page=` | `src/pages/registry.tsx` | The initial page id (`overview`, `layout`, …). |
| `NSH_SG_APPEARANCE`, `?appearance=` | `App.tsx`, `NativeShellDemo.tsx` | `light` or `dark` at launch. |
| `NSH_SG_SHELL`, `?shell=` | `App.tsx` | `native` mounts `NativeShellDemo`, `unified` mounts `UnifiedShellDemo`, anything else mounts the glass demo; all go through the main entry so `nsh.json`'s hidden title bar still applies. |
| `NSH_SG_RAIL`, `?rail=` | `NativeShellDemo.tsx` | `compact` starts `NativeShell` collapsed. |
| `NSH_SG_MOBILE`, `?mobile=` | `NativeShellDemo.tsx` | `1` previews the phone bottom bar even in a desktop browser. |

`scripts/capture-macos.sh` inherits these variables, so a native-shell capture runs the main app
(`NSH_SG_SHELL=native NSH_SG_RAIL=compact scripts/capture-macos.sh …`), never a standalone entry that would
lose the window configuration. These switches are not part of the public API and consumers should not depend
on them.

Keep `tsconfig.json` as generated (`extends: "./.nsh/tsconfig.json"`, `include: ["**/*.ts", "**/*.tsx"]`);
the submodule's files are covered by `nsh check` through that include.

### Run and publish the demo

This demo needs the NSH CLI (`nsh` 0.11.1+) and Xcode for native macOS builds:

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site at .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed app; Gatekeeper may need right-click > Open
```

The web package is a self-contained static site; the macOS package is ad-hoc signed (not notarized). Windows
and Linux packages must be built on those hosts — this macOS host cannot cross-build them. Maintainers publish
the demo to GitHub Pages with `scripts/publish-pages.sh` (`--dry-run`, `--no-push`, or plain to build, commit and
push `gh-pages` in a temporary worktree); GitHub Releases carry the web zip, macOS app zip and `SHA256SUMS.txt`.

The demo's pages and preview specimens load lazily (demo-only, `src/pages/registry.tsx` + `src/preview/registry.tsx`
over the shared `src/lazy.tsx`): each page module and each of the 17 specimen groups (the `preview` group carries
the `PreviewPanel` entry) is reached only through a literal relative dynamic `import()` (on native targets `nsh`
inlines every module, so the import resolves at once; `nsh package --target web` splits each into
`<Name>.<digest>.js` chunks plus the side modules its chunk needs). A pending load shows the Solid Glass loading
pane (kit `Spinner` 22 pt + localized label, `role="status"` polite, 140 ms reveal delay so an instant load never
flashes, reduced motion static); a failed import switches the pane to the localized error face (`shell.loadingFailed`
with a kit `Btn` Retry carrying `shell.retry`) whose Retry starts a fresh import attempt, so a failed chunk never leaves a
spinner stuck forever; a resolved module stays cached so a revisit (including `PageStack`'s outgoing clone) renders
immediately. The demo shells pass `onItemIntent={(id) => preloadPage(id)}`, `nav.go` preloads before the route swap,
and once the active page's import has started an idle warm-up preloads the rest of its group one per idle slot
(`requestIdleCallback` when present, else a `setTimeout` chain, cancelled on route change/unmount). The demo
`ComponentsPreviewPanel` passes `onEntryIntent={(id) => void preloadSpecimen(id)}` into the public `PreviewPanel`,
which reports rail hover/focus, narrow-picker open and selection. `scripts/publish-pages.sh` runs
`scripts/web-boot.mjs` on the staged site: it guards that the packaged runtime references a non-empty
`browser.<digest>/runtime.js` present in the site (nsh's browser host JS comes from `~/.nsh/runtime/web/browser`;
an empty digest `e3b0c44298` fails the publish), writes `sg-boot.css` matching the app's fixed `nsh.json`
appearance (`appearance: "dark"` here → dark theme values only, no `prefers-color-scheme: light` block; `light` →
light only; `system`/absent → both schemes), links it after `nsh-page.*.css`, swaps the hard-coded `#status`
spinner markup for the Solid Glass one and recompresses packaged `index.html.br`/`.gz` copies from the transformed
HTML (deleting a stale compressed copy without its base, CSP-safe site file, no inline style/script; nsh's failure
screen keeps working). `node scripts/web-boot.mjs <site-dir>` applies it by hand. `node scripts/check-lazy-loading.mjs`
guards the registries, static re-exports, literal dynamic imports, the group table and the publish/CI wiring.
`nsh run --target web` keeps nsh's own dev boot screen.

## 3. Theme and brand overrides

`theme/solid-glass.json` carries the shadcn light/dark `cssVars`, the Solid Glass `glass-*` material
tokens, and `brand` / `brand-foreground` / `brand-muted` / `link` / `status-*`. Colours reach components
through `token()`; materials in `src/sg/materials.ts` are the only surface source.

The theme also carries five derived local HUD tokens (recorded in `theme/solid-glass.lock.json` as derived,
with values and reasons; upstream `deeplethe/solid-glass` does not have them): `signal` (opaque voice-signal
mark, light `oklch(0.52 0.14 230)` / dark `oklch(0.78 0.12 215)`), `signal-soft` (14%/16% tint),
`signal-line` (44%/46% line), `hud-fill` (near-opaque HUD face, 99%/92%) and `hud-edge` (17%/10% 1px edge).
The contrast gate measures foreground, muted foreground, warning/destructive tone inks on `hud-fill` over
background/card/panel and over the worst-case black/white desktop endpoints (≥4.5:1) and
the waveform's `signal`/warning/success/destructive tone marks on `hud-fill` (≥3:1; light 99% gives
3.06:1 for raw `status-interrupted` over black; dark 92% measures warning 6.43:1, success 6.38:1 and
destructive 4.78:1 over white) at their effective composited alpha (`WAVEFORM_BAR_ALPHA` for waveform
bars, `RING_METER_MARK_ALPHA` 1 for the RingMeter lit ticks and core dot/icon tone inks (`toneInk`) over the
`signal-soft` core well with `signal-line` pending ticks, `CONFIRM_BAR_ALPHA` 1 for the InlineConfirm countdown fill over its 15% warning-ink track), and checks
the tokens' alpha roles; do not override them to transparent values or drop them from a consumer theme copy.

Do not edit the theme in place inside the submodule: it is hash-pinned to upstream
(`theme/solid-glass.lock.json`). Keep a consumer override instead:

- **Static override:** copy the base to the consumer's own theme file, change only the brand and extra
  tokens, and point `nsh.json` at that file.
- **Runtime compose:** `setTheme({ ...base, ...overrides })`. `setTheme` replaces the whole theme; it is
  not a deep merge, so pass a complete theme object. `setColorScheme("light" | "dark" | "system")`
  switches appearance; `token()` reads follow it with no component-level branch.

Override `brand`, `brand-foreground`, `brand-muted`, `link` and existing `status-*`. Do not change the
`glass-*` material tokens: that breaks the four Solid Glass rules and contrast. Keep the theme's radii
(14 card / 11 control) or use `R` and `corners()` consistently; see §7 for the web fit rule.

`NativeShell` derives its surfaces from the same tokens, not from hex: the content is `background` (light:
lifted with `glass-rim`), the toolbar is a neutral mix of `background` and `foreground` (dark: lighter than
content; light: slightly lifted). On the blur-capable non-native fallback backend (web only — native Windows
uses the system material below, and Windows `nativeGlass={false}` is opaque) the sidebar is the
token-derived fill (`sidebar` in AppShell, `NativeShell`'s `sidebarFill()`, or UnifiedShell's
`sidebarFill(false)`) plus `backdropFilter: BLUR.pane` over the window, painted through
`groundedSurface(..., BLUR.pane, [])` (`NativeShell`'s `sidebarFill()` is a translucent `foreground` tint:
dark: between content and toolbar; light: the deepest of the three); on blur-less backends (Linux/GTK,
Android at every API level in nsh 0.11.1 — longbridge/nsh#8715 — a terminal, GPUI and any
`nativeGlass={false}` host, Windows `nativeGlass={false}` included) the layout roots and content paint opaque
`background` and the sidebar/rail is the opaque `nativeSidebarTint(true)`/`sidebarFill(true)` tint with no
`backdropFilter`; on macOS/Windows/iOS the system material draws the sidebar instead (see below).
`setColorScheme("light" | "dark")` re-reads all three.

The sidebar's background follows the platform in all three shells. On macOS, Windows and iOS the sidebar/rail —
`NativeShell`'s sidebar panel and its top band, AppShell's rail, and either layout's drawer — is the system material
alone (`blending: "behindWindow"` while docked; `"withinWindow"` for a drawer floating over the page), with no app
`backgroundColor` over it:
`macos={{ backdrop: { material: "sidebar", blending: "behindWindow" } }}`,
`windows={{ backdrop: { material: "blur" } }}`, `ios={{ backdropMaterial: "regular" }}`.
`systemGlassAvailable(platform.os)` decides (true for `macos`, `windows` and `ios`; false for `web`, `linux`,
`android` and any other host); a host that reports a system OS but draws no material (GPUI) passes
`nativeGlass={false}` to take the opaque fallback explicitly. On iOS `backdropMaterial` is paired with a positive
`backdropFilter: BLUR.pane` radius on the rail/sidebar views (and sidebar band), as nsh requires to draw the
material. On the blur-capable non-native fallback backend (`sidebarBlurCapable()` true: web only; native
Windows uses `windows={{ backdrop }}`, Windows `nativeGlass={false}` is opaque) the layout paints
its token fill (`sidebar`, `NativeShell`'s `sidebarFill()`, or UnifiedShell's `sidebarFill(false)`) through
`groundedSurface(..., BLUR.pane, [])`, so the sidebar stays readable where no system material is drawn; on
blur-less backends (`sidebarBlurCapable()` false: Linux/GTK, Android at every API level in nsh 0.11.1 —
longbridge/nsh#8715 — a terminal, GPUI and a `nativeGlass={false}` host, Windows `nativeGlass={false}`
included) it paints the opaque
`nativeSidebarTint(true)` / `sidebarFill(true)` tint with no `backdropFilter`.

On native glass the layout roots are transparent while the content column carries an opaque `background`:
`AppShell`'s content column paints `token("background")`; `NativeShell`'s content backs the light lifted fill with
an opaque `token("background")` layer so no desktop bleeds through. macOS's docked sidebar/rail and NativeShell's
sidebar band use `blending: "behindWindow"`, so the desktop shows through the transparent `nsh.json` window
(`"window": { "transparent": true }`, which the demo sets); a drawer floating over the page uses `"withinWindow"`
so it blurs the page it covers. AppShell's full-width `TitleBar` is above the rail, not part of it, and keeps its
titlebar material over its bar surface. On Windows the system blur also needs Windows 11 and `transparent: true`
(the root stays transparent on native glass; the content stays opaque). An opaque window draws no blur, so every
consumer without fallback opt-in must keep `transparent: true`; otherwise the sidebar has only the window
background, not a material. The demo's own Windows launch does not keep that transparent default: its
`<Window id="main" transparent={false} backdrop="window">` overrides it to a framed hidden-title-bar Windows 11
Mica window and passes `windowBackdrop="window"` to all three shells, so every navigation surface wears the 40%
`floatingWindowChrome()` wash with no per-view blur and nsh's native captions stay (`titleBar().right` 138);
on Windows 11 an opaque `backdrop: "window"` window adds Mica behind the client area (see the Windows Mica
path below for the full recipe). The toolbar and phone-nav fills are unchanged on every backend. The theme
itself stays pinned.

`primary-solid`/`mark-solid` (percentages) and `glass-blur`/`glass-blur-control` (filter lists) are
carried for upstream parity but are not exposed by `token()`, which returns colours, numbers and font
families. A consumer that needs them reads its own theme file.

### Liquid Glass controls (sg-v1.5.0 surface)

`LiquidButton`/`LiquidMenu` (`src/sg/kit/liquid.tsx`, additive): native `glassEffect`/`glassTintColor` on
iOS 26+/macOS 26+, Solid Glass elsewhere; no new token/dependency/asset. Tiers follow nsh#9376 (2026-12-31): **the colour is the tint** (`backgroundColor: "transparent"`,
`borderWidth: 0`, `glassTintColor` from `LIQUID_TINT_TABLE`/`liquidTintFor`); **own edge** (0.5 px
hairline + `0 6px 20px` shadow, 0.10 light / 0.42 dark; light line `inset` in dark —
`liquidEdgeShadow`); `"regular"` under text (`clear` opt-in); `"regular interactive"` on the pressable
view only while enabled (`disabled` plain `"regular"`, `liquidButtonControl` seam); one main action
(`tone="primary"`, black light / white dark, 0.88; caps 0.8 / 0.9); no window-/pane-sized glass except
the desktop-showing window below. Owner 2026-12-31: literal white/black/dark-surface tints allowed in
`liquid.tsx`; ink/fallbacks/rings stay tokens, no literal hex (comment-aware scan). Matrix, tint table:
skill `liquid-glass.md`.

```ts
import { LiquidButton, LiquidMenu, liquidTier, liquidControl, liquidPopover, liquidMenuOrigin,
  liquidTint, liquidTintFor, liquidEdgeShadow, liquidButtonControl, LIQUID_TINT_TABLE,
  LIQUID_GLASS_TINT_MAX, LIQUID_GLASS_TINT_MAIN_MAX,
  type LiquidMaterial, type WebLiquidMode, type LiquidTier, type LiquidTintSurface } from "./sg";
```

**Tiers** (`liquidTier()`): `interactive` iOS 26+/macOS 27+; `material` macOS 26; `css` web
`webGlass: "css"` / unproven `"shader"` (`backdropFilter` + ≤0.8 fill + edge + Canvas rim, **no
refraction**); `shader` reserved (`css` until measured); `fallback` Windows, Linux/GTK,
GPUI, TUI, older versions, web opt-in off, `glass: "off"` (Solid Glass, unchanged). Android is
`fallback` at every API level in nsh 0.11.1 (`glassEffect`/`backdropFilter` allocates hundreds of MB
heap on release builds, nsh#8715). Documented-only: Linux/GTK, iOS, Android, GPUI, TUI; measured:
macOS, Windows 11, web.

**`LiquidButton`**: `ButtonProps` + `tone` (`glass`/`primary`/`destructive`), `variant`, `material`
(`regular`/`clear`), `shape` (`capsule`=`R.pill`, `rounded`=`R.control`), `tint`, `interactive`, `glass`
(`auto`/`off`), `webGlass` (`off`/`css`/`shader`). Native: `glassEffect` (` interactive` while enabled),
`glassTintColor` (`glass` quiet, `primary` 0.88, `destructive` 0.20/0.26, `tint` overrides, `selected`=
`glass-state`), edge (`liquidEdgeShadow`; interactive buttons carry it too — "never smother interactive
glass" bans an app-heavy shadow, border, fill or glass-on-glass, not this edge).
Web `css`: `backdropFilter` + ≤0.8 fill + same edge; fallback: unchanged Solid Glass recipe; `corners()`,
outline focus, no Canvas/shader; icon-only needs `accessibilityLabel`.

**`LiquidMenu`**: `trigger`, `items`, `children`, `open`, `defaultOpen`, `onOpenChange`, `placement`,
`align`, `offset`, `material`, `expand`, `glass`, `webGlass`, `popupStyle`, `testID`; native `nsh/base`
`Menu` (native placement, dismissal, focus, keyboard) with `liquidPopover()` (transparent + `liquidTintFor("menu", dark)` menu tint: 0.34 white / 0.42 dark surface, + guide edge; always plain `"regular"`,
never ` interactive`); web `css`: `backdropFilter` + ≤0.8 fill + same edge; fallback: Solid Glass
`popover()` recipe or `DropdownMenu`. `expand`: `transformOrigin` (`liquidMenuOrigin()`); no neck/morph.

**Contrast and colour**: `regular` is tinted and readable over content; `clear` assumes a
controlled backdrop (no luma sampler; macOS draws clear opaque dark grey under Reduce Transparency,
so never default). Light/dark follow `colorScheme()`; helpers take a `dark?` override. `scripts/
check-contrast.mjs` measures ink on each calibrated tint, ≤0.8 blur fill, selected glass and
tone/brand/status inks on background/card/panel in both schemes (AA 4.5:1 text, 3:1).
`liquidTint(tone, tint?, dark?)` now returns the calibrated `glassTintColor` (`dark?` additive);
fallback/blur tints moved to private `liquidTintFallback`/`liquidBlurTint` — a Solid Glass fill should
pass `tint` or `token("glass-control")`.

**Desktop-showing window exception**: nsh#9376 "No glass as large as the window or a pane" (~55 vs ~115
fps on a 120 Hz M3 MacBook); a window showing the desktop takes ONE system material (`backdrop:
"sidebar"` macOS, `"popover"` Acrylic Windows), nothing opaque over it, no glass pane on top. AppShell
floating canvas, NativeShell and SmallWindow keep that macOS `backdrop: "sidebar"` `behindWindow` material
(Owner 2026-12-28 reference); its cost is **unmeasured here**. No other surface is pane-sized; overlays/
HUD are non-native, unchanged.

**Accessibility and motion**: real `nsh/base` roles; loading reports `busy`, disabled skips presses;
focus is an outline; Canvas/Shader layers take no presses, hidden from a11y. `reduceMotion()` drops
press scale/travel, menu expansion; GPUI hosts pass `glass="off"`.

### App icon — Vitro standard (recommended)

This is a **recommended (SHOULD) standard, not a gate**. Apps built with nsh-solid-glass SHOULD make
their app icon with [Vitro](https://github.com/jhao941/Vitro) (MIT, macOS 27) from **one LOGO artwork**
— no text/wordmarks inside the icon — and ship the same macOS squircle (continuous-corner) Liquid
Glass icon on every platform through one Icon Composer `.icon` document (and its 1024 px export for
the non-Apple slots). One LOGO → macOS/iOS `.icon` + Windows/Linux/Android/web PNG; Vitro renders with
the system icon renderer and exports PNGs, `.icns` and all six appearances. `assets/icon.icon` is the
repo's working template built from `assets/icon.svg` — copy it and run
`vitro replace app.icon logo.svg --layer Logo/icon --in-place`; `scripts/check-icon.mjs` rule (d)
keeps the template byte-identical to the canonical SVG. The canonical document, install steps, the
full recipe (`vitro new`, `vitro check`, `vitro fix strokes`, `vitro render --appearance all
--overview`, `vitro export iconset --icns --sizes mac,ios,all`), the mapping of exported sizes to
`nsh.json` `icon`, and the boundaries (macOS 27 + private frameworks may break on OS updates;
`vitro verify`/`.car` need Xcode while `vitro render` and `export iconset --icns` do not) are in
[docs/ICONS.md](docs/ICONS.md). The demo's own `assets/icon.png` / `assets/icon-macos.png` (824/1024
inset) and the icon gate's 1024 rules are unchanged.

## 4. Component inventory and what consumers still own

`nsh/base` 0.11.1 is a headless behaviour layer: 86 component exports — 81 const JSX components
(including `ShortcutInput`, new in 0.11.0), 4 function JSX components (`Dialog`, `Input`, `NavPage`, `NavStack`)
and the `AlertDialog` module — plus
the rich-text utilities. It includes Button, Input, Switch, Checkbox, Radio, Select, Combobox, Slider,
Tabs, Accordion, Dialog, Popover, Menu, Sheet, Toast, Tooltip, Table, DataTable, RichEditor, Editor,
DiffView, Tree, Calendar, DatePicker, ColorPicker, Carousel, Pagination, Command, DockArea,
ResizablePanel, SplitView, Toolbar, NumberInput and Toggle. They draw nothing until the consumer styles
their parts: a bare `Switch` or `Checkbox` is invisible by design, not a bug.

The public layer adds the Solid Glass recipes and the complete kit above: actions, display (including
the `Table` family), forms/controls (normalized `Select`, `Combobox`, `NumberInput`, `OtpInput`,
`ShortcutInput`),
navigation (`Tabs`, `Segmented`, `Accordion`, `Collapsible`, `Breadcrumb`, `Pagination`, `ScrollArea`,
`ResizablePanelGroup`), overlays (`Popover`, `Dialog`, `AlertDialog`, menus, `Command`, toasts),
motion extras, AI Elements and effects. It is still application-neutral; consumers own app-level
composition and product-domain widgets built from nsh/base parts:

- application workspaces, settings flows and domain-specific pages beyond `AppShell` / `NativeShell`;
- data-heavy product widgets wrapping nsh/base's `DataTable`, `Tree`, `Calendar`, `DatePicker`,
  `ColorPicker`, `RichEditor` and `DiffView`, styled with this layer's tokens and materials;
- routing, application state, networking and the consumer's own i18n catalogs.

Those may be contributed back, but a contribution is a new OpenSpec change with an independent review
and a tag — never a copy from `src/pages/**`.

## 5. Platform matrix

Measured on real hosts: **macOS, Windows 11 and web**. Documented-only from the generated nsh 0.11.1 types
and docs: Linux/GTK, iOS, Android, GPUI, TUI. Do not mark a platform verified without a run on that host.
The 12 README screenshots (`docs/screenshots/*.webp`) were re-captured 2027-01-01 from the native macOS
AppKit host at 1440×900 with `scripts/capture-macos.sh` on `sg-v2.14.1` / nsh `0.11.1` (`9b9260c`): title
chips `Solid Glass v2.14.1` / `NSH 0.11.1`, the top-right GitHub link in shell views, the 2.14.1 NativeShell
top-toolbar brand (no brand in the sidebar band), and 140 preview entries (ChartStatCard) in the rail; `sg-v2.15.0`
adds no shell-layout change, so the shots still show the `v2.14.1` chip and the pre-2.15.0 Button look — recapture
pending; web, Windows and narrow layouts remain the previously recorded evidence boundary.

**HUD platform material.** `hudSurface()` + `hudBackdrop()` are the only HUD surface source (the live host shares `backdropBlurAvailable()` for the blur-less baseline, and `hudBlurAvailable` delegates to the shared `blurBlocked` gate: Android is blur-less at every API level in nsh 0.11.1 — longbridge/nsh#8715 — with no API-level check). macOS gets the
transparent window's `hudWindow` vibrancy (`behindWindow`), Windows the transparent window's per-view `blur`
(never a window-level Mica `backdrop: "window"`, which is opaque and would black out a floating HUD), iOS the
`regular` system material paired with a positive blur radius; Linux/GTK, a terminal, Android at every API
level in nsh 0.11.1 (longbridge/nsh#8715), a Windows 10 host that opts out (`opaque: true` / `nativeGlass: false` —
Windows 10/11 both report `"10.0"`, so there is no automatic Windows version gate), a GPUI embed
(`nativeGlass: false`) and reduce-transparency (`opaque: true`) get the opaque `background` + `hud-fill`
fallback and no host backdrop props (no `backdropFilter`, no host material band). Consumers on reduced-power/failed-blur Windows hosts or Windows 10 pass `opaque: true`.
Because the demo's Windows window is the opaque Mica `<Window transparent={false} backdrop="window">`, the
HUD's per-view host blur (`hudBackdrop()` in `materials.ts`) draws nothing in that window; `hudBackdrop()`
still returns `{ windows: { backdrop: { material: "blur" } } }`, and `hudSurface()` still paints `hud-fill`
plus `backdropFilter: HUD_BLUR` unless the caller passes `opaque: true` / `nativeGlass: false` (Linux/terminal,
Android at every API level in nsh 0.11.1 — longbridge/nsh#8715). The demo HUD specimens pass no surface options. Pass `opaque: true` or host the HUD in
its own transparent window for the host blur.
`hudSurface()` sizes its outer shadow layers so their conservative 3σ Gaussian reach
(`1.5 * blur + spread + |offset|`, 12 pt) stays inside the 12 pt transparent margin `hudWindow()`
reserves; the sub-0.3% residual tail beyond 3σ is clipped at the window bounds. `hudWindow()` returns
geometry only: when the host app opens the window it may pass nsh's `kind: "panel"` option itself (the kit
ships no panel-kind helper or fixture, and the platform behavior of that kind is unverified here).
**HUD verification boundary:** HUD visual evidence was captured on a Windows host only (headless style
tests cover the recipes; Windows draws circular corners and has no host `hudWindow` vibrancy; the host
reports `platform.version` `"10.0"`). macOS `hudWindow`/`behindWindow`, Windows translucent per-view blur
over a real wallpaper, iOS material, Android (blur-less in nsh 0.11.1, longbridge/nsh#8715 — opaque fallback) and Linux/terminal fallbacks remain unverified by
a native-window run (UNCOVERED).

| Target | Backdrop blur | Corners | Window chrome / safe areas | Fallback |
| --- | --- | --- | --- | --- |
| macOS 14+ | masked `backdropFilter` at its exact radius; `macos={{ backdrop }}` adds a system material | continuous native | hidden title bar + native `TitleBar`; `titleBar()` reports traffic-light room; safe areas 0 in a normal window | none needed |
| Web | CSS `backdrop-filter` + `mask-image` | continuous where CSS `corner-shape` exists, subject to the fit rule below | no window chrome; `TitleBar`/`titleBar()` report 0 | none needed |
| Windows 10 1809+ / 11 | filters including backdrop; `windows={{ backdrop }}` shows the system blur only through a transparent window (`nsh.json` launches `window.transparent: true`; the demo overrides it on Windows with `<Window transparent={false} backdrop="window">`); an opaque `"backdrop": "window"` window shows Windows 11 Mica, washed by `floatingWindowChrome()` with `windowBackdrop="window"` on all three shells (the HUD per-view host blur does not draw in this opaque demo window; its face still paints `hud-fill` + `backdropFilter` unless the caller passes `opaque: true` / `nativeGlass: false` — demo HUD specimens pass no surface options) | circular of the same radius | hidden title bar + native `TitleBar`; native caption buttons right, or the shell's three `windowControl` caption buttons (138 pt reserve) on a frameless transparent window; safe areas 0 | circular corners; an opaque window without `backdrop` draws no blur; the demo overrides the launch defaults on Windows with `<Window transparent={false} backdrop="window">` (framed, native captions, Mica) and passes `windowBackdrop="window"` to all three shells |
| Linux GTK 4.14+ | none | continuous | hidden title bar; GTK places window buttons; safe areas 0 | opaque tint (`nativeMode()` selects it) |
| iOS 15+ | masked blur at its exact radius; `ios={{ backdropMaterial }}` picks the system material | continuous native | no window chrome; app bar + `safeAreaInsets().top`; notch/home insets | none needed |
| Android 8+ (blur-less in nsh 0.11.1) | none: no `backdropFilter` or `glassEffect` is drawn on Android at every API level in nsh 0.11.1 (longbridge/nsh#8715 — a backdrop blur allocates hundreds of MB of native heap on release builds; Solid Glass paints opaque token surfaces; `backdropBlurAvailable()` returns false, `buildRows` forces the opaque `fallbackRows` tint) | continuous native | no window chrome; app bar + system-bar/cutout insets (status bar, cutout and keyboard via `safeAreaInsets()`) | opaque Solid Glass at every API level (no system material, no blur, no ramp blur) |
| GPUI embed | none; `maskImage` is dropped too | circular of the same radius | host app owns the window; safe areas 0 | pass `mode: "fallback"` / `fallbackRows` |
| TUI | none (cells) | none | no window chrome; safe areas 0 | flat token colours; `ProgressiveBlur` opaque tint |

**Sidebar edge blur.** The `sidebarBlur` ramps follow the same backend row as any other masked
`backdropFilter`: native blur on macOS/iOS, CSS on web and Windows, and the opaque `fallbackRows` tint on
Linux/GTK, Android at every API level in nsh 0.11.1 (longbridge/nsh#8715; `buildRows` forces fallback) and a terminal. A GPUI embed reports its host OS but draws neither backdrop nor `maskImage`, so it
passes `sidebarBlurMode="fallback"` (as it passes `mode: "fallback"` to a bare `ProgressiveBlur`). The ramps add
no fill, so a native sidebar material stays visible; `"off"` is the low-end escape hatch.

**Web fit rule.** nsh 0.11.1 web draws a continuous corner only when
`radius × 1.528 <= min(width, height) / 2`. A pill (`R.pill`, 999), or any view constrained by that
rule, falls back to a circular corner; a clip over `backdrop-filter`ed children can also keep the
circular shape (`nsh-curve-clip`). Do not claim that every web view is visibly superelliptical — the
style is set everywhere, and the backend draws it where the geometry allows.

**NativeShell platform behaviour.** macOS draws the sidebar and toolbar bands with system vibrancy and puts
the traffic lights in the sidebar's top band (`titleBar().left`); collapsed, the sidebar is removed and the
31 pt toggle follows the traffic lights in the toolbar. Windows draws the same bands with the Windows system
blur where the window is transparent, keeps the runtime's caption buttons clear on the right
(`titleBar().right`), draws the three caption buttons itself in the toolbar's right end on a
frameless transparent window (138 pt reserve; `desktop={{ windowControl }}` so the system performs
them), and keeps the first-level navigation in the same left sidebar as macOS (full / collapsed / narrow
window drawer; no horizontal top strip). The demo's `nsh.json` sets
`"window": { "transparent": true }`, which is what lets Windows 11 draw the system blur behind the sidebar; with an
opaque window none is drawn and the sidebar has only the window background. An opaque `"backdrop": "window"`
window instead exposes Windows 11 Mica behind the whole client area; the demo's Windows window
(`<Window transparent={false} backdrop="window">`) and `windowBackdrop="window"` on all three shells wash that
material with `floatingWindowChrome()` on every navigation surface (sidebar, sidebar band, toolbar, toolbar
band, floating chrome) and mount no per-view blur; a drawer or overlay sidebar over the page keeps
an opaque readable fill. macOS keeps the same visuals with the transparent window because the layout roots are opaque. On macOS, Windows and iOS the sidebar bands are the system
material alone (no app fill or blur); on the fallback backends — web (CSS `backdropFilter` + token fill; the
only blur-capable non-native fallback), and Windows `nativeGlass={false}`, Linux/GTK, Android at every API
level in nsh 0.11.1 (longbridge/nsh#8715), a terminal (and a GPUI embed, which reports its host OS; see §5) —
the token-derived fill carries them, with no
`backdropFilter` on Windows `nativeGlass={false}`, Linux/GTK, Android, GPUI and terminals (opaque token fill,
so the token tint is what remains behind the text). Web draws the same CSS
fills and gradient pools; on phones (and narrow
non-desktop windows) the first four items move to a bottom bar, More opens a bottom sheet, and a progressive
ramp sits above the bar (the opaque fallback on Linux/GTK, Android at every API level in nsh 0.11.1 — longbridge/nsh#8715 — a terminal and GPUI). A narrow desktop keeps a drawer and a compact
toolbar instead of the bottom bar. An optional `secondaryNav` column sits beside the content on every
desktop/non-mobile mode and is not rendered on phones; `contentMode="fill"` keeps its page inside the
safe-area insets and above the phone bar on every backend.

**TUI caveat.** `Icon` is drawn on a Canvas, so it does not work in a terminal cell grid. A TUI host
must use text labels or character-level icons and call `ProgressiveBlur` in fallback mode. This is a
known gap, not a hidden degradation.

**GPUI caveat.** GPUI reports its host OS, so `nativeMode()` cannot detect it. Pass
`mode: "fallback"` to `buildRows` (or use `fallbackRows`) explicitly, and `sidebarBlurMode="fallback"` /
`nativeGlass={false}` to a layout; GPUI draws neither backdrop blur nor `maskImage` and draws circular corners.

### Style lint for consumer apps

`scripts/lint-solid-glass.mjs` is intended to run inside consuming projects as well as this repo:

```sh
node third_party/nsh-solid-glass/scripts/lint-solid-glass.mjs --root web
# or from the submodule: node scripts/lint-solid-glass.mjs --root ../web
node scripts/lint-solid-glass.mjs --self-test
```

Its `standard-select` rule rejects app UI files importing the raw `nsh/base` `Select` / `Combobox` (which
need a hand-styled trigger and drift in padding, caret and popup) and points them at the Solid Glass layer
instead. Type-only imports and re-exports (`import type { Select } from "nsh/base"`, `import { type Select } from "nsh/base"`,
`export type { Select } from "nsh/base"`, `export { type Select } from "nsh/base"`) are erased at compile time and ignored;
named imports (including `Select as SGSelect`), namespace imports whose namespace accesses `Select`/`Combobox` in code
(`import * as Base from "nsh/base"` + `Base.Select`, optional chaining included, `$`-leading namespace names like `$B.Select` included,
comments stripped and string/template literal contents blanked so prose such as `"Avoid Base.Select"` is not flagged), named/aliased
re-exports (`export { Combobox as Picker } from "nsh/base"`) and wildcard re-exports (`export * from "nsh/base"`,
`export * as NS from "nsh/base"`) are flagged with the usage line. A file genuinely wrapping the base primitive can opt out with
`// solid-glass-lint-ignore standard-select` (the ignore directive is read on the raw text and opts out the whole file). The repo runs the same script on itself (`--root .`, skipping
`src/sg`) and in CI; the rule is written against a root path and plain TS/TSX files so consumers can adopt it
without copying anything. The remaining manual-review boundary is what a static source scan without module resolution cannot follow:
namespace aliases bound to the namespace object (`const S = Base; S.Select`), destructuring from a namespace (`const { Select } = Base`),
re-exporting the whole namespace binding (`export { Base }`, `export default Base`), computed member access (`Base["Select"]`),
non-null assertions (`Base!.Select`), `require("nsh/base")` and dynamic `import("nsh/base")`.

### Testing practice for consumer apps (one app per test, nsh#9240)

Upstream `longbridge/nsh#9240` (maintainer reply huacnlee, 2026-12-30T14:51:10Z): under `nsh test`
every `open()` starts an app that the runner closes only when the test that opened it ends
(`Session::close_apps_since` in `crates/nsh-testing/src/run.rs`), and under `--target` each `open()`
also starts its own dev server and host process (`crates/nsh-cli/src/test_host.rs`). One test with
139 sequential `open()` calls peaked at ~8.3 GB under `--target tui`; four concurrent runs reached
252 tui-hosts / ~40 GB RSS and panicked macOS. There is no `app.close()` in nsh 0.11.1.

The supported practice — and the rule this repository follows — is **one app per test**:

```tsx
import { expect, open, test } from "nsh/test";

// One test per page/scenario: the runner closes a test's apps before the next
// test starts, and a failure names its page.
for (const page of pages) {
  test(`page ${page}`, async () => {
    const app = await open("./App.tsx", { width: 1440, height: 900 });
    await app.press(`label:${page} >> nth=0`);
    expect(app.shows("id:sg-page")).toBe(true);
  });
}
```

- Each `test(...)`/`it(...)` callback calls `open(` at most once. Scenarios that open several apps
  are separate `test(...)` declarations, with the scenario in the test name.
- Matrices (pages, platforms, widths) declare `for (...) test(...)` cases — never a loop of
  `open()` calls inside one test or at module scope.
- `open(` belongs in neither `beforeAll` nor `afterAll` (those apps stay alive for the whole
  block). `beforeEach` may call `open(` once; `describe`, `test.skip`, `test.only` and `test.todo`
  work as in Jest. A `beforeEach` that opens twice is a multi-open test.
- The timeout is 30 s by default (`test("syncs", body, 60_000)` sets milliseconds).
- Fixtures and product code do not change: split per-app state only, keep every assertion.

Consumers inherit the gate from the Solid Glass copy (the path is wherever the submodule or
vendored copy lives — `third_party/nsh-solid-glass` or `vendor/nsh-solid-glass`):

```sh
node third_party/nsh-solid-glass/scripts/check-test-practice.mjs --root .
node third_party/nsh-solid-glass/scripts/check-test-practice.mjs --self-test
```

Wire both steps into the consumer CI next to `node third_party/nsh-solid-glass/scripts/lint-solid-glass.mjs --root .`.
`scripts/check-test-practice.mjs` (`--self-test` 75 checks) scans the consumer root's `*.test.ts`/
`*.test.tsx` with a token scanner (comments/strings/regexes ignored); it skips `node_modules`,
`.git`, `.worktrees`, `.nsh`, `dist`, `build`, `target`, `coverage`, `.next`, `out` and any directory
that is a copy of the sg public layer (a directory with `src/sg/version.ts` at its top level, e.g.
`vendor/nsh-solid-glass` or `third_party/nsh-solid-glass`) so a pinned copy's own tests are not
refactored by the consumer. Simple `test`/`it` aliases are followed: direct bindings
(`const t = test`, `const skipTest = test.skip`), `?:` ternaries
(`const pixelTest = target.idiom === "terminal" ? test.skip : test;`), logical fallbacks
(`const t = cond && test.skip || test`), multi-declarator (`const n = 1, pixelTest = test;`),
type-annotated (`const pixelTest: typeof test = …`) and named import aliases from `nsh/test`
(`import { test as t } from "nsh/test"`), including a declarator with an annotation but no
initializer (`let n: number, pixelTest = test;`); calls through a test alias (with optional
`.skip`/`.only`/`.todo`) are test calls, an arrow inside a ternary condition or a semicolon-less
declaration does not drop the alias, and bindings are scoped: a nested `const`/`let`/`var`/
destructuring/parameter (including `...rest`, `t?: T` and defaults) or `function` of the same name
shadows an outer alias only inside its own block/function body or loop body — including loop-header
declarations such as `for (let t = 0; …; …)`, `for (const t of …)`, `for (const t in …)` and
`for (const { t } of …)` — never a sibling or the enclosing scope, and uninitialized `let t;`/`var t;`
declarations shadow too (two same-name aliases are both followed; `var` hoisting and
use-before-declaration are not modelled). `describe` bindings need no
alias (`const nativeSuite = target.macos ? describe : describe.skip` is not tracked; a describe
body is not a test callback and literal `test(...)` inside it is scanned as usual). `obj.test` /
`const foo = obj.test` / `test.each` stay non-aliases. It fails `[multi-open]` (more than one
`open(` per test callback), `[loop-open]` (`open(` in a `for`/`for await`/`while`/`do`/
`.forEach`/`.map`/`.reduce` loop that is not declaring `test(...)` cases), `[block-open]` (`open(`
in `beforeAll`/`afterAll`) and `[hook-open]` (a second `open(` in `beforeEach`/`afterEach`). Exit
codes: 0 clean, 1 hits, 2 missing root (a non-directory root). The full rationale, the #9240
measurements, the runner facts and the boundaries (syntactic scan: helper-indirect opens, template
interpolations, `.filter`/`.find` callbacks, a `test` declared inside a test/hook, a single
`beforeEach` open shared with a test, reassigned/namespace member (`T.test`)/computed
(`obj["test"]`)/`test.each`/helper-called/arrow-valued aliases unfollowed, and `--target` not
measured locally) are in `research/testing-practice.md`.

## 6. Pins, tags and version policy

- **Migration notes for `sg-v2.15.0` (`feat-sg-button-icon-slots`, PR #227, issue #225; additive minor on top of `sg-v2.14.1`; no theme/motion/runtime/version change):** additive only - no breaking change. New public type `ButtonIcon = IconName | JSX.Element` and `ButtonShape = "control" | "pill"`; new pure helper `opticalEndInset(radius, height, contentHeight)`; `Button`/`IconButton`/`Btn`/`LiquidButton` accept custom nodes on `icon`/`iconRight`/`icon`; `Button`/`Btn` add `shape` (default `"control"`). Existing string `IconName` calls are unchanged in look. One intentional look change: `LiquidButton`'s fallback path now maps `shape: "capsule"` (the default) to the pill geometry/radius (999) instead of the control radius 11; pass `shape="rounded"` to keep the 11 pt control shape. `LiquidButtonProps` now omits `shape` from `ButtonProps` before declaring its own `LiquidShape`. The video-derived square-custom-node pill-end guidance (`concentric(R.pill, pad)` radii) is a guideline, not enforced by `Button`. Counts: 1109 tests / 83 files, contract gate 1032 self-checks (rule (ah) 54 probes + 47 self-test negatives), i18n 4002 keys, 281 components / 39 modules, `llms.txt` 10 570 B / `llms-full.txt` 153 421 B. Riding along since `sg-v2.14.1` (docs/test/gate-only): README screenshots recaptured on `sg-v2.14.1` / nsh 0.11.1 (PR #219; the chips read `Solid Glass v2.14.1`, recapture on `sg-v2.15.0` pending), skill docs for `brandMode`/`edgeFade`/`syncStateToVariant` and doc nits (PR #220/#221), version-agnostic test pins for nsh 0.11.1/0.12 (IME #7553, Resizable #9013, DataTable #8907; PR #222), and `check-docs-distribution.mjs` rule (g) byte-count checks + docs naming (PR #223/#224; 41 self-tests); the demo `src/pages/Media.tsx` WebView/video control rows wrap at 320 px (the new `Btn` end padding overflowed the fixed row by 9 px; `flexWrap: "wrap"` + `minWidth: 0` on the status text). Limits: headless nsh 0.11.1 geometry; no real-host screenshot re-measure.
- **Migration notes for `sg-v2.14.1` (`feat-sg-native-topbar-brand`, on top of `sg-v2.14.0`, issue #214; Owner 2027-01-01 from a consumer app report; NativeShell-only layout change + capsule selected radius + docs/gate, no theme/motion/runtime/version change, no breaking public prop change):** the NativeShell brand leaves the sidebar `TitleBar` pane and always renders in the main toolbar row (`native-toolbar-brand`, on every desktop mode including expanded `full`, and the phone bar) — `native-sidebar-brand` and `sidebarBrandMode` are removed, the sidebar `TitleBar` pane keeps only the collapse toggle + `sidebarHeader` slot (`native-sidebar-header` now sets `paddingLeft: nativePanelPadding(true)` = 8 pt and no macOS inset), `brandMode` (`none`/`logo`/`full`) and `brandCompact` still apply to the toolbar brand, and `nativeToolbarBrandShown(mode, compactToolbar, drawerOpen)` (signature and exported API unchanged) now returns `true` for every mode (the toolbar always carries the brand; the legacy flags no longer change the answer). The sidebar band bakes no macOS traffic-light room: its left inset comes only from the runtime `nsh/base` `TitleBar`'s own `title_bar_insets` (`titleBar().left` ≈77 pt on macOS, 0 on Windows/Linux/web), so on Windows the toggle sits at the pane's 8 pt padding. `shellSidebarBrandForm` stays exported for UnifiedShell. A selected `Btn`/`IconButton` inside the `toolbarLeading`/`toolbarActions` port pill capsule now follows the capsule's inner curve: internal `src/sg/capsule.tsx` (`CAPSULE_PAD` 3, `CapsuleGroupContext` default false, `inCapsule()`, `capsuleSelectedRadius()` = `concentric(R.pill, 3)` = 996, `CapsuleGroupProvider`) is read by `Btn` (`src/sg/ui.tsx`) and the kit `Button`/`IconButton` (`src/sg/kit/base.tsx`), which append `corners(capsuleSelectedRadius())` at the end of their style array only when selected and inside a capsule; outside a capsule (the default) nothing changes. Preview's NativeShell specimen gains a selected `toolbarActions` action showing the pill radius. Tests: new `src/sg/capsule.fixture.tsx` + `capsule.test.tsx` (5 live tests: first/middle/last selected, selected `IconButton` leading, default outside-capsule radius); `shell-brand.test.tsx` updated to 57 tests for the toolbar placement (expanded `full` brand visible, empty sidebar pane, heavy-slot long-brand 760/800/1280 title-floor checks, brand wrapper minWidth 24 vs the leading capsule overlap checks at 760–764, macOS left 77 keeps the full toolbar brand, phone/drawer unaffected); `native-shell.test.tsx` +3 Windows/macOS band tests; `window.test.ts` updated for `nativeToolbarBrandShown`; `preview/panel.test.tsx` asserts the specimen's selected capsule `cornerRadii` `[996, 996, 996, 996]`; **PR #217 review fixes:** `native-title-region` carries a 72 pt floor (`minWidth: 72`) so the brand yields/ellipsizes first and the title stays laid out and non-empty at 760/800 with a long brand + realistic slots (the brand wrapper shrinks; the title never collapses); the toolbar brand wrapper carries `minWidth: 24` (the mark's floor) so the non-shrinking mark stays inside its wrapper and never paints over `toolbarLeading` at 760–764; every capsule button (selected and unselected/hover) takes the pill radius; the capsule wrapper carries `native-capsule-actions`/`native-capsule-leading` testIDs and the geometry tests measure against them; rule (ad) self-tests restore the overlay-brand/titleBar().left/slot-before-brand negatives; full suite **1098 tests in 82 files** (was 1077/81), contract gate rule (ag) 16 probes + 19 self-test cases plus rule (ad) placement rewrite (68 → 70) → **985 self-checks** on the merged tree (was 964; 976 before the first review; 984 before the final delta); i18n 4001 keys (`catalog.spec.nativeShell.alert` en/zh-CN). Limits: headless nsh 0.11.1 (`platform: "windows"`/`"macos"`); a stubbed `titleBar().left` does not move headless layout (the runtime `TitleBar`'s inset is applied only by the native host), so the runtime-inset contract is pinned by the pure absence-of-baked-inset probes and the Windows toggle-x test; real-host Windows sidebar geometry and macOS re-capture are not re-measured in this change.
- **Migration notes for `sg-v2.14.1` — PreviewPanel variant → state sync (`fix-sg-preview-variant-state`, on top of `sg-v2.14.0`, issue #215; additive optional prop, default off; no theme/motion/runtime/version change):** `PreviewPanel` (`src/sg/preview/panel.tsx`) binds the Variant picker to `variantId.set(value)` only, so picking a variant whose `props.previewState` maps to a preview state leaves the State tab on its previous state (the picker and the bay disagree; a host using a `variant.props.previewState` mapping has to diff consecutive `(variantId, state)` pairs). Additive `syncStateToVariant?: boolean` (default `false`): when true, picking a variant whose `props.previewState` is a valid `PreviewStateId` declared by the entry (`entry.states.includes`) also sets `stateId` in the same `batch`; an unmapped variant or an undeclared mapped state leaves the State tab unchanged. New pure helper `previewVariantState(variant)` (reads `variant.props.previewState`, returns the state only when it is a `PREVIEW_STATES` string, else `undefined`), exported from `src/sg/preview/index.ts` and the `src/sg/index.ts` barrel, allowlisted in `check-kit-coverage.mjs`. Tests: 1077 tests in 81 files at its PR; on the merged tree 1098 tests in 82 files and contract gate 985 self-checks (rule (af) 14 self-test cases; the 950 → 964 in `AGENTS.md` is the PR-time count). Consumers using the mapping opt in with `syncStateToVariant`; the default stays unchanged.

- **Public version:** `sg-v1.x` covers `src/sg/**` (including generated `src/sg/assets/icon.ts` and its readable `src/sg/assets/icon.svg` baseline) + `theme/solid-glass.json`;
  `sg-v2.15.0` is current (additive minor on top of `sg-v2.14.1`: `feat-sg-button-icon-slots` — `ButtonIcon` custom head/tail nodes on Button/IconButton/Btn/LiquidButton, `shape: "control" | "pill"`, `opticalEndInset` per-end optical padding, `LiquidButton` capsule→pill/rounded→control, Preview `pill`/`custom-icon` variants; rule (ah) 54 probes + 47 self-test negatives; 1109 tests in 83 files, contract gate 1032 self-checks, i18n 4002 keys, 281 components / 39 modules); `sg-v2.14.1` (patch on top of `sg-v2.14.0`: `feat-sg-native-topbar-brand` — NativeShell top-bar brand, Windows sidebar band with no macOS inset, capsule all-pill radius, rule (ag) 16 probes + 19 self-test cases, rule (ad) 68 → 70 self-test cases, 1098 tests in 82 files; `fix-sg-preview-variant-state` — PreviewPanel `syncStateToVariant` opt-in + `previewVariantState`, rule (af) 14 self-test cases; contract gate 985 self-checks, i18n 4001 keys, 281 components / 39 modules); `sg-v2.14.0` (additive minor on top of `sg-v2.13.2`: `feat-sg-shell-header-brand` — unified shell header brand, `brandMode`, centered page title, `shellSidebarBrandForm`, rule (ad) 68 self-test cases (855 → 923 self-checks), 1062 tests / 81 files; `feat-sg-edge-fade` — additive `edgeFade` on the three shells + public PreviewPanel, `edgeFadeMask`/`edgeFadeMaskFor`/`edgeFadeViewStyle`, `EdgeFade`, rule (ac) 47 self-test cases (808 → 855 self-checks), 1014 tests / 80 files; `feat-sg-liquid-glass-9376` — nsh#9376 tint-only Liquid Glass recipe, `liquidButtonControl`, rule (ae) 27 self-test cases (923 → 950 self-checks), contrast 97 self-tests, 1070 tests / 81 files; `docs-vitro-icon-standard` — `docs/ICONS.md`, `assets/icon.icon` template, `check-icon` rule (d) 54 → 70; `docs-agent-and-library-docs` — consumer skill, `llms.txt`/`llms-full.txt`, docs-site staging, `check-docs-distribution`, `nsh add` audit, docs guard 808; 12 README screenshots recaptured 2026-12-31 on `sg-v2.14.0` / nsh 0.11.1; 1070 tests / 81 files, contract gate 950 self-checks, i18n 4000 keys, 140 entries / 281 components / 39 modules, state matrix 61/99/160); `sg-v2.13.2` (patch on top of `sg-v2.13.1`: `fix-test-practice-alias-blind-spot` — `check-test-practice.mjs` follows simple `test`/`it` aliases with a scoped binding model, `--self-test` 31 → 75 checks — and `sg-readme-screenshots-2131` — 12 README screenshots recaptured on `sg-v2.13.1` / nsh 0.11.1; `sg-v2.13.1` (patch on top of `sg-v2.13.0`: `feat-sg-testing-best-practice` — one app per test (nsh#9240), `check-test-practice.mjs` gate with consumer `--root` mode and the suite refactor to 1001 tests / 79 files, contract gate 804 self-checks, i18n 3987 keys, 140 entries / 280 components / 39 modules, state matrix 61/99/160)); `sg-v2.13.0` (additive minor on top of `sg-v2.12.0`: `fix-native-windows-left-rail` — NativeShell keeps first-level nav in the left sidebar on Windows (no `native-nav-strip`; rule (ab) 8 probes + 4 self-test cases) and `refactor-navpage-back` — conditional shell `BackHandler` registration, NavPage official back contract and Preview NavStack specimen (rule (x) 18 self-test cases), 735 tests / 79 files, contract gate 804 self-checks, 140 entries / 280 components / 39 modules, state matrix 61/99/160); `sg-v2.12.0` (additive minor on top of `sg-v2.11.0`: `fix-sg-preview-bay-scroll-and-scoped-dialog` — PreviewPanel bounded bay scroll + container-layer modals (rule (z) 32 probes + 25 self-test cases) and `feat-sg-chart-stat-card` — ChartStatCard + helpers (rule (aa) 46 probes + 33 self-test cases), 731 tests / 78 files, contract gate 782 self-checks, 140 entries / 280 components / 39 modules, state matrix 61/99/160); `sg-v2.11.0` (additive minor on top of `sg-v2.10.0`: `fix-sg-collapsible-bare` — `Collapsible` framed/bare faces, rule (y) 724 self-checks, 717 tests / 77 files); `sg-v2.10.0` (additive minor with one explicit breaking removal on top of `sg-v2.9.13`: `fix-sg-progressive-blur-regression` — removed injected band-base Views and `rampBaseStyle` (breaking), host-grounded ramp panes via internal `src/sg/ground.tsx`, rule (w) 705 self-checks, 713 with the rule (x) Android docs guard; `fix-sg-small-window-material` — floating-canvas material, inset-only frame, whole-surface drag, Preview native window, rule (h) 691; `fix-shell-android-back-fallback` — Android always blur-less (nsh#8715), opaque non-native drawer/overlay fallback, `onBack` on all three shells, rule (x) 676; `feat-sg-github-link` — demo GitHub link + additive `IconName` `github`; 715 tests / 77 files, 279 components / 139 entries); on top of `sg-v2.9.13`, patch on top of `sg-v2.9.12`: SearchField label fallback — `fieldLabel()` trim/|| accessible-name chain, rule (v) 640; 715 tests / 77 files, 279 components / 139 entries; current tree adds `fix-shell-android-back-fallback`: `onBack`, opaque non-native drawer/overlay fallback, Android always blur-less in nsh 0.11.1 (longbridge/nsh#8715), rule (x) 676 self-checks; and `fix-sg-small-window-material`: SmallWindow floating-canvas material + whole-surface root drag + inset-only frame finish + Preview native-window action; rule (h) updated → 691 self-checks; and `fix-sg-progressive-blur-regression`: removed all injected band-base Views + `rampBaseStyle`/`SidebarBlurBase`, grounded host ramp surfaces through `src/sg/ground.tsx` (`groundedFill`/`groundedSurface`/`PageGroundProvider`), rule (w) rewritten → 705 self-checks); `sg-v2.9.12` (patch on top of `sg-v2.9.11`: SearchField + progressive-blur ramps — additive `SearchField`, ramps band masks/reveal/base; 715 tests / 77 files, 279 components / 139 entries, contract gate 640); `sg-v2.9.11` (patch on top of `sg-v2.9.10`: nsh 0.11.1 runtime pin bump — CI, `check-nsh-release`, README ×12, AGENTS, INTEGRATION, runtime chips, current-runtime locales, research notes, `check-i18n` allowlist and `src/sg/**` comments only; no API/theme/motion/test-count change); `sg-v2.9.10` (patch on top of `sg-v2.9.9`: Sheet on the native Dialog layer with desktop title-bar inset + BubbleReactions in-flow glass pill row); `sg-v2.9.9` (test/docs-only on top of `sg-v2.9.8`: NativeShell Windows-strip and phone-bottom-bar intent tests); `sg-v2.9.8` (additive minor on top of `sg-v2.9.7`: lazy page/specimen loading, preload-on-intent and Solid Glass boot spinner); `sg-v2.9.7` (additive minor on top of `sg-v2.9.6`: public `PreviewPanel` over a host-owned private catalog); `sg-v2.9.6` (lint/docs-only on top of `sg-v2.9.5`: consumer lint edges); `sg-v2.9.5` (test/contract/docs-only on top of `sg-v2.9.4`: recorded sg-v1.7.0 P3 test gaps closed); `sg-v2.9.4` (Segmented radio semantics); `sg-v2.9.3` (test/docs-only on top of `sg-v2.9.2`: Submenu keyboard verification); `sg-v2.9.2` (additive patch on `sg-v2.9.1`: field/OTP cell contrast gate); `sg-v2.9.1` (additive patch on `sg-v2.9.0`: `ConfirmDialog` initial focus on Cancel); `sg-v2.9.0` (additive minor on `sg-v2.8.0`: `DecisionCard` decision-card protocol); `sg-v2.8.0` (additive minor on `sg-v2.7.0`: `MessageScroller` virtualized List body); `sg-v2.7.0` (additive minor on `sg-v2.6.0`: `AIChatCommandView` — the second view on the same AI Chat controller); `sg-v2.6.0` (additive minor on `sg-v2.5.0`: `ModelSelector` slots, `renderOption`, controlled open); `sg-v2.5.0` (additive minor on `sg-v2.4.3`: ShortcutInput wrapper — `GlassShortcutInput` + `ShortcutInput` alias, Preview `form` entry, 9 live tests); `sg-v2.4.3` (Preview state honesty round 2 — the catalog state-matrix audit in `gallery.test.tsx`, `Textarea` `filled` first variant, `InlineConfirm` focus readout, real Preview panel Enter probe; demo/test only); `sg-v2.4.2` (IME composition gating — `Composer`/`PromptInput` refuse submit during a composition or its end turn; additive `onCompositionChange`); `sg-v2.4.1` (AI Chat View default attachment thumbnails — `attachmentThumbnailSource` + `Image` thumbnail card with spinner precedence and icon/error fallback); `sg-v2.4.0` (AI Chat View — 36th module `src/sg/views/ai-chat/`, virtualized `List` transcript, seams, Preview entry); `sg-v2.3.2` (AI-elements consumer asks — Suggestion rows/touch layout + per-item testID/description, AttachmentMedia image children, MessageHeader/MessageFooter testID — and the UnifiedShell lazy bar-frame resize fix); `sg-v2.3.1` (AI a11y follow-up — StepGroup/QuestionnaireChoice labels, ModelSelector/ComposerPick roving, `ModelOption.disabled`/`ComposerPickOption.disabled` — and the NativeShell lazy bar-frame appearance-toggle press fix); `sg-v2.3.0` (nsh 0.11.0 runtime pin, `GradientText`/`gradientTextStyle` + `TurnStatus`/`Reasoning` shimmer, native `TitleBar` height snapshot #141, a11y/state-matrix coverage slices); `sg-v2.2.0` (SmallWindow + consumer components: Item/Listbox/Status/PasswordInput/PageHeader, InputGroup inline, MenuSectionHeading); `sg-v2.1.1` (Windows framed Mica window + native captions fix, RingMeter HUD instrument); `sg-v2.1.0` (Windows frameless caption buttons, HUD primitives + #123 follow-up, overlay children reactivity, disabled states, Combobox parity, SmallWindow design); `sg-v2.0.0` (breaking shell unification — shared core, unified props, decision matrix; edge-ramp clipping; scroll gutter); `sg-v1.11.1` (i18n scanner edge hardening, demo IconButton replacements, Kit evidence + docs fixes); `sg-v1.11.0` (i18n scanner hardening + PageStack outgoing clone scroll anchor + Command onCancel/autoFocus/loading/suffix props); `sg-v1.10.1` (contrast follow-ups #69 + platform/layout follow-ups #14 + #75 NSH-only note); `sg-v1.10.0` added Batch 2 kit wrappers: `Editor`, `RichEditor`, `TextView`; `SplitView`, `DockArea`, `NavStack`/`NavPage`, `TitleBar`, Accordion parts, `Menu`; plus review follow-ups for `Input`/`Textarea` host props and DataTable sort indicator); `sg-v1.9.0` added the `NativeShell` Windows 11 Mica path: `windowBackdrop?: "blur" | "window"` + `floatingWindowChrome()`; default `"blur"` and other platforms unchanged); `sg-v1.8.1` was a demo-only patch (Components Preview rail search overlay + progressive edge blur on top of `sg-v1.8.0`); `sg-v1.8.0` (Batch 1 kit families: date/time, color, emoji picker, carousel, DataTable/Tree/Scrollbar, toolbar/menus, AspectRatio/Drawer; added with live Preview entries, INTEGRATION inventory and tests); `sg-v1.7.2` added the sidebar scroll-edge redesign: full-height nav scroll under overlaid brand/search with top padding and a top-anchored sidebarBlur ramp; `sg-v1.7.1` added signal-reactive appearance props on `Badge`/`Dot`/`Button` and supporting kit controls, Badge `info` tone, NativeShell `collapseSidebar` label, Tabs/Card `testID`s, and `monitor`/`arrow-up-right`/`log-out` Lucide names; `sg-v1.7.0` added `AppShell` `contentMode="fullBleed"` + `topBar`/`topBarPlacement` and `PanelTabs` `parts`/`actions`/`status`/rich `tooltip`; `sg-v1.6.0` added `UnifiedShell` — no top bar, sidebar/main, floating native controls migrating between sidebar and main; `sg-v1.5.3`: demo window uses Glass Shell + Floating Canvas; `sg-v1.5.2` added accessible brand/running ink and hardened icon gate + CI data check; `sg-v1.5.1` added `filter`, `eye` and `eye-off` Lucide icon names; `sg-v1.5.0` — Glass Shell opt-in `floatingCanvas` + `floatingPanels`; `LiquidButton`/`LiquidMenu` native glass tiers with Solid Glass fallback and web opt-in; sidebar `sidebarBlur`; on top of `sg-v1.4.0`, Solid Glass AI parity: upstream's own composer, tool steps, ask card, context ring, status glyph, turn status, notices, tag, diff view, panel and questionnaire, with a quantified parity gate; `PanelTabs`/`TileGrid`; NativeShell `contentMode`/`secondaryNav`/`onAppearanceChange`; accessible semantic tone ink; 26 additional Lucide icon names plus the `sg-v1.5.1` patch); `sg-v1.3.2` inlined the brand icon as a data URI for out-of-app-root submodules and added MIT LICENSE; `sg-v1.3.1` added 320px mobile polish and container-query responsive refinements; `sg-v1.3.0` added AI Elements, effects, Preview home, Motion page and kit polish; `sg-v1.2.2` added the
  transparent native root + `behindWindow` sidebar material; `sg-v1.2.1` added the real SVG brand mark through
  `Image` and one brand per screen; `sg-v1.2.0` added the complete kit, motion/concentric helpers, page transition, icon/brand mark, language
  switch and shell labels; `sg-v1.1.1` added the native sidebar material and `sg-v1.1.0` added the two layouts
  (`AppShell`, `NativeShell`). `src/pages/**`, `src/shell/**`, `src/preview/**` and `App.tsx` are demo code and
  are never part of the version.
- **Migration notes for `sg-v2.14.0` (`docs-vitro-icon-standard`, on top of `sg-v2.13.2`, issue #206; docs/assets/gate-only change, no `src/sg/**` product change, no theme/motion/runtime/version change):** adds the Vitro app-icon standard (recommended, SHOULD, not a gate): `docs/ICONS.md` (LOGO-only artwork, macOS squircle continuous-corner Liquid Glass via [Vitro](https://github.com/jhao941/Vitro), `vitro new`/`check`/`fix strokes`/`render`/`export iconset` recipe, `nsh.json` `icon` mapping, boundaries: macOS 27, `verify`/`.car` need Xcode while `render`/`export iconset --icns` do not), the `assets/icon.icon` Vitro/Icon Composer template built from `assets/icon.svg`, `scripts/check-icon.mjs` rule (d) (template folder, valid `icon.json`, group layers reference an SVG asset whose SHA-256 equals `assets/icon.svg`; self-test 54 → 70), the `INTEGRATION.md` §3 "App icon — Vitro standard (recommended)" section, an `AGENTS.md` bullet and a README ×12 link line. The demo's own 1024 PNGs and the icon gate's existing rules are unchanged; OpenSpec `docs-vitro-icon-standard`.
- **Migration notes for `sg-v2.14.0` (`docs-agent-and-library-docs`, on top of `sg-v2.13.2`, issue #206; docs/skill/generator/gate-only change, no `src/sg/**` product change, no theme/motion/runtime/version change):** adds the consumer agent skill `skills/nsh-solid-glass/SKILL.md` + `references/*.md` (getting-started, components, layout-and-theming, liquid-glass, icons, testing, gates, upgrading), the generated `llms.txt` / `llms-full.txt` (bounded 150 KB; `scripts/gen-llms.mjs --check` fails when stale), the docs-site staging (`scripts/publish-pages.sh` copies `llms.txt`, `llms-full.txt`, `skills/`, `docs/` to the gh-pages root before `web-boot.mjs`), the gate `scripts/check-docs-distribution.mjs` (+ CI steps), the new §10, and the `nsh add` audit: no verified `nsh add` recipe on pinned nsh 0.11.1 (the `sg-v*` tag format is not semver, the app manifest `name` "NSH Solid Glass" is not a package name, and `nsh.json` carries no `exports`/`nsh` fields) — the git submodule + local barrel stays the supported route. Consumers get a short "Agent docs" line in all 12 READMEs and the skill/llms pointers. No `SG_VERSION`, `nsh.json`, public export or test change; the 1001 tests in 79 files stay as they are; the contract gate grows by 4 Android docs-guard self-test cases that also scan the skill tree and `llms*.txt` (804 → 808 self-checks). The parallel `docs-vitro-icon-standard` change landed (`docs/ICONS.md`); `node scripts/gen-llms.mjs` links/inlines `docs/ICONS.md` in the regenerated `llms.txt`/`llms-full.txt` (10 570 B / 153 100 B on the merged tree, inside the 153 600-byte bound) and `gen-llms.mjs --check` fails when stale.
- **Migration notes for `sg-v2.14.0` (`feat-sg-edge-fade`, on top of `sg-v2.13.2`, issue #206; additive optional prop + pure recipe/component; no breaking change; default look unchanged; no theme/motion/runtime/version change):** immersive list edges (`edgeFade`, Owner 2026-12-31 request). Additive `edgeFade?: boolean` (default `false`) on `AppShellProps`, `NativeShellProps`, `UnifiedShellProps` and the public `PreviewPanelProps`: when true the scrolling nav/rail viewport wears a vertical `maskImage` fade that melts the list edge into the background — bottom while content continues past the viewport, top once content leaves the top edge, both mid-scroll; a fitting list draws no mask; look unchanged when omitted. Exports from the barrel (`src/sg/progressive-blur.tsx`): pure `edgeFadeMask({ top, bottom })` (percentage-only stops `linear-gradient(to bottom, transparent 0%, black <top>%, black <100-bottom>%, transparent 100%)`, 0 fade omits its transparent stop, 0/0 → `undefined`, clamp 0..100 and top+bottom ≤ 100, non-finite → 0, no `calc()`/lengths) and `edgeFadeMaskFor({ offsetY, contentHeight, viewportHeight, height? })` (derives the mask over `rampMounted`/`rampProgress`: fit/off/unmeasured → none; depth = `sidebarBlurHeight` clamped 8–48 converted to a viewport percentage and capped at 50% per edge; not part of the blur gate), the pure `edgeFadeViewStyle(mask, base?)` helper (the wrapper's style: `maskImage` key only when a mask exists; unit-tested so the wrapper style wiring is testable without a renderer), the `EdgeFade` wrapper component (`state`, `enabled?`, `style?`, `testID?`, `children?`: a `View` around the `Scroll` viewport that builds its style through `edgeFadeViewStyle` and exposes the mask or `"none"` as `accessibilityValue.text`), and the types `EdgeFadeMaskInput`/`EdgeFadeInput`/`EdgeFadeProps`. **Testability boundary (nsh 0.11.1):** live tests pin the recipe/decision (mask value, state, wrapper presence, shell wiring, a11y readout); `maskImage` application on the viewport wrapper is verified by the static contract gate rule (ac) + a source read (and unit-tested via `edgeFadeViewStyle`), because nsh 0.11.1 `app.viewStyle` exposes no `maskImage`. The shells wrap their nav `Scroll` viewport in `EdgeFade` (`sg-shell-rail-edge-fade`/`sg-shell-drawer-edge-fade`, `native-sidebar-edge-fade`/`native-drawer-edge-fade`, `unified-sidebar-edge-fade`) driven by the same `useSidebarBlur` measurement (`edgeFade()`/`edgeState()` bindings; the nav keeps its measurement handlers when `sidebarBlur="off"` and `edgeFade` is true, so the mask still follows the overflow; `useSidebarBlur` resets the measured `offsetY` only on the `measuring()` false→true transition — `const measuring = computed(() => setting() !== "off" || edgeFade()); effect(() => { if (measuring() && untracked(() => offsetY()) !== 0) offsetY.set(0); });` — so an `edgeFade` off→on toggle with blur off (a real remount) starts at the top, while same-while-measuring toggles (blur auto↔always↔off with edgeFade on, auto↔always with edgeFade off, blur off→auto with edgeFade on) keep the mid-scroll offset/ramp/mask; blur back on remount semantics unchanged). `PreviewPanel` wraps its rail `Scroll` in `EdgeFade` (`${prefix()}-rail-edge-fade`) with its `railEdgeFade`/`railEdgeState` (`RAIL_BLUR_HEIGHT` depth). The mask is static per state (no motion tokens) and never uses `backdropFilter`; nsh 0.11.1's source draws `maskImage` on macOS, iOS, Windows, Linux/GTK and the web, Android's encoder includes it (no Android host run here), and GPUI drops it (documented boundary); on web the role-less wrapper's `accessibilityValue` produces nsh's hidden `-value` description node + `aria-describedby` (not focusable/audible; low impact). Demo shells pass `edgeFade`; Preview shell specimens gain an `edge-fade` variant (all three shells), the `ProgressiveBlur` entry gains an `edge-fade` variant with an `EdgeFade` list demo, the `ProgressiveBlur` page gains an `Immersive list edges` section (EdgeFade over a scrolling list + mask readout), and the `PreviewPanel` private showcase passes `edgeFade` on its `edge-fade` variant; en + zh-CN keys (`preview.variant.edgeFade`, `catalog.spec.progressiveBlur.edgeFade*`, `progressiveBlur.edgeFade.*`). Tests: `src/sg/progressive-blur.test.ts` adds 4 pure tests for `edgeFadeMask`/`edgeFadeMaskFor`/`edgeFadeViewStyle`; new `src/sg/edge-fade.fixture.tsx` + `edge-fade.test.tsx` (8 live tests over one app per test: AppShell/NativeShell/UnifiedShell mask follows the measured nav at the top/mid/end/fit, `edgeFade` off no mask, `sidebarBlur="off"` keeps the mask and blur off→auto keeps the mid-scroll mask, edgeFade off→on with blur off resets to the top, edgeFade on + blur auto→always→auto keeps the mid-scroll mask and ramp progress, blur-less Linux still draws it) + `src/sg/preview/preview-edge-fade.fixture.tsx` + one public panel test; 1014 tests / 80 files; contract gate rule (ac) 47 self-test cases (808 → 855 self-checks); docs `AGENTS.md`, `INTEGRATION.md`, `research/platform-matrix-0.10.md`, `src/preview/README.md`; `llms.txt`/`llms-full.txt` regenerated (gen-llms). OpenSpec `feat-sg-edge-fade`.
- **Migration notes for `sg-v2.14.0` — unified shell header: brand in the top bar, `brandMode`, centered page title (`feat-sg-shell-header-brand`, issue #206; additive prop + layout change, no breaking API, no theme/motion/runtime/version change):** all three shells now render one header block — left = navigation toggle + brand block, middle = page `title`/`subtitle` centered on wide desktops (left-aligned on narrow/drawer/compact bars), right = `headerMeta`/`headerActions`/captions. The brand leaves the sidebar: AppShell's rail header overlay keeps `sidebarSearch` only (`railHeaderHeight` shrinks to the search row when present; no `sg-brand-mark` in `sg-shell-rail`/`sg-shell-drawer`); NativeShell's sidebar overlay keeps search only, the brand renders in the sidebar `TitleBar` pane (`native-sidebar-brand`) while the sidebar is expanded and in the toolbar (`native-toolbar-brand`) otherwise — `nativeToolbarBrandShown(mode, compactToolbar, drawerOpen)` now returns `mode !== "full"` (the two legacy flags stay accepted but no longer change the answer); UnifiedShell drops the sidebar body `brandRow` (the sidebar body starts with `sidebarSearch` + nav list) and renders the brand in `unified-sidebar-brand` (sidebar control row) or `unified-main-brand` (main bar when the sidebar is hidden). New additive prop `brandMode?: ShellBrandMode` (`"none" | "logo" | "full"`, default `"full"`, resolved via `shellBrandMode(props.brandMode)`; `ShellBrandMode`/`DEFAULT_BRAND_MODE`/`shellBrandMode` exported from the barrel) on `AppShell`, `NativeShell` and `UnifiedShell`: `"none"` draws no brand mark/name/subtitle (only functional controls remain), `"logo"` the mark only, `"full"` mark + name + subtitle; narrow bars shrink `"full"` to the mark only (AppShell keys this on `narrowBar` — width below the compact-rail breakpoint or a compact size class — so a deliberately collapsed rail at a wide window keeps the full block, matching NativeShell/UnifiedShell; `brandCompact` NativeShell; `compact={() => narrow()}` UnifiedShell). **Sidebar-pane brand fitting:** on a real host the native `nsh/base` `TitleBar` adds automatic horizontal padding equal to the overlap with the system window controls (`title_bar_insets`: `max(area.left - left, 0)`), so at the window's left edge the 192 pt NativeShell sidebar pane / 240 pt UnifiedShell sidebar pane loses `titleBar().left` (≈77 pt on macOS 27.2 traffic lights; read reactively through `titleLeft()` because the runtime memo settles after mount); `shellSidebarBrandForm` (`src/sg/window.ts`, pure, unit-tested for left 77 vs 0 and slot on/off) shrinks the full brand block to the mark only when the leftover room after the inset, the toggle, the pane's padding/gaps and any `sidebarHeader` slot cannot hold it (a `sidebarHeader` slot also makes the 192 pt NativeShell pane mark-only; a `none` brand stays empty and a `logo` stays mark-only). Default rendering (`brandMode` omitted) keeps the full brand block on a wide bar when the room allows; the previous "brand inside the rail/sidebar" placement is gone — consumers relying on the rail/drawer brand text must read `brandMode` instead. Existing slots (`topBar`, `topBarPlacement` `"center"`/`"replaceTitle"`, `toolbarLeading`, `sidebarHeader`, `sidebarSearch`, `headerMeta`, `headerActions`, `languageControl`, `railFooter`, `floatingPanels`, `statusLeft/Right`), split `TitleBar` panes, captions, `barHeightInitial` and the lazy `barFrame` styles are unchanged. Preview shell entries gain `brand-logo` / `brand-none` variants (en + zh-CN `preview.variant.brandLogo` / `brandNone`); new `src/sg/shell-brand.fixture.tsx` + `shell-brand.test.tsx` (44 tests, including long-brand-name ellipsis checks inside the sidebar panes for left 0/77 with and without a slot), contract gate rule (ad) 64 probes + 68 self-test cases (855 → 923 self-checks on the merged tree); 1062 tests in 81 files. The 12 README screenshots were recaptured 2026-12-31 on `sg-v2.14.0` / nsh 0.11.1 (see §5). Limits: headless `platform: "macos"`/`"windows"` plus one real-host macOS probe (1280×600 / 1280×900 / 1600×900 windows, 75 pt slot: mark 114..138, slot wrap 144..182 inside the 115 pt pane, slot content clipped; the fitting/shrink fixes verified there, not committed as a CI test because `--target macos` rejects `modules`); screenshots recaptured 2026-12-31 on `sg-v2.14.0`; `SG_VERSION`/tag is `sg-v2.14.0`.
- **Migration notes for `sg-v2.14.0` — Liquid Glass tuned the nsh#9376 way (`feat-sg-liquid-glass-9376`, issue #206; Owner 2026-12-31 "彻底践行"; look change inside the native Liquid Glass tiers only — no breaking public prop change, no theme JSON change, no motion/runtime/version change; shipped in `sg-v2.14.0`):** `src/sg/kit/liquid.tsx` now follows the guide's rules: the colour is the tint (`backgroundColor: "transparent"`, `borderWidth: 0`, calibrated `glassTintColor` from `LIQUID_TINT_TABLE`: menu 0.34 white / 0.42 dark surface, composer 0.32 / 0.58 (0.50 / 0.64 typing), quiet button 0.56 / 0.08, coloured tone 0.20 / 0.26, coloured pill 0.78 / 0.72, main action black/white 0.88; tint cap 0.8, main-action cap 0.9); its own edge (one 0.5 px hairline + one `0 6px 20px` soft shadow, 0.10 light / 0.42 dark, the light line an `inset` in dark); `regular` under text (clear stays an explicit opt-in); `"regular interactive"` on the pressable view only while enabled (disabled is plain `regular`); the web blur tier keeps `backdropFilter` + a ≤0.8 fill + the same edge; the Solid Glass fallback tier is unchanged. Exported additions: `liquidTintFor`, `liquidEdgeShadow`, `LIQUID_TINT_TABLE`, `LIQUID_GLASS_TINT_MAX`, `LIQUID_GLASS_TINT_MAIN_MAX`, `LiquidTintSurface`, and the pure `liquidButtonControl` recipe (LiquidButton's disabled/interactive/selected/tint seam); `liquidGlassEffect` gains the optional `disabled` flag and `liquidTint`/`liquidControl`/`liquidPopover` the optional `dark` override. **Helper semantic change (external callers):** `liquidTint(tone, tint?, dark?)` previously returned a Solid Glass token (`token("glass-control")` / `color-mix(primary 82%)` / `color-mix(destructive 24%)`); it now returns the calibrated native `glassTintColor` (`rgba(255, 255, 255, 0.56)` light / `0.08` dark for `glass`, black/white `0.88` for `primary`, the `token("destructive")` tint at 0.20/0.26 for `destructive`; the optional `dark` third argument defaults to the live scheme). The Solid Glass token tint for fallback/blur tiers moved to the private `liquidTintFallback(tone, tint)` / `liquidBlurTint(tone, tint)`, so SG's own fallback looks are unchanged; a consumer calling `liquidTint()` directly for a Solid Glass fill should use `token("glass-control")` or pass `tint`. Owner decision: SG is one neutral black-and-white light/dark theme with no custom accent themes, so the guide's literal white/black/dark-surface tints are allowed in `liquid.tsx`; ink/fallbacks/rings stay token-driven and no literal hex remains (the contrast gate's liquid literal-hex scan is comment-aware, so a doc comment mentioning `nsh#9376` passes). Documented exception: the AppShell floating canvas / NativeShell / SmallWindow keep macOS `backdrop: "sidebar"` behindWindow as the "window that must show the desktop" case (nsh#9376: no glass as large as the window or a pane; ~55 vs ~115 fps on a 120 Hz M3 MacBook; cost unmeasured here). The Liquid Glass controls carry the guide's own edge on interactive buttons too (the guide's "never smother interactive glass" rule bans an app-heavy shadow, solid border, opaque fill or glass-on-glass stack — `liquidEdgeShadow` is the material's own edge, not an extra one). Tests: `liquid.test.tsx` gains recipe assertions (light/dark tints, tint caps, edge light/dark incl. the inset light line, disabled plain `regular`, the table, `liquidButtonControl` wiring) and two live macOS 27 runs (dark default fixture; a `setColorScheme("light")` fixture for the light scheme — the opener ignores colorScheme); `check-kit-contracts.mjs` rule (ae) (see below, 32 probes + 27 self-test cases, 923 → 950 self-checks); `check-contrast.mjs` liquid rows measure the ink on each calibrated tint plus a source-table cross-check (85 → 97 self-tests); tests 1062 → 1070 in 81 files. Limits: headless verification only (a headless test does not draw the Glass material; the guide's "look at the glass" check on a real macOS 26/27 host is still required); no screenshot recapture in this change; shipped in `sg-v2.14.0`.
- **Migration notes for `sg-v2.13.2` (`fix-test-practice-alias-blind-spot`, on top of `sg-v2.13.1`, issue #203; gate/docs/test-only change, no `src/sg/**` product change, no theme/motion/runtime/version change):** `scripts/check-test-practice.mjs` follows simple `test`/`it` aliases — direct bindings (`const t = test`, `const skipTest = test.skip`), `?:` ternaries (`const pixelTest = target.idiom === "terminal" ? test.skip : test;`), logical fallbacks (`cond && test.skip || test`), multi-declarator (`const n = 1, pixelTest = test;`), type-annotated (`const pixelTest: typeof test = …`) and named import aliases from `nsh/test` (`import { test as t } from "nsh/test"`) — so calls through a test alias (with optional `.skip`/`.only`/`.todo`) are scanned as test calls; a multi-open callback behind an alias now fails `[multi-open]` and an aliased test inside a loop fails `[loop-open]`. `describe` bindings (`const nativeSuite = target.macos ? describe : describe.skip;`) need no alias (literal `test(...)` inside a describe body is scanned as usual); an arrow inside the ternary condition or a semicolon-less declaration does not drop the alias; bindings are scoped (a nested `const`/`let`/`var`/destructuring/parameter/`function` shadows only inside its own block/function body; two same-name aliases are both followed; `var` hoisting and use-before-declaration are not modelled). A member binding (`const foo = obj.test`), a reassigned binding, a namespace member call (`T.test`), a computed member (`obj["test"]`) and `test.each` are not followed (documented boundaries), and `--self-test` grows 31 → 75 checks (aliased test with two opens fails `[multi-open]`; type-annotated, semicolon-less, multi-declarator, arrow-in-condition, annotated-no-init and import-alias cases; default-parameter/arrow-default/nested-default/same-name-alias cases fail; single-param arrow, destructured, rest/optional parameter shadows and function-local-alias-not-leaking pass; for-loop counter/destructured/for-in/for-await loop-header shadows and uninitialized `let`/`var` shadows; shadowed import alias/parameter and `test.each` binding are not test calls; non-test member binding is not an alias). Read-only dry-run on a consumer app's `web` root (172 files): 7 alias-bearing files with 8 declarations (`pixelTest` ×4, `rendererVisibleTest` ×1, `nativeSuite` ×2, `webFallbackSuite` ×1), 8 test-alias call sites scanned (plus 3 `describe`-alias calls that need no tracking), the same 9 pre-existing hits and no new ones. Gate/docs/test-only: no `src/sg/**`, theme, motion, runtime or version change; frozen historical counts (the `sg-v2.13.1` pin lines and the `feat-sg-testing-best-practice` migration note below keep their 31-check count) stay verbatim; OpenSpec `fix-test-practice-alias-blind-spot`.
- **Migration notes for `sg-v2.13.2` (`fix-test-practice-alias-blind-spot`, on top of `sg-v2.13.1`, issue #203; gate/docs/test-only change, no `src/sg/**` product change, no theme/motion/runtime/version change):** `scripts/check-test-practice.mjs` follows simple `test`/`it` aliases — direct bindings (`const t = test`, `const skipTest = test.skip`), `?:` ternaries (`const pixelTest = target.idiom === "terminal" ? test.skip : test;`), logical fallbacks (`cond && test.skip || test`), multi-declarator (`const n = 1, pixelTest = test;`), type-annotated (`const pixelTest: typeof test = …`) and named import aliases from `nsh/test` (`import { test as t } from "nsh/test"`) — so calls through a test alias (with optional `.skip`/`.only`/`.todo`) are scanned as test calls; a multi-open callback behind an alias now fails `[multi-open]` and an aliased test inside a loop fails `[loop-open]`. `describe` bindings (`const nativeSuite = target.macos ? describe : describe.skip;`) need no alias (literal `test(...)` inside a describe body is scanned as usual); an arrow inside the ternary condition or a semicolon-less declaration does not drop the alias; bindings are scoped (a nested `const`/`let`/`var`/destructuring/parameter/`function` shadows only inside its own block/function body; two same-name aliases are both followed; `var` hoisting and use-before-declaration are not modelled). A member binding (`const foo = obj.test`), a reassigned binding, a namespace member call (`T.test`), a computed member (`obj["test"]`) and `test.each` are not followed (documented boundaries), and `--self-test` grows 31 → 75 checks (aliased test with two opens fails `[multi-open]`; type-annotated, semicolon-less, multi-declarator, arrow-in-condition, annotated-no-init and import-alias cases; default-parameter/arrow-default/nested-default/same-name-alias cases fail; single-param arrow, destructured, rest/optional parameter shadows and function-local-alias-not-leaking pass; for-loop counter/destructured/for-in/for-await loop-header shadows and uninitialized `let`/`var` shadows; shadowed import alias/parameter and `test.each` binding are not test calls; non-test member binding is not an alias). Read-only dry-run on a consumer app's `web` root (172 files): 7 alias-bearing files with 8 declarations (`pixelTest` ×4, `rendererVisibleTest` ×1, `nativeSuite` ×2, `webFallbackSuite` ×1), 8 test-alias call sites scanned (plus 3 `describe`-alias calls that need no tracking), the same 9 pre-existing hits and no new ones. Gate/docs/test-only: no `src/sg/**`, theme, motion, runtime or version change; frozen historical counts (the `sg-v2.13.1` pin lines and the `feat-sg-testing-best-practice` migration note below keep their 31-check count) stay verbatim; OpenSpec `fix-test-practice-alias-blind-spot`.
- **Migration notes for `sg-v2.13.0` (`fix-native-windows-left-rail`, on top of `sg-v2.12.0`, Owner 2026-12-29 (issue #198); behavioural change in `NativeShell` on Windows, no theme/motion/runtime/version change, no public prop change):** `NativeShell` no longer hard-codes `platform.os === "windows"` to a `"horizontal"` top strip (`native-nav-strip` and the `"horizontal"` `ShellMode` member are removed). Windows desktop windows now use the same left sidebar modes as macOS — `full` (pinned), `collapsed` (rail hidden, 31 pt toggle in the toolbar) and `drawer` below 760 pt or a compact size class — and the phone layout keeps the bottom bar. Windows chrome is unchanged: the split two-pane `TitleBar` (sidebar band + toolbar band), the frameless `WindowCaptionControls` at the toolbar's right end (138 pt reserve), the framed Mica path (`windowBackdrop="window"`, `floatingWindowChrome()` wash on the sidebar, its band, the toolbar band and the floating chrome), and `chromeWindowsBlur(mica())`. **Public TS type narrowing:** `nativeToolbarBrandShown`'s first parameter union narrows from `"full" | "collapsed" | "drawer" | "mobile" | "horizontal"` to `"full" | "collapsed" | "drawer" | "mobile"` (consumers switching exhaustively on the old 5-member union must drop the `"horizontal"` branch; the helper was always exported from the barrel). Tests updated: `native-shell.test.tsx` (Windows left sidebar + collapse/expand + narrow drawer + Mica sidebar wash), `intent.test.tsx` (Windows sidebar hover/Tab focus), `window.test.ts`, `native-shell-mica.fixture.tsx`; contract gate rule (ab) 8 probes + 4 self-test cases (800 → 804 self-checks); 735 tests / 79 files. Limits: headless Windows simulation only — no real Windows host run in this change.
- **Migration notes for `sg-v2.13.0` (`refactor-navpage-back`, on top of `sg-v2.12.0`, issue #194; additive docs/test/gate change with one behaviour alignment in the three shells, no breaking public API change — `onBack?: () => boolean` stays — no theme/motion/runtime/version change):** the three shells (`AppShell`, `NativeShell`, `UnifiedShell`) now register their `nsh/mobile` `BackHandler.on("press")` listener in an `effect` only while the shell may take the press — its own overlay (AppShell/NativeShell drawer, UnifiedShell overlay sidebar) is open OR `onBack` is provided — and return before registering when neither applies, per `https://nsh.dev/docs/navigation/` ("register only while it may take the press", so Android's predictive-back preview and nsh's default back are untouched when neither applies). While the overlay is open the listener closes it (UnifiedShell also reports `onCollapsedChange(true)`) and returns `true` without calling `onBack`; otherwise it still returns `props.onBack?.() === true` so `false` falls through on pinned nsh 0.11.1 (the 0.12.0 regression `longbridge/nsh#9242`, where a listener returning false suppresses the stack pop, is tracked upstream). Behavioural consumers see: an app with no `onBack` and a closed drawer now lets a back press reach nsh's default back (top `NavStack` pop, else app exit) with no shell listener; passthrough `onBack` contract unchanged. `onBack` is documented as app-level routing for flat in-shell routing; page-level interception belongs to the kit `NavPage`'s official back contract, now stated in its doc comment (`popOnBack` reactive boolean prop default true, `onBackPress`, `onDismiss`, `popOnSwipe`; desktop/web `header` is app-drawn with a back control calling `state.pop()`; iOS/Android draw the system header back button `headerBackVisible`/`headerBackTitle`). The Preview `NavStack` specimen drops its hand-rolled external "Back" button: its `NavPage` `header` is a Solid Glass page header row with a `chevron-left` back control (`testID` `preview-navstack-back`, shown while `state.routes().length > 1`, calling `state.pop()`), `popOnBack={!guarded()}` driven by a `Guard leaving` toggle, `onBackPress` press/blocked readouts, `onDismiss` dismiss count and an explicit `Discard and go back` action (`preview-navstack-discard`), with en/zh-CN `catalog.spec.navStack.*` keys (`guard`, `guardOn`, `guardOff`, `discard`, `presses`, `blocked`, `dismisses`). Tests: new `src/sg/kit/navpage-back.fixture.tsx` + `navpage-back.test.tsx` (2 live tests on macOS and android: default pop + `onBackPress` + `onDismiss`; `popOnBack={false}` keeps the route and reports without dismiss; desktop header back pops through `state.pop()`; unguarded back pops), one panel test for the specimen, existing `intent.test.tsx` shell back-routing tests kept (the `plain` no-`onBack` case already proves the nested `NavStack` pops); 734 tests / 79 files; contract gate rule (x) conditional-registration/NavPage-doc/Preview-specimen probes + 18 self-test cases (782 → 800 self-checks). OpenSpec `refactor-navpage-back`.
- **Migration notes for `sg-v2.13.1` (`feat-sg-testing-best-practice`, patch on top of `sg-v2.13.0`, issue #196; test/docs/gate-only change, no `src/sg/**` product change, no theme/motion/runtime/version change):** the repository adopts the upstream `longbridge/nsh#9240` "one app per test" practice — every `test(...)`/`it(...)` callback calls `open(` at most once, matrices declare `for (...) test(...)` cases, no `open(` in `beforeAll`/`afterAll`, `beforeEach` may open once — and a new gate `scripts/check-test-practice.mjs` (+ `--self-test` 31 checks; `--root <consumer-root>` consumer mode with the same skip list as `lint-solid-glass.mjs` plus auto-skip of a pinned sg public-layer copy holding `src/sg/version.ts`; exit 0/1/2) enforces it in CI; the suite was refactored on top of `sg-v2.13.0` (base `fd32d9d`: 78 files / 731 tests / 71 multi-open tests with 229 `open(` calls / 6 loop-open sites / 77 gate problems; merged tree: 1001 tests / 79 files, contract gate 804 self-checks, i18n 3987 keys; the sibling `refactor-navpage-back` tests are split one app per test too). `research/testing-practice.md` carries the #9240 summary, measurements, runner facts and boundaries; `INTEGRATION.md` has the consumer Testing section. OpenSpec `feat-sg-testing-best-practice`.
- **Migration notes for `sg-v2.12.0` (`fix-sg-preview-bay-scroll-and-scoped-dialog`, on top of `sg-v2.11.0`, issue #189; additive optional prop and behaviour fix, no breaking change, and no default look change: the wide rail keeps its natural height, and the specimen bay's minimum/maximum well and the short-list layout are unchanged outside tall/short hosts; no theme/motion/runtime/version change):** `PreviewPanel`'s specimen bay is now a bounded scroll: `BAY_MIN_HEIGHT = 170` / `BAY_MAX_HEIGHT = 420`; the `well()` View clamps `minHeight: BAY_MIN_HEIGHT` (a short host never collapses the well) and caps `maxHeight: BAY_MAX_HEIGHT` with `overflow: "hidden"`, an inner `Scroll` (`testID` `${testID}-bay-scroll`) carries `contentStyle={{ minHeight: 170, padding: 24, alignItems: "center", justifyContent: "center" }}`, and the root/mid row/right column form a bounded flex chain (`flexGrow: 1, flexShrink: 1, minHeight: 0`) with the wide rail capped at `RAIL_MAX_HEIGHT = 540` inside it (no `alignSelf: stretch`, so short lists keep their previous height). The old bay wrapper's `minHeight: 220` floor is gone: a constrained host now clips a tall specimen inside the scroll bay (the well floors at 170 pt) instead of growing the pane, which shifts the bay/dead-band floor by ~14 pt (220 pt wrapper vs 18 pt top + 170 pt bay + 18 pt bottom = 206 pt), visible only when the host is shorter than the bay's natural height. A short specimen keeps its 170 pt minimum well; a tall host page/composite (consumer report: `BoardPage` 764 pt, `Conversation` 548 pt, `SettingsScreen` 376 pt in a 475 pt panel) now scrolls inside the bay instead of being clipped. `Dialog`, `ConfirmDialog`/`AlertDialog` and `Sheet` gain the additive optional `layer?: DialogLayer` (`"window" | "container"`, default `"window"`; `DialogLayer` exported from the barrel): `"window"` is the previous native `nsh/base` `Dialog` layer; `"container"` renders `ScopedDialog`/`ScopedSheet` (same pane/backdrop/role/name/description/close/testIDs) as an absolute layer filling the nearest positioned ancestor, focus on the header Close (ConfirmDialog then moves it to footer Cancel), Escape via `keymap`, backdrop press cancels; the container layer ignores `animation` (no CSS popup motion or native slide). Boundary: nsh 0.11.1 has no scoped modal host/focus-trap/focus-restore for in-tree layers (`crates/nsh-core/src/core/focus.rs` `focus_opened_modals`/`tab_neighbor`, web `scopeFocus` in `crates/nsh-platform-web/web/nsh.js` at v0.11.1 `9b9260c`; JS has no focused-node accessor) — use `layer="container"` in a positioned canvas/card when the host must contain the modal; the upstream scoped-dialog follow-up is tracked on issue #189 (no issue filed in `longbridge/nsh` yet). `Sheet`'s window-layer inset path is unchanged; `ScopedSheet` keeps no desktop title-bar band. Tests 722 / 77 files (5 new live tests: 2 PreviewPanel bay scroll, 3 container-layer overlays + fixture cells); contract gate rule (z) 32 probes + 25 self-test cases (724 → 749 self-checks); OpenSpec `fix-sg-preview-bay-scroll-and-scoped-dialog`.
- **Migration notes for `sg-v2.12.0` (`feat-sg-chart-stat-card`, on top of `sg-v2.11.0`, issue #190; additive new component + helpers, no breaking change, no default change; no theme/motion/runtime/version change):** a new public module `src/sg/kit/stats.tsx` (39th module) adds the traceable statistics card `ChartStatCard` plus the pure helpers `utcDayStartMs`, `utcDayKey`, `usagePointsFromSeries`, `buildUsageSeriesWindow(series, days, now)` and the types `ChartStatCardProps`, `ChartStatCardLabels`, `UsageSeriesBucket`, `UsageSeriesPoint` (all exported from the barrel; helpers allowlisted in `check-kit-coverage.mjs`). Rule: a statistics/KPI card must come with a backend-traceable, bucket-aggregated historical series; `points === undefined` renders nothing (no shell, no zero chart), an all-zero window shows the empty hint instead of a 0% chart, and `buildUsageSeriesWindow` fills omitted days with zero-height points across the contiguous N-day UTC window ending at `now`'s UTC day (oldest first, `deliveryFailed` folded into `failed`, never invented values; returns `undefined` for an undefined series). The card is one `role="button"` press target named `${label}: ${labels().accessibleHint}` with the big tabular value + sub-line and a 40 pt no-axis Canvas mini stacked-bar chart (square `cx.fillRect` bars on `token("success")`/`token("destructive")`); pressing opens a read-only kit `Dialog` (`chart-candlestick` icon, `lg` 640, `maxHeight` 560) with a summary line, the full stacked chart (integer y-axis ticks, straight 1 pt `fillRect` grid lines, `MM-DD` x labels, legend) and a kit `Table` per-day detail (Date/Total/Delivered/Failed/Segments). Copy is prop-driven (`ChartStatCardLabels`, English defaults; `ChartStatCard` itself has no `nsh/i18n` import and no literal hex). `testID` defaults to the prefix `chart-stat-card` with derived `-label`/`-value`/`-sub`/`-mini-chart`/`-empty`/`-detail*` testIDs. `points === undefined` closes an open detail (`effect` resets `open`); malformed input is sanitised once in `count()`/`toPoint()` (negative/non-finite counts clamp to 0; duplicate day buckets merge by summing in the window; `usagePointsFromSeries` keeps order and clamps); `hasData` and `chartScale` share one `pointValue` predicate (`max(total, delivered+failed)`), so a `total:0, delivered:5` bucket is not mistaken for an empty window; the card hover tints over its `pane()` fill (`hoverTint()` gradients) and the detail axis labels build `mutedText()` per read so live light/dark switches relabel them. **Chart deviation (standard rule 6):** `nsh/base/plot` ships in nsh 0.11.1; `ChartStatCard` deliberately keeps the static Canvas primitive (kit precedent `Waveform`/`RingMeter`, deterministic, one `chartScale`, no hover/tooltip/keyboard-row machinery), with `nsh/base/plot` noted as the upstream option to re-evaluate for a no-axis mini + read-only detail mode. Preview `display` entry `ChartStatCard` (covers 5 runtime exports, variants `week`/`sparse`, states `default`/`empty`); catalog 140 entries / 280 components / 39 modules, state matrix 61/99/160. Tests: 731 in 78 files (`src/sg/kit/stats.fixture.tsx` + `stats.test.tsx` 8 tests, `panel.test.tsx` +1); contract gate rule (aa) 46 probes + 33 self-test cases (724 → 757 self-checks). Limits: chart geometry is Canvas-drawn (headless `app.layout`/`app.viewStyle` prove the 40 pt box, the canvas node and the accessible image label, not individual bars; `nsh test` headless does not rasterize Canvas); no new theme/motion token; no screenshot recapture.
- **Migration notes for `sg-v2.11.0` (`fix-sg-collapsible-bare`, on top of `sg-v2.10.0`; additive optional prop, no breaking change, default look unchanged; no theme/motion/runtime/version change):** `Collapsible` (`src/sg/kit/navigation.tsx`) gains `variant?: "framed" | "bare"` (default `"framed"`; type `CollapsibleVariant` exported from the barrel). `"framed"` keeps the previous one-face card: root `panel()` + padding 6 (`COLLAPSIBLE_FRAME_INSET`) and the trigger row concentric at `concentric(R.card, 6)` = 8 (was a raw 9), row no ring of its own; the icon tile is `concentric(row, 1)` = 7. `"bare"` draws no root panel, padding, ring or rounded corner and the row takes the control radius `R.control` = 11 — use it when the disclosure sits inside a caller `Card` or dialog so only one outer face shows (fixes the nested-frame look reported in an external app issue). All stored props (`open`, `onOpenChange`, `title`, `description`, `icon`, `disabled`, `reveal`, `children`, `accessibilityLabel`, `testID`, `style`), the `role="button"` trigger's expanded/disabled state, the content region and the motion are unchanged. Preview `Collapsible` gains `framed`/`bare` variants (`bare` renders inside a host `Card`; en/zh-CN `catalog.variant.framed`/`bare`). Tests: 717 in 77 files (`nav.test.tsx` +1, `panel.test.tsx` +1, `nav.fixture.tsx` bare specimen); contract gate rule (y) 11 probes + 11 self-test cases (713 → 724 self-checks); OpenSpec `fix-sg-collapsible-bare`.
- **Migration notes for `sg-v2.10.0` — Breaking: `rampBaseStyle` removed (was public sg-v2.9.12–v2.9.13) — `fix-sg-progressive-blur-regression`, PR #181, shipped as the minor release `sg-v2.10.0` carrying this explicit breaking removal; no theme, motion, runtime or version change:** the regression fix for `fix-sg-progressive-blur-ramps` (Owner report 2026-12-29: the injected base overlays `preview-rail-blur-base-top`/`-bottom` and the other `*-blur-base-*` Views were unwanted, and the Preview rail looked washed). Removed `rampBaseStyle`, `shell-core` `SidebarBlurBase`, the per-shell `railBlurBase`/`sidebarBlurBase` helpers and every band-base View (`preview-rail-blur-base-*`, `*-sidebar-blur-base-*`, `pb-stage-base`, `pb-edges-base-*`, `layout-blur-base-*`, `preview-blur-base`). The white haze is fixed at the host surface itself: new internal `src/sg/ground.tsx` (`groundedFill(fill, ground)` = opaque `token("background")` ground + one flat gradient layer per fill/ground layer on the same element as the pane's `backdropFilter`; `groundedSurface(fill, blur, ground)` adds `blurStyle(blur)`; `PageGroundProvider`/`pageGround()` carry the floating card's `card` fill behind a page). The PreviewPanel rail `Panel`, the three shell sidebars, the `ProgressiveBlur` page stages, the Layout page panels and the Preview `ProgressiveBlur` specimen ground their own host surfaces; `PagedContent`/`FilledContent` take a `ground` prop passed straight to `PageStack`'s `ground`; `PageStack` wraps **both** the live `renderPage(id)` page and the outgoing clone in `PageGroundProvider` (lazy function child: an eager element created in the component body is evaluated in the parent context and reads `pageGround()` as `[]` — measured), and `AppShell`/`NativeShell`/`UnifiedShell` pass `floating ? [token("card")] : []` (AppShell) or `floating ? [token("card")] : [contentFillFor()]` (NativeShell/UnifiedShell). `buildRows` is unchanged and verified byte-for-byte against `/tmp/magicui-pb.tsx` at N=8/maxBlur 64 (band masks 12.5%, blurs 0.5..64). Tests: 715 tests in 77 files (new MagicUI count-8 reference test replaces the removed `rampBaseStyle` test); `sidebar-blur.test.tsx`/`preview/panel.test.tsx`/`native-shell.test.tsx`/`unified-shell.test.tsx` assert grounded host surfaces (opaque `background` color on the web blur path; no base Views anywhere); contract gate rule (w) rewritten (61 probes + 55 self-test cases → 705 self-checks); OpenSpec `fix-sg-progressive-blur-regression`. **Breaking:** consumers that imported `rampBaseStyle(layers)` from the barrel must replace it with the inline host-grounding recipe on the pane's own style object: `{ backgroundColor: token("background"), backgroundImage: layers.map((layer) => \`linear-gradient(\${layer}, \${layer})\`).join(", "), backdropFilter: BLUR.pane }` (the opaque background first, the pale token layers over it on the same element; `src/sg/ground.tsx`'s `groundedFill`/`groundedSurface` implement it internally and are not exported). With no layers, use `{ backgroundColor: token("background"), backdropFilter: BLUR.pane }`.
- **Migration notes for `sg-v2.10.0` (`fix-sg-small-window-material`, PR #180, on top of `sg-v2.9.13`; public types unchanged; behavioural change in exported helper values and look; no theme, motion, runtime or version change):** `SmallWindow`'s platform material now follows the `AppShell` floating canvas (`FloatingChromeLayer`/`floatingChromeStyle()`): macOS uses `macos={{ backdrop: { material: "sidebar", blending: "behindWindow" } }}` on every version with no app wash, no per-view blur and no Liquid Glass `glassEffect`/`glassTintColor` (the `mac26`/`macpre` tier ids stay and return the same recipe), Windows Acrylic uses the per-view host blur `chromeWindowsBlur(false)` with no wash, Mica keeps the shared 40% `floatingWindowChrome()` wash, iOS keeps `backdropMaterial: "regular"` + `BLUR.pane` with no wash, web uses the shared 78% `floatingChrome()` wash + `BLUR.pane`, and the fallback stays opaque (Android at every API level is already `fallback` — nsh#8715, no `android` tier member). Exported helper values change: `smallWindowMaterial()` returns `washAlpha` 0 on native materials (was 0.56/0.66, 0.80, 0.84, 0.80/0.78), 0.4 on Mica (was 0.86), 0.78 on web (was 0.80), 1 on the fallback; `tintAlpha` 0, `glassEffect` `undefined`, `usesGlassEffect` false and `blur`/`blurRadius`/`saturation` only on iOS/web (26/180) — previously `mac26` returned `glassEffect: "regular"`/tints and `macpre`/`windows-acrylic` returned blur values; `smallWindowTint()` stays exported and always returns `undefined`; `smallWindowWash()` returns `transparent` on native materials. The root frame finish `smallWindowFrameSurface()` is inset-only (rim, inner hairline, under-rim) and loses its outer edge/contact/shade/lift layers (the host window owns its shadow; an outer layer sits at the window bounds and macOS re-blurred the masked shadow per move frame). `SmallWindow` gains an additive `windowDrag?: boolean` prop (default `true`, reactive accessor): the root carries `desktop={{ windowDrag: windowDrag() }}` on both top/whole and bottom roots so the whole non-interactive surface drags the window; the Windows caption wrapper is excluded (`desktop={{ windowDrag: false }}`) and an in-app host embedding the layout passes `windowDrag={false}` (the Preview specimen does). Preview `shell` entry `SmallWindow` gains an `Open as a native window` action on desktop hosts (`Window.open` with `smallWindowWindow()`, 420 × 392 top / 372 bottom, id `sg-small-window-preview`; bottom passes `transparent: true` because `Window.open` does not inherit `nsh.json` window options; the native window always shows the login body). Upstream limit: nsh 0.11.1 lacks the late-press drag catch-up fix (#8527, only on an unmerged branch), so a press that arrives while the main thread is busy can still start the drag from the current pointer position.
- **Migration notes for `sg-v2.10.0` (`fix-shell-android-back-fallback`, PR #179, additive on top of `sg-v2.9.13`; no breaking runtime API change, no theme, motion, runtime or version change; intentional visual change on non-native drawers/overlays, web included; public type change: exported `SmallWindowTier` narrows and drops its `"android"` member — consumers annotating or exhaustively switching on `SmallWindowTier` must remove the `android` branch; `smallWindowTier()` returns `"fallback"` for Android at every API level):** all three shells gain `onBack?: () => boolean` — one `BackHandler.on("press")` listener per mounted shell closes the shell's own overlay (drawer / overlay sidebar) and returns true without calling `onBack`; otherwise `onBack` runs with current props and its `=== true` result decides handled vs fall-through to nsh's default back (the top `NavStack` pops, else the app exits). On a non-native backend (`nativeGlass=false`, web, Linux/GTK, Android) a drawer/overlay floating over page content is now ONE opaque readable fill (`nativeSidebarTint(true)` / `sidebarFill(true)`) with no `backdropFilter`, no edge ramps and no ramp base (the duplicate translucent outer layer is dropped on AppShell/NativeShell drawers; AppShell's band testID is `sg-shell-drawer-band`; NativeShell's drawer wrapper shares the opaque fill so its safe-area strips are not raw page content); web/Windows docked sidebars keep the translucent fill + blur + ramps. **Android is blur-less at every API level in nsh 0.11.1** (longbridge/nsh#8715: backdrop blur and `glassEffect` allocate hundreds of MB of native heap on release builds; ~1 GB on a 20-surface page and the app is killed; blur off + opaque tokens is ~36 MB; unfixed on nsh main `73a65255`): `backdropBlurAvailable()` returns false on Android, `src/sg/blur-gate.ts` is the single gate omitting `backdropFilter`/`glassEffect` and compositing opaque token fills for every material recipe (`materials` `pane`/`panel`/`popover`/`floatingSurface`/`floatingChrome`/`control`/`barSurface`/`field`/`primary`/`hudSurface`, kit `ai`/`solid-ai`/`liquid`, shells, `small-window` tier → `fallback`), and `sidebarBlurCapable`/ramps fall back on Android; Android blur returns only after an nsh fix + pin bump. Native macOS/Windows(Mica)/iOS material and glass paths are unchanged. 715 tests / 77 files, contract gate 640 → 676 self-checks (rule (x) 41 probes + 36 self-test cases).
- **Migration notes for `sg-v2.9.12` (SearchField, `feat-sg-search-field`, PR #172, additive minor on top of `sg-v2.9.11`; no breaking change, no default change, no theme/motion/runtime/version change):** a new consumer component `SearchField` (`src/sg/kit/consumer.tsx`, exported from the barrel with `SearchFieldProps` and `SearchFieldLabels`) — the kit `Input` with a leading `search` mark, a conditional clear `IconButton` (`Clear search` default), Escape-to-clear (focused, non-empty, `clearable`), `onSubmit`, `loading` spinner (`Searching` default) + `accessibilityState.busy`, `role="search"` by default (opt-out `role="textbox"`), `size: "sm" | "md"`, controlled/uncontrolled, `labels`, `accessibilityLabel`, `onFocus`/`onBlur`, `testID`, `style`. Preview `form` entry `SearchField` (variants `filled`/`compact`, states default/focus/disabled/loading/empty), `search-field.fixture.tsx` + `search-field.test.tsx` (5 live tests) + one panel test; catalog 139 entries / 279 components / 38 modules, 707 tests / 77 files, state matrix 60/98/158, contract gate 598 self-checks.
- **Migration notes for `sg-v2.10.0` (`feat-sg-github-link`, PR #178, demo-only chrome plus additive `IconName` union member `github` on top of `sg-v2.9.13`; additive public-surface widening, no component/consumer behaviour, theme, motion, runtime or version change):** the demo shells gain a GitHub entry at the top-right of the chrome (`src/shell/GitHubLink.tsx`, `testID="sg-github-link"`, `role="link"`, localized name `t("shell.openGitHub")`, target `https://github.com/jixoai/nsh-solid-glass`, glass 31 pt circle / compact 26 pt, `github` icon). `nsh.json` adds `capabilities.openUrl = { schemes: ["https"] }` so it opens through `openUrl`; narrow widths move it into `AppShell`'s drawer footer, `NativeShellDemo`'s compact toolbar overflow / phone More sheet, and `UnifiedShellDemo`'s overlay sidebar footer. `scripts/gen-lucide.mjs` adds `github` from the pinned legacy `lucide-static@1.0.0` tarball (`--legacy-package`, digest verified) because lucide-static 1.0.1 onward dropped brand glyphs (including 1.61.0); `IconName` gains `github` (additive; no component consumer changes). `App.test.tsx` and `src/sg/Icon.test.tsx` cover it; suite stays 715 tests / 77 files.
- **Migration notes for `sg-v2.9.13` (`fix-sg-search-label-fallback`, PR #174, patch on top of `sg-v2.9.12`, follow-up to PR #172; no API, default, theme, motion or runtime change):** `SearchField` now computes its accessible name with `props.accessibilityLabel?.trim() || props.placeholder?.trim() || "Search"` — an empty-string or whitespace-only `accessibilityLabel`/`placeholder` falls through to `"Search"` instead of leaving the field with an empty accessible name; non-empty labels and placeholders keep the same precedence and are trimmed at their ends (leading/trailing whitespace removed). Suite stays 715 tests / 77 files, contract gate 640 self-checks (rule (v) 12 probes + 12 self-test cases).
- **Migration notes for `sg-v2.9.11` (nsh 0.11.1 runtime pin bump, `nsh-0111-runtime-pin`, PR #170, patch on top of `sg-v2.9.10`; no breaking public API change, no theme/motion/version change):** the current tree pins nsh **0.11.1 (`9b9260c`, the `v0.11.1` tag)** — a fix and performance release for 0.11 that "adds no API and removes none" (the 0.11.1 stubs declare the same 86 `nsh/base` component exports as 0.11.0; only doc comments differ). Current-tree references now name 0.11.1: `.github/workflows/ci.yml` `version: "0.11.1"`, `scripts/check-nsh-release.mjs` (default `0.11.1`, hash `9b9260c`, optional `[pinnedVersion] [pinnedHash]` arguments), `scripts/check-i18n.mjs` allowlist + self-test, README ×12 (`NSH 0.11.1 (\`9b9260c\`)`, `nsh 0.11.1`, `nsh` `0.11.1+`), `AGENTS.md`, `INTEGRATION.md`, runtime chips (`NSH 0.11.1`) in the three shell demos and `src/preview/specimens/shell.tsx`, `App.test.tsx`, current-runtime `locales/**` labels, `src/pages/platform-facts.ts` and the research notes (`liquid-glass.md`, `platform-matrix-0.10.md` — filename kept for links, `reactbits.md`, `solid-glass-ai-parity.md`); `src/sg/**` comments only (`container.ts`, `window.ts`, `kit/liquid.tsx`, `page-transition.tsx`, `small-window.tsx`), no code, prop, style, theme, motion or asset change; `src/sg/version.ts`/`nsh.json` only move the version to 2.9.11 for this release (the change itself touched no version or `index.ts`). Frozen history (migration notes for released versions, archived OpenSpec changes, `feat-sg-ai-chat-view` stage docs, `sg-v2.3.0` recorded limitations, measurements recorded on 0.11.0) keeps its historical pin, and 0.11.0-introduced APIs (`backgroundClip: "text"`, `clipPath`, `fontVariationSettings`, `ShortcutInput`) stay attributed to 0.11.0. Tests/catalog/gates unchanged: 701 tests / 76 files, 138 entries / 278 components / 38 modules, state matrix 59/94/153, contract gate 586 self-checks, ai-parity 114, lazy 49, web-boot 38; verified on the 0.11.1 CLI (`nsh check`, `nsh test .` 701/701 in 76 files, `nsh build`, `nsh package --target web` 60 chunks + `web-boot.mjs`) and PR CI run 52021132533; shared `~/.nsh` stayed on 0.11.0 for other lanes. Limits: headless macOS + web package build only (no real Windows/Linux/iOS/Android host run, no macOS GUI re-capture); `scripts/check-nsh-release.mjs` needs network (direct API 403 here; release metadata read via `gh release view`).
- **Migration notes for `sg-v2.9.10` (Sheet on the native Dialog layer with desktop title-bar inset, `fix-sg-sheet-native-dialog`, issue #167 / #657, patch on top of `sg-v2.9.9`; no breaking public API change, no theme/motion/runtime/version change):** `Sheet` and `Drawer` now render on `nsh/base`'s native `Dialog` layer instead of the in-tree `BaseSheet` popup layer, and every panel that starts at the window's top edge (`fullscreen`, `top`, `left` and `right` — a bottom panel keeps none) clears the desktop title-bar band through the new pure `sheetWindowInset()` helper (`src/sg/window.ts`, exported from the barrel's window module). `SheetProps` is unchanged; controlled `open`/`onOpenChange` and uncontrolled `defaultOpen` keep their meaning, the close control still reports `onOpenChange(false)` and now also closes an uncontrolled sheet, and the pane keeps its popover look, corners, `MOTION` values and header/body/footer. What a consumer may notice: the native `Dialog` owns the layer's order, focus trap and animation (slide for bottom/fullscreen, fade for left/right/top; no CSS `popupMotion()` on the pane) and focuses the header Close first on open (that was already true of the old BaseSheet, as it is of `Dialog`; `ConfirmDialog` since `sg-v2.9.1` focuses its footer Cancel instead), so keyboard Space right after opening dismisses the sheet; on macOS/Windows (real desktop OSes only — web and terminals report `platform.desktop` true with `titleBar()` 0 and get no band), a fullscreen, top, left or right panel pads its top by `20 + max(44, titleBar().height)` so its header no longer sits under the traffic lights/captions (a right panel's Close left the Windows 138 × 44 caption zone; a left panel's icon tile left the macOS traffic-light room); a bottom panel keeps its own bottom edge; off-desktop fullscreen keeps the previous `safeAreaInsets()` (20 pt + safe top) padding. `testID` moved from the old sheet popup to the full-window Dialog layer, and the derived `-panel` (pane), `-body` (pane body) and `-backdrop` (backdrop) testIDs are new: `layout("id:<testID>")` now measures the full window layer — use `<testID>-panel` for the panel box. No consumer call-site change is required. Tests 688 → 700 in 76 files (new `src/sg/kit/sheet-native.fixture.tsx` + 11 live tests, `src/sg/window.test.ts` +1); contract gate 539 → 567 self-checks (rule (t): Sheet native Dialog probes + `sheetWindowInset` probes).
- **Migration notes for `sg-v2.9.10` (BubbleReactions in-flow glass pill row, `fix-sg-bubble-reactions`, on top of `sg-v2.9.9`; behaviour/style-only inside the component — no breaking change, no new prop, no theme, motion, runtime or version change):** `BubbleReactions` (`src/sg/kit/ai.tsx`) is no longer an absolute pill (`position: "absolute"`, `zIndex: 10`, `translateY ±20`, `left/right 12`) overlapping the bubble edge and the following sibling. It lays out in flow inside the `Bubble` column: the bubble's measured height includes the row, and a following sibling (`Sources` on the AI page, `MessageFooter`, a Preview `Bubble` specimen's next bubble/note) starts below it. The row is one flat glass pill — `corners(R.pill)`, `padding: 2`, `width: "fit-content"`, `maxWidth: "100%"`, `flexWrap: "wrap"`, `gap: 4`, `backgroundColor: token("popover")` + `backdropFilter: BLUR.pane`, the flat edge recipe `inset 0 1px 0 glass-rim, inset 0 -1px 0 popover-under, 0 0 0 1px popover-edge, 0 1px 2px glass-contact` (the floating popover drop shade is dropped so nothing clips), `motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow")`. Each reaction button owns its padding (`minHeight: 28`, `paddingHorizontal: 8`, `paddingVertical: 4`, `maxWidth: "100%"`, `minWidth: 0`, `flexShrink: 1`, `gap: 4`, 13 pt / 18 lineHeight label, 13 pt `tabular-nums` `muted-foreground` count); the active vote wears the shared `selected()` pane inside the row's 2 pt inset (no second ring or contact shadow clipping the text); hover, press (`opacity: 0.72`), `focusRing()` and the `"<label>, <count>"` accessible name + `selected` state + `onToggle(id)` stay. The pills wrap inside the clamped pane (`flexWrap: "wrap"` + shrinking buttons) so a long reaction set stays inside it instead of running past it; a pill whose label exceeds the pane can become multi-line (contained, not clipped). API compatibility: `side?: "top" | "bottom"` and `align?: "start" | "end"` stay; `align` pins the row to the column's start/end (omitted follows the `Bubble`), and `side` keeps its meaning in flow without changing alignment — `side="bottom"` (default) after the bubble content; `side="top"` is the upper-edge row: render it as the `Bubble`'s first child and it sits above the bubble content, aligned exactly like a `side="bottom"` row (the `Bubble`'s own alignment unless `align` says otherwise; there is no `side="top"` start default); placed after the content, flow order wins and the row sits below it (it never leaves the flow to overlap the bubble or a sibling). Because the row is in flow, a row wider than the bubble content widens the Bubble column (up to its 80% max width): a short end-aligned bubble (`align="end"`) whose `BubbleContent` had no `align` used to shift its pane to the start (the old `alignSelf: props.align === "end" ? "flex-end" : "flex-start"` defaulted to start); `BubbleContent` now defaults its `align` to the enclosing `Bubble`'s `align` through an internal `BubbleAlignContext` (`const parentAlign = BubbleAlignContext(); const align = () => props.align ?? parentAlign();`), so the pane stays at the bubble's end — consumers with an explicit `align` are unchanged, and a standalone `BubbleContent` outside a `Bubble` still defaults to start (the demo passes explicit `align` on both). Tests: `src/sg/kit/ai.test.tsx`'s reaction test pins with `app.layout` that the row starts at/below the bubble content's bottom, the footer starts at/below the row, the pill is ≥ 28 pt with the 13 pt label and count fitting inside it, the active pill wears `selected()` and the inactive one stays flat, the `side="top"` fixture row sits above the content with its sibling below the bubble, a `side="top"` row without `align` inside an end-aligned bubble ends at the bubble's end (and its `BubbleContent` too), the `align="end"` row ends at the bubble's end, a short end-aligned bubble's `BubbleContent` stays at the end when the reaction row is wider than the content, and a narrow 120 pt pane wraps both pills inside the pane — while the press → `Reactions: 3` / `Helpful, 2` assertions stay; `src/sg/kit/ai.fixture.tsx` adds `testID`s and a `BUBBLE REACTIONS LAYOUT` block; the Preview `Bubble` specimen adds `preview-bubble`/`preview-bubble-content`/`preview-bubble-reactions`/`preview-bubble-follow-up`/`preview-bubble-note` testIDs and `src/preview/panel.test.tsx` pins the specimen's in-flow order (the bubble box's height grows to hold content + row, so the assertion fails on the old overlay; `app.layout` reports pre-transform frames) and press. Parity: `scripts/check-ai-parity.mjs` keeps 114 probes and replaces the old absolute/`paddingHorizontal: 6`/`left/right 12` probes with an in-flow flat-row probe, a string-transform probe and a side-alignment probe (no absolute/array-or-string translate; `padding: 2` fit-content, 28 pt buttons px 8 / py 4, 13 pt label, tabular muted count; `const align = () => props.align` with no side default); `research/solid-glass-ai-parity.md` records the intentional divergence from upstream's absolute overlay (upstream `align: "end"` default + `z-10`; `has-[button]:p-0` keeps buttons inside the pill; upstream's docs ask for a larger row gap, while here a following sibling sits directly after the bubble, so the row stays in flow). Contract gate rule (u): 30 probes + 19 self-test cases (567 → 586 self-checks; rule (t) remains the Sheet native Dialog rule; a reverted absolute/array-or-string translate overlay, side-derived alignment, missing wrap/shrink, nested padding, small button, 14 pt label, non-tabular count, dropped `selected()` pane, dropped label/count name, dropped edge recipe or missing align context fails). Full suite 701 tests in 76 files (700 + 1 new `test(...)` in `src/preview/panel.test.tsx`; files stay 76); catalog/entries unchanged (138 entries / 278 components / 38 modules); no theme/motion/runtime/`SG_VERSION`/`nsh.json` change; frozen historical clauses verbatim.
- **Migration notes for `sg-v2.9.9` (NativeShell Windows-strip and phone-bottom-bar intent tests, `test-sg-intent-paths`, test/docs-only on top of `sg-v2.9.8`; no public API, theme, motion, runtime or version change):** closes the `feat-sg-lazy-page-loading` recorded limit that the live intent test covered the rail/sidebar rows only. `src/sg/intent.fixture.tsx` gains an `NSH_SG_INTENT_MOBILE=1` switch that passes `forceMobile` to `NativeShell` (the existing `NSH_SG_INTENT_SHELL` paths are unchanged), and `src/sg/intent.test.tsx` adds three live headless tests on nsh 0.11.0 (`02c8f4f`): the Windows nav strip (`platform: "windows"`, 1280×900: hover + Tab focus fire `onItemIntent`, pressing navigates), the phone bottom bar at 420×850 on the phone layout forced with `forceMobile` on a desktop engine (`platform: "macos"`, the same `id:native-mobile-nav` rows: hover + Tab focus fire, pressing navigates), and the phone idiom (420×850, `platform` omitted → iOS, the NativeShell phone test setup: pressing a tab navigates and reports no intent). A headless phone has no mouse (`app.hover` rejects: "a phone has no mouse to hover with") and moves no keyboard focus, so the phone idiom's hover/focus cannot be measured; the forced phone layout covers that wiring and the phone-idiom test pins the supported press interaction. Mutation-checked: removing the strip row's or the phone tab's `onMouseEnter`/`onFocusIn` fails the hover/focus tests; removing the phone tab's `onPress` fails the phone-idiom test. Current-tree counts: 688 tests in 75 files (685 + 3 in the existing file; files stay 75; the `sg-v2.9.8` release counts stay 685 / 75). Limits: headless nsh 0.11.0 (physical-host hover/focus and a real phone's pointer/keyboard are not re-captured).
- **Migration notes for `sg-v2.9.8` (lazy page/specimen loading, preload-on-intent, Solid Glass boot spinner, `feat-sg-lazy-page-loading`, additive minor on top of `sg-v2.9.7`; no theme, motion, runtime pin or `SG_VERSION` change):** the public API additions are all optional, additive props — no new component or value export. (1) `onItemIntent?: (id: string) => void` on `AppShell`, `NativeShell` and `UnifiedShell` (fired on `onMouseEnter` and keyboard focus of a nav row — rail/sidebar rows, NativeShell's Windows nav strip and phone tabs; report-only, unchanged when omitted). (2) `onEntryIntent?: (entryId: string) => void` on the public `PreviewPanel` (`src/sg/preview/panel.tsx`; fired on rail row hover/focus, narrow component picker open and selection change; unchanged when omitted). (3) `src/sg/ui.tsx` `Btn` gained optional `onMouseEnter`/`onFocusIn` forwarding (and a `testID` passthrough) to the base `Button`. Demo-only: `src/pages/registry.ts` became `src/pages/registry.tsx` over the shared `src/lazy.tsx`; every page module and the 17 preview specimen groups are reached only through literal relative dynamic `import()` calls (a lazy renderer per page/specimen with the Solid Glass loading pane, the error face + Retry on failure, cached resolve; `preloadPage`, `pageReady`, `warmPageGroup`, `cancelPageWarmup`, `preloadSpecimen`, `preloadSpecimenGroup`, `previewRenderers`, `PREVIEW_RENDERER_GROUPS` are demo exports, not in `src/sg/index.ts`); `src/preview/registry.tsx` keeps `previewRenderers`/`rendererFor` synchronously with one stable function per entry. The demo shells pass `onItemIntent`, `nav.go` preloads, and an idle warm-up preloads the active page group; `ComponentsPreviewPanel` passes `onEntryIntent`. The published web site adds `scripts/web-boot.mjs` (site-level `sg-boot.css` from `theme/solid-glass.json` following the fixed `nsh.json` appearance, `#status` spinner swap, `index.html.br`/`.gz` recompression, CSP-safe, idempotent, with the packaged-runtime browser-host guard: non-empty `browser.<digest>/runtime.js` present in the site — nsh's browser host JS is `~/.nsh/runtime/web/browser`; missing produced the empty digest `e3b0c44298` and a 404 at runtime, now a failed publish) wired into `scripts/publish-pages.sh`, CI and `scripts/check-lazy-loading.mjs`. On `nsh package --target web` the main runtime wasm drops 12.23 MB → 4.77 MB (12 230 872 → 4 764 337 bytes), the app JS 1.70 MB → 0.75 MB (1 740 943 → 747 205 bytes; 60 chunks incl. page/specimen chunks and the `preview` group's `preview.*.js`; measured on this rebased tree); side modules are `onDemand` with `chunkSides`; native targets inline `import()` as before. Tests: `src/pages/lazy.fixture.tsx` + `src/pages/lazy.test.tsx` (8), `src/preview/lazy.test.tsx` + `PreviewLazy.fixture.tsx` (3), `src/sg/intent.fixture.tsx` + `src/sg/intent.test.tsx` (3, headless `platform: "macos"` hover + Tab focus measured in all three shells), `src/sg/preview/preview-intent.fixture.tsx` + one `src/sg/preview/panel.test.tsx` case (`onEntryIntent`), one manifest group-table test (13 in `manifest.test.ts`); full suite 685 tests in 75 files (main's 669 / 72 → 685 / 75). Gates: `scripts/check-lazy-loading.mjs` 49 self-test checks; `scripts/web-boot.mjs --self-test` 38 checks; contract gate 539 self-checks (rule (s) +6 probes +6 self-test cases for `onEntryIntent`; 533 → 539). `SG_VERSION` and `nsh.json` stay `2.9.7` (bump at release).
- **Migration notes for `sg-v1.5.0`:** `floatingCanvas`/`floatingPanels` and `LiquidButton`/`LiquidMenu` are additive; the classic layout structure, fills and testIDs are unchanged when `floatingCanvas` is absent, but the shared dock/phone edge ramps are tightened in this release (`DOCK_RAMP_HEIGHT` 52→16, three layers with ≤2 px blur) so the last visible row stays readable. `sidebarBlur` defaults to `"auto"`, so existing layouts gain progressive edge ramps only when the sidebar content overflows; pass `sidebarBlur="off"` to keep the prior look. Liquid controls fall back to the existing Solid Glass Button/DropdownMenu on unsupported backends; `webGlass` defaults to `"off"`.
- **Migration notes for `sg-v1.5.1`:** additive icon-name patch (`filter`, `eye`, `eye-off`); no component, prop, token, layout or runtime change.
- **Migration notes for `sg-v1.5.2`:** additive contrast patch — brand and running-status text/marks now route through the accessible ink helper (light/dark hue preserved, WCAG AA), and the icon gate checks every asset-import form + CI runs the inline-icon data check; no API or theme change.
- **Migration notes for `sg-v2.7.0` (AI Chat Command View, `feat-sg-ai-chat-command-view`, additive minor on top of `sg-v2.6.0`; no breaking change and no default change):** the second View on the same headless AI Chat controller — `AIChatCommandView` (`src/sg/views/ai-chat/command-view.tsx`, exported from the module index and the barrel beside `AIChatView`) — validates the View convention (controller + context-reading primitives + slot view) with a command/result surface. Public values `AIChatCommandView` and the pure `aiChatCommandSlice` helper (coverage-allowlisted), public types `AIChatCommandViewProps`, `AIChatCommandViewSlots` (`header?`, `leading?`, `trailing?`, `result?`, `empty?`, `footer?`, `error?`, each read through `computed` accessors so they stay reactive after mount) and `AIChatCommandRenderers` (`Omit<AIChatRenderers, "renderModelPicker">`). Controller ownership mirrors `AIChatView`: `controller` or a surrounding `AIChatProvider` (caller owns and releases), `options` (created once in the view; an `effect` cleanup calls `release()` on unmount). The command row is one single-line kit `InputGroup orientation="inline"` + `InputGroupInput` bound to `controller.draft()`/`setDraft` with Enter submit, Send/Stop marks (Stop while `status()` is `streaming` or `awaiting-approval`; Stop calls `controller.stop()`), optional `leading`/`trailing` slot attachments, and the shared `compositionGate()` so a submit or Send press during an IME composition (or the turn it ends) is refused. The result pane is bounded to the latest exchange: `aiChatCommandSlice(messages)` starts at the last `user` message and caps at `COMMAND_RESULT_LIMIT` 4 (newest message only when no user message is in the window); rows render through the shared `AIChatMessageRow`/part primitives in compact density over the kit `MessageScroller`, so tool rows, default-deny approvals (kit `Confirmation` or `renderApproval`), notices, data and attachment parts work as in `AIChatView`. The view never mounts the virtualized `List` and never pages history — the full transcript and history paging remain `AIChatView`'s job. Slots `header`/`leading`/`trailing`/`result`/`empty`/`footer`/`error` (the shared `AIChatErrorSlot` default banner with Retry/Dismiss; `result` replaces the default pane inside the outer `<prefix>-result` surface); renderers `renderMessage`/`renderMessagePart`/`renderToolStep`/`renderApproval`/`renderAttachment`/`renderData`; visible polite `role="status"` line via `aiChatStatusText`; testIDs derive from the view prefix (default `ai-chat-command`): `<prefix>-input-row`, `<prefix>-input`, `<prefix>-send`, `<prefix>-stop`, `<prefix>-error`, `<prefix>-empty`, `<prefix>-result`, `<prefix>-result-pane`, `<prefix>-result-scroller`, `<prefix>-result-scroll`, `<prefix>-result-message-<id>`, `<prefix>-status`, plus the shared row/part testIDs. No i18n import, no literal hex, no new theme or motion token, no preset API (presets wait for a consumer ask); no change to `AIChatView`, the controller, `Theme`, `SG_VERSION` or `nsh.json` (stays `sg-v2.6.0` / nsh `0.11.0`). Preview: `ai` entry `AIChatCommandView` (covers `["AIChatCommandView"]`; variants default/empty/streaming/tools/approval; states default/empty/error — loading/disabled/hover/focus refused with reasons), deterministic scripted transport (deferred 0 ms action cleared + controller released in cleanup), `catalog.entry.AIChatCommandView.*` en/zh-CN copy. Tests: `command-view.fixture.tsx` + `command-view.test.tsx` (7 tests: 6 live + the pure slice unit) and `command-view.ime.fixture.tsx` + `command-view.ime.test.tsx` (1 `app.compose` test); full suite 622 tests in 69 files; contract gate 316 -> 377 self-checks (rule (m), 57 probes + 61 self-test negatives). State matrix 57 multi-state entries / 90 non-default pairs / 147 state cells (the new entry adds one multi-state entry with 2 pairs). Catalog 136 entries / 276 public components in 36 modules.
- **Migration notes for `sg-v2.9.7` (Public PreviewPanel, `feat-sg-preview-panel-public`, additive minor on top of `sg-v2.9.6`; no breaking change, no default change, no theme/motion/runtime/version change):** the Components Preview itself becomes a public component over a host-owned plain-string catalog so a consumer project can run a private showcase without demo imports. New 38th module `src/sg/preview/` (`src/sg/index.ts` exports explicitly): `PreviewPanel` (props `entries`, `renderers`, `categories?`, `labels?`, `testID?` default `"preview"`, `style?: ViewStyle` — every data prop read through accessors, so swapping entries, categories, renderers or labels re-renders; the selection follows a catalog swap and a renderer swap remounts the bay (stable WeakMap renderer identity in the scenario key)), catalog types (`PreviewCatalogEntry`, `PreviewCatalogVariant`, `PreviewCatalogCategory`, `PreviewCatalogGroup`, `PreviewRenderer`, `PreviewRendererProps`, `PreviewPanelLabels`, `PreviewStateId`, `PreviewStateOption`, `PreviewSelection`), `PREVIEW_STATES` (`default｜hover｜focus｜disabled｜loading｜empty｜error`) and `PREVIEW_OTHER_CATEGORY`, `DEFAULT_PREVIEW_PANEL_LABELS` + `resolvePreviewPanelLabels(partial)` (English defaults incl. `otherCategory`; partial override merges field by field; `previewGroupEntries(entries, categories, otherLabel?)` localizes the synthetic group), and the pure helpers `previewResolveEntry`, `previewResolveVariant`, `previewResolveState`, `previewSupportFor`, `previewIsStateSupported`, `previewStateOptions`, `previewExplanationFor`, `previewFilterEntries`, `previewGroupEntries`, `previewParseSelection` (all coverage-allowlisted). The panel keeps the demo's fused layout (250 pt rail with overlaid `GlassField` search + progressive ramps, grouped rows, Variant/State Solid Glass `Select` pickers, remounted specimen bay, metadata card), the `containerQuery` narrow (< 820) and compact (< 520) stacking, the visible no-renderer failure, the unsupported-state explanation (`explanations[state]` or the generic reason), `?entry=&variant=&state=&theme=` deep links (`UrlScheme.url()` + location fallback; late address re-applied unless touched; theme only light/dark via `setColorScheme`) and every testID derived from the `testID` prefix (`-rail`, `-rail-panel`, `-rail-scroll`, `-rail-content`, `-rail-search`, `-search-count`, `-rail-blur-top`, `-rail-blur-bottom`, `-component-picker`, `-variant-picker`, `-state-picker`, `-bay`). No i18n import, no literal hex, no demo imports or demo catalog references in `src/sg/preview/**`. Demo: `src/preview/ComponentsPreviewPanel.tsx` is a thin wrapper passing `demoCatalog(translate)`/`demoCategories(translate)`/`previewRenderers`/translated labels (every `PreviewPanelLabels` field via `t("preview.panel.*")`, `covers` via `catalog.panel.covers`, `otherCategory` via `preview.panel.otherCategory`) into the public panel (language switch relabels in place, pinned by a test); `src/preview/helpers.ts` delegates to the public helpers (one implementation). Preview `shell` entry `PreviewPanel` (`covers: ["PreviewPanel"]`, states `default`/`empty`, variant `mini`) with a private two-entry mini catalog in `src/preview/specimens/preview.tsx` (fictional `RevenueCard`/`RecentActivity`, no demo manifest/registry, no fixed height clip); en/zh-CN copy under `catalog.entry.PreviewPanel.*`, `catalog.spec.preview.*` (every panel label field under `catalog.spec.preview.label.*`, incl. `otherCategory`), `catalog.variant.mini`. Tests: `src/sg/preview/catalog.test.ts` (11 pure, incl. the localized `otherCategory` group) + `preview.fixture.tsx`/`preview-deep-link*.fixture.tsx`/`preview-default.fixture.tsx`/`preview-renderer-swap.fixture.tsx` + `panel.test.tsx` (12 live, incl. renderer-swap bay remount and adding a renderer to a no-renderer entry) + demo panel/gallery count pins updated (59 multi-state / 94 pairs / 153 cells) + a demo relabel test (zh-CN switch relabels the panel); 669 tests in 72 files. Contract gate rule (s) scans every non-test/fixture file under `src/sg/preview/**` recursively at any depth (no fixed list; only `*.test.*`/`*.fixture.*` basenames skipped), rejects `nsh/i18n` in static/side-effect/re-export/`require`/dynamic forms (including `nsh/i18n?raw` and malformed `nsh/../i18n`, non-literal dynamic `import(\`nsh/${name}\`)`), ignores import-looking text in string/template literals and skips regex literals (so `/\/\//` does not mask an import), and rejects `../preview`/`../pages`/`../shell`/`src/**`/external specifiers: 59 probes + 41 self-test cases (39 negatives + 2 positives) (533 self-checks); kit coverage allowlist adds the helpers; contrast rule follows the moved `toneInk("brand")` route; README ×12 / preview README counts updated. Limits: the host owns its entries and renderers; variant `props` is descriptive only; deep links read only the address query; headless verification on nsh 0.11.0.
- **Migration notes for `sg-v2.9.6` (Consumer lint edges, `fix-sg-consumer-lint-edges`, lint/docs-only on top of `sg-v2.9.5`; no public API, theme, motion, runtime or version change):** `scripts/lint-solid-glass.mjs` `standard-select` now skips type-only imports/re-exports (`import type { Select } from "nsh/base"`, `import { type Select, Button } from "nsh/base"`, `export type { Select }`, `export { type Select }`), flags namespace-import member uses (`import * as Base from "nsh/base"` + `Base.Select`/`Base.Combobox`, optional chaining included, `$`-leading namespace names like `$B.Select` included, comments stripped and string/template literal contents blanked before the member scan, reported at the usage line), named/aliased re-exports (`export { Select } from "nsh/base"`, `export { Combobox as Picker } from "nsh/base"`, multiline) and wildcard re-exports (`export * from "nsh/base"`, `export * as NS from "nsh/base"`, one problem each); the ignore comment still opts out the whole file and comments are still stripped. The self-test grows 7 → 28 checks (each edge, aliases, multiline, optional chain, usage line, type-only namespace, `$` namespace, string literal in a namespace-importing file, opt-out on the new edges). Remaining manual-review boundary: namespace aliases bound to the namespace object (`const S = Base; S.Select`), destructuring from a namespace (`const { Select } = Base`), re-exporting the whole namespace binding (`export { Base }`, `export default Base`), computed member access (`Base["Select"]`), non-null assertions (`Base!.Select`), `require("nsh/base")` and dynamic `import("nsh/base")`. Known static-scan limit (pre-existing, unchanged): a `//` inside a string on the same line before an import (e.g. a `"https://…"` URL) is read as a comment and can blind detection for that line. Only the lint script, its self-tests, docs and the OpenSpec change are touched; no `src/sg/**`, theme, motion, runtime pin, tests or version change.
- **Migration notes for `sg-v2.9.5` (Recorded sg-v1.7.0 post-release P3 test gaps, `test-sg-p3-test-gaps`, test/contract/docs-only on top of `sg-v2.9.4`; no public API prop, theme, motion, runtime or version change):** closes four optional P3 follow-ups from the `sg-v1.7.0` post-release P3 follow-ups (kept as historical context, not a contract). `src/sg/kit/effects.tsx` gives `SpotlightCard`'s inner light layer an additive derived testID (`testID={props.testID ? `${props.testID}-light` : undefined}`; absent when the caller passes no `testID`) so the light's opacity can be read headlessly — no prop, look, motion or behaviour change. `src/sg/kit/overlays.test.tsx` extends the existing dialog test to assert the open Dialog panel is centered in the 1280×900 `platform: "macos"` viewport within 0.5 pt on both axes (`app.layout("id:overlay-dialog-panel")`, measured `{x:430, y:349, width:420, height:202}` → center (640, 450); `Dialog` centers through `margin: "auto"`). `src/sg/kit/effects.test.tsx` extends existing tests (no new `test(...)`): `BlurText`'s root layout (`id:blur-text`) is identical at the hidden starting frame, mid-reveal (first unit visible, last hidden), settled and after Replay (`{x:20, y:672, width:720, height:22}`); the Spotlight light layer (`id:spotlight-light`) keeps the static opacity (measured 0.324 = base × strength × amount 1) and leaves `workCounts()` quiet (zero ops/commits/mountItems/layouts deltas on hover and leave) with `reducedMotion: true`; with motion allowed on `platform: "web"`, after the effects settle (`wait(500)` so BlurText's reveal timers finish), hovering an off-centre child (`text:Move the pointer across the card.`) drives pointer-follow frames (measured +98 ops / +45 commits / +45 mountItems over the settled baseline), and leaving (hover `id:count-up`, 600 ms) fades the light to 0; the card's centre is the rest target, so the assertion hovers an off-centre child. `app.viewStyle` does not report `backgroundImage`, so the trace reads the derived light layer's `opacity` and the app's work counts rather than the radial-gradient position. `scripts/check-kit-contracts.mjs` rule (r) adds the `Combobox` trigger probe beside `Select`: the `Combobox` function in `src/sg/kit/base.tsx` must use the Lucide `chevron-down` caret and must not use `arrow-down`, with 3 probes + 2 self-test negatives (490 → 492 self-checks). Tests stay 644 in 70 files; `SG_VERSION` and `nsh.json` stay `sg-v2.9.4` / nsh 0.11.0.
- **Migration notes for `sg-v2.9.4` (Segmented radio semantics, `fix-sg-segmented-radio`, on top of `sg-v2.9.3`; behaviour-only inside the component — no breaking change, no new prop, no theme, motion, runtime or version change):** `Segmented` (`src/sg/kit/navigation.tsx`) now renders `nsh/base` `RadioGroup`/`Radio` instead of `Tabs`, fixing the `sg-v2.3.0` recorded #33 limitation "`Segmented` exposes `tablist`/`tab` roles, not radio" (the frozen `sg-v2.3.0` note below stays verbatim). The named group is `RadioGroup` (`axis="horizontal"`, `accessibilityLabel={props.accessibilityLabel}`, `testID` on the outer wrapper `View`), so screen readers get `role="radiogroup"` with one `role="radio"` per `NavItem` named by its label, `checked` following `props.value === item.id` and `disabled` forwarded from the item; `onChange` reports only `event.checked` through `props.onChange(item.id)`. Keyboard is the base RadioGroup contract (measured headless on nsh 0.11.0 `02c8f4f`): Tab enters the group at the checked segment (else the first enabled one), Left/Right move focus and check the previous/next enabled segment (wrapping around the ends and skipping disabled segments), Space checks the focused segment; a disabled segment refuses presses. The look is unchanged on desktop/web/mobile (TUI draws the base radio marker): the 12 pt glass well (`corners(12)` + `well()`, padding 3, gap 2), the 30 pt segment (`paddingHorizontal` 12, `corners(concentric(12, 3))`, gap 6, 0.45 disabled opacity, `NavIcon` active state, 13 pt label 600/450 foreground/muted-foreground, 11 pt count at 0.85/0.7 opacity, `motion(MOTION.base, MOTION.ease, ...)`) and the clear-glass selected pane (`selected()`) rendered per checked segment — the `Tabs` spring indicator travel is replaced by the per-segment checked pane (the base `Radio` has no indicator travel). `SegmentedProps` (`items`, `value`, `onChange`, `accessibilityLabel?`, `testID?`, `style?`) is unchanged; `Tab`, `Tabs` and `FluidHighlight` are unchanged. Tests: the `overlay-a11y.test.tsx` Segmented section now asserts `radiogroup`/`radio`/`checked`/`disabled`, Right checks Week, Right skips the disabled Month and wraps to Day, Left wraps back to Week, a press checks Day and the disabled Month refuses; `nav.test.tsx` and `panel.test.tsx` follow the radio roles. Full suite 644 tests in 70 files (unchanged — extended existing tests, no new `test(...)`). Contract gate rule (q) adds 18 probes + 8 look needles + 16 self-test negatives (474 → 490 self-checks; a reverted `Tabs`-based `Segmented` fails). `SG_VERSION` and `nsh.json` are unchanged (stay `sg-v2.9.3` / nsh `0.11.0`). Limits: the look is unchanged on desktop/web/mobile, but the selected pane no longer slides between segments; on TUI a base `Radio` prepends its `[●]`/`[ ]` marker before the segment label (TUI is documented-only); the previous Tabs-backed `Segmented` also roved Home/End — the base `RadioGroup` handles Left/Right only (no Home/End); keyboard arrows/Space are the base `RadioGroup`'s own contract; verified headless on nsh 0.11.0 (`platform: "macos"`, `reducedMotion: true`), native host press paths are not re-captured.
- **Migration notes for `sg-v2.9.3` (Submenu keyboard verification, `test-sg-submenu-keyboard`, test/docs-only on top of `sg-v2.9.2`; no public API, theme, motion, runtime or version change):** re-verifies the #33 recorded limitation from `sg-v2.3.0` ("`Submenu` arrow roving does not reach headless default-list rows", still kept verbatim in the `sg-v2.3.0` note below) on the pinned nsh 0.11.0 (`02c8f4f`) runtime and pins the measured keyboard routing in a live test. Headless on `platform: "macos"` with `reducedMotion: true` (`src/sg/kit/overlay-a11y.fixture.tsx`): with `Menu` open, Down roves through the rows to the kit's default glass `Submenu` trigger (`role="menuitem"`, `expanded` false, child rows hidden; arrow Down wraps back to Rename); Right or Space opens the submenu (`expanded` true, child rows shown) and Right again keeps it open; Right leaves focus on the first child so Enter picks `menu:copy` and Down then Enter picks `menu:email`, each closing the menu; Left closes only the submenu (`expanded` false, child rows hidden) while the parent menu stays open; Escape closes the menu. The new sibling test `"Menu and Submenu keyboard: arrows reach the submenu trigger, Right/Space opens, Enter picks a child, Left closes the level, Escape closes the menu"` in `src/sg/kit/overlay-a11y.test.tsx` pins the path through `app.accessibility(...)`, `app.shows(...)` and the fixture's log/state readouts (no style assertions); the existing `Menu, Submenu and MenuSectionHeading` test is unchanged and the file runs 17 tests. Full suite 644 tests in 70 files (643 → 644; the new `test(...)` adds 1 in the existing file); no `src/sg/**` source (other than the test file), `theme/solid-glass.json`, motion, runtime pin or `SG_VERSION` change (stays `sg-v2.9.2` / nsh `0.11.0`). Limits: headless nsh 0.11.0 `platform: "macos"` (same boundary as the rest of the overlay a11y suite; the native macOS host press path is not re-captured); the pointer-open/hover path and the phone sheet presentation are the base `Menu`'s own contract, unchanged.
- **Migration notes for `sg-v2.9.2` (field/OTP cell contrast gate, `fix-sg-field-contrast-gate`, gate/test/docs-only on top of `sg-v2.9.1`; no public API, theme, motion, runtime or version change):** `scripts/check-contrast.mjs` now measures the `field` pane that `GlassField`, `Input`, `Textarea`, `Select`, `OtpInput` cells and `ShortcutInput` sit on. Per scheme and page surface (`background`/`card`/`panel`) it measures `field foreground` (`foreground` over `composite(field, surface)`, 4.5:1), `field muted` (`muted-foreground` over the same pane, 4.5:1), `field focus edge` (`focus-line` over the same pane, 3:1 mark threshold) and `cell foreground` (`foreground` over `composite(card, surface)` — the OTP cell resting on a card, 4.5:1). Measured at `sg-v2.9.1`: light field foreground 17.80 / 18.50 / 18.26, field muted 6.26 / 6.51 / 6.42, field focus edge 3.36 / 3.39 / 3.38; dark field foreground 16.37 / 13.59 / 14.51, field muted 6.89 / 5.72 / 6.11, field focus edge 3.80 / 3.58 / 3.67; cell foreground 17.18 light / 16.09 dark on `background` (17.86 / 14.50 on `card`, 17.63 / 15.02 on `panel`). Self-tests: valid fixture has no `field`/`cell` problem; a darkened light `field` (`oklch(0.2 0 0 / 60%)`, 3.55 / 1.25 over background) fails `field foreground` and `field muted`; a weakened light `focus-line` (`oklch(0.2 0 0 / 20%)`, 1.53) fails `field focus edge`; a too-opaque dark `card` (`oklch(0.9 0.004 265 / 90%)`, 1.59 on background) fails `cell foreground`; `check-contrast.mjs` self-tests go 80 → 85. No `src/sg/**`, `theme/solid-glass.json`, motion, runtime pin or `SG_VERSION` change (stays `sg-v2.9.1` / nsh `0.11.0`); 643 tests / 70 files unchanged.
- **Migration notes for `sg-v2.9.1` (ConfirmDialog initial focus, `fix-sg-confirm-dialog-initial-focus`, additive patch on top of `sg-v2.9.0`; no breaking change, no new prop, no theme/motion/runtime change):** `ConfirmDialog` and its alias `AlertDialog` (`src/sg/kit/overlays.tsx`) now open with the keyboard focus on their footer Cancel action (the safe default-deny choice) instead of the header Close button — this fixes the #33 recorded limitation from `sg-v2.3.0` ("`ConfirmDialog` initial focus is the header Close button", still kept verbatim in the `sg-v2.3.0` note below). `OverlayButton` accepts an optional `ref?: ViewRef | ((node: ViewRef) => void)` forwarded to its base `Button`; `ConfirmDialog` keeps a `cancelRef` on the footer Cancel action and a focus `effect` keyed on the `props.open` transition that schedules one `queueMicrotask` (no timer) to call `cancelRef?.focus()` after the base dialog's own open focus, guarded so it runs once per open and never steals focus on later re-renders; the `focusDone` marker means a re-run while still open reschedules until the move ran and `if (lastOpen && focusDone) return;` never steals focus back once it did; close resets `lastOpen`/`focusDone` and the effect cleanup clears `focusPending`/`focusOpen` so close/unmount cancels a pending move. Escape, the header Close button, the backdrop and Cancel all still report a cancel once; Confirm still confirms; `Dialog`, `Sheet` and the `ConfirmDialog`/`AlertDialog` prop set are unchanged (no new public prop). The `src/sg/kit/overlay-a11y.test.tsx` ConfirmDialog test now pins: open → focus Cancel → Space cancels; reopen → Tab once → Confirm → Space confirms; Escape cancels; reopen → Cancel focused again (per open, not only on mount); the header Close still cancels. `scripts/check-kit-contracts.mjs` rule (p) adds 14 probes + 15 self-test negatives (459 → 474 self-checks); the live test count stays 643 tests in 70 files (the existing test was extended, no new `test(...)`). Limits: the move is desktop/web keyboard behaviour (Tab/Space focus stops); the base dialog owns the focus trap and focus return; verified headless on nsh 0.11.0 `platform: "macos"` as for the rest of the overlay a11y suite (native macOS host press path not re-captured).
- **Migration notes for `sg-v2.9.0` (DecisionCard, `feat-sg-decision-card`, additive minor on top of `sg-v2.8.0`; no breaking change and no default change):** the first-consumer upstream-ask §2 decision-card protocol — a new public component `DecisionCard` (`src/sg/kit/decision.tsx`, exported from the barrel with its public types `DecisionCardStatus`, `DecisionOption`, `DecisionQuestion`, `DecisionAnswer`, `DecisionAnswerRecord`, `DecisionReceipt`, `DecisionCardLabels`, `DecisionCardProps`). `Confirmation`, `AskCard` and the `Questionnaire*` family are unchanged. **The host owns the protocol; the card renders it and reports actions.** Controlled props: `title`, `description?`, `status?: DecisionCardStatus` (`"open" | "answered" | "timeout" | "cancelled"` — `Confirmation`'s `pending/approved/denied` stays its own union), single-question mode `prompt?`/`options?`/`allowFreeText?`/`skipAllowed?` or batch mode `questions?: DecisionQuestion[]` + controlled `answers?: Record<string, DecisionAnswerRecord>` (`{ kind: "option" | "text" | "skip"; optionId?; text?; label? }`; a present record locks that question and shows the answer), `readOnly?` + `readOnlyReason?`, `conflict?`, `submitting?`, `receipt?: DecisionReceipt` (`answerSummary?`/`answeredBy?`/`answeredAt?`/`irreversibleNote?` — only host-supplied fields render; nothing is invented), `canSkip?` (server capability, default true), `activeOptionId?`/`onActiveOptionChange?` (host keyboard cursor highlight + row focus reporting; the card binds no arrow keys; a focused option row that unmounts on settle/readOnly/question lock emits `onActiveOptionChange(null, questionId)` so a host cursor cannot stay stale), `deadline?: number` (epoch ms), `paused?`, `pausedAt?`, `adjusting?`, `canAdjust?`, `onAdjustDeadline?(mode: "pause" | "resume")`, `onExpire?`, `deadlineLabel?`, `deadlineControl?`, `pauseOnTyping?`, `sensitive?`, `onSelectOption?(optionId, questionId)`, `onSubmit?(answer: DecisionAnswer)`, `onSkip?(questionId)`, `onSensitiveRevealChange?(revealed, questionId)`, `labels?`, `accessibilityLabel?`, `testID?`, `style?`. **Timer model:** one `Date.now()`-based 100 ms clock drives the `-time-left` badge (`role="timer"`) and the remaining count; `paused` freezes the remaining time (`pausedAt` gives `deadline - pausedAt`, else the last observed remaining) and resume continues from the frozen time; reduced motion still counts; `readOnly` stops the clock (no tick, no `onExpire`) and hides the countdown and paused badges; the timer is cleaned up on unmount; `onExpire` fires once per deadline when the countdown reaches zero (the host moves `status` to `"timeout"`). **Typing-pause lifecycle (`pauseOnTyping` + `onAdjustDeadline` + `canAdjust !== false`):** the first free-text input change requests `"pause"` once per typing session (a manual pause or an already-paused protocol is not re-requested); blur, app background (`lifecycle() === "background"`), submitting the draft, skipping, and unmounting an open card that still owns the pause request `"resume"` through `onAdjustDeadline`; a request while `adjusting` is true is deferred and retried when the in-flight write settles (a deferred pause that never went out is cancelled, not followed by a resume); once the protocol settles (`status` leaves `"open"` or the card becomes `readOnly`) the pause is forgotten with no resume write, and unmounting a settled card calls nothing; an unmount resume is sent immediately even if a pause write is still in flight (`adjusting` is not awaited — nothing can retry after unmount), so the host must treat pause/resume writes as idempotent and ordered. **Options + input:** option rows are 56 pt `role="button"` action rows (`minHeight: 56`, `corners(concentric(R.floating, 6))`) with optional description, a `Recommended` badge on `recommended`, and `disabled` refusal; single-question free text uses the kit `Input`; `sensitive` masks it with an eye/eye-off reveal toggle (`-sensitive-toggle`, labels `showSensitive`/`hideSensitive`) and a hint line; drafts and reveal state clear when the card settles. Batch questions lock independently (`-question-<id>`, `-answer-<id>` with a tag, `-option-<questionId>-<optionId>`, `-input-<id>`, `-submit-<id>`, `-skip-<id>`), the header shows `-remaining` (`N remaining`, counted from unanswered questions), and skip is gated on `skipAllowed` AND `canSkip` AND an `onSkip` handler. **Accessibility / default deny:** the root is a labelled `role="group"` (never an `alertdialog`); no keymap binding is installed (no global Enter/Return/Space approve), no option is auto-focused or auto-selected; the conflict block is the only `role="alert"`; status/submitting/paused/remaining badges are labelled; the receipt is a labelled group. **testIDs** derive from `testID` (default `decision-card`): `-title`, `-description`, `-prompt`, `-option-<id>`/`-option-<questionId>-<optionId>` (+ `-recommended`, `-cursor`), `-input`, `-sensitive-toggle`, `-sensitive-hint`, `-submit`, `-skip`, `-question-<id>`, `-answer-<id>` (+ `-tag`), `-time-left`, `-paused`, `-remaining`, `-status`, `-submitting`, `-pause`, `-resume`, `-readonly`, `-readonly-reason`, `-conflict`, `-receipt` (+ `-answer`, `-by`, `-at`, `-irreversible`). Copy is prop-driven (`DecisionCardLabels`, English defaults); no i18n import, no literal hex, no new theme or motion token; `SG_VERSION` and `nsh.json` stay `sg-v2.8.0` / nsh `0.11.0`. Preview: `ai` entry `DecisionCard` (covers `["DecisionCard"]`; variants default/sensitive/deadline/batch; states `default`/`disabled`/`loading`/`error` mapped onto the real protocol faces — `readOnly` with a reason, `submitting`, inline `conflict`; hover/focus refused) with `catalog.entry.DecisionCard.*`, `catalog.spec.ai.decision*` and `catalog.variant.time` en/zh-CN copy. Tests: `src/sg/kit/decision-card.fixture.tsx` + `src/sg/kit/decision-card.test.tsx` (20 live tests: option press + receipt, sensitive free text reveal/submit/skip, settle draft clear, deadline countdown/pause/resume/expire-once, reduced-motion countdown, typing-pause retry while adjusting, background + unmount resume vs settled no-call, manual pause/resume, batch locks + remaining + skip gating, canSkip=false, readOnly/conflict/submitting, receipt subsets + timeout/cancelled, cursor highlight + no Enter approve, a11y roles, readOnly stops the countdown (no tick, no `onExpire`), allowFreeText=false renders no input, `onActiveOptionChange` focus entry/exit and settle clear for an unmounted focused option, conflict clearing when the prop goes `null`; a focused batch option that locks its question reports the cursor leaving) + one Preview panel test; full suite 643 tests in 70 files; contract gate rule (o) 47 probes + 35 self-test cases (424 → 459 self-checks). State matrix 58/93/151 (the new entry adds one multi-state entry with 3 non-default pairs: disabled, loading, error). Catalog 137 entries / 277 public components in 37 modules. Limitations: the countdown is a host-owned protocol field (no server clock sync; `paused`/`pausedAt` are host-provided); `readOnly` stops the clock and hides the countdown/paused badges; an unmount resume is sent immediately even if a pause write is still in flight (`adjusting`), so the host must treat pause/resume writes as idempotent and ordered; unmount-resume runs in the component cleanup and is not observable on a real device's app kill; physical keyboard and IME hosting are the runtime's.

- **Migration notes for `sg-v2.8.0` (MessageScroller List body, `feat-sg-message-scroller-list`, additive minor on top of `sg-v2.7.0`; no breaking change and no default change):** `MessageScroller` (`src/sg/kit/ai.tsx`) gains an optional virtualized body — `items?: readonly T[]` + `renderItem?: (item: () => T, index: () => number) => JSX.Element` (calls mirror `nsh` `List`), `keyExtractor?`, `estimatedItemSize?` (96), `contentStyle?` (`{ gap: 24 }`), `header?`/`footer?`/`empty?` slots, `accessibilityLabel?` (`"Conversation"`), `onViewableItemsChange?`, `onLoadMore?`, `onLoadMoreAtStart?` — that swaps the raw `MessageScrollerViewport` body for one recycling `nsh` `List` (`initialScrollAtEnd`, `alignment="bottom"`, `maintainVisibleContentPosition={{ autoscrollToBottomThreshold: threshold ?? 32 }}`, `role="region"`), so only rows near the viewport mount (a 240-row fixture mounts <= 30). Report-only props `onAtEndChange?: (atEnd: boolean) => void` (once on mount and on every follow-state change; `atEnd` = `offsetY + viewportHeight >= contentHeight - threshold` from List scroll facts, re-evaluated on a content shrink) and `onScroll?: (facts: MessageScrollerScrollFacts) => void` (`{ offsetY, viewportHeight, contentHeight }`; both bodies report). `MessageScrollerButton`/follow scroll the List through `ListRef.scrollToEnd({ animated: !reduceMotion() })`; the raw viewport keeps its `scrollTo({ y: 1_000_000, … })` path and is unchanged when `items` is absent. `Chat` stays on the raw viewport (no `items`). No new public value/component, no theme or motion token, no literal hex, no i18n import; `SG_VERSION` and `nsh.json` stay `sg-v2.7.0` / nsh `0.11.0`. Preview `MessageScroller` adds a `virtual` variant (240 rows, 230 pt, visible-row readout; `catalog.variant.virtual` + `catalog.spec.ai.virtualHeader`/`virtualFooter`/`virtualRow`/`scrollerVisible` en + zh-CN). Tests: `scroller-list.fixture.tsx` + `scroller-list.test.tsx` (5 live tests) + 1 panel variant test; full suite 622 tests in 69 files; contract gate rule (n) 45 probes + 47 self-test cases (377 → 424 self-checks). State matrix unchanged (57/90/147). Catalog 136 entries / 276 public components in 36 modules. Limitations: mounted count is the virtualization proof (headless); `maintainVisibleContentPosition` semantics are nsh List's; the raw viewport stays non-virtualized for small transcripts; no per-session restore helper in sg — the host restores via `ListRef.measureScrollPosition`/`scrollToIndex` or its own state.
- **Migration notes for `sg-v2.6.0` (ModelSelector slots, `feat-sg-model-selector-slots`, additive minor on top of `sg-v2.5.0`; no breaking change and no default change):** `ModelSelector` (`src/sg/kit/ai.tsx`) gains three additive seams for the first-consumer AI-elements Slice C ask (session-vs-tenant picker with read-only facts, reset, provider logo, registry note/empty/error, controlled open). (1) Controlled open: `open?: boolean` and `onOpenChange?: (open: boolean) => void` — omit both for the unchanged uncontrolled behavior; when controlled, `open()` reads `props.open ?? internalOpen()`, the shared setter writes the internal signal only when uncontrolled and always calls `onOpenChange(next)`, and choose/Escape/trigger press/outside press close through it once. (2) `slots?: ModelSelectorSlots` (`header?` above the model section; `empty?` shown instead of the rows when `models` is empty; `note?` between the model list and the effort row; `footer?` below the effort row) — each read through a `computed` memo so a host can swap a slot after mount; the model rows and fixed effort radios keep their place. (3) `renderOption?: (option: ModelOption, state: ModelSelectorOptionState) => JSX.Element` replaces only each row's inner content inside the kit's roving row: the row keeps `role="menuitem"`, `testID="<prefix>-model-<id>"`, `focusable={!entry.disabled}`, `disabled`, `accessibilityState`, the hover/active/focus styles, selected pane and press handler; without it the default `ModelOptionContent` renders. `ModelSelectorOptionState` is `{ selected: () => boolean; active: () => boolean; disabled: boolean }` — accessors for the live selected/active state (call them in the returned JSX; a plain boolean capture goes stale), static `disabled`. Tests: `src/sg/kit/model-selector-slots.fixture.tsx` + `src/sg/kit/model-selector-slots.test.tsx` (6 live tests: controlled open reports + effort row, slot placement/reactivity, `renderOption` content + reactive selected A↔B + press, disabled roving/Enter/effort keys, empty registry), plus one live Preview panel test for the `slots`/`custom` variants. Full suite 607 tests in 66 files; contract gate 297 → 316 self-checks (19 ModelSelector probes + 19 self-test negatives). Catalog 135 entries / 275 public components in 36 modules unchanged (variants only). Limits: the host keeps its own picker until it evaluates this; no lock-in/surface-switch confirm flow is built in (close via `onOpenChange(false)` and open a `Dialog`/`ConfirmDialog`); the effort row stays fixed; no built-in provider logo (`renderOption` draws it); the trigger is not replaceable. No theme token, motion token, runtime pin, `SG_VERSION` or `nsh.json` change (stays `sg-v2.5.0` / nsh 0.11.0).
- **Migration notes for `sg-v2.5.0` (ShortcutInput wrapper, `feat-sg-shortcut-input`, additive minor on top of `sg-v2.4.3`; no breaking change and no default change):** nsh 0.11.0's `ShortcutInput` was the only `nsh/base` 0.11.0 component with no Solid Glass wrapper, Preview entry, test or consumer row. `src/sg/controls.tsx` adds `GlassShortcutInput` (exported from the barrel), the shared glass field around the base recorder: `...glassFieldStyle()` (control radius 11 continuous, field fill, rim/edge/contact shadow), `height: 36`, `paddingHorizontal: 12`, `fontSize: 14`, the single `0.55` disabled fade (`disabledOpacity`), a `focus-line` edge through `focusStyle={{ ...fieldFocus(false), ...motion(MOTION.base, MOTION.ease, "boxShadow, opacity") }}` while recording, and `class="truncate text-foreground data-empty:text-muted-foreground"` so a recorded value wears `foreground` and an empty value's placeholder wears `muted-foreground` (the root `style` sets no `color`; the base projects `data-empty` and renders the display text itself — `⌃⇧T`/`⌘K` on Apple platforms, `Ctrl+Shift+T` elsewhere). Props: `value?: string`, `defaultValue?: string`, `onChange?: (value: string) => void` (the base's `({ value }) => …` event flattened to the kit's string shape), `placeholder?: string` (English `"Record shortcut"` default), `disabled?: boolean`, `accessibilityLabel?: string`, `onFocus?: () => void`, `onBlur?: () => void`, `testID?: string`, `style?: ViewStyle`; the accessible node is the base `role="button"` root itself. `src/sg/kit/base.tsx` aliases `ShortcutInput = GlassShortcutInput` beside the other normalized controls, so the barrel exposes both `ShortcutInput` and `GlassShortcutInput`. Preview: `form` entry `ShortcutInput` (covers `ShortcutInput`, `GlassShortcutInput`; variants `default` with `ctrl+shift+t` and `empty`; states `default`/`disabled` — recording is not declared because the base has no `autoFocus` and a headless focus state would be a look-alike) with `catalog.entry.ShortcutInput.*` + `catalog.spec.shortcut.*` en/zh-CN copy and a live value signal. Tests: `src/sg/controls-shortcut.fixture.tsx` + `src/sg/controls-shortcut.test.tsx` (9 live tests: alias identity, menu label/placeholder ink/frame, focus edge + blur + Tab, disabled 55%/press refusal, defaultValue/controlled display, recording/Shift/Escape/Backspace, click-to-record, blur on another control); full suite 600 tests in 65 files; contract gate 282 -> 297 self-checks (15 shortcut probes + 15 self-test cases, rule (l)). Catalog 135 entries / 275 public components in 36 modules (56 multi-state entries, 88 non-default pairs, 144 state cells). Limits: recording is exercised on nsh 0.11.0's headless Linux engine (the only simulated platform that delivers raw key presses to a focused view) plus macOS display/focus checks; physical keyboard/IME recording on a real host and the base's own `⌃⇧T` vs `Ctrl+Shift+T` typography are the runtime's, not the wrapper's. No theme token, motion token, runtime pin, `SG_VERSION` or `nsh.json` change (stays `sg-v2.4.3` / 0.11.0).
- **Migration notes for `sg-v2.4.3` (Preview state honesty round 2, `fix-sg-preview-state-honesty-round2`, additive on top of `sg-v2.4.2`; demo/test only, no public `src/sg/**` API, theme, motion or runtime change):** `gallery.test.tsx` audits every declared non-default `(entry, state)` pair (55 multi-state entries, 87 non-default pairs, 142 state cells) against `state=default` through text/accessibility names, accessibility semantics, keyed views, node types, layout geometry and resolved view styles (`viewStyle`), failing by name when a specimen ignores `props.state`; dedicated probes pin the `Button` focus ring (`preview-button-ring`), the error field edge, the filled `Textarea` default (`filled` is now the default variant so `state=empty` clears real text), `InlineConfirm`'s focus readout, and the real Preview panel's Enter behavior (`InlineConfirm` default denies on Cancel / `focus` allows on Allow). Test-only, no manifest states added or removed: 591 tests in 64 files, contract gate 282 self-checks, 134 catalog entries / 273 components / 36 modules.
- **Migration notes for `sg-v2.4.2` (IME composition gating, `fix-sg-composer-ime-composition`, additive on top of `sg-v2.4.1`; no breaking change and no default change):** `Composer` (`src/sg/kit/solid-ai.tsx`) and `PromptInput` (`src/sg/kit/ai.tsx`) now gate submit on nsh's IME composition events through a shared internal `compositionGate()` (`src/sg/kit/composition.ts`, not exported from the barrel). Measured on nsh 0.11.0 (`02c8f4f`), headless: `app.compose(sel, "ni")` fires `onCompositionChange({ composing: true, text })` without `onChange`/`onSubmit`; a keyboard Enter during composition commits the marked text natively and does not submit; `app.submit` (the return key's `submitBehavior` path) ends the composition synchronously and then fires `onSubmit` with the pre-commit value; a send-button press while composing leaves the composition active and fires `onSubmit`. The gate therefore refuses both the programmatic submit and the send press while composing or in the same turn the composition ends (a macrotask defers the release; a later send after commit works normally). Additive public props: `ComposerProps.onCompositionChange?: (composing: boolean) => void`, `PromptInputProps.onCompositionChange?: (composing: boolean) => void`, `InputGroupInputProps.onCompositionChange?: (composing: boolean) => void`, `InputGroupTextareaProps.onCompositionChange?: (composing: boolean) => void`; `ComposerProps.textareaProps` keeps its id/label/hint shape (the gate forwards the event, hosts listen to the component prop). No theme, token, motion or runtime change. Tests: `composer-ime.test.tsx` (3 live `app.compose` tests: Composer programmatic submit / send press refused, Enter-commit + CJK, PromptInput) and `src/sg/views/ai-chat/ime.test.tsx` (default composer); full suite 589 tests in 64 files; contract gate 262 -> 282 self-checks (17 IME composition cases, rule (k)). Limits: real-host IME confirm (macOS Pinyin / Windows IME) remains unverified on a physical host; the evidence is the nsh 0.11.0 headless engine plus its `onCompositionChange` contract.
- **Migration notes for `sg-v2.4.1` (AI Chat View default attachment thumbnails, `feat-sg-ai-chat-attachment-thumbnails`, additive on top of `sg-v2.4.0`; no breaking change and no default change):** `AIChatAttachment.thumbnailUri` (already on the public type) is now rendered by the default `AIChatAttachmentCard` through the kit `AttachmentMedia variant="image"` + nsh `Image` (`objectFit: "cover"`, filling the 28 pt media square; testID `<prefix>-attachment-<id>-thumb`). A new pure helper `attachmentThumbnailSource(attachment)` returns `{ kind: "thumb", src }`, `{ kind: "icon" }` or `{ kind: "spinner" }`: uploading/processing wins (kit spinner), then a non-empty `thumbnailUri`, then `uri` only when `mimeType` starts with `image/`, else the type icon. `Image.onError` records the exact failed src and falls back to the type icon (a changed URI retries); no local image cache, no byte loading in the controller/view, no timers/rAF; the host supplies a reachable URI (`data:` works offline, `https:` needs the consumer's `network` capability grant); `renderAttachment` still overrides the card. Preview `AIChatView`'s default variant now shows a data-URI thumbnail attachment plus a document icon attachment. Tests: `view.test.tsx` 9 -> 11 (helper branches + live thumb/icon/spinner/onError fallback fixture `attachments.fixture.tsx`), full suite 585 tests in 62 files; contract gate 248 -> 262 self-checks (14 attachment-thumbnail probes + self-tests; PR #150 merged, released in `sg-v2.4.1`).
- **Migration notes for `sg-v2.4.0` (AI Chat View phase 2 completion + public surface, `feat-sg-ai-chat-view-public`, PR #149; additive on top of `sg-v2.3.2`; no breaking change and no default change):** the unexported AI Chat spike becomes the 36th public module `src/sg/views/ai-chat/` and is exported from `src/sg/index.ts`. Public values: `AIChatView`, `AIChatProvider`, `useAIChat`, `createAIChat`, `DEFAULT_AI_CHAT_LABELS`, `resolveAIChatLabels` (the last four are allowlisted in `check-kit-coverage.mjs`; `AIChatView` + `AIChatProvider` are the covered components in Preview entry `AIChatView`). Public types: `AIChatController`, `AIChatOptions`, `AIChatTransport`, `AIChatRequest`, `AIChatRun`, `AIChatEvent`, `AIChatMessage`, `AIChatMessagePart` + the seven part interfaces, `AIChatMessagePage`, `AIChatPageRequest`, `AIChatApprovalRequest`, `AIChatApprovalPart`, `AIChatModel`, `AIChatAttachment`, `AIChatCapabilities`, `AIChatLabels`, `AIChatError`, `AIChatCacheStats`, `AIChatCoalesceOptions`, `AIChatTelemetryEvent`, `AIChatStatus`, `AIChatViewProps`, `AIChatViewSlots`, `AIChatRenderers`, `AIChatTranscriptApi`, `AIChatModelPickerApi`. Phase 2 behaviour: the default transcript is a virtualized `nsh` `List` (rows keyed by message id, `initialScrollAtEnd`, auto-follow only within 48 pt via `maintainVisibleContentPosition`, anchor reported to `controller.setAnchor` from `onViewableItemsChange` using the lowest-index viewable item with null at the newest edge, `onLoadMoreAtStart` + a `load-earlier` control in the list header at the start edge calling `ensureLoaded("older")`, a static muted skeleton while `loading() === "older"`, a `scrollToEnd` jump-to-latest control whose `atEnd` re-evaluates on scroll and on content shrink); the status node is a small visible polite live region (`role="status"`, no `opacity: 0`/1x1 node, words from `labels.statusIdle`/`statusStreaming`/`statusAwaitingApproval`/`statusError` + `labels.messageCount`); tool rows use the controlled kit `Tool` so `running -> done` updates in place (the keyed remount is gone); approvals keep the kit `Confirmation` default. First-page auto-load: `AIChatOptions.autoLoadInitialPage` (default true) makes `AIChatView` load the newest page once for an empty paged window (WeakSet-guarded per controller; an empty server page returns false and does not loop; set false to drive history yourself). Ids and recycling: message ids are unique per window (host pages should use unique part ids too); the view keys parts on `kind` + `id` and dispatches on the live `part().kind` through reactive `If` branches, tolerating colliding part ids across messages. TestIDs: row/part testIDs derive from the view `testID` prefix (`<prefix>-message-<id>`, `<prefix>-tool-<id>`, `<prefix>-approval-<id>`, `<prefix>-notice-<id>`, `<prefix>-data-<id>`, `<prefix>-attachment-<id>`, `<prefix>-streaming-<id>`, default `ai-chat`). The `List` is the single `role="region"` transcript landmark; the error banner keeps its own polite live region. Slots (`header`/`composer`/`error`) are reactive after mount (`computed` accessors). `AIChatLabels` gains `statusIdle`/`statusStreaming`/`statusAwaitingApproval`/`statusError`/`messageCount(count)` (pluralized; default `1 message`/`3 messages`)/`loadingEarlier`/`toolInput`/`toolOutput`/`toolRunning`/`toolDone`/`toolFailed`/`toolDenied`; `you` is dropped (unused). New additive seams: `renderTranscript?: (api: AIChatTranscriptApi) => JSX.Element` (replaces the list; `api` exposes `messages`/`hasOlder`/`hasNewer`/`loading`/`ensureLoaded`/`setAnchor`/`renderMessage`/`labels`/`testID`), `renderModelPicker?: (api: AIChatModelPickerApi) => JSX.Element` (`models`/`model`/`setModel`/`labels`/`capabilities`/`testID`), `slots.composer?: JSX.Element` (replaces the default composer; bind through `useAIChat()`), `AIChatApprovalRequest.details?: unknown` copied onto `AIChatApprovalPart.details?: unknown` for `renderApproval`, and `AIChatModel.data?: unknown` (opaque host facts by reference). Preview: `ai` entry `AIChatView` (covers `AIChatView`, `AIChatProvider`; variants default/empty/streaming/tools/approval/paged/compact; states default/empty/error — `state=empty` renders the empty window with no message rows and `state=error` the failed turn; loading/disabled/hover/focus refused), `catalog.spec.aiChat.*` en/zh-CN copy, deterministic scripted transport (no network; one deferred 0 ms action whose `effect` cleanup clears it and releases the controller). Tests: `controller.test.ts` 36 + `view.test.tsx` 9 + `view.features.test.tsx` 5 = 50 in the module; full suite 583 tests in 62 files; catalog 134 entries / 273 components / 36 modules; contract gate 248 self-checks (40 AI Chat View probes on top of 208). Theme, motion and runtime pins unchanged (nsh `0.11.0` `02c8f4f`). The `sg-v2.3.2` and earlier counts below are frozen at their tag time; the `sg-v2.4.0` and earlier counts below are frozen at their tag time; the `sg-v2.4.3` and earlier counts above are frozen at their tag time; the `sg-v2.9.6` and earlier counts above are frozen at their tag time; the `sg-v2.9.7` and earlier counts above are frozen at their tag time; the `sg-v2.9.8` and earlier counts above are frozen at their tag time; the `sg-v2.9.9` and earlier counts above are frozen at their tag time; the `sg-v2.9.10` and earlier counts above are frozen at their tag time; the `sg-v2.9.11` counts above are this release's.
- **Migration notes for `sg-v2.3.2` (additive patch on `sg-v2.3.1`, no breaking change):** AI-elements consumer asks from the first-consumer alignment plus the UnifiedShell lazy bar-frame resize fix (issue #141 follow-up). Consumer asks (PR #147): `Suggestion` adds `layout?: "pills" | "rows"` (default `"pills"`; pills values unchanged) with `rowMinHeight?: number` default 44 (pass 56 for welcome rows), `SuggestionOption.description?` (second line, rows layout only, 12 pt `muted-foreground`) and `SuggestionOption.testID?` (both layouts); `rows` stacks full-width touch rows on `corners(R.control)` with `glass-control`/`glass-state` fill, gap 8, padding 12/10, 14 pt icon, 13 pt label and the same selected/hover/active/focus states; `AttachmentMedia` adds `children?: JSX.Element` rendered inside its clipped square when `variant="image"` (uploading/processing still shows the spinner; icon fallback unchanged without children or off `image`); `MessageHeader`/`MessageFooter` add `testID?: string` on their root `View`. Preview `Suggestion` gains `pills`/`rows` variants (en + zh-CN locale keys). UnifiedShell (PR #148): `barFrame` now takes a lazy style accessor (`style: () => object`) read inside the native `TitleBar` (and terminal `View`); call sites pass `() => ({ width: sidebarWidth(), height: barHeight() })` and `() => ({ flex: 1, height: barHeight() })`. `sidebarWidth()` reads reactive `windowSize()`/`insets()`, so an eager style object tied the controls effect to window width and a resize replaced the native `TitleBar` node (headless base trace: `Remove`/`Create` of the `unified-sidebar-bar` pane, 2 commits instead of 1); with the lazy getter the host style patches in place and bar nodes/slots stay mounted. Headless commit-count guard + slot/toggle press tests in `src/sg/unified-shell-header.test.tsx` (4 tests; presses also pass under `nsh test --target macos`; the native press drop itself was not reproduced here). `AppShell` `style={barStyle()}` and the kit `TitleBar` inline style were verified safe and unchanged. Counts at `sg-v2.3.2`: 571 tests in 61 files, 133 catalog entries / 271 public components / 35 modules, contract gate 208 self-checks (6 new UnifiedShell lazy bar-frame probes on top of 202), contrast 80 self-tests, AI parity 112 probes. OpenSpec archived: `feat-sg-ai-elements-consumer-asks`, `fix-sg-unified-bar-frame-lazy`. No theme or runtime pin change (nsh `0.11.0` `02c8f4f`).
- **Migration notes for `sg-v2.3.1` (additive patch on `sg-v2.3.0`, no breaking change):** AI a11y limitations follow-up (issue #33) plus the NativeShell lazy bar-frame fix (issue #141 appearance-toggle follow-up: `NativeShell` `barFrame` takes a style accessor `style: () => object` read inside the `TitleBar` so a theme toggle patches the host style in place and keeps every header-slot press live — headless and native macOS; no API change; contract gate rule (j)). AI a11y details: no breaking public API change and no default change. `StepGroup` accepts optional `accessibilityLabel` and names its `role="button"` disclosure trigger from it, defaulting to the summary line (`summary` or the `ranLabel`/`runningLabel` builder) instead of the concatenated summary + diff stats (`+n −n`); a settled single-step group's `StepRow` takes the same label over the step label. `QuestionnaireChoice` accepts optional `accessibilityLabel`; string children still default to the child string, while element children keep the concatenated title/description name unless the caller passes the label (the demo AI page and Preview specimen pass localised ones). `ModelSelector` and `ComposerPick` popups rove with ArrowDown/ArrowUp (clamped at the ends), Home/End, skipping `disabled` rows, choose the roved row with Enter/Space (`keymap` + `forFocus`), and Escape closes back to the trigger (focus returns there); `ModelOption.disabled?: boolean` and `ComposerPickOption.disabled?: boolean` are additive. Tests: `ai-a11y.test.tsx` is 11 tests (new live roving test), 525 tests in 58 files at `sg-v2.3.1` (524 for this follow-up alone); contract gate 202 self-checks; the post-release design spike (#139) adds 39 tests → 564 tests in 60 files; the consumer-asks follow-up (#147) adds 3 tests → 567 tests in 60 files; the `sg-v2.3.2` follow-up adds the UnifiedShell lazy bar-frame fix (4 tests → 571 tests in 61 files; 6 more self-test cases → contract gate 208 self-checks; see its migration notes); contrast 80 self-tests; AI parity 112 probes; catalog 133 entries / 271 public components / 35 modules unchanged.
- **Migration notes for `sg-v2.3.0` (additive, on top of `sg-v2.2.0`; runtime nsh 0.10.1 → 0.11.0):** no breaking public API change. Runtime: the pin moves to nsh **0.11.0 (`02c8f4f`)** (`nsh` 0.11.0+ required; nothing in the 0.10→0.11 declarations broke the kit). New public `GradientText` + pure `gradientTextStyle({ tone, angle, stops })` in `src/sg/kit/base.tsx` (barrel wildcard): `color: "transparent"` + theme-token `linear-gradient(…)` + `backgroundClip: "text"` (nsh 0.11.0+; on nsh 0.10.x the property is ignored and the text keeps its normal ink), tones `brand` (brand→signal), `signal` (signal→brand), `foreground` (foreground→muted-foreground) and `shimmer` (`muted-foreground 35% → foreground 50% → muted-foreground 65%`, upstream `.status-shimmer`); `signal` is added to `TONE_TOKEN` so `toneInk("signal")` is an AA-readable ink and the contrast gate measures every stop. `TurnStatus`'s label and `Reasoning`'s streaming summary now render the `shimmer` gradient (12.5/18; `Reasoning` at rest stays muted). The upstream 2.4 s shimmer sweep is not expressed (nsh 0.11 has no `backgroundPosition`/`backgroundSize`, no custom keyframes and `transitionProperty` does not animate `backgroundImage`); Windows fills glyphs with the top gradient layer only, GPUI draws the first visible stop, TUI per-character. Native shell fix (issue #141): all three shells (`AppShell`, `NativeShell`, `UnifiedShell`) and the kit `TitleBar` snapshot the native title-bar height once in the component body (`barHeightInitial`) so no `titleBar().height` read remains in a `TitleBar` host style function — a reactive style patch on that host dropped presses of nested Rust-component buttons in its slots on nsh 0.10.x and 0.11.0. Trade-off: a post-mount system title-bar-area change (macOS full screen) or top safe-area change (rotation) is not followed by the shell's own bar height; the runtime `TitleBar` still reflows its own control insets. Test/preview-only slices (no public API change): Preview state honesty (`Command`/`Combobox` `loading`, `Segmented`/`Accordion` `disabled`, `Attachment` `error`, `Composer` `loading`, `PromptInput` `disabled`/`loading`, `Alert` `error`, `Empty` `empty`, `OtpInput` `error`, `Command` `empty`, `GlassField`/`Input`/`Textarea` focus via real props, `Link`/`MorphSwitch` `disabled`) and a11y/keyboard/reduced-motion coverage for overlays, controls, toolbar, motion, AI family and effects; state matrix 54 multi-state entries / 139 pairs. Counts at `sg-v2.3.0`: 523 tests in 58 files, 133 Preview entries / 271 public components / 35 modules, contract gate 181 self-checks, contrast 80 self-tests, AI parity 112 probes. Recorded limitations (not changed at `sg-v2.3.0`; the AI a11y follow-up fixes the first three — see the `sg-v2.3.1` migration notes above): `StepGroup` trigger has no `accessibilityLabel` (name concatenates summary + diff stats); `QuestionnaireChoice` accessible label is set only when children is a string; `ModelSelector`/`ComposerPick` popup lacks arrow-key roving (Tab works); `ConfirmDialog` initial focus is the header Close button; `Submenu` arrow roving does not reach headless default-list rows; `Segmented` exposes `tablist`/`tab` roles, not radio; `MenuButton` native macOS menu only; `ResizablePanelGroup` divider Tab stops web-only; toggling `NativeShell`'s appearance control used to make its slot buttons inert (fixed in `sg-v2.3.1`: `barFrame` takes a lazy style getter, so the appearance toggle patches the host style in place and keeps every slot press live; headless and native macOS, nsh 0.10.1 and 0.11.0); the UnifiedShell resize/width residual (eager `barFrame` style replacing the native `TitleBar` node) is fixed in `sg-v2.3.2` via the lazy `barFrame` style accessor (`() => ({ ... })` call-site accessors; headless commit-count guard + slot/toggle presses, headless and under `nsh test --target macos`); safe-area-left-only changes outside the snapshotted bar height remain outside rule (i).
- **Migration notes for `sg-v2.2.0` — consumer components (issue #135, additive on top of `sg-v2.1.1`):** additive public surface, no breaking change and no default change. New 34th module `src/sg/kit/consumer.tsx` exported from the barrel: `Item`/`ItemGroup`/`ItemSeparator`, `Listbox` (`ListboxItem`, single `string | null` / multiple `string[]` value, keyboard moved through `keymap` bindings while an option has focus), `Status` (`StatusTone`, `role="status"`, `busy` reports `accessibilityState={{ busy: true }}` + polite live region), `PasswordInput` (kit `Input` masked + eye/eye-off `IconButton`, `labels` with English defaults `Show password`/`Hide password`, its own error line), `PageHeader` (measures itself with `containerQuery`, actions stack under 520 pt). `InputGroup` adds `orientation?: "stacked" | "inline"` (default `"stacked"`, unchanged; inline is the 36 pt single-line row with prefix/suffix `inline-start`/`inline-end` addons and a borderless 34 pt / 14 pt input; an internal context carries the orientation). `overlays.tsx` adds `MenuSectionHeading` (non-focusable muted 10.5 pt small-caps `role="header"` row). Preview: five new entries (`Item` with `group`/`flat`/`selected`/`leading` variants, `Status`, `Listbox`, `PasswordInput`, `PageHeader`), `Menu` covers `MenuSectionHeading`, `InputGroup` gains `stacked`/`singleLine` variants. Released together with `SmallWindow` as `sg-v2.2.0`: combined catalog 132 entries / 270 public components in 35 modules, tests 475 in 55 files at the sg-v2.2.0 tag (this change's `consumer.fixture.tsx` + `consumer.test.tsx` add 11 tests; post-release follow-up coverage adds 4 more → 479 in 55 files), `check-kit-contracts.mjs` 168 self-checks (34 consumer/InputGroup/MenuSectionHeading probes + 19 SmallWindow rules). Theme, motion and runtime pins unchanged (nsh `0.10.1` `b799cb0`).
- **Migration notes for `sg-v2.1.1`:** patch release on top of `sg-v2.1.0` (no breaking changes). Windows demo window fix (PR #130): the app root mounts the shells inside `<Window id="main">` (`nsh/desktop`); on a Windows desktop it passes `transparent={false}` + `backdrop="window"` (framed hidden-title-bar window with Windows 11 Mica behind the client area and nsh native caption buttons, `titleBar().right` 138) and leaves `undefined` elsewhere so the `nsh.json` transparent launch defaults apply; `nsh.json` adds `capabilities.windows: true`, `capabilities.application: true` and `application.quitMode: "lastWindowClosed"`. All three demo wrappers pass `windowBackdrop="window"` on Windows; shells suppress per-view `windows={{ backdrop: { material: "blur" } }}` on Mica navigation/chrome surfaces and paint the 40% `floatingWindowChrome()` wash (`micaWindow()`/`chromeWindowsBlur()` in `shell-core.tsx`), drawers/overlay sidebar opaque. Consumers with a transparent window and `windowBackdrop` default `"blur"` unchanged. New public primitive `RingMeter` (PR #128, #109): `ringMeterTicks()`, `RING_METER_TICKS` 60, `RING_METER_SIZES` [96, 196], `RING_METER_MARK_ALPHA` 1, props `state`/`progress`/`level`/`ticks`/`size`/`core`/`icon`/`tone`/`valueLabel`/`reducedMotion`/`paused`/`accessibilityLabel`/`style`/`testID`; contrast marks use `toneInk` (`brand` default) over the `signal-soft` core well; Preview `hud` entry (126 catalog entries / 261 components). Tests 439/53; contract gate 115 self-checks (literal-blur probes cover single-brace ternaries, trailing commas, multiline, extra props, `as const` and single quotes, and the `chromeWindowsBlur` definition exemption is brace-matched); READMEs updated. Theme/runtime pins unchanged (nsh `0.10.1` `b799cb0`).
- **Migration notes for `sg-v2.2.0` — `SmallWindow` (feat-sg-small-window):** additive, no breaking changes. New public layout `SmallWindow` (`src/sg/small-window.tsx`, exported from the barrel) with variants `top`/`bottom`/`whole`, slots `header?`/`children`/`footer` plus `brand`/`title`/`kindLabel`/`labels`/`nativeGlass`/`webGlass`/`windowBackdrop`/`onClose`, and pure helpers `smallWindowTier`/`smallWindowMaterial`/`smallWindowWash`/`smallWindowTint`/`smallWindowWindow`/`smallWindowBand`/`smallWindowLabel` plus constants `SMALL_WINDOW_TOP_BAND`/`SMALL_WINDOW_BOTTOM_BAND`/`SMALL_WINDOW_FACE_INSET`/`DEFAULT_SMALL_WINDOW_LABELS`; Preview `shell` entry `SmallWindow` (132 catalog entries / 270 components in 35 modules, 475 tests in 55 files at the sg-v2.2.0 tag; 25 SmallWindow tests; post-release coverage adds 4 tests → 479), contract gate 168 self-checks (149 + 19 SmallWindow rules; the review fixes add 5 probes: materials surfaces, dead window-attribute keys, nativeGlass framed-window guard). Released as `sg-v2.2.0` together with the issue #135 consumer components. Theme and runtime pins unchanged (nsh `0.10.1` `b799cb0`).

- **Migration notes for `sg-v2.1.0`:** additive release on top of `sg-v2.0.0` (no breaking changes). Windows frameless caption buttons (PR #126); HUD primitives `Waveform`/`AudioLevel`, `LiveTranscript`, `InlineConfirm` with `hudSurface()`/`hudBackdrop()`/`hudWindow()`, HUD tokens (`signal`, `signal-soft`, `signal-line`, `hud-fill`, `hud-edge`) and `MOTION.hud`/`hudMorph`/`hudPanel`/`breath` (PR #117) plus follow-up #123 (PR #125: reactive Waveform sizing, exact contrast claims, helper gate); overlay children built once and reactive (PR #114: `Dialog`/`Sheet` children, lazy `Reasoning`/`TurnStatus` bodies); visible disabled faces and `GlassSwitch.accessibilityLabel` (PR #120, PR #124); `Combobox` parity props (`query`/`onQueryChange`/`defaultQuery`/`filterable`/`loading`/`open`/`onOpenChange`/`autoFocus`/`commitQuery`/`onEnter`/`prefix`/`suffix`/`renderItem`/`renderGroup`/`groupStyle`) and `SelectItem.group`/`SelectGroup` (PR #119); SmallWindow design docs/prototype (PR #121). An expanded detail follows in the per-area paragraph below.
- **Migration notes for `sg-v2.1.0` (Windows frameless caption fix):** additive/patch. On a Windows desktop with a frameless window (the default `"window": { "transparent": true }` in `nsh.json`), nsh draws no caption strip and `titleBar().right` reports 0; all three shells now draw the three Windows caption buttons (minimize, maximize/restore, close) themselves at the right end of the bar as `desktop={{ windowControl }}` views — the system hit-tests and performs the real actions — and reserve 138 pt (`WINDOW_CAPTION_WIDTH`) so bar content never overlaps them. Decision helper `appWindowControls()` plus constants `WINDOW_CAPTION_BUTTON`/`WINDOW_CAPTION_WIDTH` are exported from `window.ts`/the barrel. `ShellLabels` gains `minimizeWindow`, `maximizeWindow`, `restoreWindow`, `closeWindow` (defaults English; demo passes `t()`), so existing `labels` objects keep working without the new keys. Framed hidden-title-bar windows (`titleBar().right > 0`, e.g. the opaque Mica path), full screen, macOS, Linux, iOS, Android, web and terminals draw nothing new. Contract gate `check-kit-contracts.mjs` adds 12 caption/HUD probes and `fix-sg-windows-mica-window` adds 14 Mica callback/window probes (101 self-checks at that release; 115 now with the sg-v2.1.1 follow-up literal-blur probes); close glyph is `foreground` at rest and switches to `primary-foreground` only while hovered (contrast gate rows added). Theme and runtime pins unchanged (nsh `0.10.1` `b799cb0`); existing consumers need no code changes.
- **Migration notes for `sg-v2.0.0` (breaking shell unification):** the three shells share one contract built on the internal `src/sg/shell-core.tsx`. Breaking changes and replacements:
  - `AppShell.contentMode="fullBleed"` → `contentMode="fill"`; `NativeShell.contentMode="scroll"` → `contentMode="padded"` (default in every shell; the union is `"padded" | "fill"`). `AppShell` fill testID `sg-shell-fullbleed` → `sg-shell-fill`.
  - `AppShell.showStatusDock` → `showStatusBar` (default true); `NativeShell.statusBar` (single slot) → `statusLeft` / `statusRight` (+ `showStatusBar`, default true); `NativeShell`, `UnifiedShell` and the slim AppShell/UnifiedShell status rows now share the same `statusLeft`/`statusRight`/`showStatusBar` names. AppShell's 34 pt glass dock + ramp stays its skin; NativeShell keeps its slim row (desktop only); UnifiedShell gains the slim row inside main.
  - Added everywhere: `sidebarSearch` and `toolbarLeading` on `AppShell`; `ShellItem.count` now renders in the AppShell rail; `onCollapsedChange` on `NativeShell`; `sidebarBlur`/`sidebarBlurHeight`/`sidebarBlurMode`, `contentMode`, `floatingCanvas`, `floatingPanels`, `windowBackdrop`, `statusLeft`/`statusRight`/`showStatusBar` on `UnifiedShell`; `windowBackdrop` on `AppShell`.
  - Skin-specific slots are unchanged and documented in the matrix above: `topBar`/`topBarPlacement` (AppShell), `toolbarActions`/`toolbarSearch`/`secondaryNav`/`mobileNav`/`mobileNavMax`/`forceMobile` (NativeShell), `sidebarHeader` (NativeShell + UnifiedShell).
  - New exported type `ShellContentMode`; the barrel still exports `AppShell`, `NativeShell`, `UnifiedShell`, `DEFAULT_SHELL_LABELS`, `groupItems`, `ShellBrand`, `ShellGroup`, `ShellItem`, `ShellLabels`, `ShellStatus`, `FloatingPanels` (shared core stays internal).
  - `ShellLabels` keeps one shared set (no key changes). Preview shell category is now first in the rail; shell entry labels name the three skins (`Glass Shell`, `Native Vibrancy`, `Unified Toolbar`); existing `?entry=`/`?variant=`/`?state=`/`?theme=` deep links and variant ids are unchanged.
- **Migration notes for the edge-ramp and scroll-gutter fixes (in `sg-v2.0.0`):** demo/kit fixes. Preview rail `<Panel>` is now the rounded clip container (`overflow: hidden`, 14 pt corners) with padding moved into scroll content and the 52 pt search overlay; overlaid search field uses an opaque token fill without backdrop blur; AppShell/NativeShell sidebar/drawer padding moved into nav content/overlay header/footer so ramps span panel width including safe-area bands; additive `Panel` `testID`. `ScrollArea` lays the viewport and a 12 pt `SCROLLBAR_GUTTER` track side by side (with `testID-viewport`/`testID-bar`); `Scrollbar` default track sits in the same gutter; Collections/Kit/TileGrid/AI paddings reserve the gutter; new gate `scripts/check-scroll-gutter.mjs` (`--self-test` 8).
- **Migration notes for `sg-v1.11.1`:** patch release. i18n gate scanner edges: regex literals in `scanRangeForEvents`/`stripComments`, comparison string operands skipped, offset-keyed dedupe (distinct same-line siblings report twice; overlapping paths once), division/regex heuristics for TypeScript non-null `!`, postfix `++`/`--`, `{}` division and `/>`-leading regex; self-test 114. Demo-only: Showcase Store/Downloads and Overlays toast hand-drawn icon actions now use kit `IconButton` (same labels/handlers/geometry; ghost tint follows kit ink), `src/pages/showcase-primitives.test.tsx` added (345 tests / 48 files); Kit full scroll-set evidence; docs fixes. No public API, theme, motion or runtime pin change (nsh `0.10.1` `b799cb0`).
- **Migration notes for `sg-v1.11.0`:** additive release. Public surface: `PageStackProps.scrollY?: number` (optional; shells feed their outer content scroll offset so the outgoing clone stays anchored while the outer scroll resets), exports `cloneTop` and `settleSelection` from `page-transition`/the barrel; `CommandProps` gains optional `onCancel`, `autoFocus` (default false), `loading`, `searchPrefix`, `searchSuffix` (defaults unchanged: search icon prefix, `esc` suffix pill, no autofocus, no cancel handler). `Command` Escape semantics follow `nsh/base`: a non-empty query clears first; the next Escape with an empty query calls `onCancel`. Preview `Command` gains a `dialog` variant (Dialog wrapping Command closes on cancel). i18n gate scanner now walks real JSX elements (strings preserved, slot props/handler bodies/object values scanned; self-test 91) and the dialog specimen sample name is localized. Demo: Overview hero/rig responsive fixes (990 pt hero threshold, token pill label, stacked hero panes below it), Kit Actions/Display rows stretch, Kit Spinner `toneInk("brand")`, zh copy polish, More-sheet grabber testID, NativeShell More-sheet grabber centered. No theme token, motion token or runtime pin change (nsh `0.10.1` `b799cb0`).
- **Migration notes for `sg-v1.10.1`:** additive/patch release. Public surface: `AppShell` gains optional `defaultCollapsed`/`onCollapsedChange` (pinned rail toggle only; drawers not reported). `Link` hover/active opacity changes from 0.72/0.55 to 0.94/0.92 (AA for default/brand/muted tones in both schemes). Kit/demo class recipes move selected/checked accents from raw brand/primary utilities to the shared glass-state pane + foreground ink, focus edges/rings use `focus-line` (not `ring`), RichEditor task checkbox and TextView task marker checked fill use `primary` with `primary-foreground` mark, DataTable/Editor brand marks use `toneInk("brand")`. Contrast gate adds Link state, selected-tile nav icon and focus-edge probes plus a class-string scanner (42 self-checks). Android platform facts now state Android 8+ support with blur from API 31 (no iOS-only 30 pt claim). `sidebarBlurMode` also drives the AppShell dock ramp and NativeShell phone ramp. No theme token, motion token or runtime pin change (nsh `0.10.1` `b799cb0`).
- **Migration notes for `sg-v1.10.0`:** additive public API. New exports: `Editor`, `RichEditor`, `TextView` (with their `nsh/base` prop/ref/style/type re-exports and `TextView.parse`/`parseHtml`/`plainText` statics); `SplitView`, `DockArea`, `NavStack`, `NavPage`, `TitleBar`, `createNavStack` re-export; `AccordionHeader`, `AccordionItem`, `AccordionTrigger`, `AccordionPanel`; and the `Menu` wrapper with its prop type. Wrapper defaults: `Editor`/`RichEditor`/`TextView` default accessible labels `"Code editor"`/`accessibilityLabel ?? placeholder ?? "Rich text editor"`/`"Document"`; kit `styles` maps apply before the caller's (RichEditor `nodes`/`marks` merge by name); `TitleBar` defaults to the native title-bar material where `systemGlassAvailable` and no terminal (`nativeGlass` overrides), forwards host props via `split()`. `Input`/`Textarea` now honestly narrow their prop types (`InputProps` omits `multiline`/`onContentSizeChange`; `TextareaProps` omits `onSubmit`) and forward every remaining `nsh/base` Input host prop through `split()`, merging caller `accessibilityState` under `invalid: true`. `DataTable`'s sort indicator no longer caps the selected chevron in a parent opacity. Preview adds `Editor`, `RichEditor`, `TextView`, `SplitView`, `DockArea`, `NavStack`, `TitleBar`, `AccordionParts`, `Menu` (122 entries / 257 public components in 32 modules). Theme and runtime pins unchanged (nsh `0.10.1`); existing consumers need no code changes.
- **Migration notes for `sg-v1.9.0`:** additive public API — `NativeShell` gains `windowBackdrop?: "blur" | "window"` (default `"blur"`, the existing per-view host blur) and `materials.ts`/the barrel gain `floatingWindowChrome()` (40% `background` token wash, no `backdropFilter`, no new theme token). With `floatingCanvas` + `windowBackdrop="window"` on Windows native glass, the chrome paints the wash over the window's own `"backdrop": "window"` (Windows 11 Mica) and omits the per-view `windows={{ backdrop: { material: "blur" } }}`; the floating card keeps its opaque `floatingSurface()` fill. Requires an opaque (`transparent: false`) hidden-title-bar window with `backdrop: "window"` so the framed window keeps native caption controls. macOS, Linux/web, iOS, `nativeGlass={false}` and the default are behaviorally unchanged. Theme and runtime pins unchanged (nsh `0.10.1`); existing consumers need no code changes.
- **Migration notes for `sg-v1.8.1`:** demo-only patch; no public `src/sg/**` surface, theme, motion or runtime change. Components Preview (home) now puts its search field (live count + clear) in a top overlay inside the left component rail, with the rail `Scroll` spanning from the rail top and content top padding clearing the overlay; top/bottom `ProgressiveBlur` ramps follow measured overflow/offset via `sidebarRampFor` (auto) and use the opaque fallback tint on blur-less backends; filtering scrolls the rail back to top; the narrow layout keeps the search above the component picker. `check-neutrality` also drops a consumer name from the archived Batch 1 tasks file. Existing components, pins and consumer code are unchanged.
- **Migration notes for `sg-v1.8.0`:** additive component kit release. New public wrappers: `Calendar`, `DatePicker`, `TimeField`; `ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`; `EmojiPicker`; the `Carousel` family; `DataTable`, `Tree`; standalone `Scrollbar`; `Toolbar`/`ToolbarGroup`/`ToolbarSeparator`, `MenuBar`/`MenuButton`/`Submenu`; and SG compositions `AspectRatio`/`Drawer` (no `nsh/base` exports of those names). Deliberate wrapper defaults/deviations: `DataTable` defaults `scrollbar={false}` (pass `scrollbar` to restore base bars) and its token `styles` map overrides `classes` (use `styles` for colour overrides, merge classes for layout/state); `Tree` defaults `reveal={true}` (pass `reveal={false}` for base's off); `EmojiPicker` defaults accessible names `"Emoji picker"`/`"Search emoji"` and slots have `emptyLabel`/`loadingLabel` overrides; `DataTable`/`Tree` default accessible labels are `"Data table"`/`"Tree"`; `Scrollbar` keeps static `setTheme` and its default thumb hover/active opacity classes. `MenuBar` popup styling is class-slot only; `AspectRatio` accepts `class`/`className`/`classList`/`accessibilityHint`. Colors from tokens are read inside bindings/functions (never module scope or component-body constants), so light/dark and live locale updates follow. Existing components and theme/motion/runtime pins are unchanged. New Preview entries are `Calendar`, `DatePicker`, `TimeField`, `ColorPicker`, `EmojiPicker`, `Carousel`, `DataTable`, `Tree`, `Scrollbar`, `Toolbar`, `MenuBar`, `AspectRatio`, `Drawer`. Runtime stays nsh `0.10.1` (`b799cb0`).
- **Migration notes for `sg-v1.7.2`:** layout-internal patch; no public props, theme or runtime change. AppShell rail/drawer and NativeShell sidebar/drawer now paint the brand/search header as an overlay over a full-height nav `Scroll` whose content has matching top padding; `sidebarBlur` top ramp anchors at the panel top and is at least as tall as the overlaid brand/search header (so scrolled content softens behind the header). UnifiedShell keeps its previous layout. With `sidebarBlur="off"` no ramp is mounted, so the overlaid header is transparent and scrolled rows show through the brand/search; use `"auto"`/`"always"` when that overlay is on. Existing labels, callbacks, widths and collapsed/mobile behaviour are unchanged.
- **Migration notes for `sg-v1.7.1`:** patch release; no breaking API or theme change. `BadgeTone` gains `"info"` (brand tint + `toneInk("brand")`), `Badge`/`Dot`/`Button`/`IconButton`/`Alert`/`Link`/`Btn`/`Chip` and `Input`/`Select`/`Combobox`/`Toggle`/`Spinner` now read appearance props inside bindings so signal-backed tones/variants/sizes update without remounting, `NativeShell` reads `labels.collapseSidebar`, `Tabs` items and `CardTitle`/`CardDescription` accept `testID`, and `IconName` adds `monitor`, `arrow-up-right`, `log-out`. Known remaining mount-time appearance snapshots (not part of this patch): `Avatar`/`AvatarGroup` `size`/`ring`, `Separator` `orientation` and `Textarea` auto-grow initial height; recreate those components when the prop changes. Runtime stays nsh `0.10.1` (`b799cb0`).
- **Migration notes for `sg-v1.7.0`:** additive AppShell and PanelTabs APIs. `AppShell` `contentMode`, `topBar` and `topBarPlacement` default to the previous padded/absent behavior; `PanelTabs` `parts` defaults to `"all"`, `actions`/`tooltipDelay` are optional, `renderPanel` is now optional only when no panels render, and tab `status`/`tooltip` are optional. Visual/bug fixes in the same release: `GlassProgress` clips its indicator inside the pill track (`overflow: "hidden"`); the page transition pairs BlurIn/BlurOut over one 280 ms balanced window (with the shared wrapper pairing documented); `ToastViewport` placement is reactive so placement changes move a visible toast; `Dialog` centers with `margin: "auto"` and uses consistent md footer actions; `Sheet` lets the native sheet slide own its motion (no CSS popup-motion conflict); menu rows use real `MenuSeparator` lines and hover tint rather than button borders; `Select`/`Combobox` use the chevron caret and default md field geometry; `BorderBeam`, `BlurText` and `SpotlightCard` were reworked for smooth beam falloff, stable paragraph layout and distance-eased pointer gliding; the Components Preview page is one fused panel without a body heading/theme toggle/status dock and uses Solid Glass pickers with count labels. `scripts/lint-solid-glass.mjs` is a new consumer-runnable style lint. No theme-token or runtime change; the page-transition exit timing/curve changes to the paired 280 ms `MOTION.move` window (`PAGE_EXIT_MS === PAGE_MOTION_MS`, `PAGE_SHARED` 280 ms). Existing `sg-v1.6.0` consumers can bump without code changes.
- **Migration notes for `sg-v1.6.0`:** additive public component `UnifiedShell` (`UnifiedShellProps`) plus the `?shell=unified`/`NSH_SG_SHELL=unified` demo path and preview entry; `AppShell` and `NativeShell` are unchanged. Runtime stays nsh `0.10.1` (`b799cb0`); no theme token or motion change.
- **Migration notes for `sg-v1.5.3`:** the demo window wrappers pass `floatingCanvas`; the public `floatingCanvas` default remains `false` and the classic/default branch is unchanged. Consumers already passing `floatingCanvas` get the corrected floating grid and divider behavior: inner content padding subtracts the card inset so the padded scroll page column matches the classic layout at every breakpoint (and stops double-applying side safe-area insets), dock/status-bar/phone-nav side insets are no longer applied inside the already-inset card, and the rail/sidebar footer + horizontal nav-strip rules are suppressed in floating mode. No component, prop, token or runtime API change.
- **Tagging:** each public-surface change gets a new tag (`sg-v2.15.0` for the `Button`/`Btn`/`IconButton`/`LiquidButton` custom icon nodes, `shape`, optical end padding and the `LiquidButton` capsule→pill mapping; `sg-v2.14.1` for the NativeShell top-bar brand / Windows sidebar band / capsule all-pill radius and the PreviewPanel `syncStateToVariant` opt-in; `sg-v2.14.0` for the unified shell header + additive `edgeFade` + Liquid Glass nsh#9376 tuning + Vitro icon standard + consumer agent docs/skill/llms.txt/distribution + recaptured README screenshots; `sg-v2.13.2` for the `check-test-practice.mjs` alias follow-up (#203) and the README screenshot recapture; `sg-v2.13.1` for the testing practice (one app per test, nsh#9240) and `check-test-practice.mjs`; `sg-v2.13.0` for the Windows left-sidebar NativeShell nav and NavPage official back contract; `sg-v2.12.0` for the PreviewPanel bounded bay scroll + container-layer modals and `ChartStatCard`; `sg-v2.11.0` for the `Collapsible` framed/bare faces; `sg-v2.10.0` for the progressive-blur regression fix with the breaking `rampBaseStyle` removal, SmallWindow floating-canvas material + drag, Android always blur-less + shell `onBack` and the demo GitHub link; `sg-v2.9.13` for the SearchField label fallback; `sg-v2.9.12` for SearchField + progressive-blur ramps; `sg-v2.9.11` for the nsh 0.11.1 runtime pin bump; `sg-v2.9.10` for the Sheet native Dialog layer and BubbleReactions in-flow glass pill row; `sg-v2.9.9` for the NativeShell Windows-strip and phone-bottom-bar intent tests; `sg-v2.9.8` for the lazy page/specimen loading, preload-on-intent and Solid Glass boot spinner; `sg-v2.9.7` for the public PreviewPanel over a host-owned private catalog; `sg-v2.9.6` for the consumer lint edges; `sg-v2.9.5` for the recorded sg-v1.7.0 P3 test gaps closure; `sg-v2.9.4` for the Segmented radio semantics; `sg-v2.9.3` for the Submenu keyboard verification; `sg-v2.9.2` for the field/OTP cell contrast gate; `sg-v2.9.1` for the ConfirmDialog initial focus; `sg-v2.9.0` for the DecisionCard protocol; `sg-v2.8.0` for the MessageScroller List body; `sg-v2.7.0` for the AI Chat Command View; `sg-v2.6.0` for the ModelSelector slots; `sg-v2.5.0` for the ShortcutInput wrapper; `sg-v2.4.3` for the Preview state honesty round 2 demo/test patch; `sg-v2.4.2` for the IME composition gating; `sg-v2.4.1` for the AI Chat View attachment thumbnails; `sg-v2.4.0` for the AI Chat View public module + Preview entry; `sg-v2.3.2` for the AI-elements consumer asks + UnifiedShell lazy bar-frame fix; `sg-v2.3.1` for the AI a11y follow-up + NativeShell lazy bar-frame fix; `sg-v2.3.0` for the nsh 0.11.0 pin + `GradientText`/`gradientTextStyle` + `TurnStatus`/`Reasoning` shimmer + native `TitleBar` height snapshot (#141) + a11y/state-matrix coverage slices; `sg-v2.2.0` for `SmallWindow` + the issue #135 consumer components; `sg-v2.1.1` for the Windows framed Mica window fix + RingMeter; `sg-v2.1.0` for the Windows frameless caption buttons + HUD primitives/follow-up + overlay children + disabled states + Combobox parity + SmallWindow design; `sg-v2.0.0` for the breaking shell unification (shared core, unified contentMode/status contract, parity props, Preview shell category first) plus the edge-ramp and scroll-gutter fixes; `sg-v1.11.1` for i18n scanner edge hardening + demo IconButton replacements + Kit evidence/docs fixes; `sg-v1.11.0` for i18n scanner hardening + PageStack clone anchor + Command cancel/suffix props; `sg-v1.10.1` for contrast follow-ups (#69) and platform/layout follow-ups (#14, #75); `sg-v1.10.0` for Batch 2 kit wrappers — editors (`Editor`, `RichEditor`, `TextView`) and layout/navigation (`SplitView`, `DockArea`, `NavStack`/`NavPage`, `TitleBar`, Accordion parts, `Menu`) — plus review follow-ups; `sg-v1.9.0` for the Windows 11 Mica window-backdrop path (`windowBackdrop="window"`, `floatingWindowChrome()`);  `sg-v1.8.1` for the Components Preview rail search overlay + progressive edge blur demo patch; `sg-v1.8.0` for Batch 1 kit families (date/time, color, emoji, carousel, data collections, toolbar/menus, AspectRatio/Drawer); `sg-v1.7.2` for the sidebar scroll-edge overlay and top-anchored blur; `sg-v1.7.1` for reactive Badge/Dot/Button appearance props, Badge info tone, NativeShell collapse label, Tabs/Card testIDs and three Lucide icons; `sg-v1.7.0` for immersive AppShell fullBleed/topBar and PanelTabs parts/actions/status/rich tooltip; `sg-v1.6.0` for `UnifiedShell` (no top bar, floating native controls, binary sidebar); `sg-v1.5.3` for the demo window using the Glass Shell + Floating Canvas; `sg-v1.5.2` for accessible brand/running ink + hardened icon gate/CI data check; `sg-v1.5.1` for the `filter`/`eye`/`eye-off` icon-name patch; `sg-v1.5.0` for Glass Shell floating canvas + LiquidButton/LiquidMenu + sidebar progressive blur; `sg-v1.4.0` for Solid Glass AI parity + PanelTabs/TileGrid + NativeShell workspace options + accessible tone ink + 26 icon names; `sg-v1.3.2` for the inline brand icon; `sg-v1.3.1` for 320px mobile polish; `sg-v1.3.0` for AI Elements + effects + Preview home +
  Motion page + kit polish; `sg-v1.2.2` for transparent native root + behind-window sidebar material; `sg-v1.2.1` for
  the brand/header fix; `sg-v1.2.0` for the kit/motion/i18n pass; `sg-v1.1.1` for native sidebar material;
  `sg-v1.1.0` for the two-layout contract);
  `sg-v1.0.0` remains the primitives-only pin. Later public-surface changes go through an OpenSpec change, a PR,
  an independent review and a new tag; breaking changes are called out in this document's migration notes.
  `sg-v1.2.1` is additive: `GlassMark` keeps its component API (`size`, `testID`) and now renders the bundled SVG
  asset; `sg-v1.2.0` added optional props (`renderPage`, `labels`, `languageControl`) and the kit exports.
- **nsh runtime:** pinned to **0.11.1 (`9b9260c`, the `v0.11.1` tag)**. `nsh check`, `nsh test` and
  `nsh build` are the gate. nsh releases roughly weekly: run `node scripts/check-nsh-release.mjs`,
  re-test on an isolated branch with all gates and visual evidence, then bump the pin and the tag.
- **Upstream theme:** `theme/solid-glass.json` is transcribed from upstream at the commit in
  `theme/solid-glass.lock.json` (blob SHA, SHA-256, bytes, lines, license). Update with
  `node scripts/check-upstream-pin.mjs --check`, then `--update <ref>`, then reconcile the theme by hand;
  never let the submodule drift from the tag.

## 7. Gates and CI

Run the same gates locally and in the consumer:

```sh
nsh check
nsh test
nsh build
node scripts/check-neutrality.mjs
node scripts/check-corners.mjs
node scripts/check-corners.mjs --self-test
node scripts/check-icon.mjs
node scripts/check-icon.mjs --self-test
node scripts/gen-icon-data.mjs --check
node scripts/check-motion.mjs
node scripts/check-i18n.mjs
node scripts/check-kit-coverage.mjs
node scripts/check-kit-coverage.mjs --self-test
node scripts/check-version.mjs
node scripts/check-version.mjs --self-test
node scripts/check-kit-contracts.mjs
node scripts/check-kit-contracts.mjs --self-test
node scripts/check-lazy-loading.mjs
node scripts/check-lazy-loading.mjs --self-test
node scripts/web-boot.mjs --self-test
node scripts/lint-solid-glass.mjs --root .
node scripts/lint-solid-glass.mjs --self-test
node scripts/check-test-practice.mjs
node scripts/check-test-practice.mjs --self-test
node scripts/gen-llms.mjs --check
node scripts/gen-llms.mjs --self-test
node scripts/check-docs-distribution.mjs
node scripts/check-docs-distribution.mjs --self-test
node scripts/check-upstream-pin.mjs --check   # network; --local is the offline sanity check
```

`.github/workflows/ci.yml` runs the same commands on `nsh` 0.11.1. GitHub Actions on the repository
owner's account currently cannot execute (a billing annotation), so the local runs and the evidence
under `.agents/reports/` are the record; the workflow is kept in sync for when it can run.

The corner gate covers `src/**/*.ts(x)`: every radius must come from `corners(...)` or sit in a style
object that also carries `borderCurve`/`cornerCurve`, and every class-ish string with a `rounded`
utility must carry `corner-squircle`. It understands template literals, conditional and multiline class
props, and per-corner radii; comments and prose are not styles. Do not repeat `borderCurve` beside
`...corners()` — the spread already carries it. Red paths are kept in `--self-test`.

## 8. Consumer migration slices

1. Add the submodule at a tag; point `nsh.json` at the Solid Glass base plus consumer overrides; create
   the thin barrel and an import gate that forbids direct old-kit token imports. Project the old colour
   and radius tokens onto Solid Glass tokens/materials while keeping the old component API.
2. Move the base primitives (Button, Input, Field, Badge, Switch, Checkbox, Radio, Progress, Kbd,
   Separator, Label, Spinner, Skeleton) one by one to materials plus `nsh/base` part styles; keep the
   existing props and tests.
3. Move overlay/navigation (Dialog, Popover, Menu, Select, Tabs, Accordion, Toast, Tooltip, Sheet) to
   `nsh/base` + materials.
4. Keep composite widgets in the consumer for now, reusing materials/theme; contribute the general ones
   back through a change. For an AI chat screen, start from the public `AIChatView` + `createAIChat`
   (see the AI Chat View catalog entry) and supply transport/history through the controller, or plug a
   host virtualized list via `renderTranscript` and a rich editor via `slots.composer`.
5. Delete the old kit styles, token files and theme names; add an import/style gate and before/after
   screenshots to the consumer CI; close the migration issue.

## 9. What a consumer provides

1. A component inventory and priority (use §4 as the starting classification), plus plan and owner.
2. Final brand colours and the list of extra tokens, with the mapping to Solid Glass tokens.
3. A smoke job: import the vendored `src/sg/index`, run `nsh check` and `nsh build` (web at minimum,
   macOS if possible), and keep before/after screenshots as visual evidence.
4. A real harness page for each hard composite (DataTable, collapsing header, diff/editor, command
   palette, TUI view) so contributions can be compared.
5. Gaps as issues on this repository with an `owner/repo#` reference; reusable pieces are then added to
   the public layer through the change/tag process described above.

## 10. Agent docs & distribution

The library ships agent-facing docs next to its contract, so a coding agent working in a consuming
app has one skill to load and one plain-text index to fetch — without reading the whole repository.

- **Consumer skill — `skills/nsh-solid-glass/SKILL.md`** (+ `references/`): `getting-started.md`
  (submodule install, local barrel, `nsh.json` wiring, a minimal app, verify commands, the `nsh add`
  audit), `components.md` (shells, SmallWindow, PreviewPanel, AIChatView, DecisionCard,
  ChartStatCard, the kit families), `layout-and-theming.md` (tokens, materials, continuous corners,
  the `MOTION` vocabulary, bilingual copy, shell back/width/safe areas, platform truth),
  `liquid-glass.md` (the nsh#9376 rules, tint table and the library's recorded exception),
  `icons.md` (the Vitro icon standard), `testing.md` (one app per test, nsh#9240),
  `gates.md` (consumer vs repo-internal gates) and `upgrading.md` (pins, tags, migration checklist).
  Frontmatter carries `name: nsh-solid-glass` and a rich `description` like the official nsh skill;
  the references are listed in `SKILL.md` and every one exists (`scripts/check-docs-distribution.mjs`
  fails otherwise). Install it by copying `skills/nsh-solid-glass/` into the agent's skills
  directory (e.g. `~/.agents/skills/`, or the app's `.agents/skills/`): the repo has the same
  `SKILL.md` + `references/` layout the official nsh skills use. References link to the canonical
  docs (`docs/ICONS.md`) and stay self-contained.
- **`llms.txt` and `llms-full.txt` at the repo root**, generated by `scripts/gen-llms.mjs`
  (`--check` fails when stale, `--self-test` proves the rules): `llms.txt` is the llmstxt.org index
  (H1 title, blockquote summary, install route and version, then link lists with absolute
  `https://github.com/jixoai/nsh-solid-glass/blob/main/…` URLs for README, AGENTS, the skill and its
  references, the INTEGRATION section anchors computed with GitHub's slug rule, research notes,
  `docs/ICONS.md` when present and the screenshots/licence); `llms-full.txt` inlines the skill, all
  listed references, README, a fixed set of INTEGRATION excerpts (Which layout, Motion/language,
  Liquid Glass controls, Style lint + Testing practice, Gates, What a consumer provides, this
  section), `research/testing-practice.md` and `docs/ICONS.md` when present — bounded to 150 KB
  (`MAX_FULL_BYTES`; the generator fails over it). The §6 migration-note history is indexed but not
  inlined. Both files are deterministic (no timestamps) and committed.
- **Docs site.** `scripts/publish-pages.sh` stages `llms.txt`, `llms-full.txt`, `skills/` and
  `docs/` at the gh-pages root alongside the packaged site (copied into the staged folder before
  `scripts/web-boot.mjs` runs; the boot script only reads `index.html`/`nsh.…js`/browser runtime and
  does not object to the extra root files). The live site then serves
  `https://nsh-solid-glass.jixoai.com/llms.txt`, `/llms-full.txt`,
  `/skills/nsh-solid-glass/SKILL.md`, `/skills/nsh-solid-glass/references/*.md`, `/docs/ICONS.md`
  and `/docs/screenshots/*` — the README, INTEGRATION.md, AGENTS.md
  and research notes stay GitHub blob links (not staged on the site). Build files that are regenerated from this repository
  (the `nsh package` runtime, `nsh.lock`-like caches) are not staged; the docs are copied verbatim.
- **Gate — `scripts/check-docs-distribution.mjs`** (+ `--self-test`): SKILL.md frontmatter
  (`name`, `description`), every reference listed in `SKILL.md` exists and every file under
  `skills/nsh-solid-glass/references/` is listed, `llms.txt` links map to real repo files (GitHub
  blob URLs parsed back to relative paths), `llms.txt`/`llms-full.txt` match `gen-llms.mjs --check`,
  `publish-pages.sh` stages `llms.txt`, `llms-full.txt`, `skills/` and `docs/` (and runs web-boot
  after), all 12 READMEs and this section mention the skill + `llms.txt`, `llms*.txt` byte counts
  match their files, and CI runs both checks + self-tests (`gen-llms --check`/`--self-test` and
  `check-docs-distribution`/`--self-test` in the verify job).
- **Non-goals:** no `src/sg/**`, theme, motion or runtime change; no `SG_VERSION` bump in the docs
  changes (`docs-agent-and-library-docs`, `docs-vitro-icon-standard`); `docs/ICONS.md` is shipped and
  linked/inlined by the generator, and the Liquid Glass implementation shipped in `sg-v2.14.0` (`feat-sg-liquid-glass-9376`).
  up as soon as the file exists.

### The `nsh add` audit

The official nsh docs (`https://nsh.dev/docs/nshm.md` "Using an nshm", `https://nsh.dev/docs/cli.md#nsh-add`)
let an app install a **TSX nshm** — a Git repository whose `nsh.json` carries `name`, `version`, an
`nsh` range and `exports` (specifier → entry file) — with `nsh add github:<owner>/<repo>[@<version>]`,
`nsh add <url> --tag <tag>` or `nsh add --path <dir>`. This repository was probed on 2026-12-31
(at tag `sg-v2.13.2`, the audited tag) with the pinned nsh **0.11.1 (`9b9260c`)** in scratch apps
under `/tmp` (headless `nsh check`/`nsh build`); the manifest facts below are unchanged in
`sg-v2.14.0`:

| Probe | Command | Result |
| --- | --- | --- |
| tag as a range | `nsh add github:jixoai/nsh-solid-glass@sg-v2.13.2` | `error … "sg-v2.13.2" is not a version requirement: unexpected character 's' while parsing major version number` — nsh parses Git version tags as semver after stripping one leading `v` (`crates/nsh-cli/src/nshm/fetch.rs` `tag_version`); this repo's tags are `sg-v2.13.2` |
| tag selector | `nsh add github:jixoai/nsh-solid-glass --tag sg-v2.13.2`; also `@^2.13.2`, `@2.13.2` | resolves the tag/commit, then `error nsh add: nsh.json and nsh.lock are unchanged: https://github.com/jixoai/nsh-solid-glass: "NSH Solid Glass" is not a package name` — an nshm's `nsh.json` `name` must match `[A-Za-z0-9_][A-Za-z0-9_+.-]*` (`is_package_name`, `crates/nsh-cli/src/nshm/dep.rs`); this app manifest is named `NSH Solid Glass` |
| app manifest as nshm | `nsh add --path <copy of this repo>` | same `"NSH Solid Glass" is not a package name` error |
| probe nshm manifest | a `/tmp` copy whose `nsh.json` adds `"name": "nsh-solid-glass"`, `"version": "2.13.2"`, `"nsh": "^0.11"` and `"exports": { "nsh-solid-glass": "src/sg/index.ts" }` to the existing app keys: `nsh add --path ../nsh-solid-glass` | `Added nsh-solid-glass v2.13.2 (../nsh-solid-glass) to dependencies`, `Import from "nsh-solid-glass"`; an app importing `AppShell`/`Btn`/`ShellItem` passes `nsh check` and `nsh build` **only with `"theme"` pointed at the theme** (`"../nsh-solid-glass/theme/solid-glass.json"`; without it `token("glass-control")`-style keys are missing from `Tokens` in the installed copy) |
| same probe from Git | `nsh add file://<git repo with a matching tag>` (`sg-v2.13.2` or `v2.13.2`) | `Added nsh-solid-glass v2.13.2 (…) to dependencies`; `nsh check`/`nsh build` pass once `theme/solid-glass.json` is copied into the app (a relative theme path cannot reach `~/.nsh/nshms/`) |
| app build on the probe copy | `nsh check` / `nsh build` in the copy | pass with `warn nsh.json: unknown key \`exports\`, ignored` — nsh decides "nshm manifest" by `exports`/`platform` or a `Cargo.toml` (`crates/nsh-cli/src/nshm/manifest.rs`) while the app loader warns on the unknown keys (`"nsh"` likewise) |

Exact blockers for `nsh add` in `sg-v2.13.2`, and what a future change would need: (1) a semver tag
series matching `nsh.json` `"version"` (`v2.x`/`2.x`) — or `--tag sg-v2.13.2` as the only documented
selector; (2) a package-name `name` (`nsh-solid-glass`) plus an `"nsh"` range and `"exports"` in
`nsh.json`, which today is an app manifest (adding the keys is possible without breaking the app —
the probe copy still checked/built with warnings — but changes the repo's own manifest and tag
layout, so it is out of scope here); (3) a theme story for installed apps (`nsh.json` `"theme"` of
an installed nshm cannot point relatively into `~/.nsh/nshms/`; the app must copy or vendor the
theme file); (4) the `nsh add` resolution also requires the tag's version string to equal the
manifest `version` (`crates/nsh-cli/src/nshm/resolve.rs` `says it is version`). Until all four exist
and are verified, the **git submodule + one local barrel** path above is the supported route and the
skill/generator/docs state that honestly (`llms.txt`, `skills/nsh-solid-glass/references/getting-started.md`).
No file in this repository's `nsh.json` was changed by the audit; the `/tmp` probe apps were
removed afterwards. The failed Git `nsh add` probes also leave an installed copy of this repository
at `~/.nsh/nshms/github.com/jixoai/nsh-solid-glass/<rev>/` plus git metadata under
`~/.nsh/nshms/.git/github.com/jixoai/` (nsh installs the nshm before the manifest check fails) —
remove that directory if a probe left it behind; the submodule/barrel route does not use it.

- **Migration notes for `sg-v2.9.12` (`fix-sg-progressive-blur-ramps`, PR #173, patch on top of `sg-v2.9.11`; no breaking change, no theme/motion/runtime/version change):** Public `ProgressiveBlur`/`buildRows`/`sidebarRampFor` keep their names and the
fallback rows are unchanged; what changes is the ramp look, the mask recipe, the reveal and the demo/Preview
ramp hosts.

- **Band masks (MagicUI gradient-blur).** `buildRows` emits, for layer k of count N (0-based, weakest first,
  blur `maxBlur / 2 ** (N - 1 - k)`): `linear-gradient(STRONG_EDGE, transparent k/N·100%, black (k+1)/N·100%,
  black (k+2)/N·100%, transparent (k+3)/N·100%)`; the last layer (k = N-1) drops the final stop
  (`transparent (N-1)/N·100%, black 100%`). Ids `dir:blur:count:k`, off layers (`blur(0px)`) and the
  fallback tint are unchanged. Example, N=8 `to top`: layer 0
  `linear-gradient(to top, transparent 0%, black 12.5%, black 25%, transparent 37.5%)`, layer 7
  `linear-gradient(to top, transparent 87.5%, black 100%)`.
- **Scroll-driven translate reveal.** `ProgressiveBlur` gains optional `reveal?: () => number` and
  `dir?: PBDirection`: the stack slides along its edge by pure `rampProgress` (top: `offsetY / height`
  clamped; bottom: `(contentHeight - offsetY - viewportHeight) / height` clamped; `always` → 1; fits/off/empty
  → 0) with `translate` and `motion(MOTION.base, MOTION.ease, "transform, opacity")` (reduced motion snaps).
  The root opacity stays 1 — an opacity below 1 on an ancestor of masked `backdrop-filter` layers turns it
  into a backdrop root and the blur stops sampling behind it. The reveal progress is exposed as
  `accessibilityValue.text` (`0.00`..`1.00`) on the ramp root; headless `app.layout` frames are pre-transform
  and `app.viewStyle` has no `translate`, so that text (or the pure helper) is the readable state.
- **Mounting.** New pure `rampMounted(input)` says whether the host keeps its stacks mounted: while the content
  overflows (`contentHeight > viewportHeight + 1`), or `always` with content; a fit, unmeasured host and `off`
  stay unmounted. `sidebarRampFor` still returns the boolean `{ top, bottom }` predicate. Shell sidebars
  (`useSidebarBlur` gains `mounted()`/`progress(dir, height)`; `SidebarBlurRamps` stays mounted while
  overflowing and slides by progress) and the PreviewPanel rail now keep both stacks mounted while the rail
  overflows: tests that asserted `shows(...) === false` at offset 0 / end should read the reveal progress
  (`app.accessibility("id:<ramp>").value`) at 0 / 1 instead; fits and `off` still unmount.
- **Host-surface grounding (replaces the removed overlay base Views).** A child `backdrop-filter` inside a
  translucent, backdrop-filtered parent (a `panel()` pane, `token("sidebar") + BLUR.pane`, `token("field")`)
  pulls the parent group's pale fill into every ramp layer and compounds it into a white haze (measured in
  Chromium: rail top band 185–202 vs 29–39 plain). The white haze is fixed at the host surface itself through
  `src/sg/ground.tsx`, never with injected overlay Views: `groundedFill(fill, ground)` paints an opaque
  `token("background")` ground with one flat `linear-gradient(token, token)` layer per fill/ground layer on the
  same element as the pane's `backdropFilter`; `groundedSurface(fill, blur, ground)` adds `blurStyle(blur)` through
  the central blur gate; `PageGroundProvider`/`pageGround()` pass the layers behind a page (the floating card's
  `card` fill). The PreviewPanel rail `Panel` (`groundedSurface(token("panel"), BLUR.pane, pageGround())`), the
  three shell sidebars (`groundedSurface(sidebarFill, BLUR.pane, [])`), the ProgressiveBlur page stages, the
  Layout page panels and the Preview `ProgressiveBlur` specimen (`groundedFill(...)`) ground their own host
  surface. The `rampBaseStyle` helper, `SidebarBlurBase` and all `*-blur-base-*` / `pb-stage-base` /
  `layout-blur-base-*` / `preview-blur-base` overlay Views are gone. Native system-material paths, the floating
  canvas, Mica and the opaque fallback keep their own surfaces.
- **Limits.** The ground is a token composite, so a host's surface tokens must match the measurable band; the
  Chromium numbers live in `research/liquid-glass.md` (§4.3). Windows draws the top `backgroundImage` gradient
  layer only for gradient text; on Windows web the ground stacks under the masked blur as CSS layers. Headless
  macOS + Chromium probes only; macOS AppKit re-capture is the reviewer's visual check.
