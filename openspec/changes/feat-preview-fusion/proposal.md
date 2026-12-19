# Change: Fuse the Components Preview panel and standardize its pickers

## Why

The Components Preview home page currently stacks multiple card levels: the
outer layout panel, a preview header block with a redundant “Components
Preview” title and a second theme toggle, the search/pickers panel, the
specimen bay and the metadata card, plus a bottom status bar with no useful
information. The owner wants the preview content fused into the main panel
(one fewer hierarchy layer), the redundant heading/theme toggle removed, a
cleaner full-height layout with no bottom status bar, counts on the Variant and
State pickers (`Variants (3)` / `States (3)`), and the Variant/State Selects to
use the same standard padding/sizing as other Solid Glass pickers.

The owner also notes that the project lints should be usable by apps consuming
NSH-Solid-Glass so they can keep the same style/contracts; an internal-only
lint should be questioned. We add a reusable consumer lint entry for the
standard picker/Select pattern and make this change keep the preview
consistent with the component kit.

## What Changes

- **One main surface.** Merge the preview panel's contents into the main
  content surface (remove the redundant nested panel/card wrapper and extra
  padding/divider level) so the search/pickers/rail/specimen/metadata sit in one
  coherent panel.
- **Remove redundant chrome.** Remove the body “Components Preview” heading,
  its subtitle block (information lives in the shell header/catalog rail) and
  the right-side body theme toggle; theme switching stays the shell's job.
- **Full-height layout, no status bar.** Remove the preview page's bottom
  status bar/readout and let the content fill the available height/width
  (“完全放开”). The preview scroll region keeps the catalog usable at narrow
  widths and on phones.
- **Picker labels with counts.** Variant and State labels include their option
  counts: `preview.panel.variant` / `preview.panel.state` render as e.g.
  `Variants (3)` / `States (3)` (en) and `变体(3)` / `状态(3)` (zh-CN), derived
  from actual `variantItems()` / `stateItems()` lengths (all picker options shown, including unsupported states).
- **Standard Select geometry.** Variant and State pickers use the same
  Solid Glass Select sizing/padding/field treatment as other selects (no fully
  collapsed padding); fix the shared Picker wrapper or use the standard
  `Select` props consistently.
- **Reusable lint.** Add a lint gate/script suitable for consumer projects
  (run against a target root) that enforces the standardized Solid Glass Select
  / picker usage/geometry or the violated contract, wire it into this repo's
  gates and document how consumers invoke it; keep the rule honest (no fake
  style parity lint).
- **Tests/preview copy.** Update en/zh-CN locale keys/parity, panel tests and
  visual acceptance captures at wide/narrow/dark/light.

## Impact

- Demo/preview page UI and copy plus a consumer-usable lint; no runtime/theme
  token change. Ships with `sg-v1.7.0`.
