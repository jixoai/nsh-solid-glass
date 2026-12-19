# BlurText spec
## Requirement: clean cross-platform blur reveal
- **WHEN** BlurText reveals its text
- **THEN** the text keeps stable layout (no wrap/position jump) while its units resolve from blur/opacity to sharp using shared motion timing on web and macOS; reduced motion shows the final text at once.
