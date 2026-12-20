<div align="center">

# nsh-solid-glass

**Solid Glass — un tema shadcn/ui — ricostruito come libreria di componenti NSH nativa.**

Una risposta viva e completa a una sola domanda: un tema vetroso in CSS può sopravvivere fuori da un motore di browser?
**Sì.** Un tema, **244 componenti pubblici in 30 moduli**, **3 shell di finestra native**, **22 pagine live**, **113 voci interattive del Preview** — renderizzati da viste native AppKit / Win32 / GTK / UIKit / Android e WebAssembly. Nessuna webview, nessuno screenshot.

[Demo live](https://nsh-solid-glass.jixoai.com/) · [Download](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Contratto di integrazione](INTEGRATION.md) · [Tema JSON](theme/solid-glass.json) · [Licenza](LICENSE)

**Lingue**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · Italiano

**Runtime** NSH 0.10.1 (`b799cb0`) · **Release** sg-v1.8.1 · **Licenza** MIT

</div>

## Screenshot

| Components Preview — chiaro | Components Preview — scuro |
| --- | --- |
| ![Components Preview, tema chiaro](docs/screenshots/preview-light.png) | ![Components Preview, tema scuro](docs/screenshots/preview-dark.png) |
| **NativeShell — chiaro** | **UnifiedShell — scuro** |
| ![Layout NativeShell, tema chiaro](docs/screenshots/native-shell-light.png) | ![Layout UnifiedShell, tema scuro](docs/screenshots/unified-shell-dark.png) |
| **AI Elements — chiaro** | **Forms — chiaro** |
| ![AI Elements, tema chiaro](docs/screenshots/ai-light.png) | ![Forms, tema chiaro](docs/screenshots/forms-light.png) |
| **Effects — scuro** | **Progressive Blur — scuro** |
| ![Effects, tema scuro](docs/screenshots/effects-dark.png) | ![Progressive Blur, tema scuro](docs/screenshots/progressive-blur-dark.png) |

Ogni immagine è una build live di questo repository. Nulla in nessuna pagina è un mock statico.

## A colpo d'occhio

| | |
| --- | --- |
| **Layer pubblico** | `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; un unico barrel in `src/sg/index.ts` |
| **Kit di componenti** | 244 componenti pubblici in 30 moduli; ogni export è coperto dal catalogo live del Preview, da `INTEGRATION.md` e dai test |
| **Demo live** | 22 pagine; **Components Preview** è la home con 113 voci di catalogo, selettori di variante/stato, chiaro/scuro, en/zh-CN |
| **Shell** | `AppShell` (Glass Shell / Floating Canvas), `NativeShell`, `UnifiedShell` |
| **Piattaforme** | macOS, Windows, Linux/GTK, iOS, Android, web; GPUI e TUI come target di embed documentati |
| **Verifica** | 315 test in 44 file di test; `nsh check`, `nsh build`, CI e gate quantificati del repository |
| **Runtime e release** | nsh 0.10.1 (`b799cb0`), release `sg-v1.8.1` |

## Perché esiste

Solid Glass è un tema shadcn/ui il cui aspetto nasce da quattro regole:

1. **La finitura sta sul bordo** — bordo, filo interno, bordo esterno, contatto e ombra; mai un gradiente attraverso una faccia.
2. **Pesante, non etereo** — grigio neutro; il blur ammorbidisce ciò che sta dietro senza amplificarne il colore.
3. **La profondità è spessore** — panel < card < popover; le superfici più spesse sono più opache.
4. **Uno stato solo** — hover, selezionato e mantenuto aperto indossano lo stesso piccolo pannello di vetro limpido.

NSH renderizza viste native con un modello di stile a forma di CSS. Gli ingredienti portanti esistono tutti: parsing dei token JSON con `oklch()`, alpha e `color-mix()`; `boxShadow` su più livelli con bordi inset; `backdropFilter` con blur progressivo mascherato; `maskImage`, gradienti, filtri, trasformazioni e transizioni; e `borderCurve: "continuous"` per angoli superellittici.

Ciò che bisognava ricostruire è il **livello di componenti headless**: `nsh/base` possiede il comportamento ed espone le parti, mentre ogni colore, raggio, superficie e stile di stato è di proprietà dell'app. Questo repository è quel livello, pubblicato come superficie pubblica versionata che altre app NSH possono includere come vendor.

Due confini onesti:

- **Fallback di piattaforma.** Linux/GTK e GPUI non disegnano il blur di sfondo, e GPUI scarta `maskImage`; lo stack di blur progressivo espone lì una tinta opaca esplicita (`mode: "fallback"`). Android 12+ usa il materiale di sistema e approssima il raggio del blur.
- **API di shell di Electron** (tray, auto-update, IPC) sono un binario separato, non fanno parte di questa demo di stile.

## Cosa c'è dentro

- **Sistema di materiali** — `theme/solid-glass.json` trascritto dall'upstream `deeplethe/solid-glass` al commit registrato in `theme/solid-glass.lock.json`; `src/sg/materials.ts` espone ogni ricetta di superficie (`panel`, `popover`, `control`, `field`, `primary`, `ink`, `well`, `knob`, `selected`, `hovered`, `pressed`, `badge`, `toneInk`, …) e `corners(radius)`.
- **Sistema di movimento** — `src/sg/motion.ts` contiene i tempi/curve condivisi di `MOTION`, `motion()`, `concentric(outer, inset)`, `popupMotion()` e `blurReveal()`. I cambi di pagina usano le transizioni a elemento condiviso di nsh 0.10 più un BlurIn/BlurOut in vetro da 14 pt / 14 px / 280 ms.
- **Kit Solid Glass completo** — azioni, visualizzazione, form, navigazione, overlay, collezioni dati, toolbar, menu e parti di layout:
  - **Azioni e visualizzazione:** `Button`, `IconButton`, `Link`, `Toggle`, `ToggleGroup`, `Badge`, `Card`, `Avatar`/`AvatarGroup`, `Skeleton`, `Spinner`, `Alert`, `Empty`, `Table`, `Kbd`, `Separator`.
  - **Form:** `Input`, `Textarea`, `Label`, `FormField`, `Select`, `Combobox`, `Calendar`, `DatePicker`, `TimeField`, `ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`, `EmojiPicker`, più `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`Slider`/`Progress` normalizzati.
  - **Navigazione e overlay:** `Tabs`, `Segmented`, `PanelTabs`, `Accordion`, `Collapsible`, `Breadcrumb`, `Pagination`, `ScrollArea`, `ResizablePanelGroup`, famiglia `Carousel`, famiglia `Toolbar`, `MenuBar`/`MenuButton`/`Submenu`, `AspectRatio`, `Drawer`, `Popover`, `Dialog`/`ConfirmDialog`, `DropdownMenu`, `ContextMenu`, `Sheet`, `HoverCard`, `Tooltip`, `Command`, `Toast`.
  - **Collezioni dati:** `DataTable`, `Tree`, `Scrollbar`, `TileGrid` — virtualizzate dove il runtime lo supporta, tematizzate dai token, tastiera e selezione intatte.
  - **AI Elements:** `Bubble`, `Message`, `MessageScroller`, `Attachment`, `InputGroup`, `CodeBlock`, `Trace`, `Marker`, `Reasoning`, `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`, `Sources`, `InlineCitation`, `Context`, `Confirmation`, `ModelSelector`, `Checkpoint`, `Suggestion`, `StackTrace`, `Subagent`, `Terminal`, `TestResults`, `FileTree`, `PromptInput`, `Chat`, più le superfici agente di Solid Glass upstream in `solid-ai.tsx` (`Composer`, `StepGroup`, `DiffView`, `AskCard`, `ContextRing`, `StatusGlyph`, `TurnStatus`, `TaskNotice`, `Tag`, `AgentPanel`, `Questionnaire`).
  - **Effects:** `Aurora`, `Particles`, `BorderBeam`, `CountUp`, `BlurText`, `SpotlightCard` — implementazioni native Canvas/Shader/moto.
  - **Pezzi di moto:** `NumberFlow`, `BlurReveal`, `FluidHighlight`, `MorphSwitch`.
  - **Controlli Liquid Glass:** `LiquidButton`, `LiquidMenu` usano `glassEffect` nativo dove nsh lo espone (iOS 26+/macOS 27+/Android API 33+) e altrimenti ricadono sui controlli Solid Glass.
- **Tre shell di finestra** su un unico contratto di navigazione — vedi [Layer pubblico / integrazione](#layer-pubblico--integrazione).
- **UI demo bilingue** — ogni stringa visibile vive in `locales/*.en.yml` e `*.zh-CN.yml` tramite `nsh/i18n`; `LanguageSwitcher` fa parte di entrambe le shell. (`?lang=zh-CN` / `NSH_SG_LOCALE=zh-CN` seleziona una lingua di avvio.)
- **Icone** — solo Lucide, generate da `lucide-static@1.61.0` fissato in `src/sg/lucide.ts`; l'icona dell'app è disegnata da `GlassMark` da un data URI SVG inline, così i sottomoduli fuori dalla root dell'app compilano puliti.

## Layer pubblico / integrazione

Il layer pubblico è `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; `src/sg/index.ts` è la sua unica entry. `src/pages/**`, `src/shell/**`, `src/preview/**` e `App.tsx` sono solo la galleria dimostrativa.

Fissalo come sottomodulo git a un tag e importa un unico barrel locale sottile:

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.8.1
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.8.1"
```

Il contratto completo — scelta del layout, override di tema/brand, inventario dei componenti, avvertenze piattaforma/TUI, pin e slice di migrazione — è [INTEGRATION.md](INTEGRATION.md).

### Tre layout, un contratto di navigazione

- **`AppShell`** — Glass Shell / Floating Canvas. `TitleBar` a larghezza piena, un rail che collassa in icone o in un drawer, un dock di stato con rampa progressiva e una card canvas flottante opzionale (`floatingCanvas`, `floatingPanels`, `contentMode="fullBleed"`, `topBar`).
- **`NativeShell`** — Native Vibrancy. Una chrome vibrancy unificata con i semafori nella fascia della sidebar, sidebar raggruppata da 192 pt con conteggi, sidebar a scomparsa, azioni della toolbar a pillola piena, striscia di navigazione orizzontale su Windows, barra inferiore su telefono con sheet More.
- **`UnifiedShell`** — Unified Toolbar. Nessuna barra superiore; sidebar a tutta altezza (espansa o smontata — mai un rail compatto) accanto al contenuto principale, controlli di finestra nativi che fluttuano sopra il pannello che possiede il bordo della finestra.

In entrambi i layout con sidebar a sinistra, la sidebar/rail è il materiale della piattaforma stessa su macOS/Windows/iOS, con la tinta dei token e il blur come fallback su web/Linux/Android/terminale. Lo `Scroll` di navigazione parte dal bordo superiore della sidebar sotto un'intestazione brand/ricerca sovrapposta, con padding di scorrimento corrispondente e una rampa superiore progressiva di `sidebarBlur` che copre l'area dell'intestazione (seguendo la pratica Apple per il bordo di scorrimento). `sidebarBlur="auto"` monta rampe mascherate a tre livelli solo finché la navigazione trabocca; `"always"` / `"off"` sono modalità esplicite.

### Angoli continui e movimento

- **Angoli continui ovunque.** Ogni vista con un raggio porta `borderCurve: "continuous"` nello stile proprio (`...corners(r)` da `src/sg/materials.ts`) o `corner-squircle` su ogni classe `rounded`. I raggi annidati sono concentrici via `concentric(outer, inset)`. `scripts/check-corners.mjs` lo impone su tutto `src/**` tracciato.
- **Un solo vocabolario di movimento.** Durate e curve vengono da `MOTION`; i letterali di transizione grezzi sono confinati a `motion.ts` e `page-transition.tsx`; i popup abbinano stili nativi di inizio/fine; i cambi di pagina passano da `PageStack` con bounds condivisi e BlurIn/BlurOut abbinati. `scripts/check-motion.mjs` lo impone.

## Supporto piattaforme

Le piattaforme target sono **tutte le piattaforme NSH**: macOS, Windows, Linux/GTK, iOS, Android e web. GPUI e TUI sono target di embed documentati, non pacchetti app. Il materiale è lo stesso ovunque; ogni backend disegna ciò che può e lo dichiara. Il dettaglio per piattaforma è in [`research/platform-matrix-0.10.md`](research/platform-matrix-0.10.md).

| Target | Blur di sfondo / materiale | Angoli | Chrome di finestra e aree sicure | Stato |
| --- | --- | --- | --- | --- |
| **macOS 14+** | `backdropFilter` mascherato al raggio esatto; materiale di sistema `macos={{ backdrop }}`; Liquid Glass via `glassEffect` | continui nativi | barra del titolo nascosta + `TitleBar` nativa; spazio per i semafori via `titleBar()` | **misurato** su questo host |
| **Web (WASM)** | `backdrop-filter` CSS + `mask-image`; il più vicino al CSS sorgente | continui dove Chromium supporta `corner-shape` | nessuna chrome di finestra; barra app + larghezza container; `titleBar()` restituisce 0 | **misurato** su questo host |
| **Windows 10 1809+ / 11** | filtri CSS incluso backdrop; `windows={{ backdrop }}` richiede una finestra trasparente (impostata in `nsh.json`); angoli circolari dello stesso raggio | circolari | barra del titolo nascosta + `TitleBar` nativa; pulsanti di didascalia a destra; aree sicure 0 | solo documentato |
| **Linux GTK 4.14+** | **nessun blur di sfondo**; `maskImage` e angoli continui disegnati; rampa di fallback opaca responsiva | continui nativi | barra del titolo nascosta; il layout delle decorazioni GTK posiziona i pulsanti | solo documentato |
| **iOS 15+** | blur mascherato al raggio esatto; materiale di sistema `ios={{ backdropMaterial }}`; Liquid Glass su iOS 26+ | continui nativi | nessuna chrome di finestra; barra app + `safeAreaInsets().top`; inset notch/home | solo documentato |
| **Android 12+** | materiale di sistema da API 31, raggio blur approssimato; angoli continui | continui nativi | barra app + inset di barra di sistema e cutout | solo documentato |
| **GPUI embed** | **nessuno**; `maskImage` e angoli continui scartati | circolari | l'host possiede finestra, chrome e menu | target di embed |
| **TUI** | nessuno; solo celle | non disegnati | nessuna chrome di finestra; tinta di fallback opaca | target di embed |

Verificato su questo host significa che screenshot e comandi sono stati eseguiti qui: **macOS e web**. Windows, Linux, iOS e Android seguono i tipi e la documentazione installati di 0.10.1 e non sono dichiarati come verificati.

## Esecuzione in locale

Richiede la NSH CLI (`nsh` 0.10.1 o più recente) e Xcode per le build native su macOS.

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed: .nsh/out/NSH Solid Glass.app
```

Il pacchetto web è un sito statico autonomo (`index.html` più file con hash del contenuto e `assets/`). Il pacchetto macOS è firmato ad-hoc e non notarizzato; se Gatekeeper rifiuta il primo avvio, clic destro → **Apri**, oppure esegui:

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

I pacchetti Windows e Linux vanno costruiti su quei host (`nsh package --target windows` / `--target linux`); questo host macOS non può fare cross-build.

**Switch di avvio solo per la demo** (non API pubblica):
`NSH_SG_PAGE`, `NSH_SG_APPEARANCE`, `NSH_SG_SHELL=native|unified`, `NSH_SG_RAIL=compact`, `NSH_SG_MOBILE=1`, `NSH_SG_LOCALE=en|zh-CN`;
equivalenti web: `?page=`, `?appearance=`, `?shell=native|unified`, `?rail=compact`, `?mobile=1`, `?lang=en|zh-CN`; deep link del Preview: `?entry=Button&variant=primary&state=default&theme=dark`.

## Verifica e gate di qualità

Tutto quanto segue gira in locale e su GitHub Actions a ogni push/PR:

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

Cosa impongono i gate, in breve:

- **Neutralità** — nessun identificatore di prodotto precedente o kit privato in percorsi o testi tracciati.
- **Angoli** — curva continua su ogni raggio; raggi annidati concentrici; nessuna aritmetica grezza in `corners(...)`.
- **Icone** — icone app 1024 RGBA con inset macOS 824/1024; SVG inline del brand identico byte per byte a `assets/icon.svg`; nessun import di asset file in `src/sg/**`; tabella Lucide coerente con la 1.61.0 fissata.
- **Movimento** — nessun letterale grezzo di durata/proprietà/timing di transizione fuori da `motion.ts`/`page-transition.tsx`; cablaggio di `PageStack` in entrambi i layout.
- **i18n** — parità di chiavi e placeholder en/zh-CN; nessun testo JSX visibile nudo in pages/preview/shell.
- **Copertura del kit** — ogni export pubblico appare nel catalogo del Preview, in `INTEGRATION.md` e in almeno un test.
- **Parità AI** — raggi, padding, gap, dimensioni tipografiche ed export AI di Solid Glass upstream restano fissati a 110 sonde.
- **Contrasto** — inchiostro semantico di tono, brand e running supera WCAG AA (testo 4.5:1, segni 3:1) in chiaro/scuro su sfondo, card e panel.
- **Versione** — `src/sg/version.ts`, `nsh.json` ed entrambe le shell concordano (`sg-v1.8.1`).
- **Contratti del kit** — clipping/transform del progresso, posizione reattiva dei toast, centratura del Dialog, moto nativo dello Sheet, righe di menu, caret del Select, gradiente conico di BorderBeam, loop rAF di BlurText/SpotlightCard, padding simmetrico di FluidHighlight, intestazione DataTable tematizzata.
- **Lint del consumatore** — `lint-solid-glass.mjs --root <app>` segnala import grezzi di `Select`/`Combobox` da `nsh/base` nei file UI del consumatore, in favore del layer Solid Glass.
- **Pin upstream** — `theme/solid-glass.json` corrisponde all'hash CSS upstream fissato e ai conteggi dei token.

## Mappa del repository

| Percorso | Cos'è |
| --- | --- |
| `theme/solid-glass.json`, `theme/solid-glass.lock.json` | Token Solid Glass upstream + pin dell'hash e note di riconciliazione |
| `src/sg/**` | **Layer pubblico**: materiali, moto, kit, AI elements, effects, icone, layout, blur progressivo, transizione di pagina, versione |
| `src/sg/index.ts` | L'unico barrel pubblico |
| `src/preview/**` | Manifest del Components Preview (113 voci), renderer, spec e pannello |
| `src/pages/**`, `src/shell/**`, `App.tsx` | Galleria demo e wrapper di finestra (non fanno parte della versione pubblica) |
| `locales/**` | Testo demo bilingue (`en`, `zh-CN`) via `nsh/i18n` |
| `scripts/**` | Gate quantificati, generatori di icone/Lucide, script di cattura e di pubblicazione Pages |
| `research/**` | Matrice piattaforme, matrice di parità AI, ricerca ReactBits/Liquid Glass e sonde archiviate |
| `openspec/**` | Proposte di cambiamento, spec e archivi di task |
| `docs/screenshots/**` | Screenshot attuali del README, catturati da una build live |
| `INTEGRATION.md` | Contratto del consumatore: layout, temi, override di brand, inventario, pin, note di migrazione |
| `AGENTS.md` | Vincoli del repository e gate di build |

## Pubblicazione (manutentori)

GitHub Pages serve il branch `gh-pages` su `nsh-solid-glass.jixoai.com`. `scripts/publish-pages.sh` ricostruisce il pacchetto web e aggiorna quel branch in un worktree temporaneo senza toccare il branch in checkout:

```sh
scripts/publish-pages.sh --dry-run   # build, stage, verify; no commit or push
scripts/publish-pages.sh --no-push   # build and commit locally
scripts/publish-pages.sh             # build, commit and push origin gh-pages
```

Le GitHub Releases contengono `nsh-solid-glass-web.zip` (sito statico alla radice), `nsh-solid-glass-macos-arm64.zip` (app firmata ad-hoc) e `SHA256SUMS.txt`, costruiti dal commit con tag.

## Pin di runtime e upstream

- **Runtime NSH:** fissato a **0.10.1 (`b799cb0`)**, la release pubblicata. `nsh check`, `nsh test` e `nsh build` girano contro di essa; `scripts/check-nsh-release.mjs` segnala release più recenti perché il pin possa essere ritestato prima di avanzare. Il file dei tipi `nsh/base` di 0.10.1 dichiara 85 export di componenti (80 componenti JSX const, 4 componenti JSX funzione e il modulo `AlertDialog`).
- **Tema Solid Glass:** trascritto da [`deeplethe/solid-glass`](https://github.com/deeplethe/solid-glass) al commit in `theme/solid-glass.lock.json` (blob SHA, SHA-256, conteggi byte/righe, licenza e omissioni registrati). `src/sg/materials.ts` non fissa mai valori hex; i colori fluiscono da `token()`.
- **Aggiornare il pin del tema:** esegui `node scripts/check-upstream-pin.mjs --check` → ispeziona il drift dei token → `--update <commit-or-branch>` → riconcilia `theme/solid-glass.json` a mano (risolvi `var()`, segui le note di arrotondamento/omissione del lock) → esegui il gate di build completo → committa lock + tema insieme.

## Attribuzione

- **Licenza del repository:** MIT, Copyright (c) 2026 jixoai — vedi [LICENSE](LICENSE) e [NOTICE](NOTICE).
- **Tema Solid Glass:** [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT). Token trascritti; nessun CSS viene distribuito o importato.
- **Componenti agente/AI di Solid Glass:** derivati dai componenti agente MIT di Solid Glass upstream al commit fissato; ricostruiti come nsh TSX originale in `src/sg/kit/ai.tsx` e `solid-ai.tsx`, senza copiare sorgente upstream. Matrice di parità: [`research/solid-glass-ai-parity.md`](research/solid-glass-ai-parity.md).
- **AI Elements:** ispirazione di pattern e naming da [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); ogni componente è un'implementazione Solid Glass/nsh TSX indipendente.
- **Effects:** ispirati da [ReactBits](https://www.reactbits.dev/) (MIT + Commons Clause v1.0); reimplementati nativamente con Canvas, Shader e moto — nessun sorgente copiato, nessuna dipendenza React/Motion/GSAP/Three. Matrice: [`research/reactbits.md`](research/reactbits.md).
- **Controlli Liquid Glass:** vocabolario di design studiato da Liquid Glass UI (MIT) e Glass-HQ (MIT); nsh TSX indipendente sull'API `glassEffect` nativa. Note: [`research/liquid-glass.md`](research/liquid-glass.md).
- **SmoothUI:** idee di timing del moto (ease-out quint, intervallo 200–300 ms, focus con blur) referenziate in `src/sg/motion.ts`.
- **NSH:** [longbridge/nsh](https://github.com/longbridge/nsh), Apache-2.0. La tabella di icone Lucide è generata da `lucide-static` fissato (ISC) dallo script di questo stesso repository.
