# Change: `SearchField` accessible-name fallback for empty strings

Follow-up on the `feat-sg-search-field` PR #172 review P3. Patch on top of
`sg-v2.9.12`; no public API change, no default change, no theme/motion/runtime
or version change.

## Why

`SearchField` named itself with `props.accessibilityLabel ?? props.placeholder
?? "Search"`. Nullish coalescing does not fall back on an empty string, so a
consumer passing `placeholder=""` (or an empty `accessibilityLabel`) produced
an empty accessible name — a field a screen reader cannot announce — instead
of the documented "Search" default.

## What

- `SearchField` (`src/sg/kit/consumer.tsx`) computes its accessible name with
  `fieldLabel()`: `props.accessibilityLabel?.trim() || props.placeholder?.trim()
  || "Search"`. Empty and whitespace-only strings count as absent and fall
  through to the next source; non-empty labels and placeholders keep the same
  precedence and are trimmed at their ends (leading/trailing whitespace is
  removed).
- Tests: `src/sg/kit/search-field.fixture.tsx` adds an empty-placeholder and a
  whitespace-only-placeholder field; the existing live test in
  `src/sg/kit/search-field.test.tsx` asserts both name themselves `"Search"`
  (no new `test(...)`, suite stays 715 tests / 77 files).
- Contract gate `scripts/check-kit-contracts.mjs` rule (v): the label-fallback
  probe matches the new `fieldLabel()` helper and the self-test negative
  fixture reverts it to `?? "Search"`; rule (v) stays 12 probes + 12 self-test
  cases (640 self-checks).
- Docs: a sentence in the `AGENTS.md` SearchField bullet and a next-release
  migration note in `INTEGRATION.md`; `sg-v2.9.12` notes stay intact.

## Non-goals

- No new prop, no label fallback beyond the documented chain, no version bump
  or tag.
