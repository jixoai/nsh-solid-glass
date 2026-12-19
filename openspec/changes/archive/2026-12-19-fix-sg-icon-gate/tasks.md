# Tasks: harden the icon gate and wire the icon-data check into CI

Refs #50 #46 #49. Owner: implementer subagent in worktree `.worktrees/nsh-solid-glass-task-icon-gate` (branch
`fix/sg-icon-gate`); independent reviewer before merge. Base `aa47975`.

- [x] 1.1 Harden `scripts/check-icon.mjs` import detection: reject dynamic `import()`, `export * as ns from`, query/hash suffix, uppercase extensions, non-line-start imports, comment/whitespace-separated imports; keep comments/prose and `./assets/icon` TS-module imports clean; verify `src/sg/assets/icon.ts` exports `BRAND_ICON_SRC`.
- [x] 1.2 Fix duplicate `src/sg/brand.tsx:` prefix in reported problems.
- [x] 1.3 Add `node scripts/gen-icon-data.mjs --check` step to `.github/workflows/ci.yml` (and keep `check-icon`).
- [x] 1.4 Extend `scripts/check-icon.mjs --self-test` red cases covering every bypass form and the missing-export case; ensure existing 33 checks stay green. **54 checks pass.**
- [x] 1.5 Update docs only where needed (README/AGENTS/INTEGRATION gate descriptions); run `nsh check`, `nsh test`, `nsh build` if production files change (gate-only changes still run full gates), all `scripts/check-*.mjs` + self-tests, `git diff --check`.
- [x] 1.6 Refresh the stale preview-catalog `GlassMark` copy (en/zh-CN) to name the generated data URI in `src/sg/assets/icon.ts` (issue #50 P2-1).
- [x] Commit with identity marker; push branch; open PR `Fixes #50`; do not merge.

## 审查门禁

- [x] A 安全红队 / 边界（独立子代理）：gate changes only; no secret/network/new dependency; no bypass remaining; no leftover processes.
- [x] B 功能与链路红队（独立 reviewer）：every self-test red path really fails; clean source passes; CI command path correct; docs consistent.
- [x] Release sg-v1.5.2（tag、macOS/web release assets、Pages），归档 change。
