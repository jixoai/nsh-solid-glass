<div align="center">

# nsh-solid-glass

**Solid Glass — un thème shadcn/ui — reconstruit comme bibliothèque de composants NSH native.**

Un seul thème, **281 composants · 3 coques de fenêtre · 22 pages en direct**, rendus avec des vues natives AppKit / Win32 / GTK / UIKit / Android et WebAssembly. Pas de webview, pas de maquette statique.

[Démo en direct](https://nsh-solid-glass.jixoai.com/) · [Téléchargements](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Intégration](INTEGRATION.md) · [Thème JSON](theme/solid-glass.json)

**Langues**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · Français · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

NSH 0.11.1 (`9b9260c`) · version `sg-v2.13.2` · MIT

</div>

## Langage de conception

| Components Preview — clair | Controls — clair |
| --- | --- |
| ![Components Preview, thème clair](docs/screenshots/preview-light.webp) | ![Controls, thème clair](docs/screenshots/controls-light.webp) |
| **Forms — clair** | **Navigation — clair** |
| ![Forms, thème clair](docs/screenshots/forms-light.webp) | ![Navigation, thème clair](docs/screenshots/navigation-light.webp) |
| **Progressive Blur — clair** | **NativeShell — clair** |
| ![Progressive Blur, thème clair](docs/screenshots/progressive-blur-light.webp) | ![NativeShell, thème clair](docs/screenshots/native-shell-light.webp) |
| **Overlays — sombre** | **Components Preview — sombre** |
| ![Overlays, thème sombre](docs/screenshots/overlays-dark.webp) | ![Components Preview, thème sombre](docs/screenshots/preview-dark.webp) |
| **Collections — sombre** | **UnifiedShell — sombre** |
| ![Collections, thème sombre](docs/screenshots/collections-dark.webp) | ![UnifiedShell, thème sombre](docs/screenshots/unified-shell-dark.webp) |
| **AI Elements — sombre** | **Effects — sombre** |
| ![AI Elements, thème sombre](docs/screenshots/ai-dark.webp) | ![Effects, thème sombre](docs/screenshots/effects-dark.webp) |

Chaque image provient d'une compilation live de ce dépôt. **Avertissement sur captures obsolètes :** les 12 captures précèdent l'en-tête unifié des shells (la marque dans la barre supérieure) ; elles devront être reprises à la prochaine version et ne font pas partie de ce changement d'en-tête.

## Points forts

- **Des matériaux natifs, un seul thème.** Les couleurs viennent de `theme/solid-glass.json` via `token()` ; les surfaces suivent la recette de bord Solid Glass (liseré + filet intérieur + bord extérieur + contact + ombre), jamais un dégradé sur toute une face. Panneau < carte < popover par épaisseur.
- **Une bibliothèque de composants complète.** 281 composants publics répartis en 39 modules : actions, affichage, formulaires (date/heure, sélecteur de couleur, emoji, OTP, nombre), navigation, overlays, collections de données, barres d'outils/menus, AI Elements, effets, primitives HUD, pièces de mouvement et contrôles Liquid Glass.
- **Trois coques de fenêtre.** `AppShell` (Glass Shell / Floating Canvas), `NativeShell` (vibrancy native, barre latérale groupée, barre inférieure mobile) et `UnifiedShell` (barre d'outils unifiée, contrôles de fenêtre natifs flottants).
- **Coins continus et mouvement partagé.** Chaque rayon porte `borderCurve: "continuous"` (superellipse) ; les rayons imbriqués restent concentriques. Toutes les durées et courbes proviennent de `MOTION` ; les changements de page utilisent des limites partagées avec un flou de verre apparié.
- **Flou progressif.** Flou d'arrière-plan masqué multicouche pour les en-têtes, les docks et les bords de barre latérale, avec rampes automatiques conscientes du défilement et un repli opaque là où aucun flou d'arrière-plan n'existe.
- **Honnête sur les plateformes.** macOS, Windows, Linux/GTK, iOS, Android et web ; GPUI et TUI sont des cibles d'intégration documentées. macOS, Windows et le web sont mesurés sur de vrais hôtes ; les autres plateformes ne sont que documentées. Sous Windows 11, la démo ouvre une fenêtre Mica opaque et encadrée (`<Window transparent={false} backdrop="window">` avec `capabilities.windows: true`) : nsh dessine ses boutons de légende natifs et les trois shells lavent le matériau de la fenêtre (`windowBackdrop="window"`) sans flou par vue.
- **Interface de démo bilingue.** Chaque chaîne visible vit dans `locales/*.en.yml` et `*.zh-CN.yml`, changée à l'exécution via `nsh/i18n`.
- **Portes quantifiées.** 1070 tests dans 81 fichiers plus les portes du dépôt (coins, mouvement, i18n, couverture de la bibliothèque, contraste, parité IA, version, lint consommateur, épinglage upstream) exécutées en CI.

## En un coup d'œil

| | |
| --- | --- |
| **Composants** | 281 composants publics en 39 modules · 140 entrées Preview interactives |
| **Pages** | 22 pages en direct — Components Preview est la page d'accueil |
| **Coques** | `AppShell` · `NativeShell` · `UnifiedShell` |
| **Tests** | 1070 dans 81 fichiers ; `nsh check` · `nsh test` · `nsh build` en CI |
| **Exécution et version** | nsh 0.11.1 (`9b9260c`) · `sg-v2.13.2` |

## Lancer

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
```

Nécessite la CLI NSH (`nsh` 0.11.1+). Pour consommer la bibliothèque, épinglez ce dépôt comme sous-module git à `sg-v2.13.2` et importez `src/sg/index.ts`. Le contrat complet — mises en page, remplacements de thème et de marque, inventaire des composants, matrice de plateformes, portes et notes de migration — se trouve dans [INTEGRATION.md](INTEGRATION.md).

- **Docs agent.** [Skill consommateur](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · Site docs [llms.txt](https://nsh-solid-glass.jixoai.com/llms.txt)

## Liens

- [INTEGRATION.md](INTEGRATION.md) — contrat de consommation
- [Matrice de plateformes](research/platform-matrix-0.10.md)
- [Standard d’icône d’application : Vitro (squircle Liquid Glass macOS)](docs/ICONS.md)
- [Parité IA](research/solid-glass-ai-parity.md) · [Effets](research/reactbits.md) · [Liquid Glass](research/liquid-glass.md)
- [Versions](https://github.com/jixoai/nsh-solid-glass/releases) · [Démo en direct](https://nsh-solid-glass.jixoai.com/)

## Attribution

MIT © 2026 jixoai — voir [LICENSE](LICENSE) et [NOTICE](NOTICE). Thème transcrit depuis [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT) ; composants IA tracés depuis l'upstream Solid Glass au commit épinglé ; effets inspirés de [ReactBits](https://www.reactbits.dev/) ; motifs IA inspirés de [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements) ; exécution [longbridge/nsh](https://github.com/longbridge/nsh) (Apache-2.0).
