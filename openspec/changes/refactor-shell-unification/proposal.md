# Change: unify the shell layer — one shared core, three clear skins (breaking allowed)

## Why

Owner (2026-12-21): the shell layer has accumulated three independent layouts
(`AppShell` 951 lines, `NativeShell` 1265 lines, `UnifiedShell` 490 lines) with
duplicated helpers (`selectedPane`, `sidebarFallbackTint`, `sidebarRampRows`,
`brandMark`, `appearanceButton`/`appearanceCircle`, sidebar scroll/header
measurement, floating-canvas frame + panels, content scroll/page-stack/status
plumbing, PageStack wiring) and inconsistent contracts:
- `contentMode` means `"padded" | "fullBleed"` on `AppShell` but `"scroll" |
  "fill"` on `NativeShell`.
- Status area: `AppShell` has `statusLeft`/`statusRight` + `showStatusDock` (a
  34 pt glass dock + ramp), `NativeShell` has a single `statusBar`, `UnifiedShell`
  has none.
- Prop parity gaps: `NativeShell` has no `onCollapsedChange`; `AppShell` ignores
  `ShellItem.count` and has no `sidebarSearch`/`toolbarLeading`/`toolbarActions`/
  `toolbarSearch`/`secondaryNav`/`mobileNav`/`windowBackdrop`; `UnifiedShell`
  has no `contentMode`/`sidebarBlur`/`floatingCanvas`/`statusBar`/mobile path.
- The three names (Glass Shell / Native Vibrancy / Unified Toolbar) are described
  only in prose in INTEGRATION; the demo uses `AppShell floatingCanvas`, which is
  opt-in and hidden at the end of the Preview rail, so consumers keep seeing the
  old classic branch and cannot tell which layout is "ours".
- The Owner explicitly allows breaking changes to clean this up.

## What changes

1. **Shared core module** `src/sg/shell-core.tsx` (internal, not necessarily
   re-exported; or exported helpers if they clean the public surface) holding the
   logic the three shells repeat today: `selectedPane()`, `shellBrandMark()`,
   `useSidebarScroll`/sidebar height measurement + `sidebarRampRows`, appearance
   toggle helper, sidebar fallback tint, floating-canvas frame (`chromeStyle`,
   `floatingPadding`, `floatingSurface` card + optional right/bottom panels), the
   content scroll + `PageStack` + ambient-light wrapper, and the status area
   primitives. The three shells keep their distinct chrome/skins (title-bar
   layout, rail vs sidebar vs binary sidebar, responsive modes) but delegate the
   shared parts, shrinking duplication and keeping one motion/token/corner source.
2. **Unified contract** (breaking allowed; update INTEGRATION/AGENTS/tests and
   add migration notes for the next major/minor tag):
   - One `contentMode` union across shells (e.g. `"padded" | "fill"` — or keep
     both with a documented alias and emit a deprecation note); pick the clearest
     name and apply it to all three.
   - One status contract: unify `statusLeft`/`statusRight`/`showStatusDock` vs
     `statusBar` (e.g. a `status` slot group supported by all three; `AppShell`
     dock styling stays its skin, `NativeShell`'s slim row stays its skin;
     `UnifiedShell` gains the same slot). Preserve the existing testIDs the demo
     tests rely on or update tests in the same change.
   - Complete prop parity where it is cheap and meaningful: `NativeShell`
     `onCollapsedChange`; `AppShell` honours `ShellItem.count`; allow
     `floatingCanvas`/`sidebarBlur` in `UnifiedShell` only if it composes cleanly
     (otherwise document why it does not, in the matrix); decide a consistent
     rule for layout-specific slots (`sidebarHeader`/`sidebarSearch`/
     `toolbarLeading`/`toolbarActions`/`toolbarSearch`/`secondaryNav`/`topBar`/
     `topBarPlacement`/`mobileNav`/`windowBackdrop`) — either cross-wire where
     natural or state explicitly in the layout matrix that they belong to one
     skin.
   - `ShellLabels`: one shared label set covers all three.
3. **Clear taxonomy docs**: rewrite INTEGRATION "Which layout" into a compact
   decision matrix: when to pick `AppShell` (Glass Shell / Floating Canvas),
   `NativeShell` (Native Vibrancy), `UnifiedShell` (Unified Toolbar), with one
   short example and the prop table showing shared vs skin-specific props;
   update AGENTS.md and README shell descriptions if names change.
4. **Preview/Composition clarity**: make the Preview `shell` category ordering
   or naming explain the relationship (e.g. `AppShell` variants labelled
   `Classic (Glass Shell)`, `Floating canvas`, …; or add a `shell` category
   summary note) so a consumer sees the floating canvas is the demo's skin. Do
   not break the existing `?entry=`/`?variant=` deep links (keep variant ids).
5. **Tests/gates**: keep all existing headless behavior tests passing after the
   contract change; add tests for the shared core (sidebar blur parity,
   floating canvas in all shells where supported, status slot parity,
   onCollapsedChange), and run the full gate suite. `check-kit-coverage` allowlist
   must stay consistent if new public helpers are exported; if shared helpers
   stay internal (`src/sg/shell-core.tsx` not exported from barrel) no coverage
   change is needed, but whatever is exported must be catalogued.

## Impact

Breaking public shell API allowed (documented migration note); demo wrappers,
preview specimens, tests, INTEGRATION/AGENTS. No theme or nsh runtime change.

## Non-goals

- No visual redesign of the three skins beyond bug fixes already in flight
  (edge ramps / scrollbar gutter PRs land separately and this change must rebase
  onto them).
