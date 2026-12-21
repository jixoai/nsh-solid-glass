---
name: Solid Glass — SmallWindow
---

# Solid Glass — SmallWindow

The Solid Glass design system, read from this repo's own `theme/solid-glass.json` (oklch → sRGB, 8-bit rounding) and `src/sg/materials.ts`. Light rows are the theme's `light` scheme; `-dark` rows are the `dark` scheme. Pipeline/rinse values such as `--sg-face`, `--sg-ink-2` and the `-ink` tones are the ones `materials.ts` derives in code (color-mix / toneInk) and are pre-computed here so the prototype can stay `color-mix`-free. `--wp-*` rows are the prototype's desktop test rig (not theme tokens).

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
| `--sg-glass-fill` | `rgba(228, 230, 235, 0.78)` | material band: 78% background tint (light) / 78% (dark) |
| `--sg-glass-fill-whole` | `rgba(228, 230, 235, 0.80)` | whole-window material: 80% background tint |
| `--sg-blur` | `blur(26px) saturate(180%)` | pane blur recipe |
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
| `--sg-glass-fill-dark` | `rgba(13, 13, 13, 0.78)` | dark scheme · material band: 78% background tint (light) / 78% (dark) |
| `--sg-glass-fill-whole-dark` | `rgba(13, 13, 13, 0.80)` | dark scheme · whole-window material: 80% background tint |
| `--sg-blur-dark` | `blur(26px)` | dark scheme · pane blur recipe |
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
| `--space-5` | `12px` | in-card gap, title-bar padding |
| `--space-6` | `14px` | OTP group gap |
| `--space-7` | `16px` | body gap, window inner padding |
| `--space-8` | `22px` | face horizontal padding, band inset |
| `--space-9` | `24px` | window outer frame inset (18 pt radius + 4 pt wire = 22) |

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
| `--r-pill` | `999px` | pills: badges, switches, progress, swatch dots, close button |

## Usage

- **Four Solid Glass rules.** (1) The finish is at the edge: rim + inner hairline + outer edge + contact + shade on every pane; never a gradient across a face. (2) Heavy, not airy: neutral grey tint, the blur softens what is behind without boosting its colour; the light material tint is 78–80% background, dark the same. (3) Depth is thickness: material band < face card < popover; thicker is more opaque. (4) One state: hovered, selected and held-open wear the same small pane of clear glass (`--sg-glass-state`).
- **Light/dark** switch the tokens on `:root[data-theme]`; `deg` values are pre-computed so the prototype holds no raw colour outside `:root`.
- **Radii are continuous**: every rounded box carries `corner-shape: squircle` and a radius from the table; nested radii are concentric, never inline subtraction.
- **The accents** are the destructive tone (only for destructive intent) and the success tone (only for success status); everything else is neutral grey + ink. Brand green marks the product tile only.
- **The test rig** (`--wp-*`) is a four-wallpaper, multi-colour desktop behind the translucent window; it is not part of Solid Glass and must never be shipped as a page background.
