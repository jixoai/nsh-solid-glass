# README screenshots spec (live macOS host recapture)

## ADDED Requirements

### Requirement: the 12 README screenshots are live captures of the current release

Each `docs/screenshots/<name>.webp` MUST be a window-contained capture of the running native macOS host on the current tag (`sg-v2.13.1`, nsh 0.11.1 `9b9260c`), showing the current title chips (`Solid Glass v2.13.1` / `NSH 0.11.1`), the top-right GitHub link in shell views and the 140-entry preview rail; each MUST be 1200×750 WebP, converted from a 2880×1800 PNG, with no pointer artifacts (hover pane, scrollbar thumb, scrolled rail/sidebar).

#### Scenario: recapture keeps the README table intact
- **WHEN** the 12 WebPs are overwritten in place
- **THEN** the README ×12 table structure, alt text and file names stay unchanged and all 12 images are 1200×750.

### Requirement: evidence lines name the capture

`AGENTS.md` (Components Preview bullet) and `INTEGRATION.md` (§5) MUST name the new capture date, `sg-v2.13.1`, nsh 0.11.1 `9b9260c`, the title chips and the 140 preview entries, keeping the web/Windows/narrow boundary sentence and frozen history verbatim.
