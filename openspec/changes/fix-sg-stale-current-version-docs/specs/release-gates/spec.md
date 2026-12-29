# Release doc-claim gate spec

## Requirement: current-release doc claims name SG_VERSION
- **WHEN** `node scripts/check-version.mjs` runs on the tree
- **THEN** `AGENTS.md` / `INTEGRATION.md` current-version claims and every `sg-vX.Y.Z` token in the 12 `README*.md` equal `sg-v<SG_VERSION>`.

## Requirement: stale claims fail the gate
- **WHEN** a current claim or README token names a different tag
- **THEN** `check-version.mjs` exits 1 naming the file and claim; `--self-test` proves 11 checks incl. stale currently/SG_VERSION/current-pin/Current-in/README fixtures.
