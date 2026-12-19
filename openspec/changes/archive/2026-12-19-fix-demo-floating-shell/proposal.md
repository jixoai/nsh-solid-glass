# Change: Demo window uses Glass Shell + Floating Canvas

## Why

The Glass Shell + Floating Canvas design exists as the public `floatingCanvas` option and as preview
variants, but the demo's own window still mounts the classic shell: the top bar draws a bottom divider,
the rail draws a right divider, and the page sits in a separate content column. Issue #66 records the
Owner's feedback: the app's own window should show the finished design — no divider line between the top
bar and the left column, no divider line between the left navigation and the main content, and the page
inside one floating card separated from top and left by layering/elevation alone.

## What Changes

- Pass `floatingCanvas` in both demo wrappers (`src/shell/AppShell.tsx` and `src/shell/NativeShellDemo.tsx`)
  so the app's own window renders the Glass Shell + Floating Canvas design (full-window chrome, one floating
  content card, status dock/bar inside the card, no top/left or rail/content divider lines). The classic
  branch remains available through the public prop and preview variants.
- Keep the public `floatingCanvas` default unchanged (`false`) and leave the classic/default branch unchanged.
  No public component, prop, material, motion or runtime API changes; the floating branch's divider/padding
  behavior is corrected so its page grid matches the classic layout and its chrome has no divider lines.
- Add an App test assertion that the demo home renders the floating chrome + card (not the classic content
  column), and update safe-area geometry tests to inspect the floating card.
- Update README/AGENTS/INTEGRATION current-pin wording for `sg-v1.5.3` and note that the demo wrappers use
  `floatingCanvas`.

## Impact

- Demo-window default plus a floating-branch grid/divider correction and docs; additive release tag `sg-v1.5.3`
  on top of `sg-v1.5.2`. Runtime stays nsh `0.10.1` (`b799cb0`); theme, tokens and public API are unchanged.
