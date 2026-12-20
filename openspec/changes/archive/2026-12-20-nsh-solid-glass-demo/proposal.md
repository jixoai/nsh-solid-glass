# Proposal: port Solid Glass to NSH as a live component demo

## Why

A prior internal Electron app used Solid Glass, a 1,409-line CSS theme for shadcn/ui, as its entire visual language. Before committing to an NSH rewrite we need two answers:

1. Can the material be reproduced by NSH's native renderer closely enough that a user cannot tell it apart at working distance?
2. How much of the work is token transcription versus per-component skinning?

## What changes

Build a private research demo (`jixoai/nsh-solid-glass`) that:

- transcribes Solid Glass's shadcn `cssVars` into an NSH theme file;
- expresses each material thickness as a native style (backdrop blur, layered inset/outer shadows, rim/hairline);
- skins every `nsh/base` component the installed runtime exposes, on a gallery of live specimens;
- rebuilds four real product screens (Store, Detail, Settings, Downloads) from live components;
- runs on the web and macOS, with screenshots and an HTML acceptance report;
- records the platform boundaries (where backdrop blur is real, approximated, or missing).

## Non-goals

- Shipping a replacement app, or porting Electron shell APIs (tray, auto-launch, updater, deep links, IPC).
- Pixel-exact parity with a browser engine. The bar is "same material, same hierarchy, no visual downgrade at working distance".
- Covering components absent from the installed runtime; they are listed as a coverage gap.

## Success criteria

- `nsh build` passes; web and macOS both render.
- Every exposed `nsh/base` component appears in at least one live specimen.
- Light and dark both follow the theme; no page hard-codes a palette colour.
- The four product screens read as the same product as the Electron original.
- Platform matrix states exactly where glass is real, approximated or absent.
