# Proposal: GitHub Pages demo + Releases native artifacts + README

Refs #28.

## Why

The demo now has a public repo (jixoai/nsh-solid-glass, visibility public) with DNS `nsh-solid-glass.jixoai.com`
CNAME → `jixoai.github.io`, but no Pages site, no Releases, and README still says there is no hosted demo.

## What changes

- Publish the static web package (`nsh package --target web`) to GitHub Pages branch `gh-pages` with `CNAME`
  (`nsh-solid-glass.jixoai.com`) and `.nojekyll`; enable Pages via API with custom domain.
- Package native artifacts from the same source: macOS `.app` (ad-hoc signed) and the web static zip; publish a
  GitHub Release on tag `sg-v1.1.1` with `nsh-solid-glass-web.zip`, `nsh-solid-glass-macos-arm64.zip` and
  `SHA256SUMS.txt`; document macOS Gatekeeper/ad-hoc caveat and Windows/Linux host-build boundary.
- Add reproducible `scripts/publish-pages.sh` (build web, update `gh-pages`, push) and document it.
- Update README: Live demo URL, Releases downloads, current public-layer tag `sg-v1.1.1`, package commands.

## Success criteria

- `http://nsh-solid-glass.jixoai.com/` serves the live demo (200, app loads, dark/light shell renders).
- Release `sg-v1.1.1` has the web zip, macOS zip, checksums, and install/run notes.
- README updated and accurate; gates (`nsh check/test/build`, neutrality, corners) green.
