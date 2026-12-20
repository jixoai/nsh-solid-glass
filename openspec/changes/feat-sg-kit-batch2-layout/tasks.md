# Tasks: feat-sg-kit-batch2-layout

- [x] Add `src/sg/kit/layout.tsx`: `SplitView`, `DockArea`, `NavStack`/`NavPage`, `createNavStack` re-export and `TitleBar` wrappers over `nsh/base`.
- [x] Export the styled accordion parts `AccordionHeader`, `AccordionItem`, `AccordionTrigger` and `AccordionPanel` from `src/sg/kit/navigation.tsx` while keeping `Accordion` behaviour.
- [x] Add the `Menu` wrapper in `src/sg/kit/overlays.tsx` over `nsh/base` `Menu` with the SG popover pane and popup motion; keep `DropdownMenu`/`ContextMenu`/menu parts unchanged.
- [x] Export all new values and types from `src/sg/index.ts`; allowlist the native `createNavStack` helper in the coverage gate.
- [x] Add preview entries `SplitView`, `DockArea`, `NavStack`, `TitleBar`, `AccordionParts` and `Menu` with live specimens in `src/preview/specimens/batch2.tsx` and en/zh-CN locale keys.
- [x] Add `src/sg/kit/batch2-layout.fixture.tsx` + `batch2-layout.test.tsx` covering controlled columns, dock layout/ref, nav push/pop, title bar, accordion parts and menu; update `INTEGRATION.md`.
- [x] Create the OpenSpec change documents (proposal, spec, tasks).
- [x] Run `nsh check`, targeted tests, full `nsh test .` (321/321), all gate scripts and `nsh build`; commit with explicit paths.
