# Tasks: fix-toast-placement

- [x] Reproduce the click failure and identify the root cause: `ToastViewport` snapshotted `props.placement` at mount instead of reading it reactively.
- [x] Fix `ToastViewport` to compute placement/alignment/insets through accessors so placement clicks move the visible toast.
- [x] Add headless regression test (Kit page: Top left / Top center / Left center / Bottom right move the toast and return exactly) + contract probe for reactive placement.
- [x] Shipped in PR #74 (rebase-merged `5eb9bea`, independent review MERGE at `eff724c`, P0=0/P1=0); tag `sg-v1.7.0` cut at this archive commit; release/Pages/consumer notification completed in the release cut.
