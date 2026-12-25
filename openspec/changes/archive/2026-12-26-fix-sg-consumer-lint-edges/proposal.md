# Change: harden the consumer lint edges (type-only imports, namespace imports, re-exports)

Lint/docs-only change on top of `sg-v2.9.5`, closing the recorded consumer-lint
limits from the `sg-v1.7.0` post-release follow-ups: the `standard-select` rule
in `scripts/lint-solid-glass.mjs` only matched named `import { ... } from "nsh/base"`
statements, so a consumer could bypass it with `import * as Base from "nsh/base"`
(using `Base.Select`/`Base.Combobox`), `export { Select } from "nsh/base"`, or a
wildcard re-export; meanwhile it flagged type-only imports (`import type { Select }`,
`import { type Select }`) that are erased at compile time and harmless. Merged via PR #163 and released in `sg-v2.9.6`.

## Why

The consumer lint is how consuming apps keep the Solid Glass Select/Combobox
geometry (padding, caret, popup). `INTEGRATION.md` currently documents the gaps
as manual-review limits. Closing them in the script (with self-test cases) makes
the lint a real gate for consumers, matching the repo's quantified-gates rule.

## Measured current behaviour (`lintSource`)

- `import type { Select } from "nsh/base"` → currently 1 hit (false positive).
- `import { type Select } from "nsh/base"` → currently 1 hit (false positive).
- `import * as Base from "nsh/base"; const x = Base.Select;` → currently 0 hits (gap).
- `export { Select } from "nsh/base";` / `export { Combobox as Picker } from "nsh/base";` → 0 hits (gap).
- `export * from "nsh/base";` → 0 hits (re-exports the raw primitives; gap).

## What changes

- **`scripts/lint-solid-glass.mjs`:** `standard-select` rule extended:
  - type-only named imports (`import type { ... }`) and inline `type` specifiers
    are skipped (erased at compile time; not a runtime import of the base control);
  - namespace imports (`import * as NS from "nsh/base"`, `$`-leading namespace
    names included) are checked: a member access `NS.Select` / `NS.Combobox`
    in the code (comments stripped, string/template literal contents blanked)
    is flagged; a namespace import with no such member access stays clean;
  - named re-exports `export { Select } from "nsh/base"` (including `as` aliases
    and multiline forms) are flagged; type-only specifiers in a re-export are
    skipped; a wildcard `export * from "nsh/base"` is flagged because it
    re-exports the raw primitives;
  - an ignore comment (`// solid-glass-lint-ignore standard-select`) still opts
    out the whole file, comments are still stripped before scanning, and the
    self-test grows 7 → 28 with cases proving each edge (type-only clean, inline
    type clean, namespace member flagged, `$` namespace flagged, string literal
    mentioning `Base.Select` clean, namespace unused clean, named re-export
    flagged, aliased re-export flagged, type-only re-export clean, wildcard
    re-export flagged, ignore comment opts out) and the printed total updates.
- **Docs:** `INTEGRATION.md` consumer-lint paragraph updated (gaps closed; the
  remaining manual-review boundary documented: namespace aliases bound to the
  namespace object, destructuring from a namespace, re-exporting the whole
  namespace binding, computed access, non-null assertion, `require` and
  dynamic `import()`); `AGENTS.md` `lint-solid-glass` gate bullet names the new
  edges and the self-test count; a next-release migration note (frozen
  historical notes verbatim).
- **OpenSpec:** this change's proposal/spec/tasks.

No public `src/sg` API, theme, motion, runtime or version change.

## Limits

- Static source scan only (no module resolution). The manual-review boundary:
  a namespace alias bound to the namespace object (`const S = Base; S.Select`),
  destructuring from a namespace (`const { Select } = Base`), re-exporting the
  whole namespace binding (`export { Base }`, `export default Base`),
  computed member access (`Base["Select"]`), a non-null assertion
  (`Base!.Select`), `require("nsh/base")` and a dynamic `import("nsh/base")`.
- Known static-scan limit (pre-existing): a `//` inside a string on the same
  line before an import (e.g. a `"https://…"` URL) is read as a comment by the
  line comment stripper and can blind detection for that line.
