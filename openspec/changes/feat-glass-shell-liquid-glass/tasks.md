# Tasks: glass shell, liquid controls and sidebar progressive blur

## 0. Research and contract (this change)

- [x] Study `liquidglass.onemorethink.dev` and `glassapp.dev/liquid-glass`:
      refraction, specular rim, press deformation, menu expansion, performance,
      licensing and browser/platform fallbacks (`research/liquid-glass.md`).
- [x] Audit nsh 0.10.1 stubs: `glassEffect`/`glassTintColor`, masked
      `backdropFilter`, `maskImage`, `ShaderEffect`/`sample_backdrop`, `Canvas`,
      `shadersAvailable`, `reduceMotion`, `colorScheme`, `Scroll` events,
      `platform.version` and `nsh/base` `Menu` hooks.
- [x] Decide the tiers: native glass on iOS 26+/macOS 26+/Android 13+; opt-in
      web `css`/`shader`; Solid Glass fallback on Windows/Linux/older/GPUI/TUI.
- [x] Record the proposed API, derived materials, fallback matrix, risks and
      evidence plan; keep `theme/solid-glass.json` and version untouched.
- [x] Write this OpenSpec change (`proposal.md`, `tasks.md`, three specs).
- [x] Neutrality check on the tracked docs.

## 1. Foundation — constants and materials

- [ ] Add `R.floating = 18` beside the existing radii; leave `R.card`,
      `R.control` and `R.pill` unchanged.
- [ ] Add `FLOATING_INSET` 12, `FLOATING_COMPACT_INSET` 8 and
      `FLOATING_PANEL_GAP` 10.
- [ ] Add `floatingSurface()`: high-opacity `card` fill, `BLUR.pane`,
      `corners(R.floating)`, rim + inner hairline + edge + contact + ambient
      shade, using only existing tokens.
- [ ] Add `floatingChrome()`: `background` tint at about 78% + `BLUR.pane`,
      used only on fallback backends; native platforms keep the system material
      alone.
- [ ] Add `floatingPanel()`: `panel()` fill + `corners(concentric(R.floating,
      FLOATING_PANEL_GAP))` + a `border` hairline.
- [ ] Add `liquidControl()` and `liquidPopover()`: `glassEffect` +
      `glassTintColor` + `backdropFilter` + token fill + rim/hairline/shadow +
      continuous corners. No Canvas imitation on a native tier.
- [ ] Export the new helpers from `src/sg/index.ts`; keep the barrel the only
      entry and cover new component exports in the preview catalog.
- [ ] Add tests for the material style keys and for “no new theme token / no
      literal hex”.
- [ ] Run `node scripts/check-corners.mjs` and `node scripts/check-motion.mjs`
      after the additions.

## 2. Sidebar progressive blur (#59)

- [ ] Add `SidebarBlur` (`"auto" | "always" | "off"`), `sidebarBlur`
      (default `"auto"`), `sidebarBlurHeight` (default 18) and
      `sidebarBlurMode` (default `nativeMode()`) to `AppShellProps` and
      `NativeShellProps`.
- [ ] Add `sidebarRampFor()` as a pure helper (mode, overflow, offsetY,
      contentHeight, viewportHeight → `{ top, bottom }`) with a 1 pt
      hysteresis; export it for tests.
- [ ] Measure the sidebar viewport and the nav content with `onLayout`; update
      from `onScroll` (`offset`, `contentSize`, `size`); re-evaluate when the
      item list changes.
- [ ] Mount the top/bottom ramps inside the rail/sidebar scroll region for
      full, compact and drawer modes in both layouts.
- [ ] Use three layers, `sidebarBlurHeight` and `sidebarBlurMode`; add no app
      fill; keep the native sidebar material untouched.
- [ ] On Linux/GTK, GPUI and TUI use `fallbackRows` (opaque tint); on web and
      Windows use the masked CSS stack; on iOS/macOS use the masked native blur.
- [ ] Under `reduceMotion()` keep the static ramp without transitions; do not
      invent a reduced-transparency preference.
- [ ] `off` removes the ramp and the measurement work; `always` renders both
      ramps whenever the sidebar has content, ignoring overflow and scroll
      position.
- [ ] Tests: short content → zero ramps; long content at top → bottom only;
      after scrolling → top and bottom; at end → top only; `off`/`always`;
      fallback mode; light/dark; existing default tests unchanged.
- [ ] Screenshots: sidebar with short and long nav, auto/off, light/dark,
      desktop and drawer, plus a fallback capture.

## 3. Floating canvas (#57)

- [ ] Add `floatingCanvas?: boolean` (default false) to both layout props.
- [ ] Add `FloatingPanels` and `floatingPanels?: FloatingPanels` (default
      undefined; `bottomHeight` 200, `rightWidth` 300, `collapseBelow` 1100).
- [ ] In floating mode, draw one full-window chrome layer
      (`sg-shell-chrome` / `native-chrome`) behind everything:
      - native glass: platform material (`macos` sidebar/window with
        `behindWindow`, `windows` blur, `ios` backdrop + positive blur radius);
      - fallback: `floatingChrome()`;
      - no app fill on `TitleBar`, rail/sidebar or nav strip.
- [ ] Draw one floating content card (`sg-shell-canvas` / `native-canvas`) with
      `floatingSurface()`, inset by `FLOATING_INSET` (8 in compact), clipped,
      carrying ambient light, the page scroll and the status dock/status bar
      inside its bottom edge.
- [ ] Keep the classic branch untouched: root transparency, rail fills, title
      bar fills, dock, drawer, mobile bar, safe areas and `nativeGlass` behave
      exactly as today when `floatingCanvas` is absent/false.
- [ ] Optional panels: inside the card, right column and bottom row, only when
      provided; desktop-only at or above `collapseBelow`; unmounted below it; no
      horizontal scroll and no fake panel.
- [ ] Responsive: phone/narrow card inset 8, bottom nav floats over the card,
      drawer floats over the card, panels never render; `AppShell` rail
      full/compact/drawer and `NativeShell` full/collapsed/drawer/horizontal/
      mobile keep every page reachable.
- [ ] Safe areas: top/bottom insets respected by the chrome and card; iOS
      `backdropMaterial` paired with a positive `backdropFilter`; Windows
      `titleBar().right` kept clear.
- [ ] Tests: default structure/testIDs unchanged; floating chrome + one card;
      panels absent by default; panels at wide desktop; narrowing unmounts
      them; drawer/mobile; `nativeGlass={false}` opaque; light/dark.
- [ ] Screenshots: classic vs floating, with/without panels, 1440×900,
      narrow 900×700, phone 420×850, light/dark, macOS and web.

## 4. `LiquidButton` (#58)

- [ ] Create `src/sg/kit/liquid.tsx` with `LiquidMaterial`, `WebLiquidMode`,
      `LiquidTier`, `liquidTier()` and `LiquidButtonProps`.
- [ ] Implement `liquidTier()`: iOS ≥26 interactive, macOS 27 interactive,
      macOS 26 material, Android API ≥33 interactive, web `css`/`shader` only
      when opted in and `shadersAvailable()`, otherwise fallback; `glass:
      "off"` forces fallback.
- [ ] Tier A: `nsh/base` `Button` with `liquidControl()`, `glassEffect`
      regular/clear (+ ` interactive` on interactive tiers), token tint,
      `backdropFilter` fallback, rim/hairline/shadow and focus ring.
- [ ] Tier C: return the existing `Button` with the mapped variant/label/icon,
      loading, disabled and accessibility props; no fake glass.
- [ ] Tier B (web): `"css"` = blur + Canvas specular/hairline, no refraction;
      `"shader"` = `ShaderEffect` with `sample_backdrop`, edge refraction,
      specular rim, press uniform and Canvas fallback; `onError` drops the
      shader; small controls only.
- [ ] Press: rely on native interactive swell; on other tiers use a small
      scale/opacity with `motion(MOTION.fast, MOTION.float, ...)`; skip under
      `reduceMotion()`.
- [ ] Accessibility: icon-only label required, busy state, disabled skip, focus
      ring, decorative Canvas/Shader hidden and `pointerEvents: "none"`.
- [ ] Tests: tier matrix; correct `glassEffect` string; fallback `Button`;
      reduced motion; light/dark token tint; no literal hex.
- [ ] Preview entry + specimen (regular/clear, sm/md/lg, default/pressed/
      disabled/loading, light/dark) and locale copy.

## 5. `LiquidMenu` (#58)

- [ ] Add `LiquidMenuProps` with `trigger`, `items`, `children`, controlled/
      uncontrolled open, `placement`, `align`, `offset` (default 12),
      `material`, `expand` (default true), `glass`, `webGlass`, `popupStyle`,
      `testID`.
- [ ] Build on `nsh/base` `Menu`; keep placement, dismissal, focus, keyboard
      and ARIA native.
- [ ] Tier A: `liquidPopover()` popup surface; `expand` sets `transformOrigin`
      from placement/align; use `popupMotion()` with `POPUP_START`/
      `POPUP_EXIT`; no neck/morph, documented.
- [ ] Tier C: return the existing `DropdownMenu` with the same items and props.
- [ ] Tier B web: the same `webGlass` modes on the popup surface; no full-window
      shader.
- [ ] Reduced motion: transition duration 0 and no travel; menu still opens.
- [ ] Accessibility: real menu button pattern from nsh/base; icon-only trigger
      label; focus return; type-ahead/keyboard not reimplemented.
- [ ] Tests: native path uses `Menu` with popup style/starting/ending;
      fallback uses `DropdownMenu`; `expand=false`; reduced motion; item select/
      disabled/destructive; keyboard focus.
- [ ] Preview entry + specimen (closed/open, top/bottom expansion, keyboard
      focus, light/dark) and locale copy.

## 6. Web opt-in evidence and performance

- [ ] Add a measured `ShaderEffect` `sample_backdrop` probe on web Chromium;
      confirm refraction, stale-backdrop behavior while scrolling, context
      loss/`onError`, idle pause and frame cost at button/popup size.
- [ ] Ship `webGlass: "css"` first; include `"shader"` only if the probe is
      stable and measured. Do not add a Windows/Linux shader tier in this
      change.
- [ ] Document the web limits: WebGL2 required, no full-window shader, no
      platform material sampling guarantee, opt-in and off by default.
- [ ] Add a demo-only switch for captures (`?glass=off|css|shader`,
      `?floating=1`, `?sidebarBlur=off`; `NSH_SG_*` equivalents), not public
      API.

## 7. Docs, preview, gates and evidence

- [ ] Update `INTEGRATION.md`: new props, exports, fallback matrix, migration
      notes, `sg-v1.5.0` pin, no theme change.
- [ ] Update README, AGENTS, Platform and Layout pages; keep Windows/Linux/
      iOS/Android/GPUI/TUI documented-only.
- [ ] Add manifest entries and specimens; add `floating` variants to both shell
      entries; add sidebar states; update `locales/*.en.yml` and
      `*.zh-CN.yml` with identical keys and placeholders.
- [ ] Run all gates: `nsh check`, `nsh test`, `nsh build`,
      `check-neutrality`, `check-corners` (+ `--self-test`), `check-icon`,
      `check-motion`, `check-i18n`, `check-kit-coverage` (+ `--self-test`),
      `check-version` (+ `--self-test`), `check-kit-contracts` (+
      `--self-test`), `check-upstream-pin --local`.
- [ ] Capture macOS 27 and web evidence (light/dark, wide/narrow, classic/
      floating, liquid regular/clear, menu open, sidebar short/long/auto/off)
      under `.agents/reports/<date>-feat-glass-shell-liquid-glass/`.
- [ ] Independent review of the public API, fallback honesty, a11y and
      performance.
- [ ] Bump `src/sg/version.ts` and `nsh.json` to `1.5.0`, update
      `SG_RELEASE`/tag text, and tag `sg-v1.5.0` after `sg-v1.4.0`.
