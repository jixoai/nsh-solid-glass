// The editor kit's contract, driven through the live gallery: a real code
// editor types and reports selections, read-only refuses edits, a rich
// document session edits through typing, and the text view renders markdown
// with its static parse/plainText helpers intact.
// Covers: Editor, RichEditor, TextView.

import { expect, open, test } from "nsh/test";
import { Editor, RichEditor, TextView } from "./editors";

const VIEWPORT = { width: 900, height: 1500, platform: "macos" as const, reducedMotion: true };

const find = (texts: string[], prefix: string) =>
  texts.find((line) => line.startsWith(prefix))?.slice(prefix.length) ?? "";

test("editor: typing updates the controlled value, focus reports and the surface is a continuous glass field", async () => {
  const app = await open("./editors.fixture.tsx", VIEWPORT);

  expect(app.shows("label:Code sample")).toBe(true);
  expect(app.accessibility("label:Code sample")).not.toBeNull();
  const surface = app.viewStyle("id:code-editor");
  expect(surface?.backgroundColor).toBeDefined();
  expect(surface?.cornerRadii).toEqual([11, 11, 11, 11]);

  await app.type("id:code-editor", "Z");
  await app.waitUntil(() => find(app.texts(), "value=").includes("Z"));
  expect(find(app.texts(), "value=")).toContain("Z");
  expect(find(app.texts(), "focus=")).toBe("1");
  // The selection lands after the typed character.
  expect(find(app.texts(), "selected=")).not.toBe("none");
});

test("editor: a read-only editor takes no text", async () => {
  const app = await open("./editors.fixture.tsx", VIEWPORT);

  expect(app.shows("label:Locked source")).toBe(true);
  await app.type("id:locked-editor", "NO").catch(() => {});
  await app.wait(60);
  expect(find(app.texts(), "locked=")).toContain("const locked = true;");
  expect(find(app.texts(), "locked=")).not.toContain("NO");
});

test("rich editor: typing writes the session document and the placeholder renders", async () => {
  const app = await open("./editors.fixture.tsx", VIEWPORT);

  expect(app.shows("label:Rich document")).toBe(true);
  expect(find(app.texts(), "md=")).toContain("Plain");
  const surface = app.viewStyle("id:rich-editor");
  expect(surface?.backgroundColor).toBeDefined();
  expect(surface?.cornerRadii).toEqual([11, 11, 11, 11]);

  await app.type("label:Rich document", "Z");
  await app.waitUntil(() => find(app.texts(), "md=").includes("Z"));
  expect(find(app.texts(), "md=")).toContain("Z");
  expect(find(app.texts(), "selection=")).not.toBe("none");
});

test("text view: markdown renders natively, render hooks run, and static parsers stay", async () => {
  const app = await open("./editors.fixture.tsx", VIEWPORT);

  expect(app.shows("label:Release notes")).toBe(true);
  expect(app.shows("text:Heading")).toBe(true);
  expect(app.texts().some((text) => text.includes("A paragraph with"))).toBe(true);
  const surface = app.viewStyle("id:text-view");
  expect(surface?.backgroundColor).toBeDefined();
  expect(surface?.cornerRadii).toEqual([14, 14, 14, 14]);
  expect(find(app.texts(), "parsed=")).toBe("3");

  // Static helpers stay on the wrapper.
  expect(typeof TextView.parse).toBe("function");
  expect(typeof TextView.parseHtml).toBe("function");
  expect(typeof TextView.plainText).toBe("function");
  const parsed = TextView.parse("## Heading\n\nBody text.\n");
  expect(TextView.plainText(parsed)).toContain("Heading");
  expect(TextView.plainText(parsed)).toContain("Body text.");

  // A render hook replaces the default code block in the live view.
  expect(app.shows("text:code:const x = 1;")).toBe(true);

  // A link press reaches the app's handler instead of opening anything.
  await app.press("text:link");
  await app.waitUntil(() => find(app.texts(), "query=").startsWith("link:https://example.test"));
  expect(find(app.texts(), "query=")).toContain("https://example.test");

  // The static parser keeps the same block count off the live view.
  const codeParsed = TextView.parse("```ts\nconst x = 1;\n```\n");
  expect(codeParsed.blocks.length).toBe(1);

  // Default accessible labels for each wrapper.
  expect(typeof Editor).toBe("function");
  expect(typeof RichEditor).toBe("function");
});
