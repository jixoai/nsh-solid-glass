# Tasks: Solid Glass polish + en/zh-CN i18n

Refs #30. Implementer subagents; MainAgent orchestrates; independent review before merge.

## Slice 1 — Foundation: icon, motion/concentric helpers, controls layer, page transition

Files (owner: foundation subagent; evidence `.agents/reports/2026-12-18-sg-polish-i18n/s1/`):
`assets/**`, `nsh.json`, `src/sg/motion.ts`, `src/sg/brand.tsx`, `src/sg/controls.tsx`,
`src/sg/page-transition.tsx`, `src/sg/materials.ts`, `src/sg/ui.tsx`, `src/sg/layout.tsx`,
`src/sg/native-shell.tsx`, `src/sg/index.ts`, `src/sg/*.test.ts(x)`, `src/pages/Controls.tsx`,
`src/shell/AppShell.tsx`, `src/shell/NativeShellDemo.tsx`, `App.tsx`.

- [ ] 1.1 Icon: design `assets/icon-macos.png` (1024, transparent canvas, 824 artwork inset) and
      `assets/icon.png` (full-bleed squircle) from a tracked SVG source; wire `nsh.json` `"icon"`
      per platform (`macos` inset, `web`/`windows`/`linux`/`ios`/`android` full-bleed); add
      `GlassMark` native brand component (tokens only, `corners()`) and use it in both layouts and
      demo brand; verify `nsh package --target web` emits favicon/apple-touch-icon/manifest icons.
- [ ] 1.2 Add `src/sg/motion.ts`: `MOTION` (fast 120, base 150, medium 200, slow 240, page 240,
      ease `ease-out`, float `cubic-bezier(0.22, 1, 0.36, 1)`, spring), `motion()` style helper,
      `concentric(outer, inset)` helper; export from `src/sg/index.ts`; unit tests.
- [ ] 1.3 Add `src/sg/controls.tsx` normalized Solid Glass parts/primitives (switch, checkbox,
      radio/radio row, field frame, number input, OTP input, progress, slider as applicable) with
      concentric radii, transitions and focus states; update `ui.tsx` `Btn`/`Field`/`Kbd` and other
      primitives to use motion tokens and concentric radii. Controls page uses these primitives.
- [ ] 1.4 Fix `Controls.tsx`: rebuild NumberInput specimen (framed field, concentric steppers,
      focus ring, hover/press transitions) and OtpInput specimen (6 cells / 2 groups, focus ring,
      filled state, caret, complete state, transitions); center RadioGroup rows/rings; add
      `App.test.tsx` interactions for the Controls page.
- [ ] 1.5 Add `src/sg/page-transition.tsx` and wire into both layouts/shell wrappers: route changes
      pair leaving and entering page containers with `sharedBounds`/`sharedTransition`; alternate
      down/up direction; animate opacity + vertical travel + `filter: blur()` (BlurIn/BlurOut,
      ~16–18px to 0) with `transitionProperty` filter/opacity/transform; scroll reset; reduced
      motion honoured; tests for direction toggle and page swap.
- [ ] Acceptance: `nsh check`, `nsh test`, `nsh build`, neutrality, corners; web + macOS screenshots
      of Controls and an in-progress page switch captured for review.

## Slice 2 — i18n infrastructure (owner: i18n subagent; evidence `s2/`)

Files: `locales/common.en.yml`, `locales/common.zh-CN.yml`, `src/sg/i18n.ts` (or `language.tsx`),
`src/pages/registry.ts`, `src/sg/layout.tsx` + `src/sg/native-shell.tsx` language slots,
`src/shell/AppShell.tsx`, `src/shell/NativeShellDemo.tsx`, `nsh.json` `locales`, docs/tests.

- [ ] 2.1 Add `nsh/i18n` locale files (`en`, `zh-CN`) with keys for shell/nav/page metadata/common
      labels; declare `"locales": ["en", "zh-CN"]` in `nsh.json` if needed.
- [ ] 2.2 Add language switch to both layouts (follow-system / English / 简体中文), persisted in
      memory; default follows device; translated labels/aria; update public props (`languageToggle?`,
      `brand` etc.) and tests.
- [ ] 2.3 Make page registry titles/details and shell labels reactive `t()` getters/functions.
- [ ] Acceptance: `nsh check` (translation type check), `nsh test` for locale switching, `nsh build`.

## Slice 3 — Page sweeps (parallel, one owner per file group; evidence `s3-<group>/`)

Each sweep translates every visible string/aria label/sample-data label to `t()` with its own
`locales/<group>.en.yml` + `locales/<group>.zh-CN.yml`, and normalizes motion + concentric corners
using `src/sg` helpers/primitives.

- [ ] 3A `src/pages/Forms.tsx`, `src/pages/Overlays.tsx`, `src/pages/Controls.tsx` residual copy
      (Controls is translated in 3A; foundation owns its layout only) + `locales/forms.*`,
      `locales/overlays.*`, `locales/controls.*`.
- [ ] 3B `src/pages/Navigation.tsx`, `src/pages/Collections.tsx`, `src/pages/Editors.tsx` +
      `locales/navigation.*`, `locales/collections.*`, `locales/editors.*`.
- [ ] 3C `src/pages/Layout.tsx`, `src/pages/Media.tsx`, `src/pages/ProgressiveBlur.tsx`,
      `src/pages/Platform.tsx`, `src/pages/platform-facts.ts`, `src/pages/Text.tsx`,
      `src/pages/Coverage.tsx`, `src/pages/Overview.tsx` + respective locale files.
- [ ] 3D `src/pages/showcase/*.tsx` (+ data), `src/pages/ComponentsPreview.tsx`,
      `src/preview/ComponentsPreviewPanel.tsx`, `src/preview/registry.tsx`, `src/preview/manifest.ts`
      + `locales/showcase.*`, `locales/preview.*`.
- [ ] Acceptance per sweep: `nsh check`/`nsh test` green; no literal user-visible English left
      outside `locales/` (except code identifiers/technical token names); all new corners go through
      `corners()`; interactions have transitions.

## Slice 4 — Verification, docs, release

- [ ] 4.1 Full gates: `nsh check`, `nsh test`, `nsh build`, neutrality, corners, upstream pin,
      openspec validate strict.
- [ ] 4.2 Vision audit (independent): icon at 16/32/64/256/1024, Controls before/after, shell
      motion/transition captures, zh-CN + en, light + dark, macOS + web.
- [ ] 4.3 Independent three-axis review (security/boundary, functional/linkage, visual/device);
      P0=0, P1=0.
- [ ] 4.4 Reconcile README / AGENTS / INTEGRATION (icon, motion tokens, `glass` controls, page
      transition, i18n, tag `sg-v1.2.0`); tag `sg-v1.2.0`; republish Pages/Release; archive change;
      notify consumer sessions.

## Review gates

- [ ] A Security/boundary: no secrets/private hosts/prior-brand strings; neutrality gate; no new
      capabilities/network.
- [ ] B Functional/linkage: all routes, Controls interactions, language switch, page transition
      both layouts, package web + macOS; tests green.
- [ ] C Visual/device: vision audit on macOS + web light/dark and en/zh-CN; icon quality; motion
      consistency; concentric corners.

## Evidence

- `.agents/reports/2026-12-18-sg-polish-i18n/`

## Slice 5 — Solid Glass component kit (owner: kit subagents; evidence `s5/`)

Goal: `src/sg` is the complete styled kit for consumers (Keel/void) so they do not maintain generic components.
Only business composites (composer, conversation column, workspace/settings shells) stay in consumer repos.

- [ ] 5.1 Kit base (new files `src/sg/kit/**`): Button/IconButton/Link, Badge, Card family
      (Card/Header/Title/Description/Content/Footer), Input/Textarea/Label/FormField, Select, Combobox,
      Separator, Skeleton, Spinner, Avatar/AvatarGroup, Alert, Toast surface, Tooltip, Table parts,
      Empty, Resizable/Scroll wrappers; reuse `materials`, `motion`, `controls`; aliases for clean names
      (`Switch`, `Checkbox`, `Radio`, `RadioGroup`, `NumberInput`, `OtpInput`, `Slider`, `Progress`).
- [ ] 5.2 Kit navigation/overlays (new files `src/sg/kit/**`): Tabs (underline/pill), Segmented,
      Accordion, Collapsible, Breadcrumb, Pagination, Popover, Dialog, AlertDialog/ConfirmDialog,
      DropdownMenu, ContextMenu, Sheet, HoverCard, Command, ToastStack; popup surfaces use
      `popupMotion()` + `POPUP_START`/`POPUP_EXIT` (native `popupStartingStyle`/`popupEndingStyle`),
      glass surfaces and concentric corners.
- [ ] 5.3 Kit motion extras: NumberFlow (rolling digits), BlurReveal (focus reveal), FluidHighlight
      (moving selected/hover pane), MorphSwitch (icon morph / press stretch) — exported only if
      genuinely reusable and nsh-native.
- [ ] 5.4 Barrel (`src/sg/index.ts`) exports the whole catalog once; `index.test.ts` contract test;
      `INTEGRATION.md` component catalog; live Kit page (`src/pages/Kit.tsx`, registered in
      `src/pages/registry.ts`) with specimens in en + zh-CN, plus existing pages use kit wrappers
      where they replace duplicated local styling.
- [ ] Acceptance: kit tests + full gates; every exported component has a live specimen; no hard-coded
      hex; `corners()`/`motion()`/`concentric()` respected; interactive components animate.

## Slice 6 — Quantified acceptance gates (owner: gates subagent; evidence `s6/`)

- [ ] 6.1 `scripts/check-motion.mjs` (`--self-test`): allowed duration/easing set derived from
      `MOTION`/page constants; no raw `transitionDuration`/easing literals outside `src/sg/motion.ts`
      (and page transition constants); interactive kit components use `motion()`/`popupMotion()`/
      `blurReveal()`; both layouts wire `PageStack` + `sharedBounds`/`sharedTransition`; blur travel
      constants 14/14 and direction alternation exported.
- [ ] 6.2 `scripts/check-icon.mjs` (`--self-test`): `assets/icon.png` and `assets/icon-macos.png` are
      1024×1024 RGBA PNGs; macOS alpha bounding box is inset 100±2px (824/1024 artwork); `nsh.json`
      icon map covers `macos`, `web`, `windows`, `linux`, `ios`, `android` with existing files.
- [ ] 6.3 Extend `scripts/check-corners.mjs`: concentric rule (nested radius consumers use
      `concentric(outer, inset)`; inner radius equation holds) + self-tests.
- [ ] 6.4 `scripts/check-i18n.mjs` (`--self-test`): `locales/*.en.yml` and `*.zh-CN.yml` key parity
      100% and `%{name}` placeholder parity; page/preview/shell JSX has no bare user-visible strings
      (JSX text nodes and label/title/detail/accessibilityLabel/placeholder props must be `t(...)` or
      allowlisted technical/code tokens).
- [ ] 6.5 Wire all gates into `.github/workflows/ci.yml`, `AGENTS.md` build gate, `README.md`; add
      quantitative tests (headless geometry centering for Radio/OTP/NumberInput, transition constants,
      zh-CN/en locale switch).
- [ ] Acceptance: all gates green on final tree; `--self-test` green; CI runs them.
