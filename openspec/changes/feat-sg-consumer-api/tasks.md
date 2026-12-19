# Tasks: feat-sg-consumer-api

- [x] Add `tooltip` to `Button`/`IconButton` through the shared glass bubble; add `leading`/`trailing` slots with a
  documented order and loading behaviour.
- [x] Make `Input`/`Textarea` `value` optional; add `defaultValue`, `onFocus`, `onBlur`, `invalid`; keep controlled
  usage unchanged and show the destructive edge at rest and while focused.
- [x] Add `Dialog` `size`/`maxHeight` (internal body scroll, fixed header/footer) and pass both through
  `ConfirmDialog`/`AlertDialog`.
- [x] Add `Sheet` `fullscreen` with safe-area padding and unchanged header/close/footer structure.
- [x] Document `ScrollArea` height semantics and add `maxHeight`; test capped and fixed-parent fill contexts.
- [x] Add `ToastViewport` `toasts`/`onDismiss` and export `ToastItem`; keep `children` and test tone/action/close.
- [x] Document the items-driven Tabs decision and the absence of a `TabsContent` API.
- [x] Update `INTEGRATION.md`, fixtures and headless tests.
- [x] Gates: `nsh check`, `nsh test`, `nsh build`, every `scripts/check-*.mjs` (+ self-tests), upstream pin
  `--local`, `git diff --check`.
- [ ] Independent review and merge; release and tag remain outside this change.
