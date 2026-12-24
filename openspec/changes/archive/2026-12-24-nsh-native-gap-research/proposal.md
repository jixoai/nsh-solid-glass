# Proposal: native gap research — corner-shape and progressive blur

## Why

Two Solid Glass capabilities were accepted on faith in the first pass and need direct evidence before a native rewrite is planned:

1. **`corner-shape: squircle`** — the theme's radii read as squircles. NSH today exposes `borderCurve: "circular" | "continuous"`; whether that is enough, and what a fork would cost, is unknown.
2. **Progressive blur** — the theme and the current Electron app use multi-layer backdrop blur with gradient masks. The first pass proved single-layer blur only.

Owner decisions to record: the runtime is pinned to nsh `main` (`4e95ae5`) with a release-follow-up check; the target platforms are **macOS, Windows and web** only.

## What changes

- A corner-shape support audit with a live probe (circular vs continuous vs true superellipse), and a time-boxed fork prototype with a cost table and an upstream-PR sketch.
- A live progressive-blur page in the demo (layer count / blur max / direction controls, three real scenarios), verified on web and macOS with frame-cost measurements.
- Findings documents with screenshots, plus an HTML report served over a local private host.

## Non-goals

- Shipping the fork or opening an upstream PR (only a prototype and a recommendation).
- Designing fallbacks for out-of-scope platforms (iOS, Android, Linux, GPUI).
- Reworking the gallery or product screens.

## Success criteria

- Corner audit cites file:line for all three target platforms and states whether squircle needs a fork; the fork prototype is measured (files, LOC, risks).
- The progressive-blur page renders on web and macOS with no visible seams at the recommended layer count, and reports frame cost at 5 and 12 layers.
- `nsh build` and `nsh check` stay green.
- An HTML report with process screenshots and plain-language commentary is reachable at a local private-host URL and verified in a browser.
