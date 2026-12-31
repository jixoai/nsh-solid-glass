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
 * Aliases: a simple binding of `test`/`it`/`describe` is followed. A `const`/
 * `let`/`var X = <expr>` whose expression is a direct marker (`const t = test;`,
 * `const skip = test.skip;`, `const d = describe.skip;`), a `?:` ternary chain
 * (`const pixelTest = target.idiom === "terminal" ? test.skip : test;`,
 * `const nativeSuite = target.macos ? describe : describe.skip;`), or a
 * logical fallback ending in a marker (`const t = cond && test.skip || test;`)
 * records `X` as a test alias (any branch references `test`/`it`) or describe
 * alias (any branch references `describe`); a named import alias from
 * `nsh/test` (`import { test as t, describe as d } from "nsh/test"`) is
 * recorded too. A call through a test alias (`pixelTest(`, `pixelTest.skip(`,
 * `pixelTest.only(`, `pixelTest.todo(`) is a test call for rules (a)-(d); a
 * describe alias is recognised as a describe binding (its callback is not a
 * test; literal `test(...)` calls inside it are scanned as usual and a loop
 * declaring aliased describes/tests stays allowed). A member such as `obj.test`
 * or `const foo = obj.test` is not a marker and is not an alias.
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
 *     (`import * as T from "nsh/test"; T.test(...)`), a computed member
 *     (`T["test"]`), a helper function that calls `test(` and an alias bound
 *     through a call (`const t = wrap(test)`) are not followed;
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
        tokens.push({ type: "regex", value: text.slice(i, k), start: i });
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
      tokens.push({ type: "string", value, start });
      i = j < text.length && text[j] === c ? j + 1 : j;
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
      tokens.push({ type: "template", value, dynamic, start });
      i = j;
      continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i + 1;
      while (j < text.length && /[\w$]/.test(text[j])) j += 1;
      tokens.push({ type: "word", value: text.slice(i, j), start: i });
      i = j;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i + 1;
      while (j < text.length && /[\w.]/.test(text[j])) j += 1;
      tokens.push({ type: "number", value: text.slice(i, j), start: i });
      i = j;
      continue;
    }
    if (/\s/.test(c)) {
      i += 1;
      continue;
    }
    tokens.push({ type: "punct", value: c, start: i });
    i += 1;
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
 * around a branch (`cond ? (test.skip) : test`) stay markers. */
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
    // A call or member call: `test(`, `test.skip(`, `test.bind(` — not a value.
    let j = k + 1;
    let memberOk = true;
    while (isPunct(tokens[j], ".") && isWord(tokens[j + 1])) {
      if (!["skip", "only", "todo", "each", "concurrent"].includes(tokens[j + 1].value)) memberOk = false;
      j += 2;
    }
    if (isPunct(tokens[j], "(") || (tokens[j] && tokens[j].type === "template")) continue;
    if (!memberOk) continue;
    if (stack.some((entry) => entry.call || entry.open !== "(")) continue;
    markers.push({ index: k, value: token.value });
  }
  return markers;
}

/** Named import aliases of `test`/`it`/`describe` from `"nsh/test"`
 * (`import { test as t, describe as d } from "nsh/test"`). Type-only
 * specifiers (`type test as t`) are skipped; namespace imports stay unfollowed. */
function collectImportAliases(tokens, aliases) {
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
      if (name && name.type === "word") {
        let aliasName = name.value;
        if (isWord(entry[1], "as") && entry[2] && entry[2].type === "word") aliasName = entry[2].value;
        if (name.value === "test" || name.value === "it") {
          if (aliasName !== name.value) aliases.test.add(aliasName);
        } else if (name.value === "describe") {
          if (aliasName !== name.value) aliases.describe.add(aliasName);
        }
      }
      k = end + 1;
    }
  }
}

/** End index (inclusive) of a `const|let|var X = <expr>` initializer at
 * `start`: up to the first `;` at bracket depth 0, an enclosing `}`/`)`, or
 * the next declaration keyword at depth 0 (`const t = test` without a
 * semicolon must not swallow the following statement). */
function aliasExprEnd(tokens, start) {
  let depth = 0;
  for (let j = start; j < tokens.length; j += 1) {
    const token = tokens[j];
    if (token.type === "punct") {
      if (token.value === "(" || token.value === "[" || token.value === "{") depth += 1;
      else if (token.value === ")" || token.value === "]" || token.value === "}") {
        if (depth === 0) return j - 1;
        depth -= 1;
      } else if (token.value === ";" && depth === 0) return j - 1;
      continue;
    }
    if (depth === 0 && j > start && token.type === "word") {
      if (["const", "let", "var", "function", "export", "import", "return", "if", "for", "while"].includes(token.value)) return j - 1;
    }
  }
  return tokens.length - 1;
}

/** File-level `const|let|var X = <expr>` bindings whose expression mentions
 * `test`/`it` (test alias) or `describe` (describe alias) as direct markers:
 * `const t = test`, `const skipTest = test.skip`,
 * `const pixelTest = target.idiom === "terminal" ? test.skip : test`,
 * `const nativeSuite = target.macos ? describe : describe.skip`,
 * `const t = cond && test.skip || test`. A binding that is reassigned later,
 * a call (`wrap(test)`, `test(...)`), an arrow/function, or a member
 * (`obj.test`) is not an alias (boundary). */
function collectAliases(tokens) {
  const aliases = { test: new Set(), describe: new Set() };
  collectImportAliases(tokens, aliases);
  for (let i = 0; i < tokens.length; i += 1) {
    const keyword = tokens[i];
    if (keyword.type !== "word" || (keyword.value !== "const" && keyword.value !== "let" && keyword.value !== "var")) continue;
    if (i > 0 && isPunct(tokens[i - 1], ".")) continue;
    const name = tokens[i + 1];
    if (!name || name.type !== "word") continue;
    if (!isPunct(tokens[i + 2], "=")) continue;
    const first = tokens[i + 3];
    if (!first || isPunct(first, "=") || isPunct(first, ">")) continue;
    const end = aliasExprEnd(tokens, i + 3);
    const expr = tokens.slice(i + 3, end + 1);
    // Arrows and function declarations are not alias values.
    const arrow = expr.some((token, k) => isPunct(token, "=") && isPunct(expr[k + 1], ">"));
    if (arrow || expr.some((token) => isWord(token, "function"))) continue;
    const markers = aliasMarkers(tokens, i + 3, end);
    if (markers.length === 0) continue;
    // A reassigned binding is not followed (boundary).
    const reassigned = [];
    for (let j = 0; j < tokens.length; j += 1) {
      if (!isWord(tokens[j], name.value)) continue;
      if (j > 0 && (isPunct(tokens[j - 1], ".") || isWord(tokens[j - 1], "const") || isWord(tokens[j - 1], "let") || isWord(tokens[j - 1], "var"))) continue;
      if (isPunct(tokens[j + 1], "=") && !isPunct(tokens[j + 2], "=") && !isPunct(tokens[j + 2], ">")) reassigned.push(j);
    }
    if (reassigned.length > 0) continue;
    if (markers.some((marker) => marker.value === "test" || marker.value === "it")) aliases.test.add(name.value);
    if (markers.some((marker) => marker.value === "describe")) aliases.describe.add(name.value);
  }
  return aliases;
}

/** The calls `test(...)`/`it(...)/test.skip/only` and calls through a
 * file-level test alias (`const pixelTest = … test …`) with the same optional
 * `.skip`/`.only`/`.todo` modifiers. Returns `{ start, name, line, end }`. */
function testCalls(tokens, aliases = { test: new Set(), describe: new Set() }) {
  const calls = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.type !== "word") continue;
    const literal = token.value === "test" || token.value === "it";
    const aliased = aliases.test.has(token.value);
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
    const aliases = collectAliases(tokens);
    const tests = testCalls(tokens, aliases);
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
    "aliased describe block with one open per test passes",
    `import { describe, open, test } from "nsh/test";
const nativeSuite = target.macos ? describe : describe.skip;
nativeSuite("native-only", () => {
  test("shows the panel", async () => {
    const app = await open("./App.tsx");
  });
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
    "loop declares aliased describe blocks with one open per test",
    `const nativeSuite = target.macos ? describe : describe.skip;
for (const mode of modes) {
  nativeSuite(\`mode \${mode}\`, () => {
    test("renders", async () => {
      const app = await open("./App.tsx");
    });
  });
}`,
  ],
  [
    "named import alias test and describe with one open passes",
    `import { describe as d, open, test as t } from "nsh/test";
d("suite", () => {
  t("renders", async () => {
    const app = await open("./App.tsx");
  });
});`,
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
    "aliased describe body calling open directly inside a loop",
    `const nativeSuite = target.macos ? describe : describe.skip;
for (const mode of modes) {
  nativeSuite("native-only", () => {
    const app = await open("./App.tsx");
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
