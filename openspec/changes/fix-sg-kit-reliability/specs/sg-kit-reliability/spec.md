# Kit reliability spec

## Requirement: signal-driven appearance props stay reactive
- **WHEN** a consumer passes a signal-backed `variant` to `Button`/`IconButton`/`Btn`, a signal-backed `tone` to `Badge`/`Dot`/`Chip`/`Alert`/`Link`, or signal-backed `size`/`kind`/`shape` to the supporting fields and controls
- **THEN** changing the signal updates the rendered surface, ink and layout without remounting the component. Static props keep their existing appearance.

## Requirement: Badge info tone
- **WHEN** `Badge` receives `tone="info"`
- **THEN** it paints the brand tint surface and `toneInk("brand")` ink with readable contrast in light and dark schemes. Existing tones are unchanged.

## Requirement: consumer test selectors and shell localization
- **WHEN** a consumer passes `testID` on a `Tabs` item or `CardTitle`/`CardDescription`
- **THEN** the testID is forwarded to the corresponding live element.
- **WHEN** `NativeShell` renders the expanded sidebar header collapse button
- **THEN** its accessibility label is `labels.collapseSidebar` (defaulting to English).

## Requirement: Lucide icon additions
- **WHEN** a consumer uses `IconName` `monitor`, `arrow-up-right` or `log-out`
- **THEN** the icon exists in the generated `lucide.ts` table from pinned `lucide-static@1.61.0`, and the `gen-lucide --check` gate passes.
