# Consumer gates

What an app that consumes Solid Glass should run, and what runs only inside this repo. Paths:
`<sg>` is wherever the submodule/vendored copy lives (`third_party/nsh-solid-glass` or
`vendor/nsh-solid-glass`).

## Consumer-runnable

| Command | What it rejects |
| --- | --- |
| `nsh check` | Type errors. The only type check; run it after every change. |
| `nsh test` | Headless app tests (`*.test.tsx` / `*.test.ts`). |
| `nsh build` | Bundler/class-check errors `nsh check` cannot see. |
| `node <sg>/scripts/lint-solid-glass.mjs --root .` | App UI files importing raw `nsh/base` `Select`/`Combobox` (named, aliased, namespace member, re-exports, wildcard); points at the Solid Glass barrel. Type-only forms ignored; `// solid-glass-lint-ignore standard-select` opts a wrapper file out. |
| `node <sg>/scripts/check-test-practice.mjs --root .` | One app per test (nsh#9240): multi-open tests, `open(` in loops (unless declaring `test(...)` cases), `open(` in `beforeAll`/`afterAll`, multiple opens in a hook. |
| `node <sg>/scripts/lint-solid-glass.mjs --self-test` · `node <sg>/scripts/check-test-practice.mjs --self-test` | Prove the gates themselves still fire (run both in CI). |

Wire them into the app CI right after `nsh check`/`nsh test`/`nsh build`; the consumer root is `--root .`.

## Repo-internal gates (reference for contributors; not shipped for apps)

These read this repository's tracked `src/**`, `locales/**`, `theme/` and the demo manifest; they
are not consumer gates (the consumer `--root <app>` mode is accepted only by `lint-solid-glass.mjs`
and `check-test-practice.mjs`; `check-docs-distribution.mjs --root <dir>` scans another checkout of
this repository, not a consumer app). If an app wants the corner/motion/i18n rules enforced too,
keep the same conventions in review or add an app-local gate.

| Script | Rule |
| --- | --- |
| `scripts/check-corners.mjs` / `--self-test` | Every radius comes from `corners(...)` or sits in a style object carrying `borderCurve`/`cornerCurve`; every class-ish string with `rounded` carries `corner-squircle`; template literals, conditionals, multiline props and per-corner radii understood; comments/prose not scanned. |
| `scripts/check-motion.mjs` | Durations/curves come from `MOTION` in `src/sg/motion.ts`; no raw `transitionDuration`/`transitionTimingFunction`/`transitionProperty` literals outside `motion.ts`/`page-transition.tsx`. |
| `scripts/check-i18n.mjs` | Every visible copy string goes through `t()`; locales `*.en.yml`/`*.zh-CN.yml` have identical key trees and `%{name}` placeholders. |
| `scripts/check-kit-coverage.mjs` / `--self-test` | Every public barrel export is in the Preview catalog, in `INTEGRATION.md` and named in a test; non-component helpers are allowlisted. |
| `scripts/check-kit-contracts.mjs` / `--self-test` | The source-shape contract probes (shells, materials, overlay a11y, PreviewPanel, SmallWindow, AI views, DecisionCard, ChartStatCard, Liquid Glass, docs guard). |
| `scripts/check-contrast.mjs` / `--self-test` / `--report` | WCAG AA ink ratios over the theme composites in both schemes. |
| `scripts/check-ai-parity.mjs` / `--self-test` | AI Elements parity pins against upstream and the recorded deviations. |
| `scripts/check-icon.mjs` / `--self-test` | `assets/icon.png` and `assets/icon-macos.png` are 1024 RGBA PNGs; macOS artwork inset 824/1024 ± 2 pt; every `nsh.json` icon path exists. |
| `scripts/gen-icon-data.mjs --check` | The inline brand icon data URI decodes to `assets/icon.svg` byte for byte. |
| `scripts/gen-lucide.mjs --check` | The generated Lucide icon table matches its source. |
| `scripts/check-scroll-gutter.mjs` / `--self-test` | `ScrollArea`/overlay `Scrollbar` reserve their trailing gutter instead of covering rows. |
| `scripts/check-lazy-loading.mjs` / `--self-test` | Page/specimen registries stay behind literal dynamic `import()`; publish runs web-boot. |
| `scripts/check-neutrality.mjs` | No legacy product/brand token in any tracked file. |
| `scripts/check-version.mjs` / `--self-test` | `sg-v*` claims in docs match `SG_VERSION`; `nsh.json` version matches. |
| `scripts/check-upstream-pin.mjs --check` / `--local` | `theme/solid-glass.json` matches its pinned upstream commit. |
| `scripts/web-boot.mjs --self-test` | The packaged-site boot guard and the dark/light `sg-boot.css` output. |
| `scripts/gen-llms.mjs --check` / `--self-test` | `llms.txt` / `llms-full.txt` are in sync with their sources and the bounded sections. |
| `scripts/check-docs-distribution.mjs` / `--self-test` | Skill, references, `llms*.txt` + byte counts, docs staging, README/INTEGRATION pointers. |

## Minimum consumer CI

```sh
nsh check
nsh test
nsh build
node third_party/nsh-solid-glass/scripts/lint-solid-glass.mjs --root .
node third_party/nsh-solid-glass/scripts/check-test-practice.mjs --root .
node third_party/nsh-solid-glass/scripts/lint-solid-glass.mjs --self-test
node third_party/nsh-solid-glass/scripts/check-test-practice.mjs --self-test
```

The repository's own working tree runs `nsh check`, `nsh test .`, `nsh build` and every
`scripts/check-*.mjs` (+ `--self-test`) in `.github/workflows/ci.yml`.
