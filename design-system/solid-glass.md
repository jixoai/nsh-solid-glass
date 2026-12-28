---
name: Solid Glass — SmallWindow
---

# Solid Glass — SmallWindow

The Solid Glass design system, read from this repo's own `theme/solid-glass.json` (oklch → sRGB, 8-bit rounding) and `src/sg/materials.ts`. Light rows are the theme's `light` scheme; `-dark` rows are the `dark` scheme. Pipeline/rinse values such as `--sg-face`, `--sg-ink-2` and the `-ink` tones are the ones `materials.ts` derives in code (color-mix / toneInk) and are pre-computed here so the prototype can stay `color-mix`-free. Provenance is per row: the macOS 26 wash/tint recipe, pre-26 ground, Windows Acrylic ground and control facts (`windowControl` 46 pt, close hover `#c42b1c`) come from Nex/nsh; the iOS/Mica/web fills, blur radii/saturations, band heights, traffic-light simulation, AI Live tokens and `--space-*` scale are prototype design choices, not Nex values. `--wp-*` rows are the prototype's desktop test rig (not theme tokens).

## Colors

| Token | Value | Use |
| --- | --- | --- |
| `--sg-bg` | `#e4e6eb` | theme background (coarse grey, 0.925 light / 0.16 dark) |
| `--sg-fg` | `#0d0d0d` | foreground ink |
| `--sg-card-solid` | `#f7f8fb` | card at rest (solid) |
| `--sg-popover` | `#f9fafc` | popover / popup / bench surface (96%) |
| `--sg-primary` | `#161616` | primary ink fill (primary button) |
| `--sg-primary-fg` | `#fafafa` | text on primary fill |
| `--sg-secondary` | `rgba(41, 46, 56, 0.09)` | secondary fill |
| `--sg-muted` | `rgba(41, 46, 56, 0.07)` | muted fill |
| `--sg-muted-fg` | `#5b5b5b` | muted text on faces |
| `--sg-accent` | `rgba(41, 46, 56, 0.09)` | accent fill |
| `--sg-destructive` | `#e7000b` | destructive tone |
| `--sg-border` | `rgba(41, 46, 56, 0.13)` | hairline border |
| `--sg-ring` | `#9e9e9e` | focus ring token |
| `--sg-glass-rim` | `rgba(255, 255, 255, 0.90)` | edge: top rim highlight |
| `--sg-glass-inner` | `rgba(255, 255, 255, 0.35)` | edge: inner hairline |
| `--sg-glass-edge` | `rgba(59, 66, 83, 0.10)` | edge: outer 1 px edge |
| `--sg-popover-edge` | `rgba(59, 66, 83, 0.22)` | popover outer edge |
| `--sg-popover-under` | `rgba(59, 66, 83, 0.16)` | popover bottom under-rim |
| `--sg-glass-shade` | `rgba(31, 45, 76, 0.28)` | soft shade under a pane |
| `--sg-glass-contact` | `rgba(27, 33, 48, 0.06)` | contact shadow |
| `--sg-glass-lift` | `rgba(27, 33, 48, 0.14)` | lifted shadow |
| `--sg-glass-control` | `rgba(255, 255, 255, 0.55)` | clear-glass control fill |
| `--sg-glass-control-rim` | `rgba(255, 255, 255, 0.80)` | clear-glass control rim |
| `--sg-glass-state` | `rgba(41, 46, 56, 0.09)` | the one selected/hover state pane |
| `--sg-glass-state-rim` | `rgba(255, 255, 255, 0.85)` | state pane rim |
| `--sg-glass-state-edge` | `rgba(41, 46, 56, 0.13)` | state pane edge |
| `--sg-hover` | `rgba(41, 46, 56, 0.10)` | hover fill |
| `--sg-primary-rim` | `rgba(255, 255, 255, 0.30)` | primary top rim |
| `--sg-primary-under` | `rgba(0, 0, 0, 0.45)` | primary bottom under-line |
| `--sg-primary-inner` | `rgba(255, 255, 255, 0.07)` | primary inner hairline |
| `--sg-primary-edge` | `rgba(22, 22, 22, 0.30)` | primary outer edge |
| `--sg-field` | `rgba(255, 255, 255, 0.60)` | field fill (clear glass) |
| `--sg-field-rim` | `#ffffff` | field top rim |
| `--sg-field-edge` | `rgba(41, 46, 56, 0.14)` | field outer edge |
| `--sg-well-shade` | `rgba(31, 45, 76, 0.14)` | groove inner shade |
| `--sg-well-rim` | `rgba(255, 255, 255, 0.85)` | groove lower rim |
| `--sg-knob` | `#ffffff` | switch knob |
| `--sg-knob-shade` | `rgba(31, 45, 76, 0.30)` | switch knob shadow |
| `--sg-brand` | `#2eb184` | brand tone |
| `--sg-brand-fg` | `#fcfcfc` | brand foreground |
| `--sg-brand-muted` | `rgba(46, 177, 132, 0.12)` | brand tint |
| `--sg-success` | `#0a924b` | success tone |
| `--sg-warning` | `#d87400` | warning tone |
| `--sg-link` | `#0060c1` | link ink on faces |
| `--sg-face` | `#edeff2` | lifted opaque face: color-mix(in oklab, background 65%, glass-rim 35%) |
| `--sg-ink-2` | `#252526` | secondary ink on glass: color-mix(in oklab, fg 86%, bg 14%) |
| `--sg-sub` | `#5b5b5b` | muted text on faces (muted-foreground) |
| `--sg-ph` | `#4a4a4a` | placeholder that clears AA on face and glass fields |
| `--sg-destructive-ink` | `#5d1c16` | toneInk(destructive) 40/60 |
| `--sg-dest-tint` | `rgba(231, 0, 11, 0.12)` | destructive button 12% tint |
| `--sg-dest-tint-hover` | `rgba(231, 0, 11, 0.18)` | destructive button 18% tint |
| `--sg-dest-rim` | `rgba(231, 0, 11, 0.26)` | destructive button top rim 26% |
| `--sg-dest-rim-hover` | `rgba(231, 0, 11, 0.32)` | destructive button hover rim 32% |
| `--sg-dest-edge` | `rgba(231, 0, 11, 0.18)` | destructive button edge 18% |
| `--sg-dest-edge-hover` | `rgba(231, 0, 11, 0.22)` | destructive button hover edge 22% |
| `--sg-ok-tint` | `rgba(10, 146, 75, 0.12)` | success state tint 12% |
| `--sg-ok-rim` | `rgba(10, 146, 75, 0.26)` | success state rim 26% |
| `--sg-ok-edge` | `rgba(10, 146, 75, 0.18)` | success state edge 18% |
| `--sg-primary-fill` | `rgba(22, 22, 22, 0.88)` | primary button fill: primary at 88% (light) / 86% (dark) |
| `--sg-fallback` | `#e4e6eb` | opaque fallback fill (= background) |
| `--wp-vignette` | `rgba(0, 0, 0, 0.20)` | desktop test rig stop |
| `--sg-success-ink` | `#1a3d25` | toneInk(success) |
| `--sg-link-on-glass` | `#12427c` | link ink on light glass: link 65% + fg 35% |
| `--sg-focus` | `rgba(13, 13, 13, 0.62)` | focus ring (solid composite, >=3.5:1 on faces and glass) |
| `--sg-glass-fill-mac26` | `transparent` (`smallWindowWash()` returns `transparent`) | HTML prototype value was the macOS 26 Liquid Glass 0.56 wash + 0.28 tint; the kit now follows the floating canvas's `sidebar` behindWindow material with no app wash |
| `--sg-glass-fill-macpre` | `transparent` | HTML prototype value was macOS < 26 `underWindowBackground` + 0.80 wash; the kit draws the same `sidebar` behindWindow material as macOS 26+, no wash |
| `--sg-glass-fill-win` | `transparent` | HTML prototype value was the Windows 11 Acrylic 0.84 wash; the kit keeps the Acrylic per-view host blur with no app wash |
| `--sg-glass-fill-win-mica` | 40% `floatingWindowChrome()` wash | HTML prototype value was 0.86; the kit uses the shared floating-canvas 40% wash |
| `--sg-glass-fill-ios` | `transparent` | HTML prototype value was 0.80; the kit pairs `backdropMaterial: "regular"` with `BLUR.pane` and no wash |
| `--sg-glass-fill-web` | 78% `floatingChrome()` wash | HTML prototype value was 0.80; the kit uses the shared floating-canvas 78% wash + `BLUR.pane` |
| `--sg-glass-fill` | `var(--sg-glass-fill-mac26)` | active platform fill (set by `data-platform`) |
| `--sg-blur-mac26` | none | HTML prototype value was `blur(30px) saturate(180%)`; the kit draws no per-view blur on macOS (the sidebar material is the window's) |
| `--sg-blur-macpre` | none | HTML prototype value was `blur(28px)`; the kit draws no per-view blur on macOS |
| `--sg-blur-win` | none | HTML prototype value was `blur(30px) saturate(180%)`; the kit uses the per-view Windows host blur (`windows={{ backdrop: { material: "blur" } }}`) |
| `--sg-blur-win-mica` | none | HTML prototype value was `blur(80px) saturate(130%)`; the kit draws no per-view blur on Mica |
| `--sg-blur-ios` | `blur(26px) saturate(180%)` | iOS `backdropFilter: BLUR.pane` beside the regular material |
| `--sg-blur-web` | `blur(26px) saturate(180%)` | web `backdropFilter: BLUR.pane` (fixed, no dark fork) |
| `--sg-link-whole-mac26` | `#0c2f60` | AA link ink on mac26 0.683 whole-glass / bottom band (5.20:1 incl. black/white stress) |
| `--sg-dest-ink-whole-mac26` | `#481611` | AA destructive ink on mac26 0.683, 12/18% tint (4.68:1 incl. black/white stress) |
| `--sg-ok-ink-whole-mac26` | `#13301b` | AA success ink on mac26 0.683, 12% tint (5.26:1 incl. black/white stress) |
| `--sg-tl-close` | `#ff5f57` | macOS traffic light · close |
| `--sg-tl-min` | `#febc2e` | macOS traffic light · minimize |
| `--sg-tl-zoom` | `#28c840` | macOS traffic light · zoom |
| `--sg-tl-glyph` | `rgba(0, 0, 0, 0.52)` | traffic-light glyph revealed on hover |
| `--sg-tl-rim` | `rgba(0, 0, 0, 0.14)` | traffic-light dot hairline |
| `--sg-tl-press` | `rgba(0, 0, 0, 0.26)` | traffic-light pressed shade |
| `--sg-caption-press` | `rgba(41, 46, 56, 0.16)` | Windows caption pressed fill |
| `--sg-caption-close-hover` | `#c42b1c` | Windows 11 Close hover red |
| `--sg-caption-close-press` | `#b3261a` | Windows 11 Close pressed red |
| `--sg-caption-close-fg` | `#ffffff` | Windows 11 Close hover white glyph |
| `--sg-grabber` | `rgba(41, 46, 56, 0.24)` | iOS app-drawn grabber pill |
| `--sg-grip` | `rgba(41, 46, 56, 0.36)` | drag-region grip indicator |
| `--sg-ai-stage` | `rgba(41, 46, 56, 0.06)` | AI Live stage fill |
| `--sg-ai-glow-a` | `rgba(46, 177, 132, 0.34)` | AI Live aurora glow A |
| `--sg-ai-glow-b` | `rgba(0, 96, 193, 0.26)` | AI Live aurora glow B |
| `--sg-ai-glow-c` | `rgba(216, 116, 0, 0.22)` | AI Live aurora glow C |
| `--sg-ai-wave` | `rgba(13, 13, 13, 0.66)` | AI Live waveform bars |
| `--sg-ai-live` | `#0a924b` | AI Live status dot |
| `--sg-ai-live-halo` | `rgba(10, 146, 75, 0.18)` | AI Live status dot halo |
| `--sg-bench` | `#f9fafc` | bench chrome surface (= popover) |
| `--sg-bench-sub` | `#5b5b5b` | secondary bench text |
| `--wp-sunset-base` | `#2b1b6a` | desktop test rig stop |
| `--wp-sunset-1` | `#ff9933` | desktop test rig stop |
| `--wp-sunset-2` | `#ffe787` | desktop test rig stop |
| `--wp-sunset-3` | `#f46cbf` | desktop test rig stop |
| `--wp-sunset-4` | `#3f75dd` | desktop test rig stop |
| `--wp-sunset-5` | `#7c1878` | desktop test rig stop |
| `--wp-sunset-6` | `#ba2e17` | desktop test rig stop |
| `--wp-ocean-base` | `#002f60` | desktop test rig stop |
| `--wp-ocean-1` | `#87f2f8` | desktop test rig stop |
| `--wp-ocean-2` | `#65e0a5` | desktop test rig stop |
| `--wp-ocean-3` | `#2fd8d0` | desktop test rig stop |
| `--wp-ocean-4` | `#0094ce` | desktop test rig stop |
| `--wp-ocean-5` | `#00627f` | desktop test rig stop |
| `--wp-ocean-6` | `#123780` | desktop test rig stop |
| `--wp-aurora-base` | `#0e1135` | desktop test rig stop |
| `--wp-aurora-1` | `#12cb76` | desktop test rig stop |
| `--wp-aurora-2` | `#bd4bd6` | desktop test rig stop |
| `--wp-aurora-3` | `#00bfc0` | desktop test rig stop |
| `--wp-aurora-4` | `#2474cf` | desktop test rig stop |
| `--wp-aurora-5` | `#220b3d` | desktop test rig stop |
| `--wp-aurora-6` | `#002351` | desktop test rig stop |
| `--wp-aurora-7` | `#009e66` | desktop test rig stop |
| `--wp-mosaic-base` | `#fcf9ea` | desktop test rig stop |
| `--wp-mosaic-1` | `#f84c45` | desktop test rig stop |
| `--wp-mosaic-2` | `#ffa500` | desktop test rig stop |
| `--wp-mosaic-3` | `#315dd4` | desktop test rig stop |
| `--wp-mosaic-4` | `#37d59f` | desktop test rig stop |
| `--wp-mosaic-5` | `#c877ea` | desktop test rig stop |
| `--wp-mosaic-6` | `#e8deb9` | desktop test rig stop |
| `--font-ui` | `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI Variable Text", "Segoe UI", system-ui, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Noto Sans CJK SC", sans-serif` | font stack |
| `--font-mono` | `ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace` | font stack |
| `--r-win` | `18px` | radius |
| `--r-card` | `14px` | radius |
| `--r-ctrl` | `11px` | radius |
| `--r-ctrl-inner` | `6px` | radius |
| `--r-well` | `10px` | radius |
| `--r-seg` | `7px` | radius |
| `--r-thumb` | `9px` | radius |
| `--r-pill` | `999px` | radius |
| `--dur-fast` | `120ms` | motion |
| `--dur-base` | `150ms` | motion |
| `--dur-med` | `200ms` | motion |
| `--dur-slow` | `240ms` | motion |
| `--ease-out` | `ease-out` | motion |
| `--ease-float` | `cubic-bezier(0.22, 1, 0.36, 1)` | motion |
| `--win-w` | `420px` |  |
| `--sg-bg-dark` | `#0d0d0d` | dark scheme · theme background (coarse grey, 0.925 light / 0.16 dark) |
| `--sg-fg-dark` | `#fafafa` | dark scheme · foreground ink |
| `--sg-card-solid-dark` | `#1d1d1d` | dark scheme · card at rest (solid) |
| `--sg-popover-dark` | `#1b1b1b` | dark scheme · popover / popup / bench surface (96%) |
| `--sg-primary-dark` | `#ebebeb` | dark scheme · primary ink fill (primary button) |
| `--sg-primary-fg-dark` | `#121212` | dark scheme · text on primary fill |
| `--sg-secondary-dark` | `rgba(255, 255, 255, 0.10)` | dark scheme · secondary fill |
| `--sg-muted-dark` | `rgba(255, 255, 255, 0.07)` | dark scheme · muted fill |
| `--sg-muted-fg-dark` | `#a4a4a4` | dark scheme · muted text on faces |
| `--sg-accent-dark` | `rgba(255, 255, 255, 0.08)` | dark scheme · accent fill |
| `--sg-destructive-dark` | `#ff6467` | dark scheme · destructive tone |
| `--sg-border-dark` | `rgba(255, 255, 255, 0.11)` | dark scheme · hairline border |
| `--sg-ring-dark` | `#696969` | dark scheme · focus ring token |
| `--sg-glass-rim-dark` | `rgba(255, 255, 255, 0.16)` | dark scheme · edge: top rim highlight |
| `--sg-glass-inner-dark` | `rgba(255, 255, 255, 0.04)` | dark scheme · edge: inner hairline |
| `--sg-glass-edge-dark` | `rgba(255, 255, 255, 0.06)` | dark scheme · edge: outer 1 px edge |
| `--sg-popover-edge-dark` | `rgba(255, 255, 255, 0.06)` | dark scheme · popover outer edge |
| `--sg-popover-under-dark` | `rgba(0, 0, 0, 0)` | dark scheme · popover bottom under-rim |
| `--sg-glass-shade-dark` | `rgba(0, 0, 0, 0.60)` | dark scheme · soft shade under a pane |
| `--sg-glass-contact-dark` | `rgba(0, 0, 0, 0.10)` | dark scheme · contact shadow |
| `--sg-glass-lift-dark` | `rgba(0, 0, 0, 0.22)` | dark scheme · lifted shadow |
| `--sg-glass-control-dark` | `rgba(255, 255, 255, 0.07)` | dark scheme · clear-glass control fill |
| `--sg-glass-control-rim-dark` | `rgba(255, 255, 255, 0.11)` | dark scheme · clear-glass control rim |
| `--sg-glass-state-dark` | `rgba(255, 255, 255, 0.07)` | dark scheme · the one selected/hover state pane |
| `--sg-glass-state-rim-dark` | `rgba(255, 255, 255, 0.11)` | dark scheme · state pane rim |
| `--sg-glass-state-edge-dark` | `rgba(255, 255, 255, 0.06)` | dark scheme · state pane edge |
| `--sg-hover-dark` | `rgba(255, 255, 255, 0.08)` | dark scheme · hover fill |
| `--sg-primary-rim-dark` | `#ffffff` | dark scheme · primary top rim |
| `--sg-primary-under-dark` | `rgba(0, 0, 0, 0.22)` | dark scheme · primary bottom under-line |
| `--sg-primary-inner-dark` | `rgba(0, 0, 0, 0.07)` | dark scheme · primary inner hairline |
| `--sg-primary-edge-dark` | `rgba(255, 255, 255, 0.26)` | dark scheme · primary outer edge |
| `--sg-field-dark` | `rgba(255, 255, 255, 0.06)` | dark scheme · field fill (clear glass) |
| `--sg-field-rim-dark` | `rgba(255, 255, 255, 0.15)` | dark scheme · field top rim |
| `--sg-field-edge-dark` | `rgba(255, 255, 255, 0.08)` | dark scheme · field outer edge |
| `--sg-well-shade-dark` | `rgba(0, 0, 0, 0.38)` | dark scheme · groove inner shade |
| `--sg-well-rim-dark` | `rgba(255, 255, 255, 0.09)` | dark scheme · groove lower rim |
| `--sg-knob-dark` | `#f5f5f5` | dark scheme · switch knob |
| `--sg-knob-shade-dark` | `rgba(0, 0, 0, 0.55)` | dark scheme · switch knob shadow |
| `--sg-brand-dark` | `#54d2a4` | dark scheme · brand tone |
| `--sg-brand-fg-dark` | `#071a13` | dark scheme · brand foreground |
| `--sg-brand-muted-dark` | `rgba(84, 210, 164, 0.15)` | dark scheme · brand tint |
| `--sg-success-dark` | `#4ac777` | dark scheme · success tone |
| `--sg-warning-dark` | `#f79c40` | dark scheme · warning tone |
| `--sg-link-dark` | `#73b6fa` | dark scheme · link ink on faces |
| `--sg-face-dark` | `#1d1d1d` | dark scheme · lifted opaque face: color-mix(in oklab, background 65%, glass-rim 35%) |
| `--sg-ink-2-dark` | `#d4d4d4` | dark scheme · secondary ink on glass: color-mix(in oklab, fg 86%, bg 14%) |
| `--sg-sub-dark` | `#a4a4a4` | dark scheme · muted text on faces (muted-foreground) |
| `--sg-ph-dark` | `#c4c4c4` | dark scheme · placeholder that clears AA on face and glass fields |
| `--sg-destructive-ink-dark` | `#ffc2be` | dark scheme · toneInk(destructive) 40/60 |
| `--sg-dest-tint-dark` | `rgba(255, 100, 103, 0.12)` | dark scheme · destructive button 12% tint |
| `--sg-dest-tint-hover-dark` | `rgba(255, 100, 103, 0.18)` | dark scheme · destructive button 18% tint |
| `--sg-dest-rim-dark` | `rgba(255, 100, 103, 0.26)` | dark scheme · destructive button top rim 26% |
| `--sg-dest-rim-hover-dark` | `rgba(255, 100, 103, 0.32)` | dark scheme · destructive button hover rim 32% |
| `--sg-dest-edge-dark` | `rgba(255, 100, 103, 0.18)` | dark scheme · destructive button edge 18% |
| `--sg-dest-edge-hover-dark` | `rgba(255, 100, 103, 0.22)` | dark scheme · destructive button hover edge 22% |
| `--sg-ok-tint-dark` | `rgba(74, 199, 119, 0.12)` | dark scheme · success state tint 12% |
| `--sg-ok-rim-dark` | `rgba(74, 199, 119, 0.26)` | dark scheme · success state rim 26% |
| `--sg-ok-edge-dark` | `rgba(74, 199, 119, 0.18)` | dark scheme · success state edge 18% |
| `--sg-primary-fill-dark` | `rgba(235, 235, 235, 0.86)` | dark scheme · primary button fill: primary at 88% (light) / 86% (dark) |
| `--sg-fallback-dark` | `#0d0d0d` | dark scheme · opaque fallback fill (= background) |
| `--sg-success-ink-dark` | `#bbe7c6` | dark scheme · toneInk(success) |
| `--sg-link-on-glass-dark` | `#73b6fa` | dark scheme · link ink on light glass: link 65% + fg 35% |
| `--sg-focus-dark` | `rgba(250, 250, 250, 0.68)` | dark scheme · focus ring (solid composite, >=3.5:1 on faces and glass) |
| `--sg-glass-fill-mac26-dark` | `transparent` | dark scheme · HTML prototype value was Liquid Glass 0.66 wash + 0.65 tint; the kit draws the sidebar material with no wash |
| `--sg-glass-fill-macpre-dark` | `transparent` | dark scheme · HTML prototype value was 0.80; the kit draws the sidebar material with no wash |
| `--sg-glass-fill-win-dark` | `transparent` | dark scheme · HTML prototype value was 0.84; the kit keeps the per-view host blur with no wash |
| `--sg-glass-fill-win-mica-dark` | 40% `floatingWindowChrome()` wash | dark scheme · HTML prototype value was 0.86; the kit uses the shared 40% wash |
| `--sg-glass-fill-ios-dark` | `transparent` | dark scheme · HTML prototype value was 0.78; the kit draws the regular material + `BLUR.pane` with no wash |
| `--sg-glass-fill-web-dark` | 78% `floatingChrome()` wash | dark scheme · HTML prototype value was 0.80; the kit uses the shared 78% wash + `BLUR.pane` |
| `--sg-blur-mac26-dark` | none | dark scheme · the kit draws no per-view blur on macOS |
| `--sg-blur-macpre-dark` | none | dark scheme · the kit draws no per-view blur on macOS |
| `--sg-blur-win-dark` | `blur(30px) saturate(180%)` | dark scheme · Windows 11 Acrylic host blur (`BLUR.pane` on web) |
| `--sg-blur-win-mica-dark` | `none` | dark scheme · the kit draws no per-view blur on Mica (window material) |
| `--sg-blur-ios-dark` | `blur(26px) saturate(180%)` | dark scheme · iOS `regular` material + `BLUR.pane` |
| `--sg-blur-web-dark` | `blur(26px) saturate(180%)` | dark scheme · web CSS blur (`BLUR.pane`) |
| `--sg-caption-press-dark` | `rgba(255, 255, 255, 0.14)` | dark scheme · Windows caption pressed fill |
| `--sg-grabber-dark` | `rgba(255, 255, 255, 0.30)` | dark scheme · iOS app-drawn grabber pill |
| `--sg-grip-dark` | `rgba(255, 255, 255, 0.40)` | dark scheme · drag-region grip indicator |
| `--sg-ai-stage-dark` | `rgba(255, 255, 255, 0.05)` | dark scheme · AI Live stage fill |
| `--sg-ai-glow-a-dark` | `rgba(84, 210, 164, 0.30)` | dark scheme · AI Live aurora glow A |
| `--sg-ai-glow-b-dark` | `rgba(115, 182, 250, 0.26)` | dark scheme · AI Live aurora glow B |
| `--sg-ai-glow-c-dark` | `rgba(247, 156, 64, 0.20)` | dark scheme · AI Live aurora glow C |
| `--sg-ai-wave-dark` | `rgba(250, 250, 250, 0.70)` | dark scheme · AI Live waveform bars |
| `--sg-ai-live-dark` | `#4ac777` | dark scheme · AI Live status dot |
| `--sg-ai-live-halo-dark` | `rgba(74, 199, 119, 0.20)` | dark scheme · AI Live status dot halo |
| `--sg-bench-dark` | `#1b1b1b` | dark scheme · bench chrome surface (= popover) |
| `--sg-bench-sub-dark` | `#a4a4a4` | dark scheme · secondary bench text |

## Fonts

| Token | Value | Use |
| --- | --- | --- |
| `--font-ui` | `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI Variable Text", "Segoe UI", system-ui, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Noto Sans CJK SC", sans-serif` | UI and CJK copy (system stack, no webfont) |
| `--font-mono` | `ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace` | technical readouts and codes |

## Spacing

| Token | Value | Use |
| --- | --- | --- |
| `--space-1` | `4px` | tight gap (inner cell padding, thumb inset) |
| `--space-2` | `6px` | field stack gap, OTP cell gap |
| `--space-3` | `8px` | control gap, row gap |
| `--space-4` | `10px` | dialog button gap, field padding |
| `--space-5` | `12px` | in-card gap, stage and AI body gap |
| `--space-6` | `14px` | button horizontal padding, inline row gap |
| `--space-7` | `16px` | body gap, window inner padding |
| `--space-8` | `22px` | face horizontal padding, AI stage horizontal padding |
| `--space-9` | `24px` | stage padding, centered body top padding |
| `--win-band-top` | `44px` | top glass band / hidden title-bar height (traffic lights / captions), prototype value |
| `--win-band-bottom` | `64px` | bottom glass action band minimum height (AI content may grow it), no native controls |
| `--win-inset` | `16px` | band horizontal inset (alias of `--space-7`) |
| `--tl-size` | `12px` | macOS traffic-light dot (simulated; AppKit keeps 14 pt dots) |
| `--tl-hit` | `calc(var(--tl-size) + var(--tl-gap))` | traffic-light hit cell = 20 pt desktop; 24 pt below 768 px for touch |
| `--tl-gap` | `8px` | visible gap between traffic-light dots |
| `--tl-inset` | `16px` | traffic lights inset from the window's left edge |
| `--tl-cell-inset` | `calc(var(--tl-inset) - (var(--tl-hit) - var(--tl-size)) / 2)` | left edge of the first hit cell (12 pt desktop / 10 pt touch) |
| `--tl-reserve` | `calc(var(--tl-cell-inset) + 3 * var(--tl-hit) + var(--space-3))` | header content clears the hit cells = 80 pt desktop / 90 pt touch; on device use runtime `titleBar().left` instead |
| `--cap-w` | `46px` | Windows 11 app-drawn caption button width (simulated; `windowControl` is 46 px) |
| `--cap-reserve` | `138px` | room for 3 × 46 app-drawn `windowControl` views on the frameless Acrylic path, where `titleBar().right` is 0; on the Mica hidden-title-bar path use `titleBar().right` (138) |
| `--ios-safe` | `16px` | iOS app-drawn sheet top inset (implementation reserves `safeAreaInsets().top`) |
| `--ios-bar` | `calc(var(--ios-safe) + 14px)` | iOS safe area + app-drawn grabber row above the header = 30 pt |
| `--grabber-w` | `36px` | iOS app-drawn grabber pill width |
| `--grabber-h` | `5px` | iOS app-drawn grabber pill height |

## Radii

| Token | Value | Use |
| --- | --- | --- |
| `--r-win` | `18px` | floating window / material frame (continuous squircle) |
| `--r-card` | `14px` | face card, OTP cell, bench chrome (concentric: 18 − 4) |
| `--r-ctrl` | `11px` | buttons, fields (theme radius-control) |
| `--r-well` | `10px` | segmented well (concentric: 14 − 4) |
| `--r-thumb` | `9px` | switch thumb (concentric: 12 − 3) |
| `--r-seg` | `7px` | selected segment pane (concentric: 10 − 3) |
| `--r-ctrl-inner` | `6px` | eye button in a field (concentric: 11 − 5) |
| `--r-pill` | `999px` | pills: badges, switches, progress, swatch dots, traffic lights, grabber |

## Usage

- **Four Solid Glass rules.** (1) The finish is at the edge: rim + inner hairline + outer edge + contact + shade on every pane; never a gradient across a face. (2) Heavy, not airy: neutral grey tint, the blur softens what is behind without boosting its colour; the ground wash follows Nex (`glassAlpha`) where Nex defines it — macOS 26 Liquid Glass 0.56/0.66 wash + 0.28/0.65 tint (effective 0.683/0.881), macOS < 26 `underWindowBackground` 0.80, Windows 11 Acrylic `backdrop: "popover"` 0.84 (never unwash-transparent). The iOS 0.80/0.78, Mica 0.86 and web 0.80 fills and every blur/saturation value are prototype design choices (Nex has no iOS/Mica/web-blur branch). The opaque fallback is the theme background. (3) Depth is thickness: material band < face card < popover; thicker is more opaque. (4) One state: hovered, selected and held-open wear the same small pane of clear glass (`--sg-glass-state`).
- **Light/dark** switch the tokens on `:root[data-theme]`; `deg` values are pre-computed so the prototype holds no raw colour outside `:root`.
- **Platform material** is selected by `data-platform` on `:root` (`mac26`, `mac15`, `windows`, `ios`, `web`) and never read by the bench: only `.win` and `.closed-card` use `--sg-glass-fill` / `--sg-win-blur`. `data-fallback="true"` always wins (opaque background, no `backdrop-filter`). Windows' optional Mica path (`data-mica="true"`) uses `--sg-glass-fill-win-mica` / `--sg-blur-win-mica` and hides the app-drawn controls behind the nsh-drawn native captions.
- **Native window controls** belong to the window, not the header: top/whole variants draw the platform's controls and reserve the header. On macOS the runtime owns the traffic lights — its `titleBar().left` is the zoom button's right edge + 8 (≈77 pt on macOS 27.2 with 14 pt dots), not a fixed 80; the prototype's 12 pt dots / 20 pt cells / 80 pt reserve are simulated geometry. On Windows Acrylic the frameless path reports `titleBar().right = 0`, so the app reserves 138 pt for its own `windowControl` views; on the Mica hidden-title-bar path the runtime draws the captions and `titleBar().right = 138`. The `bottom` variant draws none in every platform mode (no close button at the top). Windows caption buttons are 3 × 46 pt at full band height with `#c42b1c` close hover; iOS has no nsh sheet window kind (nsh/base Menu's sheet grabber is a menu option, not a window sheet), so the 36 × 5 grabber row is app-drawn over `safeAreaInsets().top`; only the web fallback simulates a close button.
- **AI Live** (`--sg-ai-*`) is the recommended whole-glass specimen: a non-form live presence (drifting aurora glow, waveform bars, transcript, status) with a pause control; no text sits on the glow or wave, so the whole-glass ink stays the stock AA ink on the wash.
- **Radii are continuous**: every non-zero rounded box carries `corner-shape: squircle` and a radius from the table (a `border-radius: 0` box has no curve); nested radii are concentric, never inline subtraction.
- **The accents** are the destructive tone (only for destructive intent) and the success tone (only for success status); everything else is neutral grey + ink. Brand green marks the product tile only.
- **The test rig** (`--wp-*`) is a four-wallpaper, multi-colour desktop behind the translucent window; it is not part of Solid Glass and must never be shipped as a page background.
