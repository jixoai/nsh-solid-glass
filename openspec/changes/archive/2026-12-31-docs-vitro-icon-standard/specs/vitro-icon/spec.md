# Vitro icon standard spec

## ADDED Requirements

### Requirement: Vitro icon standard document

The repository MUST document a recommended (not enforced) standard: apps built
with nsh-solid-glass compose their app icon with Vitro
(https://github.com/jhao941/Vitro) from a LOGO artwork only, so every platform
(macOS, iOS, Windows, Linux, Android, web) ships the same macOS squircle
(continuous-corner) Liquid Glass icon. The document MUST name the tool, the
LOGO-only rule, the squircle/glass finish, the concrete `vitro new` / `render`
/ `export iconset` commands, the prerequisites (macOS 27, Xcode for `verify`/car),
and that it is a SHOULD, not a hard gate.

#### Scenario: a consumer reads the standard
- **WHEN** a consumer opens the icon standard (docs/ICONS.md, linked from README/INTEGRATION; the consumer skill link lands in the separate docs change, merged as PR #208 `3d0a353`: `skills/nsh-solid-glass/references/icons.md`)
- **THEN** it states the LOGO-only rule, the squircle Liquid Glass finish across platforms, and a copy-pasteable command path from one LOGO SVG to the platform icon set

### Requirement: a .icon template ships in the repo

`assets/icon.icon` MUST exist as a Vitro / Icon Composer document built from the
canonical `assets/icon.svg`, so a consumer has a working starting point.
`scripts/check-icon.mjs` MUST keep passing on the existing PNGs, and a check
MUST confirm `assets/icon.icon` is a valid `.icon` folder (`icon.json` naming a
group whose artwork derives from `assets/icon.svg`).

#### Scenario: template present
- **WHEN** `vitro info assets/icon.icon` is run
- **THEN** it lists the Logo group/layer, and the committed folder contains `icon.json` + the SVG asset
