# Getting started with Solid Glass

Solid Glass is an NSH-only TSX library. This page wires it into an existing NSH app.

## Requirements

- NSH CLI **0.11.1+** (this repository pins `0.11.1`, commit `9b9260c`). `nsh check` is the only
  type check; `nsh build` is the bundler's compile check; `nsh test` runs headless.
- An NSH app (`nsh.json`, `tsconfig.json` extending `./.nsh/tsconfig.json`, an `App.tsx` entry).
- Not an npm package: no React/Vite/DOM path exists. A React app must migrate to the nsh `web`
  target first.

## Install: git submodule + one local barrel

Pin a tag (never a floating branch):

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v2.15.0
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v2.15.0"
```

The current pin is `sg-v2.15.0`; `sg-v1.4.0` is the minimum compliant pin (first tag with the MIT
`LICENSE`), `sg-v1.6.0` also ships `NOTICE`. (`third_party/nsh-solid-glass` works equally — the
scripts below take whatever path the submodule lives in.)

Create one thin barrel and import from it everywhere:

```ts
// src/ui/solid-glass.ts
export * from "../../vendor/nsh-solid-glass/src/sg/index";
```

```ts
import { AppShell, Btn, corners, panel, type ShellItem } from "./ui/solid-glass";
```

The public layer imports no file assets (the brand mark is an inline data URI), so a submodule
outside the app's directory is fine. Do not rely on a `tsconfig` `paths` alias until `nsh check`
has been run with it; path mapping support is not verified.

## `nsh.json` wiring

```json
{
  "theme": "./vendor/nsh-solid-glass/theme/solid-glass.json",
  "window": {
    "title": "Northwind",
    "defaultSize": { "width": 1440, "height": 900 },
    "minSize": { "width": 760, "height": 560 },
    "titleBar": { "style": "hidden", "height": 44 },
    "transparent": true
  }
}
```

- `titleBar.style: "hidden"` lets the shells draw into the native title bar (`TitleBar()` reports
  traffic-light/caption room; do **not** set `titleBar.controlsOffset` when using a shell).
- `transparent: true` lets the macOS `behindWindow` sidebar material and Windows 11 blur show
  through; the shells keep content opaque. Off the desktops/hidden title bar, safe areas are applied
  automatically.
- Windows desktop wants an explicit `<Window>`: either the default frameless Acrylic (shells draw
  their own `windowControl` captions, 138 pt reserve) or the optional Mica path
  (`<Window id="main" transparent={false} backdrop="window">` + `windowBackdrop="window"` on the
  shell; needs `capabilities.windows: true` and `capabilities.application: true` with
  `application.quitMode: "lastWindowClosed"`).
- Copy actions (`CodeBlockCopyButton`, clipboard) need `"capabilities": { "clipboard": true }`.
- Windows 10 lacks Acrylic/Mica: pass `nativeGlass={false}` (opaque fallback).
- Keep `tsconfig.json` as generated: `{ "extends": "./.nsh/tsconfig.json", "include": ["**/*.ts", "**/*.tsx"] }`.

## Minimal app

```tsx
// App.tsx
import { mount, signal, Text, View, token } from "nsh";
import { AppShell, Btn, type ShellItem } from "./ui/solid-glass";

function App() {
  const active = signal("home");
  const items: ShellItem[] = [
    { id: "home", title: "Home", icon: "activity", group: "main" },
    { id: "settings", title: "Settings", icon: "settings", group: "main" },
  ];
  return (
    <AppShell
      items={items}
      activeId={active()}
      onNavigate={(id) => active.set(id)}
      renderPage={(id) =>
        id === "home" ? (
          <View style={{ padding: 24, gap: 12 }}>
            <Text style={{ color: token("foreground") }}>Home</Text>
            <Btn label="Go to settings" onPress={() => active.set("settings")} />
          </View>
        ) : (
          <Text style={{ padding: 24, color: token("foreground") }}>Settings</Text>
        )
      }
    />
  );
}

mount(() => <App />);
```

`ShellItem` requires `id`, `title`, `icon` (a Lucide `IconName`), `group`; optional `detail`,
`badge`, `count`. `activeId` takes a getter to follow routes; `renderPage(id)` gives the shell a
`PageStack` page transition. The other shells take the same props — see
[layout-and-theming.md](layout-and-theming.md).

## Verify

```sh
nsh check
nsh build
nsh test .
node vendor/nsh-solid-glass/scripts/lint-solid-glass.mjs --root .
node vendor/nsh-solid-glass/scripts/check-test-practice.mjs --root .
```

## `nsh add` audit

The official NSH docs (`https://nsh.dev/docs/nshm.md`, `https://nsh.dev/docs/cli.md#nsh-add`) let
an app install a **TSX nshm** — a Git repository whose `nsh.json` carries `name`, `version`, `nsh`
range and `exports` (specifier → entry file) — with:

```sh
nsh add github:<owner>/<repo>[@<version>]      # e.g. nsh add github:native-shell/nsh-omarchy
nsh add github:<owner>/<repo> --tag v1.4.0
nsh add --path ../nsh-omarchy
```

**Checked 2026-12-31 on pinned nsh 0.11.1 (`9b9260c`) against this repository (`sg-v2.13.2`, the
audited tag) — no working recipe exists yet; the submodule route above is the supported path.**
Exact results (all outputs below were produced by the `sg-v2.13.2` audit; the manifest facts are
unchanged in `sg-v2.14.0`):

1. `nsh add github:jixoai/nsh-solid-glass@sg-v2.13.2`:
   `error github:jixoai/nsh-solid-glass@sg-v2.13.2: "sg-v2.13.2" is not a version requirement: unexpected character 's' while parsing major version number`.
   nsh parses Git version tags as semver after stripping one leading `v` (`crates/nsh-cli/src/nshm/fetch.rs` `tag_version`), and this repo tags releases `sg-v2.13.2` (and does not ship a single `v2.x` tag series aligned with `nsh.json`'s version), so a range cannot select a release.
2. `nsh add github:jixoai/nsh-solid-glass --tag sg-v2.13.2` (and `@^2.13.2`, `@2.13.2`) resolves a commit/tag but then fails at the manifest:
   `error nsh add: nsh.json and nsh.lock are unchanged: https://github.com/jixoai/nsh-solid-glass: "NSH Solid Glass" is not a package name`.
   An nshm's `nsh.json` `name` must match `[A-Za-z0-9_][A-Za-z0-9_+.-]*` (`is_package_name`, `crates/nsh-cli/src/nshm/dep.rs`); this app manifest's `name` is `"NSH Solid Glass"`, not `nsh-solid-glass`.
3. A probe copy of this repo with an nshm-flavoured `nsh.json` (`"name": "nsh-solid-glass"`, `"version": "2.13.2"`, `"nsh": "^0.11"`, `"exports": { "nsh-solid-glass": "src/sg/index.ts" }` added to the existing app keys) **does** install:
   - `nsh add --path ../nsh-solid-glass` → `Added nsh-solid-glass v2.13.2 (../nsh-solid-glass) to dependencies`, `Import from "nsh-solid-glass"`;
   - `nsh add file://<git repo with tag sg-v2.13.2 or v2.13.2>` → `Added nsh-solid-glass v2.13.2 (...) to dependencies`.
   An app importing `AppShell`, `Btn` and `ShellItem` from `"nsh-solid-glass"` then passes `nsh check` and `nsh build` **once `nsh.json` `"theme"` points at the theme** (from `--path`: `"theme": "../nsh-solid-glass/theme/solid-glass.json"`; from a Git install: copy `theme/solid-glass.json` into the app, e.g. `./theme/solid-glass.json`). Without the theme the `nsh check` fails on `token("glass-control")`-style missing `Tokens` keys in the installed copy; a relative theme path cannot reach the `~/.nsh/nshms/` install directory.
   In that probe copy `nsh check` and `nsh build` still ran as the app too, but with `warn nsh.json: unknown key \`exports\`, ignored` (and an `"nsh"` key would be ignored likewise); nsh decides "nshm manifest" by the presence of `exports`/`platform` or a `Cargo.toml` (`crates/nsh-cli/src/nshm/manifest.rs`) while the app loader warns about the unknown keys.
4. So a real `nsh add` path would need, in this repository's own `nsh.json`: a package-name `"name"` (`nsh-solid-glass`), an `"nsh"` range, and `"exports"`; plus either semver tags `v2.x`/`2.x` matching `nsh.json` `"version"` (or `--tag sg-v2.13.2` documented as the only route) and a theme story for installed apps. None of that is claimed here in sg-v2.13.2 — change #206 records the audit and keeps the submodule route; a future change should re-run this probe before announcing `nsh add`.

Recorded boundary of the probe: `nsh 0.11.1` on macOS, headless `nsh check`/`nsh build` of a
scratch app in `/tmp`; the app's theme was wired by path, the installed-copy theme by a local copy.
No file in this repository's `nsh.json` was changed. The failed Git adds leave an installed copy of
this repository under `~/.nsh/nshms/github.com/jixoai/nsh-solid-glass/<rev>/` (nsh keeps installed
nshms after a failed manifest check; the scratch `/tmp` app is what gets removed). See
`INTEGRATION.md` §10 "Agent docs & distribution" → "The `nsh add` audit" for the maintainer-facing
record.
