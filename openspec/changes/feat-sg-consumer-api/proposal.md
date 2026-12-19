# Change: Consumer API capabilities for sg-v1.4.0

## Why

Applications that consume the shared layer need a few composition surfaces the current kit does not expose:
tooltip/slot composition on actions, uncontrolled fields, dialog sizing, fullscreen sheets, capped scroll areas and
data-driven toasts. All of them are additive: existing props and rendering stay unchanged when the new options are
unused.

## What Changes

- **Actions:** add `tooltip?: string` to `Button` and `IconButton` (the glass bubble attaches to the control host,
  with no wrapper View) and `leading?: JSX.Element` / `trailing?: JSX.Element` slots to `Button`. Slot order is
  `leading`, `icon`, `label`, `children`, `iconRight`, `trailing`; while `loading`, the spinner takes the `icon` slot
  only.
- **Fields:** make `Input`/`Textarea` `value` optional, add `defaultValue`, `onFocus`, `onBlur` and `invalid`.
  `invalid` merges with `error`; either paints the destructive edge and sets `accessibilityState.invalid`.
- **Dialog:** add `size?: "sm" | "md" | "lg"` (360/420/640; `width` still wins) and `maxHeight?: number` with an
  internal body scroll; `ConfirmDialog`/`AlertDialog` pass both through.
- **Sheet:** add `fullscreen?: boolean`; the panel fills the window, keeps safe-area insets and the existing
  header/close/footer structure, and overrides `width`/side sizing while `side` still selects the slide edge.
- **ScrollArea:** document `height`/fill semantics and add `maxHeight?: number`; with neither the view fills its
  parent's height.
- **ToastViewport:** add `toasts?: readonly ToastItem[]` and `onDismiss?: (id: string) => void`, with exported
  `ToastItem`; `children` stays supported and both forms coexist. No auto-dismiss timer is invented because
  `nsh/base` owns no toast clock.
- **Tabs:** keep the items-driven `Tabs` and `PanelTabs.renderPanel` as the public path; no shadcn-style
  `TabsContent` API is added. This decision is documented for consumers.
- **Docs/tests:** update `INTEGRATION.md`, fixtures and headless tests for every addition; the Components Preview
  manifest needs no new entry because no new component function or public value is exported.

## Impact

- Public additions only; no version bump, tag or release in this change.
- nsh pin remains `0.10.1` (`b799cb0`).
- Existing gates remain authoritative: `nsh check`, `nsh test`, `nsh build`, and `scripts/check-*.mjs`
  (including `check-kit-coverage.mjs`, which is unaffected because only types are added).
