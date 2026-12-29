# Change: stale current-release claims in AGENTS.md after sg-v2.11.0 + check-version rule (e) doc claim guard

On top of `sg-v2.11.0` (`84603cc`, PR #187). Docs + gate-only patch. No
`src/sg/**`, theme, motion, runtime or version change; 717 tests / 77 files,
724 contract self-checks unchanged.

## Why

The `sg-v2.11.0` release commit (`84603cc`) updated the "Consumers pin the current
tag" bullet, `INTEGRATION.md` and the 12 READMEs, but two current-release sentences
in `AGENTS.md` still named `sg-v2.10.0`:

- `AGENTS.md:70` — "The shells show the current **Solid Glass release** … currently
  `v2.10.0` / tag `sg-v2.10.0`".
- `AGENTS.md:72` — "`Confirmation` contract, … `SG_VERSION` and `nsh.json` are
  `sg-v2.10.0`".

`scripts/check-version.mjs` only checked `version.ts` / `nsh.json` / barrel /
shells, so a stale doc claim passed every gate. The same release also left the
`check-kit-contracts.mjs` rule (x) comment (`pre-sg-v2.10.0` frozen-note wording)
pointing at the previous release, but that is a comment only and left as-is.

## What changes

- `AGENTS.md:70` → `currently \`v2.11.0\` / tag \`sg-v2.11.0\``; `AGENTS.md:72` →
  `\`SG_VERSION\` and \`nsh.json\` are \`sg-v2.11.0\``.
- `scripts/check-version.mjs` rule (e) (`docVersionProblems`): `AGENTS.md` /
  `INTEGRATION.md` current claims (`currently version/tag`, `SG_VERSION and nsh.json`,
  `is the current pin`, `the current pin is`, `is current (`, `Consumers pin the
  current tag`) must name `sg-v<SG_VERSION>`, and every `sg-vX.Y.Z` token in the 12
  `README*.md` must be the current tag (READMEs carry no historical tags). Header
  rule list and AGENTS gate description updated; self-test 5 → 10 checks.
- OpenSpec `fix-sg-stale-current-version-docs`.

## Out of scope

- README screenshot recapture for sg-v2.11.0 (screenshots still show v2.10.0 chips;
  recorded as the release boundary).
- `check-kit-contracts.mjs` rule (x) comment wording (`pre-sg-v2.10.0` → current):
  comment-only, no behaviour.
