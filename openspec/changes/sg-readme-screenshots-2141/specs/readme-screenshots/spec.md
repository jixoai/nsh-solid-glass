# README screenshots spec (live macOS host recapture)

## ADDED Requirements

### Requirement: the 12 README screenshots are live captures of the current release

Each `docs/screenshots/<name>.webp` MUST be a window-contained capture of the running native macOS host on the current tag (`sg-v2.14.1`, nsh 0.11.1 `9b9260c`) taken with Reduce Transparency and Reduce Motion off (`reduceTransparency` = 0, `reduceMotion` = 0, restored to their original values afterwards) so the Solid Glass material is drawn: the chrome/sidebar composite is translucent and varied, the 8-layer ProgressiveBlur stack's hero text is visibly blurred (not razor-sharp) and the sidebar bottom ramp fades the next row (`SHOWCASE`). Each MUST show the current title chips (`Solid Glass v2.14.1` / `NSH 0.11.1`), the top-right GitHub link in shell views and the 140-entry preview rail; the `NativeShell` view MUST show the 2.14.1 header (brand in the top toolbar, no brand in the sidebar `TitleBar` pane); each MUST be 1200×750 WebP, converted from a 2880×1800 PNG, with no pointer artifacts (hover pane, scrollbar thumb, scrolled rail/sidebar).

#### Scenario: recapture keeps the README table intact
- **WHEN** the 12 WebPs are overwritten in place
- **THEN** the README ×12 table structure, alt text and file names stay unchanged and all 12 images are 1200×750.

### Requirement: evidence lines name the capture

`AGENTS.md` (Components Preview bullet and the consumer-pin bullet), `INTEGRATION.md` (§5 and the current-pin history line) and `skills/nsh-solid-glass/references/upgrading.md` (current-pin bullet) MUST name the new capture date, `sg-v2.14.1`, nsh 0.11.1 `9b9260c`, the title chips and the 140 preview entries, removing the pre-2.14.1 staging caveat and keeping the web/Windows/narrow boundary sentence and frozen history verbatim, and the named `llms-full.txt` byte count MUST match the regenerated file.
