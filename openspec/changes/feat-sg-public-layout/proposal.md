# Proposal: public layout entry (`src/sg/layout.tsx`)

Refs #22. Owner directive 2026-12-18: consumer apps use nsh-solid-glass's default layout rather than hand-writing a shell.

## Why

The demo shell `src/shell/AppShell.tsx` hard-codes the demo `pages/registry` nav, brand, chips and status. Consumers need the
same native window shell as a public, configurable component with brand/nav/header/content/footer slots, responsive rail/drawer,
system backdrops and ambient light, exported from `src/sg/index.ts` and tagged (`sg-v1.1.0`).

## What changes

- Add `src/sg/layout.tsx`: public glass `AppShell` component + `ShellItem`/`ShellBrand`/`AppShellProps` types; no
  dependency on demo pages/registry or demo copy. Slots: items/activeId/onNavigate, brand, title/subtitle,
  headerActions/headerMeta, children, statusLeft/statusRight/showStatusDock, railFooter, appearanceToggle,
  ambientLight, contentMaxWidth. Built-in responsive rail/drawer, TitleBar + per-platform backdrops, ambient
  light-1/2/3 pools, progressive-blur dock.
- Add `src/sg/native-shell.tsx`: public `NativeShell` for the macOS-native app shell in the native reference set
  (issue #381; fig2 expanded, fig3 collapsed). One full-width `TitleBar` with separate sidebar-vibrancy and toolbar fills;
  traffic lights in the sidebar's top band; ~192 pt expanded sidebar with grouped sections, counts, search slot,
  one rounded selected row and footer; collapse hides the sidebar and moves its 31 pt circular glass toggle into the
  toolbar; ~44 pt toolbar with 14/11 pt title/subtitle, full-pill action clusters, circular standalone actions and a
  31 pt search pill; distinct content surface; Windows puts first-level nav in a horizontal strip; narrow desktop
  keeps a drawer and a compact toolbar; phones use a 54 pt bottom bar (max 4 + More) with a 68%-height grouped More
  sheet and progressive-blur ramp. `AppShell` and `NativeShell` share the nav/brand/item contract; neither imports
  the demo registry.
- Demo `src/shell/AppShell.tsx` becomes a thin wrapper passing the demo registry/brand/chips/status to
  `src/sg/layout.tsx`; a demo-only `src/shell/NativeShellDemo.tsx` entry shows `NativeShell` for evidence. Demo
  behavior/tests stay intact.
- Export `AppShell`, `NativeShell` + types from `src/sg/index.ts`; extend barrel tests, INTEGRATION.md (public layer
  includes both layouts; when to use glass vs native; nsh.json window config; API examples), README/AGENTS
  public-layer wording.
- After review/merge tag `sg-v1.1.0`; notify consumer sessions.

## Success criteria

- `nsh check/test/build`, neutrality, check-corners, validate strict green; demo App tests pass; layout tests cover
  items/groups/navigation/defaults and NativeShell sections/counts/collapse/compact toolbar/Windows strip/mobile
  More.
- `src/sg/layout.tsx` and `src/sg/native-shell.tsx` have zero imports from `src/pages/**` or `src/shell/**`;
  `src/sg/index.ts` exports both layouts and their types.
- Independent review MERGE; tag `sg-v1.1.0`.
