# Change: i18n scanner gaps and page-transition contract (#32, #33 Batch 3)

## Why

Issue #32 registered the remaining sg-v1.2.0 follow-ups:
- The i18n scanner (`scripts/check-i18n.mjs`) misses copy carried in JSX
  expression children (`<Text>{"Install now"}</Text>`), ternary/template
  object values (`{ title: ready ? "Ready" : "Idle" }`), object keys `name`/
  `content`, props `value`/`name`/`alt`/`children`, and mixed JSX text that
  contains parentheses (`<Text>Release {version} (beta)</Text>` — only
  "Release" is flagged, the mixed half is silently skipped). Self-tests prove
  nothing for these shapes.
- `PageStack`'s outgoing clone is a fresh `renderPage(previous)` instantiation
  at scroll 0 and fresh state/mount effects: for the ~280 ms BlurOut the old
  page snaps to top/initial state and re-runs mount effects. This needs either
  a state/scroll-preserving outgoing visual or an explicit documented contract.
- Reduced-motion mid-transition toggle: the effect tracks `reduceMotion()` but
  there is no runtime test; nsh's test API exposes `reducedMotion` only at
  open time (no setter in `.nsh/types/nsh/test.d.ts`), so test what is possible
  (reduced-motion open path already exists; document the toggle path as a
  contract with a unit-level proof or module stub) — or prove the effect's
  settle path with a reduced-motion stub.

## What Changes

- Extend `scripts/check-i18n.mjs`:
  - flag bare copy in JSX expression children (`<Text>{"…"}</Text>`, template
    literals, ternaries) unless translated or allowlisted;
  - flag object-literal copy for keys `name`, `content` in addition to the
    existing list, and for ternary/template values (`title: ready ? "Ready" : "Idle"`);
  - add visible props `value`, `name`, `alt`, `children` (when literal copy;
    keep attribute/state values allowlisted via comparison/selector context);
  - flag the trailing mixed JSX text after an expression even when it contains
    parentheses (e.g. `(beta)`), not only the leading segment;
  - add self-test cases (red + green) for every new shape and ensure the repo
    scan stays clean (fix any real bare copy the tightened scanner finds).
- `PageStack` outgoing clone contract: implement scroll/state preservation for
  the common case (pass the previous page id plus a `preserveScroll`/scroll
  capture or render the outgoing clone from a cached element/snapshot rather
  than a fresh `renderPage` call), OR — if nsh cannot snapshot a live tree —
  document the exact contract on `PageStackProps`/INTEGRATION (fresh instance
  at scroll 0 for the 280 ms exit; pages with mount effects/scroll should
  expect one extra mount; `renderPage` may be called twice) and add a test that
  pins the observable behaviour (e.g. outgoing clone exists, page state is
  live after the exit, clone removed after PAGE_EXIT_MS). Prefer a real fix:
  capture the outgoing page's rendered element at the moment of the switch
  (renderPage(previous) is still called; nsh has no tree snapshot, so a
  documented contract plus an optional `outgoing` prop or `preserveOutgoing`
  behaviour where the clone reuses the same component key/state—test what is
  possible). Decide with evidence in the worktree and record the decision.
- Add runtime/unit tests for reduced-motion: at minimum assert the
  reduced-motion open path (no clone, no timers), and prove the mid-transition
  settle branch via a module stub or a clock-driven test if nsh can flip the
  setting (check `.nsh/types/nsh/test.d.ts` for any setter; if none, use
  `modules` stubs to simulate `nsh` reducedMotion accessor change and drive the
  effect, or document + test the pure `pageMotion` rest state).

## Impact

Demo/gate/test changes plus possibly a `PageStack` contract/prop addition
(additive). No theme or runtime pin change.
