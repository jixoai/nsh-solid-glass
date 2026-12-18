# Tasks: GitHub Pages + Releases + README

Refs #28. Implementer subagent; orchestration review before merge/publish.

## Slice 1 — README + publishing script (files: `README.md`, `scripts/publish-pages.sh`; evidence `.agents/reports/2026-12-18-pages-release/s1/`)

- [ ] 1.1 Update README: live demo `http://nsh-solid-glass.jixoai.com/`, releases link/downloads (macOS app + web zip), current tag `sg-v1.1.1`, package/build commands, Gatekeeper/ad-hoc note, Windows/Linux host-build note.
- [ ] 1.2 Add `scripts/publish-pages.sh` (bash; builds `nsh package --target web -o <tmp>`, prepares orphan `gh-pages` worktree/branch with static contents + `CNAME` + `.nojekyll`, commits, pushes; flags/`--dry-run` safe; verify shellcheck/bash -n).
- [ ] Acceptance: README accurate; `bash -n scripts/publish-pages.sh` 0; gates green.

## Slice 2 — artifacts + publish (owner: orchestrator/subagent; evidence `.agents/reports/2026-12-18-pages-release/s2/`)

- [ ] 2.1 Build artifacts: web static (`nsh package --target web`), macOS `.app` (`nsh package --target macos --sign -`), zip them as `nsh-solid-glass-web.zip`, `nsh-solid-glass-macos-arm64.zip` + `SHA256SUMS.txt`.
- [ ] 2.2 Push `gh-pages` branch (static site + CNAME + .nojekyll); enable Pages via GitHub API (source gh-pages /, cname `nsh-solid-glass.jixoai.com`); verify HTTP/HTTPS 200 + rendering.
- [ ] 2.3 Create GitHub Release on tag `sg-v1.1.1` with assets + notes (live URL, install/run, platform boundaries).
- [ ] Acceptance: live URL 200 & renders; release assets downloadable; checksums match.

## 审查门禁

- [ ] A 安全/边界：no secrets in repo/pages/release; Pages only public demo static site; no private hosts/prior-brand strings; neutral gate.
- [ ] B 功能/链路：README links/commands accurate; publish script reproducible/`--dry-run`; release assets checksums; Pages source branch correct.
- [ ] C 视觉/设备：headless screenshot of live Pages URL (web shell loads, dark/light, no console error) via vision subagent.

## Evidence

- `.agents/reports/2026-12-18-pages-release/`
