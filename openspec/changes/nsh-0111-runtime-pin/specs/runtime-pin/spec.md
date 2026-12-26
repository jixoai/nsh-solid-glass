# nsh 0.11.1 runtime pin spec

## Requirement: runtime pin names 0.11.1 (`9b9260c`, the `v0.11.1` tag)
- **WHEN** the project's runtime pin is read in the current tree
  **THEN** `.github/workflows/ci.yml` installs nsh `0.11.1`; `scripts/check-nsh-release.mjs`
  defaults to `0.11.1` and prints `nsh 0.11.1 (9b9260c)`; README ×12 name
  `NSH 0.11.1 (\`9b9260c\`)` and require `nsh` `0.11.1+`; AGENTS.md, INTEGRATION.md,
  `research/platform-matrix-0.10.md` (content; filename kept for links),
  `research/liquid-glass.md`, `research/reactbits.md`,
  `research/solid-glass-ai-parity.md`, `src/pages/platform-facts.ts` and the
  current-runtime `locales/**` labels name `0.11.1`; the shell chips
  (`AppShell`, `NativeShellDemo`, `UnifiedShellDemo`, `src/preview/specimens/shell.tsx`)
  read `NSH 0.11.1`, `App.test.tsx` expects it, and the `check-i18n.mjs`
  technical-literal allowlist and self-test accept it.
- **WHEN** a historical note is read (migration notes for released versions,
  archived OpenSpec changes, `feat-sg-ai-chat-view` stage docs, "shipped in
  sg-v…" clauses, or a measurement recorded on 0.11.0)
  **THEN** its historical version/commit text is unchanged.
- **WHEN** the 0.11.1 CLI runs
  **THEN** `nsh check` is clean, `nsh test .` is 701/701 in 76 files, `nsh build`
  succeeds, and `nsh package --target web` produces the static site with a
  non-empty `browser.<digest>/runtime.js` that `scripts/web-boot.mjs` accepts.

## Requirement: no surface change
- **WHEN** the change lands
  **THEN** `src/sg/index.ts`, public props, theme tokens, motion values,
  `SG_VERSION`/`nsh.json` version, Preview catalog counts, test counts,
  contract-gate self-check count and AI parity count are unchanged; the shared
  `~/.nsh/bin/nsh` and `~/.nsh/runtime/web` are not modified.
