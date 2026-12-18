import { expect, test } from "nsh/test";
import { PLATFORM_FACTS, documentedPlatforms, measuredPlatforms } from "./platform-facts";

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

test("every row carries a blur, corners, window chrome, safe areas and a fallback", () => {
  for (const fact of PLATFORM_FACTS) {
    expect(fact.name.length).toBeGreaterThan(0);
    expect(fact.blur.length).toBeGreaterThan(0);
    expect(fact.blurDetail.length).toBeGreaterThan(0);
    expect(fact.corners.length).toBeGreaterThan(0);
    expect(fact.chrome.length).toBeGreaterThan(0);
    expect(fact.safe.length).toBeGreaterThan(0);
    expect(fact.fallback.length).toBeGreaterThan(0);
    expect(fact.evidence.length).toBeGreaterThan(0);
  }
});
