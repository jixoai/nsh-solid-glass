# Batch 2 Layout and Navigation Wrappers Specification Delta

## ADDED Requirements

### Requirement: SplitView keeps native split behaviour under an SG surface

`SplitView` SHALL wrap `nsh/base` `SplitView` and forward `columnVisibility`, `sidebarWidth`, `contentWidth`, `sidebar`, `content`, `detail` and `onColumnVisibilityChange` unchanged. The wrapper SHALL only add the Solid Glass panel surface (`panel()`) with continuous corners through `corners(R.card)` underneath the caller's `style`; the runtime SHALL keep column layout, compact collapse and the controlled visibility contract.

#### Scenario: controlled visibility

- **WHEN** the caller changes `columnVisibility` and the runtime reports `onColumnVisibilityChange`
- **THEN** the visible columns follow the controlled value and the reported change reaches the caller

### Requirement: DockArea preserves the native dockable workspace

`DockArea` SHALL wrap `nsh/base` `DockArea`, forwarding `layout`/`defaultLayout`, `panels`, `renderPanel`/`renderTab`/`render*` callbacks, callbacks and the `ref`. The kit SHALL supply SG part styles (panel frame, glass tab bar and tab classes, content, hairline handles with pill thumbs, brand-tinted drop indicator, dock and compact drawer/sheet/backdrop surfaces) merged under the caller's `<part>Style` overrides and `tabClass`.

#### Scenario: controlled layout and ref actions

- **WHEN** the runtime reports `onLayoutChange` or the caller invokes ref methods (`toggleDock`, `selectPanel`, …)
- **THEN** the layout stays controlled by the caller and the dock's open/selected state follows the runtime

### Requirement: NavStack, NavPage and createNavStack keep routes and headers

`NavStack` SHALL wrap `nsh/base` `NavStack` over a `createNavStack` state, keeping `push`/`pop`/`replace`/`remove`/`onChange` and adding an SG page background surface. `NavPage` SHALL forward desktop `header`/iOS-Android header props and callbacks, adding the SG page surface and token-coloured default `headerStyle` that a caller's `headerStyle` overrides. `createNavStack` SHALL be re-exported from the kit without reimplementation.

#### Scenario: push and pop with headers

- **WHEN** routes are pushed and popped through the nav state
- **THEN** each page renders its `NavPage` header and content and the route change is reported

### Requirement: TitleBar is a standalone SG window bar

`TitleBar` SHALL wrap `nsh/base` `TitleBar`, forwarding children and host props and adding the shell bar height (`windowBarHeight` on desktops, `APP_BAR_HEIGHT + safeAreaInsets().top` off them), the `barSurface("bottom")` fill/blur/hairline on fallback backends and the native title-bar material (`titlebar`/`blur`/`thick`) on macOS/Windows/iOS. Window drag, double-click and control insets SHALL stay the runtime's; `style` overrides the bar's style.

#### Scenario: fallback bar and native material

- **WHEN** `nativeGlass={false}` is passed or the platform has no system material
- **THEN** the bar paints the token `barSurface` fill; on a native platform without the override it sets the backdrop material

### Requirement: Accordion parts are public and keep Accordion behaviour

`AccordionHeader`, `AccordionItem`, `AccordionTrigger` and `AccordionPanel` SHALL be exported from the kit and wrap the corresponding `nsh/base` accordion parts with the Solid Glass row recipe (hover/press/expanded/disabled styles, inset focus ring, continuous 9 pt corners, shared motion) and panel motion, forwarding `style` and state overrides. `Accordion` SHALL keep its existing items API, open/change behaviour, disabled cascade and tests.

#### Scenario: composed accordion with parts

- **WHEN** sections are composed with `AccordionItem`, `AccordionHeader`, `AccordionTrigger` and `AccordionPanel` inside a native `Accordion`
- **THEN** triggers expand and collapse their items, report `aria-expanded`, disabled items refuse presses, and the readout follows the open values

### Requirement: Menu exposes the native menu in the SG popup

`Menu` SHALL wrap `nsh/base` `Menu`, forwarding every native prop and defaulting `popupStyle` to the SG popover pane (`popover()`, `popupMotion()`, minimum width/padding merged with caller `popupStyle`), `popupStartingStyle`/`popupEndingStyle` to `POPUP_START`/`POPUP_EXIT` and `backdropStyle` to the kit backdrop tint. `DropdownMenu`, `ContextMenu`, `MenuItem` and `MenuSeparator` SHALL keep their existing behaviour.

#### Scenario: choose an item

- **WHEN** the menu trigger is pressed and an item is selected
- **THEN** the item's `onSelect` runs, the menu closes and the runtime keeps placement/focus/keyboard behaviour

### Requirement: Preview catalog, docs and tests cover every new export

Every new public value export SHALL appear in `src/preview/manifest.ts` `covers`, have a live specimen in `src/preview/specimens/batch2.tsx`, be named in `INTEGRATION.md` and be named in a test file; the preview locale keys SHALL exist in both en and zh-CN with identical key trees and placeholders. `check-kit-coverage`, `check-i18n`, `check-corners`, `check-motion` and `check-neutrality` SHALL pass.
