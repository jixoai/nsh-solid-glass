<div align="center">

# nsh-solid-glass

**Solid Glass — um tema shadcn/ui — reconstruído como uma biblioteca de componentes NSH nativa.**

Um tema, **281 componentes · 3 shells de janela · 22 páginas ao vivo**, renderizado com views nativas AppKit / Win32 / GTK / UIKit / Android e WebAssembly. Sem webview, sem mock estático.

[Demo ao vivo](https://nsh-solid-glass.jixoai.com/) · [Downloads](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Integração](INTEGRATION.md) · [Tema em JSON](theme/solid-glass.json)

**Idiomas**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · Português (Brasil) · [Italiano](README.it.md)

NSH 0.11.1 (`9b9260c`) · versão `sg-v2.13.2` · MIT

</div>

## Linguagem de design

| Components Preview — claro | Controls — claro |
| --- | --- |
| ![Components Preview, tema claro](docs/screenshots/preview-light.webp) | ![Controls, tema claro](docs/screenshots/controls-light.webp) |
| **Forms — claro** | **Navigation — claro** |
| ![Forms, tema claro](docs/screenshots/forms-light.webp) | ![Navigation, tema claro](docs/screenshots/navigation-light.webp) |
| **Progressive Blur — claro** | **NativeShell — claro** |
| ![Progressive Blur, tema claro](docs/screenshots/progressive-blur-light.webp) | ![NativeShell, tema claro](docs/screenshots/native-shell-light.webp) |
| **Overlays — escuro** | **Components Preview — escuro** |
| ![Overlays, tema escuro](docs/screenshots/overlays-dark.webp) | ![Components Preview, tema escuro](docs/screenshots/preview-dark.webp) |
| **Collections — escuro** | **UnifiedShell — escuro** |
| ![Collections, tema escuro](docs/screenshots/collections-dark.webp) | ![UnifiedShell, tema escuro](docs/screenshots/unified-shell-dark.webp) |
| **AI Elements — escuro** | **Effects — escuro** |
| ![AI Elements, tema escuro](docs/screenshots/ai-dark.webp) | ![Effects, tema escuro](docs/screenshots/effects-dark.webp) |

Cada imagem é um build ao vivo deste repositório. **Aviso de capturas desatualizadas:** as 12 capturas são anteriores ao cabeçalho unificado das shells (a marca na barra superior); precisam ser recapturadas no próximo lançamento e não fazem parte desta mudança de cabeçalho.

## Destaques

- **Materiais nativos, um tema.** As cores vêm de `theme/solid-glass.json` via `token()`; as superfícies seguem a receita de borda do Solid Glass (borda + filete interno + borda externa + contato + sombra), nunca um gradiente sobre a face. Panel < card < popover por espessura.
- **Kit de componentes completo.** 281 componentes públicos em 39 módulos: ações, exibição, formulários (data/hora, seletor de cores, emoji, OTP, número), navegação, overlays, coleções de dados, barras de ferramentas/menus, AI Elements, efeitos, primitivas HUD, peças de movimento e controles Liquid Glass.
- **Três shells de janela.** `AppShell` (Glass Shell / Floating Canvas), `NativeShell` (vibrancy nativa, barra lateral agrupada, barra inferior para celular) e `UnifiedShell` (barra de ferramentas unificada, controles nativos de janela flutuantes).
- **Cantos contínuos e movimento compartilhado.** Todo raio carrega `borderCurve: "continuous"` (superelipse); raios aninhados permanecem concêntricos. Todas as durações e curvas vêm de `MOTION`; trocas de página usam shared bounds com um desfoque vítreo pareado.
- **Desfoque progressivo.** Desfoque de fundo mascarado em várias camadas para cabeçalhos, docks e bordas da barra lateral, com rampas automáticas sensíveis à rolagem e fallback opaco onde não há desfoque de fundo.
- **Honesto quanto às plataformas.** macOS, Windows, Linux/GTK, iOS, Android e web; GPUI e TUI são alvos de incorporação documentados. macOS, Windows e web são medidos em máquinas reais; as demais plataformas são apenas documentadas. No Windows 11 a demo abre uma janela Mica opaca e emoldurada (`<Window transparent={false} backdrop="window">` com `capabilities.windows: true`), então o nsh desenha seus botões de legenda nativos e os três shells lavam o material da janela (`windowBackdrop="window"`) sem desfoque por view.
- **UI de demonstração bilíngue.** Toda string visível vive em `locales/*.en.yml` e `*.zh-CN.yml`, alternada em tempo de execução via `nsh/i18n`.
- **Gates quantificados.** 1070 testes em 81 arquivos mais gates do repositório (cantos, movimento, i18n, cobertura do kit, contraste, paridade de IA, versão, lint de consumidores, pin do upstream) rodam no CI.

## Visão geral

| | |
| --- | --- |
| **Componentes** | 281 componentes públicos em 39 módulos · 140 entradas interativas do Preview |
| **Páginas** | 22 páginas ao vivo — o Components Preview é a página inicial |
| **Shells** | `AppShell` · `NativeShell` · `UnifiedShell` |
| **Testes** | 1070 em 81 arquivos; `nsh check` · `nsh test` · `nsh build` no CI |
| **Runtime e versão** | nsh 0.11.1 (`9b9260c`) · `sg-v2.13.2` |

## Executar

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
```

Requer a NSH CLI (`nsh` 0.11.1+). Para consumir o kit, fixe este repositório como submódulo git em `sg-v2.13.2` e importe `src/sg/index.ts`. O contrato completo — layouts, sobrescritas de tema e marca, inventário de componentes, matriz de plataformas, gates e notas de migração — está em [INTEGRATION.md](INTEGRATION.md).

- **Docs para agentes.** [Skill do consumidor](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · Site de docs [llms.txt](https://nsh-solid-glass.jixoai.com/llms.txt)

## Links

- [INTEGRATION.md](INTEGRATION.md) — contrato do consumidor
- [Matriz de plataformas](research/platform-matrix-0.10.md)
- [Padrão de ícone de app: Vitro (squircle Liquid Glass do macOS)](docs/ICONS.md)
- [Paridade de IA](research/solid-glass-ai-parity.md) · [Efeitos](research/reactbits.md) · [Liquid Glass](research/liquid-glass.md)
- [Releases](https://github.com/jixoai/nsh-solid-glass/releases) · [Demo ao vivo](https://nsh-solid-glass.jixoai.com/)

## Atribuição

MIT © 2026 jixoai — veja [LICENSE](LICENSE) e [NOTICE](NOTICE). Tema transcrito de [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT); componentes de IA rastreados do Solid Glass upstream no commit fixado; efeitos inspirados em [ReactBits](https://www.reactbits.dev/); padrões de IA inspirados em [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); runtime [longbridge/nsh](https://github.com/longbridge/nsh) (Apache-2.0).
