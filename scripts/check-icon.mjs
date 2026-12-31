#!/usr/bin/env node
/**
 * Icon gate: the app icon is a real macOS-standard 1024 RGBA PNG and every
 * platform in `nsh.json` points at an existing icon.
 *
 * Rules:
 *   (a) `assets/icon.png` (full-bleed: web/windows/linux/ios/android) and
 *       `assets/icon-macos.png` (transparent canvas, 824/1024 artwork inset)
 *       are 1024x1024, 8-bit RGBA, non-interlaced PNGs.
 *   (b) The macOS artwork's opaque bounding box (alpha >= 200) is inset
 *       100 +/- 2 pt on every side (824 x 824 artwork). Its soft contact
 *       shadow may extend past that box, which is why the bound uses the
 *       opaque artwork rather than every non-zero alpha pixel.
 *   (c) `nsh.json` `icon` maps `macos`, `web`, `windows`, `linux`, `ios`,
 *       `android` to files that exist relative to the manifest.
 *   (d) `assets/icon.icon` (the Vitro / Icon Composer template) is a folder
 *       with a valid `icon.json` whose groups name at least one layer image in
 *       `Assets/` and an SVG asset whose SHA-256 equals `assets/icon.svg`.
 *
 *   node scripts/check-icon.mjs              # scan this repo
 *   node scripts/check-icon.mjs --self-test  # prove the rules fire
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const REQUIRED_KEYS = ["macos", "web", "windows", "linux", "ios", "android"];
const SIZE = 1024;
const ARTWORK_INSET = 100;
const INSET_TOLERANCE = 2;
const ASSET_EXTENSIONS = "svg|png|jpe?g|gif|webp|avif|ico|bmp";

/** Read the IHDR of a PNG and validate the properties the gate requires. */
export function readPng(buffer, name = "icon") {
  const problems = [];
  if (buffer.length < 8 || buffer.readUInt32BE(0) !== 0x89504e47 || buffer.readUInt32BE(4) !== 0x0d0a1a0a) {
    return { problems: [`${name}: not a PNG`], width: 0, height: 0 };
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idat = [];
  let sawHeader = false;
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR" && data.length >= 13) {
      sawHeader = true;
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + length;
  }
  if (!sawHeader) problems.push(`${name}: no IHDR chunk`);
  if (width !== SIZE || height !== SIZE) problems.push(`${name}: expected ${SIZE}x${SIZE}, got ${width}x${height}`);
  if (bitDepth !== 8) problems.push(`${name}: expected 8-bit channels, got ${bitDepth}`);
  if (colorType !== 6) problems.push(`${name}: expected RGBA (color type 6), got ${colorType}`);
  if (interlace !== 0) problems.push(`${name}: interlaced PNGs are not supported`);
  return { problems, width, height, bitDepth, colorType, idat };
}

/** Unfilter an 8-bit RGBA PNG and return the opaque (alpha >= threshold) bbox. */
export function alphaBoundingBox(idat, width, height, threshold = 200) {
  const raw = inflateSync(Buffer.concat(idat));
  const bpp = 4;
  const stride = width * bpp;
  let previous = Buffer.alloc(stride);
  let cursor = 0;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[cursor];
    cursor += 1;
    const row = Buffer.from(raw.subarray(cursor, cursor + stride));
    cursor += stride;
    for (let x = 0; x < stride; x += 1) {
      const a = x >= bpp ? row[x - bpp] : 0;
      const b = previous[x];
      const c = x >= bpp ? previous[x - bpp] : 0;
      let predictor = 0;
      if (filter === 1) predictor = a;
      else if (filter === 2) predictor = b;
      else if (filter === 3) predictor = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        predictor = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      row[x] = (row[x] + predictor) & 255;
    }
    for (let x = 0; x < width; x += 1) {
      if (row[x * 4 + 3] >= threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    previous = row;
  }
  return { minX, minY, maxX, maxY };
}

/** The macOS inset rule, as data: the four insets of the opaque artwork bbox. */
export function insetsOf(bbox, width, height) {
  return {
    left: bbox.minX,
    top: bbox.minY,
    right: width - 1 - bbox.maxX,
    bottom: height - 1 - bbox.maxY,
    width: bbox.maxX - bbox.minX + 1,
    height: bbox.maxY - bbox.minY + 1,
  };
}

/** Problems for a macOS artwork inset. */
export function macosInsetProblems(insets) {
  const problems = [];
  for (const side of ["left", "top", "right", "bottom"]) {
    if (Math.abs(insets[side] - ARTWORK_INSET) > INSET_TOLERANCE) {
      problems.push(`macos artwork inset ${side} is ${insets[side]}pt, expected ${ARTWORK_INSET} +/- ${INSET_TOLERANCE}pt`);
    }
  }
  if (Math.abs(insets.width - (SIZE - ARTWORK_INSET * 2)) > INSET_TOLERANCE * 2) {
    problems.push(`macos artwork width is ${insets.width}pt, expected ${SIZE - ARTWORK_INSET * 2}pt`);
  }
  if (Math.abs(insets.height - (SIZE - ARTWORK_INSET * 2)) > INSET_TOLERANCE * 2) {
    problems.push(`macos artwork height is ${insets.height}pt, expected ${SIZE - ARTWORK_INSET * 2}pt`);
  }
  return problems;
}

/** Problems for a full-bleed icon: opaque artwork reaches every edge. */
export function fullBleedProblems(insets) {
  const problems = [];
  if (insets.width < SIZE - 8 || insets.height < SIZE - 8) {
    problems.push(`full-bleed artwork is ${insets.width}x${insets.height}, expected to reach the 1024 canvas edges`);
  }
  for (const side of ["left", "top", "right", "bottom"]) {
    if (insets[side] > 4) problems.push(`full-bleed artwork inset ${side} is ${insets[side]}pt, expected <= 4pt`);
  }
  return problems;
}

/** Drop JS comments while keeping code, strings and template literals intact. */
function stripComments(source) {
  let out = "";
  let i = 0;
  let quote = null;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];
    if (quote) {
      out += ch;
      if (ch === "\\") {
        out += next ?? "";
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n") i += 1;
      out += " ";
      continue;
    }
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) i += 1;
      i += 2;
      out += " ";
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

/** Mask string contents so JSX-like text inside strings is not code. */
function maskStrings(source) {
  let out = "";
  let quote = null;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (quote) {
      if (ch === "\\") {
        out += "  ";
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
        out += ch;
      } else {
        out += ch === "\n" ? "\n" : " ";
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      out += ch;
    } else {
      out += ch;
    }
  }
  return out;
}

/** Split TS/TSX source into tokens: comments are dropped, string literal
 * values are kept (import specifiers), keyword scanning never sees string or
 * comment contents, and regex literals are skipped whole. Template literals
 * without substitutions are string tokens; each `${...}` is tokenized
 * recursively so code inside a template is still scanned. */
function tokenize(source) {
  const tokens = [];
  const push = (type, value, start, end) => tokens.push({ type, value, start, end });
  const regexAllowedAfter = (prev) => {
    if (!prev) return true;
    if (prev.type === "ident") {
      return ["return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "yield", "await"].includes(prev.value);
    }
    if (prev.type !== "punct") return false;
    return ![")", "]", "."].includes(prev.value);
  };
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === "/" && source[i + 1] === "/") {
      i += 2;
      while (i < source.length && source[i] !== "\n") i += 1;
      continue;
    }
    if (ch === "/" && source[i + 1] === "*") {
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    if (ch === "/" && regexAllowedAfter(tokens[tokens.length - 1])) {
      let j = i + 1;
      let inClass = false;
      let closed = false;
      while (j < source.length) {
        const c = source[j];
        if (c === "\\") {
          j += 2;
          continue;
        }
        if (c === "\n") break;
        if (c === "[") inClass = true;
        else if (c === "]") inClass = false;
        else if (c === "/" && !inClass) {
          closed = true;
          j += 1;
          break;
        }
        j += 1;
      }
      if (closed) {
        push("regex", source.slice(i, j), i, j);
        i = j;
        continue;
      }
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      let value = "";
      while (j < source.length) {
        if (source[j] === "\\") {
          value += source[j + 1] ?? "";
          j += 2;
          continue;
        }
        if (source[j] === ch) {
          j += 1;
          break;
        }
        value += source[j];
        j += 1;
      }
      push("string", value, i, j);
      i = j;
      continue;
    }
    if (ch === "`") {
      let j = i + 1;
      let value = "";
      let hasSubstitution = false;
      while (j < source.length) {
        if (source[j] === "\\") {
          value += source[j + 1] ?? "";
          j += 2;
          continue;
        }
        if (source[j] === "`") {
          j += 1;
          break;
        }
        if (source[j] === "$" && source[j + 1] === "{") {
          hasSubstitution = true;
          let depth = 1;
          let k = j + 2;
          while (k < source.length && depth > 0) {
            if (source[k] === "{") depth += 1;
            else if (source[k] === "}") depth -= 1;
            k += 1;
          }
          const innerEnd = depth === 0 ? k - 1 : k;
          tokens.push(...tokenize(source.slice(j + 2, innerEnd)));
          j = k;
          continue;
        }
        value += source[j];
        j += 1;
      }
      push(hasSubstitution ? "template" : "string", value, i, j);
      i = j;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < source.length && /[\w$]/.test(source[j])) j += 1;
      push("ident", source.slice(i, j), i, j);
      i = j;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = i + 1;
      while (j < source.length && /[\w.]/.test(source[j])) j += 1;
      push("number", source.slice(i, j), i, j);
      i = j;
      continue;
    }
    push("punct", ch, i, i + 1);
    i += 1;
  }
  return tokens;
}

const ASSET_SPECIFIER = new RegExp(`\\.(?:${ASSET_EXTENSIONS})$`, "i");

/** A specifier names an asset file when its path (before any `?query` or
 * `#hash`) ends in an asset extension, in any case. */
function isAssetSpecifier(specifier) {
  return ASSET_SPECIFIER.test(specifier.split(/[?#]/, 1)[0]);
}

/** Every module specifier the source imports or re-exports, in any form:
 * static `import ... from`, side-effect `import "x"`, dynamic `import("x")`,
 * `export ... from` (including `export * as ns from`) and `require("x")`. */
function importedSpecifiers(tokens) {
  const specifiers = [];
  const stops = new Set([
    "const",
    "let",
    "var",
    "function",
    "class",
    "return",
    "if",
    "for",
    "while",
    "switch",
    "case",
    "import",
    "export",
    "=",
  ]);
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.type !== "ident") continue;
    const prev = tokens[i - 1];
    if (prev && prev.type === "punct" && prev.value === ".") continue;
    if (token.value === "import") {
      const next = tokens[i + 1];
      if (next && next.type === "punct" && next.value === ".") continue; // import.meta
      if (next && next.type === "punct" && next.value === "(") {
        const specifier = tokens[i + 2];
        if (specifier && (specifier.type === "string" || specifier.type === "template")) {
          specifiers.push(specifier.value);
        }
        continue;
      }
      if (next && next.type === "string") {
        specifiers.push(next.value);
        continue;
      }
      for (let j = i + 1; j < tokens.length && j <= i + 48; j += 1) {
        const part = tokens[j];
        if (part.type === "punct" && part.value === ";") break;
        if (part.type === "ident" && stops.has(part.value)) break;
        if (part.type === "ident" && part.value === "from") {
          const specifier = tokens[j + 1];
          if (specifier && specifier.type === "string") specifiers.push(specifier.value);
          break;
        }
      }
      continue;
    }
    if (token.value === "export") {
      for (let j = i + 1; j < tokens.length && j <= i + 48; j += 1) {
        const part = tokens[j];
        if (part.type === "punct" && part.value === ";") break;
        if (part.type === "punct" && part.value === "=") break;
        if (part.type === "ident" && stops.has(part.value)) break;
        if (part.type === "ident" && part.value === "from") {
          const specifier = tokens[j + 1];
          if (specifier && specifier.type === "string") specifiers.push(specifier.value);
          break;
        }
      }
      continue;
    }
    if (token.value === "require" && tokens[i + 1]?.type === "punct" && tokens[i + 1].value === "(") {
      const specifier = tokens[i + 2];
      if (specifier && specifier.type === "string") specifiers.push(specifier.value);
    }
  }
  return specifiers;
}

/** Problems for file-asset imports (`.svg`, `.png`, ...). The public layer
 * must not import asset files: nsh rejects an asset outside the app root, so
 * an out-of-root submodule consumer fails to build. Any import/export form
 * counts, wherever it sits on the line; a matching literal inside a string or
 * comment is not an import. */
export function assetImportProblems(source, name) {
  const problems = [];
  const seen = new Set();
  const label = name ? `${name}: ` : "";
  for (const specifier of importedSpecifiers(tokenize(source))) {
    if (!isAssetSpecifier(specifier)) continue;
    if (seen.has(specifier)) continue;
    seen.add(specifier);
    problems.push(
      `${label}imports the file asset "${specifier}"; the public layer must inline it as a data URI instead`,
    );
  }
  return problems;
}

/** Problems for the rendered brand mark. The mark must be the inline data URI
 * imported from the local TS module (`./assets/icon`) and drawn through
 * `<Image src={imported}>`, not a file asset and not hand-drawn Views. */
export function brandSourceProblems(source) {
  const problems = [];
  const code = stripComments(source);
  const masked = maskStrings(code);

  // No asset-file imports anywhere in the brand module.
  problems.push(...assetImportProblems(source));

  // The icon must come from the local TS module, not a file asset.
  const moduleImport = code.match(
    /^\s*import\s+(?:\{([^}]*)\}|([A-Za-z_$][\w$]*))\s+from\s+["'](\.\/assets\/icon(?:\.ts)?)["']\s*;?\s*$/m,
  );
  if (!moduleImport) {
    problems.push('must import the inline icon from "./assets/icon" (the TS data-URI module)');
  } else {
    const identifiers = moduleImport[1]
      ? moduleImport[1]
          .split(",")
          .map((spec) => spec.trim())
          .filter(Boolean)
          .map((spec) => spec.split(/\s+as\s+/).pop().replace(/^type\s+/, "").trim())
      : [moduleImport[2]];
    const imageTags = masked.match(/<Image\b[^>]*>/g) ?? [];
    const usesImported = imageTags.some((tag) =>
      identifiers.some((identifier) =>
        new RegExp(`\\bsrc=\\{\\s*${identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\}`).test(tag),
      ),
    );
    if (!usesImported) {
      problems.push(
        `must render the imported data URI through <Image src={${identifiers[0] ?? "BRAND_ICON_SRC"}}>`,
      );
    }
  }

  if (/<View\b/.test(masked)) {
    problems.push("must not hand-draw the brand with Views");
  }
  return problems;
}

/** Problems for the generated inline icon module: it must export
 * `BRAND_ICON_SRC` as a data URI whose base64 payload decodes to exactly the
 * canonical `assets/icon.svg` bytes, and the exported digest and length name
 * those bytes. */
export function inlineIconProblems(source, canonicalBytes, name = "src/sg/assets/icon.ts") {
  const problems = [];
  const code = stripComments(source);
  const uri = code.match(
    /\bexport\s+const\s+BRAND_ICON_SRC\s*(?::\s*string\s*)?=\s*["']data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)["']/,
  );
  if (!uri) {
    const stray = code.match(/data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)/);
    problems.push(
      `${name}: must export BRAND_ICON_SRC as a data:image/svg+xml;base64 URI` +
        (stray ? " (found a data URI that is not exported as BRAND_ICON_SRC)" : ""),
    );
    return problems;
  }

  const decoded = Buffer.from(uri[1], "base64");
  if (!decoded.equals(canonicalBytes)) {
    problems.push(
      `${name}: inline data URI decodes to ${decoded.length} bytes, expected ${canonicalBytes.length} (assets/icon.svg)`,
    );
  }

  const sha = code.match(/\bexport\s+const\s+BRAND_ICON_SHA256\s*(?::\s*string\s*)?=\s*["']([0-9a-f]{64})["']/);
  if (!sha) {
    problems.push(`${name}: must export BRAND_ICON_SHA256`);
  } else {
    const actual = createHash("sha256").update(decoded).digest("hex");
    if (sha[1] !== actual) problems.push(`${name}: BRAND_ICON_SHA256 is ${sha[1]}, expected ${actual}`);
  }

  const bytes = code.match(/\bexport\s+const\s+BRAND_ICON_BYTES\s*(?::\s*number\s*)?=\s*(\d+)\b/);
  if (!bytes) problems.push(`${name}: must export BRAND_ICON_BYTES`);
  else if (Number(bytes[1]) !== decoded.length) {
    problems.push(`${name}: BRAND_ICON_BYTES is ${bytes[1]}, expected ${decoded.length}`);
  }
  return problems;
}

/** Every file under `dir`, recursively. */
function walkFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(full));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

/** Problems for SVG ids: ids must be unique within a file so `url(#id)`
 * references resolve to the intended gradient or clip, not a path. */
export function svgIdProblems(source, name = "SVG") {
  const ids = [...source.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map((match) => match[1]);
  const seen = new Set();
  const duplicates = new Set();
  for (const id of ids) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return [...duplicates].map((id) => `${name}: duplicate SVG id "${id}"`);
}

/** Problems for the nsh.json icon map. */
export function iconMapProblems(manifest, baseDir) {
  const problems = [];
  const icon = manifest?.icon;
  if (!icon || typeof icon !== "object" || Array.isArray(icon)) {
    return ["nsh.json icon must be an object mapping platforms to PNG paths"];
  }
  for (const key of REQUIRED_KEYS) {
    const file = icon[key];
    if (typeof file !== "string" || file.trim() === "") {
      problems.push(`nsh.json icon.${key} is missing`);
      continue;
    }
    if (!existsSync(resolve(baseDir, file))) problems.push(`nsh.json icon.${key} points at a missing file: ${file}`);
    if (!file.toLowerCase().endsWith(".png")) problems.push(`nsh.json icon.${key} is not a PNG: ${file}`);
  }
  return problems;
}

/** Problems for the Vitro / Icon Composer template `assets/icon.icon`: a
 * folder whose `icon.json` is a JSON object with a non-empty `groups` array
 * (each group naming layers), layer `image-name`s resolve to an existing file
 * under `Assets/`, at least one of them is an SVG, and one of those SVGs is
 * byte-identical (SHA-256) to the canonical `assets/icon.svg`. Pure over the
 * given directory and canonical bytes so the self-test can mutate a copy. */
export function vitroTemplateProblems(iconDir, canonicalSvgBytes, name = "assets/icon.icon") {
  const problems = [];
  if (!iconDir || !existsSync(iconDir) || !statSync(iconDir).isDirectory()) {
    return [`${name}: missing folder (expected the Vitro .icon template)`];
  }
  const jsonPath = join(iconDir, "icon.json");
  if (!existsSync(jsonPath)) return [`${name}: missing icon.json`];
  let json;
  try {
    json = JSON.parse(readFileSync(jsonPath, "utf8"));
  } catch (error) {
    return [`${name}/icon.json: invalid JSON (${error.message})`];
  }
  if (!json || typeof json !== "object" || Array.isArray(json)) {
    return [`${name}/icon.json: must be a JSON object`];
  }
  const groups = json.groups;
  if (!Array.isArray(groups) || groups.length === 0) {
    return [`${name}/icon.json: must declare a non-empty "groups" array`];
  }
  const imageNames = [];
  const groupNames = [];
  for (const group of groups) {
    if (!group || typeof group !== "object") {
      problems.push(`${name}/icon.json: each group must be an object`);
      continue;
    }
    const gname = typeof group.name === "string" && group.name.trim() ? group.name.trim() : "(unnamed)";
    groupNames.push(gname);
    const layers = Array.isArray(group.layers) ? group.layers : [];
    if (layers.length === 0) problems.push(`${name}/icon.json: group "${gname}" has no layers`);
    for (const layer of layers) {
      if (!layer || typeof layer !== "object") {
        problems.push(`${name}/icon.json: group "${gname}" has a non-object layer`);
        continue;
      }
      const imageName = layer["image-name"];
      // Rule (d) reads only a plain `image-name`. A template later regenerated
      // with per-appearance/platform `image-name-specializations` (no plain
      // `image-name`) would be reported as "has no image-name"; that is
      // expected for the committed one-image-per-layer template (Vitro `new`
      // writes a plain `image-name`), not a supported layout.
      if (typeof imageName !== "string" || imageName.trim() === "") {
        problems.push(`${name}/icon.json: layer "${layer.name ?? "?"}" in group "${gname}" has no image-name`);
        continue;
      }
      imageNames.push({ imageName: imageName.trim(), group: gname });
    }
  }
  if (imageNames.length === 0) {
    problems.push(`${name}/icon.json: no layer names a group image`);
    return problems;
  }
  const assetsDir = join(iconDir, "Assets");
  const svgMatches = [];
  for (const { imageName, group } of imageNames) {
    if (imageName.includes("/") || imageName.includes("\\") || imageName.includes("..")) {
      problems.push(`${name}/icon.json: layer image "${imageName}" must be a plain file name under Assets/`);
      continue;
    }
    const assetPath = join(assetsDir, imageName);
    if (!existsSync(assetPath) || !statSync(assetPath).isFile()) {
      problems.push(`${name}: layer "${group}/${imageName}" points at a missing Assets/${imageName}`);
      continue;
    }
    if (!imageName.toLowerCase().endsWith(".svg")) continue;
    if (canonicalSvgBytes) {
      const actual = readFileSync(assetPath);
      if (actual.equals(canonicalSvgBytes)) svgMatches.push(imageName);
    }
  }
  const svgImages = imageNames.filter(({ imageName }) => imageName.toLowerCase().endsWith(".svg"));
  if (svgImages.length === 0) {
    problems.push(`${name}: must reference the LOGO as an SVG asset in Assets/ (none of the layer images is an .svg)`);
  } else if (canonicalSvgBytes && svgMatches.length === 0) {
    const sha = (buffer) => createHash("sha256").update(buffer).digest("hex");
    problems.push(
      `${name}: no SVG layer image is byte-identical to assets/icon.svg (sha256 ${sha(canonicalSvgBytes)}); expected one of ${svgImages
        .map(({ imageName }) => `Assets/${imageName}`)
        .join(", ")} to match`,
    );
  }
  return problems;
}

/** The (d) rule, rooted at a repo directory: validate `assets/icon.icon`
 * against that directory's `assets/icon.svg`. */
export function iconTemplateProblems(baseDir) {
  const canonicalPath = join(baseDir, "assets/icon.svg");
  const canonical = existsSync(canonicalPath) ? readFileSync(canonicalPath) : null;
  return vitroTemplateProblems(join(baseDir, "assets/icon.icon"), canonical);
}

function selfTest() {
  const cases = [];
  const good = { left: 100, top: 100, right: 100, bottom: 100, width: 824, height: 824 };
  cases.push(["macos inset good", macosInsetProblems(good).length, 0]);
  cases.push(["macos inset too small", macosInsetProblems({ ...good, left: 80, width: 844 }).length > 0, true]);
  cases.push(["macos inset wrong bottom", macosInsetProblems({ ...good, bottom: 60, height: 824 }).length > 0, true]);
  cases.push(["full bleed good", fullBleedProblems({ left: 0, top: 0, right: 0, bottom: 0, width: 1024, height: 1024 }).length, 0]);
  cases.push(["full bleed inset", fullBleedProblems({ left: 20, top: 20, right: 20, bottom: 20, width: 984, height: 984 }).length > 0, true]);
  cases.push(["missing icon map", iconMapProblems({}, here).length > 0, true]);
  cases.push(["missing icon file", iconMapProblems({ icon: { macos: "nope.png", web: "nope.png", windows: "nope.png", linux: "nope.png", ios: "nope.png", android: "nope.png" } }, here).length, 6]);
  cases.push(["brand data uri good", brandSourceProblems('import { BRAND_ICON_SRC } from "./assets/icon";\nreturn <Image src={BRAND_ICON_SRC} />;').length, 0]);
  cases.push(["brand svg import rejected", brandSourceProblems('import icon from "./assets/icon.svg"; return <Image src={icon} />;').length > 0, true]);
  cases.push(["brand png import rejected", brandSourceProblems('import icon from "./assets/icon.png"; return <Image src={icon} />;').length > 0, true]);
  cases.push(["brand hand-drawn views rejected", brandSourceProblems('import { BRAND_ICON_SRC } from "./assets/icon"; return <View><Image src={BRAND_ICON_SRC} /></View>;').length > 0, true]);
  cases.push(["brand missing asset import rejected", brandSourceProblems('const icon = "x"; return <Image src={icon} />;').length > 0, true]);
  cases.push(["brand without Image rejected", brandSourceProblems('import { BRAND_ICON_SRC } from "./assets/icon"; return BRAND_ICON_SRC;').length > 0, true]);
  cases.push(["brand outside public layer rejected", brandSourceProblems('import { BRAND_ICON_SRC } from "../../assets/icon"; return <Image src={BRAND_ICON_SRC} />;').length > 0, true]);
  cases.push(["brand dot-dot inside relative path rejected", brandSourceProblems('import { BRAND_ICON_SRC } from "./../assets/icon"; return <Image src={BRAND_ICON_SRC} />;').length > 0, true]);
  cases.push(["brand import inside a string rejected", brandSourceProblems('const note = "import icon from \'./assets/icon.svg\'"; return <Image src={icon} />;').length > 0, true]);
  cases.push(["brand wrong src binding rejected", brandSourceProblems('import { BRAND_ICON_SRC } from "./assets/icon"; const other = "b.png"; return <Image src={other} />;').length > 0, true]);
  cases.push(["brand comment mentions View without failing", brandSourceProblems('import { BRAND_ICON_SRC } from "./assets/icon";\n// not a <View>\nreturn <Image src={BRAND_ICON_SRC} />;').length, 0]);
  cases.push(["brand string mentions View without failing", brandSourceProblems('import { BRAND_ICON_SRC } from "./assets/icon";\nconst note = "<View>";\nreturn <Image src={BRAND_ICON_SRC} />;').length, 0]);
  cases.push(["asset import svg rejected", assetImportProblems('import x from "./a.svg";', "x").length > 0, true]);
  cases.push(["asset import png rejected", assetImportProblems('import x from "./a.png";', "x").length > 0, true]);
  cases.push(["asset side-effect import rejected", assetImportProblems('import "./a.png";', "x").length > 0, true]);
  cases.push(["asset multiline import rejected", assetImportProblems('import {\n  x,\n} from "./a.svg";', "x").length > 0, true]);
  cases.push(["asset re-export rejected", assetImportProblems('export { x } from "./a.webp";', "x").length > 0, true]);
  cases.push(["asset dynamic import rejected", assetImportProblems('const x = import("./a.svg");', "x").length > 0, true]);
  cases.push(["asset dynamic template import rejected", assetImportProblems("const x = import(`./a.svg`);", "x").length > 0, true]);
  cases.push(["asset export star as ns rejected", assetImportProblems('export * as ns from "./a.svg";', "x").length > 0, true]);
  cases.push(["asset export type re-export rejected", assetImportProblems('export type { X } from "./a.svg";', "x").length > 0, true]);
  cases.push(["asset query suffix rejected", assetImportProblems('import x from "./a.svg?raw";', "x").length > 0, true]);
  cases.push(["asset hash suffix rejected", assetImportProblems('import x from "./a.svg#icon";', "x").length > 0, true]);
  cases.push(["asset uppercase svg rejected", assetImportProblems('import x from "./A.SVG";', "x").length > 0, true]);
  cases.push(["asset uppercase png rejected", assetImportProblems('import x from "./A.PNG?raw";', "x").length > 0, true]);
  cases.push(["asset non-line-start import rejected", assetImportProblems('const ok = 1; import x from "./a.svg";', "x").length > 0, true]);
  cases.push(["asset comment-separated import rejected", assetImportProblems('import/*icon*/x from "./a.svg";', "x").length > 0, true]);
  cases.push(["asset dynamic comment import rejected", assetImportProblems('const x = import(/* webpackChunkName: "a" */ "./a.svg");', "x").length > 0, true]);
  cases.push(["asset type-only import rejected", assetImportProblems('import type { X } from "./a.svg";', "x").length > 0, true]);
  cases.push(["asset require rejected", assetImportProblems('const x = require("./a.svg");', "x").length > 0, true]);
  cases.push(["asset import in a string ignored", assetImportProblems('const note = "import icon from \'./assets/icon.svg\'";', "x").length, 0]);
  cases.push(["asset import in a comment ignored", assetImportProblems('// import icon from "./a.svg";\nimport { BRAND_ICON_SRC } from "./assets/icon";', "x").length, 0]);
  cases.push(["asset import in a block comment ignored", assetImportProblems('/* export * as ns from "./a.svg"; */\nconst ok = 1;', "x").length, 0]);
  cases.push(["asset import in a template text ignored", assetImportProblems('const note = `import x from "./a.svg"`;', "x").length, 0]);
  cases.push(["asset import in a regex ignored", assetImportProblems('const re = /import\\("x.svg"\\)/;', "x").length, 0]);
  cases.push(["asset free ts module allowed", assetImportProblems('import { BRAND_ICON_SRC } from "./assets/icon";', "x").length, 0]);
  const canonical = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  const inlineGood = [
    `export const BRAND_ICON_SHA256 = "${createHash("sha256").update(canonical).digest("hex")}";`,
    `export const BRAND_ICON_BYTES = ${canonical.length};`,
    `export const BRAND_ICON_SRC = "data:image/svg+xml;base64,${canonical.toString("base64")}";`,
  ].join("\n");
  cases.push(["inline icon matches canonical", inlineIconProblems(inlineGood, canonical).length, 0]);
  cases.push(["inline icon drift rejected", inlineIconProblems(inlineGood.replace(canonical.toString("base64"), Buffer.from("drift").toString("base64")), canonical).length > 0, true]);
  cases.push(["inline icon missing uri rejected", inlineIconProblems("export const x = 1;", canonical).length > 0, true]);
  cases.push(["inline icon missing BRAND_ICON_SRC export rejected", inlineIconProblems(inlineGood.replace("export const BRAND_ICON_SRC", "export const ICON_DATA"), canonical).length > 0, true]);
  cases.push(["inline icon unexported BRAND_ICON_SRC rejected", inlineIconProblems(inlineGood.replace("export const BRAND_ICON_SRC", "const BRAND_ICON_SRC"), canonical).length > 0, true]);
  cases.push(["inline icon stale digest rejected", inlineIconProblems(inlineGood.replace(/BRAND_ICON_SHA256 = "[0-9a-f]+"/, `BRAND_ICON_SHA256 = "${"0".repeat(64)}"`), canonical).length > 0, true]);
  cases.push(["brand problems carry no file prefix", brandSourceProblems('import icon from "./assets/icon.svg"; return <Image src={icon} />;').every((problem) => !problem.startsWith("src/sg/brand.tsx:")), true]);
  cases.push(["brand dynamic asset import rejected", brandSourceProblems('import { BRAND_ICON_SRC } from "./assets/icon"; const extra = import("./assets/icon.svg?raw"); return <Image src={BRAND_ICON_SRC} />;').length > 0, true]);
  cases.push(["brand export star asset rejected", brandSourceProblems('import { BRAND_ICON_SRC } from "./assets/icon"; export * as raw from "./assets/icon.svg"; return <Image src={BRAND_ICON_SRC} />;').length > 0, true]);
  cases.push(["svg ids unique", svgIdProblems('<linearGradient id="tile"/><path id="tileShape"/>').length, 0]);
  cases.push(["svg duplicate ids rejected", svgIdProblems('<linearGradient id="tile"/><path id="tile"/>').length > 0, true]);

  // Rule (d): the `assets/icon.icon` Vitro template — positive over the
  // committed folder, then each negative on a temporary copy.
  const canonicalSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"></svg>';
  const iconJson = (imageName = "icon.svg", extra = {}) =>
    JSON.stringify({
      fill: "automatic",
      groups: [
        {
          name: "Logo",
          layers: [{ name: "icon", "image-name": imageName, glass: true, ...extra }],
        },
      ],
      "supported-platforms": { circles: ["watchOS"], squares: "shared" },
    });
  const makeTemplate = (root, { json = iconJson(), svg = canonicalSvg, withJson = true, withSvg = true } = {}) => {
    const dir = join(root, "assets", "icon.icon");
    mkdirSync(join(dir, "Assets"), { recursive: true });
    writeFileSync(join(root, "assets", "icon.svg"), canonicalSvg);
    if (withJson) writeFileSync(join(dir, "icon.json"), json);
    if (withSvg) writeFileSync(join(dir, "Assets", "icon.svg"), svg);
    return dir;
  };
  const tmp = mkdtempSync(join(tmpdir(), "sg-icon-template-"));
  let extraChecks = 0;
  try {
    // The committed template is valid against the canonical SVG.
    cases.push(["icon icon template matches canonical", iconTemplateProblems(resolve(here, "..")).length, 0]);
    // A good fixture is valid.
    const goodRoot = join(tmp, "good");
    makeTemplate(goodRoot);
    cases.push(["icon icon fixture good", iconTemplateProblems(goodRoot).length, 0]);
    // Mutated copies must fail, each for its stated reason.
    const casesOfCopy = [
      ["icon icon missing folder rejected", { skip: true }, "missing folder"],
      ["icon icon missing icon.json rejected", { withJson: false }, "missing icon.json"],
      ["icon icon invalid JSON rejected", { json: "{ not json" }, "invalid JSON"],
      ["icon icon missing groups rejected", { json: JSON.stringify({ fill: "automatic" }) }, '"groups" array'],
      ["icon icon empty groups rejected", { json: JSON.stringify({ groups: [] }) }, '"groups" array'],
      ["icon icon empty group layers rejected", { json: JSON.stringify({ groups: [{ name: "Logo", layers: [] }] }) }, "has no layers"],
      ["icon icon missing image-name rejected", { json: JSON.stringify({ groups: [{ name: "Logo", layers: [{ name: "icon" }] }] }) }, "has no image-name"],
      ["icon icon missing asset rejected", { withSvg: false }, "missing Assets/icon.svg"],
      ["icon icon path traversal rejected", { json: iconJson("../escape.svg") }, "plain file name"],
      ["icon icon non-svg layer rejected", { json: iconJson("icon.png") }, "none of the layer images is an .svg"],
      ["icon icon svg drift rejected", { svg: canonicalSvg.replace("1024", "1025") }, "byte-identical"],
      ["icon icon empty svg asset rejected", { svg: "" }, "byte-identical"],
    ];
    for (const [label, spec, needle] of casesOfCopy) {
      const copy = join(tmp, label.replace(/[^a-z0-9]+/gi, "-"));
      makeTemplate(copy, spec);
      if (spec.skip) rmSync(join(copy, "assets", "icon.icon"), { recursive: true, force: true });
      const problems = iconTemplateProblems(copy);
      const hit = problems.some((problem) => problem.includes(needle));
      if (problems.length > 0 && hit) console.log(`ok   ${label}`);
      else {
        console.error(`FAIL ${label}: expected a problem containing "${needle}", got ${JSON.stringify(problems)}`);
        process.exit(1);
      }
      extraChecks += 1;
    }
    // A PNG-only template with a matching PNG still fails (an SVG is required).
    const pngRoot = join(tmp, "png-only");
    const pngDir = makeTemplate(pngRoot, { withSvg: false });
    writeFileSync(join(pngDir, "Assets", "icon.png"), Buffer.from("png"));
    writeFileSync(join(pngDir, "icon.json"), iconJson("icon.png"));
    const pngProblems = iconTemplateProblems(pngRoot);
    if (pngProblems.some((p) => p.includes("none of the layer images is an .svg"))) console.log("ok   icon icon png-only template rejected");
    else {
      console.error(`FAIL icon icon png-only template rejected: ${JSON.stringify(pngProblems)}`);
      process.exit(1);
    }
    extraChecks += 1;
    // A missing template root reports the missing folder (the CLI path).
    const missingRoot = join(tmp, "missing-root");
    mkdirSync(join(missingRoot, "assets"), { recursive: true });
    writeFileSync(join(missingRoot, "assets", "icon.svg"), canonicalSvg);
    const missingProblems = iconTemplateProblems(missingRoot);
    if (missingProblems.some((p) => p.includes("missing folder"))) console.log("ok   icon icon root without template reports missing folder");
    else {
      console.error(`FAIL icon icon root without template: ${JSON.stringify(missingProblems)}`);
      process.exit(1);
    }
    extraChecks += 1;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  for (const [name, got, expected] of cases) {
    if (got !== expected) {
      console.error(`FAIL ${name}: expected ${expected}, got ${got}`);
      process.exit(1);
    }
    console.log(`ok   ${name}`);
  }
  console.log(`icon self-test: ${cases.length + extraChecks} checks passed`);
  process.exit(0);
}

if (process.argv.includes("--self-test")) selfTest();

if (process.argv.includes("--help")) {
  console.log("usage: node scripts/check-icon.mjs [--self-test]");
  process.exit(0);
}

let repo;
try {
  repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
} catch {
  console.error("icon: not a git repository");
  process.exit(2);
}

const problems = [];
const manifestPath = resolve(repo, "nsh.json");
let manifest = null;
try {
  manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
} catch (error) {
  problems.push(`nsh.json: ${error.message}`);
}
if (manifest) problems.push(...iconMapProblems(manifest, repo));

const brandPath = resolve(repo, "src/sg/brand.tsx");
if (!existsSync(brandPath)) problems.push("src/sg/brand.tsx: missing");
else problems.push(...brandSourceProblems(readFileSync(brandPath, "utf8")).map((p) => `src/sg/brand.tsx: ${p}`));

// The public layer must be self-contained: the mark is an inline data URI
// generated from assets/icon.svg, and no src/sg TS/TSX file may import a file
// asset (an out-of-root submodule consumer would fail to build). Keep the
// public SVG copy byte-identical to the root source as the readable baseline.
const rootIconSvg = resolve(repo, "assets/icon.svg");
const publicIconSvg = resolve(repo, "src/sg/assets/icon.svg");
for (const svgPath of [rootIconSvg, resolve(repo, "assets/icon-macos.svg"), publicIconSvg]) {
  const rel = relative(repo, svgPath).split(sep).join("/");
  if (!existsSync(svgPath)) problems.push(`${rel}: missing`);
  else problems.push(...svgIdProblems(readFileSync(svgPath, "utf8"), rel));
}
if (existsSync(rootIconSvg) && existsSync(publicIconSvg)) {
  if (!readFileSync(rootIconSvg).equals(readFileSync(publicIconSvg))) {
    problems.push("src/sg/assets/icon.svg: must match assets/icon.svg byte for byte");
  }
}

const iconModulePath = resolve(repo, "src/sg/assets/icon.ts");
if (!existsSync(iconModulePath)) {
  problems.push("src/sg/assets/icon.ts: missing (run node scripts/gen-icon-data.mjs)");
} else if (existsSync(rootIconSvg)) {
  problems.push(
    ...inlineIconProblems(readFileSync(iconModulePath, "utf8"), readFileSync(rootIconSvg), "src/sg/assets/icon.ts"),
  );
}

// No asset-file imports anywhere in the public layer's TypeScript.
const publicDir = resolve(repo, "src/sg");
if (existsSync(publicDir)) {
  for (const file of walkFiles(publicDir)) {
    if (!/\.(?:ts|tsx)$/.test(file)) continue;
    const rel = relative(repo, file).split(sep).join("/");
    problems.push(...assetImportProblems(readFileSync(file, "utf8"), rel));
  }
}

const iconScriptRel = relative(repo, fileURLToPath(import.meta.url)).split(sep).join("/");
void iconScriptRel;

// Rule (d): the Vitro / Icon Composer template ships with the canonical SVG.
problems.push(...iconTemplateProblems(repo));

for (const [file, rule] of [
  ["assets/icon-macos.png", "macos"],
  ["assets/icon.png", "full"],
]) {
  const path = resolve(repo, file);
  if (!existsSync(path)) {
    problems.push(`${file}: missing`);
    continue;
  }
  const png = readPng(readFileSync(path), file);
  problems.push(...png.problems);
  if (png.problems.length) continue;
  const bbox = alphaBoundingBox(png.idat, png.width, png.height);
  const insets = insetsOf(bbox, png.width, png.height);
  if (rule === "macos") problems.push(...macosInsetProblems(insets).map((p) => `${file}: ${p}`));
  else problems.push(...fullBleedProblems(insets).map((p) => `${file}: ${p}`));
  console.log(
    `${file}: ${png.width}x${png.height} RGBA; opaque artwork ${insets.width}x${insets.height}, inset ${insets.left}/${insets.top}/${insets.right}/${insets.bottom}`,
  );
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`icon: ${problem}`);
  process.exit(1);
}
console.log("icon: clean — 1024 RGBA icons, macOS artwork 824/1024 inset, all platform mappings present, brand mark is an inline data URI matching assets/icon.svg, assets/icon.icon template matches assets/icon.svg");
process.exit(0);
