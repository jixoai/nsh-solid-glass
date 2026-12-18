import { expect, test } from "nsh/test";
import { PLATFORM_FACT_FIELDS, PLATFORM_FACTS, documentedPlatforms, measuredPlatforms } from "./platform-facts";

test("the matrix covers every nsh app platform plus the two embed targets", () => {
  const ids = PLATFORM_FACTS.map((p) => p.id);
  expect(ids).toEqual(["macos", "windows", "linux", "ios", "android", "web", "gpui", "tui"]);
  expect(new Set(ids).size).toBe(ids.length);
  expect(PLATFORM_FACTS.filter((p) => p.scope === "app").map((p) => p.short)).toEqual([
    "macOS",
    "Windows",
    "Linux",
    "iOS",
    "Android",
    "Web",
  ]);
  expect(PLATFORM_FACTS.filter((p) => p.scope === "embed").map((p) => p.short)).toEqual(["GPUI", "TUI"]);
});

test("only the two platforms run on this host are measured", () => {
  expect(measuredPlatforms).toEqual(["macOS", "Web"]);
  expect(documentedPlatforms).toEqual(["Windows", "Linux", "iOS", "Android", "GPUI", "TUI"]);
});

test("every row carries a translated name, blur, corners, window chrome, safe areas and a fallback", () => {
  for (const fact of PLATFORM_FACTS) {
    expect(fact.short.length).toBeGreaterThan(0);
    // Every copy field resolves through `locales/platform.*`; the row itself
    // only names the key, so a missing translation cannot pass silently.
    for (const field of PLATFORM_FACT_FIELDS) {
      expect(fact.keys[field]).toBe(`platform.facts.${fact.id}.${field}`);
    }
  }
});
