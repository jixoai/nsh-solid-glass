#!/usr/bin/env node
/**
 * i18n gate: en and zh-CN are complete and the demo has no bare copy.
 *
 * Rules:
 *   (a) Every `locales/**\/*.en.yml` key exists in the matching zh-CN files and
 *       vice versa; `%{name}` placeholders match per key; no value is empty.
 *   (b) `src/pages/**`, `src/preview/**` and `src/shell/**` (+ `App.tsx`) do
 *       not render bare user-visible strings: JSX text nodes, mixed JSX text
 *       beside expressions (including parenthesized copy such as `(beta)`),
 *       JSX expression children (`<Text>{"Install now"}</Text>`, template
 *       literals, ternaries), visible object-literal keys (`title`, `label`,
 *       `name`, `content`, … with string, template or ternary values) and
 *       visible props (`label`, `title`, `detail`, `description`,
 *       `placeholder`, `accessibilityLabel`, `value`, `name`, `alt`,
 *       `children`, etc.) must go through `t(...)`. Code snippets, token
 *       names, brand/version/technical names and pure symbols are
 *       allowlisted.
 *   (c) Every literal `t("key")` in app code exists in both locale maps.
 *
 *   node scripts/check-i18n.mjs              # scan tracked files + locales
 *   node scripts/check-i18n.mjs --self-test  # prove the rules fire
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

/** A tiny YAML reader for the locale tree: nested maps + scalar strings. */
export function parseLocaleYaml(text, fileName = "locale") {
  const root = {};
  const stack = [{ indent: -1, map: root }];
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index];
    if (!raw.trim() || raw.trim().startsWith("#")) continue;
    const match = /^(\s*)([^:#][^:]*?):(?:\s+(.*))?$/.exec(raw);
    if (!match) throw new Error(`${fileName}:${index + 1}: cannot parse YAML line: ${raw}`);
    const indent = match[1].length;
    const key = match[2].trim().replace(/^["']|["']$/g, "");
    const rest = match[3] ?? "";
    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) stack.pop();
    const parent = stack[stack.length - 1].map;
    if (rest === "" || rest.startsWith("#")) {
      const child = {};
      parent[key] = child;
      stack.push({ indent, map: child });
    } else if (/^[|>][+-]?\s*(?:#.*)?$/.test(rest.trim())) {
      // Block scalar (`|` literal, `>` folded), with optional chomping.
      const token = rest.trim().split(/\s/)[0];
      const folded = token.startsWith(">");
      const strip = token.includes("-");
      const body = [];
      let j = index + 1;
      let minIndent = Infinity;
      const collected = [];
      while (j < lines.length) {
        const line = lines[j];
        if (line.trim() === "") {
          collected.push({ blank: true });
          j += 1;
          continue;
        }
        const ind = line.length - line.trimStart().length;
        if (ind <= indent) break;
        minIndent = Math.min(minIndent, ind);
        collected.push({ blank: false, line });
        j += 1;
      }
      let text = "";
      for (let k = 0; k < collected.length; k += 1) {
        const item = collected[k];
        const piece = item.blank ? "" : item.line.slice(minIndent);
        if (k === 0) text = piece;
        else if (folded) text += piece === "" ? "\n" : (text.endsWith("\n") ? "" : " ") + piece;
        else text += "\n" + piece;
      }
      if (!strip) text += "\n";
      parent[key] = text;
      index = j - 1;
    } else {
      let value = rest.trim();
      if (!value.startsWith('"') && !value.startsWith("'")) {
        const hash = value.search(/\s#/);
        if (hash >= 0) value = value.slice(0, hash).trim();
      }
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\n/g, "\n");
      }
      if (key !== "_version") parent[key] = value;
    }
  }
  const flat = {};
  const walk = (prefix, node) => {
    for (const [key, value] of Object.entries(node)) {
      const full = prefix ? `${prefix}.${key}` : key;
      if (value && typeof value === "object") walk(full, value);
      else flat[full] = String(value);
    }
  };
  walk("", root);
  return flat;
}

export function localeOf(file) {
  const stem = basename(file).replace(/\.(ya?ml|json|toml)$/i, "");
  const dot = stem.lastIndexOf(".");
  return dot >= 0 ? stem.slice(dot + 1) : stem;
}

export function placeholdersOf(text) {
  return [...text.matchAll(/%\{([^}]+)\}/g)].map((m) => m[1]).sort();
}

/** Rule (a): key and placeholder parity between two locale maps. */
export function checkLocaleParity(locales) {
  const problems = [];
  const en = locales.en ?? {};
  const zh = locales["zh-CN"] ?? {};
  if (!locales.en) problems.push("locales: missing en translations");
  if (!locales["zh-CN"]) problems.push("locales: missing zh-CN translations");
  for (const key of Object.keys(en).sort()) {
    if (!(key in zh)) problems.push(`locales: key "${key}" is missing in zh-CN`);
    else if (placeholdersOf(en[key]).join("|") !== placeholdersOf(zh[key]).join("|")) {
      problems.push(`locales: placeholders differ for "${key}" (en ${placeholdersOf(en[key]).join(",") || "none"} vs zh-CN ${placeholdersOf(zh[key]).join(",") || "none"})`);
    }
  }
  for (const key of Object.keys(zh).sort()) {
    if (!(key in en)) problems.push(`locales: key "${key}" is missing in en`);
  }
  for (const [locale, map] of Object.entries(locales)) {
    for (const [key, value] of Object.entries(map)) {
      if (value.trim() === "") problems.push(`locales: "${key}" is empty in ${locale}`);
    }
  }
  return problems;
}

/** Strip comments while keeping strings and JSX text intact. */
export function stripComments(text) {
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
    if (c === "/") {
      // A regex literal may contain quotes (`/'/g`, `/"/g`); keep it intact so
      // it does not open a phantom string that swallows the rest of the file.
      const k = skipRegexLiteral(text, i);
      if (k > i) {
        out += text.slice(i, k);
        i = k;
        continue;
      }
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

/** Blank the bodies of string and template literals, keeping newlines, so
 * code inside them is never mistaken for JSX text. */
function maskStrings(code) {
  let out = "";
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      out += " ";
      i += 1;
      while (i < code.length) {
        const c = code[i];
        if (c === "\\") {
          out += "  ";
          i += 2;
          continue;
        }
        if (c === quote) {
          out += " ";
          i += 1;
          break;
        }
        out += c === "\n" ? "\n" : " ";
        i += 1;
      }
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

/** Skip a JS string or template literal starting at `i`, returning the index
 * after the closing quote (or code.length if unterminated). */
function skipStringLiteral(code, i) {
  const quote = code[i];
  let j = i + 1;
  while (j < code.length) {
    const ch = code[j];
    if (ch === "\\") {
      j += 2;
      continue;
    }
    if (ch === quote) return j + 1;
    j += 1;
  }
  return j;
}

/** Skip a JS regex literal starting at `i`, returning the index after its
 * flags, or -1 when `/` is division or a comment rather than a regex. A regex
 * may start where a value can begin (after an operator, delimiter or keyword)
 * but not after an operand end: identifier/number (unless a keyword), `)`,
 * `]`, `}`, a closing quote, a postfix `++`/`--` or a TypeScript non-null `!`
 * (`total! / 2`). Callers keep the regex verbatim so `<Tag>` inside it is
 * never read as JSX. */
function skipRegexLiteral(code, i) {
  if (code[i] !== "/") return -1;
  const next = code[i + 1];
  if (next === "/" || next === "*") return -1;
  // JSX closing (`</Tag>`) slash: a self-closing `/>` is consumed by the tag
  // parser, so a regex can legitimately start `/>/`.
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
  /** Does the operand before position `pos` end (so a `/` or unary `!`
   * there is postfix)? Keywords and opening punctuation do not end one. */
  const operandEnd = (pos) => {
    if (pos < 0) return false;
    const c = code[pos];
    if (c === "}" || c === ")" || c === "]" || c === '"' || c === "'" || c === "`") return true;
    if (c === "!") return true; // `a!! / 2` (postfix chain)
    if ((c === "+" || c === "-") && code[prevIndex(pos)] === c && operandEnd(prevIndex(prevIndex(pos)))) return true;
    if (/[\w$]/.test(c)) {
      const { word, member } = wordAt(pos);
      if (word && KEYWORDS.test(word) && !member) return false;
      return true;
    }
    return false;
  };
  const q = prevIndex(i);
  if (q >= 0) {
    const prev = code[q];
    if (prev === "!") {
      // TypeScript non-null `total! / 2` when an operand ends before the `!`
      // and it is not chained (`a!! / 2`); a unary `!` (`!/re/`, `return !/re/`)
      // starts an expression.
      const p = prevIndex(q);
      if (operandEnd(p) && !(p >= 0 && code[p] === "!" && !operandEnd(prevIndex(p)))) return -1;
    } else if (prev === ")" || prev === "]" || prev === "}" || prev === '"' || prev === "'" || prev === "`") {
      return -1;
    } else if (prev === "+" || prev === "-") {
      // Postfix `i++ / 2` / `i ++ / 2` is division; `a + /re/` is not.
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

const TECHNICAL = [
  /^\s*$/,
  /^[\s\d\p{P}\p{S}]+$/u,
  /^(?:Solid Glass|NSH 0\.10\.1|nsh 0\.10\.1 · live|⌘K|nsh|nsh\/base|nsh\.dev|web|Web|macOS|Windows|Linux|iOS|Android|GTK|GPUI|TUI|AppKit|UIKit|CSS|HTML|JSON|TSX|WASM|URL|API|ISO|oklch|light|dark|system|esc|B|I)$/,
  // Design/material token names and code identifiers shown as labels in specs.
  /^(?:panel|card|popover|primary|control|selected|ink|field \/ well|default|secondary|outline|destructive|trackStyle|indicatorStyle|renderPanel|onMessage|postMessage|message|\[data-slot=…\]|::before|::after|Ln \d+, Col \d+)$/,
  /^≥\s*\d+\s*pt$/, 
  // Component / API names used as labels in specimens.
  /^(?:Button|Badge|Card|Input|Textarea|Select|Combobox|Switch|Checkbox|Radio|RadioGroup|NumberInput|OtpInput|Slider|Progress|Tabs|Tab|Segmented|Accordion|Collapsible|Breadcrumb|Pagination|Dialog|AlertDialog|ConfirmDialog|Popover|Tooltip|HoverCard|Menu|DropdownMenu|ContextMenu|Sheet|Command|Toast|ToastStack|Table|DataTable|Tree|Carousel|ResizablePanelGroup|DockArea|RichEditor|DiffView|Editor|TextView|Image|Canvas|Shader|Video|WebView|Icon|Field|Chip|Btn|Kbd|Pane|Panel|Toolbar|ToolbarGroup|ToolbarSeparator|Toggle|ToggleGroup|Link|Avatar|AvatarGroup|List|Overlay|NumberFlow|BlurReveal|FluidHighlight|MorphSwitch|DatePicker|TimeField|Calendar|ColorPicker|ColorArea|ColorSlider|ColorField|ColorSwatch|ColorEyeDropper|AvatarGroup|NavStack|NavPage|TitleBar)$/,
  /^\d+(?:\.\d+)?\s*(?:MB|KB|GB|B|pt|px|ms|%|s)$/,
  // Technical/code-ish snippets (samples in code blocks, token names, URLs).
  /(?:=>|->|<\/|`\{|\bvar\(--|\bcolor-mix\(|\boklch\(|\brgba?\(|\bblur\(|\binset\s|\bradial-gradient|\blinear-gradient|\btoken\(|\bhttps?:\/\/|\.svg\b|\.png\b|\.json\b|\.tsx?\b|\bpx\b|\bms\b|\.\w+\(|\{\s*["']?[A-Za-z_]\w*["']?\s*[:,])/,
  /^[a-z0-9_./:-]+(?:\/|_)[a-z0-9_./:-]+$/i,
  // File/dir names, version prefixes, code snippets and CSS anatomy values.
  /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)+$/,
  /^(?:v|src|pages|sg|shell|theme|assets)$/,
  /^\$\s/,
  /\(\)/,
  /^\d+(?:\s+\d+){2,}/,
];

function allowedLiteral(value) {
  // Literal escapes (`\n`, `\"`) are not letters of the copy itself.
  const trimmed = value.replace(/\\([nrt])/g, " ").replace(/\\/g, "").trim();
  if (!/[A-Za-z\u4e00-\u9fff]/.test(trimmed)) return true;
  return TECHNICAL.some((pattern) => pattern.test(trimmed));
}

const VISIBLE_PROPS = [
  "label",
  "title",
  "detail",
  "subtitle",
  "description",
  "placeholder",
  "accessibilityLabel",
  "accessibilityHint",
  "aria-label",
  "empty",
  "emptyText",
  "closeLabel",
  "confirmLabel",
  "cancelLabel",
  "hint",
  "caption",
  "note",
  "summary",
  "message",
  "confirmText",
  "cancelText",
  "tooltip",
  "searchPlaceholder",
  "heading",
  "text",
  "actionLabel",
  "value",
  "name",
  "alt",
  "children",
];

/** Props whose bare lowercase-identifier value is a state/icon key, not copy
 * (`<Icon name="chevron-right" />`, `<AccordionItem value="appearance">`). */
const IDENTIFIER_PROPS = new Set(["name", "value"]);

/** A single lowercase identifier/kebab token: a key or icon name, not copy. */
function isCodeIdentifier(value) {
  return /^[a-z][A-Za-z0-9_-]*$/.test(value.trim());
}

/** Visible-looking prop names: the explicit list plus camelCase names ending
 * in a copy word (`closeTitle`, `loadingText`, `emptyMessage`…). */
const VISIBLE_PROP_RE = `(?:${VISIBLE_PROPS.join("|")}|[A-Za-z_$][\\w$]*(?:Label|Title|Text|Detail|Description|Placeholder|Message|Hint|Caption|Heading|Subtitle))`;

function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) if (text[i] === "\n") line += 1;
  return line;
}

/** Remove balanced `t("…")` / `tr("…")` calls, keeping other text. */
function scrubTranslationCalls(expression) {
  let out = "";
  let i = 0;
  const isCall = (pos) => /\b(?:t|tr|tx)\s*\($/.test(expression.slice(Math.max(0, pos - 6), pos + 1));
  while (i < expression.length) {
    if ((expression[i] === "t" || expression[i] === "r" || expression[i] === "x") && isCall(i + 1)) {
      // Find the call's opening parenthesis and its balanced closer, respecting strings.
      const open = expression.indexOf("(", i);
      let depth = 0;
      let j = open;
      while (j < expression.length) {
        const ch = expression[j];
        if (ch === '"' || ch === "'" || ch === "`") {
          const quote = ch;
          j += 1;
          while (j < expression.length && expression[j] !== quote) {
            if (expression[j] === "\\") j += 1;
            j += 1;
          }
        } else if (ch === "(") depth += 1;
        else if (ch === ")") {
          depth -= 1;
          if (depth === 0) {
            j += 1;
            break;
          }
        }
        j += 1;
      }
      // Keep any inner mapped text out of the scan; the call translates it.
      // Blank with the same length so reported offsets stay aligned with the
      // source expression (dedupe keys use them).
      out += expression.slice(i, j).replace(/[^\n]/g, " ");
      i = j;
      continue;
    }
    out += expression[i];
    i += 1;
  }
  return out;
}

/** A JSX open tag at `i` (`<Tag …>`, `<Tag … />`, `<>`), or null. Tag names
 * start uppercase (or are fragments). Outside a JSX body (`inJsx` false) the
 * `<` must sit in an expression-start context (or after a keyword like
 * `return`) and the tag must look like a tag, so a less-than comparison
 * (`count <Limit > 0`) is not misread as a tag. */
function readJsxOpenTag(code, i, inJsx = false, events = null) {
  if (code[i] !== "<") return null;
  if (code[i + 1] === ">") return { name: "", end: i + 2, selfClosing: false };
  const nameMatch = /^<([A-Z][\w.]*)/.exec(code.slice(i));
  if (!nameMatch) return null;
  const name = nameMatch[1];
  if (!inJsx) {
    let p = i - 1;
    while (p >= 0 && /[ \t\r\n]/.test(code[p])) p -= 1;
    if (p >= 0) {
      const prev = code[p];
      if (/[\w$)]/.test(prev)) {
        // After `return <Tag>` etc., allow; after an identifier/comparison,
        // a tag would need a space after the name (`<Limit > 0` ends with
        // `>` preceded by a space, which the attribute scan below rejects).
        const word = /([A-Za-z_$][\w$]*)$/.exec(code.slice(Math.max(0, p - 20), p + 1))?.[1] ?? "";
        if (!/^(?:return|yield|await|else|do|default|throw|new|typeof|void|case)$/.test(word)) return null;
      } else if (prev === '"' || prev === "'" || prev === "`") {
        return null;
      } else if (!/[=([{,;:?!&|>+\-*/%]/.test(prev)) {
        return null;
      }
    }
  }
  let j = i + 1 + name.length;
  let sawAttr = false;
  while (j < code.length) {
    const ch = code[j];
    if (ch === '"' || ch === "'") {
      sawAttr = true;
      j = skipStringLiteral(code, j);
      continue;
    }
    if (ch === "{") {
      sawAttr = true;
      if (events) {
        const b = scanJsBrace(code, j, events);
        if (!b) return null;
        j = b.end + 1;
      } else {
        const b = balancedBraces(code, j);
        if (!b) return null;
        j = b.end + 1;
      }
      continue;
    }
    if (ch === ">") {
      const selfClosing = j > 0 && code[j - 1] === "/";
      // `count <Limit > 0`: a bare tag name followed by whitespace and `>`
      // with a value/operator after it is a comparison, not a tag.
      if (!selfClosing && !sawAttr && j > i + 1 + name.length && /\s/.test(code[j - 1])) {
        const rest = code.slice(j + 1);
        if (/^\s*(?:[0-9=!&|?+\-*/%)]|<(?:[^/A-Z]|$))/.test(rest)) return null;
        if (/^\s*(?:[A-Za-z_$][\w$]*\s*(?:[=+\-*/%&|?]|>(?![A-Za-z/])))/.test(rest)) return null;
        if (/^\s*[):,;.]/.test(rest)) return null;
      }
      return { name, end: j + 1, selfClosing };
    }
    if (!/[A-Za-z0-9_:.\-/$=\s]/.test(ch)) return null;
    if (!/\s/.test(ch)) sawAttr = true;
    j += 1;
  }
  return null;
}

/** A JSX closing tag at `i` (`</Tag>` or `</>`), or null. */
function readJsxCloseTag(code, i) {
  if (code[i] !== "<" || code[i + 1] !== "/") return null;
  const m = /^<\/([A-Z][\w.]*)?\s*>/.exec(code.slice(i));
  return m ? { name: m[1] ?? "", end: i + m[0].length } : null;
}

const blankJsxSpan = (code, from, to) => {
  let out = "";
  for (let k = from; k < to; k += 1) out += code[k] === "\n" ? "\n" : " ";
  return out;
};

/** Walk one JSX element from `open` (direct `{…}` children and text
 * segments), recursing into nested elements and into `{…}` expressions that
 * carry JSX. Offsets are absolute in `code`. Quotes in JSX text are text,
 * not string delimiters. Returns the index after the closing tag. */
function scanJsxElement(code, open, events) {
  if (open.selfClosing) return open.end;
  let j = open.end;
  let textStart = j;
  let prevExpr = false;
  let sawExpr = false;
  const flushText = (end, nextIsExpr) => {
    if (end > textStart) {
      const text = code.slice(textStart, end);
      if (text.trim()) {
        events.texts.push({ text, index: textStart, mixed: prevExpr || nextIsExpr || sawExpr });
      }
    }
  };
  while (j < code.length) {
    const ch = code[j];
    if (ch === "{") {
      flushText(j, true);
      const braces = scanJsBrace(code, j, events);
      if (!braces) return code.length;
      events.childExprs.push({ expression: code.slice(j + 1, braces.end), start: j, remainder: braces.out });
      prevExpr = true;
      sawExpr = true;
      textStart = braces.end + 1;
      j = braces.end + 1;
      continue;
    }
    if (ch === "<") {
      const close = readJsxCloseTag(code, j);
      if (close) {
        flushText(j, false);
        return close.end;
      }
      const nested = readJsxOpenTag(code, j, true, events);
      if (nested) {
        flushText(j, false);
        j = scanJsxElement(code, nested, events);
        prevExpr = false;
        textStart = j;
        continue;
      }
    }
    j += 1;
  }
  flushText(code.length, false);
  return code.length;
}

/** Walk a `{…}` JS expression starting at `open` (matching `}`), skipping JS
 * strings, recursing into nested JSX elements (their inner copy goes to
 * `events`), and returning the expression with JSX subtrees masked. */
function scanJsBrace(code, open, events) {
  let depth = 0;
  let i = open;
  let out = "";
  while (i < code.length) {
    const ch = code[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      const end = skipStringLiteral(code, i);
      out += code.slice(i, end);
      i = end;
      continue;
    }
    if (ch === "/") {
      // Regex literal: keep it intact so `<Tag>` inside it is not JSX.
      const k = skipRegexLiteral(code, i);
      if (k > i) {
        out += code.slice(i, k);
        i = k;
        continue;
      }
    }
    if (ch === "<") {
      const tag = readJsxOpenTag(code, i, false, events);
      if (tag) {
        const end = scanJsxElement(code, tag, events);
        out += blankJsxSpan(code, i, end);
        i = end;
        continue;
      }
    }
    if (ch === "{") {
      depth += 1;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "}") {
      depth -= 1;
      if (depth === 0) return { end: i, out };
      out += ch;
      i += 1;
      continue;
    }
    out += ch;
    i += 1;
  }
  return null;
}

/** Walk code for real JSX elements in a [start, end) range, skipping string
 * literals first, collecting inner texts/expressions and returning the range
 * with JSX subtrees masked (strings preserved). */
function scanRangeForEvents(code, start, end, events) {
  let out = "";
  let i = start;
  while (i < end) {
    const ch = code[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      const stop = Math.min(skipStringLiteral(code, i), end);
      out += code.slice(i, stop);
      i = stop;
      continue;
    }
    if (ch === "/") {
      // Regex literal: keep it intact so `<Tag>` inside it is not JSX and does
      // not swallow the code after it (`const re = /<Tag>/;`).
      const stop = Math.min(skipRegexLiteral(code, i), end);
      if (stop > i) {
        out += code.slice(i, stop);
        i = stop;
        continue;
      }
    }
    if (ch === "<") {
      const open = readJsxOpenTag(code, i, false, events);
      if (open) {
        const stop = Math.min(scanJsxElement(code, open, events), end);
        out += blankJsxSpan(code, i, stop);
        i = stop;
        continue;
      }
    }
    out += ch;
    i += 1;
  }
  return out;
}

/** Walk the whole file for real JSX elements (strings skipped first so a
 * `<Tag>` inside a string is never read as an element). */
function scanCodeForEvents(code, events) {
  scanRangeForEvents(code, 0, code.length, events);
}

/** Literal strings inside an expression, excluding those inside `t(...)`. */
function literalsInExpression(expression) {
  const scrubbed = scrubTranslationCalls(expression);
  const found = [];
  const regex = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
  for (const match of scrubbed.matchAll(regex)) {
    let value = match[1] ?? match[2] ?? match[3] ?? "";
    if (!value) continue;
    const before = scrubbed.slice(Math.max(0, match.index - 24), match.index).trimEnd();
    // Comparison operands (`kind < "m"`, `a <Limit > "x"`), state/type
    // comparisons, token references and style literals are code, not copy.
    // `=>` (arrow bodies) ends with `>` and is not a comparison.
    if (/(?:===|!==|<=|>=|==|!=|<|>)$/.test(before) && !/=>$/.test(before)) continue;
    if (/(?:token\(|icon=|name=|kind=|tone=|placement=|align=|type=)$/.test(before)) continue;
    // A state setter token (`videoState.set("ready")`): only a short lowercase
    // identifier is state; a sentence set by the app is still copy.
    if (/\.set\($/.test(before) && /^[a-z][A-Za-z0-9_-]*$/.test(value)) continue;
    // Style object values (`style={{ objectFit: "cover", flexDirection: "row" }}`),
    // only within a style attribute/object context.
    const context = scrubbed.slice(Math.max(0, match.index - 600), match.index);
    if (/(?:style|[A-Za-z]Style)\s*[=:]/.test(context) && /(?:^|[{,\s])(?:width|height|minWidth|minHeight|maxWidth|maxHeight|objectFit|flexDirection|flexWrap|alignItems|alignSelf|justifyContent|position|overflow|overflowX|overflowY|fontWeight|display|textAlign|textDecoration|whiteSpace|resize|pointerEvents|userSelect|cursor|borderStyle|textTransform|writingMode|mixBlendMode|visibility)\s*:\s*$/.test(before)) continue;
    // A template that only composes expressions and separators is not copy
    // (e.g. `${label} · ${state}` or `v${version}` / `r${radius}`).
    if (match[3] !== undefined) {
      const literalText = value.replace(/\$\{[^}]*\}/g, "");
      if (!/[A-Za-z\u4e00-\u9fff]/.test(literalText)) continue;
      // A single-letter prefix/suffix beside an interpolation (`v${version}`,
      // `r${radius}`) is a technical value, not copy.
      if (/^[<>≤≥=]?\s*(?:pt|px|ms|s|%)?\s*$/.test(literalText)) continue;
      if (/\$\{/.test(value) && !/[A-Za-z\u4e00-\u9fff]/.test(literalText.replace(/^[vVrR]|[vVrR]$/g, ""))) continue;
    }
    found.push({ value, index: match.index });
  }
  return found;
}

/** The balanced `{...}` starting at `open` in raw code, respecting strings. */
function balancedBraces(code, open) {
  let depth = 0;
  let i = open;
  while (i < code.length) {
    const ch = code[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      i += 1;
      while (i < code.length && code[i] !== quote) {
        if (code[i] === "\\") i += 1;
        i += 1;
      }
    } else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return { start: open, end: i };
    }
    i += 1;
  }
  return null;
}

/** Visible object-literal keys whose string/template/ternary value is copy. */
const OBJECT_COPY_KEYS = [
  "title",
  "label",
  "detail",
  "description",
  "subtitle",
  "text",
  "message",
  "summary",
  "hint",
  "caption",
  "placeholder",
  "note",
  "heading",
  "actionLabel",
  "closeTitle",
  "name",
  "content",
];

/** The end of an object-literal value starting at `start`: the next top-level
 * `,` or `}` (or newline outside brackets), respecting strings and nesting. */
function expressionEnd(code, start) {
  let depth = 0;
  let i = start;
  while (i < code.length) {
    const ch = code[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      i += 1;
      while (i < code.length && code[i] !== quote) {
        if (code[i] === "\\") i += 1;
        i += 1;
      }
      i += 1;
      continue;
    }
    if (ch === "(" || ch === "[" || ch === "{") depth += 1;
    else if (ch === ")" || ch === "]" || ch === "}") {
      if (depth === 0) return i;
      depth -= 1;
    } else if ((ch === "," || ch === ";") && depth === 0) return i;
    else if (ch === "\n" && depth === 0) {
      // A newline ends the value unless the expression continues: the next
      // line starts with a ternary/operator/closer, or the value ends with an
      // operator (`title: ready\n  ? "Ready"\n  : "Idle"`).
      let j = i + 1;
      while (j < code.length && /\s/.test(code[j])) j += 1;
      const before = code.slice(start, i).trimEnd();
      const next = code[j];
      const continues =
        /[?:+\-*/%&|^!<>=.]$/.test(before) ||
        (next !== undefined && /[?:+\-*/%&|^.)\]]/.test(next));
      if (continues) {
        i += 1;
        continue;
      }
      return i;
    }
    i += 1;
  }
  return i;
}

/** Rule (b): bare user-visible strings in one app source file. */
export function checkAppSource(text, file) {
  const problems = [];
  const code = stripComments(text);
  // Report each copy once per source location: the file-level element walk
  // and the prop/object expression scans both reach JSX nested in an attribute
  // or object value, while two identical siblings on one line are distinct
  // occurrences with distinct offsets.
  const seen = new Set();
  const pushProblem = (offset, problem) => {
    const key = `${offset}\u0000${problem.message}`;
    if (seen.has(key)) return;
    seen.add(key);
    problems.push(problem);
  };
  const reportText = (node) => {
    const trimmed = node.text.trim();
    if (!trimmed) return;
    if (/=>|;\n|\b(?:const|let|import|return|function)\b/.test(trimmed)) return;
    if (/^&\s*\w+$/.test(trimmed) || /\?\s*\(/.test(trimmed) || /\)\s*:/.test(trimmed) || /^\d+\s*&&/.test(trimmed)) return;
    if (/^(?:as|extends|keyof)\b/.test(trimmed)) return;
    if (node.mixed) {
      // Code next to a brace (`} catch`, `},\n defineEntry(`) and ternary
      // operators are not copy; a trailing copy question mark (`ready?`) is.
      if (/^(?:catch|else|finally|while|do|try)\b/.test(trimmed)) return;
      if (/^[\s,.;:!?，。；：！？、·—–-]+$/.test(trimmed)) return;
      if (trimmed.includes("\n") || /^\s*[?:]/.test(trimmed) || /\s[?:]\s/.test(trimmed) || /^[,.\]:)]/.test(trimmed) || /\w+\s*\($/.test(trimmed)) return;
    }
    if (allowedLiteral(trimmed)) return;
    pushProblem(node.index, {
      line: lineAt(code, node.index),
      message: `bare JSX text "${trimmed.slice(0, 60)}"; use t()`,
    });
  };
  const reportEventLiterals = (events) => {
    for (const node of events.texts) reportText(node);
    for (const child of events.childExprs) {
      if (/^\s*$/.test(child.remainder)) continue;
      for (const entry of literalsInExpression(child.remainder)) {
        if (allowedLiteral(entry.value)) continue;
        pushProblem(child.start + entry.index, {
          line: lineAt(code, child.start),
          message: `bare JSX expression "${entry.value.slice(0, 60)}"; use t()`,
        });
      }
    }
  };
  // Real JSX elements in the file: plain text nodes, text beside expressions
  // (`Release {version} (beta)`) and direct/nested expression children
  // (`{"Install now"}`, consecutive children, ternaries including JSX).
  const jsx = { texts: [], childExprs: [] };
  scanCodeForEvents(code, jsx);
  reportEventLiterals(jsx);
  // Copy carried in object literals: `{ title: "Desktop", description: … }`,
  // including `name`/`content` keys and template or ternary values.
  const objectRe = new RegExp(`\\b(${OBJECT_COPY_KEYS.join("|")})\\s*:\\s*`, "g");
  for (const match of code.matchAll(objectRe)) {
    const key = match[1];
    const start = match.index + match[0].length;
    const ch = code[start];
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      let end = start + 1;
      while (end < code.length && code[end] !== quote && code[end] !== "\n") {
        if (code[end] === "\\") end += 1;
        end += 1;
      }
      if (code[end] !== quote) continue;
      // A TypeScript string-literal union (`"ok" | "warn"`) is a type, not copy.
      let nextChar = end + 1;
      while (nextChar < code.length && /\s/.test(code[nextChar])) nextChar += 1;
      if (code[nextChar] === "|" || code[nextChar] === "&") continue;
      const literal = code.slice(start + 1, end);
      if (!literal || allowedLiteral(literal)) continue;
      // A locale key stored in data (`label: "forms.anatomy.fill"`) is not copy;
      // it is translated by the renderer.
      if (/^[a-z][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+)+$/.test(literal)) continue;
      if ((key === "name" || key === "content") && isCodeIdentifier(literal)) continue;
      pushProblem(start, {
        line: lineAt(code, match.index),
        message: `bare ${key} literal "${literal.slice(0, 60)}"; use t()`,
      });
      continue;
    }
    // Ternary or template expression value: `title: ready ? "Ready" : "Idle"`.
    const end = expressionEnd(code, start);
    const expression = code.slice(start, end);
    if (!/[?:`'"\n]/.test(expression)) continue;
    // A TypeScript union of string literal types (`"ok" | "warn"`) is a type
    // annotation, not copy.
    if (/^[\s|&,.]*$/.test(expression.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g, ""))) continue;
    const events = { texts: [], childExprs: [] };
    const remainder = scanRangeForEvents(code, start, end, events);
    reportEventLiterals(events);
    for (const entry of literalsInExpression(remainder)) {
      if (allowedLiteral(entry.value)) continue;
      if ((key === "name" || key === "content") && isCodeIdentifier(entry.value)) continue;
      if (/^[a-z][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+)+$/.test(entry.value)) continue;
      pushProblem(start + entry.index, {
        line: lineAt(code, match.index),
        message: `bare ${key} literal "${entry.value.slice(0, 60)}"; use t()`,
      });
    }
  }
  // Visible prop literals and expressions. Expressions are scanned with a
  // balanced brace walk so nested JSX and object styles do not leak in.
  const propsRe = new RegExp(`\\b(${VISIBLE_PROP_RE})\\s*=\\s*`, "g");
  for (const match of code.matchAll(propsRe)) {
    const prop = match[1];
    let cursor = match.index + match[0].length;
    while (cursor < code.length && /\s/.test(code[cursor])) cursor += 1;
    const ch = code[cursor];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let end = cursor + 1;
      while (end < code.length && code[end] !== quote && code[end] !== "\n") {
        if (code[end] === "\\") end += 1;
        end += 1;
      }
      const literal = code.slice(cursor + 1, end);
      if ((IDENTIFIER_PROPS.has(prop) && isCodeIdentifier(literal)) || allowedLiteral(literal)) continue;
      pushProblem(cursor, {
        line: lineAt(code, match.index),
        message: `bare ${prop}="${literal.slice(0, 60)}"; use t()`,
      });
      continue;
    }
    if (ch !== "{") continue;
    const events = { texts: [], childExprs: [] };
    const braces = scanJsBrace(code, cursor, events);
    if (!braces) continue;
    const remainder = braces.out;
    reportEventLiterals(events);
    for (const entry of literalsInExpression(remainder)) {
      if ((IDENTIFIER_PROPS.has(prop) && isCodeIdentifier(entry.value)) || allowedLiteral(entry.value)) continue;
      pushProblem(cursor + entry.index, {
        line: lineAt(code, match.index),
        message: `bare ${prop} string "${entry.value.slice(0, 60)}"; use t()`,
      });
    }
  }
  return problems;
}

/** Rule (c): literal t("key") keys exist in both maps. */
export function checkUsedKeys(text, locales) {
  const problems = [];
  const code = stripComments(text);
  for (const match of code.matchAll(/\bt\(\s*"([^"]+)"/g)) {
    const key = match[1];
    if (!(key in (locales.en ?? {}))) problems.push({ line: lineAt(code, match.index), message: `t("${key}") is missing from en` });
    if (!(key in (locales["zh-CN"] ?? {}))) problems.push({ line: lineAt(code, match.index), message: `t("${key}") is missing from zh-CN` });
  }
  return problems;
}

function selfTest() {
  let failed = 0;
  let total = 0;
  const check = (name, condition) => {
    total += 1;
    if (condition) console.log(`ok   ${name}`);
    else {
      console.error(`FAIL ${name}`);
      failed += 1;
    }
  };
  const good = { en: { "a.b": "Hello %{name}", "a.c": "One" }, "zh-CN": { "a.b": "你好 %{name}", "a.c": "一" } };
  const missing = { en: { "a.b": "Hello", "a.c": "One" }, "zh-CN": { "a.b": "你好" } };
  const placeholders = { en: { "a.b": "Hello %{name}" }, "zh-CN": { "a.b": "你好 %{who}" } };
  check("locale parity good", checkLocaleParity(good).length === 0);
  check("locale parity missing", checkLocaleParity(missing).length === 1);
  check("locale placeholder mismatch", checkLocaleParity(placeholders).length === 1);
  const yaml = parseLocaleYaml("a:\n  b: Hello %{name}\n  c: \"A: B\"\n");
  check("yaml parser", yaml["a.b"] === "Hello %{name}" && yaml["a.c"] === "A: B");
  check("bare JSX text flagged", checkAppSource('const x = <Text>Install now</Text>;', "src/pages/A.tsx").length === 1);
  check("translated JSX text allowed", checkAppSource('const x = <Text>{t("a.b")}</Text>;', "src/pages/A.tsx").length === 0);
  check("bare label prop flagged", checkAppSource('<Btn label="Install" />', "src/pages/A.tsx").length === 1);
  check("translated label allowed", checkAppSource('<Btn label={t("a.b")} />', "src/pages/A.tsx").length === 0);
  check("expression bare string flagged", checkAppSource('<Chip label={ready ? "Ready" : "Idle"} />', "src/pages/A.tsx").length === 2);
  check("technical literal allowed", checkAppSource('<Chip label="NSH 0.10.1" /><Text>nsh/base</Text>', "src/pages/A.tsx").length === 0);
  check("component name label allowed", checkAppSource('<Chip label="Popover" />', "src/pages/A.tsx").length === 0);
  check("mixed JSX text flagged", checkAppSource('<Text>Release {version} now</Text>', "src/pages/A.tsx").length === 2);
  check("mixed JSX text with parentheses flagged", checkAppSource('<Text>Release {version} (beta)</Text>', "src/pages/A.tsx").length === 2);
  check("trailing mixed JSX text flagged", checkAppSource('<Text>{t("a.b")} (beta)</Text>', "src/pages/A.tsx").length === 1);
  check("JSX expression child string flagged", checkAppSource('<Text>{"Install now"}</Text>', "src/pages/A.tsx").length === 1);
  check("JSX expression child with spaces flagged", checkAppSource('<Text>{ "Install now" }</Text>', "src/pages/A.tsx").length === 1);
  check("JSX expression child template flagged", checkAppSource("<Text>{`Install now`}</Text>", "src/pages/A.tsx").length === 1);
  check("JSX expression child ternary flagged", checkAppSource('<Text>{ready ? "Yes" : "No"}</Text>', "src/pages/A.tsx").length === 2);
  check("translated expression child allowed", checkAppSource('<Text>{t("a.b")}</Text>', "src/pages/A.tsx").length === 0);
  check("code expression child allowed", checkAppSource('<Text>{String(x)}</Text>', "src/pages/A.tsx").length === 0);
  check("translated ternary child allowed", checkAppSource('<Text>{ready ? t("a.b") : t("a.c")}</Text>', "src/pages/A.tsx").length === 0);
  check("code sample expression allowed", checkAppSource('<Text>{"\\"dark\\": {\\n  \\"card\\": \\"oklch(0.31 0 0 / 46%)\\"\\n}"}</Text>', "src/pages/A.tsx").length === 0);
  check("object name/content copy flagged", checkAppSource('const row = { name: "Desktop", content: "Runs natively" };', "src/pages/A.tsx").length === 2);
  check("object ternary value flagged", checkAppSource('const row = { title: ready ? "Ready" : "Idle" };', "src/pages/A.tsx").length === 2);
  check("object template value flagged", checkAppSource("const row = { title: `Ready` };", "src/pages/A.tsx").length === 1);
  check("object technical name allowed", checkAppSource('const row = { name: "macOS", label: "Popover", content: "desktop" };', "src/pages/A.tsx").length === 0);
  check("object locale key content allowed", checkAppSource('const row = { content: "forms.anatomy.fill" };', "src/pages/A.tsx").length === 0);
  check("object type union allowed", checkAppSource('type T = { title: "ok" | "bad" };', "src/pages/A.tsx").length === 0);
  check("value/name/alt props flagged", checkAppSource('<Text value="Ready" name="Desktop" />', "src/pages/A.tsx").length === 2);
  check("alt prop flagged", checkAppSource('<Image alt="Dashboard preview" />', "src/pages/A.tsx").length === 1);
  check("children prop flagged", checkAppSource('<Card children="Runs natively" />', "src/pages/A.tsx").length === 1);
  check("children expression flagged", checkAppSource('<Card>{"Runs natively"}</Card>', "src/pages/A.tsx").length === 1);
  check("identifier name/value props allowed", checkAppSource('<Icon name="folder" /><AccordionItem value="inbox">{t("a.b")}</AccordionItem>', "src/pages/A.tsx").length === 0);
  check("icon name prop allowed", checkAppSource('<Icon name="chevron-right" />', "src/pages/A.tsx").length === 0);
  check("bare UI word JSX text flagged", checkAppSource('const x = <Text>settings</Text>;', "src/pages/A.tsx").length === 1);
  check("comparison ternary expression flagged", checkAppSource('<Text>{count > 0 ? "Install now" : "Install later"}</Text>', "src/pages/A.tsx").length === 2);
  check("comparison ternary object value flagged", checkAppSource('const row = { title: count > 0 ? "Ready" : "Idle" };', "src/pages/A.tsx").length === 2);
  check("comparison ternary prop flagged", checkAppSource('<Btn label={count > 0 ? "Buy" : "Sold out"} />', "src/pages/A.tsx").length === 2);
  check("arrow map object value flagged", checkAppSource('const row = { name: items.map((i) => "Row") };', "src/pages/A.tsx").length === 1);
  check("multiline ternary object value flagged", checkAppSource('const row = { title: ready\n  ? "Ready"\n  : "Idle" };', "src/pages/A.tsx").length === 2);
  check("consecutive expression children flagged", checkAppSource('<Text>{count}{" files"}</Text>', "src/pages/A.tsx").length === 1);
  check("consecutive translated and bare children flagged", checkAppSource('<Text>{t("a.b")}{" Install now"}</Text>', "src/pages/A.tsx").length === 1);
  check("expression child before punctuation flagged", checkAppSource('<Text>{"Install now"}.</Text>', "src/pages/A.tsx").length === 1);
  check("mixed JSX text ending in question flagged", checkAppSource('<Text>{count} ready?</Text>', "src/pages/A.tsx").length === 1);
  check("JSX slot prop expression allowed", checkAppSource('<Btn label={ready ? <Icon name="folder" /> : t("a.b")} />', "src/pages/A.tsx").length === 0);
  check("bare branch beside JSX prop flagged", checkAppSource('<Btn label={ready ? <Icon name="check" /> : "Buy"} />', "src/pages/A.tsx").length === 1);
  check("bare branch beside JSX expression child flagged", checkAppSource('<Text>{ready ? <Icon name="check" /> : "Not ready"}</Text>', "src/pages/A.tsx").length === 1);
  check("bare branch beside JSX object value flagged", checkAppSource('const row = { title: ready ? <Icon /> : "Not ready" };', "src/pages/A.tsx").length === 1);
  check("arrow map with JSX and bare branch flagged", checkAppSource('<Text>{items.map((x) => x.ok ? <Icon /> : "No items")}</Text>', "src/pages/A.tsx").length === 1);
  check("less-than comparison ternary flagged", checkAppSource('<Text>{count <Limit && total > 0 ? "Within" : "Over"}</Text>', "src/pages/A.tsx").length === 2);
  check("text-separated expression children flagged", checkAppSource('<Text>{t("a.b")} · {"Install now"}</Text>', "src/pages/A.tsx").length === 1);
  check("leading text expression child flagged", checkAppSource('<Text>· {"Install now"}</Text>', "src/pages/A.tsx").length === 1);
  check("comparison then object literal allowed", checkAppSource('const x = a > { b: "Install now" };', "src/pages/A.tsx").length === 0);
  check("plain icon word bare text flagged", checkAppSource('const x = <Text>blocks</Text>;', "src/pages/A.tsx").length === 1);
  check("self-closing JSX allowed in prop", checkAppSource('<View style={{ flexDirection: "row" }}><Badge label={t("a.b")} tone="outline" size="sm" /></View>', "src/pages/A.tsx").length === 0);
  check("angle text in expression string flagged", checkAppSource('<Text>{"Press <Enter> to submit"}</Text>', "src/pages/A.tsx").length === 1);
  check("angle text in prop expression flagged", checkAppSource('<Btn label={"Press <Enter> to submit"} />', "src/pages/A.tsx").length === 1);
  check("angle text in object ternary flagged", checkAppSource('const row = { title: cond ? "Open <Settings> to change" : "Done" };', "src/pages/A.tsx").length === 2);
  check("phantom tag in string allowed", checkAppSource('const SOURCES = ["<Panel size={left()}>"]; const conf = { items: [{ name: "desktop" }], label: t("a.b") };', "src/pages/A.tsx").length === 0);
  check("apostrophe JSX inner branch flagged", checkAppSource("<Text>{ready ? <Text>It's ready</Text> : \"Cancel\"}</Text>", "src/pages/A.tsx").length === 2);
  check("apostrophe sibling text and expressions flagged", checkAppSource("<View><Text>Don't miss it</Text>{ready ? \"Yes\" : \"No\"}</View>", "src/pages/A.tsx").length === 3);
  check("apostrophe followed child expression flagged", checkAppSource("<Text><Text>Don't</Text>{\"Cancel\"}</Text>", "src/pages/A.tsx").length === 2);
  check("apostrophe prop branch flagged", checkAppSource("<Btn label={ready ? <Text>Don't close</Text> : \"Cancel\"} />", "src/pages/A.tsx").length === 2);
  check("apostrophe object branch flagged", checkAppSource("const row = { title: ready ? <Text>Don't close</Text> : \"Cancel\" };", "src/pages/A.tsx").length === 2);
  check("apostrophe bare JSX text flagged", checkAppSource("<Text>It's fine</Text>", "src/pages/A.tsx").length === 1);
  check("less-than space comparison flagged", checkAppSource('<Text>{count <Limit > 0 ? "Within" : "Over"}</Text>', "src/pages/A.tsx").length === 2);
  check("less-than space gte comparison flagged", checkAppSource('<Text>{count <Limit >= 0 ? "Within" : "Over"}</Text>', "src/pages/A.tsx").length === 2);
  check("sentence setter literal flagged", checkAppSource('<Text>{status.set("Saved successfully")}</Text>', "src/pages/A.tsx").length === 1);
  check("multiline open tag allowed", checkAppSource('<UnifiedShell\n  a={1}\n  b={<Chip label={t("a.b")} />}\n>\n  <Text>{t("a.b")}</Text>\n</UnifiedShell>', "src/pages/A.tsx").length === 0);
  check("non-visible slot JSX text flagged", checkAppSource('<Demo footer={<Text>Install now</Text>} />', "src/pages/A.tsx").length === 1);
  check("non-visible slot right JSX text flagged", checkAppSource('<Demo right={<Text>Beta</Text>} />', "src/pages/A.tsx").length === 1);
  check("non-visible icon slot flagged", checkAppSource('<Btn icon={<Text>Install now</Text>} label={t("a.b")} />', "src/pages/A.tsx").length === 1);
  check("slot ternary JSX text flagged", checkAppSource('<Demo footer={ready ? <Text>Install now</Text> : null} />', "src/pages/A.tsx").length === 1);
  check("slot mixed JSX text flagged", checkAppSource('<Demo footer={<Text>Release {version} (beta)</Text>} />', "src/pages/A.tsx").length === 2);
  check("slot expression child flagged", checkAppSource('<Demo footer={<Text>{"Install now"}</Text>} />', "src/pages/A.tsx").length === 1);
  check("handler body JSX flagged", checkAppSource('<Btn label={t("a.b")} onPress={() => { const x = <Text>Install now</Text>; }} />', "src/pages/A.tsx").length === 1);
  check("export default JSX flagged", checkAppSource('export default <Text>Install now</Text>;', "src/pages/A.tsx").length === 1);
  check("throw JSX flagged", checkAppSource('function f() { throw <Text>Install now</Text>; }', "src/pages/A.tsx").length === 1);
  check("spaced close tag JSX flagged", checkAppSource('<Text >Hi</Text>', "src/pages/A.tsx").length === 1);
  check("multiline close tag JSX flagged", checkAppSource('<Text\n>Hi</Text>', "src/pages/A.tsx").length === 1);
  check("regex with angle tag allowed", checkAppSource('<Btn label={t("a.b")} onPress={() => value.replace(/<Tag>/g, "")} />', "src/pages/A.tsx").length === 0);
  check("top-level regex literal not parsed as JSX", checkAppSource('const re = /<Tag>/;\nconst style = { objectFit: "cover", flexDirection: "row" };', "src/pages/A.tsx").length === 0);
  check("top-level regex literal keeps later JSX scanned", checkAppSource('const re = /<Tag>/;\nconst x = <Text>Install now</Text>;', "src/pages/A.tsx").length === 1);
  check("return regex literal not parsed as JSX", checkAppSource('function f() { return /<Tag>/; }\nconst style = { flexDirection: "row" };', "src/pages/A.tsx").length === 0);
  check("quote in regex literal keeps later JSX scanned", checkAppSource('const hello = raw.replace(/\'/g, "\\\\\'");\nconst x = <Text>Install now</Text>;', "src/pages/A.tsx").length === 1);
  // Review P1 follow-up: `/` after an operand end is division, not a regex.
  check("non-null assertion division keeps later JSX scanned", checkAppSource('const ratio = total! / 2; // don\'t ship\nconst a = <Text>Install now</Text>;', "src/pages/A.tsx").length === 1);
  check("postfix division keeps later JSX scanned", checkAppSource('let i = 0; const half = i++ / 2; const y = <Text>Install now</Text>;', "src/pages/A.tsx").length === 1);
  check("object division keeps later JSX scanned", checkAppSource('const half = {} / 2; const y = <Text>Install now</Text>;', "src/pages/A.tsx").length === 1);
  check("unary not regex allowed", checkAppSource('const x = !/re/.test(s);', "src/pages/A.tsx").length === 0);
  check("unary not regex after keyword keeps later JSX scanned", checkAppSource('function f(s) { return !/don\'t/.test(s); }\nconst y = <Text>Install now</Text>;', "src/pages/A.tsx").length === 1);
  check("double bang regex after keyword keeps later JSX scanned", checkAppSource('const x = !!/don\'t/.test(s);\nconst y = <Text>Install now</Text>;', "src/pages/A.tsx").length === 1);
  check("spaced postfix division keeps later JSX scanned", checkAppSource('let i = 0; const half = i ++ / 2; // don\'t\nconst y = <Text>Install now</Text>;', "src/pages/A.tsx").length === 1);
  check("paren non-null division keeps later JSX scanned", checkAppSource('const half = (a + b)! / 2; const y = <Text>Install now</Text>;', "src/pages/A.tsx").length === 1);
  check("regex starting with greater-than kept intact", checkAppSource('<View onPress={() => value.replace(/>/g, "")}><Text>Install now</Text></View>', "src/pages/A.tsx").length === 1);
  check("regex starting with greater-than in prop expression", checkAppSource('<Btn label={value.replace(/>/g, "") ? "Install now" : t("a.b")} />', "src/pages/A.tsx").length === 1);
  check("top-level greater-than regex keeps later JSX scanned", checkAppSource('const r = />/g; // don\'t\nconst y = <Text>Install now</Text>;', "src/pages/A.tsx").length === 1);
  check("regex after else keyword not parsed as JSX", checkAppSource('if (x) f(); else /<Tag>/.test(s);', "src/pages/A.tsx").length === 0);
  check("less-than comparison string operand allowed", checkAppSource('<Text>{kind < "m" ? t("a.b") : t("a.c")}</Text>', "src/pages/A.tsx").length === 0);
  check("less-than spaced comparison keeps bare branches flagged", checkAppSource('<Text>{a <Limit > "x" ? "Within" : "Over"}</Text>', "src/pages/A.tsx").length === 2);
  check("angle string in array still reported", checkAppSource('<Text>{["<Tag>"]}</Text>', "src/pages/A.tsx").length === 1);
  check("angle string in call still reported", checkAppSource('<Text>{foo("<Tag>")}</Text>', "src/pages/A.tsx").length === 1);
  check("same-line identical JSX text siblings both flagged", checkAppSource('<Text>Install now</Text><Text>Install now</Text>', "src/pages/A.tsx").length === 2);
  check("same-line identical JSX expression siblings both flagged", checkAppSource('<Text>{"Install now"}</Text><Text>{"Install now"}</Text>', "src/pages/A.tsx").length === 2);
  check("nested prop JSX text deduped once", checkAppSource("<Btn label={ready ? <Text>Don't close</Text> : \"Cancel\"} />", "src/pages/A.tsx").filter((p) => p.message.includes("Don't close")).length === 1);
  check("style values allowed in expression", checkAppSource('<View style={{ flexDirection: "row", objectFit: "cover" }}><Text>{t("a.b")}</Text></View>', "src/pages/A.tsx").length === 0);
  check("setter state literal allowed", checkAppSource('<Video onLoad={() => { videoState.set("ready"); }}><Text>{t("a.b")}</Text></Video>', "src/pages/A.tsx").length === 0);
  check("camelCase prop flagged", checkAppSource('<Dialog closeTitle="Dismiss" />', "src/pages/A.tsx").length === 1);
  check("unlisted copy prop flagged", checkAppSource('<Card text="Runs natively" actionLabel="Open" />', "src/pages/A.tsx").length === 2);
  check("object literal copy flagged", checkAppSource('const row = { title: "Desktop", description: "Runs natively" };', "src/pages/A.tsx").length === 2);
  check("translated object copy allowed", checkAppSource('const row = { title: t("a.b"), description: t("a.c") };', "src/pages/A.tsx").length === 0);
  check("CJK bare text flagged", checkAppSource('const x = <Text>安装</Text>;', "src/pages/A.tsx").length === 1);
  check("comment ignored", checkAppSource('// <Text>Install now</Text>\nconst x = 1;', "src/pages/A.tsx").length === 0);
  check("used key missing flagged", checkUsedKeys('const x = t("a.missing");', good).length === 2);
  check("used key present", checkUsedKeys('const x = t("a.c");', good).length === 0);
  if (failed > 0) {
    console.error(`i18n self-test: ${failed} failure(s)`);
    process.exit(1);
  }
  console.log(`i18n self-test: ${total} checks passed`);
  process.exit(0);
}

if (process.argv.includes("--self-test")) selfTest();
if (process.argv.includes("--help")) {
  console.log("usage: node scripts/check-i18n.mjs [--self-test]");
  process.exit(0);
}

let repo;
try {
  repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
} catch {
  console.error("i18n: not a git repository");
  process.exit(2);
}

function walk(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const localeFiles = walk(resolve(repo, "locales")).filter((file) => /\.(ya?ml|json)$/i.test(file));
const locales = {};
for (const file of localeFiles) {
  const locale = localeOf(file);
  if (!locales[locale]) locales[locale] = {};
  const text = readFileSync(file, "utf8");
  try {
    Object.assign(locales[locale], parseLocaleYaml(text, relative(repo, file)));
  } catch (error) {
    console.error(`i18n: ${error.message}`);
    process.exit(1);
  }
}

const problems = [];
for (const problem of checkLocaleParity(locales)) problems.push({ file: "locales", line: 0, message: problem });

const tracked = execFileSync("git", ["ls-files", "-z", "src", "App.tsx"], { cwd: repo, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  .split("\0")
  .filter(Boolean)
  .map((file) => file.split(sep).join("/"))
  .filter((file) => (file.endsWith(".ts") || file.endsWith(".tsx")) && !file.endsWith(".d.ts") && !/\.(test|fixture)\.tsx?$/.test(file));

let checked = 0;
for (const file of tracked) {
  const path = resolve(repo, file);
  if (!existsSync(path)) continue;
  const text = readFileSync(path, "utf8");
  for (const problem of checkUsedKeys(text, locales)) {
    problems.push({ file, ...problem });
  }
  const appFacing = file.startsWith("src/pages/") || file.startsWith("src/preview/") || file.startsWith("src/shell/") || file === "App.tsx";
  if (!appFacing) continue;
  checked += 1;
  for (const problem of checkAppSource(text, file)) problems.push({ file, ...problem });
}

if (problems.length > 0) {
  for (const problem of problems.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)) {
    console.error(`${problem.file}:${problem.line}: [i18n] ${problem.message}`);
  }
  console.error(`i18n: ${problems.length} hit(s)`);
  process.exit(1);
}
console.log(
  `i18n: clean — ${Object.keys(locales.en ?? {}).length} keys in en + zh-CN, ${checked} app-facing files, ${localeFiles.length} locale files`,
);
process.exit(0);
