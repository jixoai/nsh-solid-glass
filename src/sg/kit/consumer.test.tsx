// The consumer components' contract, driven through the live fixture: the
// Listbox roles, presses and keyboard, the Item row states, Status tones, the
// PasswordInput reveal toggle, PageHeader's container-query stacking and the
// InputGroup inline orientation. Assertions read the app, never a style object
// except where a resolved corner radius or opacity is the contract.

import { expect, open, test } from "nsh/test";
import { MenuSectionHeading } from "./overlays";

const VIEWPORT = { width: 1000, height: 2600, platform: "macos" as const };

const SINGLE = (rest: string) => `id:listbox-single >> ${rest}`;
const MULTI = (rest: string) => `id:listbox-multi >> ${rest}`;

test("Listbox: single selection, roles, disabled option and check mark", async () => {
  const app = await open("./consumer.fixture.tsx", VIEWPORT);

  expect(app.accessibility("id:listbox-single")?.role).toBe("listbox");
  expect(app.accessibility(SINGLE("role:option[Overview]"))?.role).toBe("option");
  expect(app.accessibility(SINGLE("role:option[Metrics]"))?.selected).toBe(true);
  expect(app.accessibility(SINGLE("role:option[Overview]"))?.selected).toBe(false);
  expect(app.shows("text:Single: metrics")).toBe(true);

  await app.press(SINGLE("role:option[Overview]"));
  await app.waitUntil(() => app.shows("text:Single: overview"));
  expect(app.shows("text:Single: overview")).toBe(true);
  expect(app.accessibility(SINGLE("role:option[Overview]"))?.selected).toBe(true);
  expect(app.accessibility(SINGLE("role:option[Metrics]"))?.selected).toBe(false);

  // The disabled option reports its state and refuses the press.
  const billing = app.accessibility(SINGLE("role:option[Billing]"));
  expect(billing?.disabled).toBe(true);
  await expect(app.press(SINGLE("role:option[Billing]"))).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  expect(app.shows("text:Single: overview")).toBe(true);

  // The selected row wears the shared glass pane and the control radius; it is
  // not the unselected row's transparent fill.
  const selectedRow = app.viewStyle(SINGLE("role:option[Overview]"));
  expect(selectedRow?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(selectedRow?.backgroundColor).toBeDefined();
  const unselected = app.viewStyle(SINGLE("role:option[Members]"));
  expect(selectedRow?.backgroundColor).not.toBe(unselected?.backgroundColor ?? null);
});

test("Listbox: group headings, empty state and the disabled list", async () => {
  const app = await open("./consumer.fixture.tsx", VIEWPORT);

  expect(app.shows("text:General")).toBe(true);
  expect(app.shows("text:Account")).toBe(true);
  expect(app.shows("id:listbox-empty-text")).toBe(true);
  expect(app.accessibility("id:listbox-empty")?.role).toBe("listbox");
  expect(app.accessibility("id:listbox-disabled")?.disabled).toBe(true);
  expect(app.viewStyle("id:listbox-disabled")?.effectiveOpacity).toBeLessThan(1);
});

test("Listbox: multiple toggles an array and skips disabled options on the keyboard", async () => {
  const app = await open("./consumer.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Multi: [\"logs\"]")).toBe(true);
  expect(app.accessibility(MULTI("role:option[Logs]"))?.selected).toBe(true);

  await app.press(MULTI("role:option[Traces]"));
  await app.waitUntil(() => app.shows("text:Multi: [\"logs\",\"traces\"]"));
  expect(app.shows("text:Multi: [\"logs\",\"traces\"]")).toBe(true);
  expect(app.accessibility(MULTI("role:option[Traces]"))?.selected).toBe(true);

  // Pressing Logs again toggles it off.
  await app.press(MULTI("role:option[Logs]"));
  await app.waitUntil(() => app.shows("text:Multi: [\"traces\"]"));
  expect(app.shows("text:Multi: [\"traces\"]")).toBe(true);

  // Press Alerts: it toggles on and keeps focus. ArrowUp skips disabled Metrics
  // and lands on Traces; Space toggles the focused Traces row off.
  await app.press(MULTI("role:option[Alerts]"));
  await app.waitUntil(() => app.shows("text:Multi: [\"traces\",\"alerts\"]"));
  expect(app.shows("text:Multi: [\"traces\",\"alerts\"]")).toBe(true);
  expect(app.accessibility(MULTI("role:option[Alerts]"))?.selected).toBe(true);
  expect(app.accessibility(MULTI("role:option[Metrics]"))?.disabled).toBe(true);

  await app.keyboard.press("up");
  await app.wait(40);
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Multi: [\"alerts\"]"));
  expect(app.shows("text:Multi: [\"alerts\"]")).toBe(true);

  // End goes to the last enabled option (Alerts) and Enter toggles it off.
  await app.keyboard.press("end");
  await app.wait(40);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Multi: []"));
  expect(app.shows("text:Multi: []")).toBe(true);
});

test("Listbox: single selection follows the keyboard (ArrowDown, Home, End, Enter/Space)", async () => {
  const app = await open("./consumer.fixture.tsx", VIEWPORT);

  // Click Overview to give it focus; ArrowDown moves to Metrics, the next
  // ArrowDown skips disabled Billing and lands on Members; Space selects it.
  await app.press(SINGLE("role:option[Overview]"));
  await app.waitUntil(() => app.shows("text:Single: overview"));
  await app.keyboard.press("down");
  await app.wait(40);
  await app.keyboard.press("down");
  await app.wait(40);
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("text:Single: members"));
  expect(app.shows("text:Single: members")).toBe(true);
  expect(app.accessibility(SINGLE("role:option[Members]"))?.selected).toBe(true);

  // Home returns to the first enabled option; Enter selects it.
  await app.keyboard.press("home");
  await app.wait(40);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Single: overview"));
  expect(app.shows("text:Single: overview")).toBe(true);

  // Clamped at the front: ArrowUp from the first enabled option stays there.
  await app.keyboard.press("up");
  await app.wait(40);
  await app.keyboard.press("enter");
  await app.wait(40);
  expect(app.shows("text:Single: overview")).toBe(true);
});

test("Item: renders slots, presses, selected pane and disabled refusal", async () => {
  const app = await open("./consumer.fixture.tsx", VIEWPORT);

  expect(app.shows("id:item-group")).toBe(true); // ItemGroup heading + rows
  expect(app.shows("id:item-separator")).toBe(true); // ItemSeparator hairline
  expect(app.shows("text:Workspace")).toBe(true);
  expect(app.shows("text:Live")).toBe(true);
  expect(app.shows("id:item-leading-slot")).toBe(true);
  expect(app.shows("text:Last item: none")).toBe(true);

  const selectedRow = app.viewStyle("id:item-selected");
  const plainRow = app.viewStyle("id:item-plain");
  expect(selectedRow?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(selectedRow?.backgroundColor).toBeDefined();
  expect(selectedRow?.backgroundColor).not.toBe(plainRow?.backgroundColor ?? null);
  expect(app.accessibility("role:button[Overview]")?.selected).toBe(true);

  await app.press("id:item-plain");
  await app.waitUntil(() => app.shows("text:Last item: metrics"));
  expect(app.shows("text:Last item: metrics")).toBe(true);

  expect(app.accessibility("role:button[Billing]")?.disabled).toBe(true);
  await expect(app.press("id:item-disabled")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  expect(app.shows("text:Last item: metrics")).toBe(true);
  expect(app.viewStyle("id:item-disabled")?.effectiveOpacity).toBeLessThan(1);

  await app.press("id:item-leading");
  await app.waitUntil(() => app.shows("text:Last item: custom"));
  expect(app.shows("text:Last item: custom")).toBe(true);
  // The custom leading slot replaces the icon tile; accessibilityLabel overrides the title.
  expect(app.accessibility("role:button[Custom leading row]")?.role).toBe("button");
});

test("Status: label, detail, tone mark and the busy live region", async () => {
  const app = await open("./consumer.fixture.tsx", VIEWPORT);

  expect(app.shows("text:All systems normal")).toBe(true);
  expect(app.shows("text:Checked just now")).toBe(true);
  expect(app.accessibility("role:status[All systems normal]")?.role).toBe("status");
  expect(app.accessibility("role:status[All systems normal]")?.busy).toBe(false);
  expect(app.accessibility("role:status[Indexing files]")?.busy).toBe(true);
  // The dot is decorative: its wrapper hides it from assistive technologies.
  expect(app.accessibility("id:status-ok-dot")).toBeNull();

  // Each tone paints its own dot ink through toneInk / muted foreground.
  const colors = ["id:status-ok-dot", "id:status-warn-dot", "id:status-bad-dot", "id:status-muted-dot", "id:status-busy-dot"].map((id) => app.viewStyle(id)?.backgroundColor ?? "");
  expect(colors.every((color) => color.length > 0)).toBe(true);
  expect(new Set(colors).size).toBe(5);
  // The dot is a 7 pt pill.
  expect(app.viewStyle("id:status-ok-dot")?.cornerRadii).toEqual([999, 999, 999, 999]);
});

test("PasswordInput: masked by default, the eye toggle reveals and labels the control", async () => {
  const app = await open("./consumer.fixture.tsx", VIEWPORT);

  expect(app.shows("id:password")).toBe(true);
  expect(app.accessibility("id:password-reveal")?.label).toBe("Show password");
  expect(app.accessibility("id:password-reveal")?.selected).toBe(false);
  expect(app.accessibility("id:password-reveal")?.role).toBe("button");

  await app.type("id:password", "s3cret");
  await app.waitUntil(() => app.shows("text:Password: s3cret"));
  expect(app.shows("text:Password: s3cret")).toBe(true);

  await app.press("id:password-reveal");
  await app.waitUntil(() => app.accessibility("id:password-reveal")?.label === "Hide password");
  expect(app.accessibility("id:password-reveal")?.label).toBe("Hide password");
  expect(app.accessibility("id:password-reveal")?.selected).toBe(true);

  // Typing still reaches the input after revealing.
  await app.type("id:password", "!");
  await app.waitUntil(() => app.shows("text:Password: s3cret!"));
  expect(app.shows("text:Password: s3cret!")).toBe(true);

  await app.press("id:password-reveal");
  await app.waitUntil(() => app.accessibility("id:password-reveal")?.label === "Show password");
  expect(app.accessibility("id:password-reveal")?.label).toBe("Show password");
  expect(app.accessibility("id:password-reveal")?.selected).toBe(false);

  // The disabled field refuses input and its error line renders through Input.
  expect(app.shows("text:Required")).toBe(true);
  expect(app.accessibility("id:password-disabled")?.disabled).toBe(true);
});

test("PageHeader: wide sits on one row, narrow stacks its actions below the title", async () => {
  const app = await open("./consumer.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Release pipeline")).toBe(true);
  expect(app.shows("text:Every run, artifact and approval in one place.")).toBe(true);
  expect(app.shows("text:Workspace")).toBe(true);
  expect(app.shows("id:header-wide-action")).toBe(true);
  expect(app.accessibility("id:header-wide-title")?.level).toBe(1);
  expect(app.accessibility("id:header-wide-title")?.role).toBe("header");

  const actionWide = app.layout("id:header-wide-action");
  const titleWide = app.layout("id:header-wide-title");
  expect(Boolean(actionWide && titleWide)).toBe(true);
  expect(actionWide!.y < titleWide!.y + titleWide!.height).toBe(true);

  const titleNarrow = app.layout("id:header-narrow-title");
  const actionNarrow = app.layout("id:header-narrow-action");
  expect(Boolean(titleNarrow && actionNarrow)).toBe(true);
  expect(actionNarrow!.y > titleNarrow!.y + titleNarrow!.height).toBe(true);
});

test("InputGroup inline: one row frame, prefix and suffix addons, typing; stacked unchanged", async () => {
  const app = await open("./consumer.fixture.tsx", VIEWPORT);

  // Inline frame: one 36 pt row with the control radius.
  const frame = app.layout("id:ig-inline");
  const frameStyle = app.viewStyle("id:ig-inline");
  expect(frame?.height).toBe(36);
  expect(frameStyle?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(app.shows("text:https://")).toBe(true);
  expect(app.shows("text:⌘K")).toBe(true);
  expect(app.shows("id:ig-inline-go")).toBe(true);

  const prefix = app.layout("text:https://");
  const input = app.layout("id:ig-inline-input");
  const suffix = app.layout("id:ig-inline-go");
  expect(Boolean(prefix && input && suffix)).toBe(true);
  // Prefix left of the input, the trailing action right of it, centres on one row.
  expect(prefix!.x < input!.x).toBe(true);
  expect(suffix!.x > input!.x).toBe(true);
  expect(Math.abs(prefix!.y + prefix!.height / 2 - (input!.y + input!.height / 2))).toBeLessThan(6);

  await app.type("id:ig-inline-input", "docs.test");
  await app.waitUntil(() => app.shows("text:URL: docs.test"));
  expect(app.shows("text:URL: docs.test")).toBe(true);

  // Stacked remains the composer frame: taller than 36 with the block addon above.
  const stacked = app.layout("id:ig-stacked");
  expect(stacked!.height).toBeGreaterThan(36);
  expect(app.shows("text:Component")).toBe(true);

  // Disabled dims the frame once.
  expect(app.viewStyle("id:ig-inline-disabled")?.effectiveOpacity).toBeLessThan(1);
});

test("MenuSectionHeading renders a muted header row inside an open menu, not a menu item", async () => {
  const app = await open("./consumer.fixture.tsx", VIEWPORT);
  expect(typeof MenuSectionHeading).toBe("function");

  // The menu opens on its trigger (the fixture starts closed when the group is
  // toggled by the press; it is open at mount, so the heading shows at once).
  if (!app.shows("id:menu-heading")) {
    await app.press("label:Open section menu");
  }
  await app.waitFor("id:menu-heading");
  expect(app.shows("text:Section")).toBe(true);
  const heading = app.accessibility("id:menu-heading");
  expect(heading?.role).toBe("header");
  expect(heading?.level).toBe(3);
  // Not a menu item: the only menuitem is Rename.
  expect(app.accessibility("role:menuitem[Section]")).toBeNull();
  expect(app.accessibility("role:menuitem[Rename]")).not.toBeNull();

  await app.press("text:Rename");
  await app.waitUntil(() => app.shows("text:Last item: menu-rename"));
  expect(app.shows("text:Last item: menu-rename")).toBe(true);
});
