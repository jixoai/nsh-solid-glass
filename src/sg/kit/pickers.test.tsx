// The EmojiPicker wrapper's contract, driven through a live mount: real
// nsh/base picker behaviour (search, selection, skin tone, groups, cancel, ref)
// over the Solid Glass styling. Assertions read the app, never the source.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 600, height: 640 };

test("the picker wears the glass pane and its cells and headings carry SG radii and ink", async () => {
  const app = await open("./pickers.fixture.tsx", VIEWPORT);
  await app.waitFor("label:Alpha face", { timeout: 8000 });

  const root = app.viewStyle("id:emoji-picker");
  expect(root).not.toBeNull();
  expect(root?.cornerRadii).toEqual([14, 14, 14, 14]);
  expect(root?.backgroundColor).toBeDefined();
  expect((root?.boxShadow?.length ?? 0) > 0).toBe(true);
  expect(app.layout("id:emoji-picker")?.width).toBe(380);

  // The wrapper forwards the picker label; the input forwards the search label.
  expect(app.accessibility("label:Emoji picker")).not.toBeNull();
  expect(app.shows("label:Search emoji")).toBe(true);

  const cell = app.viewStyle("label:Alpha face");
  expect(cell?.cornerRadii).toEqual([8, 8, 8, 8]);

  const heading = app.spanStyle("text:Smileys & emotion");
  expect(heading.fontSize).toBe(11);
  expect(heading.fontWeight).toBe(600);

  expect(app.shows("label:Beta face")).toBe(true);
});

test("typing filters, the ref counts matches and choosing an emoji reports via signals", async () => {
  const app = await open("./pickers.fixture.tsx", VIEWPORT);
  await app.waitFor("label:Alpha face", { timeout: 8000 });

  await app.type("label:Search emoji", "zebrafruit");
  expect(app.value("label:Search emoji")).toBe("zebrafruit");
  expect(app.shows("text:Query: zebrafruit")).toBe(true);

  expect(app.shows("label:Alpha face")).toBe(true);
  expect(app.shows("label:Beta face")).toBe(false);

  await app.press("label:Count matches");
  await app.waitUntil(() => app.shows("text:Matches: 1"));

  await app.press("label:Alpha face");
  expect(app.shows("text:Selected emoji: 😀")).toBe(true);
  expect(app.shows("text:Selected base: 😀")).toBe(true);
  expect(app.shows("text:Selected label: Alpha face")).toBe(true);
  expect(app.shows("text:Selected skin: none")).toBe(true);

  await app.clear("label:Search emoji");
  await app.waitUntil(() => app.shows("text:Query: empty"));
  await app.waitUntil(() => app.shows("label:Beta face"));
  expect(app.shows("label:Beta face")).toBe(true);
});

test("skin tone, groups, empty slot and cancel stay native and overridable", async () => {
  const app = await open("./pickers.fixture.tsx", VIEWPORT);
  await app.waitFor("label:Alpha face", { timeout: 8000 });

  await app.press("label:Cycle skin tone");
  expect(app.shows("text:Skin: medium")).toBe(true);

  await app.type("label:Search emoji", "handwave");
  await app.waitFor("label:Wave hand", { timeout: 4000 });
  await app.press("label:Wave hand");
  expect(app.shows("text:Selected emoji: 👋🏽")).toBe(true);
  expect(app.shows("text:Selected base: 👋")).toBe(true);
  expect(app.shows("text:Selected label: Wave hand")).toBe(true);
  expect(app.shows("text:Selected skin: medium")).toBe(true);

  // Restricting groups to Smileys hides the People group even for its match.
  await app.press("label:Toggle groups");
  expect(app.shows("text:Groups: Smileys")).toBe(true);
  await app.waitUntil(() => app.shows("text:No matching emoji"));
  expect(app.shows("label:Wave hand")).toBe(false);

  // Custom empty copy is reactive; the default returns when cleared.
  await app.press("label:Toggle labels");
  await app.waitUntil(() => app.shows("text:Nothing here"));
  expect(app.shows("text:No matching emoji")).toBe(false);
  await app.press("label:Toggle labels");
  await app.waitUntil(() => app.shows("text:No matching emoji"));
  expect(app.shows("text:Nothing here")).toBe(false);

  await app.press("label:Toggle groups");
  await app.waitUntil(() => app.shows("label:Wave hand"));
  expect(app.shows("label:Wave hand")).toBe(true);

  await app.clear("label:Search emoji");
  await app.waitUntil(() => app.shows("text:Query: empty"));
  await app.press("label:Focus search");
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.shows("text:Cancelled: 1"));
  expect(app.shows("text:Cancelled: 1")).toBe(true);
});
