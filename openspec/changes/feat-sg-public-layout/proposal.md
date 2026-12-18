# Proposal: public layout entry (`src/sg/layout.tsx`)

Refs #22. Owner directive 2026-12-18: consumer apps use nsh-solid-glass's default layout rather than hand-writing a shell.

## Why

The demo shell `src/shell/AppShell.tsx` hard-codes the demo `pages/registry` nav, brand, chips and status. Consumers need the
same native window shell as a public, configurable component with brand/nav/header/content/footer slots, responsive rail/drawer,
system backdrops and ambient light, exported from `src/sg/index.ts` and tagged (`sg-v1.1.0`).

## What changes

- Add `src/sg/layout.tsx`: public `AppShell` component + `ShellItem`/`ShellBrand`/`AppShellProps` types; no dependency on demo
  pages/registry or demo copy. Slots: items/activeId/onNavigate, brand, title/subtitle, headerActions/headerMeta, children,
  statusLeft/statusRight/showStatusDock, railFooter, appearanceToggle, ambientLight, contentMaxWidth. Built-in responsive
  rail/drawer, TitleBar + per-platform backdrops, ambient light-1/2/3 pools, progressive-blur dock.
- Demo `src/shell/AppShell.tsx` becomes a thin wrapper passing the demo registry/brand/chips/status to `src/sg/layout.tsx`;
  demo behavior/tests stay intact.
- Export `AppShell` + types from `src/sg/index.ts`; extend barrel tests, INTEGRATION.md (public layer now includes layout;
  nsh.json window config; API example), README/AGENTS public-layer wording.
- After review/merge tag `sg-v1.1.0`; notify consumer sessions.

## Success criteria

- `nsh check/test/build`, neutrality, check-corners, validate strict green; demo App tests pass; new layout tests cover
  items/groups/navigation props.
- `src/sg/layout.tsx` has zero imports from `src/pages/**` or `src/shell/**`; `src/sg/index.ts` exports AppShell/types.
- Independent review MERGE; tag `sg-v1.1.0`.
