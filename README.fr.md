<div align="center">

# nsh-solid-glass

**Solid Glass — un thème shadcn/ui — reconstruit comme bibliothèque de composants NSH native.**

Une réponse vivante et de bout en bout à une question : un thème de verre CSS peut-il survivre hors d'un moteur de navigateur ?
**Oui.** Un thème, **244 composants publics répartis sur 30 modules**, **3 coques de fenêtre natives**, **22 pages en direct**, **113 entrées Preview interactives** — rendus par des vues natives AppKit / Win32 / GTK / UIKit / Android et WebAssembly. Pas de webview, pas de captures d'écran.

[Démo en direct](https://nsh-solid-glass.jixoai.com/) · [Téléchargements](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Contrat d'intégration](INTEGRATION.md) · [Thème JSON](theme/solid-glass.json) · [Licence](LICENSE)

**Langues**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · Français · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

**Exécution** NSH 0.10.1 (`b799cb0`) · **Version** sg-v1.8.1 · **Licence** MIT

</div>

## Captures d'écran

| Components Preview — clair | Components Preview — sombre |
| --- | --- |
| ![Components Preview, thème clair](docs/screenshots/preview-light.png) | ![Components Preview, thème sombre](docs/screenshots/preview-dark.png) |
| **NativeShell — clair** | **UnifiedShell — sombre** |
| ![Mise en page NativeShell, thème clair](docs/screenshots/native-shell-light.png) | ![Mise en page UnifiedShell, thème sombre](docs/screenshots/unified-shell-dark.png) |
| **AI Elements — clair** | **Forms — clair** |
| ![AI Elements, thème clair](docs/screenshots/ai-light.png) | ![Forms, thème clair](docs/screenshots/forms-light.png) |
| **Effects — sombre** | **Progressive Blur — sombre** |
| ![Effects, thème sombre](docs/screenshots/effects-dark.png) | ![Progressive Blur, thème sombre](docs/screenshots/progressive-blur-dark.png) |

Chaque image est un build en direct de ce dépôt. Rien sur aucune page n'est une maquette statique.

## En bref

| | |
| --- | --- |
| **Couche publique** | `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md` ; un unique barrel à `src/sg/index.ts` |
| **Kit de composants** | 244 composants publics dans 30 modules ; chaque export est couvert par le catalogue Preview en direct, `INTEGRATION.md` et les tests |
| **Démo en direct** | 22 pages ; **Components Preview** est l'accueil avec 113 entrées de catalogue, sélecteurs de variante/état, clair/sombre, en/zh-CN |
| **Coques** | `AppShell` (Glass Shell / Floating Canvas), `NativeShell`, `UnifiedShell` |
| **Plateformes** | macOS, Windows, Linux/GTK, iOS, Android, web ; GPUI et TUI comme cibles d'intégration documentées |
| **Vérification** | 315 tests dans 44 fichiers de test ; `nsh check`, `nsh build`, CI et portes de dépôt quantifiées |
| **Exécution et version** | nsh 0.10.1 (`b799cb0`), version `sg-v1.8.1` |

## Pourquoi ce projet existe

Solid Glass est un thème shadcn/ui dont l'apparence vient de quatre règles :

1. **La finition est sur le bord** — liseré, filet intérieur, bord extérieur, contact et ombre ; jamais un dégradé sur une face.
2. **Massif, pas aérien** — gris neutre ; le flou adoucit ce qui est derrière sans en aviver la couleur.
3. **La profondeur est l'épaisseur** — panneau < carte < popover ; plus une surface est épaisse, plus elle est opaque.
4. **Un seul état** — survolé, sélectionné et maintenu ouvert portent la même petite plaque de verre clair.

NSH dessine des vues natives avec un modèle de style de forme CSS. Tous les ingrédients porteurs existent : analyse JSON de tokens avec `oklch()`, alpha et `color-mix()` ; `boxShadow` multicouche avec liserés en inset ; `backdropFilter` avec flou progressif masqué ; `maskImage`, dégradés, filtres, transformations et transitions ; et `borderCurve: "continuous"` pour les coins en superellipse.

Ce qu'il fallait reconstruire, c'est la **couche de composants headless** : `nsh/base` possède le comportement et expose les parties, tandis que chaque couleur, rayon, surface et style d'état appartient à l'application. Ce dépôt est cette couche, publiée comme surface publique versionnée que d'autres applications NSH peuvent vendorer.

Deux limites honnêtes :

- **Repli par plateforme.** Linux/GTK et GPUI ne dessinent aucun flou d'arrière-plan, et GPUI abandonne `maskImage` ; la pile de flou progressif fournit un teint opaque explicite à cet endroit (`mode: "fallback"`). Android 12+ utilise le matériau système et approxime le rayon du flou.
- **Les API de coque Electron** (zone de notification, mise à jour automatique, IPC) constituent un chantier distinct, hors de cette démo de style.

## Ce qu'il contient

- **Système de matériaux** — `theme/solid-glass.json` transcrit depuis l'upstream `deeplethe/solid-glass` au commit indiqué dans `theme/solid-glass.lock.json` ; `src/sg/materials.ts` expose chaque recette de surface (`panel`, `popover`, `control`, `field`, `primary`, `ink`, `well`, `knob`, `selected`, `hovered`, `pressed`, `badge`, `toneInk`, …) et `corners(radius)`.
- **Système de mouvement** — `src/sg/motion.ts` contient les durées/courbes partagées `MOTION`, `motion()`, `concentric(outer, inset)`, `popupMotion()` et `blurReveal()`. Les changements de page utilisent les transitions d'élément partagé de nsh 0.10 plus un BlurIn/BlurOut de verre 14 pt / 14 px / 280 ms.
- **Kit Solid Glass complet** — actions, affichage, formulaires, navigation, superpositions, collections de données, barres d'outils, menus et parties de mise en page :
  - **Actions et affichage :** `Button`, `IconButton`, `Link`, `Toggle`, `ToggleGroup`, `Badge`, `Card`, `Avatar`/`AvatarGroup`, `Skeleton`, `Spinner`, `Alert`, `Empty`, `Table`, `Kbd`, `Separator`.
  - **Formulaires :** `Input`, `Textarea`, `Label`, `FormField`, `Select`, `Combobox`, `Calendar`, `DatePicker`, `TimeField`, `ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`, `EmojiPicker`, plus `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`Slider`/`Progress` normalisés.
  - **Navigation et superpositions :** `Tabs`, `Segmented`, `PanelTabs`, `Accordion`, `Collapsible`, `Breadcrumb`, `Pagination`, `ScrollArea`, `ResizablePanelGroup`, famille `Carousel`, famille `Toolbar`, `MenuBar`/`MenuButton`/`Submenu`, `AspectRatio`, `Drawer`, `Popover`, `Dialog`/`ConfirmDialog`, `DropdownMenu`, `ContextMenu`, `Sheet`, `HoverCard`, `Tooltip`, `Command`, `Toast`.
  - **Collections de données :** `DataTable`, `Tree`, `Scrollbar`, `TileGrid` — virtualisées là où le runtime le permet, thémées depuis les tokens, clavier et sélection intacts.
  - **AI Elements :** `Bubble`, `Message`, `MessageScroller`, `Attachment`, `InputGroup`, `CodeBlock`, `Trace`, `Marker`, `Reasoning`, `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`, `Sources`, `InlineCitation`, `Context`, `Confirmation`, `ModelSelector`, `Checkpoint`, `Suggestion`, `StackTrace`, `Subagent`, `Terminal`, `TestResults`, `FileTree`, `PromptInput`, `Chat`, plus les surfaces agent Solid Glass de l'upstream dans `solid-ai.tsx` (`Composer`, `StepGroup`, `DiffView`, `AskCard`, `ContextRing`, `StatusGlyph`, `TurnStatus`, `TaskNotice`, `Tag`, `AgentPanel`, `Questionnaire`).
  - **Effects :** `Aurora`, `Particles`, `BorderBeam`, `CountUp`, `BlurText`, `SpotlightCard` — implémentations natives Canvas/Shader/mouvement.
  - **Pièces de mouvement :** `NumberFlow`, `BlurReveal`, `FluidHighlight`, `MorphSwitch`.
  - **Contrôles Liquid Glass :** `LiquidButton`, `LiquidMenu` utilisent le `glassEffect` natif là où nsh l'expose (iOS 26+/macOS 27+/Android API 33+) et retombent sinon sur les contrôles Solid Glass.
- **Trois coques de fenêtre** sur un même contrat de navigation — voir [Couche publique / intégration](#couche-publique--intégration).
- **Interface de démo bilingue** — chaque chaîne visible vit dans `locales/*.en.yml` et `*.zh-CN.yml` via `nsh/i18n` ; `LanguageSwitcher` fait partie des deux coques. (`?lang=zh-CN` / `NSH_SG_LOCALE=zh-CN` choisit une locale au lancement.)
- **Icônes** — Lucide uniquement, générées depuis `lucide-static@1.61.0` épinglé vers `src/sg/lucide.ts` ; l'icône de l'application est dessinée par `GlassMark` depuis une URI de données SVG inline pour que les sous-modules hors racine d'application compilent proprement.

## Couche publique / intégration

La couche publique est `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md` ; `src/sg/index.ts` en est l'unique entrée. `src/pages/**`, `src/shell/**`, `src/preview/**` et `App.tsx` ne sont que la galerie de démo.

Épinglez-le comme sous-module git à un tag et importez un barrel local mince :

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.8.1
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.8.1"
```

Le contrat complet — choix de mise en page, surcharges de thème/marque, inventaire des composants, réserves plateforme/TUI, épingles et tranches de migration — est dans [INTEGRATION.md](INTEGRATION.md).

### Trois mises en page, un contrat de navigation

- **`AppShell`** — Glass Shell / Floating Canvas. `TitleBar` pleine largeur, un rail qui se replie en icônes ou en tiroir, un dock d'état avec rampe progressive, et une carte canvas flottante en option (`floatingCanvas`, `floatingPanels`, `contentMode="fullBleed"`, `topBar`).
- **`NativeShell`** — Native Vibrancy. Un chrome vibrancy unifié avec feux de circulation dans la bande de la barre latérale, barre latérale groupée de 192 pt avec compteurs, barre latérale repliable, actions de barre d'outils en pastille pleine, bande de navigation horizontale Windows, barre inférieure téléphone avec feuille More.
- **`UnifiedShell`** — Unified Toolbar. Pas de barre supérieure ; barre latérale pleine hauteur (déployée ou démontée — jamais un rail compact) à côté du contenu principal, les contrôles de fenêtre natifs flottant au-dessus du panneau qui possède le bord de la fenêtre.

Dans les deux mises en page à barre latérale gauche, la barre latérale/le rail est le matériau propre de la plateforme sur macOS/Windows/iOS, avec le teint de token et le flou en repli sur web/Linux/Android/terminal. Le `Scroll` de navigation commence au bord supérieur de la barre latérale sous un en-tête marque/recherche superposé, avec un padding de défilement assorti et une rampe supérieure progressive `sidebarBlur` qui couvre la zone d'en-tête (suivant la pratique Apple des bords de défilement). `sidebarBlur="auto"` ne monte les rampes masquées à trois couches que tant que la navigation déborde ; `"always"` / `"off"` sont des modes explicites.

### Coins continus et mouvement

- **Coins continus partout.** Chaque vue avec un rayon porte `borderCurve: "continuous"` dans son propre style (`...corners(r)` depuis `src/sg/materials.ts`) ou `corner-squircle` sur chaque classe `rounded`. Les rayons imbriqués sont concentriques via `concentric(outer, inset)`. `scripts/check-corners.mjs` l'impose sur tout `src/**` suivi.
- **Un seul vocabulaire de mouvement.** Les durées et courbes viennent de `MOTION` ; les littéraux de transition bruts sont confinés à `motion.ts` et `page-transition.tsx` ; les popups apparient les styles de début/fin natifs ; les changements de page passent par `PageStack` avec bornes partagées et BlurIn/BlurOut appariés. `scripts/check-motion.mjs` l'impose.

## Support des plateformes

Les plateformes cibles sont **toutes les plateformes NSH** : macOS, Windows, Linux/GTK, iOS, Android et web. GPUI et TUI sont des cibles d'intégration documentées, pas des paquets d'application. Le matériau est le même partout ; chaque backend dessine ce qu'il peut et le dit. Le détail par plateforme se trouve dans [`research/platform-matrix-0.10.md`](research/platform-matrix-0.10.md).

| Cible | Flou d'arrière-plan / matériau | Coins | Chrome de fenêtre et zones sûres | Statut |
| --- | --- | --- | --- | --- |
| **macOS 14+** | `backdropFilter` masqué au rayon exact ; matériau système `macos={{ backdrop }}` ; Liquid Glass via `glassEffect` | continus natifs | barre de titre masquée + `TitleBar` native ; espace feux de circulation via `titleBar()` | **mesuré** sur cet hôte |
| **Web (WASM)** | CSS `backdrop-filter` + `mask-image` ; au plus près du CSS source | continus là où Chromium prend en charge `corner-shape` | aucun chrome de fenêtre ; barre d'app + largeur de conteneur ; `titleBar()` renvoie 0 | **mesuré** sur cet hôte |
| **Windows 10 1809+ / 11** | filtres CSS y compris backdrop ; `windows={{ backdrop }}` exige une fenêtre transparente (définie dans `nsh.json`) ; coins circulaires du même rayon | circulaires | barre de titre masquée + `TitleBar` native ; boutons de légende à droite ; zones sûres 0 | documenté uniquement |
| **Linux GTK 4.14+** | **aucun flou d'arrière-plan** ; `maskImage` et coins continus dessinés ; rampe de repli opaque réactive | continus natifs | barre de titre masquée ; la disposition de décoration GTK place les boutons | documenté uniquement |
| **iOS 15+** | flou masqué au rayon exact ; matériau système `ios={{ backdropMaterial }}` ; Liquid Glass sur iOS 26+ | continus natifs | aucun chrome de fenêtre ; barre d'app + `safeAreaInsets().top` ; encoches/insets d'accueil | documenté uniquement |
| **Android 12+** | matériau système depuis l'API 31, rayon de flou approximé ; coins continus | continus natifs | barre d'app + insets des barres système et de l'encoche | documenté uniquement |
| **GPUI embed** | **aucun** ; `maskImage` et coins continus abandonnés | circulaires | l'hôte possède la fenêtre, le chrome et les menus | cible d'intégration |
| **TUI** | aucun ; cellules seulement | non dessinés | aucun chrome de fenêtre ; teint de repli opaque | cible d'intégration |

Vérifié sur cet hôte signifie que les captures et les commandes ont été exécutées ici : **macOS et web**. Windows, Linux, iOS et Android suivent les types et la documentation 0.10.1 installés et ne sont pas déclarés vérifiés.

## Lancer en local

Nécessite la CLI NSH (`nsh` 0.10.1 ou plus récent) et Xcode pour les builds natifs macOS.

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed: .nsh/out/NSH Solid Glass.app
```

Le paquet web est un site statique autonome (`index.html` plus des fichiers hachés par contenu et `assets/`). Le paquet macOS est signé ad hoc et non notarié ; si Gatekeeper refuse le premier lancement, clic droit → **Open**, ou exécutez :

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

Les paquets Windows et Linux doivent être construits sur ces hôtes (`nsh package --target windows` / `--target linux`) ; cet hôte macOS ne peut pas les construire en cross-build.

**Commutateurs de lancement réservés à la démo** (pas d'API publique) :
`NSH_SG_PAGE`, `NSH_SG_APPEARANCE`, `NSH_SG_SHELL=native|unified`, `NSH_SG_RAIL=compact`, `NSH_SG_MOBILE=1`, `NSH_SG_LOCALE=en|zh-CN` ;
équivalents web : `?page=`, `?appearance=`, `?shell=native|unified`, `?rail=compact`, `?mobile=1`, `?lang=en|zh-CN` ; liens profonds Preview : `?entry=Button&variant=primary&state=default&theme=dark`.

## Vérification et portes de qualité

Tout ce qui suit s'exécute en local et dans GitHub Actions à chaque push/PR :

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

Ce que les portes imposent, brièvement :

- **Neutralité** — aucun identifiant d'un produit antérieur ou d'un kit privé dans les chemins ou les textes suivis.
- **Coins** — courbe continue sur chaque rayon ; rayons imbriqués concentriques ; aucune arithmétique brute dans `corners(...)`.
- **Icônes** — icônes d'application 1024 RGBA avec inset macOS 824/1024 ; SVG de marque inline identique octet pour octet à `assets/icon.svg` ; aucun import d'asset fichier dans `src/sg/**` ; la table Lucide correspond au 1.61.0 épinglé.
- **Mouvement** — aucun littéral brut de durée/propriété/timing de transition hors de `motion.ts`/`page-transition.tsx` ; câblage `PageStack` dans les deux mises en page.
- **i18n** — parité des clés et placeholders en/zh-CN ; aucun texte JSX visible nu dans pages/preview/shell.
- **Couverture du kit** — chaque export public figure dans le catalogue Preview, `INTEGRATION.md` et au moins un test.
- **Parité AI** — les rayons, paddings, espacements, tailles de type et exports AI de Solid Glass amont restent épinglés à 110 sondes.
- **Contraste** — les encres sémantiques de ton, de marque et de running passent WCAG AA (texte 4.5:1, marques 3:1) en clair/sombre sur background, card et panel.
- **Version** — `src/sg/version.ts`, `nsh.json` et les deux coques concordent (`sg-v1.8.1`).
- **Contrats du kit** — découpage/transformation de la progression, placement réactif des toasts, centrage de Dialog, mouvement natif de Sheet, lignes de menu, caret de Select, dégradé conique de BorderBeam, boucles rAF de BlurText/SpotlightCard, padding symétrique de FluidHighlight, en-tête DataTable thémé.
- **Lint consommateur** — `lint-solid-glass.mjs --root <app>` signale les imports bruts de `Select`/`Combobox` de `nsh/base` dans les fichiers UI consommateurs au profit de la couche Solid Glass.
- **Épingle amont** — `theme/solid-glass.json` correspond au hash CSS amont épinglé et aux nombres de tokens.

## Cartographie du dépôt

| Chemin | Ce que c'est |
| --- | --- |
| `theme/solid-glass.json`, `theme/solid-glass.lock.json` | Tokens Solid Glass amont + épingle de hash et notes de réconciliation |
| `src/sg/**` | **Couche publique** : matériaux, mouvement, kit, AI elements, effects, icônes, mises en page, flou progressif, transition de page, version |
| `src/sg/index.ts` | L'unique barrel public |
| `src/preview/**` | Manifeste Components Preview (113 entrées), renderers, specs et panneau |
| `src/pages/**`, `src/shell/**`, `App.tsx` | Galerie de démo et enveloppes de fenêtre (hors de la version publique) |
| `locales/**` | Textes de démo bilingues (`en`, `zh-CN`) via `nsh/i18n` |
| `scripts/**` | Portes quantifiées, générateurs d'icônes/Lucide, scripts de capture et de publication Pages |
| `research/**` | Matrice plateformes, matrice de parité AI, recherche ReactBits/Liquid Glass et sondes archivées |
| `openspec/**` | Propositions de changement, specs et archives de tâches |
| `docs/screenshots/**` | Captures d'écran actuelles du README, prises sur un build en direct |
| `INTEGRATION.md` | Contrat consommateur : mises en page, thème, surcharges de marque, inventaire, épingles, notes de migration |
| `AGENTS.md` | Contraintes du dépôt et porte de build |

## Publication (mainteneurs)

GitHub Pages sert la branche `gh-pages` à l'adresse `nsh-solid-glass.jixoai.com`. `scripts/publish-pages.sh` reconstruit le paquet web et met à jour cette branche dans un worktree temporaire sans toucher votre branche extraite :

```sh
scripts/publish-pages.sh --dry-run   # build, stage, verify; no commit or push
scripts/publish-pages.sh --no-push   # build and commit locally
scripts/publish-pages.sh             # build, commit and push origin gh-pages
```

GitHub Releases contient `nsh-solid-glass-web.zip` (site statique à sa racine), `nsh-solid-glass-macos-arm64.zip` (application signée ad hoc) et `SHA256SUMS.txt`, construits depuis le commit étiqueté.

## Épingles du runtime et de l'amont

- **Runtime NSH :** épinglé à **0.10.1 (`b799cb0`)**, la version publiée. `nsh check`, `nsh test` et `nsh build` s'exécutent contre elle ; `scripts/check-nsh-release.mjs` signale les versions plus récentes afin de retester l'épingle avant de bouger. Le fichier de types `nsh/base` 0.10.1 déclare 85 exports de composants (80 composants JSX const, 4 composants JSX fonction et le module `AlertDialog`).
- **Thème Solid Glass :** transcrit depuis [`deeplethe/solid-glass`](https://github.com/deeplethe/solid-glass) au commit indiqué dans `theme/solid-glass.lock.json` (blob SHA, SHA-256, octets/lignes, licence et omissions consignés). `src/sg/materials.ts` ne code jamais en dur de valeurs hex ; les couleurs viennent de `token()`.
- **Mettre à jour l'épingle du thème :** exécutez `node scripts/check-upstream-pin.mjs --check` → inspectez la dérive des tokens → `--update <commit-or-branch>` → réconciliez `theme/solid-glass.json` à la main (résolvez `var()`, suivez les notes d'arrondi/omission du lock) → exécutez toute la porte de build → committez lock + thème ensemble.

## Attribution

- **Licence du dépôt :** MIT, Copyright (c) 2026 jixoai — voir [LICENSE](LICENSE) et [NOTICE](NOTICE).
- **Thème Solid Glass :** [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT). Tokens transcrits ; aucun CSS n'est distribué ni importé.
- **Composants agent/AI Solid Glass :** tracés depuis les propres composants agent MIT de Solid Glass amont au commit épinglé ; reconstruits comme TSX nsh original dans `src/sg/kit/ai.tsx` et `solid-ai.tsx`, aucun code source amont copié. Matrice de parité : [`research/solid-glass-ai-parity.md`](research/solid-glass-ai-parity.md).
- **AI Elements :** inspiration de motifs et de nommage depuis [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements) ; chaque composant est une implémentation TSX Solid Glass/nsh indépendante.
- **Effects :** inspirés par [ReactBits](https://www.reactbits.dev/) (MIT + Commons Clause v1.0) ; réimplémentés nativement avec Canvas, Shader et mouvement — aucun code copié, aucune dépendance React/Motion/GSAP/Three. Matrice : [`research/reactbits.md`](research/reactbits.md).
- **Contrôles Liquid Glass :** vocabulaire de design étudié depuis Liquid Glass UI (MIT) et Glass-HQ (MIT) ; TSX nsh indépendant sur l'API native `glassEffect`. Notes : [`research/liquid-glass.md`](research/liquid-glass.md).
- **SmoothUI :** idées de timing de mouvement (ease-out quint, plage 200–300 ms, focus par flou) référencées dans `src/sg/motion.ts`.
- **NSH :** [longbridge/nsh](https://github.com/longbridge/nsh), Apache-2.0. La table d'icônes Lucide est générée depuis `lucide-static` épinglé (ISC) par le script propre à ce dépôt.
