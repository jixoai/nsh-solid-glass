# Tasks: fix-demo-floating-shell

- [x] Pass `floatingCanvas` in `src/shell/AppShell.tsx` and `src/shell/NativeShellDemo.tsx`; keep public default opt-in.
- [x] Add App test assertion for the demo floating chrome/card; update `mobile.test.tsx` safe-area geometry to the floating card.
- [x] Bump `src/sg/version.ts` + `nsh.json` to `1.5.3`; reconcile README/AGENTS/INTEGRATION current pin and demo-wrapper note.
- [x] Run `nsh check`, `nsh test .`, `nsh build`, all lint gates + self-tests, `gen-lucide --check`, upstream pin.
- [x] Visual check: live demo window renders floating canvas with no top/left or rail/content divider line.
- [ ] Independent review (MERGE), merge PR, archive this change, tag `sg-v1.5.3`, publish Release + Pages, close #66 and notify consumers.
