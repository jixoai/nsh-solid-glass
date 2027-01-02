# Button head/tail icon slots + rounded-end optical padding (issue #225)

## ADDED Requirements

### Requirement: Button head and tail slots accept a Lucide name or a custom node

`Button` (`icon`, `iconRight`), `IconButton.icon`, `Btn` (`icon`, additive `iconRight`) and
`LiquidButton` (fallback and native tiers) MUST accept `ButtonIcon = IconName | JSX.Element`. A
string `IconName` MUST render through `Icon` with the same size and tint as before. A custom node
MUST render as-is inside a fixed `metrics.icon` box (`width: height: size`, centred,
`flexShrink: 0`, `pointerEvents: "none"`) so the host button keeps the press. Slot order MUST stay
`leading`, `icon`, `label`, `children`, `iconRight`, `trailing`; `leading`/`trailing` stay
unwrapped arbitrary nodes. While `loading`, the spinner MUST take only the `icon` slot and
`iconRight` MUST keep rendering.

#### Scenario: custom nodes at both ends render in the fixed icon box
- **WHEN** `Button` renders a label with a custom View on `icon` and another on `iconRight`
- **THEN** the head box sits left of the label, the tail box right of it, both are the md 16 pt box, and the custom marks are centred inside them

#### Scenario: a string IconName still draws through Icon
- **WHEN** `Button` receives `icon="check"` and `iconRight="chevron-right"`
- **THEN** no custom-node box testID exists for either slot and the button keeps its md 34 pt height

#### Scenario: loading replaces only the head icon
- **WHEN** `Button` is `loading` with `icon` and `iconRight` custom nodes
- **THEN** the head custom node is not rendered, the spinner sits in the head slot, and the tail custom box and mark still render right of the label

#### Scenario: IconButton takes a custom node
- **WHEN** `IconButton` receives `icon` as a custom node at md
- **THEN** the node renders in the 16 pt box centred inside the 32 pt square button and the button keeps its 11 pt radius

### Requirement: opticalEndInset is a pure exported geometric helper

`opticalEndInset(radius, height, contentHeight)` MUST return the whole-point horizontal inset a
rounded end takes away from the straight edge at the content's top/bottom edge: with
`cap = min(radius, height / 2)`, `content = min(contentHeight, height)`, `top = (height - content)
/ 2`, `depth = max(0, cap - top)`, return `round(cap - sqrt(max(0, cap² - depth²)))`. Non-finite or
non-positive inputs MUST return 0. It MUST be exported from the barrel through `kit/base.tsx`,
allowlisted in `check-kit-coverage.mjs`, and never exported from `src/sg/button-slots.tsx`
directly.

#### Scenario: the pure table
- **WHEN** `opticalEndInset` is called with (20, 40, 18), (20, 40, 21.3), (11, 34, 16.8), (11, 28, 15), (11, 40, 18)
- **THEN** it returns 2, 3, 0, 1, 0 respectively; non-finite and non-positive inputs return 0; content taller than the button clamps to the button height and a radius above half-height clamps to half-height

### Requirement: Button and Btn wear per-end optical padding and a pill shape

`Button` and `Btn` MUST accept additive `shape?: "control" | "pill"` (default `"control"`).
`"pill"` MUST spread `corners(R.pill)`; `"control"` keeps `corners(R.control)`. Each horizontal
end MUST carry `paddingLeft`/`paddingRight` from `buttonEndPadding`: an empty end keeps the base
padding; a control end is `base + opticalEndInset(11, height, contentHeight)`; a pill icon end is
`round(max(0, height / 2 - iconSize / 2))`; a pill content end is `base + opticalEndInset(height /
2, height, contentHeight)`. `contentHeight` MUST be `max(fontSize * 1.2, iconSize)` — the real laid-out label line box (the label sets no lineHeight). `Btn` MUST use its natural layout height (sm 25, md 33) and optical height `round(content + 2 * padY)` (sm 24, md 33) for the padding. `LiquidButton`
MUST map `shape: "capsule"` to pill geometry (fallback and native) and `"rounded"` to control.
The capsule radius spread MUST remain last in every style array.

#### Scenario: measured md pill vs control gaps
- **WHEN** `Button` md renders a label with `icon="check"` in `shape="pill"` and in `shape="control"`, and a label-only pill and control
- **THEN** the pill icon end is 9 pt and the pill content end 16 pt (label starts at 32, right gap 16); the control ends are 14 pt (label starts at 37); a label-only control has 14/14 and a label-only pill 16/16; a pill right icon leaves 32 pt after the label; a `leading` mark sits 16 pt from the pill's left edge

#### Scenario: measured sm and lg gaps
- **WHEN** `Button` sm/lg render `icon` + label in both shapes
- **THEN** sm: pill label starts at 26, right gap 12; control starts at 11+14+5 and right gap 11; lg: pill label starts at 37, right gap 20; control starts at 18+18+8 and right gap 18

#### Scenario: a pill with only an icon keeps its base end
- **WHEN** `Button` renders only `icon="check"` at md in both shapes
- **THEN** the pill is 39 pt wide (9 + 16 + 14) and the control 44 pt (14 + 16 + 14)

#### Scenario: Btn takes the same slots and shape
- **WHEN** `Btn` renders custom head/tail nodes, `shape="pill"`, and sm content
- **THEN** the boxes are 16 pt, md control ends are 14, pill content ends 16, pill icon end 9 (label starts at 9+16+6), sm ends are 12, natural heights sm 25 / md 33 and optical heights sm 24 / md 33

### Requirement: LiquidButton carries custom nodes and the capsule shape through both tiers

`LiquidButtonProps` MUST omit `shape` from `ButtonProps` and declare its own `LiquidShape`. On the
fallback path `LiquidButton` MUST pass `shape={shape === "capsule" ? "pill" : "control"}` to
`Button` (capsule radius 999, rounded 11); on its native tier it MUST compute the same per-end
padding and render both icons through `IconSlot`. `liquidButtonControl` MUST keep receiving
`shape`.

#### Scenario: fallback capsule maps to pill
- **WHEN** `LiquidButton` runs its fallback at md with `glass="off"`, default capsule and a custom head/tail
- **THEN** its radius is 999, the head box sits 9 pt from the left edge, the tail 9 pt from the right, gaps 7; an explicit `rounded` button is 11; an icon-only capsule is 39 pt wide

#### Scenario: native macOS 27 tier keeps the mapping
- **WHEN** `LiquidButton` runs the interactive native tier at md with custom head/tail
- **THEN** the custom boxes render at 16 pt with the same 9 pt icon ends and 7 pt gaps, capsule radius 999 and rounded 11
