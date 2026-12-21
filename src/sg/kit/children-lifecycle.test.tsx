// Issue 111: a closed disclosure or gated slot must not construct the lazy
// children prop, one open must construct it once, and closing must dispose it.
// Every counter comes from an effect/cleanup pair inside the child, so these
// assertions fail if a guard plus a render builds the subtree twice, or if a
// closed component keeps hidden effects alive.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 1280, height: 2400, platform: "macos" as const };

test("a closed Reasoning builds no children, opens once, disposes on close and lifts closed writes (Reasoning)", async () => {
  const app = await open("./children-lifecycle.fixture.tsx", VIEWPORT);

  expect(app.texts()).toContain("reasoning 0/0");
  expect(app.shows("text:reasoning child a")).toBe(false);

  // A signal the child reads, written while the disclosure is closed, must not
  // construct or run the hidden child.
  await app.press("label:Flip reasoning mode");
  expect(app.texts()).toContain("reasoning 0/0");
  expect(app.shows("text:reasoning child b")).toBe(false);

  await app.press("label:Reason probe");
  expect(app.shows("text:reasoning child b")).toBe(true);
  expect(app.texts()).toContain("reasoning 1/0");

  // While open the child stays reactive without being rebuilt.
  await app.press("label:Flip reasoning mode");
  expect(app.shows("text:reasoning child a")).toBe(true);
  expect(app.texts()).toContain("reasoning 1/0");

  await app.press("label:Reason probe");
  await app.waitUntil(() => !app.shows("text:reasoning child a"));
  expect(app.texts()).toContain("reasoning 1/1");

  // Closed again: the hidden write neither rebuilds nor runs anything.
  await app.press("label:Flip reasoning mode");
  expect(app.texts()).toContain("reasoning 1/1");
  expect(app.shows("text:reasoning child b")).toBe(false);

  await app.press("label:Reason probe");
  expect(app.shows("text:reasoning child b")).toBe(true);
  expect(app.texts()).toContain("reasoning 2/1");
});

test("a closed TurnStatus builds no step list, opens once, disposes on close and lifts closed writes (TurnStatus)", async () => {
  const app = await open("./children-lifecycle.fixture.tsx", VIEWPORT);

  expect(app.texts()).toContain("turn 0/0");
  expect(app.shows("text:turn child a")).toBe(false);

  await app.press("label:Flip turn mode");
  expect(app.texts()).toContain("turn 0/0");
  expect(app.shows("text:turn child b")).toBe(false);

  await app.press("label:Turn probe");
  expect(app.shows("text:turn child b")).toBe(true);
  expect(app.texts()).toContain("turn 1/0");

  await app.press("label:Flip turn mode");
  expect(app.shows("text:turn child a")).toBe(true);
  expect(app.texts()).toContain("turn 1/0");

  await app.press("label:Turn probe");
  await app.waitUntil(() => !app.shows("text:turn child a"));
  expect(app.texts()).toContain("turn 1/1");

  await app.press("label:Flip turn mode");
  expect(app.texts()).toContain("turn 1/1");
  expect(app.shows("text:turn child b")).toBe(false);

  await app.press("label:Turn probe");
  expect(app.shows("text:turn child b")).toBe(true);
  expect(app.texts()).toContain("turn 2/1");
});

test("dialog and sheet footers are built once per open and disposed on close (Dialog, Sheet)", async () => {
  const app = await open("./children-lifecycle.fixture.tsx", VIEWPORT);

  expect(app.texts()).toContain("dialog-footer 0/0");
  expect(app.texts()).toContain("sheet-footer 0/0");

  await app.press("label:Open footer dialog");
  expect(app.shows("text:Footer dialog body")).toBe(true);
  await app.press("label:Close footer dialog");
  await app.waitUntil(() => !app.shows("text:Footer dialog body"));
  expect(app.texts()).toContain("dialog-footer 1/1");

  await app.press("label:Open footer dialog");
  await app.press("label:Close footer dialog");
  await app.waitUntil(() => !app.shows("text:Footer dialog body"));
  expect(app.texts()).toContain("dialog-footer 2/2");

  await app.press("label:Open footer sheet");
  expect(app.shows("text:Footer sheet body")).toBe(true);
  await app.press("label:Close footer sheet");
  await app.waitUntil(() => !app.shows("text:Footer sheet body"));
  expect(app.texts()).toContain("sheet-footer 1/1");

  await app.press("label:Open footer sheet");
  await app.press("label:Close footer sheet");
  await app.waitUntil(() => !app.shows("text:Footer sheet body"));
  expect(app.texts()).toContain("sheet-footer 2/2");
});

test("inline kit children are constructed once and disposed with their wrapper (Marker, CodeBlockLine, Tag, QuestionnaireChoice, Table)", async () => {
  const app = await open("./children-lifecycle.fixture.tsx", VIEWPORT);

  for (const name of ["marker", "code-line", "tag", "choice", "table-head", "table-cell", "table-caption"]) {
    expect(app.texts()).toContain(`${name} 1/0`);
  }
  // The legacy marker never renders its children, so they must stay unbuilt.
  expect(app.texts()).toContain("marker-legacy 0/0");

  await app.press("label:Toggle inline probes");
  for (const name of ["marker", "code-line", "tag", "choice", "table-head", "table-cell", "table-caption"]) {
    expect(app.texts()).toContain(`${name} 1/1`);
  }
  expect(app.texts()).toContain("marker-legacy 0/0");

  await app.press("label:Toggle inline probes");
  for (const name of ["marker", "code-line", "tag", "choice", "table-head", "table-cell", "table-caption"]) {
    expect(app.texts()).toContain(`${name} 2/1`);
  }
  expect(app.texts()).toContain("marker-legacy 0/0");
});
