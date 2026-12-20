<div align="center">

# nsh-solid-glass

**Solid Glass — ein shadcn/ui-Theme — als native NSH-Komponentenbibliothek neu aufgebaut.**

Eine Live-Antwort von Ende zu Ende auf eine Frage: Kann ein CSS-Glas-Theme außerhalb einer Browser-Engine überleben?
**Ja.** Ein Theme, **244 öffentliche Komponenten in 30 Modulen**, **3 native Fenster-Shells**, **22 Live-Seiten**, **113 interaktive Preview-Einträge** — gerendert von nativen AppKit- / Win32- / GTK- / UIKit- / Android-Views und WebAssembly. Kein Webview, keine Screenshots.

[Live-Demo](https://nsh-solid-glass.jixoai.com/) · [Downloads](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Integrationsvertrag](INTEGRATION.md) · [Theme-JSON](theme/solid-glass.json) · [Lizenz](LICENSE)

**Sprachen**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · Deutsch · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

**Laufzeit** NSH 0.10.1 (`b799cb0`) · **Release** sg-v1.8.1 · **Lizenz** MIT

</div>

## Screenshots

| Components Preview — hell | Components Preview — dunkel |
| --- | --- |
| ![Components Preview, helles Theme](docs/screenshots/preview-light.png) | ![Components Preview, dunkles Theme](docs/screenshots/preview-dark.png) |
| **NativeShell — hell** | **UnifiedShell — dunkel** |
| ![NativeShell-Layout, helles Theme](docs/screenshots/native-shell-light.png) | ![UnifiedShell-Layout, dunkles Theme](docs/screenshots/unified-shell-dark.png) |
| **AI Elements — hell** | **Forms — hell** |
| ![AI Elements, helles Theme](docs/screenshots/ai-light.png) | ![Forms, helles Theme](docs/screenshots/forms-light.png) |
| **Effects — dunkel** | **Progressive Blur — dunkel** |
| ![Effects, dunkles Theme](docs/screenshots/effects-dark.png) | ![Progressive Blur, dunkles Theme](docs/screenshots/progressive-blur-dark.png) |

Jedes Bild ist ein Live-Build dieses Repositorys. Nichts auf irgendeiner Seite ist eine statische Attrappe.

## Auf einen Blick

| | |
| --- | --- |
| **Öffentliche Schicht** | `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; ein einziger Barrel unter `src/sg/index.ts` |
| **Komponenten-Kit** | 244 öffentliche Komponenten in 30 Modulen; jeder Export wird vom Live-Preview-Katalog, `INTEGRATION.md` und Tests abgedeckt |
| **Live-Demo** | 22 Seiten; **Components Preview** ist die Startseite mit 113 Katalogeinträgen, Varianten-/Zustandsauswahl, hell/dunkel, en/zh-CN |
| **Shells** | `AppShell` (Glass Shell / Floating Canvas), `NativeShell`, `UnifiedShell` |
| **Plattformen** | macOS, Windows, Linux/GTK, iOS, Android, web; GPUI und TUI als dokumentierte Embed-Ziele |
| **Verifikation** | 315 Tests in 44 Testdateien; `nsh check`, `nsh build`, CI und quantifizierte Repository-Gates |
| **Laufzeit & Release** | nsh 0.10.1 (`b799cb0`), Release `sg-v1.8.1` |

## Warum es das gibt

Solid Glass ist ein shadcn/ui-Theme, dessen Erscheinungsbild aus vier Regeln folgt:

1. **Die Politur liegt am Rand** — Kante, innere Haarlinie, Außenkante, Kontakt und Schatten; niemals ein Verlauf über eine Fläche.
2. **Schwer, nicht luftig** — neutrales Grau; Unschärfe mildert, was dahinter liegt, ohne dessen Farbe zu verstärken.
3. **Tiefe ist Dicke** — panel < card < popover; dickere Oberflächen sind undurchsichtiger.
4. **Ein Zustand** — gehovert, ausgewählt und geöffnet halten tragen dasselbe kleine Stück klares Glas.

NSH rendert native Views mit einem CSS-förmigen Stilmodell. Alle tragenden Zutaten existieren: Token-JSON-Parsing mit `oklch()`, Alpha und `color-mix()`; mehrschichtiges `boxShadow` mit Inset-Kanten; `backdropFilter` mit maskierter progressiver Unschärfe; `maskImage`, Verläufe, Filter, Transformationen und Übergänge; sowie `borderCurve: "continuous"` für Superellipsen-Ecken.

Was neu aufgebaut werden musste, ist die **headless Komponentenschicht**: `nsh/base` besitzt das Verhalten und legt Teile offen, während jede Farbe, jeder Radius, jede Oberfläche und jeder Zustandsstil von der App verwaltet wird. Dieses Repository ist diese Schicht, veröffentlicht als versionierte öffentliche Oberfläche, die andere NSH-Apps vendorn können.

Zwei ehrliche Grenzen:

- **Plattform-Fallback.** Linux/GTK und GPUI zeichnen keine Hintergrundunschärfe, und GPUI verwirft `maskImage`; der Progressive-Blur-Stack liefert dort einen expliziten undurchsichtigen Tint (`mode: "fallback"`). Android 12+ nutzt das Systemmaterial und nähert den Unschärferadius an.
- **Electron-Shell-APIs** (Tray, Auto-Update, IPC) sind eine eigene Spur und nicht Teil dieser Stil-Demo.

## Was drin ist

- **Material-System** — `theme/solid-glass.json` übertragen aus dem Upstream `deeplethe/solid-glass` am Commit in `theme/solid-glass.lock.json`; `src/sg/materials.ts` legt jedes Oberflächenrezept offen (`panel`, `popover`, `control`, `field`, `primary`, `ink`, `well`, `knob`, `selected`, `hovered`, `pressed`, `badge`, `toneInk`, …) und `corners(radius)`.
- **Bewegungssystem** — `src/sg/motion.ts` enthält die gemeinsamen `MOTION`-Timings/-Kurven, `motion()`, `concentric(outer, inset)`, `popupMotion()` und `blurReveal()`. Seitenwechsel nutzen nsh-0.10-Shared-Element-Übergänge plus ein 14 pt / 14 px / 280 ms Glas-BlurIn/BlurOut.
- **Vollständiges Solid Glass Kit** — Aktionen, Anzeige, Formulare, Navigation, Overlays, Datensammlungen, Toolbars, Menüs und Layoutteile:
  - **Aktionen & Anzeige:** `Button`, `IconButton`, `Link`, `Toggle`, `ToggleGroup`, `Badge`, `Card`, `Avatar`/`AvatarGroup`, `Skeleton`, `Spinner`, `Alert`, `Empty`, `Table`, `Kbd`, `Separator`.
  - **Formulare:** `Input`, `Textarea`, `Label`, `FormField`, `Select`, `Combobox`, `Calendar`, `DatePicker`, `TimeField`, `ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`, `EmojiPicker`, plus normalisierte `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`Slider`/`Progress`.
  - **Navigation & Overlays:** `Tabs`, `Segmented`, `PanelTabs`, `Accordion`, `Collapsible`, `Breadcrumb`, `Pagination`, `ScrollArea`, `ResizablePanelGroup`, `Carousel`-Familie, `Toolbar`-Familie, `MenuBar`/`MenuButton`/`Submenu`, `AspectRatio`, `Drawer`, `Popover`, `Dialog`/`ConfirmDialog`, `DropdownMenu`, `ContextMenu`, `Sheet`, `HoverCard`, `Tooltip`, `Command`, `Toast`.
  - **Datensammlungen:** `DataTable`, `Tree`, `Scrollbar`, `TileGrid` — virtualisiert, wo die Laufzeit es unterstützt, aus Tokens thematisiert, Tastatur und Auswahl intakt.
  - **AI Elements:** `Bubble`, `Message`, `MessageScroller`, `Attachment`, `InputGroup`, `CodeBlock`, `Trace`, `Marker`, `Reasoning`, `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`, `Sources`, `InlineCitation`, `Context`, `Confirmation`, `ModelSelector`, `Checkpoint`, `Suggestion`, `StackTrace`, `Subagent`, `Terminal`, `TestResults`, `FileTree`, `PromptInput`, `Chat`, plus die Agent-Oberflächen des Upstream Solid Glass in `solid-ai.tsx` (`Composer`, `StepGroup`, `DiffView`, `AskCard`, `ContextRing`, `StatusGlyph`, `TurnStatus`, `TaskNotice`, `Tag`, `AgentPanel`, `Questionnaire`).
  - **Effekte:** `Aurora`, `Particles`, `BorderBeam`, `CountUp`, `BlurText`, `SpotlightCard` — native Canvas-/Shader-/Motion-Implementierungen.
  - **Bewegungsbausteine:** `NumberFlow`, `BlurReveal`, `FluidHighlight`, `MorphSwitch`.
  - **Liquid-Glass-Steuerelemente:** `LiquidButton`, `LiquidMenu` nutzen natives `glassEffect`, wo nsh es bereitstellt (iOS 26+/macOS 27+/Android API 33+), und fallen anderswo auf Solid-Glass-Steuerelemente zurück.
- **Drei Fenster-Shells** auf einem Navigationsvertrag — siehe [Öffentliche Schicht / Integration](#öffentliche-schicht--integration).
- **Zweisprachige Demo-UI** — jeder sichtbare Text liegt in `locales/*.en.yml` und `*.zh-CN.yml` über `nsh/i18n`; `LanguageSwitcher` ist Teil beider Shells. (`?lang=zh-CN` / `NSH_SG_LOCALE=zh-CN` wählt eine Start-Locale.)
- **Icons** — nur Lucide, generiert aus gepinntem `lucide-static@1.61.0` in `src/sg/lucide.ts`; das App-Icon wird von `GlassMark` aus einem Inline-SVG-Data-URI gezeichnet, damit Submodule außerhalb des App-Roots sauber bauen.

## Öffentliche Schicht / Integration

Die öffentliche Schicht ist `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; `src/sg/index.ts` ist ihr einziger Einstieg. `src/pages/**`, `src/shell/**`, `src/preview/**` und `App.tsx` sind nur die Demo-Galerie.

Pinne es als Git-Submodul an einem Tag und importiere einen einzigen dünnen lokalen Barrel:

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.8.1
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.8.1"
```

Der volle Vertrag — Layoutwahl, Theme-/Brand-Overrides, Komponenteninventar, Plattform-/TUI-Hinweise, Pins und Migrationsschnitte — ist [INTEGRATION.md](INTEGRATION.md).

### Drei Layouts, ein Navigationsvertrag

- **`AppShell`** — Glass Shell / Floating Canvas. Durchgehende `TitleBar`, eine Leiste, die zu Icons oder einem Drawer kollabiert, ein Status-Dock mit progressiver Rampe und eine optionale Floating-Canvas-Karte (`floatingCanvas`, `floatingPanels`, `contentMode="fullBleed"`, `topBar`).
- **`NativeShell`** — Native Vibrancy. Eine vereinheitlichte Vibrancy-Chrome mit Traffic Lights im Sidebar-Band, gruppierte 192-pt-Sidebar mit Zählern, kollabierende Sidebar, Toolbar-Aktionen in voller Pillenform, horizontale Windows-Navigationsleiste, Telefon-Bottom-Leiste mit More-Sheet.
- **`UnifiedShell`** — Unified Toolbar. Keine Top-Bar; Sidebar in voller Höhe (erweitert oder ausgebaut — niemals eine kompakte Leiste) neben dem Hauptinhalt, native Fenstersteuerelemente schweben über dem Pane, das die Fensterkante besitzt.

In beiden Left-Sidebar-Layouts ist die Sidebar/Leiste das eigene Material der Plattform auf macOS/Windows/iOS, mit Token-Tint und Unschärfe als Fallback auf web/Linux/Android/Terminal. Das Nav-`Scroll` beginnt an der Oberkante der Sidebar unter einem überlagerten Brand-/Search-Header, mit passendem Scroll-Padding und einer progressiven `sidebarBlur`-Top-Rampe, die den Header-Bereich abdeckt (entsprechend Apples Scroll-Edge-Praxis). `sidebarBlur="auto"` mountet dreischichtige maskierte Rampen nur, solange die Navigation überläuft; `"always"` / `"off"` sind explizite Modi.

### Kontinuierliche Ecken und Bewegung

- **Kontinuierliche Ecken überall.** Jede View mit Radius trägt `borderCurve: "continuous"` in ihrem eigenen Stil (`...corners(r)` aus `src/sg/materials.ts`) oder `corner-squircle` auf jeder `rounded`-Klasse. Verschachtelte Radien sind konzentrisch über `concentric(outer, inset)`. `scripts/check-corners.mjs` erzwingt das über alle getrackten `src/**`.
- **Ein Bewegungsvokabular.** Dauern und Kurven kommen aus `MOTION`; rohe Übergangs-Literale sind auf `motion.ts` und `page-transition.tsx` beschränkt; Popups paaren native Starting-/Ending-Stile; Seitenwechsel laufen über `PageStack` mit Shared Bounds und gepaartem BlurIn/BlurOut. `scripts/check-motion.mjs` erzwingt das.

## Plattformunterstützung

Zielplattformen sind **jede NSH-Plattform**: macOS, Windows, Linux/GTK, iOS, Android und web. GPUI und TUI sind dokumentierte Embed-Ziele, keine App-Pakete. Das Material ist überall gleich; jedes Backend zeichnet, was es kann, und sagt es. Plattformspezifische Details stehen in [`research/platform-matrix-0.10.md`](research/platform-matrix-0.10.md).

| Ziel | Hintergrundunschärfe / Material | Ecken | Fenster-Chrome & Safe Areas | Status |
| --- | --- | --- | --- | --- |
| **macOS 14+** | maskierter `backdropFilter` mit exaktem Radius; `macos={{ backdrop }}` Systemmaterial; Liquid Glass über `glassEffect` | native kontinuierlich | versteckte Titelleiste + native `TitleBar`; Traffic-Light-Platz über `titleBar()` | **gemessen** auf diesem Host |
| **Web (WASM)** | CSS `backdrop-filter` + `mask-image`; am nächsten zum Quell-CSS | kontinuierlich, wo Chromium `corner-shape` unterstützt | keine Fenster-Chrome; App-Leiste + Containerbreite; `titleBar()` meldet 0 | **gemessen** auf diesem Host |
| **Windows 10 1809+ / 11** | CSS-Filter inkl. Backdrop; `windows={{ backdrop }}` braucht ein transparentes Fenster (in `nsh.json` gesetzt); runde Ecken mit demselben Radius | rund | versteckte Titelleiste + native `TitleBar`; Caption-Buttons rechts; Safe Areas 0 | nur dokumentiert |
| **Linux GTK 4.14+** | **keine Hintergrundunschärfe**; `maskImage` und kontinuierliche Ecken werden gezeichnet; responsive undurchsichtige Fallback-Rampe | native kontinuierlich | versteckte Titelleiste; GTK-Dekorationslayout platziert Buttons | nur dokumentiert |
| **iOS 15+** | maskierte Unschärfe mit exaktem Radius; `ios={{ backdropMaterial }}` Systemmaterial; Liquid Glass auf iOS 26+ | native kontinuierlich | keine Fenster-Chrome; App-Leiste + `safeAreaInsets().top`; Notch-/Home-Insets | nur dokumentiert |
| **Android 12+** | Systemmaterial ab API 31, Unschärferadius genähert; kontinuierliche Ecken | native kontinuierlich | App-Leiste + System-Bar- und Cutout-Insets | nur dokumentiert |
| **GPUI-Embed** | **keine**; `maskImage` und kontinuierliche Ecken entfallen | rund | Host besitzt Fenster, Chrome und Menüs | Embed-Ziel |
| **TUI** | keine; nur Zellen | nicht gezeichnet | keine Fenster-Chrome; undurchsichtiger Fallback-Tint | Embed-Ziel |

„Auf diesem Host verifiziert“ bedeutet, dass Screenshots und Befehle hier ausgeführt wurden: **macOS und web**. Windows, Linux, iOS und Android folgen den installierten 0.10.1-Typen und -Dokumenten und werden nicht als verifiziert beansprucht.

## Lokal ausführen

Erfordert die NSH CLI (`nsh` 0.10.1 oder neuer) und Xcode für native macOS-Builds.

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed: .nsh/out/NSH Solid Glass.app
```

Das Web-Paket ist eine eigenständige statische Site (`index.html` plus content-gehashte Dateien und `assets/`). Das macOS-Paket ist ad-hoc signiert und nicht notarisiert; falls Gatekeeper den ersten Start verweigert, Rechtsklick → **Öffnen**, oder ausführen:

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

Windows- und Linux-Pakete müssen auf jenen Hosts gebaut werden (`nsh package --target windows` / `--target linux`); dieser macOS-Host kann sie nicht cross-builden.

**Nur-Demo-Startschalter** (keine öffentliche API):
`NSH_SG_PAGE`, `NSH_SG_APPEARANCE`, `NSH_SG_SHELL=native|unified`, `NSH_SG_RAIL=compact`, `NSH_SG_MOBILE=1`, `NSH_SG_LOCALE=en|zh-CN`;
Web-Äquivalente: `?page=`, `?appearance=`, `?shell=native|unified`, `?rail=compact`, `?mobile=1`, `?lang=en|zh-CN`; Preview-Deeplinks: `?entry=Button&variant=primary&state=default&theme=dark`.

## Verifikation und Qualitäts-Gates

Alles unten läuft lokal und in GitHub Actions bei jedem Push/PR:

```sh
nsh check
nsh test                 # 315 tests in 44 files
nsh build
node scripts/check-neutrality.mjs
node scripts/lint-solid-glass.mjs --root . --self-test
node scripts/check-corners.mjs
node scripts/check-icon.mjs --self-test
node scripts/gen-icon-data.mjs --check
node scripts/gen-lucide.mjs --check
node scripts/check-motion.mjs
node scripts/check-i18n.mjs
node scripts/check-version.mjs --self-test
node scripts/check-kit-contracts.mjs --self-test
node scripts/check-kit-coverage.mjs --self-test
node scripts/check-ai-parity.mjs --self-test
node scripts/check-contrast.mjs --self-test
node scripts/check-upstream-pin.mjs --check
```

Was die Gates durchsetzen, kurz:

- **Neutralität** — keine Identifikatoren vorheriger Produkte oder privater Kits in getrackten Pfaden oder Texten.
- **Ecken** — kontinuierliche Kurve auf jedem Radius; konzentrische verschachtelte Radien; keine rohe Arithmetik in `corners(...)`.
- **Icons** — 1024-RGBA-App-Icons mit macOS-Inset 824/1024; Inline-Brand-SVG byte-identisch zu `assets/icon.svg`; keine File-Asset-Importe in `src/sg/**`; Lucide-Tabelle entspricht gepinntem 1.61.0.
- **Bewegung** — keine rohen Transition-Duration/-Property/-Timing-Literale außerhalb `motion.ts`/`page-transition.tsx`; `PageStack`-Verdrahtung in beiden Layouts.
- **i18n** — en/zh-CN-Schlüssel- und Placeholder-Parität; kein nackter sichtbarer JSX-Text in pages/preview/shell.
- **Kit-Abdeckung** — jeder öffentliche Export erscheint im Preview-Katalog, in `INTEGRATION.md` und in mindestens einem Test.
- **AI-Parität** — Upstream-Solid-Glass-AI-Radien, -Paddings, -Gaps, -Schriftgrößen und -Exporte bleiben auf 110 Probes gepinnt.
- **Kontrast** — semantischer Tone-, Brand- und Running-Tint erfüllen WCAG AA (4.5:1 Text, 3:1 Marken) in hell/dunkel auf Background, Card und Panel.
- **Version** — `src/sg/version.ts`, `nsh.json` und beide Shells stimmen überein (`sg-v1.8.1`).
- **Kit-Verträge** — Progress-Clipping/Transform, reaktive Toast-Platzierung, Dialog-Zentrierung, natives Sheet-Motion, Menüzeilen, Select-Caret, BorderBeam-Conic-Gradient, BlurText/SpotlightCard-rAF-Schleifen, symmetrisches FluidHighlight-Padding, thematisierter DataTable-Header.
- **Consumer-Lint** — `lint-solid-glass.mjs --root <app>` markiert rohe `nsh/base`-`Select`/`Combobox`-Importe in Consumer-UI-Dateien zugunsten der Solid-Glass-Schicht.
- **Upstream-Pin** — `theme/solid-glass.json` entspricht dem gepinnten Upstream-CSS-Hash und den Token-Zählungen.

## Repository-Karte

| Pfad | Was es ist |
| --- | --- |
| `theme/solid-glass.json`, `theme/solid-glass.lock.json` | Upstream-Solid-Glass-Tokens + Hash-Pin und Abgleichnotizen |
| `src/sg/**` | **Öffentliche Schicht**: Materialien, Bewegung, Kit, AI Elements, Effekte, Icons, Layouts, progressive Unschärfe, Seitenübergang, Version |
| `src/sg/index.ts` | Der einzige öffentliche Barrel |
| `src/preview/**` | Components-Preview-Manifest (113 Einträge), Renderer, Specs und Panel |
| `src/pages/**`, `src/shell/**`, `App.tsx` | Demo-Galerie und Fenster-Wrapper (nicht Teil der öffentlichen Version) |
| `locales/**` | Zweisprachige Demo-Texte (`en`, `zh-CN`) über `nsh/i18n` |
| `scripts/**` | Quantifizierte Gates, Icon-/Lucide-Generatoren, Capture- und Pages-Publishing-Skripte |
| `research/**` | Plattformmatrix, AI-Paritätsmatrix, ReactBits-/Liquid-Glass-Recherche und archivierte Probes |
| `openspec/**` | Änderungsvorschläge, Specs und Task-Archive |
| `docs/screenshots/**` | Aktuelle README-Screenshots, aus einem Live-Build aufgenommen |
| `INTEGRATION.md` | Consumer-Vertrag: Layouts, Theming, Brand-Overrides, Inventar, Pins, Migrationsnotizen |
| `AGENTS.md` | Repository-Beschränkungen und Build-Gate |

## Veröffentlichung (Maintainer)

GitHub Pages liefert den Branch `gh-pages` unter `nsh-solid-glass.jixoai.com` aus. `scripts/publish-pages.sh` baut das Web-Paket neu und aktualisiert diesen Branch in einem temporären Worktree, ohne Ihren ausgecheckten Branch anzufassen:

```sh
scripts/publish-pages.sh --dry-run   # build, stage, verify; no commit or push
scripts/publish-pages.sh --no-push   # build and commit locally
scripts/publish-pages.sh             # build, commit and push origin gh-pages
```

GitHub Releases tragen `nsh-solid-glass-web.zip` (statische Site in ihrem Root), `nsh-solid-glass-macos-arm64.zip` (ad-hoc signierte App) und `SHA256SUMS.txt`, gebaut aus dem getaggten Commit.

## Laufzeit- und Upstream-Pins

- **NSH-Laufzeit:** gepinnt auf **0.10.1 (`b799cb0`)**, das veröffentlichte Release. `nsh check`, `nsh test` und `nsh build` laufen dagegen; `scripts/check-nsh-release.mjs` meldet neuere Releases, damit der Pin vor einem Umstieg neu getestet werden kann. Die 0.10.1-`nsh/base`-Typdatei deklariert 85 Komponenten-Exporte (80 const JSX-Komponenten, 4 Funktions-JSX-Komponenten und das `AlertDialog`-Modul).
- **Solid-Glass-Theme:** übertragen aus [`deeplethe/solid-glass`](https://github.com/deeplethe/solid-glass) am Commit in `theme/solid-glass.lock.json` (Blob-SHA, SHA-256, Byte-/Zeilenanzahl, Lizenz und Auslassungen aufgezeichnet). `src/sg/materials.ts` kodiert niemals Hex-Werte fest; Farben fließen aus `token()`.
- **Theme-Pin aktualisieren:** `node scripts/check-upstream-pin.mjs --check` ausführen → Token-Drift prüfen → `--update <commit-or-branch>` → `theme/solid-glass.json` von Hand abgleichen (`var()` auflösen, den Rundungs-/Auslassungsnotizen der Lock folgen) → das vollständige Build-Gate ausführen → Lock + Theme zusammen committen.

## Attribution

- **Repository-Lizenz:** MIT, Copyright (c) 2026 jixoai — siehe [LICENSE](LICENSE) und [NOTICE](NOTICE).
- **Solid-Glass-Theme:** [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT). Tokens übertragen; kein CSS wird mitgeliefert oder importiert.
- **Solid-Glass-Agent-/AI-Komponenten:** aus den eigenen MIT-Agent-Komponenten des Upstream Solid Glass am gepinnten Commit abgeleitet; als originäres nsh TSX in `src/sg/kit/ai.tsx` und `solid-ai.tsx` neu aufgebaut, kein Upstream-Quellcode kopiert. Paritätsmatrix: [`research/solid-glass-ai-parity.md`](research/solid-glass-ai-parity.md).
- **AI Elements:** Muster- und Namensinspiration von [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); jede Komponente ist eine unabhängige Solid Glass/nsh-TSX-Implementierung.
- **Effekte:** inspiriert von [ReactBits](https://www.reactbits.dev/) (MIT + Commons Clause v1.0); nativ mit Canvas, Shader und Motion neu implementiert — kein kopierter Quellcode, keine React-/Motion-/GSAP-/Three-Abhängigkeit. Matrix: [`research/reactbits.md`](research/reactbits.md).
- **Liquid-Glass-Steuerelemente:** Designvokabular studiert aus Liquid Glass UI (MIT) und Glass-HQ (MIT); unabhängiges nsh TSX auf der nativen `glassEffect`-API. Notizen: [`research/liquid-glass.md`](research/liquid-glass.md).
- **SmoothUI:** Timing-Ideen für Bewegung (Ease-Out Quint, 200–300-ms-Bereich, Blur-Fokus) referenziert in `src/sg/motion.ts`.
- **NSH:** [longbridge/nsh](https://github.com/longbridge/nsh), Apache-2.0. Die Lucide-Icon-Tabelle wird aus gepinntem `lucide-static` (ISC) vom eigenen Skript dieses Repositorys generiert.
