# Change: NativeShell keeps first-level navigation in the left sidebar on Windows

On top of `sg-v2.12.0` (`fd32d9d`). Behavioural change on Windows only (no
public prop change, no theme/motion/runtime/version change); removes the
Windows-only horizontal top nav strip so Windows uses the same left sidebar
modes as macOS.

## Why

Owner 2026-12-29 (issue #198; screenshot of the Windows client):

> 图 1，Windows 中，怎么一级导航还在顶栏呢？一级导航必须在左侧，你自己好好改好去做 PR

`NativeShell` hard-coded Windows to a top horizontal strip:

```ts
const mode = (): ShellMode => {
  if (isMobile()) return "mobile";
  if (platform.os === "windows") return "horizontal";
  const width = windowSize().width;
  if (width < 760 || horizontalSizeClass() === "compact") return "drawer";
  return pinned() ? "full" : "collapsed";
};
```

The `"horizontal"` branch rendered `native-nav-strip` (a horizontal `Scroll` of
strip buttons under the toolbar) and no sidebar, with no prop to override. The
Owner's rule is that first-level navigation must be on the left on every
platform.

## What changes

1. **`src/sg/native-shell.tsx`**: drop the `platform.os === "windows"` →
   `"horizontal"` branch from `mode()`. Windows desktop windows now use the same
   left sidebar modes as macOS: `full` (pinned), `collapsed` (rail hidden, the
   31 pt toggle in the toolbar) and `drawer` below 760 pt / compact size class;
   the phone layout keeps the bottom bar (`mobile`). Remove the `"horizontal"`
   `ShellMode` member, the `stripButton`/`navStrip` component and the
   `native-nav-strip` testID, the `mode() !== "horizontal"` toolbar-toggle
   exclusion (the toggle shows in collapsed/drawer modes on every desktop) and
   the unused `controlsInset`/`toolbarControlInset` import from the shell
   (`toolbarControlInset` stays exported from `window.ts` as the contract for
   tests/readouts). `secondaryNav` comments no longer mention the strip.
2. **Windows chrome stays unchanged**: split two-pane `TitleBar` (the sidebar
   band owns `titleBar().left`; the toolbar band ends at `titleBar().right`),
   the frameless `WindowCaptionControls` app-drawn caption buttons at the
   toolbar's right end (138 pt reserve), the framed Mica path
   (`windowBackdrop="window"`: `floatingWindowChrome()` wash on the sidebar, the
   sidebar band, the toolbar band and the floating chrome; no per-view blur)
   and `chromeWindowsBlur(mica())`.
3. **`src/sg/window.ts`**: `nativeToolbarBrandShown` drops its `"horizontal"`
   mode member and branch (`"full" | "collapsed" | "drawer" | "mobile"`; true
   only for the phone layout or an open-less drawer on a wide window).
4. **Tests/fixtures**: `native-shell.test.tsx` asserts Windows renders the left
   sidebar (`id:native-sidebar`, x 0, width 192) with the sidebar band, no
   `native-nav-strip`, active row selection, collapse/expand, narrow-window
   drawer, the 1280 caption reserve with the toolbar pane starting after the
   sidebar and spanning the window when collapsed, and the Mica wash on the
   sidebar / sidebar band / toolbar band; `intent.test.tsx` measures Windows
   hover + Tab focus on the sidebar rows (first Tab stop is the sidebar's
   collapse toggle); `window.test.ts` updates the brand/toolbar-inset
   assertions; `native-shell-mica.fixture.tsx` comment updated.
5. **Contract gate (`scripts/check-kit-contracts.mjs` rule (ab))**: pins
   `ShellMode` without `"horizontal"`, no Windows→horizontal branch, no
   `native-nav-strip`/`navStrip`/`stripButton`, the mobile → drawer → pinned
   `mode()` chain and `nativeToolbarBrandShown`'s four-member union; 8 probes +
   4 self-test cases (800 → 804 self-checks).
6. **Docs/locales**: `AGENTS.md`, `INTEGRATION.md` (decision matrix, shared
   contract, secondaryNav, window-material/Mica paragraphs, NativeShell
   platform behaviour, next-release migration note), `locales/preview-catalog.*`
   NativeShell summaries, README ×12 test counts (735 tests in 79 files).

## Out of scope

- Changing macOS/Linux/phone layouts or the Windows caption/Mica contracts.
- Releasing/tagging (the next sg tag is cut by the release process; note a new
  tag is required for downstream consumers to bump their pinned submodule).
- Real Windows host verification (headless Windows simulation only here).
