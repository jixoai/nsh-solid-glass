// The platform truth this demo states, once.
//
// Every page that shows a platform matrix reads this list, so the Platform
// page, the Layout page and the docs cannot drift. A row is either measured
// on a real host or documented from the generated nsh 0.11.1 types and the nsh
// docs; nothing is marked verified without a run. Keep `research/platform-matrix-0.10.md`
// in step when a row changes.
//
// A row carries structure (id, short name, scope, blur tone, status) and the
// translation keys of its copy. The copy itself lives in `locales/platform.*`
// for both languages, so `platformFacts()` is the only reader: call it inside
// JSX and a language switch re-reads every row.

import { t, type TranslationKey } from "nsh/i18n";

export type PlatformId = "macos" | "windows" | "linux" | "ios" | "android" | "web" | "gpui" | "tui";
export type PlatformStatus = "measured" | "documented";
export type PlatformScope = "app" | "embed";

/** The copy fields every row must provide, in both locales. */
export type PlatformFactField = "name" | "blur" | "blurDetail" | "corners" | "chrome" | "safe" | "fallback" | "verdict" | "evidence";

export const PLATFORM_FACT_FIELDS: PlatformFactField[] = ["name", "blur", "blurDetail", "corners", "chrome", "safe", "fallback", "verdict", "evidence"];

export type PlatformFact = {
  id: PlatformId;
  /** A short technical name for a compact row or chip; not translated. */
  short: string;
  scope: PlatformScope;
  /** Backdrop blur / system material: the chip's tone. */
  blurTone: "default" | "secondary" | "outline" | "destructive";
  status: PlatformStatus;
  keys: Record<PlatformFactField, TranslationKey>;
};

/** The one row shape a page renders: structure plus the resolved copy. */
export type LocalizedPlatformFact = Omit<PlatformFact, "keys"> & Record<PlatformFactField, string>;

const factKey = (id: PlatformId, field: PlatformFactField): TranslationKey => `platform.facts.${id}.${field}` as TranslationKey;

const keysOf = (id: PlatformId): Record<PlatformFactField, TranslationKey> => ({
  name: factKey(id, "name"),
  blur: factKey(id, "blur"),
  blurDetail: factKey(id, "blurDetail"),
  corners: factKey(id, "corners"),
  chrome: factKey(id, "chrome"),
  safe: factKey(id, "safe"),
  fallback: factKey(id, "fallback"),
  verdict: factKey(id, "verdict"),
  evidence: factKey(id, "evidence"),
});

const row = (id: PlatformId, short: string, scope: PlatformScope, blurTone: PlatformFact["blurTone"], status: PlatformStatus): PlatformFact => ({
  id,
  short,
  scope,
  blurTone,
  status,
  keys: keysOf(id),
});

export const PLATFORM_FACTS: PlatformFact[] = [
  row("macos", "macOS", "app", "default", "measured"),
  row("windows", "Windows", "app", "secondary", "measured"),
  row("linux", "Linux", "app", "destructive", "documented"),
  row("ios", "iOS", "app", "default", "documented"),
  row("android", "Android", "app", "destructive", "documented"),
  row("web", "Web", "app", "default", "measured"),
  row("gpui", "GPUI", "embed", "destructive", "documented"),
  row("tui", "TUI", "embed", "destructive", "documented"),
];

/** Every row with its copy resolved in the language the app shows. Call it
 * inside JSX (or inside a function evaluated there) so a language switch
 * updates the matrix. */
export function platformFacts(): LocalizedPlatformFact[] {
  return PLATFORM_FACTS.map((fact) => ({
    id: fact.id,
    short: fact.short,
    scope: fact.scope,
    blurTone: fact.blurTone,
    status: fact.status,
    name: t(fact.keys.name),
    blur: t(fact.keys.blur),
    blurDetail: t(fact.keys.blurDetail),
    corners: t(fact.keys.corners),
    chrome: t(fact.keys.chrome),
    safe: t(fact.keys.safe),
    fallback: t(fact.keys.fallback),
    verdict: t(fact.keys.verdict),
    evidence: t(fact.keys.evidence),
  }));
}

export const measuredPlatforms = PLATFORM_FACTS.filter((p) => p.status === "measured").map((p) => p.short);
export const documentedPlatforms = PLATFORM_FACTS.filter((p) => p.status === "documented").map((p) => p.short);
