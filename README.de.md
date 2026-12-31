<div align="center">

# nsh-solid-glass

**Solid Glass — ein shadcn/ui-Theme — wieder aufgebaut als native NSH-Komponentenbibliothek.**

Ein Theme, **281 Komponenten · 3 Fenster-Shells · 22 Live-Seiten**, gerendert mit nativen AppKit-/Win32-/GTK-/UIKit-/Android-Views und WebAssembly. Kein Webview, kein statisches Mockup.

[Live-Demo](https://nsh-solid-glass.jixoai.com/) · [Downloads](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Integration](INTEGRATION.md) · [Theme-JSON](theme/solid-glass.json)

**Sprachen**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · Deutsch · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

NSH 0.11.1 (`9b9260c`) · Release `sg-v2.13.2` · MIT

</div>

## Designsprache

| Komponenten-Vorschau — hell | Steuerelemente — hell |
| --- | --- |
| ![Komponenten-Vorschau, helles Theme](docs/screenshots/preview-light.webp) | ![Steuerelemente, helles Theme](docs/screenshots/controls-light.webp) |
| **Formulare — hell** | **Navigation — hell** |
| ![Formulare, helles Theme](docs/screenshots/forms-light.webp) | ![Navigation, helles Theme](docs/screenshots/navigation-light.webp) |
| **Progressiver Weichzeichner — hell** | **NativeShell — hell** |
| ![Progressiver Weichzeichner, helles Theme](docs/screenshots/progressive-blur-light.webp) | ![NativeShell, helles Theme](docs/screenshots/native-shell-light.webp) |
| **Overlays — dunkel** | **Komponenten-Vorschau — dunkel** |
| ![Overlays, dunkles Theme](docs/screenshots/overlays-dark.webp) | ![Komponenten-Vorschau, dunkles Theme](docs/screenshots/preview-dark.webp) |
| **Sammlungen — dunkel** | **UnifiedShell — dunkel** |
| ![Sammlungen, dunkles Theme](docs/screenshots/collections-dark.webp) | ![UnifiedShell, dunkles Theme](docs/screenshots/unified-shell-dark.webp) |
| **KI-Elemente — dunkel** | **Effekte — dunkel** |
| ![KI-Elemente, dunkles Theme](docs/screenshots/ai-dark.webp) | ![Effekte, dunkles Theme](docs/screenshots/effects-dark.webp) |

Jedes Bild ist ein Live-Build dieses Repositorys. **Hinweis zu veralteten Screenshots:** die 12 Screenshots stammen von vor dem einheitlichen Shell-Header (Marke in der oberen Leiste); sie müssen beim nächsten Release neu aufgenommen werden und sind nicht Teil dieser Header-Änderung.

## Highlights

- **Native Materialien, ein Theme.** Farben kommen über `token()` aus `theme/solid-glass.json`; Flächen folgen dem Solid-Glass-Kantenrezept (Rand + innere Haarlinie + Außenkante + Kontakt + Schatten), niemals einem Verlauf über eine Fläche. Panel < Karte < Popover nach Dicke.
- **Vollständiges Komponenten-Kit.** 281 öffentliche Komponenten in 39 Modulen: Aktionen, Anzeige, Formulare (Datum/Uhrzeit, Farbwähler, Emoji, OTP, Zahl), Navigation, Overlays, Datensammlungen, Toolbars/Menüs, KI-Elemente, Effekte, HUD-Bausteine, Motion-Bausteine und Liquid-Glass-Steuerelemente.
- **Drei Fenster-Shells.** `AppShell` (Glass Shell / Floating Canvas), `NativeShell` (native Vibrancy, gruppierte Sidebar, Bottom-Bar auf dem Telefon) und `UnifiedShell` (einheitliche Toolbar, schwebende native Fenstersteuerelemente).
- **Kontinuierliche Ecken & gemeinsame Motion.** Jeder Radius trägt `borderCurve: "continuous"` (Superellipse); verschachtelte Radien bleiben konzentrisch. Alle Timings und Kurven stammen aus `MOTION`; Seitenwechsel nutzen Shared Bounds mit einem gepaarten Glas-Weichzeichner.
- **Progressiver Weichzeichner.** Mehrschichtiger maskierter Backdrop-Weichzeichner für Header, Docks und Sidebar-Ränder, mit scrollbewussten Auto-Ramps und einem opaken Fallback, wo es keinen Backdrop-Weichzeichner gibt.
- **Plattform-ehrlich.** macOS, Windows, Linux/GTK, iOS, Android und Web; GPUI und TUI sind dokumentierte Embed-Ziele. macOS, Windows und Web werden auf echten Hosts gemessen; andere Plattformen sind nur dokumentiert. Unter Windows 11 öffnet die Demo ein undurchsichtiges gerahmtes Mica-Fenster (`<Window transparent={false} backdrop="window">` mit `capabilities.windows: true`), sodass nsh die nativen Titelknöpfe zeichnet und alle drei Shells das Fenstermaterial mit `windowBackdrop="window"` waschen, ohne Blur pro View.
- **Zweisprachige Demo-UI.** Jede sichtbare Zeichenkette liegt in `locales/*.en.yml` und `*.zh-CN.yml` und wird zur Laufzeit über `nsh/i18n` umgeschaltet.
- **Quantifizierte Gates.** 1070 Tests in 81 Dateien plus Repository-Gates (Ecken, Motion, i18n, Kit-Abdeckung, Kontrast, KI-Parität, Version, Consumer-Lint, Upstream-Pin) laufen in der CI.

## Auf einen Blick

| | |
| --- | --- |
| **Komponenten** | 281 öffentliche Komponenten in 39 Modulen · 140 interaktive Preview-Einträge |
| **Seiten** | 22 Live-Seiten — die Komponenten-Vorschau ist die Startseite |
| **Shells** | `AppShell` · `NativeShell` · `UnifiedShell` |
| **Tests** | 1070 in 81 Dateien; `nsh check` · `nsh test` · `nsh build` in der CI |
| **Runtime & Release** | nsh 0.11.1 (`9b9260c`) · `sg-v2.13.2` |

## Ausführen

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
```

Erfordert die NSH-CLI (`nsh` 0.11.1+). Um das Kit zu nutzen, pinnen Sie dieses Repository als Git-Submodul auf `sg-v2.13.2` und importieren Sie `src/sg/index.ts`. Der vollständige Vertrag — Layouts, Theme- und Brand-Overrides, Komponenteninventar, Plattformmatrix, Gates und Migrationshinweise — steht in [INTEGRATION.md](INTEGRATION.md).

- **Agent-Docs.** [Consumer-Skill](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · Docs-Site [llms.txt](https://nsh-solid-glass.jixoai.com/llms.txt)

## Links

- [INTEGRATION.md](INTEGRATION.md) — Consumer-Vertrag
- [Plattformmatrix](research/platform-matrix-0.10.md)
- [App-Icon-Standard: Vitro (macOS-Squircle als Liquid Glass)](docs/ICONS.md)
- [KI-Parität](research/solid-glass-ai-parity.md) · [Effekte](research/reactbits.md) · [Liquid Glass](research/liquid-glass.md)
- [Releases](https://github.com/jixoai/nsh-solid-glass/releases) · [Live-Demo](https://nsh-solid-glass.jixoai.com/)

## Attribution

MIT © 2026 jixoai — siehe [LICENSE](LICENSE) und [NOTICE](NOTICE). Theme transkribiert aus [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT); KI-Komponenten nachgezeichnet vom Upstream Solid Glass am gepinnten Commit; Effekte inspiriert von [ReactBits](https://www.reactbits.dev/); KI-Muster inspiriert von [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); Runtime [longbridge/nsh](https://github.com/longbridge/nsh) (Apache-2.0).
