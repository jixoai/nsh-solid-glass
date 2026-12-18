# Integration contract — Solid Glass on nsh

This is the executable contract for consuming the Solid Glass layer from another nsh app. It mirrors
the cross-repo contract behind issue #17 and is kept true to this repository: every import path, command
and platform limit below is what the repo actually provides.

## 1. The public layer

The versioned public layer is exactly:

- `src/sg/**` — the entry `src/sg/index.ts`, materials, primitives, icons and progressive blur;
- `theme/solid-glass.json` — the pinned theme tokens;
- `INTEGRATION.md` — this contract.

`src/pages/**`, `src/shell/**`, `src/preview/**`, `App.tsx` and the tests are the demo gallery. They are
specimens, not a component library: do not import them, copy implementations out of them, or include
them in the public version.

`src/sg/index.ts` is the single import. It re-exports every public symbol once:

| Module | Public symbols |
| --- | --- |
| `src/sg/ui.tsx` | `Pane`, `Panel`, `PopoverPane`, `Btn`, `Chip`, `Field`, `Section`, `Demo`, `Divider`, `Kbd`, `Dot`, `Row`, `Swatch` |
| `src/sg/materials.ts` | `R`, `BLUR`, `cornerCurve`, `corners`, `pane`, `panel`, `popover`, `control`, `barSurface`, `field`, `primary`, `primaryDown`, `ink`, `well`, `knob`, `selected`, `hovered`, `pressed`, `badge`, `text` |
| `src/sg/Icon.tsx` | `Icon`, `IconName` |
| `src/sg/progressive-blur.tsx` | `ProgressiveBlur`, `buildRows`, `fallbackRows`, `nativeMode`, `backdropBlurAvailable`, `PBDirection`, `PBMode`, `PBRow`, `BuildOptions` |
| `src/sg/window.ts` | `APP_BAR_HEIGHT`, `RAIL_FULL_WIDTH`, `RAIL_ICON_WIDTH`, `RAIL_DRAWER_WIDTH`, `RAIL_COMPACT_BREAKPOINT`, `RAIL_DRAWER_BREAKPOINT`, `DOCK_HEIGHT`, `DOCK_RAMP_HEIGHT`, `railModeFor`, `railWidthFor`, `windowBarHeight`, `titleBarRoom`, `insetsLabel`, `contentPaddingFor`, `SizeClass`, `RailMode` |

`selected` and `pressed` are materials, not primitives; the barrel exports them once, from
`./materials`. `src/sg/lucide.ts` is the generated icon table behind `Icon`; it is implementation, not a
separate public surface.

## 2. Consume it: git submodule + one local barrel

This repo is not published to npm. Pin it as a git submodule at a tag:

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.0.0
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.0.0"
```

The first tag, `sg-v1.0.0`, is created on the merge commit of this document. Until it exists, pin the
merge commit explicitly — never a floating branch.

Create one thin barrel in the consumer and import only through it:

```ts
// src/ui/solid-glass.ts
export * from "../../vendor/nsh-solid-glass/src/sg/index";
```

```ts
import { Btn, corners, panel } from "./ui/solid-glass";
```

`ui.tsx`'s relative imports (`./Icon`, `./materials`, `./lucide`) resolve inside the submodule; no
copies or path rewriting are needed. Do not rely on a `tsconfig` `paths` alias until `nsh check` has
been run in the consumer with that alias — path mapping support has not been verified.

Theme wiring in `nsh.json`:

```json
{ "theme": "./vendor/nsh-solid-glass/theme/solid-glass.json" }
```

The demo's `window` block is for this demo shell; a consumer does not need it. The layer itself needs
no capabilities (no network, webview or process access).

Keep `tsconfig.json` as generated (`extends: "./.nsh/tsconfig.json"`, `include: ["**/*.ts", "**/*.tsx"]`);
the submodule's files are covered by `nsh check` through that include.

## 3. Theme and brand overrides

`theme/solid-glass.json` carries the shadcn light/dark `cssVars`, the Solid Glass `glass-*` material
tokens, and `brand` / `brand-foreground` / `brand-muted` / `link` / `status-*`. Colours reach components
through `token()`; materials in `src/sg/materials.ts` are the only surface source.

Do not edit the theme in place inside the submodule: it is hash-pinned to upstream
(`theme/solid-glass.lock.json`). Keep a consumer override instead:

- **Static override:** copy the base to the consumer's own theme file, change only the brand and extra
  tokens, and point `nsh.json` at that file.
- **Runtime compose:** `setTheme({ ...base, ...overrides })`. `setTheme` replaces the whole theme; it is
  not a deep merge, so pass a complete theme object. `setColorScheme("light" | "dark" | "system")`
  switches appearance; `token()` reads follow it with no component-level branch.

Override `brand`, `brand-foreground`, `brand-muted`, `link` and existing `status-*`. Do not change the
`glass-*` material tokens: that breaks the four Solid Glass rules and contrast. Keep the theme's radii
(14 card / 11 control) or use `R` and `corners()` consistently; see §7 for the web fit rule.

`primary-solid`/`mark-solid` (percentages) and `glass-blur`/`glass-blur-control` (filter lists) are
carried for upstream parity but are not exposed by `token()`, which returns colours, numbers and font
families. A consumer that needs them reads its own theme file.

## 4. Component inventory and what consumers still own

`nsh/base` 0.10.0 is a headless behaviour layer: 85 component exports — 80 const JSX components, 4
function JSX components (`Dialog`, `Input`, `NavPage`, `NavStack`) and the `AlertDialog` module — plus
the rich-text utilities. It includes Button, Input, Switch, Checkbox, Radio, Select, Combobox, Slider,
Tabs, Accordion, Dialog, Popover, Menu, Sheet, Toast, Tooltip, Table, DataTable, RichEditor, Editor,
DiffView, Tree, Calendar, DatePicker, ColorPicker, Carousel, Pagination, Command, DockArea,
ResizablePanel, SplitView, Toolbar, NumberInput and Toggle. They draw nothing until the consumer styles
their parts: a bare `Switch` or `Checkbox` is invisible by design, not a bug.

The public layer adds the Solid Glass recipes and 13 primitives on top of that. What it does **not**
provide is a styled composite kit. Keep these in the consumer first, rebuilt from the materials and
`nsh/base` parts:

- DataTable/table layout, collapsing header, diff/editor wrappers;
- command palette, combobox/select/calendar/date/color pickers built as product widgets;
- carousel, tree, pagination and `NavStack` navigation shells;
- resizable/sidebar/workspace shells, conversation/thread components, overlay control.

Those may be contributed back, but a contribution is a new OpenSpec change with an independent review
and a tag — never a copy from `src/pages/**`.

## 5. Platform matrix

Measured on this host: **macOS and web**. Documented-only from the installed nsh 0.10.0 types and docs:
Windows, Linux/GTK, iOS, Android, GPUI, TUI. Do not mark a platform verified without a run on that host.

| Target | Backdrop blur | Corners | Window chrome / safe areas | Fallback |
| --- | --- | --- | --- | --- |
| macOS 14+ | masked `backdropFilter` at its exact radius; `macos={{ backdrop }}` adds a system material | continuous native | hidden title bar + native `TitleBar`; `titleBar()` reports traffic-light room; safe areas 0 in a normal window | none needed |
| Web | CSS `backdrop-filter` + `mask-image` | continuous where CSS `corner-shape` exists, subject to the fit rule below | no window chrome; `TitleBar`/`titleBar()` report 0 | none needed |
| Windows 10 1809+ / 11 | filters including backdrop; `windows={{ backdrop }}` shows the system blur only through a transparent window | circular of the same radius | hidden title bar + native `TitleBar`; caption buttons right; safe areas 0 | circular corners, opaque window |
| Linux GTK 4.14+ | none | continuous | hidden title bar; GTK places window buttons; safe areas 0 | opaque tint (`nativeMode()` selects it) |
| iOS 15+ | masked blur at its exact radius; `ios={{ backdropMaterial }}` picks the system material | continuous native | no window chrome; app bar + `safeAreaInsets().top`; notch/home insets | none needed |
| Android 12+ | system material from API 31; radius approximated | continuous native | no window chrome; app bar + system-bar/cutout insets | system material |
| GPUI embed | none; `maskImage` is dropped too | circular of the same radius | host app owns the window; safe areas 0 | pass `mode: "fallback"` / `fallbackRows` |
| TUI | none (cells) | none | no window chrome; safe areas 0 | flat token colours; `ProgressiveBlur` opaque tint |

**Web fit rule.** nsh 0.10 web draws a continuous corner only when
`radius × 1.528 <= min(width, height) / 2`. A pill (`R.pill`, 999), or any view constrained by that
rule, falls back to a circular corner; a clip over `backdrop-filter`ed children can also keep the
circular shape (`nsh-curve-clip`). Do not claim that every web view is visibly superelliptical — the
style is set everywhere, and the backend draws it where the geometry allows.

**TUI caveat.** `Icon` is drawn on a Canvas, so it does not work in a terminal cell grid. A TUI host
must use text labels or character-level icons and call `ProgressiveBlur` in fallback mode. This is a
known gap, not a hidden degradation.

**GPUI caveat.** GPUI reports its host OS, so `nativeMode()` cannot detect it. Pass
`mode: "fallback"` to `buildRows` (or use `fallbackRows`) explicitly; GPUI draws neither backdrop blur
nor `maskImage` and draws circular corners.

## 6. Pins, tags and version policy

- **Public version:** `sg-v1.x` covers `src/sg/**` + `theme/solid-glass.json` only. `src/pages/**` and
  `src/shell/**` are demo code and are never part of the version.
- **Tagging:** `sg-v1.0.0` is created on the merged commit of this contract. Later public-surface changes
  go through an OpenSpec change, a PR, an independent review and a new tag; breaking changes are called
  out in this document's migration notes.
- **nsh runtime:** pinned to **0.10.0 (`138a434`)**, the published release. `nsh check`, `nsh test` and
  `nsh build` are the gate. nsh releases roughly weekly: run `node scripts/check-nsh-release.mjs`,
  re-test on an isolated branch with all gates and visual evidence, then bump the pin and the tag.
- **Upstream theme:** `theme/solid-glass.json` is transcribed from upstream at the commit in
  `theme/solid-glass.lock.json` (blob SHA, SHA-256, bytes, lines, license). Update with
  `node scripts/check-upstream-pin.mjs --check`, then `--update <ref>`, then reconcile the theme by hand;
  never let the submodule drift from the tag.

## 7. Gates and CI

Run the same gates locally and in the consumer:

```sh
nsh check
nsh test
nsh build
node scripts/check-neutrality.mjs
node scripts/check-corners.mjs
node scripts/check-corners.mjs --self-test
node scripts/check-upstream-pin.mjs --check   # network; --local is the offline sanity check
```

`.github/workflows/ci.yml` runs the same commands on `nsh` 0.10.0. GitHub Actions on the repository
owner's account currently cannot execute (a billing annotation), so the local runs and the evidence
under `.agents/reports/` are the record; the workflow is kept in sync for when it can run.

The corner gate covers `src/**/*.ts(x)`: every radius must come from `corners(...)` or sit in a style
object that also carries `borderCurve`/`cornerCurve`, and every class-ish string with a `rounded`
utility must carry `corner-squircle`. It understands template literals, conditional and multiline class
props, and per-corner radii; comments and prose are not styles. Do not repeat `borderCurve` beside
`...corners()` — the spread already carries it. Red paths are kept in `--self-test`.

## 8. Consumer migration slices

1. Add the submodule at a tag; point `nsh.json` at the Solid Glass base plus consumer overrides; create
   the thin barrel and an import gate that forbids direct old-kit token imports. Project the old colour
   and radius tokens onto Solid Glass tokens/materials while keeping the old component API.
2. Move the base primitives (Button, Input, Field, Badge, Switch, Checkbox, Radio, Progress, Kbd,
   Separator, Label, Spinner, Skeleton) one by one to materials plus `nsh/base` part styles; keep the
   existing props and tests.
3. Move overlay/navigation (Dialog, Popover, Menu, Select, Tabs, Accordion, Toast, Tooltip, Sheet) to
   `nsh/base` + materials.
4. Keep composite widgets in the consumer for now, reusing materials/theme; contribute the general ones
   back through a change.
5. Delete the old kit styles, token files and theme names; add an import/style gate and before/after
   screenshots to the consumer CI; close the migration issue.

## 9. What a consumer provides

1. A component inventory and priority (use §4 as the starting classification), plus plan and owner.
2. Final brand colours and the list of extra tokens, with the mapping to Solid Glass tokens.
3. A smoke job: import the vendored `src/sg/index`, run `nsh check` and `nsh build` (web at minimum,
   macOS if possible), and keep before/after screenshots as visual evidence.
4. A real harness page for each hard composite (DataTable, collapsing header, diff/editor, command
   palette, TUI view) so contributions can be compared.
5. Gaps as issues on this repository with an `owner/repo#` reference; reusable pieces are then added to
   the public layer through the change/tag process described above.
