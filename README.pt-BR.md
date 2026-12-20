<div align="center">

# nsh-solid-glass

**Solid Glass — um tema shadcn/ui — reconstruído como uma biblioteca de componentes NSH nativa.**

Uma resposta viva, de ponta a ponta, a uma única pergunta: um tema de vidro escrito em CSS sobrevive fora de um motor de navegador?
**Sim.** Um tema, **244 componentes públicos em 30 módulos**, **3 shells de janela nativos**, **22 páginas ao vivo**, **113 entradas interativas no Preview** — renderizados por views nativas AppKit / Win32 / GTK / UIKit / Android e WebAssembly. Sem webview, sem capturas de tela.

[Demo ao vivo](https://nsh-solid-glass.jixoai.com/) · [Downloads](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Contrato de integração](INTEGRATION.md) · [Tema em JSON](theme/solid-glass.json) · [Licença](LICENSE)

**Idiomas**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · Português (Brasil) · [Italiano](README.it.md)

**Runtime** NSH 0.10.1 (`b799cb0`) · **Release** sg-v1.8.1 · **Licença** MIT

</div>

## Capturas de tela

| Components Preview — claro | Components Preview — escuro |
| --- | --- |
| ![Components Preview, tema claro](docs/screenshots/preview-light.png) | ![Components Preview, tema escuro](docs/screenshots/preview-dark.png) |
| **NativeShell — claro** | **UnifiedShell — escuro** |
| ![Layout NativeShell, tema claro](docs/screenshots/native-shell-light.png) | ![Layout UnifiedShell, tema escuro](docs/screenshots/unified-shell-dark.png) |
| **AI Elements — claro** | **Forms — claro** |
| ![AI Elements, tema claro](docs/screenshots/ai-light.png) | ![Forms, tema claro](docs/screenshots/forms-light.png) |
| **Effects — escuro** | **Progressive Blur — escuro** |
| ![Effects, tema escuro](docs/screenshots/effects-dark.png) | ![Progressive Blur, tema escuro](docs/screenshots/progressive-blur-dark.png) |

Todas as imagens são uma build ao vivo deste repositório. Nada em nenhuma página é uma simulação estática.

## Em resumo

| | |
| --- | --- |
| **Camada pública** | `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; um único barrel em `src/sg/index.ts` |
| **Kit de componentes** | 244 componentes públicos em 30 módulos; cada exportação é coberta pelo catálogo ao vivo do Preview, pelo `INTEGRATION.md` e pelos testes |
| **Demo ao vivo** | 22 páginas; **Components Preview** é a página inicial, com 113 entradas no catálogo, seletores de variante/estado, claro/escuro, en/zh-CN |
| **Shells** | `AppShell` (Glass Shell / Floating Canvas), `NativeShell`, `UnifiedShell` |
| **Plataformas** | macOS, Windows, Linux/GTK, iOS, Android, web; GPUI e TUI como alvos de incorporação documentados |
| **Verificação** | 315 testes em 44 arquivos de teste; `nsh check`, `nsh build`, CI e gates quantificados do repositório |
| **Runtime e release** | nsh 0.10.1 (`b799cb0`), release `sg-v1.8.1` |

## Por que isto existe

Solid Glass é um tema shadcn/ui cuja aparência vem de quatro regras:

1. **O acabamento fica na borda** — aro, fio interno, borda externa, contato e sombra; nunca um gradiente sobre uma face.
2. **Pesado, não etéreo** — cinza neutro; o blur suaviza o que está atrás sem reforçar sua cor.
3. **Profundidade é espessura** — panel < card < popover; superfícies mais espessas são mais opacas.
4. **Um só estado** — hover, selecionado e mantido aberto vestem o mesmo pequeno painel de vidro límpido.

O NSH renderiza views nativas com um modelo de estilos no formato de CSS. Todos os ingredientes estruturais existem: leitura de tokens JSON com `oklch()`, alpha e `color-mix()`; `boxShadow` em várias camadas com aros inset; `backdropFilter` com blur progressivo mascarado; `maskImage`, gradientes, filtros, transformações e transições; e `borderCurve: "continuous"` para cantos superelípticos.

O que precisou ser reconstruído foi a **camada de componentes headless**: o `nsh/base` cuida do comportamento e expõe as partes, enquanto cada cor, raio, superfície e estilo de estado pertence ao app. Este repositório é essa camada, publicada como uma superfície pública versionada que outros apps NSH podem incorporar via vendor.

Duas fronteiras honestas:

- **Fallback de plataforma.** Linux/GTK e GPUI não desenham blur de fundo, e o GPUI descarta `maskImage`; a pilha de blur progressivo entrega uma tinta opaca explícita ali (`mode: "fallback"`). O Android 12+ usa o material do sistema e aproxima o raio do blur.
- **APIs de shell do Electron** (tray, atualização automática, IPC) são uma trilha separada, não fazem parte desta demo de estilo.

## O que vem dentro

- **Sistema de materiais** — `theme/solid-glass.json` transcrito do upstream `deeplethe/solid-glass` no commit de `theme/solid-glass.lock.json`; `src/sg/materials.ts` expõe cada receita de superfície (`panel`, `popover`, `control`, `field`, `primary`, `ink`, `well`, `knob`, `selected`, `hovered`, `pressed`, `badge`, `toneInk`, …) e `corners(radius)`.
- **Sistema de movimento** — `src/sg/motion.ts` guarda os tempos/curvas compartilhados de `MOTION`, `motion()`, `concentric(outer, inset)`, `popupMotion()` e `blurReveal()`. As trocas de página usam transições de elemento compartilhado do nsh 0.10 mais um BlurIn/BlurOut de vidro de 14 pt / 14 px / 280 ms.
- **Kit Solid Glass completo** — ações, exibição, formulários, navegação, overlays, coleções de dados, barras de ferramentas, menus e partes de layout:
  - **Ações e exibição:** `Button`, `IconButton`, `Link`, `Toggle`, `ToggleGroup`, `Badge`, `Card`, `Avatar`/`AvatarGroup`, `Skeleton`, `Spinner`, `Alert`, `Empty`, `Table`, `Kbd`, `Separator`.
  - **Formulários:** `Input`, `Textarea`, `Label`, `FormField`, `Select`, `Combobox`, `Calendar`, `DatePicker`, `TimeField`, `ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`, `EmojiPicker`, além de `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`Slider`/`Progress` normalizados.
  - **Navegação e overlays:** `Tabs`, `Segmented`, `PanelTabs`, `Accordion`, `Collapsible`, `Breadcrumb`, `Pagination`, `ScrollArea`, `ResizablePanelGroup`, família `Carousel`, família `Toolbar`, `MenuBar`/`MenuButton`/`Submenu`, `AspectRatio`, `Drawer`, `Popover`, `Dialog`/`ConfirmDialog`, `DropdownMenu`, `ContextMenu`, `Sheet`, `HoverCard`, `Tooltip`, `Command`, `Toast`.
  - **Coleções de dados:** `DataTable`, `Tree`, `Scrollbar`, `TileGrid` — virtualizados onde o runtime suporta, tematizados a partir dos tokens, com teclado e seleção preservados.
  - **AI Elements:** `Bubble`, `Message`, `MessageScroller`, `Attachment`, `InputGroup`, `CodeBlock`, `Trace`, `Marker`, `Reasoning`, `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`, `Sources`, `InlineCitation`, `Context`, `Confirmation`, `ModelSelector`, `Checkpoint`, `Suggestion`, `StackTrace`, `Subagent`, `Terminal`, `TestResults`, `FileTree`, `PromptInput`, `Chat`, além das superfícies de agente do Solid Glass upstream em `solid-ai.tsx` (`Composer`, `StepGroup`, `DiffView`, `AskCard`, `ContextRing`, `StatusGlyph`, `TurnStatus`, `TaskNotice`, `Tag`, `AgentPanel`, `Questionnaire`).
  - **Effects:** `Aurora`, `Particles`, `BorderBeam`, `CountUp`, `BlurText`, `SpotlightCard` — implementações nativas em Canvas/Shader/movimento.
  - **Peças de movimento:** `NumberFlow`, `BlurReveal`, `FluidHighlight`, `MorphSwitch`.
  - **Controles Liquid Glass:** `LiquidButton` e `LiquidMenu` usam o `glassEffect` nativo onde o nsh o expõe (iOS 26+/macOS 27+/Android API 33+) e caem nos controles Solid Glass nos demais casos.
- **Três shells de janela** sobre um único contrato de navegação — veja [Camada pública / integração](#camada-pública--integração).
- **UI de demo bilíngue** — todo texto visível mora em `locales/*.en.yml` e `*.zh-CN.yml` via `nsh/i18n`; `LanguageSwitcher` faz parte dos dois shells. (`?lang=zh-CN` / `NSH_SG_LOCALE=zh-CN` seleciona um idioma na inicialização.)
- **Ícones** — apenas Lucide, gerados a partir do `lucide-static@1.61.0` fixado em `src/sg/lucide.ts`; o ícone do app é desenhado por `GlassMark` a partir de um data URI SVG embutido, para que submódulos fora da raiz do app compilem sem problemas.

## Camada pública / integração

A camada pública é `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; `src/sg/index.ts` é sua única entrada. `src/pages/**`, `src/shell/**`, `src/preview/**` e `App.tsx` são apenas a galeria de demonstração.

Fixe-a como submódulo git em uma tag e importe um único barrel local fino:

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.8.1
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.8.1"
```

O contrato completo — escolha de layout, overrides de tema/marca, inventário de componentes, ressalvas de plataforma/TUI, pins e fatias de migração — está em [INTEGRATION.md](INTEGRATION.md).

### Três layouts, um contrato de navegação

- **`AppShell`** — Glass Shell / Floating Canvas. `TitleBar` de largura total, um rail que colapsa em ícones ou drawer, um dock de status com rampa progressiva e um cartão de canvas flutuante opcional (`floatingCanvas`, `floatingPanels`, `contentMode="fullBleed"`, `topBar`).
- **`NativeShell`** — Native Vibrancy. Uma única chrome de vibrancy unificada com semáforos na faixa da sidebar, sidebar agrupada de 192 pt com contadores, sidebar recolhível, ações de toolbar em pílula cheia, faixa de navegação horizontal no Windows, barra inferior no celular com sheet More.
- **`UnifiedShell`** — Unified Toolbar. Sem barra superior; sidebar de altura total (expandida ou desmontada — nunca um rail compacto) ao lado do conteúdo principal, controles nativos de janela flutuando sobre o painel que detém a borda da janela.

Nos dois layouts com sidebar à esquerda, a sidebar/rail é o material da própria plataforma em macOS/Windows/iOS, com o tom dos tokens e o blur como fallback em web/Linux/Android/terminal. O `Scroll` de navegação começa na borda superior da sidebar sob um cabeçalho de marca/busca sobreposto, com padding de rolagem equivalente e uma rampa superior progressiva de `sidebarBlur` que cobre a área do cabeçalho (seguindo a prática da Apple para a borda de rolagem). `sidebarBlur="auto"` monta rampas mascaradas de três camadas apenas enquanto a navegação transborda; `"always"` / `"off"` são modos explícitos.

### Cantos contínuos e movimento

- **Cantos contínuos em todos os lugares.** Toda view com raio carrega `borderCurve: "continuous"` no próprio estilo (`...corners(r)` de `src/sg/materials.ts`) ou `corner-squircle` em toda classe `rounded`. Raios aninhados são concêntricos via `concentric(outer, inset)`. `scripts/check-corners.mjs` impõe isso em todo `src/**` rastreado.
- **Um vocabulário de movimento.** Durações e curvas vêm de `MOTION`; literais de transição crus ficam confinados a `motion.ts` e `page-transition.tsx`; popups pareiam estilos nativos de início/fim; trocas de página passam pelo `PageStack` com limites compartilhados e BlurIn/BlurOut pareados. `scripts/check-motion.mjs` impõe isso.

## Suporte de plataformas

As plataformas alvo são **todas as plataformas NSH**: macOS, Windows, Linux/GTK, iOS, Android e web. GPUI e TUI são alvos de incorporação documentados, não pacotes de app. O material é o mesmo em todo lugar; cada backend desenha o que consegue e diz isso. O detalhe por plataforma está em [`research/platform-matrix-0.10.md`](research/platform-matrix-0.10.md).

| Alvo | Blur de fundo / material | Cantos | Chrome da janela e áreas seguras | Status |
| --- | --- | --- | --- | --- |
| **macOS 14+** | `backdropFilter` mascarado no raio exato; material de sistema `macos={{ backdrop }}`; Liquid Glass via `glassEffect` | contínuos nativos | barra de título oculta + `TitleBar` nativo; espaço para semáforos via `titleBar()` | **medido** neste host |
| **Web (WASM)** | `backdrop-filter` CSS + `mask-image`; o mais próximo do CSS de origem | contínuos onde o Chromium suporta `corner-shape` | sem chrome de janela; barra do app + largura do contêiner; `titleBar()` retorna 0 | **medido** neste host |
| **Windows 10 1809+ / 11** | filtros CSS incluindo backdrop; `windows={{ backdrop }}` exige uma janela transparente (definida em `nsh.json`); cantos circulares do mesmo raio | circulares | barra de título oculta + `TitleBar` nativo; botões de legenda à direita; áreas seguras 0 | documentado apenas |
| **Linux GTK 4.14+** | **sem blur de fundo**; `maskImage` e cantos contínuos desenhados; rampa de fallback opaca responsiva | contínuos nativos | barra de título oculta; o layout de decoração do GTK posiciona os botões | documentado apenas |
| **iOS 15+** | blur mascarado no raio exato; material de sistema `ios={{ backdropMaterial }}`; Liquid Glass no iOS 26+ | contínuos nativos | sem chrome de janela; barra do app + `safeAreaInsets().top`; insets de notch/home | documentado apenas |
| **Android 12+** | material de sistema a partir da API 31, raio de blur aproximado; cantos contínuos | contínuos nativos | barra do app + insets de barra de sistema e recorte | documentado apenas |
| **GPUI embed** | **nenhum**; `maskImage` e cantos contínuos descartados | circulares | o host detém janela, chrome e menus | alvo de incorporação |
| **TUI** | nenhum; apenas células | não desenhados | sem chrome de janela; tinta de fallback opaca | alvo de incorporação |

Verificado neste host significa que capturas de tela e comandos foram executados aqui: **macOS e web**. Windows, Linux, iOS e Android seguem os tipos e a documentação instalados da 0.10.1 e não são declarados como verificados.

## Executar localmente

Requer o NSH CLI (`nsh` 0.10.1 ou mais novo) e Xcode para builds nativos de macOS.

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed: .nsh/out/NSH Solid Glass.app
```

O pacote web é um site estático autocontido (`index.html` mais arquivos com hash de conteúdo e `assets/`). O pacote macOS é assinado ad-hoc e não notarizado; se o Gatekeeper recusar o primeiro lançamento, clique com o botão direito → **Abrir**, ou execute:

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

Pacotes para Windows e Linux devem ser compilados nesses hosts (`nsh package --target windows` / `--target linux`); este host macOS não consegue fazer cross-build deles.

**Chaves de inicialização apenas da demo** (não são API pública):
`NSH_SG_PAGE`, `NSH_SG_APPEARANCE`, `NSH_SG_SHELL=native|unified`, `NSH_SG_RAIL=compact`, `NSH_SG_MOBILE=1`, `NSH_SG_LOCALE=en|zh-CN`;
equivalentes na web: `?page=`, `?appearance=`, `?shell=native|unified`, `?rail=compact`, `?mobile=1`, `?lang=en|zh-CN`; deep links do Preview: `?entry=Button&variant=primary&state=default&theme=dark`.

## Verificação e gates de qualidade

Tudo abaixo roda localmente e no GitHub Actions em cada push/PR:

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

O que os gates impõem, em resumo:

- **Neutralidade** — nenhum identificador de produto anterior ou kit privado em caminhos ou textos rastreados.
- **Cantos** — curva contínua em todo raio; raios aninhados concêntricos; nada de aritmética crua em `corners(...)`.
- **Ícones** — ícones de app 1024 RGBA com inset macOS 824/1024; SVG inline da marca idêntico byte a byte a `assets/icon.svg`; sem imports de asset de arquivo em `src/sg/**`; tabela Lucide em conformidade com a 1.61.0 fixada.
- **Movimento** — nenhum literal cru de duração/propriedade/timing de transição fora de `motion.ts`/`page-transition.tsx`; fiação do `PageStack` nos dois layouts.
- **i18n** — paridade de chaves e placeholders en/zh-CN; nenhum texto JSX visível solto em pages/preview/shell.
- **Cobertura do kit** — cada exportação pública aparece no catálogo do Preview, no `INTEGRATION.md` e em pelo menos um teste.
- **Paridade de AI** — raios, paddings, gaps, tamanhos de tipo e exportações de AI do Solid Glass upstream fixados em 110 sondas.
- **Contraste** — tinta semântica de tom, de marca e de execução passa em WCAG AA (texto 4.5:1, marcas 3:1) em claro/escuro sobre fundo, cartão e painel.
- **Versão** — `src/sg/version.ts`, `nsh.json` e os dois shells concordam (`sg-v1.8.1`).
- **Contratos do kit** — clipping/transform do progresso, posicionamento reativo de toast, centralização do Dialog, movimento nativo do Sheet, linhas de menu, caret do Select, gradiente cônico do BorderBeam, loops rAF de BlurText/SpotlightCard, padding simétrico do FluidHighlight, cabeçalho de DataTable tematizado.
- **Lint do consumidor** — `lint-solid-glass.mjs --root <app>` sinaliza imports crus de `Select`/`Combobox` do `nsh/base` em arquivos de UI do consumidor, em favor da camada Solid Glass.
- **Pin do upstream** — `theme/solid-glass.json` corresponde ao hash de CSS upstream fixado e às contagens de tokens.

## Mapa do repositório

| Caminho | O que é |
| --- | --- |
| `theme/solid-glass.json`, `theme/solid-glass.lock.json` | Tokens do Solid Glass upstream + pin de hash e notas de reconciliação |
| `src/sg/**` | **Camada pública**: materiais, movimento, kit, AI elements, effects, ícones, layouts, blur progressivo, transição de página, versão |
| `src/sg/index.ts` | O único barrel público |
| `src/preview/**` | Manifesto do Components Preview (113 entradas), renderizadores, specs e painel |
| `src/pages/**`, `src/shell/**`, `App.tsx` | Galeria de demo e wrappers de janela (não fazem parte da versão pública) |
| `locales/**` | Texto bilíngue da demo (`en`, `zh-CN`) via `nsh/i18n` |
| `scripts/**` | Gates quantificados, geradores de ícones/Lucide, scripts de captura e de publicação do Pages |
| `research/**` | Matriz de plataformas, matriz de paridade de AI, pesquisa ReactBits/Liquid Glass e sondas arquivadas |
| `openspec/**` | Propostas de mudança, specs e arquivos de tarefas |
| `docs/screenshots/**` | Capturas de tela atuais do README, tiradas de uma build ao vivo |
| `INTEGRATION.md` | Contrato do consumidor: layouts, temas, overrides de marca, inventário, pins, notas de migração |
| `AGENTS.md` | Restrições do repositório e gate de build |

## Publicação (mantenedores)

O GitHub Pages serve o branch `gh-pages` em `nsh-solid-glass.jixoai.com`. `scripts/publish-pages.sh` recompila o pacote web e atualiza esse branch em uma worktree temporária sem tocar no seu branch em checkout:

```sh
scripts/publish-pages.sh --dry-run   # build, stage, verify; no commit or push
scripts/publish-pages.sh --no-push   # build and commit locally
scripts/publish-pages.sh             # build, commit and push origin gh-pages
```

As GitHub Releases trazem `nsh-solid-glass-web.zip` (site estático na raiz), `nsh-solid-glass-macos-arm64.zip` (app assinado ad-hoc) e `SHA256SUMS.txt`, gerados a partir do commit com tag.

## Pins de runtime e de upstream

- **Runtime NSH:** fixado na **0.10.1 (`b799cb0`)**, a release publicada. `nsh check`, `nsh test` e `nsh build` rodam contra ela; `scripts/check-nsh-release.mjs` relata releases mais novas para que o pin possa ser retestado antes de avançar. O arquivo de tipos do `nsh/base` 0.10.1 declara 85 exportações de componente (80 componentes JSX const, 4 componentes JSX função e o módulo `AlertDialog`).
- **Tema Solid Glass:** transcrito de [`deeplethe/solid-glass`](https://github.com/deeplethe/solid-glass) no commit de `theme/solid-glass.lock.json` (blob SHA, SHA-256, contagens de bytes/linhas, licença e omissões registrados). `src/sg/materials.ts` nunca fixa valores hex; as cores fluem de `token()`.
- **Atualizar o pin do tema:** execute `node scripts/check-upstream-pin.mjs --check` → inspecione o drift dos tokens → `--update <commit-or-branch>` → reconcilie `theme/solid-glass.json` à mão (resolva `var()`, siga as notas de arredondamento/omissão do lock) → execute o gate de build completo → faça commit do lock + tema juntos.

## Atribuição

- **Licença do repositório:** MIT, Copyright (c) 2026 jixoai — veja [LICENSE](LICENSE) e [NOTICE](NOTICE).
- **Tema Solid Glass:** [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT). Tokens transcritos; nenhum CSS é distribuído ou importado.
- **Componentes de agente/AI do Solid Glass:** derivados dos próprios componentes de agente MIT do Solid Glass upstream no commit fixado; reconstruídos como nsh TSX original em `src/sg/kit/ai.tsx` e `solid-ai.tsx`, sem copiar código-fonte upstream. Matriz de paridade: [`research/solid-glass-ai-parity.md`](research/solid-glass-ai-parity.md).
- **AI Elements:** inspiração de padrão e nomenclatura em [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); cada componente é uma implementação independente em Solid Glass/nsh TSX.
- **Effects:** inspirados em [ReactBits](https://www.reactbits.dev/) (MIT + Commons Clause v1.0); reimplementados nativamente com Canvas, Shader e movimento — sem código-fonte copiado, sem dependência de React/Motion/GSAP/Three. Matriz: [`research/reactbits.md`](research/reactbits.md).
- **Controles Liquid Glass:** vocabulário de design estudado no Liquid Glass UI (MIT) e Glass-HQ (MIT); nsh TSX independente sobre a API `glassEffect` nativa. Notas: [`research/liquid-glass.md`](research/liquid-glass.md).
- **SmoothUI:** ideias de timing de movimento (ease-out quint, faixa de 200–300 ms, foco com blur) referenciadas em `src/sg/motion.ts`.
- **NSH:** [longbridge/nsh](https://github.com/longbridge/nsh), Apache-2.0. A tabela de ícones Lucide é gerada a partir do `lucide-static` fixado (ISC) pelo próprio script deste repositório.
