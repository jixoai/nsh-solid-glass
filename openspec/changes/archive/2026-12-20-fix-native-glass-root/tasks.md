# Tasks: native glass root

- [x] AppShell root transparent; content column carries background.
- [x] NativeShell root transparent; content keeps contentFill.
- [x] macOS sidebar/rail/sidebar band use behindWindow; drawers use withinWindow.
- [x] `nativeGlass={false}` override keeps fallback fills for GPUI/embeds.
- [x] Tests: root transparent, content background, fallback fills unchanged.
- [x] INTEGRATION/README/AGENTS updated.
- [x] `nsh check`, `nsh test`, `nsh build` green.
- [x] iOS sidebar material pairs `backdropMaterial` with a positive `backdropFilter` radius.
- [x] NativeShell sidebar top band uses the sidebar material; light content is backed by opaque `token("background")`.
- [x] Docs specify `nativeGlass={false}`, `behindWindow` docked vs `withinWindow` drawer, iOS blur pairing and opaque light content.
