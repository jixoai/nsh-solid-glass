# Tasks: sg-readme-screenshots

Docs/assets-only patch on top of `sg-v2.9.11`.

- [ ] Capture all 12 README views from the native macOS host with the 0.11.1 CLI extracted to `/tmp` (`NSH_BIN=/tmp/nsh-0111-probe/extract/nsh/bin/nsh scripts/capture-macos.sh /tmp/sg-shots <page...>` with `NSH_SG_APPEARANCE=light|dark` and `NSH_SG_SHELL=native|unified` for the two shell views), 2880×1800 PNG each; verify each image visually (title chips `Solid Glass v2.9.11` / `NSH 0.11.1`, content not loading/empty) and kill the macOS host after the run.
- [ ] Map the 12 captures onto the existing README names: `preview-light`, `preview-dark`, `controls-light`, `forms-light`, `navigation-light`, `progressive-blur-light`, `overlays-dark`, `collections-dark`, `ai-dark`, `effects-dark`, `native-shell-light`, `unified-shell-dark`.
- [ ] Convert to 1200×750 WebP with `cwebp -q 82` (resize first with `sips -Z 1200`) and overwrite `docs/screenshots/<name>.webp`; confirm all 12 stay 1200×750 and the total size stays reasonable (previous 12 files ≈ 630 KB).
- [ ] Update the recorded evidence lines in `AGENTS.md` and `INTEGRATION.md` (date 2026-12-27, macOS AppKit host 1440×900, nsh 0.11.1, sg-v2.9.11) without rewriting frozen historical clauses.
- [ ] Gates: `nsh check`, `nsh test .` (701/76), `nsh build`, every `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`, `git diff --check`; confirm `git diff` touches no `src/**`, `locales/**`, `scripts/**`, `theme/**`, `nsh.json`, `src/sg/version.ts`.
- [ ] Commit explicit paths with the identity marker; push branch `docs/sg-readme-screenshots`; no PR, no tag.
