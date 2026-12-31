# Change: Vitro icon standard + template — cross-platform macOS squircle Liquid Glass app icons

Owner 2026-12-31: "还有一个要点，不是硬约束，但是最好成为标准：使用 NSH-Solid-Glass 的应用，最好使用 https://github.com/jhao941/Vitro 来只做 LOGO，并且确保跨平台统一使用 macOS 的超椭圆圆角玻璃质感的图标".

**Traceability:** the issue #206 title/body covers the Shell header + edgeFade
work; the Owner's Vitro requirement lives in a comment on #206. This change's
PR cites #206 for that reason — the Vitro icon standard is the comment's
request, not the issue's header/edgeFade scope.

Source: https://github.com/jhao941/Vitro (MIT) — an open-source macOS 27 app
and CLI to compose Liquid Glass app icons as Icon Composer `.icon` documents,
with layered SVG/PNG groups, appearances, and `vitro render` / `vitro export
iconset` PNG + `.icns` output. Installed here at `/Applications/Vitro.app`
(`vitro doctor` passes; its CLI lives at `Resources/vitro`; `actool`/`ictool`
need Xcode which is not installed here — so `vitro verify`/`car` are limited,
render/export work).

## What changes

- New documentation standard (not a hard rule): an app built with
  nsh-solid-glass SHOULD make its app icon with Vitro from a single LOGO
  artwork and export it cross-platform with the macOS squircle (continuous
  corner) glass finish — one icon source for macOS, iOS, Windows, Linux,
  Android, web.
  - Where: a new `docs/ICONS.md` (canonical, linked from README ×12 / INTEGRATION.md),
    and a summary block in `INTEGRATION.md` + `AGENTS.md`. The agent skill
    (`skills/nsh-solid-glass/...`) and the `docs/ICONS.md` link in it are the
    separate docs change (`docs-agent-and-library-docs`, PR #208 — already
    merged into main as `3d0a353`; its `references/icons.md` points at this
    document).
  - Template: `assets/icon.icon` — the SG icon as a Vitro/Icon Composer document
    generated from the canonical `assets/icon.svg` (`vitro new assets/icon.icon
    --group Logo=assets/icon.svg`), committed as the reference/template a
    consumer can copy and replace with its own LOGO; documented commands for
    `vitro render --appearance all --overview` and `vitro export iconset --icns`.
  - The repo's own 1024 PNG icons (`assets/icon.png`, `assets/icon-macos.png`)
    and `scripts/check-icon.mjs` stay as they are (Vitro is the recommended
    source; the gate's 824/1024 inset stays).
  - Document the boundaries honestly: Vitro needs macOS 27 + private frameworks
    (may break across OS updates), `vitro verify` / `.car` export need Xcode;
    `vitro export iconset` works without Xcode. The standard is a SHOULD, not a
    gate.

## Non-goals

- No change to `assets/icon.svg`, `assets/icon.png`, `assets/icon-macos.png` or
  the icon gate; no version/tag bump in this change.
