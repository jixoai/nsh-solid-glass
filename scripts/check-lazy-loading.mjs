#!/usr/bin/env node
/**
 * Lazy loading gate: the demo's page and specimen registries keep their
 * modules behind literal dynamic `import()` calls, and the publish script
 * runs the web boot script.
 *
 * Rules:
 *   (a) `src/pages/registry.tsx` statically imports no page module
 *       (`./Overview`, `./Controls`, …, `./showcase/*`); type-only imports are
 *       erased at compile time and allowed. Every page id in the `pages: [...]`
 *       inventory has a dynamic loader whose literal `import("./…")` reaches
 *       its module.
 *   (b) `src/preview/registry.tsx` statically imports no `./specimens/<group>`
 *       renderer module (only `./specimens/shared` for types); the group table's
 *       entry ids cover the manifest's `PREVIEW_ENTRIES` ids exactly once.
 *   (c) Every dynamic `import(` in either registry has a literal relative
 *       path (`import("./…")`) — a non-literal would defeat the web split.
 *   (d) `scripts/publish-pages.sh` invokes `scripts/web-boot.mjs` after staging
 *       the site; `.github/workflows/ci.yml` runs `scripts/web-boot.mjs
 *       --self-test` and this gate.
 *
 *   node scripts/check-lazy-loading.mjs              # scan this repo
 *   node scripts/check-lazy-loading.mjs --self-test  # prove the rules fire
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

// ---- token scanner (same strategy as scripts/check-kit-contracts.mjs) ----
// Import/export/require specifiers and dynamic `import(` calls are read from
// code tokens, so import-looking text inside a string or template literal is
// never a specifier, comments and regex literals are skipped (a regex such as
// `/\/\//` cannot mask the statement after it), and a template literal with
// an interpolation is marked `dynamic` (not a literal specifier).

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

/** Lex source code into tokens, skipping comments, keeping string/template
 * literal contents as single tokens and regex literals as `regex` tokens. */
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
        tokens.push({ type: "regex", value: text.slice(i, k) });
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

/** Strip line/block comments and blank string/template literal interiors,
 * keeping line structure. Used only for the structural inventory checks (ids,
 * keys) where the token scanner is not needed; the import/dynamic-import rules
 * use `codeTokens` directly. */
function stripComments(text) {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const n = text[i + 1];
    if (c === "/" && n === "/") {
      while (i < text.length && text[i] !== "\n") i += 1;
      continue;
    }
    if (c === "/" && n === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) {
        if (text[i] === "\n") out += "\n";
        i += 1;
      }
      i += 2;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      const quote = c;
      out += c;
      i += 1;
      while (i < text.length) {
        const ch = text[i];
        out += ch;
        i += 1;
        if (ch === "\\") {
          if (i < text.length) {
            out += text[i];
            i += 1;
          }
          continue;
        }
        if (ch === quote) break;
      }
      continue;
    }
    out += c;
    i += 1;
  }
  return out;
}

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) if (text[i] === "\n") line += 1;
  return line;
}

/** Split the tokens between a `{` and its matching `}` into specifier groups
 * (one per comma at depth 0). */
function clauseSpecifiers(tokens, open, close) {
  const groups = [];
  let current = [];
  let depth = 0;
  for (let j = open + 1; j < close; j += 1) {
    const k = tokens[j];
    if (k.type === "punct" && k.value === "{") depth += 1;
    else if (k.type === "punct" && k.value === "}") depth -= 1;
    else if (k.type === "punct" && k.value === "," && depth === 0) {
      groups.push(current);
      current = [];
      continue;
    }
    current.push(k);
  }
  if (current.length > 0) groups.push(current);
  return groups;
}

/** Whether a `{ … }` named import/export clause is fully type-only: every
 * specifier is an inline `type X` (or `type X as Y`) marker. A binding
 * literally named `type` (`{ type }`, `{ type as Y }`) is a value binding, not
 * a type specifier, so it is not type-only. Inline type specifiers in a mixed
 * clause are erased, while the value specifiers still count, so only an
 * all-type clause is skipped as type-only. */
function clauseTypeOnly(tokens, open, close) {
  const groups = clauseSpecifiers(tokens, open, close);
  if (groups.length === 0) return false;
  return groups.every((group) => {
    const first = group[0];
    if (!first || first.type !== "word" || first.value !== "type") return false;
    const second = group[1];
    // `type X` has a binding name after the marker; `type` alone or
    // `type as Y` is the binding named `type`.
    return Boolean(second && second.type === "word" && second.value !== "as");
  });
}

/** Every module specifier the source reaches, classified by form. Returns
 * `{ specifier, line, kind, typeOnly }` where:
 *   - `kind: "static"` — a static `import` (declaration or side-effect), a
 *     re-export (`export … from` / `export * from` / `export * as NS from`), or
 *     `require("…")`;
 *   - `kind: "dynamic"` — a dynamic `import(…)` call; `specifier` is the
 *     literal text when the argument is a single string literal or a
 *     no-interpolation template literal, and `null` when the argument is not a
 *     single literal (identifier, concatenation, template interpolation, call);
 *   - `typeOnly` — `import type …` / `export type …` or a clause where every
 *     specifier is inline `type`; erased at compile time.
 * A non-literal dynamic argument is reported with `specifier: null` so the
 * caller rejects it regardless of what the expression evaluates to. */
export function moduleRefs(source) {
  const tokens = codeTokens(source);
  const refs = [];
  const isPunct = (token, value) => Boolean(token) && token.type === "punct" && token.value === value;
  const isWord = (token, value) => Boolean(token) && token.type === "word" && token.value === value;
  /** `type` directly after `import`/`export` is the type-only keyword only
   * when a binding clause follows it (`{`, `*`, or a name other than `from`).
   * `import type, { X }` / `import type from "…"` have a binding named `type`
   * (a value binding), not a type-only marker. */
  const typeKeywordForm = (next) => {
    if (!next) return false;
    if (isPunct(next, "{") || isPunct(next, "*")) return true;
    return next.type === "word" && next.value !== "from";
  };
  const literalOf = (token) => {
    if (!token) return null;
    if (token.type === "string") return token.value;
    if (token.type === "template" && !token.dynamic) return token.value;
    return null;
  };
  const closeParenOf = (open) => {
    let depth = 0;
    for (let j = open; j < tokens.length && j < open + 200; j += 1) {
      if (isPunct(tokens[j], "(")) depth += 1;
      else if (isPunct(tokens[j], ")")) {
        depth -= 1;
        if (depth === 0) return j;
      }
    }
    return -1;
  };
  /** The `{ … }` clause after the keyword at `start`, with its matching close
   * index, or null when the statement is not a named clause. */
  const braceClause = (start, limit) => {
    let j = start;
    if (!isPunct(tokens[j], "{")) return null;
    let depth = 0;
    for (; j < limit; j += 1) {
      if (isPunct(tokens[j], "{")) depth += 1;
      else if (isPunct(tokens[j], "}")) {
        depth -= 1;
        if (depth === 0) return { open: start, close: j };
      }
    }
    return null;
  };
  /** Index of the `from` keyword ending a static import/export statement, or -1
   * (bounded, never crossing a statement). */
  const fromOf = (start) => {
    let depth = 0;
    for (let j = start; j < tokens.length && j < start + 400; j += 1) {
      const k = tokens[j];
      if (isPunct(k, "{")) depth += 1;
      else if (isPunct(k, "}")) depth -= 1;
      if (depth === 0 && isWord(k, "from")) return j;
      if (depth === 0 && (isPunct(k, ";") || isPunct(k, "="))) return -1;
      if (depth === 0 && j > start && k.type === "word" && (k.value === "import" || k.value === "export")) return -1;
    }
    return -1;
  };
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.type !== "word") continue;
    if (token.value === "require" && isPunct(tokens[i + 1], "(")) {
      const close = closeParenOf(i + 1);
      if (close < 0) continue;
      const arg = tokens[i + 2];
      if (close === i + 3) {
        const literal = literalOf(arg);
        if (literal !== null) refs.push({ specifier: literal, line: lineOf(source, token.start), kind: "static", typeOnly: false });
        else if (arg && (arg.type === "word" || arg.type === "template" || arg.type === "string")) refs.push({ specifier: null, line: lineOf(source, token.start), kind: "static", typeOnly: false });
      }
      i = close;
      continue;
    }
    if (token.value === "import") {
      const next = tokens[i + 1];
      if (isPunct(next, ".")) continue; // import.meta
      if (isPunct(next, "(")) {
        const close = closeParenOf(i + 1);
        if (close < 0) continue;
        const literal = close === i + 3 ? literalOf(tokens[i + 2]) : null;
        refs.push({ specifier: literal, line: lineOf(source, token.start), kind: "dynamic", typeOnly: false });
        i = close;
        continue;
      }
      const sideEffect = literalOf(next);
      if (sideEffect !== null) {
        refs.push({ specifier: sideEffect, line: lineOf(source, token.start), kind: "static", typeOnly: false });
        continue;
      }
      // `import [type] name, { … } from "…"` / `import [type] * as ns from "…"`
      let clauseStart = i + 1;
      let typeOnly = false;
      if (isWord(tokens[clauseStart], "type") && typeKeywordForm(tokens[clauseStart + 1])) {
        typeOnly = true;
        clauseStart += 1;
      }
      const fromIndex = fromOf(clauseStart);
      if (fromIndex < 0) continue;
      const spec = literalOf(tokens[fromIndex + 1]);
      if (spec === null) continue;
      if (!typeOnly) {
        const clause = braceClause(clauseStart, fromIndex) ?? (tokens[clauseStart] && tokens[clauseStart].type === "word" && isPunct(tokens[clauseStart + 1], "{") ? braceClause(clauseStart + 1, fromIndex) : null);
        if (clause) typeOnly = clauseTypeOnly(tokens, clause.open, clause.close);
      }
      refs.push({ specifier: spec, line: lineOf(source, token.start), kind: "static", typeOnly });
      continue;
    }
    if (token.value === "export") {
      let clauseStart = i + 1;
      let typeOnly = false;
      if (isWord(tokens[clauseStart], "type") && typeKeywordForm(tokens[clauseStart + 1])) {
        typeOnly = true;
        clauseStart += 1;
      }
      const next = tokens[clauseStart];
      if (!next || next.type !== "punct" || (next.value !== "*" && next.value !== "{")) continue;
      const fromIndex = fromOf(clauseStart);
      if (fromIndex < 0) continue;
      const spec = literalOf(tokens[fromIndex + 1]);
      if (spec === null) continue;
      if (!typeOnly && isPunct(next, "{")) {
        const clause = braceClause(clauseStart, fromIndex);
        if (clause) typeOnly = clauseTypeOnly(tokens, clause.open, clause.close);
      }
      refs.push({ specifier: spec, line: lineOf(source, token.start), kind: "static", typeOnly });
    }
  }
  return refs;
}

/** A literal specifier is a plain relative path: it starts `./` or `../` and
 * names a single module (no protocol, no query/hash-only tricks; a query or
 * hash suffix is not a module path the bundler splits). */
export function isPlainRelative(specifier) {
  return typeof specifier === "string" && /^\.\.?\/[A-Za-z0-9_@][A-Za-z0-9_@./-]*$/.test(specifier) && !specifier.includes("..", 2);
}

/** Rule (c): every dynamic `import(` in the source must be a literal relative
 * path. A non-literal argument (identifier, concatenation, template
 * interpolation, member call) is rejected; an absolute / bare / non-relative
 * literal is rejected too. */
export function dynamicImportProblems(source) {
  const problems = [];
  for (const ref of moduleRefs(source)) {
    if (ref.kind !== "dynamic") continue;
    if (ref.specifier === null) {
      problems.push({ rule: "non-literal-import", line: ref.line, message: "dynamic import must use a literal relative path (import(\"./Module\"))" });
    } else if (!isPlainRelative(ref.specifier)) {
      problems.push({ rule: "non-relative-import", line: ref.line, message: `dynamic import "${ref.specifier}" is not a plain relative module path` });
    }
  }
  return problems;
}

// Back-compat name used by earlier callers/self-tests.
export const dynamicImports = dynamicImportProblems;

/** Static (non-type) module refs that match a predicate. Re-exports
 * (`export … from`, `export * from`, `export * as NS from`) count too: they
 * statically pull the module into the bundle. Type-only imports and
 * fully-type-only specifier lists are erased and allowed. */
function staticValueRefs(source, predicate) {
  const hits = [];
  for (const ref of moduleRefs(source)) {
    if (ref.kind !== "static" || ref.typeOnly) continue;
    if (ref.specifier === null) {
      hits.push({ specifier: "(non-literal)", line: ref.line });
      continue;
    }
    if (!predicate(ref.specifier)) continue;
    hits.push({ specifier: ref.specifier, line: ref.line });
  }
  return hits;
}

/** Rule (a)+(c): the page registry. */
export function pageRegistryProblems(source) {
  const problems = [];
  const value = staticValueRefs(source, (spec) => /^\.\/(?:[A-Z][A-Za-z0-9-]*|showcase\/[A-Za-z0-9-]+)(?:\.[tj]sx?)?$/.test(spec));
  for (const hit of value) {
    problems.push({ rule: "static-page-import", line: hit.line, message: `static page import "${hit.specifier}"; load it with import(\"./…\") in a loader` });
  }
  // The page ids in the `pages: [...]` inventory.
  const code = stripComments(source);
  const start = code.indexOf("export const pages");
  const end = start >= 0 ? code.indexOf("\n];", start) : -1;
  if (start < 0 || end < 0) {
    problems.push({ rule: "pages-inventory", line: 1, message: "src/pages/registry.tsx: missing the exported pages inventory" });
    return problems;
  }
  const inventory = code.slice(start, end);
  const ids = [...inventory.matchAll(/\bpage\(\s*"([^"]+)"/g)].map((m) => m[1]);
  // The resource table: `<id>: pageResource(() => import("./Module")…`.
  const resourceStart = code.indexOf("const resources");
  const resourceEnd = resourceStart >= 0 ? code.indexOf("\n};", resourceStart) : -1;
  const resourceBlock = resourceStart >= 0 && resourceEnd >= 0 ? code.slice(resourceStart, resourceEnd) : "";
  for (const id of ids) {
    const key = /^[A-Za-z_$][\w$]*$/.test(id) ? `\\b${id}\\s*:` : `["']${id}["']\\s*:`;
    const entry = new RegExp(`${key}[^\\n]*pageResource\\(`, "m");
    const lineMatch = new RegExp(`${key}([^\\n]*)`).exec(resourceBlock);
    if (!entry.test(resourceBlock) || !lineMatch || !/import\(\s*["']\.\.?\//.test(lineMatch[1])) {
      problems.push({ rule: "page-loader", line: 1, message: `page "${id}" has no dynamic import loader` });
    }
  }
  for (const id of ["preloadPage", "lazyView"]) {
    if (!new RegExp(`\\b${id}\\b`).test(code)) problems.push({ rule: "page-preload", line: 1, message: `src/pages/registry.tsx: missing ${id}` });
  }
  for (const problem of dynamicImportProblems(source)) problems.push(problem);
  return problems;
}

/** The manifest's entry ids, parsed from `defineEntry({ id: "X"` and
 * `catalogEntry({ id: "X"` blocks in `src/preview/manifest.ts`. */
export function manifestEntryIds(manifestSource) {
  const code = stripComments(manifestSource);
  const block = code.slice(code.indexOf("export const PREVIEW_ENTRIES"));
  const ids = [...block.matchAll(/(?:defineEntry|catalogEntry)\(\{\s*\n?\s*id:\s*"([^"]+)"/g)].map((m) => m[1]);
  return ids;
}

/** Rule (b)+(c): the preview registry. */
export function previewRegistryProblems(source, manifestSource) {
  const problems = [];
  const value = staticValueRefs(source, (spec) => /^\.\/specimens\/(?!shared$)[A-Za-z0-9_-]+(?:\.[tj]sx?)?$/.test(spec));
  for (const hit of value) {
    problems.push({ rule: "static-specimen-import", line: hit.line, message: `static specimen import "${hit.specifier}"; load the group with import(\"./specimens/…\")` });
  }
  // The group table ids.
  const code = stripComments(source);
  const tableStart = code.indexOf("export const PREVIEW_RENDERER_GROUPS");
  const tableEnd = tableStart >= 0 ? code.indexOf("\n];", tableStart) : -1;
  if (tableStart < 0 || tableEnd < 0) {
    problems.push({ rule: "group-table", line: 1, message: "src/preview/registry.tsx: missing PREVIEW_RENDERER_GROUPS" });
    return problems;
  }
  const table = code.slice(tableStart, tableEnd);
  const seen = new Map();
  // Each entry is `{ name: "...", ids: [...], load: () => import("./specimens/x").then(...) }`.
  // Split on the entry boundaries so a missing or non-literal load cannot
  // borrow the next entry's import.
  const entries = table.split(/\},\s*\{/).map((part) => (part.startsWith("{") ? part : `{${part}`));
  for (const entry of entries) {
    const name = /name:\s*"([^"]+)"/.exec(entry)?.[1];
    if (!name) continue;
    const idsBlock = /ids:\s*\[([\s\S]*?)\]/.exec(entry)?.[1] ?? "";
    for (const id of [...idsBlock.matchAll(/"([^"]+)"/g)].map((m) => m[1])) {
      seen.set(id, (seen.get(id) ?? 0) + 1);
    }
    if (!/load:\s*\(\)\s*=>\s*import\(\s*["']\.\/specimens\/[A-Za-z0-9_-]+["']\s*(?:\.then\([^)]*\))?\s*\)/.test(entry)) {
      problems.push({ rule: "group-loader", line: lineOf(code, tableStart), message: `group "${name}" has no literal dynamic specimen import loader` });
    }
  }
  const manifestIds = manifestEntryIds(manifestSource);
  for (const id of manifestIds) {
    const count = seen.get(id) ?? 0;
    if (count === 0) problems.push({ rule: "group-coverage", line: 1, message: `manifest entry "${id}" is not in any preview renderer group` });
    if (count > 1) problems.push({ rule: "group-duplicate", line: 1, message: `manifest entry "${id}" appears in ${count} preview renderer groups; it must appear in exactly one` });
  }
  const manifestSet = new Set(manifestIds);
  for (const [id] of seen) {
    if (!manifestSet.has(id)) problems.push({ rule: "group-extra", line: 1, message: `preview renderer group id "${id}" is not a manifest entry` });
  }
  for (const id of ["previewRenderers", "rendererFor", "preloadSpecimen", "preloadSpecimenGroup"]) {
    if (!new RegExp(`\\b${id}\\b`).test(code)) problems.push({ rule: "preview-exports", line: 1, message: `src/preview/registry.tsx: missing ${id}` });
  }
  for (const problem of dynamicImportProblems(source)) problems.push(problem);
  return problems;
}

/** Rule (d): publish script and CI wire the boot script. */
export function publishProblems(publishScript, ciYaml) {
  const problems = [];
  const publish = stripShellComments(publishScript);
  if (!/\bnode\s+[^\n]*scripts\/web-boot\.mjs|\$\{?root\}?\/scripts\/web-boot\.mjs|\$root\/scripts\/web-boot\.mjs/.test(publish)) {
    problems.push({ rule: "publish-web-boot", line: 1, message: "scripts/publish-pages.sh must invoke scripts/web-boot.mjs on the staged site" });
  }
  if (!/web-boot\.mjs/.test(ciYaml) || !/web-boot\.mjs\s+--self-test/.test(ciYaml)) {
    problems.push({ rule: "ci-web-boot", line: 1, message: ".github/workflows/ci.yml must run node scripts/web-boot.mjs --self-test" });
  }
  if (!/check-lazy-loading\.mjs/.test(ciYaml)) {
    problems.push({ rule: "ci-gate", line: 1, message: ".github/workflows/ci.yml must run node scripts/check-lazy-loading.mjs" });
  }
  return problems;
}

function stripShellComments(text) {
  return text
    .split(/\r?\n/)
    .map((line) => {
      const hash = line.search(/(^|\s)#/);
      return hash >= 0 ? line.slice(0, hash) : line;
    })
    .join("\n");
}

function selfTest() {
  let failed = 0;
  let total = 0;
  const check = (name, condition, detail = "") => {
    total += 1;
    if (condition) console.log(`ok   ${name}`);
    else {
      console.error(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
      failed += 1;
    }
  };
  const goodPages = `
import type { IconName } from "../sg/Icon";
import { createLazyResource, lazyView } from "../lazy";
const resources = {
  preview: pageResource(() => import("./ComponentsPreview").then((m) => m.ComponentsPreviewPage)),
  overview: pageResource(() => import("./Overview").then((m) => m.Overview)),
  store: pageResource(() => import("./showcase/Store").then((m) => m.StorePage)),
};
export const pages = [
  page("preview", "a", "b", "c", "blocks", resources.preview),
  page("overview", "a", "b", "c", "blocks", resources.overview),
  page("store", "a", "b", "c", "blocks", resources.store),
];
export function preloadPage(id: string) { return resources[id]?.preload(); }
const lazyViewUsed = lazyView;
`;
  check("good page registry passes", pageRegistryProblems(goodPages).length === 0);
  check(
    "static page import is caught",
    pageRegistryProblems(`${goodPages}\nimport { Overview } from "./Overview";`).some((p) => p.rule === "static-page-import"),
  );
  check(
    "static showcase page import is caught",
    pageRegistryProblems(`${goodPages}\nimport { StorePage } from "./showcase/Store";`).some((p) => p.rule === "static-page-import"),
  );
  check(
    "type-only page import is allowed",
    pageRegistryProblems(`${goodPages}\nimport type { Overview } from "./Overview";`).length === 0,
  );
  check(
    "missing page loader is caught",
    pageRegistryProblems(goodPages.replace('  page("store", "a", "b", "c", "blocks", resources.store),\n', '  page("store", "a", "b", "c", "blocks", resources.store),\n  page("extra", "a", "b", "c", "blocks", resources.extra),\n')).some((p) => p.rule === "page-loader"),
  );
  check(
    "non-literal dynamic import is caught",
    pageRegistryProblems(goodPages.replace('import("./Overview")', 'import(path)')).some((p) => p.rule === "non-literal-import"),
  );
  check(
    "template dynamic import is caught",
    pageRegistryProblems(goodPages.replace('import("./Overview")', "import(`./${page}`)")).some((p) => p.rule === "non-literal-import"),
  );
  // Static re-exports of a page module statically bundle it: all forms caught.
  check(
    "named re-export from a page is caught",
    pageRegistryProblems(`${goodPages}\nexport { Overview } from "./Overview";`).some((p) => p.rule === "static-page-import"),
  );
  check(
    "aliased re-export from a page is caught",
    pageRegistryProblems(`${goodPages}\nexport { Overview as Screen } from "./Overview";`).some((p) => p.rule === "static-page-import"),
  );
  check(
    "wildcard re-export from a page is caught",
    pageRegistryProblems(`${goodPages}\nexport * from "./Overview";`).some((p) => p.rule === "static-page-import"),
  );
  check(
    "namespace re-export from a page is caught",
    pageRegistryProblems(`${goodPages}\nexport * as NS from "./Overview";`).some((p) => p.rule === "static-page-import"),
  );
  // Type-only forms are erased at compile time: allowed.
  check(
    "inline type specifier import from a page is allowed",
    pageRegistryProblems(`${goodPages}\nimport { type Overview } from "./Overview";`).length === 0,
  );
  check(
    "inline type specifier re-export from a page is allowed",
    pageRegistryProblems(`${goodPages}\nexport { type Overview } from "./Overview";`).length === 0,
  );
  check(
    "type-only re-export from a page is allowed",
    pageRegistryProblems(`${goodPages}\nexport type { Overview } from "./Overview";`).length === 0,
  );
  // A mixed clause (`{ type X, Y }`) still imports Y: caught.
  check(
    "mixed type/value import from a page is caught",
    pageRegistryProblems(`${goodPages}\nimport { type Foo, Overview } from "./Overview";`).some((p) => p.rule === "static-page-import"),
  );
  // A binding literally named `type` is a value binding, not a type-only marker.
  check(
    "binding named 'type' import from a page is caught",
    pageRegistryProblems(`${goodPages}\nimport { type } from "./Overview";`).some((p) => p.rule === "static-page-import"),
  );
  check(
    "binding named 'type' re-export from a page is caught",
    pageRegistryProblems(`${goodPages}\nexport { type } from "./Overview";`).some((p) => p.rule === "static-page-import"),
  );
  check(
    "aliased binding named 'type' import from a page is caught",
    pageRegistryProblems(`${goodPages}\nimport { type as Value } from "./Overview";`).some((p) => p.rule === "static-page-import"),
  );
  check(
    "default import named 'type' with a named clause from a page is caught",
    pageRegistryProblems(`${goodPages}\nimport type, { Overview } from "./Overview";`).some((p) => p.rule === "static-page-import"),
  );
  check(
    "default import named 'type' from a page is caught",
    pageRegistryProblems(`${goodPages}\nimport type from "./Overview";`).some((p) => p.rule === "static-page-import"),
  );
  // Non-literal dynamic import forms: concatenation, interpolation, identifier.
  check(
    "concatenated dynamic import is caught",
    pageRegistryProblems(goodPages.replace('import("./Overview")', 'import("./" + "Overview")')).some((p) => p.rule === "non-literal-import"),
  );
  check(
    "interpolated template dynamic import is caught",
    pageRegistryProblems(goodPages.replace('import("./Overview")', 'import(`./${"Overview"}`)')).some((p) => p.rule === "non-literal-import"),
  );
  check(
    "two-argument dynamic import is caught",
    pageRegistryProblems(goodPages.replace('import("./Overview")', 'import("./Overview", { with: { type: "json" } })')).some((p) => p.rule === "non-literal-import"),
  );
  // A non-relative literal is rejected even though it is a literal.
  check(
    "bare-specifier dynamic import is caught",
    pageRegistryProblems(goodPages.replace('import("./Overview")', 'import("Overview")')).some((p) => p.rule === "non-relative-import"),
  );
  // String/template interiors and regex literals are not code: not flagged.
  check(
    "string literal containing 'import(path)' is not flagged",
    pageRegistryProblems(`${goodPages}\nconst doc = "call import(path) here";\nconst tpl = \`import(\${name})\`;`).length === 0,
  );
  check(
    "regex literal containing slashes does not hide a dynamic import",
    pageRegistryProblems(`${goodPages}\nconst re = /\/\//;\nconst x = import(path);`).some((p) => p.rule === "non-literal-import"),
  );
  check(
    "regex literal containing slashes is not itself flagged",
    pageRegistryProblems(`${goodPages}\nconst re = /\/\//;`).length === 0,
  );
  check(
    "regex literal after an if header is not a dynamic import",
    pageRegistryProblems(`${goodPages}\nif (ready) /import(path)/.test(s);`).length === 0,
  );
  check(
    "regex literal after an if header does not hide a real dynamic import",
    pageRegistryProblems(`${goodPages}\nif (ready) /import(path)/.test(s);\nconst x = import(path);`).some((p) => p.rule === "non-literal-import"),
  );
  check(
    "regex literal after a while header is not a static import",
    pageRegistryProblems(`${goodPages}\nwhile (ready) /import("./Overview")/.test(s);`).length === 0,
  );
  check(
    "division after a call paren is not a regex literal",
    pageRegistryProblems(`${goodPages}\nconst half = count() / 2;\nconst x = import(path);`).some((p) => p.rule === "non-literal-import"),
  );
  check(
    "comment containing a dynamic import is not flagged",
    pageRegistryProblems(`${goodPages}\n// import(path) is not code\n/* import("./Overview") */`).length === 0,
  );

  const manifest = `
export const PREVIEW_ENTRIES: readonly PreviewEntry[] = [
  defineEntry({ id: "Button", category: "action" }),
  catalogEntry({ id: "Card", category: "display" }),
];
`;
  const goodPreview = `
import type { PreviewRenderer } from "./specimens/shared";
import { createLazyResource, lazyComponent } from "../lazy";
export const PREVIEW_RENDERER_GROUPS = [
  { name: "actions", ids: ["Button"], load: () => import("./specimens/actions").then((m) => m.actionRenderers) },
  { name: "display", ids: ["Card"], load: () => import("./specimens/display").then((m) => m.displayRenderers) },
];
export const previewRenderers = {};
export function rendererFor(id: string) { return previewRenderers[id]; }
export function preloadSpecimen(id: string) {}
export function preloadSpecimenGroup(name: string) {}
const lazyComponentUsed = lazyComponent;
`;
  check("good preview registry passes", previewRegistryProblems(goodPreview, manifest).length === 0);
  check(
    "static specimen import is caught",
    previewRegistryProblems(`${goodPreview}\nimport { actionRenderers } from "./specimens/actions";`, manifest).some((p) => p.rule === "static-specimen-import"),
  );
  check(
    "static re-export of a specimen map is caught",
    previewRegistryProblems(`${goodPreview}\nexport { actionRenderers } from "./specimens/actions";`, manifest).some((p) => p.rule === "static-specimen-import"),
  );
  check(
    "wildcard re-export of a specimen module is caught",
    previewRegistryProblems(`${goodPreview}\nexport * from "./specimens/display";`, manifest).some((p) => p.rule === "static-specimen-import"),
  );
  check(
    "inline type import from shared is allowed",
    previewRegistryProblems(`${goodPreview}\nimport { type PreviewRenderer as R } from "./specimens/shared";`, manifest).length === 0,
  );
  check(
    "concatenated specimen dynamic import is caught",
    previewRegistryProblems(goodPreview.replace('import("./specimens/display")', 'import("./specimens/" + "display")'), manifest).some((p) => p.rule === "non-literal-import"),
  );
  check(
    "commented-out specimen import is not flagged",
    previewRegistryProblems(`${goodPreview}\n// import { actionRenderers } from "./specimens/actions";`, manifest).length === 0,
  );
  check(
    "types-only shared specimen import is allowed",
    previewRegistryProblems(goodPreview, manifest).length === 0 && !staticValueRefs(goodPreview, (s) => s === "./specimens/shared").length,
  );
  check(
    "manifest entry missing from the group table is caught",
    previewRegistryProblems(goodPreview, manifest.replace('catalogEntry({ id: "Card"', 'catalogEntry({ id: "Table"')).some((p) => p.rule === "group-coverage"),
  );
  check(
    "duplicate group id is caught",
    previewRegistryProblems(goodPreview.replace('ids: ["Card"]', 'ids: ["Card", "Button"]'), manifest).some((p) => p.rule === "group-duplicate"),
  );
  check(
    "extra group id is caught",
    previewRegistryProblems(goodPreview.replace('ids: ["Card"]', 'ids: ["Card", "Ghost"]'), manifest).some((p) => p.rule === "group-extra"),
  );
  check(
    "non-literal specimen import is caught",
    previewRegistryProblems(goodPreview.replace('import("./specimens/display")', "import(group)"), manifest).some((p) => p.rule === "non-literal-import"),
  );

  const goodPublish = 'node "$root/scripts/web-boot.mjs" "$wt" || die "web-boot failed"';
  const goodCi = "run: node scripts/web-boot.mjs --self-test\nrun: node scripts/check-lazy-loading.mjs";
  check("publish + CI good passes", publishProblems(goodPublish, goodCi).length === 0);
  check(
    "publish script missing web-boot is caught",
    publishProblems("echo staged", goodCi).some((p) => p.rule === "publish-web-boot"),
  );
  check(
    "commented-out web-boot call is caught",
    publishProblems("# node scripts/web-boot.mjs \"$wt\"", goodCi).some((p) => p.rule === "publish-web-boot"),
  );
  check(
    "CI missing the web-boot self-test is caught",
    publishProblems(goodPublish, "run: node scripts/check-lazy-loading.mjs").some((p) => p.rule === "ci-web-boot"),
  );
  check(
    "CI missing the lazy gate is caught",
    publishProblems(goodPublish, "run: node scripts/web-boot.mjs --self-test").some((p) => p.rule === "ci-gate"),
  );
  if (failed > 0) {
    console.error(`lazy loading self-test: ${failed} failure(s)`);
    return 1;
  }
  console.log(`lazy loading self-test: ${total} checks passed`);
  return 0;
}

const invoked =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (invoked) {
  if (process.argv.includes("--self-test")) process.exit(selfTest());
  if (process.argv.includes("--help")) {
    console.log("usage: node scripts/check-lazy-loading.mjs [--self-test]");
    process.exit(0);
  }

  let repo;
  try {
    repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
  } catch {
    console.error("lazy loading: not a git repository");
    process.exit(2);
  }
  const read = (rel) => {
    const path = resolve(repo, rel);
    return existsSync(path) ? readFileSync(path, "utf8") : "";
  };
  const problems = [
    ...pageRegistryProblems(read("src/pages/registry.tsx")).map((p) => ({ file: "src/pages/registry.tsx", ...p })),
    ...previewRegistryProblems(read("src/preview/registry.tsx"), read("src/preview/manifest.ts")).map((p) => ({ file: "src/preview/registry.tsx", ...p })),
    ...publishProblems(read("scripts/publish-pages.sh"), read(".github/workflows/ci.yml")).map((p) => ({ file: "scripts", ...p })),
  ];
  if (problems.length > 0) {
    for (const problem of problems) console.error(`${problem.file}:${problem.line}: [lazy-loading] ${problem.message}`);
    console.error(`lazy loading: ${problems.length} hit(s)`);
    process.exit(1);
  }
  console.log("lazy loading: clean — page and specimen registries import only via literal dynamic imports, the group table covers the manifest, publish runs the boot script");
  process.exit(0);
}
