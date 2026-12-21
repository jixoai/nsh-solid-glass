# Tasks: fix-sg-i18n-scanner-edges

- [x] Share the regex-literal skip between `scanRangeForEvents` and `scanJsBrace` (shared `skipRegexLiteral()`, also used by `stripComments` so quote-bearing regexes like `/'/g` cannot misalign the file).
- [x] Skip string operands of comparison operators (`<`, `>`, `<=`, `>=`, `===`, `!==`, `==`, `!=`) in `literalsInExpression`, keeping arrow bodies (`=>`) and array/call strings reported.
- [x] Fix dedupe to key on source offset + message instead of line + message, so distinct same-line siblings report twice while overlapping scan paths still report once.
- [x] Add self-tests for all three; run i18n gate, self-test, all other gates, `nsh check`, `nsh test .`, `nsh build`; commit.

## Review follow-up

- [x] Fix `skipRegexLiteral` operand-end heuristics: TypeScript non-null `!`, postfix `++`/`--` and `{}` before `/` are division (not a regex opener); a regex may start with `/>` (`/>/g`); `else`/`do`/`default` precede a regex. Self-tests 114.

## Final review follow-up

- [x] Unary `!` after keywords (`return`/`else`/`case`/`await`/`do`/`default`/`throw`) and spaced postfix `i ++ / 2` keep regex/division correct; self-tests 114.
