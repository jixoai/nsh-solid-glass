<div align="center">

# nsh-solid-glass

**Solid Glass — un tema shadcn/ui — ricostruito come libreria di componenti NSH nativa.**

Un tema, **281 componenti · 3 shell di finestra · 22 pagine live**, renderizzati con viste native AppKit / Win32 / GTK / UIKit / Android e WebAssembly. Nessuna webview, nessun mock statico.

[Demo live](https://nsh-solid-glass.jixoai.com/) · [Download](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Integrazione](INTEGRATION.md) · [Tema JSON](theme/solid-glass.json)

**Lingue**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · Italiano

NSH 0.11.1 (`9b9260c`) · release `sg-v2.13.2` · MIT

</div>

## Linguaggio di design

| Components Preview — chiaro | Controls — chiaro |
| --- | --- |
| ![Components Preview, tema chiaro](docs/screenshots/preview-light.webp) | ![Controls, tema chiaro](docs/screenshots/controls-light.webp) |
| **Forms — chiaro** | **Navigation — chiaro** |
| ![Forms, tema chiaro](docs/screenshots/forms-light.webp) | ![Navigation, tema chiaro](docs/screenshots/navigation-light.webp) |
| **Progressive Blur — chiaro** | **NativeShell — chiaro** |
| ![Progressive Blur, tema chiaro](docs/screenshots/progressive-blur-light.webp) | ![NativeShell, tema chiaro](docs/screenshots/native-shell-light.webp) |
| **Overlays — scuro** | **Components Preview — scuro** |
| ![Overlays, tema scuro](docs/screenshots/overlays-dark.webp) | ![Components Preview, tema scuro](docs/screenshots/preview-dark.webp) |
| **Collections — scuro** | **UnifiedShell — scuro** |
| ![Collections, tema scuro](docs/screenshots/collections-dark.webp) | ![UnifiedShell, tema scuro](docs/screenshots/unified-shell-dark.webp) |
| **AI Elements — scuro** | **Effects — scuro** |
| ![AI Elements, tema scuro](docs/screenshots/ai-dark.webp) | ![Effects, tema scuro](docs/screenshots/effects-dark.webp) |

Ogni immagine è una build live di questo repository. **Avviso screenshot obsoleti:** le 12 schermate precedono l'intestazione unificata delle shell (il marchio nella barra superiore); vanno riacquisite alla prossima release e non fanno parte di questa modifica dell'intestazione.

## Punti salienti

- **Materiali nativi, un tema.** I colori provengono da `theme/solid-glass.json` tramite `token()`; le superfici seguono la ricetta del bordo Solid Glass (bordo + hairline interna + bordo esterno + contatto + ombra), mai un gradiente sulla faccia. Panel < card < popover per spessore.
- **Kit di componenti completo.** 281 componenti pubblici in 39 moduli: azioni, visualizzazione, form (data/ora, selettore colore, emoji, OTP, numero), navigazione, overlay, collezioni dati, toolbar/menu, AI Elements, effetti, primitive HUD, elementi di motion e controlli Liquid Glass.
- **Tre shell di finestra.** `AppShell` (Glass Shell / Floating Canvas), `NativeShell` (vibrancy nativa, sidebar raggruppata, barra inferiore per telefono) e `UnifiedShell` (toolbar unificata, controlli nativi di finestra fluttuanti).
- **Angoli continui e motion condiviso.** Ogni raggio porta `borderCurve: "continuous"` (superellisse); i raggi annidati restano concentrici. Durate e curve provengono da `MOTION`; i cambi di pagina usano shared bounds con una sfocatura in vetro abbinata.
- **Sfocatura progressiva.** Sfocatura di sfondo mascherata su più livelli per header, dock e bordi della sidebar, con rampe automatiche consapevoli dello scroll e un fallback opaco dove non esiste sfocatura di sfondo.
- **Onestà sulle piattaforme.** macOS, Windows, Linux/GTK, iOS, Android e web; GPUI e TUI sono target di embedding documentati. macOS, Windows e web sono misurati su host reali; le altre piattaforme sono solo documentate. Su Windows 11 la demo apre una finestra Mica opaca e incorniciata (`<Window transparent={false} backdrop="window">` con `capabilities.windows: true`): nsh disegna i pulsanti didascalia nativi e i tre shell velano il materiale della finestra (`windowBackdrop="window"`) senza blur per vista.
- **UI demo bilingue.** Ogni stringa visibile risiede in `locales/*.en.yml` e `*.zh-CN.yml`, cambiata a runtime tramite `nsh/i18n`.
- **Gate quantificati.** 1062 test in 81 file più gate del repository (angoli, motion, i18n, copertura kit, contrasto, parità AI, versione, lint per i consumer, pin upstream) girano in CI.

## A colpo d'occhio

| | |
| --- | --- |
| **Componenti** | 281 componenti pubblici in 39 moduli · 140 voci interattive del Preview |
| **Pagine** | 22 pagine live — Components Preview è la home |
| **Shell** | `AppShell` · `NativeShell` · `UnifiedShell` |
| **Test** | 1062 in 81 file; `nsh check` · `nsh test` · `nsh build` in CI |
| **Runtime e release** | nsh 0.11.1 (`9b9260c`) · `sg-v2.13.2` |

## Esecuzione

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
```

Richiede la NSH CLI (`nsh` 0.11.1+). Per consumare il kit, fissa questo repository come git submodule a `sg-v2.13.2` e importa `src/sg/index.ts`. Il contratto completo — layout, override di tema e brand, inventario dei componenti, matrice delle piattaforme, gate e note di migrazione — è in [INTEGRATION.md](INTEGRATION.md).

- **Docs per agenti.** [Skill per i consumer](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · Sito docs [llms.txt](https://nsh-solid-glass.jixoai.com/llms.txt)

## Link

- [INTEGRATION.md](INTEGRATION.md) — contratto per i consumer
- [Matrice delle piattaforme](research/platform-matrix-0.10.md)
- [Standard dell’icona dell’app: Vitro (squircle Liquid Glass di macOS)](docs/ICONS.md)
- [Parità AI](research/solid-glass-ai-parity.md) · [Effetti](research/reactbits.md) · [Liquid Glass](research/liquid-glass.md)
- [Release](https://github.com/jixoai/nsh-solid-glass/releases) · [Demo live](https://nsh-solid-glass.jixoai.com/)

## Attribuzione

MIT © 2026 jixoai — vedi [LICENSE](LICENSE) e [NOTICE](NOTICE). Tema trascritto da [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT); componenti AI ricalcati dal Solid Glass upstream al commit bloccato; effetti ispirati a [ReactBits](https://www.reactbits.dev/); pattern AI ispirati a [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); runtime [longbridge/nsh](https://github.com/longbridge/nsh) (Apache-2.0).
