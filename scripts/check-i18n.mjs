#!/usr/bin/env node
/**
 * i18n gate: en and zh-CN are complete and the demo has no bare copy.
 *
 * Rules:
 *   (a) Every `locales/**\/*.en.yml` key exists in the matching zh-CN files and
 *       vice versa; `%{name}` placeholders match per key; no value is empty.
 *   (b) `src/pages/**`, `src/preview/**` and `src/shell/**` (+ `App.tsx`) do
 *       not render bare user-visible strings: JSX text nodes and visible props
 *       (`label`, `title`, `detail`, `description`, `placeholder`,
 *       `accessibilityLabel`, etc.) must go through `t(...)`. Code snippets,
 *       token names, brand/version/technical names and pure symbols are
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
  /(?:=>|<\/|`\{|\bvar\(--|\bcolor-mix\(|\boklch\(|\brgba?\(|\bblur\(|\binset\s|\bradial-gradient|\blinear-gradient|\btoken\(|\bhttps?:\/\/|\.svg\b|\.png\b|\.json\b|\.tsx?\b|\bpx\b|\bms\b)/,
  /^[a-z0-9_./:-]+(?:\/|_)[a-z0-9_./:-]+$/i,
  // File/dir names, version prefixes, code snippets and CSS anatomy values.
  /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)+$/,
  /^(?:v|src|pages|sg|shell|theme|assets)$/,
  /^\$\s/,
  /\(\)/,
  /^\d+(?:\s+\d+){2,}/,
];

function allowedLiteral(value) {
  const trimmed = value.trim();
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
];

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
      out += " ";
      i = j;
      continue;
    }
    out += expression[i];
    i += 1;
  }
  return out;
}

/** Literal strings inside an expression, excluding those inside `t(...)`. */
function literalsInExpression(expression) {
  const scrubbed = scrubTranslationCalls(expression);
  const found = [];
  const regex = /"([^"\n]*)"|'([^'\n]*)'|`([^`]*)`/g;
  for (const match of scrubbed.matchAll(regex)) {
    let value = match[1] ?? match[2] ?? match[3] ?? "";
    if (!value) continue;
    const before = scrubbed.slice(Math.max(0, match.index - 24), match.index).trimEnd();
    // State/type comparisons, token references and style literals are code.
    if (/(?:===|!==|==|!=|token\(|icon=|name=|kind=|tone=|placement=|align=|type=)$/.test(before)) continue;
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

/** Rule (b): bare user-visible strings in one app source file. */
export function checkAppSource(text, file) {
  const problems = [];
  const code = stripComments(text);
  // JSX text nodes: >text< with no braces, and mixed text beside a brace.
  const jsxCode = maskStrings(code);
  for (const match of jsxCode.matchAll(/(?<![=-])>([^<>{}]+)</g)) {
    const body = match[1];
    if (/=>|;\n|\b(?:const|let|import|return|function)\b/.test(body)) continue;
    const trimmed = body.trim();
    if (!trimmed) continue;
    if (/^&\s*\w+$/.test(trimmed) || /\?\s*\(/.test(trimmed) || /\)\s*:/.test(trimmed) || /^\d+\s*&&/.test(trimmed)) continue;
    if (/^(?:as|extends|keyof)\b/.test(trimmed)) continue;
    if (allowedLiteral(trimmed)) continue;
    problems.push({
      line: lineAt(code, match.index + 1),
      message: `bare JSX text "${trimmed.slice(0, 60)}"; use t()`,
    });
  }
  // JSX text that touches an expression: `Release {version} now`.
  for (const pattern of [/(?<![=-])>([^<>{}]+)(?=\{)/g, /\}([^<>{}]+)(?=[<{])/g]) {
    for (const match of jsxCode.matchAll(pattern)) {
      const trimmed = match[1].trim();
      if (!trimmed) continue;
      if (/=>|;\n|\b(?:const|let|import|return|function)\b/.test(trimmed)) continue;
      if (/^(?:catch|else|finally|while|do|try)\b/.test(trimmed)) continue;
      if (/^&\s*\w+$/.test(trimmed) || /\?\s*\(/.test(trimmed) || /\)\s*:/.test(trimmed) || /^\d+\s*&&/.test(trimmed)) continue;
    if (/^(?:as|extends|keyof)\b/.test(trimmed)) continue;
      if (/^[\s,.;:!?，。；：！？、·—–-]+$/.test(trimmed)) continue;
      if (/[="]/.test(trimmed)) continue; // attributes, not JSX text
      // Code after a brace (`} catch`, `},\n defineEntry(`) is not mixed copy.
      if (/[\n()?]/.test(trimmed) || /^[,.\]:]/.test(trimmed) || /\w+\s*\($/.test(trimmed)) continue;
      if (allowedLiteral(trimmed)) continue;
      problems.push({
        line: lineAt(jsxCode, match.index),
        message: `bare JSX text "${trimmed.slice(0, 60)}"; use t()`,
      });
    }
  }
  // Copy carried in object literals: `{ title: "Desktop", description: … }`.
  for (const match of code.matchAll(/\b(title|label|detail|description|subtitle|text|message|summary|hint|caption|placeholder|note|heading|actionLabel|closeTitle)\s*:\s*("([^"\n]*)"|'([^'\n]*)')/g)) {
    const literal = match[3] ?? match[4] ?? "";
    if (!literal || allowedLiteral(literal)) continue;
    // A locale key stored in data (`label: "forms.anatomy.fill"`) is not copy;
    // it is translated by the renderer.
    if (/^[a-z][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+)+$/.test(literal)) continue;
    problems.push({
      line: lineAt(code, match.index),
      message: `bare ${match[1]} literal "${literal.slice(0, 60)}"; use t()`,
    });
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
      if (!allowedLiteral(literal)) {
        problems.push({
          line: lineAt(code, match.index),
          message: `bare ${prop}="${literal.slice(0, 60)}"; use t()`,
        });
      }
      continue;
    }
    if (ch !== "{") continue;
    const braces = balancedBraces(code, cursor);
    if (!braces) continue;
    const expression = code.slice(braces.start + 1, braces.end);
    if (/[<>]/.test(expression)) continue; // a JSX slot, not a copied label
    for (const entry of literalsInExpression(expression)) {
      if (!allowedLiteral(entry.value)) {
        problems.push({
          line: lineAt(code, match.index),
          message: `bare ${prop} string "${entry.value.slice(0, 60)}"; use t()`,
        });
      }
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
