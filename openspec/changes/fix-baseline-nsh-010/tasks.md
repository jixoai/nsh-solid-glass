# Tasks: baseline — nsh 0.10 pin, upstream hash-pin, CI

Refs #1. Owner: implementer subagent in a dedicated worktree; independent reviewer before merge.

## Slice 1 — nsh 0.10 compatibility (owner: implementer)

- [ ] 1.1 Fix `src/pages/Collections.tsx` `RichEditorStyles`: replace `listMarker` with `bulletMarker` and `orderedMarker` (same muted colour); confirm against `.nsh/types/nsh/base.d.ts`.
- [ ] 1.2 Replace/remove the template tests: `App.test.tsx` asserts the real shell renders (e.g. nav title / appearance toggle) instead of "counts taps"; the research probe's test is removed/archived with the probe (coordinate with `feat-native-glass`, which moves `research/corner-shape/probe`).
- [ ] 1.3 Update runtime pin copy: `README.md`, `AGENTS.md`, `scripts/check-nsh-release.mjs` default pin = `0.10.0` / `138a434`; `src/shell/AppShell.tsx` chip, `src/pages/Overview.tsx`, `src/pages/Platform.tsx`, `src/pages/Coverage.tsx` show 0.10.x and the real export facts; keep `check-nsh-release.mjs` runnable.
- [ ] Acceptance: `~/.local/bin/nsh check`, `~/.local/bin/nsh test`, `~/.local/bin/nsh build` all exit 0.

## Slice 2 — upstream hash-pin (owner: implementer)

- [ ] 2.1 Fetch `deeplethe/solid-glass` at `6e8903e494a15491ceda38fafea5056c95a74d44`, record `theme/solid-glass.lock.json`: repo, commit, date, file path, blob SHA (`debce9f0583b3f98905ae873f752e4fdc03fdc54`), SHA-256 (`c3c9e4e739f2b3f991d2412c07970f53df4a54f9d416ec3e8e1c0d5261e84bc3`), lines (1409), license MIT, NOTICE reference.
- [ ] 2.2 Reconcile `theme/solid-glass.json` with the pinned CSS: add missing custom tokens (`glass-blur`, `glass-blur-control`, `glass-state-armed`, `primary-solid`, `mark-solid/rim/edge/line`, `code-inline`, `syn-*`, fonts if nsh accepts them) in light and dark, resolving `var(--x)` to literal token values where nsh `token()` needs them; keep all 70 existing tokens; record rounding of `radius-control` (0.7rem → 11px) if kept.
- [ ] 2.3 Add `scripts/check-upstream-pin.mjs` (Node stdlib only): `--check` (default) fetches the pinned/latest `src/solid-glass.css` and compares SHA-256 to the lock; verifies `theme/solid-glass.json` token parity by parsing the CSS custom properties; prints a readable diff summary; exits non-zero on drift/tamper; `--update [ref]` rewrites the lock and prints the change for review. Handle network failure with a clear diagnostic and non-zero exit in check mode (offline local parity check still possible via `--local` if desired).
- [ ] 2.4 Document the workflow in README/AGENTS: "upstream updates → run check → inspect diff → update lock + theme → commit".
- [ ] Acceptance: `node scripts/check-upstream-pin.mjs --check` exit 0; tampering the lock hash makes it exit non-zero (red-path evidence).

## Slice 3 — minimal CI (owner: implementer)

- [ ] 3.1 Add `.github/workflows/ci.yml` (pull_request + push to main): checkout, `native-shell/setup-nsh@v1` (version `0.10`), `nsh check`, `nsh test`, `nsh build`, `node scripts/check-upstream-pin.mjs --check`.
- [ ] 3.2 Keep workflow minimal (one job); note macOS-only verification outside CI in the change evidence.
- [ ] Acceptance: YAML parses; every command runs locally green with `~/.local/bin/nsh`.

## 审查门禁 (three-axis, independent subagents; P0/P1 = 0 to merge)

- [ ] A 安全红队 / 边界：capability/env 声明未扩大（`nsh.json` 仅既有 host）、无密钥入库、pin 脚本只读外部 URL 且失败时非零退出、无遗留进程/端口；由独立子代理复核。
- [ ] B 功能与链路红队：逐项核对 `nsh check`/`nsh test`/`nsh build`/pin check 的实际输出；验证 `theme/solid-glass.json` 与上游 6e8903e4 的 token 一一对应（缺/多/改值逐条解释）；红路径：篡改 lock 后 pin check 必须失败；由独立 reviewer 子代理复核（不得实现方兼任）。
- [ ] C 视觉与设备红队：web 截图确认 `Collections` rich editor 列表标记、runtime 文案更新后页面无破损；明暗成对；由独立 vision/视觉子代理复核。

## Evidence

- `.agents/reports/2026-12-18-baseline/`（命令输出、红路径、pin 校验输出、截图；报告目录不入库）
- 提交绑定最终 head；`nsh check`、`nsh test`、`nsh build` 输出摘要写入 PR。
