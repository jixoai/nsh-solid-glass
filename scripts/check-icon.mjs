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
 *
 *   node scripts/check-icon.mjs              # scan this repo
 *   node scripts/check-icon.mjs --self-test  # prove the rules fire
 *
 * Exit codes: 0 clean, 1 hits, 2 not a git repository.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const REQUIRED_KEYS = ["macos", "web", "windows", "linux", "ios", "android"];
const SIZE = 1024;
const ARTWORK_INSET = 100;
const INSET_TOLERANCE = 2;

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
      continue;
    }
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) i += 1;
      i += 2;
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

/** Problems for the rendered brand mark. The site/shell logo must be the
 * real vector/raster asset imported from inside the public layer and drawn
 * through `<Image src={imported}>`, not hand-drawn Views. */
export function brandSourceProblems(source) {
  const problems = [];
  const code = stripComments(source);
  const masked = maskStrings(code);
  // Only a top-level import line counts: a matching literal inside a string
  // or expression is not an import. Require a relative path that cannot climb
  // out of src/sg (no `..` segment).
  const importMatch = code.match(/^\s*import\s+([A-Za-z_$][\w$]*)\s+from\s+["']([^"']+\.(?:svg|png))["']\s*;?\s*$/m);
  if (!importMatch) {
    problems.push("src/sg/brand.tsx must import an SVG or PNG brand asset");
  } else {
    const [, identifier, assetPath] = importMatch;
    if (!assetPath.startsWith("./") || assetPath.split("/").includes("..")) {
      problems.push("src/sg/brand.tsx must import the brand asset from inside the public layer (src/sg/**)");
    }
    const imageTags = masked.match(/<Image\b[^>]*>/g) ?? [];
    const usesImported = imageTags.some((tag) => new RegExp(`\\bsrc=\\{\\s*${identifier}\\s*\\}`).test(tag));
    if (!usesImported) {
      problems.push(`src/sg/brand.tsx must render the imported asset through <Image src={${identifier}}>`);
    }
  }
  if (/<View\b/.test(masked)) {
    problems.push("src/sg/brand.tsx must not hand-draw the brand with Views");
  }
  return problems;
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
  cases.push(["brand asset good", brandSourceProblems('import icon from "./assets/icon.svg";\nreturn <Image src={icon} />;').length, 0]);
  cases.push(["brand hand-drawn views rejected", brandSourceProblems('import icon from "./assets/icon.svg"; return <View><Image src={icon} /></View>;').length > 0, true]);
  cases.push(["brand missing asset import rejected", brandSourceProblems('const icon = "x"; return <Image src={icon} />;').length > 0, true]);
  cases.push(["brand without Image rejected", brandSourceProblems('import icon from "./assets/icon.svg"; return icon;').length > 0, true]);
  cases.push(["brand outside public layer rejected", brandSourceProblems('import icon from "../../assets/icon.svg"; return <Image src={icon} />;').length > 0, true]);
  cases.push(["brand dot-dot inside relative path rejected", brandSourceProblems('import icon from "./../assets/icon.svg"; return <Image src={icon} />;').length > 0, true]);
  cases.push(["brand import inside a string rejected", brandSourceProblems('const note = "import icon from \'./assets/icon.svg\'"; return <Image src={icon} />;').length > 0, true]);
  cases.push(["brand wrong src binding rejected", brandSourceProblems('import icon from "./assets/icon.svg"; const other = "b.png"; return <Image src={other} />;').length > 0, true]);
  cases.push(["brand comment mentions View without failing", brandSourceProblems('import icon from "./assets/icon.svg";\n// not a <View>\nreturn <Image src={icon} />;').length, 0]);
  cases.push(["brand string mentions View without failing", brandSourceProblems('import icon from "./assets/icon.svg";\nconst note = "<View>";\nreturn <Image src={icon} />;').length, 0]);
  cases.push(["svg ids unique", svgIdProblems('<linearGradient id="tile"/><path id="tileShape"/>').length, 0]);
  cases.push(["svg duplicate ids rejected", svgIdProblems('<linearGradient id="tile"/><path id="tile"/>').length > 0, true]);
  for (const [name, got, expected] of cases) {
    if (got !== expected) {
      console.error(`FAIL ${name}: expected ${expected}, got ${got}`);
      process.exit(1);
    }
    console.log(`ok   ${name}`);
  }
  console.log(`icon self-test: ${cases.length} checks passed`);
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

// The public layer must be self-contained: the mark's SVG sits inside src/sg
// and stays byte-identical to the root app-icon source. Both SVGs must have
// unique ids so fill references resolve deterministically.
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

const iconScriptRel = relative(repo, fileURLToPath(import.meta.url)).split(sep).join("/");
void iconScriptRel;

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
console.log("icon: clean — 1024 RGBA icons, macOS artwork 824/1024 inset, all platform mappings present, brand mark is a real image asset");
process.exit(0);
