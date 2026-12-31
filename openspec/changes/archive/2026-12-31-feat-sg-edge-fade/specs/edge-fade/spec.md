# edgeFade spec (immersive list edges)

## ADDED Requirements

### Requirement: edgeFadeMask pure recipe

`src/sg` MUST export a pure `edgeFadeMask` helper returning a `maskImage`
gradient string from fade percentages (top / bottom, each 0..100):
`linear-gradient(to bottom, transparent 0%, black <top>%, black <100-bottom>%,
transparent 100%)` with the transparent stop omitted when its fade is 0; it
MUST use only percentage stops (no `calc()`, no mixed units) so nsh's gradient
parser accepts it on every backend; invalid/negative/non-finite values clamp to
0; 0/0 yields `none`/undefined.

#### Scenario: both edges fade
- **WHEN** `edgeFadeMask({ top: 12, bottom: 18 })` is called
- **THEN** the result is a linear gradient with `transparent 0%`, `black 12%`, `black 82%`, `transparent 100%`

#### Scenario: at the top of the list
- **WHEN** the top fade is 0 and the bottom fade is 18
- **THEN** the mask starts opaque (`black 0%`) and fades only the bottom edge

#### Scenario: fitting list
- **WHEN** both fades are 0
- **THEN** no mask is applied (returns undefined / `none`)

### Requirement: EdgeFade wrapper applies the mask from the scroll state

A reusable `EdgeFade` component (exported) wraps a scrolling list viewport and
applies `maskImage: edgeFadeMask(...)` to its children using the same measured
overflow/offset facts as the sidebar ramps (`rampMounted`/`rampProgress`
semantics): top fade only once the content has left the top edge, bottom fade
only while content continues past the viewport, both mid-scroll; a fit and
`off` draw no mask; the mask is independent of blur availability.

#### Scenario: scrolling list edges
- **WHEN** an overflowing list is at the top edge
- **THEN** the bottom edge wears the fade mask and the top edge does not

#### Scenario: mid-scroll
- **WHEN** the list is scrolled between the edges
- **THEN** both top and bottom edges wear the fade mask

### Requirement: shells and PreviewPanel opt in with edgeFade

`AppShell`, `NativeShell`, `UnifiedShell` and the public `PreviewPanel` accept
an additive optional `edgeFade?: boolean` (default `false`, look unchanged when
omitted). When true the scrolling nav/list viewport wears the edge mask; it
stays on when `sidebarBlur="off"`, and on blur-less hosts (Linux, Android in
nsh 0.11.1) the mask still draws (only GPUI drops `maskImage`, documented).
Demo shells enable it; Preview shell specimens offer an `edge-fade` variant and
the `ProgressiveBlur` page demonstrates it.

#### Scenario: opt-in off by default
- **WHEN** a consumer mounts a shell/PreviewPanel without `edgeFade`
- **THEN** no mask is applied (existing screenshots/tests unchanged)

#### Scenario: opt-in on
- **WHEN** `edgeFade` is true on an overflowing nav
- **THEN** the nav viewport's `viewStyle` / source shows the maskImage gradient
