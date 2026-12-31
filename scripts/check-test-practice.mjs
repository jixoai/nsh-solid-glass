#!/usr/bin/env node
/**
 * Test practice gate: one app per test (upstream longbridge/nsh#9240).
 *
 * Under `nsh test` every `open()` in a test starts an app that the runner
 * closes only when the test that opened it ends (`Session::close_apps_since`
 * in `crates/nsh-testing/src/run.rs`). Under `--target` each `open()` also
 * starts its own dev server and host process, so a test with many opens keeps
 * many hosts alive at once (longbridge/nsh#9240: 139 opens peaked at ~8.3 GB
 * under `--target tui`, and four concurrent runs panicked macOS). The
 * maintainer's answer is to declare each page/scenario as its own `test(...)`:
 * the runner closes a test's apps before the next test starts, a failure names
 * its page, and the other pages still run. `beforeAll`-opened apps stay open
 * for the whole block (no `app.close()` exists).
 *
 * Rules:
 *   (a) every `test(...)`/`it(...)`/`test.skip`/`test.only` callback opens at
 *       most one app: more than one `open(` call in a test fails;
 *   (b) `open(` may not appear inside a loop (`for`, `for await`, `while`,
 *       `do`, `.forEach(`, `.map(`, `.reduce(`) unless the loop only
 *       *declares* `test(...)` cases, each of which may open once
 *       (`for (const page of pages) { test(\`page ${page}\`, async () => {
 *       await open(...) }); }` is the recommended shape);
 *   (c) `beforeAll`/`afterAll` callbacks may not call `open(` — those apps
 *       stay alive until the whole block ends;
 *   (d) `beforeEach`/`afterEach` may call `open(` once (one app per test), not
 *       more.
 *
 * Aliases: a simple binding of `test`/`it` is followed. A `const`/`let`/`var`
 * binding whose initializer is a direct marker (`const t = test;`,
 * `const skip = test.skip;`), a `?:` ternary chain
 * (`const pixelTest = target.idiom === "terminal" ? test.skip : test;`), a
 * logical fallback ending in a marker (`const t = cond && test.skip || test;`),
 * a multi-declarator (`const n = 1, pixelTest = test;`, `let n: number,
 * pixelTest = test;`), a type-annotated binding (`const pixelTest: typeof test
 * = cond ? test.skip : test;`) or a named import alias from `nsh/test`
 * (`import { test as t, it as i } from "nsh/test"`) binds the name as a test
 * alias in its scope. A call through a resolved test alias (`pixelTest(`,
 * `pixelTest.skip(`, `pixelTest.only(`, `pixelTest.todo(`) is a test call for
 * rules (a)-(d). `describe` bindings (`const d = describe`, `const nativeSuite
 * = cond ? describe : describe.skip`) need no alias: a describe block is not a
 * test callback, literal `test(...)` calls inside it are scanned as usual, and
 * an `open(` directly in a describe body is not flagged (existing boundary). A
 * member such as `obj.test` or `const foo = obj.test` is not a marker and is
 * not an alias.
 *
 * The scanner is token-based: comments and string/template literals are
 * skipped, so prose such as `open(` in a comment or a test name does not
 * count, and regex literals are skipped (a regex such as `/open\(/` cannot
 * look like a call). Plain identifier tokens are matched, so a member call
 * (`foo.open(`) is not the `open` import. Boundaries (also recorded in
 * `research/testing-practice.md` §Boundaries and `INTEGRATION.md`): the scan
 * is syntactic within a file —
 *   - aliases are followed only in the simple forms above; a reassigned
 *     binding (`let t = test; t = other;`), a namespace import
 *     (`import * as T from "nsh/test"; T.test(...)`), a namespace member call
 *     (`T.test(`), a computed member (`obj["test"]`), a helper function that
 *     calls `test(`, an alias bound through a call (`const t = wrap(test)`), a
 *     non-`skip`/`only`/`todo` test member (`const e = test.each;`) and a
 *     binding whose value is an arrow/function are not followed;
 *   - bindings are scoped, not file-wide: a nested binding of the same name
 *     (a nested `const`/`let`/`var`/destructuring, a function/arrow parameter
 *     incl. `...rest`, `t?: T` and defaults, a `function` declaration name, a
 *     `catch` parameter, or a reassignment in the same block) shadows an
 *     outer alias only inside its own block/function body (sibling scopes and
 *     the enclosing scope never shadow each other; two same-name aliases are
 *     both followed); `var` hoisting and use-before-declaration are not
 *     modelled (a binding counts from its declaration line on);
 *   - an app opened only through a module-level helper that itself calls
 *     `open(` is invisible to the gate (the helper's call site looks like one
 *     `open(` per test);
 *   - code inside a template literal's `${...}` interpolation is part of one
 *     `template` token and is not scanned;
 *   - loop ranges cover `for`, `for await`, `while`, `do`, `.forEach(`, `.map(`
 *     and `.reduce(`; a `.filter(`/`.find(` callback that calls `open(` is not
 *     treated as a loop — it is counted by `[multi-open]` only as one syntactic
 *     `open(` inside the enclosing test, so a lone `items.filter(p => open(...))`
 *     is not flagged;
 *   - a `test` declared inside another `test` or a hook (which nsh rejects at
 *     runtime) is a nested test call: the outer test's range also includes the
 *     inner test's `open(`; plain `describe` nesting is legal and scanned
 *     normally;
 *   - a module-scope `open(` outside a loop is not flagged (only loop, block
 *     and hook opens are rules); a `for` loop with an `open(` in a nested
 *     function declared inside the loop body still counts as a loop open;
 *   - `beforeEach` may call `open(` once, but the rule cannot prove each test
 *     receives a fresh app (a test that opens another app is a `[multi-open]`
 *     only if the second `open(` is syntactically inside that test);
 *   - `--target` is not measured locally (the #9240 measurements are
 *     upstream's; the suite runs headless here).
 *
 * Consumer projects (a git submodule or vendored copy of the Solid Glass
 * public layer) can run the same gate on their own tests with `--root`:
 *
 *   node scripts/check-test-practice.mjs                    # scan tracked *.test.ts(x) of this repo
 *   node scripts/check-test-practice.mjs --root <consumer-root>
 *   node scripts/check-test-practice.mjs --root .           # a consumer root (walks the working tree)
 *   node scripts/check-test-practice.mjs --self-test        # prove each rule fires
 *
 * In `--root` mode (`lint-solid-glass.mjs --root` shape) the gate walks the
 * consumer root for `*.test.ts`/`*.test.tsx`, skipping `node_modules`,
 * `.git`, `.worktrees`, `.nsh`, `dist`, `build`, `target`, `coverage`, `.next`
 * and `out`, and auto-skips any directory that is a copy of the sg public
 * layer (a directory holding `src/sg/version.ts` at its top level, such as
 * `third_party/nsh-solid-glass` or `vendor/nsh-solid-glass`): pinned copies
 * there are not the consumer's own code and are not refactored by it.
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository / missing root.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SKIP_DIRS = new Set(["node_modules", ".git", ".worktrees", ".nsh", "dist", "build", "target", "coverage", ".next", "out"]);

// ---- token scanner (same strategy as scripts/check-lazy-loading.mjs) ----
// Comments are dropped, string/template literal contents become single
// `string`/`template` tokens, regex literals become `regex` tokens, and code
// is `word`/`number`/`punct` tokens. Template literals with an interpolation
// are one `template` token (`dynamic: true`); their interior is not scanned.

function skipRegexLiteral(code, i) {
  if (code[i] !== "/") return -1;
  const next = code[i + 1];
  if (next === "/" || next === "*") return -1;
  if (i > 0 && code[i - 1] === "<") return -1;
  const KEYWORDS = /^(?:return|yield|await|case|throw|typeof|void|in|of|instanceof|new|delete|else|do|default)$/;
  const prevIndex = (pos) => {
    let p = pos - 1;
    while (p >= 0 && /\s/.test(code[p])) p -= 1;
    return p;
  };
  const wordAt = (q) => {
    const w = /([A-Za-z_$][\w$]*)$/.exec(code.slice(Math.max(0, q - 20), q + 1))?.[1] ?? "";
    const before = q - w.length;
    return { word: w, member: before >= 0 && /[.$\w]/.test(code[before]) };
  };
  const operandEnd = (pos) => {
    if (pos < 0) return false;
    const c = code[pos];
    if (c === "}" || c === ")" || c === "]" || c === '"' || c === "'" || c === "`") return true;
    if (c === "!") return true;
    if ((c === "+" || c === "-") && code[prevIndex(pos)] === c && operandEnd(prevIndex(prevIndex(pos)))) return true;
    if (/[\w$]/.test(c)) {
      const { word, member } = wordAt(pos);
      if (word && KEYWORDS.test(word) && !member) return false;
      return true;
    }
    return false;
  };
  /** Whether `end` is the `)` closing an `if`/`while`/`for`/`with` header: a
   * statement (`if (ready) /re/.test(s)`) can start there, so the slash is a
   * regex literal rather than division. Other closing operands (`(a) / 2`)
   * stay division. */
  const closesControlParen = (end) => {
    let depth = 0;
    let p = end;
    for (; p >= 0; p -= 1) {
      const c = code[p];
      if (c === ")") depth += 1;
      else if (c === "(") {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    if (p <= 0) return false;
    const b = prevIndex(p);
    if (b < 0) return false;
    const w = /([A-Za-z_$][\w$]*)$/.exec(code.slice(0, b + 1))?.[1] ?? "";
    if (!w) return false;
    const before = b - w.length;
    if (before >= 0 && /[.$\w]/.test(code[before])) return false;
    return w === "if" || w === "while" || w === "for" || w === "with";
  };
  const q = prevIndex(i);
  if (q >= 0) {
    const prev = code[q];
    if (prev === "!") {
      const p = prevIndex(q);
      if (operandEnd(p) && !(p >= 0 && code[p] === "!" && !operandEnd(prevIndex(p)))) return -1;
    } else if (prev === ")") {
      if (!closesControlParen(q)) return -1;
    } else if (prev === "]" || prev === "}" || prev === '"' || prev === "'" || prev === "`") {
      return -1;
    } else if (prev === "+" || prev === "-") {
      const before = prevIndex(q);
      if (before >= 0 && code[before] === prev && operandEnd(prevIndex(before))) return -1;
    } else if (/[\w$]/.test(prev)) {
      const { word, member } = wordAt(q);
      if (!word || !KEYWORDS.test(word) || member) return -1;
    }
  }
  let k = i + 1;
  let inClass = false;
  while (k < code.length) {
    const c = code[k];
    if (c === "\\") {
      k += 2;
      continue;
    }
    if (c === "[") inClass = true;
    else if (c === "]") inClass = false;
    else if (c === "/" && !inClass) {
      k += 1;
      while (k < code.length && /[a-z]/i.test(code[k])) k += 1;
      return k;
    } else if (c === "\n") return -1;
    k += 1;
  }
  return -1;
}

function codeTokens(text) {
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i += 1;
      continue;
    }
    if (c === "/" && text[i + 1] === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    if (c === "/") {
      const k = skipRegexLiteral(text, i);
      if (k > i) {
        tokens.push({ type: "regex", value: text.slice(i, k), start: i, end: k });
        i = k;
        continue;
      }
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      let value = "";
      while (j < text.length) {
        if (text[j] === "\\") {
          value += text[j + 1] ?? "";
          j += 2;
          continue;
        }
        if (text[j] === c || text[j] === "\n") break;
        value += text[j];
        j += 1;
      }
      const start = i;
      const end = j < text.length && text[j] === c ? j + 1 : j;
      tokens.push({ type: "string", value, start, end });
      i = end;
      continue;
    }
    if (c === "`") {
      const start = i;
      let j = i + 1;
      let value = "";
      let dynamic = false;
      let depth = 0;
      while (j < text.length) {
        const ch = text[j];
        if (depth === 0) {
          if (ch === "\\") {
            value += text[j + 1] ?? "";
            j += 2;
            continue;
          }
          if (ch === "`") {
            j += 1;
            break;
          }
          if (ch === "$" && text[j + 1] === "{") {
            dynamic = true;
            depth = 1;
            j += 2;
            continue;
          }
          value += ch;
          j += 1;
          continue;
        }
        if (ch === "{") {
          depth += 1;
          j += 1;
          continue;
        }
        if (ch === "}") {
          depth -= 1;
          j += 1;
          continue;
        }
        if (ch === "\\") {
          j += 2;
          continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") {
          const q = ch;
          j += 1;
          while (j < text.length) {
            if (text[j] === "\\") {
              j += 2;
              continue;
            }
            if (text[j] === q) {
              j += 1;
              break;
            }
            j += 1;
          }
          continue;
        }
        if (ch === "/" && text[j + 1] === "/") {
          while (j < text.length && text[j] !== "\n") j += 1;
          continue;
        }
        if (ch === "/" && text[j + 1] === "*") {
          j += 2;
          while (j < text.length && !(text[j] === "*" && text[j + 1] === "/")) j += 1;
          j += 2;
          continue;
        }
        j += 1;
      }
      tokens.push({ type: "template", value, dynamic, start, end: j });
      i = j;
      continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i + 1;
      while (j < text.length && /[\w$]/.test(text[j])) j += 1;
      tokens.push({ type: "word", value: text.slice(i, j), start: i, end: j });
      i = j;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i + 1;
      while (j < text.length && /[\w.]/.test(text[j])) j += 1;
      tokens.push({ type: "number", value: text.slice(i, j), start: i, end: j });
      i = j;
      continue;
    }
    if (/\s/.test(c)) {
      i += 1;
      continue;
    }
    tokens.push({ type: "punct", value: c, start: i, end: i + 1 });
    i += 1;
  }
  // Attach a 1-based line number to each token (the line its start sits on)
  // so the alias scanner can detect newline statement boundaries (ASI) without
  // keeping the source around: a token on a later line than the previous one
  // starts a new statement when the previous token ends an expression.
  let line = 1;
  let cursor = 0;
  for (const token of tokens) {
    for (let k = cursor; k < token.start; k += 1) if (text[k] === "\n") line += 1;
    token.line = line;
    const end = token.end ?? token.start;
    for (let k = token.start; k < end; k += 1) if (text[k] === "\n") line += 1;
    token.endLine = line;
    cursor = end;
  }
  return tokens;
}

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) if (text[i] === "\n") line += 1;
  return line;
}

const isPunct = (token, value) => Boolean(token) && token.type === "punct" && token.value === value;
const isWord = (token, value) => Boolean(token) && token.type === "word" && (!value || token.value === value);

/** Index of the bracket closing the opener at `openIndex` (`(`, `{`, `[`), or
 * -1. Only same-kind brackets are counted; strings, templates and regexes are
 * single tokens so their contents cannot unbalance the count. */
function matching(tokens, openIndex) {
  const open = tokens[openIndex];
  if (!open || open.type !== "punct") return -1;
  const close = open.value === "(" ? ")" : open.value === "{" ? "}" : open.value === "[" ? "]" : null;
  if (!close) return -1;
  let depth = 0;
  for (let j = openIndex; j < tokens.length; j += 1) {
    const t = tokens[j];
    if (t.type !== "punct") continue;
    if (t.value === open.value) depth += 1;
    else if (t.value === close) {
      depth -= 1;
      if (depth === 0) return j;
    }
  }
  return -1;
}

/** End index (inclusive) of the statement starting at `start`: a balanced block
 * when it starts with `{`, else up to the first `;` or enclosing `}` at bracket
 * depth 0. */
function statementEnd(tokens, start) {
  if (start >= tokens.length) return tokens.length - 1;
  if (isPunct(tokens[start], "{")) {
    const close = matching(tokens, start);
    return close < 0 ? tokens.length - 1 : close;
  }
  let depth = 0;
  for (let j = start; j < tokens.length; j += 1) {
    const t = tokens[j];
    if (t.type === "punct") {
      if (t.value === "(" || t.value === "{" || t.value === "[") depth += 1;
      else if (t.value === ")" || t.value === "}" || t.value === "]") {
        if (depth === 0) return j - 1;
        depth -= 1;
      } else if (t.value === ";" && depth === 0) return j;
    }
  }
  return tokens.length - 1;
}

/** A call's open-paren index for the word plus optional modifiers at `i`
 * (`test(`, `test.skip(`, `it(`, `beforeAll(`); -1 when the word is a member or
 * not a call. */
function callOpenAt(tokens, i, modifiers = []) {
  if (tokens[i].type !== "word") return -1;
  if (i > 0 && isPunct(tokens[i - 1], ".")) return -1;
  let j = i + 1;
  if (isPunct(tokens[j], ".") && isWord(tokens[j + 1]) && modifiers.includes(tokens[j + 1].value)) j += 2;
  return isPunct(tokens[j], "(") ? j : -1;
}

/** Indices of `open(` calls in `[from, to]`: plain identifier `open` (not a
 * member call and not a `function open` declaration) followed by `(`. */
function openCalls(tokens, from = 0, to = tokens.length - 1) {
  const hits = [];
  for (let i = Math.max(0, from); i <= to; i += 1) {
    const token = tokens[i];
    if (!isWord(token, "open")) continue;
    if (!isPunct(tokens[i + 1], "(")) continue;
    if (i > 0 && isPunct(tokens[i - 1], ".")) continue;
    if (i > 0 && isWord(tokens[i - 1], "function")) continue;
    hits.push(i);
  }
  return hits;
}

/** `test`/`it`/`describe` markers in an alias RHS that sit in a direct branch
 * position: not a member (`obj.test`), not the callee of a call
 * (`test(...)`, `test.skip(...)`, `test.bind(...)`) and not inside call/array/
 * object brackets (`wrap(test)`, `[test]`, `{ test }`). Grouping parentheses
 * around a branch (`cond ? (test.skip) : test`) stay markers. The member chain
 * must be a known test modifier (`skip`/`only`/`todo`, the ones `callOpenAt`
 * handles; nsh 0.11.1 has no `.each`/`.concurrent`); `obj.test`, `test.each`
 * and computed members (`test["skip"]`) are not markers. */
function aliasMarkers(tokens, from, to) {
  const markers = [];
  const stack = [];
  for (let k = from; k <= to; k += 1) {
    const token = tokens[k];
    if (token.type === "punct") {
      if (token.value === "(" || token.value === "[" || token.value === "{") {
        let call = false;
        if (token.value === "(") {
          const prev = k > from ? tokens[k - 1] : null;
          const unary = prev && prev.type === "word" && ["return", "typeof", "void", "await", "new", "in", "of", "case"].includes(prev.value);
          call = Boolean(prev) && !unary && (prev.type !== "punct" || prev.value === ")" || prev.value === "]" || prev.value === "}");
        }
        stack.push({ open: token.value, call });
        continue;
      }
      if (token.value === ")" || token.value === "]" || token.value === "}") {
        stack.pop();
        continue;
      }
      continue;
    }
    if (token.type !== "word") continue;
    if (token.value !== "test" && token.value !== "it" && token.value !== "describe") continue;
    if (k > from && isPunct(tokens[k - 1], ".")) continue;
    // A call or member call: `test(`, `test.skip(` — not a value. Only the
    // modifiers `callOpenAt` handles (`skip`/`only`/`todo`; nsh 0.11.1 has no
    // `.each`/`.concurrent`) are followed; `test.each`, `test["skip"]` and
    // `uk.test` are not markers.
    let j = k + 1;
    let memberOk = true;
    while (isPunct(tokens[j], ".")) {
      if (isWord(tokens[j + 1]) && ["skip", "only", "todo"].includes(tokens[j + 1].value)) j += 2;
      else {
        memberOk = false;
        break;
      }
    }
    if (isPunct(tokens[j], "[")) memberOk = false;
    if (isPunct(tokens[j], "(") || (tokens[j] && tokens[j].type === "template")) continue;
    if (!memberOk) continue;
    if (stack.some((entry) => entry.call || entry.open !== "(")) continue;
    markers.push({ index: k, value: token.value });
  }
  return markers;
}

/** Named import aliases of `test`/`it` from `"nsh/test"`
 * (`import { test as t, it as i } from "nsh/test"`). Type-only specifiers
 * (`type test as t`) are skipped; namespace imports (`import * as T from
 * "nsh/test"`) stay unfollowed. Returns `{ name, index }` pairs (the token
 * index of the bound name `t`) so the caller registers them in the root scope. */
function collectImportAliases(tokens) {
  const imported = [];
  for (let i = 0; i < tokens.length; i += 1) {
    if (!isWord(tokens[i], "import")) continue;
    if (i > 0 && isPunct(tokens[i - 1], ".")) continue;
    if (!isPunct(tokens[i + 1], "{")) continue;
    const close = matching(tokens, i + 1);
    if (close < 0) continue;
    if (!isWord(tokens[close + 1], "from")) continue;
    const src = tokens[close + 2];
    if (!src || src.type !== "string" || src.value !== "nsh/test") continue;
    let k = i + 2;
    while (k < close) {
      let end = k;
      let depth = 0;
      for (; end < close; end += 1) {
        const token = tokens[end];
        if (token.type !== "punct") continue;
        if (token.value === "{" || token.value === "(" || token.value === "[") depth += 1;
        else if (token.value === "}" || token.value === ")" || token.value === "]") depth -= 1;
        else if (token.value === "," && depth === 0) break;
      }
      const entry = tokens.slice(k, end);
      if (isWord(entry[0], "type")) {
        // A type-only specifier (`type test as t`) is erased at compile time.
        k = end + 1;
        continue;
      }
      const name = entry[0];
      if (name && name.type === "word" && (name.value === "test" || name.value === "it")) {
        if (isWord(entry[1], "as") && entry[2] && entry[2].type === "word" && entry[2].value !== name.value) {
          imported.push({ name: entry[2].value, index: k + 2 });
        }
      }
      k = end + 1;
    }
  }
  return imported;
}

/** Index of the bracket closing the opener at `openIndex` within a token list
 * (`(`, `{`, `[`), or -1. */
function tokensClose(tokens, openIndex) {
  const open = tokens[openIndex];
  if (!open || open.type !== "punct") return -1;
  const close = open.value === "(" ? ")" : open.value === "{" ? "}" : open.value === "[" ? "]" : null;
  if (!close) return -1;
  let depth = 0;
  for (let j = openIndex; j < tokens.length; j += 1) {
    const t = tokens[j];
    if (t.type !== "punct") continue;
    if (t.value === open.value) depth += 1;
    else if (t.value === close) {
      depth -= 1;
      if (depth === 0) return j;
    }
  }
  return -1;
}

/** Whether an expression token list is an arrow function, function expression
 * or class value (`(a, b) => …`, `async (a) => …`, `x => …`, `async x => …`,
 * `function …`, `class …`). An arrow *inside* the expression (a call argument
 * in a ternary condition, `pages.some((p) => p.tui) ? test.skip : test`) is
 * not the bound value itself and does not reject the alias. */
function isFunctionValue(expr) {
  if (expr.length === 0) return false;
  if (isWord(expr[0], "function") || isWord(expr[0], "class")) return true;
  if (isWord(expr[0], "async")) {
    if (isWord(expr[1], "function")) return true;
    if (isPunct(expr[1], "(")) {
      const close = tokensClose(expr, 1);
      if (close > 0 && isPunct(expr[close + 1], "=") && isPunct(expr[close + 2], ">")) return true;
    }
    if (expr[1] && expr[1].type === "word" && isPunct(expr[2], "=") && isPunct(expr[3], ">")) return true;
  }
  if (isPunct(expr[0], "(")) {
    const close = tokensClose(expr, 0);
    if (close > 0 && isPunct(expr[close + 1], "=") && isPunct(expr[close + 2], ">")) return true;
  }
  if (expr[0] && expr[0].type === "word" && isPunct(expr[1], "=") && isPunct(expr[2], ">")) return true;
  return false;
}

/** End index (exclusive) of a `const|let|var` initializer (or a later
 * declarator's value) starting at `start`: stops at a `;` or `,` at bracket
 * depth 0, an enclosing `}`/`)`, a control/declaration keyword at depth 0,
 * or a newline statement boundary (ASI: the next token sits on a later line
 * than the previous token's end line and the previous token ends an
 * expression — `const t = test` followed by `t(...)` or `pixelTest(...)`
 * without a semicolon). Binary-continuation tokens (`+`, `?`, `:`, `&&`,
 * `||`, `.`, `(`…) keep the expression open. */
function aliasExprEnd(tokens, start) {
  let depth = 0;
  let prev = null;
  for (let j = start; j < tokens.length; j += 1) {
    const token = tokens[j];
    if (depth === 0) {
      if (token.type === "punct" && (token.value === ";" || token.value === ",")) return j;
      if (token.type === "word" && ["if", "for", "while", "return", "export", "import", "function", "const", "let", "var"].includes(token.value) && !(j > 0 && isPunct(tokens[j - 1], "."))) return j;
      if (j > start && prev && token.line > prev.endLine) {
        const prevEnds = prev.type !== "punct" || [")", "]", "}", "++", "--"].includes(prev.value);
        const nextContinues = token.type === "punct" && [".", "?", ":", "+", "-", "*", "/", "%", "&&", "||", "=", "(", "[", "{"].includes(token.value);
        if (prevEnds && !nextContinues) return j;
      }
    }
    if (token.type === "punct") {
      if (token.value === "(" || token.value === "[" || token.value === "{") depth += 1;
      else if (token.value === ")" || token.value === "]" || token.value === "}") {
        if (depth === 0) return j;
        depth -= 1;
      }
    }
    prev = token;
  }
  return tokens.length;
}

/** Skip an optional TypeScript type annotation starting at `i`; returns the
 * index of the token that ends the annotation (the `=` of a declarator, or a
 * `,`/`;`/`)`/`}` when the declarator has no initializer — `let n: number,
 * pixelTest = test;`), or -1 when the annotation cannot be parsed. Handles
 * `: typeof test`, `: TestFn`, `: (a: T, b: U) => R`, `: Record<string,
 * () => void>`, `: string | number`, `: T[]`, `: T | undefined`, `: a.b.C`. */
function skipTypeAnnotation(tokens, i) {
  if (!isPunct(tokens[i], ":")) return -1;
  let depth = 0;
  let angle = 0;
  for (let j = i + 1; j < tokens.length; j += 1) {
    const token = tokens[j];
    if (token.type !== "punct") continue;
    if (token.value === "(" || token.value === "[" || token.value === "{") depth += 1;
    else if (token.value === ")" || token.value === "]" || token.value === "}") {
      if (depth === 0) return j;
      depth -= 1;
    } else if (token.value === "<" || token.value === ">") {
      if (depth === 0) {
        if (token.value === "<") angle += 1;
        else if (angle > 0) angle -= 1;
      }
    } else if (token.value === "=" && depth === 0 && angle === 0) {
      // `=>` is part of a function type: `: (a: T) => R = …` — skip it.
      if (isPunct(tokens[j + 1], ">")) {
        j += 1;
        continue;
      }
      return j;
    } else if ((token.value === ";" || token.value === ",") && depth === 0 && angle === 0) {
      return j;
    }
  }
  return -1;
}

/** Bracket pairs `open -> close` for every balanced `{`, `(`, `[` in the
 * token list, plus the innermost pair containing any index (a block, a
 * parameter list, an expression group). */
function bracketPairs(tokens) {
  const braces = new Map(); // `{` open -> close
  const parens = new Map(); // `(` open -> close
  const stack = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.type !== "punct") continue;
    if (token.value === "{" || token.value === "(" || token.value === "[") stack.push(i);
    else if (token.value === "}" || token.value === ")" || token.value === "]") {
      const open = stack.pop();
      if (open === undefined) continue;
      const o = tokens[open].value;
      if (o === "{" && token.value === "}") braces.set(open, i);
      else if (o === "(" && token.value === ")") parens.set(open, i);
    }
  }
  return { braces, parens };
}

/** The innermost `{ ... }` range containing `index` (inclusive) from a map of
 * brace pairs; `null` at top level. */
function innermostBrace(braces, index) {
  let best = null;
  for (const [open, close] of braces) {
    if (open < index && index < close && (best === null || open > best[0])) best = [open, close];
  }
  return best;
}

/** All parameter name token indices of a parameter list `(...)` at `open`:
 * plain identifiers, rest `...name`, optional `name?: T`, destructured
 * object/array patterns (`{ t }`, `{ a: t }`, `[t]`), with defaults. Only
 * names at the top level of the list and inside destructuring patterns are
 * collected; defaults' identifiers are skipped (a default expression's names
 * are uses, not declarations). Returns `{ index, name }` pairs. */
function parameterNames(tokens, open) {
  const close = tokensClose(tokens, open);
  if (close < 0) return [];
  const names = [];
  // Split the list on top-level commas.
  const parts = [];
  let depth = 0;
  let partStart = open + 1;
  for (let j = open + 1; j <= close; j += 1) {
    const token = tokens[j];
    const atClose = j === close;
    if (!atClose && token.type === "punct") {
      if (token.value === "(" || token.value === "[" || token.value === "{") depth += 1;
      else if (token.value === ")" || token.value === "]" || token.value === "}") depth -= 1;
      else if (token.value === "," && depth === 0) {
        parts.push([partStart, j - 1]);
        partStart = j + 1;
        continue;
      }
    }
    if (atClose) {
      if (j - 1 >= partStart) parts.push([partStart, j - 1]);
    }
  }
  for (const [from, to] of parts) {
    let j = from;
    if (j > to) continue;
    while (j <= to && (isPunct(tokens[j], ".") || (isWord(tokens[j], "public") || isWord(tokens[j], "private") || isWord(tokens[j], "protected") || isWord(tokens[j], "readonly")))) j += 1;
    if (j > to) continue;
    const token = tokens[j];
    if (isPunct(token, "{") || isPunct(token, "[")) {
      const closeIdx = tokensClose(tokens, j);
      if (closeIdx > 0) {
        for (const item of patternNames(tokens, j)) names.push(item);
      }
      continue;
    }
    if (token.type === "word") {
      // A plain parameter (possibly `name?: T`, `...name`, `name: T = x`).
      names.push({ index: j, name: token.value });
    }
  }
  return names;
}

/** Bound names of a destructuring pattern opened at `open` (`{ a, b: c,
 * ...rest }` or `[a, b]`): identifier bindings, property keys before `:`
 * skipped, rest `...name` included. Returns `{ index, name }` pairs. */
function patternNames(tokens, open) {
  const close = tokensClose(tokens, open);
  if (close < 0) return [];
  const names = [];
  let depth = 0;
  for (let j = open + 1; j < close; j += 1) {
    const token = tokens[j];
    if (token.type === "punct") {
      if (token.value === "{" || token.value === "[" || token.value === "(") depth += 1;
      else if (token.value === "}" || token.value === "]" || token.value === ")") depth -= 1;
      continue;
    }
    if (token.type !== "word") continue;
    const prev = tokens[j - 1];
    const next = tokens[j + 1];
    if (isPunct(prev, ".")) continue;
    if (isPunct(next, ":") && depth >= 1) {
      // `{ key: binding }` — the key is not a binding (the binding after `:`
      // is handled below).
      continue;
    }
    if (isPunct(prev, ":") && depth >= 1) {
      names.push({ index: j, name: token.value });
      continue;
    }
    // A plain shorthand binding `{ a }`, `[a]`, `{ ...a }` at any depth.
    if (isPunct(next, ",") || isPunct(next, "}") || isPunct(next, "]") || isPunct(next, "=")) {
      if (!isPunct(prev, "=")) names.push({ index: j, name: token.value });
    }
  }
  return names;
}

/** The body range `[start, end]` of a function/arrow starting at the `(`
 * group `open…close` followed by `=>` or a `{` body, or -1 when the group is
 * not a function header. */
function functionBodyRange(tokens, open, pairs) {
  const close = tokensClose(tokens, open);
  if (close < 0) return null;
  const after = tokens[close + 1];
  const arrow = isPunct(after, "=") && isPunct(tokens[close + 2], ">");
  const prev = tokens[open - 1] ?? null;
  const prevWord = prev && prev.type === "word" ? prev.value : null;
  const control = prevWord && ["if", "for", "while", "switch", "catch", "with"].includes(prevWord);
  const fnBody = isPunct(after, "{") && prevWord !== null && !control;
  if (!arrow && !fnBody) return null;
  const bodyStart = isPunct(after, "{") ? close + 1 : close + 2;
  let bodyEnd;
  if (isPunct(tokens[bodyStart], "{") && pairs.braces.has(bodyStart)) bodyEnd = pairs.braces.get(bodyStart);
  else bodyEnd = aliasExprEnd(tokens, bodyStart) - 1;
  return [open, Math.max(bodyEnd, bodyStart)];
}

/** Collect the function bodies declared in the file (arrow functions and
 * function/method bodies), each with the token index of its parameter list
 * opener, its parameter-list `[open, close]` span and its body range. A
 * `function name(...) {…}` body counts too. */
function functionRanges(tokens) {
  const pairs = bracketPairs(tokens);
  const ranges = [];
  const parameterLists = [];
  for (let i = 0; i < tokens.length; i += 1) {
    if (isPunct(tokens[i], "(")) {
      const range = functionBodyRange(tokens, i, pairs);
      if (range) {
        ranges.push({ open: i, range });
        const close = tokensClose(tokens, i);
        if (close > 0) parameterLists.push([i, close]);
      }
    }
  }
  return { ranges, pairs, parameterLists };
}

/** The scope range of an index for declaration/shadow purposes: the loop
 * body range `[for/while, statementEnd(header + 1)]` when the index sits in a
 * `for`/`for await`/`while` header (`for (let t = 0; …)`, `for (const t of …)`,
 * `for (const t in obj)`, `for (const { t } of xs)` — the header declaration
 * belongs to the loop body), otherwise the innermost `{ ... }` block, or the
 * whole file at top level. */
function scopeOf(tokens, pairs, index) {
  for (let k = index; k >= 0; k -= 1) {
    if ((isWord(tokens[k], "for") || isWord(tokens[k], "while")) && !(k > 0 && isPunct(tokens[k - 1], "."))) {
      const header = isWord(tokens[k], "for") && isWord(tokens[k + 1], "await") ? k + 2 : k + 1;
      if (!isPunct(tokens[header], "(")) continue;
      const headerClose = matching(tokens, header);
      if (headerClose < 0) continue;
      if (index < header || index > headerClose) continue;
      return [k, statementEnd(tokens, headerClose + 1)];
    }
  }
  return innermostBrace(pairs.braces, index) ?? [0, Infinity];
}

/** A binding of a name in some scope: either an alias (`kind: "alias"`, with
 * its declaring scope range) or a shadow (`kind: "shadow"`). Bindings in
 * sibling scopes do not interact; an inner binding overrides an outer one
 * for the inner scope only. */
function buildBindings(tokens) {
  const { ranges: fnRanges, pairs, parameterLists } = functionRanges(tokens);
  const inParameterList = (index) => parameterLists.some(([open, close]) => index >= open && index <= close);
  const bindings = new Map(); // name -> Array<{ kind, scope: [start, end], index }>
  const add = (name, kind, scope, index) => {
    const list = bindings.get(name) ?? [];
    list.push({ kind, scope, index });
    bindings.set(name, list);
  };
  // 1. Aliases: import aliases are module-scope; `const|let|var X = <alias expr>`
  //    binds X in the enclosing scope (block/function/loop body).
  for (const item of collectImportAliases(tokens)) {
    add(item.name, "alias", [0, Infinity], item.index);
  }
  for (let i = 0; i < tokens.length; i += 1) {
    const keyword = tokens[i];
    if (keyword.type !== "word" || (keyword.value !== "const" && keyword.value !== "let" && keyword.value !== "var")) continue;
    if (i > 0 && isPunct(tokens[i - 1], ".")) continue;
    const scope = scopeOf(tokens, pairs, i);
    // Parse comma-separated declarators; a declarator with an annotation but
    // no initializer (`let n: number, pixelTest = test`) is skipped and the
    // parse continues.
    let cursor = i + 1;
    while (cursor < tokens.length) {
      // Destructured declarator (`const { t } = obj`, `const [t] = xs`):
      // its bound names shadow the scope; skip to the next declarator.
      if (isPunct(tokens[cursor], "{") || isPunct(tokens[cursor], "[")) {
        const close = tokensClose(tokens, cursor);
        if (close < 0) break;
        for (const item of patternNames(tokens, cursor)) add(item.name, "shadow", scope, item.index);
        let after = close + 1;
        if (isPunct(tokens[after], ":")) {
          after = skipTypeAnnotation(tokens, after);
          if (after < 0) break;
        }
        if (!isPunct(tokens[after], "=")) break;
        const end = aliasExprEnd(tokens, after + 1);
        if (!isPunct(tokens[end], ",")) break;
        cursor = end + 1;
        continue;
      }
      const name = tokens[cursor];
      if (!name || name.type !== "word") break;
      let eq = cursor + 1;
      if (isPunct(tokens[eq], ":")) {
        eq = skipTypeAnnotation(tokens, eq);
        if (eq < 0) break;
        if (!isPunct(tokens[eq], "=")) {
          // `let n: number;` / `let n: number, y = …` — annotation without
          // initializer: a shadow binding; continue the list on a comma.
          add(name.value, "shadow", scope, cursor);
          if (!isPunct(tokens[eq], ",")) break;
          cursor = eq + 1;
          continue;
        }
      }
      if (!isPunct(tokens[eq], "=")) {
        // `let n;` / `let n, y = …` / `var t;` — no initializer: a shadow
        // binding; continue the list on a comma.
        add(name.value, "shadow", scope, cursor);
        if (!isPunct(tokens[cursor + 1], ",")) break;
        cursor += 2;
        continue;
      }
      const end = aliasExprEnd(tokens, eq + 1);
      const expr = tokens.slice(eq + 1, end);
      if (end > eq + 1) {
        if (!isFunctionValue(expr)) {
          const markers = aliasMarkers(tokens, eq + 1, end - 1);
          if (markers.some((marker) => marker.value === "test" || marker.value === "it")) {
            add(name.value, "alias", scope, cursor);
          } else {
            add(name.value, "shadow", scope, cursor);
          }
        } else {
          // An arrow/function-valued binding of an alias-candidate name is a
          // plain binding, not a shadow of an outer same-name alias unless it
          // is the name itself (`const t = (k) => k` shadows an outer `t`).
          add(name.value, "shadow", scope, cursor);
        }
      }
      if (!isPunct(tokens[end], ",")) break;
      cursor = end + 1;
    }
  }
  // 2. Function/arrow parameters: a parameter named X shadows X in that
  //    function body only (never leaks outward). `function name(...)` also
  //    shadows the function name in its enclosing scope (hoisted).
  for (const fn of fnRanges) {
    const names = parameterNames(tokens, fn.open);
    for (const item of names) add(item.name, "shadow", fn.range, item.index);
  }
  // Single-parameter arrows without parentheses: `t => body`, `async t => …`.
  for (let i = 1; i < tokens.length - 2; i += 1) {
    if (tokens[i].type !== "word" || isPunct(tokens[i - 1], ".")) continue;
    if (!isPunct(tokens[i + 1], "=") || !isPunct(tokens[i + 2], ">")) continue;
    const bodyStart = i + 3;
    let bodyEnd;
    if (isPunct(tokens[bodyStart], "{") && pairs.braces.has(bodyStart)) bodyEnd = pairs.braces.get(bodyStart);
    else bodyEnd = aliasExprEnd(tokens, bodyStart) - 1;
    add(tokens[i].value, "shadow", [i, Math.max(bodyEnd, bodyStart)], i);
  }
  for (let i = 0; i < tokens.length; i += 1) {
    if (isWord(tokens[i], "function") && !(i > 0 && isPunct(tokens[i - 1], "."))) {
      let nameIndex = i + 1;
      if (isPunct(tokens[nameIndex], "*")) nameIndex += 1;
      if (tokens[nameIndex] && tokens[nameIndex].type === "word") {
        const scope = scopeOf(tokens, pairs, i);
        add(tokens[nameIndex].value, "shadow", scope, nameIndex);
      }
    }
    // `catch (e) {}` binds e in the catch body.
    if (isWord(tokens[i], "catch") && isPunct(tokens[i + 1], "(")) {
      const close = matching(tokens, i + 1);
      if (close > 0 && isPunct(tokens[close + 1], "{")) {
        const body = pairs.braces.get(close + 1);
        for (const item of parameterNames(tokens, i + 1)) add(item.name, "shadow", [close + 1, body ?? close + 1], item.index);
      }
    }
  }
  // 3. Reassignments `X = <expr>` (not `==`, not `=>`) turn an alias into a
  //    shadow from that point to the end of its scope.
  for (let i = 0; i < tokens.length; i += 1) {
    if (tokens[i].type !== "word") continue;
    if (i > 0 && isPunct(tokens[i - 1], ".")) continue;
    if (!isPunct(tokens[i + 1], "=") || isPunct(tokens[i + 2], "=") || isPunct(tokens[i + 2], ">")) continue;
    if (i > 0 && (isWord(tokens[i - 1], "const") || isWord(tokens[i - 1], "let") || isWord(tokens[i - 1], "var"))) continue;
    // A parameter default (`function format(t = 0)`, `(t = 0) => …`) is a
    // parameter declaration, not a reassignment of an outer name; parameters
    // are handled by the parameter pass above.
    if (inParameterList(i)) continue;
    const scope = scopeOf(tokens, pairs, i);
    // A reassignment only shadows for the rest of its scope: model as a
    // shadow binding in the same scope with a later start index.
    add(tokens[i].value, "shadow", scope, i);
  }
  return bindings;
}

/** Whether token index `index` resolves to a test alias: the innermost scope
 * binding of that name at `index` decides; an alias binding must cover the
 * index (declaration before use for `const`/`let`; import aliases are
 * module-wide), a shadow binding in the same or an inner scope hides an
 * outer alias from its scope start on. */
function resolvesToAlias(bindings, name, index) {
  const list = bindings.get(name);
  if (!list) return false;
  // Find the innermost scope containing `index` among this name's bindings.
  let best = null; // { kind, scope, index, span }
  for (const binding of list) {
    const scope = binding.scope;
    const inside = index >= scope[0] && index <= scope[1];
    if (!inside) continue;
    const span = scope[1] - scope[0]; // smaller span = inner scope
    // A binding counts from its declaration index on (`const`/`let`, an
    // import alias and a reassignment all carry their own index).
    if (binding.index > index) continue;
    if (best === null || span < best.span || (span === best.span && binding.index > best.index)) {
      best = { ...binding, span };
    }
  }
  if (!best) return false;
  return best.kind === "alias";
}

/** The calls `test(...)`/`it(...)/test.skip/only` and calls through a
 * resolved test alias (a `const pixelTest = … test …` or named import alias
 * `import { test as t }` whose innermost binding at the call site is an
 * alias) with the same optional `.skip`/`.only`/`.todo` modifiers. Returns
 * `{ start, name, line, end }`. */
function testCalls(tokens, bindings = buildBindings(tokens)) {
  const calls = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.type !== "word") continue;
    const literal = token.value === "test" || token.value === "it";
    const aliased = resolvesToAlias(bindings, token.value, i);
    if (!literal && !aliased) continue;
    const open = callOpenAt(tokens, i, ["skip", "only", "todo"]);
    if (open < 0) continue;
    const close = matching(tokens, open);
    if (close < 0) continue;
    const first = tokens[open + 1];
    const name = first && (first.type === "string" || first.type === "template") ? first.value : "";
    calls.push({ start: i, open, end: close, name, line: lineOf(tokens[i].source ?? "", tokens[i].start) });
  }
  return calls;
}

/** Loop body ranges `[start, end]` in token indices: `for`/`for await`/`while`
 * headers, `do` bodies, and `.forEach(`/`.map(`/`.reduce(` call arguments. */
function loopRanges(tokens) {
  const ranges = [];
  for (let i = 0; i < tokens.length; i += 1) {
    if (isWord(tokens[i], "for") || isWord(tokens[i], "while")) {
      if (i > 0 && isPunct(tokens[i - 1], ".")) continue;
      // `for await (const x of xs)` has `await` between `for` and `(`.
      const header = isWord(tokens[i], "for") && isWord(tokens[i + 1], "await") ? i + 2 : i + 1;
      if (isPunct(tokens[header], "(")) {
        const headerClose = matching(tokens, header);
        if (headerClose < 0) continue;
        ranges.push({ start: i, end: statementEnd(tokens, headerClose + 1), kind: isWord(tokens[i], "for") ? "for" : "while" });
      }
      continue;
    }
    if (isWord(tokens[i], "do")) {
      if (i > 0 && isPunct(tokens[i - 1], ".")) continue;
      const start = i + 1;
      if (isPunct(tokens[start], "{")) {
        const close = matching(tokens, start);
        ranges.push({ start: i, end: close < 0 ? tokens.length - 1 : close, kind: "do" });
      } else {
        let end = start;
        let depth = 0;
        for (let j = start; j < tokens.length; j += 1) {
          const t = tokens[j];
          if (t.type === "punct") {
            if (t.value === "(" || t.value === "{" || t.value === "[") depth += 1;
            else if (t.value === ")" || t.value === "}" || t.value === "]") depth -= 1;
          } else if (depth === 0 && isWord(t, "while")) break;
          end = j;
        }
        ranges.push({ start: i, end, kind: "do" });
      }
      continue;
    }
    if (isPunct(tokens[i], ".") && (isWord(tokens[i + 1], "forEach") || isWord(tokens[i + 1], "map") || isWord(tokens[i + 1], "reduce"))) {
      if (isPunct(tokens[i + 2], "(")) {
        const close = matching(tokens, i + 2);
        if (close < 0) continue;
        ranges.push({ start: i, end: close, kind: `.${tokens[i + 1].value}` });
      }
    }
  }
  return ranges;
}

/**
 * Pure scanner: the practice problems in a set of test sources.
 *
 * @param {{ files: Array<{ path: string, source: string }> | Record<string, string> }} input
 * @returns {string[]} one line per problem (`path:line: [rule] message`)
 */
export function practiceProblems({ files }) {
  const list = Array.isArray(files)
    ? files.map((file) => [file.path, file.source])
    : Object.entries(files ?? {});
  const problems = [];
  for (const [path, source] of list) {
    const tokens = codeTokens(source);
    const testCallsFound = testCalls(tokens);
    const tests = testCallsFound;
    for (const test of tests) {
      test.source = source;
      test.line = lineOf(source, tokens[test.start].start);
    }

    // (a) one app per test: at most one open( in a test callback.
    for (const test of tests) {
      const opens = openCalls(tokens, test.start, test.end);
      if (opens.length > 1) {
        const label = test.name ? `test "${test.name}"` : `test at line ${test.line}`;
        problems.push(
          `${path}:${test.line}: [multi-open] ${label} opens the app ${opens.length} times; declare each page/scenario as its own test(...)`,
        );
      }
    }

    // (b) no open( in a loop, unless the loop only declares test(...) cases
    // whose own opens are inside their callbacks. A loop declaring describe
    // blocks (literal or alias) is allowed for the tests declared inside them
    // (each is its own test call); an open( directly in a describe body or loop
    // body stays a loop open.
    const loops = loopRanges(tokens);
    for (const loop of loops) {
      for (const index of openCalls(tokens, loop.start, loop.end)) {
        const inDeclaredTest = tests.some((test) => test.start >= loop.start && test.end <= loop.end && index >= test.start && index <= test.end);
        if (inDeclaredTest) continue;
        problems.push(
          `${path}:${lineOf(source, tokens[index].start)}: [loop-open] open( inside a ${loop.kind} loop; declare each case as its own test(...) so the runner closes its app before the next test`,
        );
      }
    }

    // (c) no open( in beforeAll/afterAll: those apps stay open for the block.
    for (let i = 0; i < tokens.length; i += 1) {
      if (!isWord(tokens[i], "beforeAll") && !isWord(tokens[i], "afterAll")) continue;
      const open = callOpenAt(tokens, i);
      if (open < 0) continue;
      const close = matching(tokens, open);
      if (close < 0) continue;
      for (const index of openCalls(tokens, i, close)) {
        problems.push(
          `${path}:${lineOf(source, tokens[index].start)}: [block-open] open( inside ${tokens[i].value}; an app opened there stays open until the block ends (move it into beforeEach or a test)`,
        );
      }
    }

    // (d) beforeEach/afterEach may open once per test, not more.
    for (let i = 0; i < tokens.length; i += 1) {
      if (!isWord(tokens[i], "beforeEach") && !isWord(tokens[i], "afterEach")) continue;
      const open = callOpenAt(tokens, i);
      if (open < 0) continue;
      const close = matching(tokens, open);
      if (close < 0) continue;
      const opens = openCalls(tokens, i, close);
      if (opens.length > 1) {
        problems.push(
          `${path}:${lineOf(source, tokens[opens[1]].start)}: [hook-open] ${tokens[i].value} opens the app ${opens.length} times; one app per test means one open( here`,
        );
      }
    }
  }
  return problems;
}

// ---- self-test ----

const GOOD = [
  [
    "one open per test",
    `import { expect, open, test } from "nsh/test";
test("panel renders", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  expect(app.shows("id:panel")).toBe(true);
});`,
  ],
  [
    "for loop declares one test per page",
    `import { open, test } from "nsh/test";
for (const page of pages) {
  test(\`page \${page}\`, async () => {
    const app = await open("./App.tsx", { width: 1280, height: 900 });
    expect(app.shows("text:Hi")).toBe(true);
  });
}`,
  ],
  [
    "forEach loop declares one test per page",
    `pages.forEach((page) => {
  test(\`page \${page}\`, async () => {
    const app = await open("./App.tsx");
  });
});`,
  ],
  [
    "beforeEach opens once per test",
    `let app;
beforeEach(async () => {
  app = await open("./App.tsx");
});
test("starts empty", () => {
  expect(app.texts()).toContain("No items");
});`,
  ],
  [
    "describe block with one open per test",
    `describe("cart", () => {
  test.skip("applies a coupon", async () => {
    const app = await open("./App.tsx");
  });
  test.only("shows totals", async () => {
    const app = await open("./App.tsx");
  });
});`,
  ],
  [
    "comments, strings, template names and prose mentioning open( are ignored",
    `import { open, test } from "nsh/test";
// a note: call open("./App.tsx") once per test
/* test("old", async () => { await open("a"); await open("b"); }) */
test("mentions open( in its name and string", async () => {
  const note = "open( inside a string and test(";
  const template = \`open( and test( in a template\`;
  const app = await open("./App.tsx");
  expect(note).toBe(template);
});`,
  ],
  [
    "regex literal containing open( does not count",
    `const pattern = /open\\(/;
test("matches", () => {
  expect(pattern.test("open(")).toBe(true);
});`,
  ],
  [
    "member calls named open and non-looping map are ignored",
    `test("shows rows", async () => {
  const app = await open("./App.tsx");
  expect(rows.map((row) => row.id)).toEqual(["a", "b"]);
  app.open("menu");
});`,
  ],
  [
    "a module-level helper that opens is allowed (direct scan boundary)",
    `async function openPage(width) {
  return open("../../App.tsx", { width, height: 844 });
}
for (const page of pages) {
  test(\`page \${page}\`, async () => {
    const app = await openPage(390);
  });
}`,
  ],
  [
    "afterEach with no open is allowed",
    `afterEach(async () => {
  await cleanup();
});
test("works", async () => {
  const app = await open("./App.tsx");
});`,
  ],
  [
    "aliased test with one open passes",
    `import { open, test } from "nsh/test";
const pixelTest = target.idiom === "terminal" ? test.skip : test;
pixelTest("HEADLESS: panel renders", async () => {
  const app = await open("./App.tsx");
});`,
  ],
  [
    "loop declares one aliased test per page",
    `import { open, test } from "nsh/test";
const pixelTest = target.idiom === "terminal" ? test.skip : test;
for (const page of pages) {
  pixelTest(\`page \${page}\`, async () => {
    const app = await open("./App.tsx");
  });
}`,
  ],
  [
    "non-test member binding is not an alias",
    `const foo = obj.test;
foo("not a test", async () => {
  await open("./A.tsx");
  await open("./B.tsx");
});`,
  ],
  [
    "skip alias binding with one open passes",
    `const skipTest = test.skip;
skipTest("skipped flat", async () => {
  const app = await open("./App.tsx");
});`,
  ],
  [
    "logical fallback alias with one open passes",
    `const t = cond && test.skip || test;
t("fallback", async () => {
  const app = await open("./App.tsx");
});`,
  ],
  [
    "named import alias test with one open passes",
    `import { open, test as t } from "nsh/test";
t("renders", async () => {
  const app = await open("./App.tsx");
});`,
  ],
  [
    "type-annotated alias with one open passes",
    `const pixelTest: typeof test = cond ? test.skip : test;
pixelTest("HEADLESS: panel renders", async () => {
  const app = await open("./App.tsx");
});`,
  ],
  [
    "alias with an arrow inside the ternary condition passes",
    `const pixelTest = pages.some((p) => p.tui) ? test.skip : test;
pixelTest("HEADLESS: panel renders", async () => {
  const app = await open("./App.tsx");
});`,
  ],
  [
    "multi-declarator alias with one open passes",
    `const n = 1, pixelTest = test;
pixelTest("HEADLESS: panel renders", async () => {
  const app = await open("./App.tsx");
});`,
  ],
  [
    "shadowed import alias is not treated as a test call",
    `import { test as t } from "nsh/test";
function helper() {
  const t = (k) => k;
  t("key", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}`,
  ],
  [
    "alias shadowed by a parameter is not treated as a test call",
    `import { test as t } from "nsh/test";
function helper(t) {
  t("key", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}`,
  ],
  [
    "test.each binding is not a test alias",
    `const e = test.each;
e("not a test", async () => {
  await open("./A.tsx");
  await open("./B.tsx");
});`,
  ],
  [
    "reassigned alias is not followed",
    `let t = test;
t = other;
t("not a test", async () => {
  await open("./A.tsx");
  await open("./B.tsx");
});`,
  ],
  [
    "single-parameter arrow shadows the alias in its body only",
    `const t = test;
const f = async t => {
  t("not a test", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
};
t("real", async () => {
  await open("./A.tsx");
});`,
  ],
  [
    "destructured parameter shadows the alias in its body only",
    `const t = test;
function helper({ t }) {
  t("not a test", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}
t("real", async () => {
  await open("./A.tsx");
});`,
  ],
  [
    "destructured const shadows the alias",
    `const t = test;
const { t } = obj;
t("not a test", async () => {
  await open("./A.tsx");
  await open("./B.tsx");
});`,
  ],
  [
    "rest and optional parameters shadow the alias",
    `const t = test;
function helper(...t) {
  t("not a test", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}
function optional(t?: number) {
  (t as any)("not a test", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}
t("real", async () => {
  await open("./A.tsx");
});`,
  ],
  [
    "a function-local alias does not leak to a sibling function",
    `function a() {
  const t = test;
  t("a", async () => {
    await open("./A.tsx");
  });
}
function b() {
  t("b not a test", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}`,
  ],
  [
    "module alias and a nested same-name alias both stay test calls",
    `const t = test;
function suite() {
  const t = test;
  t("nested", async () => {
    await open("./A.tsx");
  });
}
t("top", async () => {
  await open("./A.tsx");
});`,
  ],
  [
    "for-let counter shadows the alias only inside the loop body",
    `import { open, test as t } from "nsh/test";
for (let t = 0; t < 3; t += 1) {}
t("real", async () => {
  await open("./App.tsx");
});`,
  ],
  [
    "for-of destructured loop variable shadows the alias only inside the loop",
    `import { open, test as t } from "nsh/test";
for (const { t } of xs) {}
t("real", async () => {
  await open("./App.tsx");
});`,
  ],
  [
    "for-of loop variable named t with a literal test inside passes",
    `import { open, test } from "nsh/test";
for (const t of ts) {
  test(\`page \${t}\`, async () => {
    await open("./App.tsx");
  });
}`,
  ],
  [
    "uninitialized let/var declarations shadow the alias",
    `const t = test;
function helper() {
  let t, y;
  t("not a test", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}
function other() {
  var t;
  t("not a test", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}`,
  ],
];

const BAD = [
  [
    "test with two opens",
    `test("pages matrix", async () => {
  const a = await open("./App.tsx", { width: 1280 });
  const b = await open("./App.tsx", { width: 390 });
});`,
    "multi-open",
  ],
  [
    "test with a loop of opens",
    `test("pages matrix", async () => {
  for (const page of pages) {
    const app = await open("./App.tsx");
    await app.press(\`label:\${page}\`);
  }
});`,
    "loop-open",
  ],
  [
    "test with .forEach(async ...) open",
    `test("pages", async () => {
  await pages.forEach(async (page) => {
    const app = await open("./App.tsx");
  });
});`,
    "loop-open",
  ],
  [
    "test with .map(async ...) open",
    `test("pages", async () => {
  const apps = await Promise.all(pages.map(async (page) => open("./App.tsx")));
});`,
    "loop-open",
  ],
  [
    "module-scope loop calling open directly",
    `for (const page of pages) {
  const app = await open("./App.tsx");
}`,
    "loop-open",
  ],
  [
    "while loop inside a test",
    `test("pages", async () => {
  let i = 0;
  while (i < pages.length) {
    const app = await open("./App.tsx");
    i += 1;
  }
});`,
    "loop-open",
  ],
  [
    "do-while loop inside a test",
    `test("pages", async () => {
  let i = 0;
  do {
    const app = await open("./App.tsx");
    i += 1;
  } while (i < pages.length);
});`,
    "loop-open",
  ],
  [
    "for await loop inside a test",
    `test("streamed pages", async () => {
  for await (const page of stream()) {
    const app = await open("./App.tsx");
  }
});`,
    "loop-open",
  ],
  [
    "reduce callback with open",
    `test("pages", async () => {
  const apps = pages.reduce((all, page) => [...all, open("./App.tsx")], []);
});`,
    "loop-open",
  ],
  [
    "helper function looping over opens",
    `async function openAll(pages) {
  for (const page of pages) {
    await open("./App.tsx");
  }
}`,
    "loop-open",
  ],
  [
    "beforeAll open",
    `beforeAll(async () => {
  app = await open("./App.tsx");
});`,
    "block-open",
  ],
  [
    "afterAll open",
    `afterAll(async () => {
  cleanup = await open("./Other.tsx");
});`,
    "block-open",
  ],
  [
    "beforeEach with two opens",
    `beforeEach(async () => {
  app = await open("./App.tsx", { width: 1280 });
  narrow = await open("./App.tsx", { width: 390 });
});`,
    "hook-open",
  ],
  [
    "it with two opens",
    `it("renders", async () => {
  await open("./App.tsx");
  await open("./Other.tsx");
});`,
    "multi-open",
  ],
  [
    "test.only with two opens",
    `test.only("renders", async () => {
  await open("./App.tsx");
  await open("./Other.tsx");
});`,
    "multi-open",
  ],
  [
    "test declaring tests in a loop but with two opens in one test",
    `for (const page of pages) {
  test(\`page \${page}\`, async () => {
    const app = await open("./App.tsx");
    const second = await open("./App.tsx");
  });
}`,
    "multi-open",
  ],
  [
    "aliased test with two opens",
    `import { open, test } from "nsh/test";
const pixelTest = target.idiom === "terminal" ? test.skip : test;
pixelTest("HEADLESS: pages matrix", async () => {
  const a = await open("./App.tsx", { width: 1280 });
  const b = await open("./App.tsx", { width: 390 });
});`,
    "multi-open",
  ],
  [
    "named import alias from nsh/test with two opens",
    `import { open, test as t } from "nsh/test";
t("renders", async () => {
  await open("./App.tsx");
  await open("./Other.tsx");
});`,
    "multi-open",
  ],
  [
    "aliased test with two opens inside a loop",
    `import { open, test } from "nsh/test";
const pixelTest = target.idiom === "terminal" ? test.skip : test;
for (const page of pages) {
  pixelTest(\`page \${page}\`, async () => {
    const a = await open("./App.tsx");
    const b = await open("./App.tsx");
  });
}`,
    "multi-open",
  ],
  [
    "aliased test modifier call with two opens",
    `const skipTest = test.skip;
skipTest.only("renders", async () => {
  await open("./App.tsx");
  await open("./Other.tsx");
});`,
    "multi-open",
  ],
  [
    "type-annotated aliased test with two opens",
    `const pixelTest: typeof test = cond ? test.skip : test;
pixelTest("HEADLESS: pages matrix", async () => {
  const a = await open("./App.tsx", { width: 1280 });
  const b = await open("./App.tsx", { width: 390 });
});`,
    "multi-open",
  ],
  [
    "semicolon-less alias declaration still resolves",
    `const pixelTest = cond ? test.skip : test
pixelTest("HEADLESS: pages matrix", async () => {
  const a = await open("./App.tsx", { width: 1280 })
  const b = await open("./App.tsx", { width: 390 })
})`,
    "multi-open",
  ],
  [
    "multi-declarator alias with two opens",
    `const n = 1, pixelTest = test;
pixelTest("HEADLESS: pages matrix", async () => {
  await open("./A.tsx");
  await open("./B.tsx");
});`,
    "multi-open",
  ],
  [
    "multi-declarator alias second declarator with two opens",
    `const a = test, b = it;
b("pages matrix", async () => {
  await open("./A.tsx");
  await open("./B.tsx");
});`,
    "multi-open",
  ],
  [
    "arrow inside the ternary condition does not drop the alias",
    `const pixelTest = pages.some((p) => p.tui) ? test.skip : test;
pixelTest("HEADLESS: pages matrix", async () => {
  await open("./A.tsx");
  await open("./B.tsx");
});`,
    "multi-open",
  ],
  [
    "default parameter value does not drop the alias",
    `const t = test;
function format(t = 0) { return t; }
t("two opens", async () => {
  await open("./A.tsx");
  await open("./B.tsx");
});`,
    "multi-open",
  ],
  [
    "arrow default parameter does not drop the alias",
    `const pixelTest = test;
const clamp = (pixelTest = 0) => pixelTest;
pixelTest("two opens", async () => {
  await open("./A.tsx");
  await open("./B.tsx");
});`,
    "multi-open",
  ],
  [
    "nested function default parameter does not leak outward",
    `const t = test;
function outer() {
  function inner(t = 0) { return t; }
  t("two opens", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}`,
    "multi-open",
  ],
  [
    "same-name aliases in sibling functions do not shadow each other",
    `function a() {
  const t = test;
  t("A", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}
function b() {
  const t = test;
  t("B", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}`,
    "multi-open",
  ],
  [
    "nested same-name alias stays a test call under a module alias",
    `const t = test;
function suite() {
  const t = test;
  t("nested", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}`,
    "multi-open",
  ],
  [
    "annotated declarator without initializer keeps the alias list",
    `let n: number, pixelTest = test;
pixelTest("two opens", async () => {
  await open("./A.tsx");
  await open("./B.tsx");
});`,
    "multi-open",
  ],
  [
    "for-let counter shadow does not leak past the loop body",
    `import { open, test as t } from "nsh/test";
for (let t = 0; t < 3; t += 1) {}
t("two opens", async () => {
  await open("./A.tsx");
  await open("./B.tsx");
});`,
    "multi-open",
  ],
  [
    "for-of destructured shadow does not leak past the loop body",
    `import { open, test as t } from "nsh/test";
for (const { t } of xs) {}
t("two opens", async () => {
  await open("./A.tsx");
  await open("./B.tsx");
});`,
    "multi-open",
  ],
  [
    "for-of loop variable named t shadows the alias inside the loop",
    `import { open, test as t } from "nsh/test";
for (const t of ts) {
  t("not a test", async () => {
    await open("./A.tsx");
  });
}`,
    "loop-open",
  ],
  [
    "for-of destructured loop variable shadows the alias inside the loop",
    `const t = test;
for (const { t } of xs) {
  t("not a test", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}`,
    "loop-open",
  ],
  [
    "for-in loop variable shadows the alias inside the loop",
    `const t = test;
for (const t in obj) {
  t("not a test", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}`,
    "loop-open",
  ],
  [
    "for-await loop variable shadows the alias inside the loop",
    `const t = test;
for await (const t of xs) {
  t("not a test", async () => {
    await open("./A.tsx");
    await open("./B.tsx");
  });
}`,
    "loop-open",
  ],
];

function selfTest() {
  let checks = 0;
  let failed = 0;
  for (const [label, source] of GOOD) {
    const problems = practiceProblems({ files: [{ path: "good.test.tsx", source }] });
    if (problems.length === 0) {
      console.log(`ok   good: ${label}`);
    } else {
      console.error(`FAIL good pattern flagged: ${label}`);
      for (const problem of problems) console.error(`  ${problem}`);
      failed += 1;
    }
    checks += 1;
  }
  for (const [label, source, rule] of BAD) {
    const problems = practiceProblems({ files: [{ path: "bad.test.tsx", source }] });
    if (problems.some((problem) => problem.includes(`[${rule}]`))) {
      console.log(`ok   bad: ${label}`);
    } else {
      console.error(`FAIL bad pattern not caught: ${label} (expected [${rule}])`);
      for (const problem of problems) console.error(`  ${problem}`);
      failed += 1;
    }
    checks += 1;
  }
  // A file with one violation does not hide another kind of violation.
  const mixed = practiceProblems({
    files: [
      {
        path: "mixed.test.tsx",
        source: `beforeAll(async () => { await open("./App.tsx"); });
test("double", async () => { await open("./A.tsx"); await open("./B.tsx"); });
for (const page of pages) { test(page, async () => { await open("./App.tsx"); }); }`,
      },
    ],
  });
  if (mixed.some((p) => p.includes("[block-open]")) && mixed.some((p) => p.includes("[multi-open]")) && !mixed.some((p) => p.includes("[loop-open]"))) {
    console.log("ok   rules combine and loop-declared tests stay clean");
  } else {
    console.error("FAIL mixed rules");
    for (const problem of mixed) console.error(`  ${problem}`);
    failed += 1;
  }
  checks += 1;

  // `--root` mode: consumer roots, walked from disk with sg public-layer
  // copies and ignored directories skipped.
  const tmp = mkdtempSync(join(tmpdir(), "sg-test-practice-"));
  try {
    const write = (path, body) => {
      const full = join(tmp, path);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, body);
    };
    // 1. a good consumer root passes.
    write("good/src/App.test.tsx", GOOD[0][1]);
    write("good/src/pages.test.tsx", GOOD[1][1]);
    const good = scanRoot(join(tmp, "good"));
    if (good.files.length === 2 && good.problems.length === 0) {
      console.log("ok   root: a good consumer root passes");
    } else {
      console.error(`FAIL root: good consumer root — files=${good.files.length} problems=${good.problems.length}`);
      for (const problem of good.problems) console.error(`  ${problem}`);
      failed += 1;
    }
    checks += 1;
    // 2. a consumer root with a multi-open test fails naming file and test.
    write("bad/src/bad.test.tsx", BAD[0][1]);
    const bad = scanRoot(join(tmp, "bad"));
    if (bad.problems.length === 1 && bad.problems[0].includes("src/bad.test.tsx") && bad.problems[0].includes("pages matrix")) {
      console.log("ok   root: a multi-open consumer test fails naming file and test");
    } else {
      console.error("FAIL root: bad consumer root was not reported");
      for (const problem of bad.problems) console.error(`  ${problem}`);
      failed += 1;
    }
    checks += 1;
    // 3. an sg public-layer copy inside the root is skipped (vendor/ and third_party/);
    //    ignored dirs (node_modules, dist, .nsh) are skipped; the consumer's own
    //    test beside the copy still fails.
    write("copy/vendor/nsh-solid-glass/src/sg/version.ts", 'export const SG_VERSION = "0.0.0";\n');
    write("copy/vendor/nsh-solid-glass/src/sg/bad.test.tsx", BAD[0][1]);
    write("copy/third_party/nsh-solid-glass/src/sg/version.ts", 'export const SG_VERSION = "0.0.0";\n');
    write("copy/third_party/nsh-solid-glass/App.test.tsx", BAD[0][1]);
    write("copy/src/App.test.tsx", GOOD[0][1]);
    write("copy/node_modules/pkg/x.test.ts", BAD[0][1]);
    write("copy/dist/x.test.ts", BAD[0][1]);
    write("copy/.nsh/x.test.ts", BAD[0][1]);
    const copy = scanRoot(join(tmp, "copy"));
    if (copy.files.length === 1 && copy.problems.length === 0 && copy.skipped.includes("vendor/nsh-solid-glass") && copy.skipped.includes("third_party/nsh-solid-glass")) {
      console.log("ok   root: an sg public-layer copy and ignored dirs are skipped");
    } else {
      console.error(`FAIL root: sg copy skip — files=${copy.files.length} skipped=${copy.skipped.join(",")}`);
      for (const problem of copy.problems) console.error(`  ${problem}`);
      failed += 1;
    }
    checks += 1;
    // 4. a consumer root without a directory exits 2 through the same
    //    `rootCheck` the CLI uses.
    const missingRoot = join(tmp, "missing");
    const missingCheck = rootCheck(missingRoot);
    const fileRoot = join(tmp, "good", "src", "App.test.tsx");
    const fileCheck = rootCheck(fileRoot);
    const goodCheck = rootCheck(join(tmp, "good"));
    if (
      !missingCheck.ok &&
      typeof missingCheck.message === "string" &&
      missingCheck.message.startsWith("test practice: root is not a directory:") &&
      !fileCheck.ok &&
      goodCheck.ok
    ) {
      console.log("ok   root: a missing root or a file root is not a directory (exit 2)");
    } else {
      console.error("FAIL root: missing/file root check");
      failed += 1;
    }
    checks += 1;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }

  if (failed > 0) {
    console.error(`test practice self-test: ${failed} failure(s)`);
    process.exit(1);
  }
  console.log(`check-test-practice self-test: ${checks} checks passed`);
  process.exit(0);
}

// ---- CLI ----

const rootArg = process.argv.indexOf("--root");
const root = resolve(rootArg >= 0 ? (process.argv[rootArg + 1] ?? ".") : join(here, ".."));

/** Directory a consumer root walk skips as a pinned copy of the sg public
 * layer: its top level holds `src/sg/version.ts` (`third_party/nsh-solid-glass`,
 * `vendor/nsh-solid-glass`). */
function isSgCopy(dir) {
  return existsSync(join(dir, "src", "sg", "version.ts"));
}

/**
 * Whether a consumer `--root` argument is a usable directory. Pure so the
 * self-test and `main()` share the same exit-2 decision: a missing or
 * non-directory root fails with exit 2 (`test practice: root is not a
 * directory: <root>`); a directory passes.
 *
 * @param {string} path resolved root path
 * @returns {{ ok: boolean, message?: string }}
 */
export function rootCheck(path) {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    return { ok: false, message: `test practice: root is not a directory: ${path}` };
  }
  return { ok: true };
}

function walk(rootDir, out) {
  for (const entry of readdirSync(rootDir, { withFileTypes: true })) {
    const full = join(rootDir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      if (isSgCopy(full)) continue;
      walk(full, out);
    } else if (entry.isFile() && /\.test\.tsx?$/.test(entry.name)) {
      out.push(full);
    }
  }
}

/**
 * Scan a consumer root from disk: every `*.test.ts`/`*.test.tsx` outside the
 * ignored directories and outside pinned sg public-layer copies.
 *
 * @param {string} rootDir absolute consumer root
 * @returns {{ files: string[], problems: string[], skipped: string[] }}
 */
export function scanRoot(rootDir) {
  const found = [];
  const skipped = [];
  const visitSkipped = (dir, rel) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (!entry.isDirectory()) continue;
      if (SKIP_DIRS.has(entry.name)) continue;
      if (isSgCopy(full)) {
        skipped.push(rel ? `${rel}/${entry.name}` : entry.name);
        continue;
      }
      visitSkipped(full, rel ? `${rel}/${entry.name}` : entry.name);
    }
  };
  visitSkipped(rootDir, "");
  walk(rootDir, found);
  const files = found.map((full) => ({
    path: relative(rootDir, full).split(sep).join("/"),
    source: readFileSync(full, "utf8"),
  }));
  return { files: files.map((file) => file.path), problems: practiceProblems({ files }), skipped };
}

function main() {
  const consumerMode = rootArg >= 0;
  if (consumerMode) {
    const check = rootCheck(root);
    if (!check.ok) {
      console.error(check.message);
      process.exit(2);
    }
    const { files, problems, skipped } = scanRoot(root);
    for (const problem of problems) console.error(problem);
    if (problems.length > 0) {
      console.error(`test practice: ${problems.length} problem(s) under ${root}; ${files.length} test files scanned`);
      process.exit(1);
    }
    const skipNote = skipped.length > 0 ? ` (${skipped.length} sg public-layer copy skipped: ${skipped.join(", ")})` : "";
    console.log(`test practice: clean — ${files.length} test files under ${root}, one app per test${skipNote}`);
    process.exit(0);
  }

  let repo;
  try {
    repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
  } catch {
    console.error("test practice: not a git repository");
    process.exit(2);
  }

  const tracked = execFileSync("git", ["ls-files", "-z", "*.test.ts", "*.test.tsx"], { cwd: repo, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
    .split("\0")
    .filter(Boolean)
    .map((file) => file.split(sep).join("/"))
    .filter(
      (file) =>
        !file.startsWith(".nsh/") &&
        !file.startsWith("node_modules/") &&
        !file.startsWith(".worktrees/") &&
        !file.startsWith(".git/"),
    );

  const files = [];
  let missing = 0;
  for (const path of tracked) {
    try {
      files.push({ path, source: readFileSync(resolve(repo, path), "utf8") });
    } catch {
      missing += 1;
      console.error(`${path}:0: [missing] tracked test file missing from the working tree`);
    }
  }

  const problems = practiceProblems({ files });
  for (const problem of problems) console.error(problem);
  if (problems.length > 0 || missing > 0) {
    console.error(`test practice: ${problems.length} problem(s), ${missing} missing test file(s); ${files.length} test files scanned`);
    process.exit(1);
  }
  console.log(`test practice: clean — ${files.length} test files, one app per test`);
  process.exit(0);
}

/** Whether this file is the invoked script: compares real paths, so a copy
 * under `/tmp` or a symlink resolves to the same target as `import.meta.url`
 * (Node resolves symlinks for `import.meta.url` but not for `argv[1]`; a
 * plain URL compare would make a copied/symlinked gate a silent no-op). */
function isInvoked() {
  const argv = process.argv[1];
  if (argv === undefined) return false;
  try {
    return realpathSync(resolve(argv)) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isInvoked()) {
  if (process.argv.includes("--self-test")) selfTest();
  if (process.argv.includes("--help")) {
    console.log("usage: node scripts/check-test-practice.mjs [--root <consumer-root>] [--self-test]");
    process.exit(0);
  }
  main();
}
