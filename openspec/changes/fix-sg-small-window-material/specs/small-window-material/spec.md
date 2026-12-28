# SmallWindow material and drag spec

## Requirement: platform material follows the AppShell floating canvas
- **WHEN** a `SmallWindow` renders on macOS (26+ or < 26; `mac26`/`macpre`)
  **THEN** its host props are `macos={{ backdrop: { material: "sidebar", blending: "behindWindow" } }}` (no `state` field; active is the nsh default), the root has no app wash (`backgroundColor` undefined), no `backdropFilter`, no `glassEffect`/`glassTintColor`, and no inactive-opaque swap; the window attributes from `smallWindowWindow()` stay `{ transparent: true, titleBar: { style: "hidden", height: 44 } }`.
- **WHEN** a `SmallWindow` renders on Windows 11
  **THEN** the default Acrylic tier uses `windows={{ backdrop: { material: "blur" } }}` via `chromeWindowsBlur(false)` with no app wash; the Mica path (`windowBackdrop="window"`) uses the shared 40% `floatingWindowChrome()` wash and no per-view blur; both keep the frameless-Acrylic/native-caption reserves unchanged.
- **WHEN** a `SmallWindow` renders on iOS, web, Android or an opaque fallback
  **THEN** iOS is `ios={{ backdropMaterial: "regular" }}` + `BLUR.pane` with no wash; web is the shared 78% `floatingChrome()` wash + `BLUR.pane` (web `webGlass: "off"` falls to opaque); Android (at every API level, nsh#8715), Linux/GTK, terminals and `nativeGlass={false}` are the opaque `token("background")` fallback with no filter; `smallWindowTier` has no `"android"` member and returns `"fallback"` for Android; `smallWindowWash()` returns `transparent` on the native materials and `smallWindowTint()` always returns `undefined`.
- **WHEN** the pure helpers are called
  **THEN** `smallWindowMaterial()` returns the floating-canvas values (native washAlpha 0, Mica 0.4, web 0.78, fallback 1; `glassEffect` undefined, `usesGlassEffect` false, `tintAlpha` 0; blur only for iOS/web, 26/180).

## Requirement: the whole non-interactive surface drags the window
- **WHEN** a `SmallWindow` renders in a native window (default `windowDrag`)
  **THEN** both the top/whole and bottom root `View`s carry `desktop={{ windowDrag: windowDrag() }}` with the reactive accessor `const windowDrag = (): boolean => props.windowDrag !== false;`, the top band and bottom header carry no separate drag marker, and the Windows caption wrapper `small-window-controls-wrap` is excluded (`desktop={{ windowDrag: false }}`); nsh stops the drag walk at inputs, press and touch handlers, so controls stay clickable and pressing a caption button never drags the window.
- **WHEN** a host embeds `SmallWindow` as in-app content (e.g. the Preview specimen)
  **THEN** it passes `windowDrag={false}` so dragging the card does not move the host window.

## Requirement: inset-only root frame finish
- **WHEN** the root frame style is built
  **THEN** `smallWindowFrameSurface()` has only inset layers (rim, inner hairline, under-rim), no wide outer drop shadow/lift or `popover-edge` ring: the root fills its host window, so an outer layer sits at the window bounds (nsh moves outside drawing to a child container; the host window owns its shadow) and macOS re-blurred the masked shadow each drag frame; corners stay 18 pt continuous and `smallWindowFaceSurface()` is unchanged.

## Requirement: Preview honesty and native-window action
- **WHEN** the Preview `SmallWindow` specimen is shown on a desktop host
  **THEN** an `Open as a native window` action (`Window.open` with `smallWindowWindow()`, id `sg-small-window-preview`, 420 × 392 top / 372 bottom, bottom also passing `transparent: true` because `Window.open` does not inherit `nsh.json` window options) opens the real window with a `Window`-attributed root so behind-window material and drag can be judged; the in-app specimen uses `windowDrag={false}`; the live panel test covers opening and closing top and bottom; copy is in `locales/preview-catalog.en.yml` and `.zh-CN.yml`; the native window always shows the login body.

## Requirement: gates and docs
- **WHEN** the change lands
  **THEN** contract gate rule (h) pins the tiers, inset-only finish, reactive root drag, caption-wrapper exclusion and Preview opt-out with `--self-test` (691 self-checks total); `src/sg/small-window.test.tsx` passes (24 tests), full suite 715 tests / 77 files, `nsh check`/`nsh build` clean; `AGENTS.md`, `INTEGRATION.md`, `research/platform-matrix-0.10.md`, `design-system/solid-glass.md` and `src/sg/small-window-light.fixture.tsx` describe the material, drag and limits; the OpenSpec change is recorded and left unarchived until merge.
