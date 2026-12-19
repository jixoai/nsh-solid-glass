# panel-tabs Specification Delta

## ADDED Requirements

### Requirement: Orientation-aware tabs with overflow

`Tabs` SHALL accept `orientation` (`"horizontal"`, the default, or `"vertical"`) and a `scrollable` flag. In
vertical orientation the tab list SHALL lay its tabs out in a column with the indicator inset on the left and
right; the underline variant SHALL draw its line at the start. With `scrollable`, the list SHALL sit in a native
scroll view without a scrollbar and with fading edges, and SHALL scroll when it outgrows its `style` width or
height. Without either prop the existing pill and underline output, indicator motion and layout SHALL be unchanged.

#### Scenario: Vertical tab list

- **WHEN** a `Tabs` with two items sets `orientation="vertical"`
- **THEN** the second tab is laid out below the first, the selected indicator is inset on both sides, and selection
  reports the same ids

#### Scenario: Overflowing horizontal strip

- **WHEN** a `scrollable` `Tabs` is narrower than its items
- **THEN** the strip scrolls horizontally and the last tab moves from clipped to visible

### Requirement: Multi-instance panel tabs

`PanelTabs` SHALL render a tab strip from `tabs` and a controlled `value`/`onChange`, with optional `onAddTab`
and `onCloseTab`. A tab with `dirty` SHALL show a dot and SHALL be named as modified to assistive technologies.
A tab with `closable` SHALL show a close button; `closable` defaults to true when `onCloseTab` exists. Pressing a
close button SHALL close that tab and SHALL NOT select it. `renderPanel(tab)` SHALL render each panel; with
`keepMounted` (default true) every visited panel SHALL stay mounted and SHALL be hidden (`display: none`), inert
(`pointerEvents: none`) and absent from the accessibility tree while inactive. With `keepMounted={false}` an
inactive panel SHALL unmount.

#### Scenario: Close does not switch tabs

- **WHEN** Overview is selected and the user closes Notes
- **THEN** Notes is removed and Overview stays selected

#### Scenario: Hidden panel keeps its state

- **WHEN** a panel's own counter is incremented, another tab is selected, and the first tab is selected again
- **THEN** the counter still shows its incremented value, and while hidden the panel is not in the accessibility
  tree and cannot take presses

### Requirement: Orientation toggle, overflow reveal and keyboard

`PanelTabs` SHALL accept `orientation` and `onOrientationChange`; when the callback exists (and
`showOrientationToggle` is not false) it SHALL show a toggle named by `labels.orientation` with the current
orientation as its value. The strip SHALL scroll natively at either orientation, fade its edges and bring the
selected tab and a newly added tab into view. Arrows, Home/End, Space and Return SHALL keep the runtime tab-list
semantics, while add, close and orientation SHALL be separate focusable buttons that respond to Space/Return. No
i18n import SHALL exist in the kit; every string SHALL come from `PanelTabsLabels`, defaulting to English, and a
partial `labels` SHALL override only the keys it names.

#### Scenario: Selected tab revealed

- **WHEN** the user selects the last of twelve tabs in a narrow strip with End
- **THEN** the strip scrolls until that tab is no longer clipped, at both orientations

#### Scenario: Accessible close and add

- **WHEN** the keyboard focus enters the tab list and the user tabs to the close button or the add button
- **THEN** Space or Return closes the tab or adds and selects a new one, with the tab list's arrow keys still
  moving selection
