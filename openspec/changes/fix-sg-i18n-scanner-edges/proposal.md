# Change: i18n scanner edge hardening (#32)

## Why

The `sg-v1.11.0` review of `scripts/check-i18n.mjs` left three non-blocking
scanner edges (issue #32 residual):
- `scanRangeForEvents` lacks the regex-literal skip that `scanJsBrace` has: a
  top-level `const re = /<Tag>/;` is treated as a JSX element and can produce
  false hits or swallow later expressions.
- String operands of comparisons (`kind < "m"`, `count <Limit > "x"`) are
  reported as copy.
- Dedupe by line+message undercounts identical strings on one line (two
  `<Text>Install now</Text>` siblings report once), though the gate still fails.

## What Changes

- Apply the same regex-literal skip in `scanRangeForEvents` as in
  `scanJsBrace` (single shared helper), keeping top-level regex literals intact.
- Do not treat a string literal immediately preceded by a comparison operator
  (`<`, `>`, `<=`, `>=`, `===`, `!==`, `==`, `!=`) as copy.
- Keep dedupe by line+message (intentional: file element walk and prop/object
  expression scans both reach nested JSX) but make it count per unique problem
  location: dedupe only across the two overlapping scan paths, not across
  distinct elements; simplest: track dedupe only within the same pass/offset
  or include an occurrence index in the key. Implementer decides with evidence.
- Add `--self-test` probes for each (top-level regex with later style/object
  values clean; comparison string operand clean; same-line two bare texts
  report 2).

## Impact

Gate script + self-tests only; no runtime or public API change.
