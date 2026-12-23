# Gradient text and nsh 0.11.0 spec

## Requirement: runtime pin and platform truth
- **WHEN** the app builds and tests
- **THEN** it runs on nsh 0.11.0 (`02c8f4f`, the `v0.11.0` tag), and every runtime-pin reference names
  that version (README ×12, AGENTS, INTEGRATION, locales, shell chips, CI, `check-nsh-release.mjs`,
  platform facts, research notes); frozen migration notes keep their historical pins.
- **WHEN** the platform matrix describes gradient text
- **THEN** it states `backgroundClip: "text"` clips every layer to the glyphs on Apple/Android/Linux,
  fills only the top gradient layer on Windows, draws the first visible stop with no box on GPUI, and
  gives each character the gradient colour at its place in a TUI; macOS, Windows 11 and web are measured
  runs, the rest documented.
- **WHEN** 0.11 adds style keys or base components
- **THEN** the docs record `backgroundClip`, `clipPath`, `fontVariationSettings` and `ShortcutInput`, and
  the parity/coverage gates stay green.

## Requirement: `GradientText` public component
- **WHEN** a caller renders `<GradientText label="…" />` (or children)
- **THEN** a real `Text` is rendered with `color: "transparent"`, a `linear-gradient(${angle}deg, …)` built
  from theme tokens, and `backgroundClip: "text"`; the words remain in the accessibility tree and in
  `app.texts()`.
- **WHEN** `tone` is `brand` (default), `signal`, `foreground` or `shimmer`
- **THEN** the stops are, respectively, `toneInk("brand") → toneInk("signal")`,
  `toneInk("signal") → toneInk("brand")`, `foreground → muted-foreground`, and upstream's
  `muted-foreground 35% → foreground 50% → muted-foreground 65%`; `angle` defaults to 90 (100 for
  `shimmer`) and can be overridden.
- **WHEN** `stops` is given (at least two `token()` colours)
- **THEN** it overrides the tone preset; no literal hex is introduced by the kit.
- **WHEN** the pure `gradientTextStyle()` is called
- **THEN** it returns `backgroundClip: "text"`, `color: "transparent"` and a token-derived
  `backgroundImage`, without mounting anything.
- **WHEN** every gradient stop is measured as text
- **THEN** it clears WCAG AA (4.5:1) on background, card and panel in light and dark
  (`scripts/check-contrast.mjs`); raw brand/signal stops are rejected by the gate.

## Requirement: AI element wiring
- **WHEN** `TurnStatus` shows its label
- **THEN** the label is `GradientText tone="shimmer"` at 12.5/18, one line, `flexShrink: 1`, `minWidth: 0`,
  with `role="status"`/accessibility and the elapsed/token readout unchanged.
- **WHEN** `Reasoning` is streaming
- **THEN** the summary uses the shimmer gradient at 12.5/18; when it is not streaming the summary is
  `muted-foreground` again.
- **WHEN** the shimmer sweep cannot be expressed
- **THEN** the static gradient is shipped and the limitation (no `backgroundPosition`/`backgroundSize`,
  no custom keyframes, `backgroundImage` not transitionable, `maskImage` masks glyphs) is recorded in
  `research/solid-glass-ai-parity.md`, this spec and the platform matrix — no fake animation.

## Requirement: Preview, tests and gates
- **WHEN** the Components Preview opens
- **THEN** a `display` entry `GradientText` renders a live specimen for variants `brand`/`signal`/
  `foreground`/`shimmer`, with en/zh-CN copy under identical key trees.
- **WHEN** the test suite runs
- **THEN** a live test proves the text renders, the resolved span ink is transparent, a tone switch keeps
  it so, and the recipe returns `backgroundClip: "text"` with the shimmer stops; `check-ai-parity.mjs`
  pins the two AI summaries' size and gradient wiring (112 probes).
- **WHEN** the contract/coverage gates run
- **THEN** the helper and AI wiring are pinned (174 kit-contract self-checks), `gradientTextStyle` is
  allowlisted, and the catalog/INTEGRATION/test coverage is 271/271 components in 35 modules.
