# i18n scanner and page transition spec

## Requirement: i18n scanner covers expression children and mixed text
- **WHEN** app-facing source renders bare copy in `<Text>{"Install now"}</Text>`, consecutive expression children (`{count}{" files"}`), a ternary/template object value (including comparison conditions, arrow callbacks and multiline ternaries), `name`/`content`, copy in JSX passed through any prop slot or handler body, non-JSX branches beside JSX elements, or mixed JSX text including parentheses and trailing `?`
- **THEN** `check-i18n.mjs` reports it with file:line, and `--self-test` proves each shape fails while the translated/allowlisted form passes.

## Requirement: Outgoing page clone contract
- **WHEN** `PageStack` transitions with `renderPage`
- **THEN** the leaving clone's state/scroll behaviour is either preserved or documented exactly on `PageStackProps`/INTEGRATION, and a test pins the observable behaviour (clone appears, leaves after `PAGE_EXIT_MS`, live page is authoritative).

## Requirement: Reduced-motion settle proof
- **WHEN** reduced motion is active (at open, or mid-transition)
- **THEN** no outgoing clone/entering blur remains and a test (runtime or unit) proves the settle path.
