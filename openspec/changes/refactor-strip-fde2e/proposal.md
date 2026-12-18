# Proposal: T0 — strip prior-brand coupling; make the repo clean, reliable, neutral

Refs #8. Tracking #5. Owner directive 2026-12-18: the early demo was coupled to a prior internal product/brand; all of
that coupling must be removed so NSH Solid Glass is a clean, reliable, neutral project.

## Why

The first pass reused identifiers, sample copy, links and screen names from another product (app id, display name,
brand line in the shell, four "Center" screens under `src/pages/center/`, sample data with the prior publisher and
domains, README deploy links, report generator brand default, historical reports and old openspec text). A reader or a
fork should see only Solid Glass + nsh: neutral identity, neutral sample content, neutral docs, no dead links to a
private host.

## What changes

- **Identity**: `nsh.json` name → `NSH Solid Glass`, id → neutral reverse-DNS (`org.nshsolidglass.demo`);
  `AppShell` brand → `Solid Glass`; report generator default brand neutral; README/AGENTS intro describes Solid Glass on
  nsh without referencing the prior product.
- **Screens**: rename `src/pages/center/` → `src/pages/showcase/`, page ids `center-*` → `showcase-*`, group `Center`
  → `Showcase`, titles `Showcase · Store/Detail/Settings/Downloads`; update `registry.ts`, `App.test.tsx`,
  `scripts/capture-web.sh`, Overview walk-links.
- **Sample content**: neutralize all copy/data that named the prior brand, domains, publisher and paths
  (`src/pages/center/data.ts`, `Store/Detail/Settings/Downloads`, `Collections/Controls/Editors/Forms/Navigation/Overlays/Table/Text/…`,
  `README.md`, `AGENTS.md`): use generic/fictional neutral names and reserved `.test`/`.invalid` hosts instead of real
  private hosts; remove external links to the prior brand domain.
- **Historical artifacts**: sanitize/remove prior-brand references in old `openspec/changes/*`, `reports/*`, `research/*`
  (old branded screenshots/reports removed; archive README neutral); no tracked file may contain the prior brand
  identifiers (case-insensitive domain/brand/publisher/app-id/center ids).
- **Guard**: add `scripts/check-neutrality.mjs` (Node stdlib) that scans tracked files for the forbidden brand tokens
  (constructed so the script does not match itself) and exits non-zero on any hit; wire it into `.github/workflows/ci.yml`
  and document the gate in AGENTS/README.

## Non-goals

- Rebranding the upstream Solid Glass theme or nsh itself (their names stay).
- Changing the visual design or the feature scope of the demo.
- Rewriting git history.

## Success criteria

- `node scripts/check-neutrality.mjs` exits 0; the same command fails on a planted forbidden token (red path).
- `nsh check`, `nsh test`, `nsh build` exit 0; `App.test.tsx` asserts the neutral brand and Showcase navigation.
- Manual review of product "Center"/brand copy finds no prior-product references; README/AGENTS are neutral and have no
  private-host links; `src/pages/center` no longer exists.
