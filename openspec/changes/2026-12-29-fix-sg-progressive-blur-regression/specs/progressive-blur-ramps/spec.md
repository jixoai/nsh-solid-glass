# Progressive blur ramps spec (regression fix)

## Requirement: no injected base overlay Views
- **WHEN** a ramp host stores a translucent fill and draws an in-app `backdropFilter`
  **THEN** the host surface itself is grounded (`groundedFill`/`groundedSurface` from `src/sg/ground.tsx`: opaque `token("background")` ground plus the fill as flat `linear-gradient` layers on the same element), and no `*-blur-base-*` / `pb-stage-base` / `layout-blur-base-*` / `preview-blur-base` overlay View exists anywhere in the source or in the rendered DOM.

## Requirement: MagicUI algorithm fidelity
- **WHEN** `buildRows({ count: 8, maxBlur: 64, dir, mode: "blur" })` runs
  **THEN** it matches `/tmp/magicui-pb.tsx`: blurs `[0.5, 1, 2, 4, 8, 16, 32, 64]`, layer k mask `linear-gradient(axis, transparent k*12.5%, black (k+1)*12.5%, black (k+2)*12.5%, transparent (k+3)*12.5%)`, last layer `linear-gradient(axis, transparent 87.5%, black 100%)`, `to top`/`to bottom`/`to left`/`to right` axes; fallback unchanged.

## Requirement: page ground context for page-scoped panes
- **WHEN** a page hosts a grounded pane inside a shell
  **THEN** `PageStack` takes `ground?: () => readonly string[]` and wraps both the live `renderPage(id)` page and the outgoing clone in `PageGroundProvider` (lazy function child — an eager element is evaluated in the parent context and reads `pageGround()` as `[]`), `PagedContent`/`FilledContent` pass `ground={props.ground ?? (() => [])}`, and the shells pass `floating ? [token("card")] : []` (AppShell) or `floating ? [token("card")] : [contentFillFor()]` (NativeShell/UnifiedShell); `groundedFill(token("panel"), pageGround())` then composites the floating card's fill under the pane fill over the opaque background (rail Panel shows 2 gradient layers; page readout `ground=1`).

## Requirement: tests and gates
- **WHEN** the change lands
  **THEN** 715 tests / 77 files pass (`nsh check`, `nsh test .`, `nsh build`); contract gate rule (w) probes the MagicUI masks, host grounding and the PageStack ground wrapping (and rejects a resurrected `rampBaseStyle`/`SidebarBlurBase`/base View or a dead `PageGroundProvider` child) with `--self-test` 705 checks; `sidebar-blur.test.tsx`, `preview/panel.test.tsx`, `native-shell.test.tsx`, `unified-shell.test.tsx` assert no base Views and opaque grounded sidebar backgrounds; no theme/motion/runtime/version change.
