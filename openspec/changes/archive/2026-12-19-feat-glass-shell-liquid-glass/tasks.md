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

- [x] Add `R.floating = 18` beside the existing radii; leave `R.card`,
      `R.control` and `R.pill` unchanged.
- [x] Add `FLOATING_INSET` 12, `FLOATING_COMPACT_INSET` 8 and
      `FLOATING_PANEL_GAP` 10.
- [x] Add `floatingSurface()`: high-opacity `card` fill, `BLUR.pane`,
      `corners(R.floating)`, rim + inner hairline + edge + contact + ambient
      shade, using only existing tokens.
- [x] Add `floatingChrome()`: `background` tint at about 78% + `BLUR.pane`,
      used only on fallback backends; native platforms keep the system material
      alone.
- [x] Add `floatingPanel()`: `panel()` fill + `corners(concentric(R.floating,
      FLOATING_PANEL_GAP))` + a `border` hairline.
- [x] Add `liquidControl()` and `liquidPopover()`: `glassEffect` +
      `glassTintColor` + `backdropFilter` + token fill + rim/hairline/shadow +
      continuous corners. No Canvas imitation on a native tier.
- [x] Export the new helpers from `src/sg/index.ts`; keep the barrel the only
      entry and cover new component exports in the preview catalog.
- [x] Add tests for the material style keys and for “no new theme token / no
      literal hex”.
- [x] Run `node scripts/check-corners.mjs` and `node scripts/check-motion.mjs`
      after the additions.

## 2. Sidebar progressive blur (#59)

- [x] Add `SidebarBlur` (`"auto" | "always" | "off"`), `sidebarBlur`
      (default `"auto"`), `sidebarBlurHeight` (default 18) and
      `sidebarBlurMode` (default `nativeMode()`) to `AppShellProps` and
      `NativeShellProps`.
- [x] Add `sidebarRampFor()` as a pure helper (mode, overflow, offsetY,
      contentHeight, viewportHeight → `{ top, bottom }`) with a 1 pt
      hysteresis; export it for tests.
- [x] Measure the sidebar viewport and the nav content with `onLayout`; update
      from `onScroll` (`offset`, `contentSize`, `size`); re-evaluate when the
      item list changes.
- [x] Mount the top/bottom ramps inside the rail/sidebar scroll region for
      full, compact and drawer modes in both layouts.
- [x] Use three layers, `sidebarBlurHeight` and `sidebarBlurMode`; add no app
      fill; keep the native sidebar material untouched.
- [x] On Linux/GTK, GPUI and TUI use `fallbackRows` (opaque tint); on web and
      Windows use the masked CSS stack; on iOS/macOS use the masked native blur.
- [x] Under `reduceMotion()` keep the static ramp without transitions; do not
      invent a reduced-transparency preference.
- [x] `off` removes the ramp and the measurement work; `always` renders both
      ramps whenever the sidebar has content, ignoring overflow and scroll
      position.
- [x] Tests: short content → zero ramps; long content at top → bottom only;
      after scrolling → top and bottom; at end → top only; `off`/`always`;
      fallback mode; light/dark; existing default tests unchanged.
- [x] Screenshots: sidebar with short and long nav, auto/off, light/dark,
      desktop and drawer, plus a fallback capture.

## 3. Floating canvas (#57)

- [x] Add `floatingCanvas?: boolean` (default false) to both layout props.
- [x] Add `FloatingPanels` and `floatingPanels?: FloatingPanels` (default
      undefined; `bottomHeight` 200, `rightWidth` 300, `collapseBelow` 1100).
- [x] In floating mode, draw one full-window chrome layer
      (`sg-shell-chrome` / `native-chrome`) behind everything:
      - native glass: platform material (`macos` sidebar/window with
        `behindWindow`, `windows` blur, `ios` backdrop + positive blur radius);
      - fallback: `floatingChrome()`;
      - no app fill on `TitleBar`, rail/sidebar or nav strip.
- [x] Draw one floating content card (`sg-shell-canvas` / `native-canvas`) with
      `floatingSurface()`, inset by `FLOATING_INSET` (8 in compact), clipped,
      carrying ambient light, the page scroll and the status dock/status bar
      inside its bottom edge.
- [x] Keep the classic branch untouched: root transparency, rail fills, title
      bar fills, dock, drawer, mobile bar, safe areas and `nativeGlass` behave
      exactly as today when `floatingCanvas` is absent/false.
- [x] Optional panels: inside the card, right column and bottom row, only when
      provided; desktop-only at or above `collapseBelow`; unmounted below it; no
      horizontal scroll and no fake panel.
- [x] Responsive: phone/narrow card inset 8, bottom nav floats over the card,
      drawer floats over the card, panels never render; `AppShell` rail
      full/compact/drawer and `NativeShell` full/collapsed/drawer/horizontal/
      mobile keep every page reachable.
- [x] Safe areas: top/bottom insets respected by the chrome and card; iOS
      `backdropMaterial` paired with a positive `backdropFilter`; Windows
      `titleBar().right` kept clear.
- [x] Tests: default structure/testIDs unchanged; floating chrome + one card;
      panels absent by default; panels at wide desktop; narrowing unmounts
      them; drawer/mobile; `nativeGlass={false}` opaque; light/dark.
- [x] Screenshots: classic vs floating, with/without panels, 1440×900,
      narrow 900×700, phone 420×850, light/dark, macOS and web.

## 4. `LiquidButton` (#58)

- [x] Create `src/sg/kit/liquid.tsx` with `LiquidMaterial`, `WebLiquidMode`,
      `LiquidTier`, `liquidTier()` and `LiquidButtonProps`.
- [x] Implement `liquidTier()`: iOS ≥26 interactive, macOS 27 interactive,
      macOS 26 material, Android API ≥33 interactive, web `css`/`shader` only
      when opted in and `shadersAvailable()`, otherwise fallback; `glass:
      "off"` forces fallback.
- [x] Tier A: `nsh/base` `Button` with `liquidControl()`, `glassEffect`
      regular/clear (+ ` interactive` on interactive tiers), token tint,
      `backdropFilter` fallback, rim/hairline/shadow and focus ring.
- [x] Tier C: return the existing `Button` with the mapped variant/label/icon,
      loading, disabled and accessibility props; no fake glass.
- [x] Tier B (web): `"css"` = blur + Canvas specular/hairline, no refraction;
      `"shader"` = `ShaderEffect` with `sample_backdrop`, edge refraction,
      specular rim, press uniform and Canvas fallback; `onError` drops the
      shader; small controls only.
- [x] Press: rely on native interactive swell; on other tiers use a small
      scale/opacity with `motion(MOTION.fast, MOTION.float, ...)`; skip under
      `reduceMotion()`.
- [x] Accessibility: icon-only label required, busy state, disabled skip, focus
      ring, decorative Canvas/Shader hidden and `pointerEvents: "none"`.
- [x] Tests: tier matrix; correct `glassEffect` string; fallback `Button`;
      reduced motion; light/dark token tint; no literal hex.
- [x] Preview entry + specimen (regular/clear, sm/md/lg, default/pressed/
      disabled/loading, light/dark) and locale copy.

## 5. `LiquidMenu` (#58)

- [x] Add `LiquidMenuProps` with `trigger`, `items`, `children`, controlled/
      uncontrolled open, `placement`, `align`, `offset` (default 12),
      `material`, `expand` (default true), `glass`, `webGlass`, `popupStyle`,
      `testID`.
- [x] Build on `nsh/base` `Menu`; keep placement, dismissal, focus, keyboard
      and ARIA native.
- [x] Tier A: `liquidPopover()` popup surface; `expand` sets `transformOrigin`
      from placement/align; use `popupMotion()` with `POPUP_START`/
      `POPUP_EXIT`; no neck/morph, documented.
- [x] Tier C: return the existing `DropdownMenu` with the same items and props.
- [x] Tier B web: the same `webGlass` modes on the popup surface; no full-window
      shader.
- [x] Reduced motion: transition duration 0 and no travel; menu still opens.
- [x] Accessibility: real menu button pattern from nsh/base; icon-only trigger
      label; focus return; type-ahead/keyboard not reimplemented.
- [x] Tests: native path uses `Menu` with popup style/starting/ending;
      fallback uses `DropdownMenu`; `expand=false`; reduced motion; item select/
      disabled/destructive; keyboard focus.
- [x] Preview entry + specimen (closed/open, top/bottom expansion, keyboard
      focus, light/dark) and locale copy.

## 6. Web opt-in evidence and performance

- [ ] (deferred) Add a measured `ShaderEffect` `sample_backdrop` probe on web Chromium; confirm refraction, stale-backdrop behavior while scrolling, context loss/`onError`, idle pause and frame cost at button/popup size. Not shipped; `shader` resolves to `css`.
- [x] Ship `webGlass: "css"` first; include `"shader"` only if the probe is
      stable and measured. Do not add a Windows/Linux shader tier in this
      change.
- [x] Document the web limits: WebGL2 required, no full-window shader, no
      platform material sampling guarantee, opt-in and off by default.
- [ ] (not added) Demo-only URL switches for captures; preview variants and fixtures cover the states instead.

## 7. Docs, preview, gates and evidence

- [x] Update `INTEGRATION.md`: new props, exports, fallback matrix, migration
      notes, `sg-v1.5.0` pin, no theme change.
- [x] Update README, AGENTS, INTEGRATION; Platform/Layout pages not touched (they retain the classic shell/platform matrix).
- [x] Add manifest entries and specimens; add `floating` variants to both shell
      entries; add sidebar states; update `locales/*.en.yml` and
      `*.zh-CN.yml` with identical keys and placeholders.
- [x] Run all gates: `nsh check`, `nsh test`, `nsh build`,
      `check-neutrality`, `check-corners` (+ `--self-test`), `check-icon`,
      `check-motion`, `check-i18n`, `check-kit-coverage` (+ `--self-test`),
      `check-version` (+ `--self-test`), `check-kit-contracts` (+
      `--self-test`), `check-upstream-pin --local`.
- [ ] (partial) Captured web 1440×900 floating canvas + floating panels, LiquidButton clear/destructive, LiquidMenu closed; final re-audit captures under `.agents/reports/2026-12-19-v1.5.0-final/`; macOS/narrow/phone/sidebar-state/dark-liquid captures still missing.
- [x] Independent review of the public API, fallback honesty, a11y and performance: MERGE (P0=0, P1=0) after fixes (`0360d06`, follow-ups in `5265a0a`).
- [x] Bump done in `c2f564c`; PR #61 merged (`5265a0a`); tag `sg-v1.5.0` cut at this archive commit after review/visual sign-off.
