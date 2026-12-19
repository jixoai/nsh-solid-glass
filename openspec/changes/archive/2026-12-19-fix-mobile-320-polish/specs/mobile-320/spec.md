# mobile-320 Specification Delta

## ADDED Requirements

### Requirement: Every page fits a 320 pt phone container
The mobile overflow sweep SHALL cover 320, 390 and 768 pt viewports with the strict container-width walker; nodes clipped by the page scroll still count. Only true horizontal scrollers, hidden nodes and zero-width nodes are skipped.

#### Scenario: 320 pt sweep stays inside the page column
- **WHEN** `nsh test src/pages/mobile.test.tsx` runs
- **THEN** all demo pages fit their page column at 320, 390 and 768 pt

### Requirement: Shared responsive primitives adapt to narrow containers
`Demo` and `Row` SHALL stack when their own measured width is narrow, and `FluidHighlight` / `GlassOtpInput` SHALL fit a 320 pt phone column.

#### Scenario: Settings row stacks at 320
- **WHEN** the Settings or Download pages render in a 288 pt content column
- **THEN** labels and actions stack without horizontal overflow
