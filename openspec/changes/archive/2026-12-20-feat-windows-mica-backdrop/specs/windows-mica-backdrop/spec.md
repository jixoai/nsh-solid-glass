# Windows Mica window-backdrop spec

## ADDED Requirements

### Requirement: Windows Mica chrome for the floating canvas

`NativeShell` SHALL accept `windowBackdrop?: "blur" | "window"` (default `"blur"`). With `floatingCanvas`, native glass and Windows, `"window"` SHALL paint `floatingWindowChrome()` on the chrome layer (40% `background` token wash, no `backdropFilter`), omit the per-view `windows={{ backdrop: { material: "blur" } }}`, and keep the opaque `floatingSurface()` card.

#### Scenario: Windows Mica chrome

- **WHEN** `NativeShell` renders with `floatingCanvas` and `windowBackdrop="window"` on Windows native glass
- **THEN** `native-chrome` has a token-wash `backgroundColor`, the per-view blur prop is absent, the card has its opaque fill and navigation stays intact

#### Scenario: default and other platforms unchanged

- **WHEN** `windowBackdrop` is omitted, the platform is macOS, or `nativeGlass={false}` is passed
- **THEN** the Windows wash is not painted and the existing blur or fallback behavior remains
