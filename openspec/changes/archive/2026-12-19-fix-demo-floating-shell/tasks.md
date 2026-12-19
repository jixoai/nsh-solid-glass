# Tasks: fix-demo-floating-shell

- [x] Pass `floatingCanvas` in `src/shell/AppShell.tsx` and `src/shell/NativeShellDemo.tsx`; keep public default opt-in.
- [x] Add App test assertion for the demo floating chrome/card; update `mobile.test.tsx` safe-area geometry to the floating card.
- [x] Bump `src/sg/version.ts` + `nsh.json` to `1.5.3`; reconcile README/AGENTS/INTEGRATION current pin and demo-wrapper note.
- [x] Run `nsh check`, `nsh test .`, `nsh build`, all lint gates + self-tests, `gen-lucide --check`, upstream pin.
- [x] Visual check: live demo window renders floating canvas with no top/left or rail/content divider line.
- [x] Independent review MERGE (P0=0, P1=0); PR #68 merged (`4393c31`); tag `sg-v1.5.3` cut at this archive commit; release/Pages/#66/consumer notification completed in the release cut.
