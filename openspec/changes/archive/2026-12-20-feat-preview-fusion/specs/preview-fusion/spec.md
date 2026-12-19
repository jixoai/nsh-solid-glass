# Preview fusion spec

## Requirement: single surface, reduced chrome
- **WHEN** the Components Preview home renders at any width/theme
- **THEN** its catalog content is fused into one main panel surface with no redundant nested preview-panel level; the body does not repeat a “Components Preview” title/subtitle or a second theme toggle (the shell provides them); there is no bottom status bar in the preview content and the catalog fills the available height/width.

## Requirement: picker labels, counts and geometry
- **WHEN** the Variant and State pickers render
- **THEN** their labels include the option count (e.g. `Variants (3)` / `变体(3)`, `States (3)` / `状态(3)`) and the controls use the standard Solid Glass Select padding/sizing/field treatment rather than a fully compact variant. A reusable lint suitable for consumer apps enforces the standardized Select usage/geometry and this repo runs it.
