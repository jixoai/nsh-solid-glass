# Proposal: Solid Glass polish — icon, Controls, motion/concentric normalization, route BlurIn/BlurOut, en/zh-CN i18n

Refs #30.

## Why

The demo and public `sg` layer grew page by page; the same control is drawn separately on several
pages, only some interactive elements animate, nested radii do not always stay concentric, and the
Controls specimens (`NumberInput`, `OtpInput`, `RadioGroup`) are misaligned. The app also has no icon
and only English copy.

Upstream motion facts (checked 2026-12-18):

- `solid-glass.css` (pinned commit `6e8903e4`): colour/shadow transitions `150ms ease-out`;
  `sg-float-in 220ms cubic-bezier(0.22, 1, 0.36, 1)`; `sg-fade-in 240ms ease-out`; reduced motion
  turns the keyframes off.
- shadcn/ui (`apps/v4/registry/new-york-v4/ui/*`): popovers/tooltips/menus/select use
  `animate-in`/`animate-out`, `fade-in-0`/`fade-out-0`, `zoom-in-95`/`zoom-out-95` and
  `slide-in-from-*`/`slide-out-to-*` (direction + 2 spacing) at 200ms; dialogs 200ms; sheets
  300ms/500ms with `ease-in-out`; accordion `accordion-down`/`accordion-up` 200ms; switch thumb and
  tab triggers use `transition-all`/`transition-transform`.

## What changes

1. **App icon and brand mark** — a Solid Glass icon whose signature is the edge recipe (rim, inner
   hairline, outer edge, contact shadow, shade) and the three pane thicknesses; drawn to macOS icon
   standards (1024×1024, artwork inset 824/1024 on a transparent canvas, continuous squircle, soft
   contact shadow, no text). A full-bleed variant for web/Windows/Linux/iOS/Android is wired through
   `nsh.json` `"icon"`; the demo brand uses a native `GlassMark` drawn from theme tokens.
2. **Controls fixes** — rebuild the `NumberInput` (one framed field, concentric steppers, focus edge
   and transitions) and `OtpInput` (proper cells with focus/filled states, caret, grouped layout,
   complete state) specimens; center `RadioGroup` rows and the radio ring on the first text line.
3. **Normalized motion and concentric corners** — one shared motion module (`src/sg/motion.ts`)
   with `MOTION` tokens and style helpers aligned to the upstream numbers/curves above; one shared
   control layer (`src/sg/controls.tsx`) for switch, checkbox, radio, field frame, number, OTP and
   progress parts so pages stop redrawing them; `concentric(outer, inset)` helper and nested radii
   derived from it; every interactive element and surface moves (hover, press, selected, open/close)
   with reduced-motion respected by nsh.
4. **Page transition** — both public layouts switch pages through a shared `PageTransition`:
   nsh 0.10 page-level shared elements (`sharedBounds`/`sharedTransition`) plus a glass-panel
   BlurIn/BlurOut (opacity + blur + small vertical travel), alternating `fadeInDown`/`fadeOutDown`
   and `fadeInUp`/`fadeOutUp` per navigation; old page fades/blurs out, new page focuses in.
5. **i18n** — `nsh/i18n` translations in `locales/` for `en` and `zh-CN`; language switch in both
   shell layouts (follow-system + English + 简体中文); page registry titles/descriptions, every
   page's visible copy, accessibility labels and sample data translate reactively via `t()`;
   `nsh.json` `locales` declares the formatting languages.

## Non-goals

- No new product features or pages.
- No change to the `nsh` 0.10.0 pin, the theme tokens, or the neutrality/corner gates' rules.
- No screenshot/HTML replacements: every screen stays live native TSX.

## Success criteria

- `nsh check`, `nsh test`, `nsh build` pass; `nsh test` covers i18n, Controls interactions, motion
  helpers, concentric math and page transition wiring.
- `node scripts/check-neutrality.mjs` and `node scripts/check-corners.mjs` pass; upstream pin check
  passes.
- `nsh package --target web` emits favicon/apple-touch-icon/manifest icons from the new icon;
  `nsh package --target macos --sign -` shows the icon in the app bundle.
- Vision audit (macOS + web, light + dark, en + zh-CN): icon crisp at small sizes, Controls aligned,
  animations present and consistent, page transition shows blur focus/defocus with alternating
  direction.
- Public layer changes documented and tagged `sg-v1.2.0`; Pages and Release rebuilt from the new
  source.
