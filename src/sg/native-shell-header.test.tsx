// The NativeShell header-slot press regression (issue #141): slot buttons
// (`toolbarLeading`, `toolbarActions`, `headerMeta`, `headerActions`) must fire
// their handlers. On the native macOS host a reactive `titleBar()` read in the
// `TitleBar` host style drops nested Rust-component presses; this file opens
// the fixture without `modules` stand-ins so it runs unchanged headless and
// under `nsh test --target macos`.

import { expect, open, test } from "nsh/test";

test("header slot buttons fire on every platform (native macOS included)", async () => {
  const app = await open("./native-shell-header.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  for (const [label, expected] of [
    ["Back", "back"],
    ["Refresh", "refresh"],
    ["Meta", "meta"],
    ["Action", "action"],
  ] as const) {
    await app.press(`label:${label}`);
    await app.wait(100);
    expect(app.shows(`text:Log: ${expected}`)).toBe(true);
  }
});
