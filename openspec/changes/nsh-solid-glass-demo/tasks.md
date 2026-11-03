# Tasks

## Foundation

- [x] Transcribe `solid-glass.css` tokens into `theme/solid-glass.json` (light + dark, custom `glass-*` tokens).
- [x] Material layer (`src/sg/materials.ts`): panel, card, popover, control, field, primary, ink, well, knob, selected, hover, badge.
- [x] Primitives (`src/sg/ui.tsx`): Pane, Panel, PopoverPane, Btn, Chip, Field, Section, Demo, Divider, Kbd, Dot, Row, Swatch.
- [x] Shell: glass rail, glass header, one scroll surface, live appearance toggle.
- [x] Icon set (Lucide, Canvas-rendered).

## Gallery

- [x] Overview: verdict, live swatches, translation rules, platform matrix.
- [x] Controls: Button, Switch, Checkbox, Radio, Progress, Input.
- [x] Forms: Input patterns, validation, select-style disclosure, submit states.
- [x] Overlays: Popover, Tooltip, Sheet, AlertDialog, Menu/ContextMenu, Toast.
- [x] Navigation: Tabs, Collapsible, side navigation, breadcrumb.
- [x] Collections: Table, DataTable, list density, empty/loading states.
- [x] Editors: Editor, DiffView, TextView.
- [x] Layout: ResizablePanelGroup, DockArea.
- [x] Text & Type: type scale, inline spans, truncation, CJK.
- [x] Media: Image, Canvas, Shader, Video/WebView.
- [x] Platform matrix: exact blur support per target.

## Center screens

- [x] Store: category bar, search, component cards, install state machine.
- [x] Detail: component detail dialog, version, changelog, actions.
- [x] Settings: data root, autostart, updates, diagnostics.
- [x] Downloads: active queue, progress, failures, retry.

## Verification

- [x] `nsh build` green.
- [x] Web build packaged and deployed to `alpha-nsh-solid-glass.fde2e.com`.
- [x] macOS native screenshots of every page.
- [x] HTML acceptance report with step commentary and assertions.
- [x] Platform gap list (Linux/GTK, GPUI) recorded.

## Stretch (completed after the first pass)

- [x] Source-built runtime (75 exports) so every component is covered.
- [x] `Coverage` page mapping each part to its live page.
- [x] Report and demo deployed to `alpha-nsh-solid-glass.fde2e.com`.
