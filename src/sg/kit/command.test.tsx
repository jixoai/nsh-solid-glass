// The Command wrapper's cancel and search contract: Escape with an empty query
// reports onCancel (so a host Dialog can close), autoFocus takes the search
// field, loading hides the empty state, and caller search slots replace the
// defaults. The fixture drives the public kit only.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 1000, height: 900, platform: "macos" as const };

test("Command: autoFocus focuses the search field and the default palette stays unfocused", async () => {
  const app = await open("./command.fixture.tsx", VIEWPORT);

  // The wrapper's focus event confirms the autoFocus palette took focus at mount.
  expect(app.shows("text:auto focus=focused")).toBe(true);
  expect(app.texts()).toContain("default focus=none");

  // A hardware key reaches only the focused field: autoFocus owns it.
  await app.keyboard.press("a");
  await app.waitUntil(() => app.value("label:Search auto") === "a");
  expect(app.value("label:Search auto")).toBe("a");
  expect(app.value("label:Search default")).toBe("");
});

test("Command: Escape with an empty query invokes onCancel", async () => {
  const app = await open("./command.fixture.tsx", VIEWPORT);

  expect(app.shows("text:auto cancels=0")).toBe(true);

  // Empty query: Escape reports cancel at once.
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.shows("text:auto cancels=1"));
  expect(app.shows("text:auto cancels=1")).toBe(true);

  // A non-empty query is cleared first and does not cancel; the next Escape does.
  await app.keyboard.press("a");
  await app.waitUntil(() => app.value("label:Search auto") === "a");
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.value("label:Search auto") === "");
  expect(app.value("label:Search auto")).toBe("");
  expect(app.shows("text:auto cancels=1")).toBe(true);

  await app.keyboard.press("escape");
  await app.waitUntil(() => app.shows("text:auto cancels=2"));
  expect(app.shows("text:auto cancels=2")).toBe(true);
});

test("Command: loading hides the empty state and shows it again when cleared", async () => {
  const app = await open("./command.fixture.tsx", VIEWPORT);

  await app.type("label:Search auto", "zzz");
  await app.waitUntil(() => app.shows("text:No matching command"));
  expect(app.shows("text:No matching command")).toBe(true);

  await app.press("id:toggle-loading");
  await app.waitUntil(() => !app.shows("text:No matching command"));
  expect(app.shows("text:No matching command")).toBe(false);

  await app.press("id:toggle-loading");
  await app.waitUntil(() => app.shows("text:No matching command"));
  expect(app.shows("text:No matching command")).toBe(true);
});

test("Command: caller searchPrefix and searchSuffix replace the default slots", async () => {
  const app = await open("./command.fixture.tsx", VIEWPORT);

  expect(app.shows("id:cmd-auto >> text:custom prefix")).toBe(true);
  expect(app.shows("id:cmd-auto >> text:custom suffix")).toBe(true);
  expect(app.shows("id:cmd-auto >> text:esc")).toBe(false);
  // With no suffix passed, the default esc hint pill is unchanged.
  expect(app.shows("id:cmd-default >> text:esc")).toBe(true);
});
