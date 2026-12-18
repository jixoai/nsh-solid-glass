# Proposal: ComponentsPreview as a standalone panel

Refs #3. Tracking #5.

## Why

An internal reference kit has a ComponentsPreview panel (a `ComponentsPreview` component and a `preview/` directory) that lets a
reviewer inspect real components by entry, variant and state. It is welded to the reference kit's components and design tokens and
cannot be dropped into nsh-solid-glass. This repo has hand-written gallery pages but no independent preview panel for
shadcn-nsh components across variants and states.

## What changes

- Add `src/preview/` as a self-contained preview package: a manifest (component entries, variants, states, support notes),
  a registry mapping entries to live renderers using Solid Glass `src/sg/ui.tsx` primitives and `src/sg/materials.ts`
  styles, and an embeddable `ComponentsPreviewPanel` component.
- Mount the panel as a freely reachable entry: a registry page (`id: "preview"`, reachable via nav and the URL route `?page=preview` on
  web/native; native hosts may also launch with `NSH_SG_PAGE=preview`) and a `ComponentsPreviewPanel` that can be embedded/toggled independently (no reference-kit tokens or
  components imported).
- Cover the available `nsh/base` components with variants and states (default, hover/focus/disabled/loading/empty/error
  where the component has a meaningful state), with live light/dark theme switching.
- Add unit tests for manifest integrity and selection/state resolution via `nsh test`; document the dependency boundary
  (preview → production sg/ui is allowed; production pages/sg must not import preview except the routing registry).

## Non-goals

- Porting the reference kit's manifest, registry generator, or design tokens.
- Reviewing components absent from the installed nsh 0.10.0 runtime (note the gap on the page instead).

## Success criteria

- `nsh check`, `nsh test`, `nsh build` pass.
- The panel is reachable independently on web and macOS and shows live entries across states/variants in both themes.
- No import of reference-kit files/tokens; `src/sg/**` and `src/shell/**` do not depend on `src/preview/**` (only the page
  registry imports the preview page).
