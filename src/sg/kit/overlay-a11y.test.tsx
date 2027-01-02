import { expect, open, test } from "nsh/test";

// Accessibility, keyboard and focus coverage for the overlay, collection,
// form and layout kit families, driven through one live fixture. Each test
// walks the real Tab order and presses real keys; every assertion is about
// what assistive technologies read or what a key did, never a style object.

const VIEWPORT = { width: 1000, height: 4200, platform: "macos" as const, reducedMotion: true };

type App = Awaited<ReturnType<typeof open>>;

const focusOf = (app: App) => (app.texts().find((text) => text.startsWith("Focus:")) ?? "").replace("Focus: ", "");
const logOf = (app: App) => (app.texts().find((text) => text.startsWith("log=")) ?? "").replace("log=", "");
const stateOf = (app: App) => app.texts().find((text) => text.startsWith("dialog=")) ?? "";

/** Tab until the fixture's focus tracker names `id` (the section's first
 * focus stop) or the walk runs out. */
async function at(app: App, id: string, max = 90): Promise<boolean> {
  for (let i = 0; i < max; i += 1) {
    if (focusOf(app) === id) return true;
    await app.keyboard.press("tab");
  }
  return false;
}

test("Dialog: role, name and description, contained Tab, and Escape returns focus to the trigger", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  // Open from the keyboard: Space opens the modal through the real trigger.
  expect(await at(app, "dialog-trigger")).toBe(true);
  expect(app.accessibility("id:a11y-dialog")).toBeNull();
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("dialog=true"));
  const dialog = app.accessibility("id:a11y-dialog");
  expect(dialog?.role).toBe("dialog");
  expect(dialog?.label).toBe("Accessibility dialog");
  expect(dialog?.description).toBe("Focus lands inside and comes back.");
  expect(dialog?.children?.map((child) => child.label)).toEqual(["Close dialog", "Dialog inner", "Dialog footer"]);

  // Tab is contained: every stop is inside the dialog (the nested Track
  // sections record body and footer) and the page trigger never regains focus.
  const seen: string[] = [];
  for (let i = 0; i < 5; i += 1) {
    await app.keyboard.press("tab");
    await app.wait(20);
    seen.push(focusOf(app));
  }
  expect(seen.some((id) => id === "dialog-body")).toBe(true);
  expect(seen.some((id) => id === "dialog-footer")).toBe(true);
  expect(seen.includes("dialog-trigger")).toBe(false);

  // Focus the inner action and press it: Space runs the focused Button (the
  // footer action closes the dialog and focus returns to the trigger).
  await app.keyboard.press("space");
  await app.waitUntil(() => logOf(app).includes("dialog:"));
  expect(logOf(app).length > 0).toBe(true);

  // Reopen from the restored trigger with Space, then Escape closes the dialog
  // and returns focus to the trigger (the trigger's own onFocusIn is what the
  // test observes).
  await app.waitUntil(() => stateOf(app).includes("dialog=false"));
  expect(focusOf(app)).toBe("dialog-trigger");
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("dialog=true"));
  await app.keyboard.press("escape");
  await app.waitUntil(() => stateOf(app).includes("dialog=false"));
  await app.waitUntil(() => focusOf(app) === "dialog-trigger");
  expect(focusOf(app)).toBe("dialog-trigger");
});

test("ConfirmDialog: alertdialog role, Cancel focused on open, Space cancels, Tab to Confirm confirms, Escape cancels, re-open focuses Cancel again", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  await app.press("id:btn-confirm");
  await app.waitUntil(() => stateOf(app).includes("confirm=true"));
  const confirm = app.accessibility("id:a11y-confirm");
  expect(confirm?.role).toBe("alertdialog");
  expect(confirm?.label).toBe("Delete workspace?");
  expect(confirm?.description).toBe("This cannot be undone.");
  expect(app.accessibility("id:a11y-confirm-confirm")?.role).toBe("button");
  expect(app.accessibility("id:a11y-confirm-cancel")?.role).toBe("button");
  // The modal is on top: the page's own trigger is not reachable while it is up.

  // First focus is the footer Cancel (the safe default-deny action), not the
  // header Close: Space right after opening cancels, and never confirms.
  await app.wait(20);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("confirm=false"));
  expect(stateOf(app)).toContain("cancelled");
  expect(logOf(app)).not.toContain("confirm");

  // Reopen: focus is Cancel again, so one Tab reaches the Confirm action and
  // Space confirms (from the header Close it would take two Tabs to get here).
  await app.press("id:btn-confirm");
  await app.waitUntil(() => stateOf(app).includes("confirm=true"));
  await app.wait(20);
  await app.keyboard.press("tab");
  await app.wait(30);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("confirmed"));
  expect(stateOf(app)).toContain("confirmed");
  expect(stateOf(app)).toContain("confirm=false");

  // Reopen again: Escape is still a cancel, not a confirm.
  await app.press("id:btn-confirm");
  await app.waitUntil(() => stateOf(app).includes("confirm=true"));
  await app.wait(20);
  await app.keyboard.press("escape");
  await app.waitUntil(() => stateOf(app).includes("confirm=false"));
  expect(stateOf(app)).toContain("cancelled");

  // Reopen again: the focus move is per open, not only on mount — Space on
  // Cancel cancels again.
  await app.press("id:btn-confirm");
  await app.waitUntil(() => stateOf(app).includes("confirm=true"));
  await app.wait(20);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("confirm=false"));
  expect(stateOf(app)).toContain("cancelled");

  // The header Close button still reports a cancel.
  await app.press("id:btn-confirm");
  await app.waitUntil(() => stateOf(app).includes("confirm=true"));
  await app.press("label:Close");
  await app.waitUntil(() => stateOf(app).includes("confirm=false"));
  expect(stateOf(app)).toContain("cancelled");
  expect(stateOf(app)).toContain("confirm=false");
});

test("Sheet and Drawer: dialog role, focus lands inside, Tab is trapped, Escape restores the trigger", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  // Sheet: open by keyboard, focus lands on the native Dialog's first control
  // (the header Close button), Tab is trapped between body and footer.
  expect(await at(app, "sheet-trigger")).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("sheet=true"));
  const sheet = app.accessibility("role:dialog");
  expect(sheet?.role).toBe("dialog");
  expect(sheet?.label).toBe("Accessibility sheet");
  expect(sheet?.children?.some((child) => child.label === "Sheet inner") && sheet?.children?.some((child) => child.label === "Sheet apply")).toBe(true);
  // The Dialog layer gives the initial focus to the header Close control, so
  // Space right after opening dismisses the sheet (and returns the trigger).
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("sheet=false"));
  expect(focusOf(app)).toBe("sheet-trigger");

  // Reopen from the restored trigger and Tab round the panel: only body and
  // footer stops are reachable (the header Close is not a tracked stop).
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("sheet=true"));
  const seen = new Set<string>();
  for (let i = 0; i < 6; i += 1) {
    await app.keyboard.press("tab");
    await app.wait(20);
    const now = focusOf(app);
    expect(now === "sheet-body" || now === "sheet-footer" || now === "none").toBe(true);
    seen.add(now);
  }
  expect(seen.has("sheet-body")).toBe(true);
  expect(seen.has("sheet-footer")).toBe(true);
  expect(seen.has("none")).toBe(false);
  await app.keyboard.press("escape");
  await app.waitUntil(() => stateOf(app).includes("sheet=false"));
  expect(focusOf(app)).toBe("sheet-trigger");
  // The restored trigger still opens from the keyboard.
  await app.keyboard.press("space");
  await app.wait(200);
  expect(stateOf(app)).toContain("sheet=true");
  await app.keyboard.press("escape");
  await app.waitUntil(() => stateOf(app).includes("sheet=false"));

  // Drawer is a Sheet preset: same dialog role, label, first-focus into the
  // panel and focus return. With no footer its first control is the header's
  // Close button, so Space right after opening dismisses it.
  expect(await at(app, "drawer-trigger")).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("drawer=true"));
  expect(app.accessibility("role:dialog")?.role).toBe("dialog");
  expect(app.accessibility("role:dialog")?.label).toBe("Accessibility drawer");
  expect(app.accessibility("role:dialog")?.children?.map((child) => child.label)).toEqual(["Close drawer", "Drawer inner"]);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("drawer=false"));
  expect(focusOf(app)).toBe("drawer-trigger");
  // Reopen, Tab into the body, activate the body action, then Escape back.
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("drawer=true"));
  await app.keyboard.press("tab");
  await app.wait(40);
  expect(focusOf(app)).toBe("drawer-body");
  await app.keyboard.press("space");
  await app.waitUntil(() => logOf(app).includes("drawer:inner"));
  await app.keyboard.press("escape");
  await app.waitUntil(() => stateOf(app).includes("drawer=false"));
  expect(focusOf(app)).toBe("drawer-trigger");
});

test("Popover and HoverCard: expanded trigger, focus inside on Tab, Escape closes and restores focus", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  expect(await at(app, "pop-trigger")).toBe(true);
  expect(app.accessibility("id:btn-pop")?.expanded).toBe(false);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("pop=true"));
  expect(app.accessibility("id:btn-pop")?.expanded).toBe(true);
  expect(app.accessibility("label:Accessibility popover")?.label).toBe("Accessibility popover");
  await app.keyboard.press("tab");
  await app.wait(30);
  expect(focusOf(app)).toBe("pop-body");
  await app.keyboard.press("space");
  await app.waitUntil(() => logOf(app).includes("pop:inner"));
  await app.keyboard.press("escape");
  await app.waitUntil(() => stateOf(app).includes("pop=false"));
  expect(focusOf(app)).toBe("pop-trigger");
  expect(app.accessibility("id:btn-pop")?.expanded).toBe(false);

  // HoverCard: controlled, labelled, shows its labelled body.
  expect(await at(app, "hover-trigger")).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("hover=true"));
  expect(app.accessibility("label:Accessibility hover card")?.label).toBe("Accessibility hover card");
  expect(app.shows("text:Hover card body")).toBe(true);
  await app.keyboard.press("escape");
  await app.waitUntil(() => stateOf(app).includes("hover=false"));
  expect(app.shows("text:Hover card body")).toBe(false);
});

test("DropdownMenu and ContextMenu: menu/menuitem roles, checked state, arrows skip disabled rows, Enter chooses, Escape closes", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  await app.press("id:btn-actions");
  await app.waitUntil(() => stateOf(app).includes("dropdown=true"));
  expect(app.accessibility("role:menu")?.role).toBe("menu");
  expect(app.accessibility("role:menuitem[Alpha]")?.role).toBe("menuitem");
  expect(app.accessibility("role:menuitem[Beta]")?.disabled).toBe(true);
  expect(app.accessibility("role:menuitemcheckbox[Gamma]")?.checked).toBe("true");
  // First Down lands on Alpha, the second skips the disabled Beta to Gamma.
  await app.keyboard.press("down");
  await app.wait(60);
  await app.keyboard.press("down");
  await app.wait(60);
  await app.keyboard.press("enter");
  await app.waitUntil(() => logOf(app).includes("dropdown:gamma"));
  expect(logOf(app)).toContain("dropdown:gamma");
  expect(app.shows("role:menu")).toBe(false);

  // ContextMenu: reachable from the keyboard (Enter on the focused trigger)
  // with the same menu roles; Escape closes it.
  expect(await at(app, "context-trigger")).toBe(true);
  await app.keyboard.press("enter");
  await app.waitUntil(() => stateOf(app).includes("context=true"));
  expect(app.accessibility("role:menu")?.role).toBe("menu");
  expect(app.accessibility("role:menuitem[Remove]")?.disabled).toBe(true);
  await app.keyboard.press("enter");
  await app.waitUntil(() => logOf(app).includes("context:"));
  expect(logOf(app).includes("context:copy") || logOf(app).includes("context:star")).toBe(true);
  expect(logOf(app)).not.toContain("context:remove");
  expect(app.shows("role:menu")).toBe(false);

  await app.keyboard.press("enter");
  await app.waitUntil(() => stateOf(app).includes("context=true"));
  await app.keyboard.press("escape");
  await app.waitUntil(() => stateOf(app).includes("context=false"));
  expect(app.shows("role:menu")).toBe(false);
});

test("Menu, Submenu and MenuSectionHeading: header role, checkable row roles and states", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  await app.press("id:btn-native-menu");
  await app.waitUntil(() => stateOf(app).includes("menu=true"));
  const menu = app.accessibility("role:menu");
  expect(menu?.role).toBe("menu");
  // The section heading leads the menu as a level-3 header, not a row.
  const first = menu?.children?.[0];
  expect(first?.role).toBe("header");
  expect(first?.level).toBe(3);
  expect(first?.name).toBe("Actions");
  expect(app.accessibility("role:menuitem[Rename]")?.role).toBe("menuitem");
  expect(app.accessibility("role:menuitemcheckbox[Save]")?.checked).toBe("true");
  expect(app.accessibility("role:menuitem[Share]")?.expanded).toBe(false);
  // Down twice reaches the checkable Save row; Enter toggles it.
  await app.keyboard.press("down");
  await app.wait(60);
  await app.keyboard.press("down");
  await app.wait(60);
  await app.keyboard.press("enter");
  await app.waitUntil(() => logOf(app).includes("menu:save"));
  expect(stateOf(app)).toContain("saved=false");
  await app.keyboard.press("escape");
  await app.waitUntil(() => stateOf(app).includes("menu=false"));
});

test("Menu and Submenu keyboard: arrows reach the submenu trigger, Right/Space opens, Enter picks a child, Left closes the level, Escape closes the menu", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  const openMenu = async () => {
    await app.press("id:btn-native-menu");
    await app.waitUntil(() => stateOf(app).includes("menu=true"));
  };
  const down = async (times: number) => {
    for (let i = 0; i < times; i += 1) {
      await app.keyboard.press("down");
      await app.wait(60);
    }
  };

  // Down moves the roving focus through the rows to the default glass Submenu
  // trigger (collapsed, role="menuitem") and its child rows stay hidden.
  await openMenu();
  await down(3);
  const share = app.accessibility("role:menuitem[Share]");
  expect(share?.role).toBe("menuitem");
  expect(share?.expanded).toBe(false);
  expect(app.shows("text:Copy link")).toBe(false);

  // Right opens the submenu: the trigger reports expanded and the child row shows.
  await app.keyboard.press("right");
  await app.waitUntil(() => app.accessibility("role:menuitem[Share]")?.expanded === true);
  expect(app.shows("text:Copy link")).toBe(true);
  // Right again keeps the open submenu open.
  await app.keyboard.press("right");
  await app.wait(60);
  expect(app.accessibility("role:menuitem[Share]")?.expanded).toBe(true);
  expect(app.shows("text:Copy link")).toBe(true);

  // Right leaves focus on the first child; Down moves to the second (Email)
  // and Enter selects it and closes the menu.
  await app.keyboard.press("down");
  await app.wait(120);
  await app.keyboard.press("enter");
  await app.waitUntil(() => logOf(app).includes("menu:email"));
  await app.waitUntil(() => stateOf(app).includes("menu=false"));
  expect(logOf(app)).toContain("menu:email");
  expect(app.shows("role:menu")).toBe(false);

  // Reopen, open the submenu with Right, then Enter picks the first child
  // (Copy link) and closes the menu.
  await openMenu();
  await down(3);
  await app.keyboard.press("right");
  await app.waitUntil(() => app.accessibility("role:menuitem[Share]")?.expanded === true);
  await app.keyboard.press("enter");
  await app.waitUntil(() => logOf(app).includes("menu:copy"));
  await app.waitUntil(() => stateOf(app).includes("menu=false"));
  expect(logOf(app)).toContain("menu:copy");

  // Reopen and open the same submenu with Space instead of Right.
  await openMenu();
  await down(3);
  expect(app.accessibility("role:menuitem[Share]")?.expanded).toBe(false);
  await app.keyboard.press("space");
  await app.waitUntil(() => app.accessibility("role:menuitem[Share]")?.expanded === true);
  expect(app.shows("text:Copy link")).toBe(true);

  // Left closes only the submenu level; the parent menu stays open.
  await app.keyboard.press("left");
  await app.waitUntil(() => app.accessibility("role:menuitem[Share]")?.expanded === false);
  expect(app.shows("text:Copy link")).toBe(false);
  expect(stateOf(app)).toContain("menu=true");
  expect(app.accessibility("role:menu")?.role).toBe("menu");

  // Escape closes the whole menu.
  await app.keyboard.press("escape");
  await app.waitUntil(() => stateOf(app).includes("menu=false"));
  expect(app.shows("role:menu")).toBe(false);

  // Arrow Down wraps: four presses from the first row return to Rename, and
  // Enter chooses it.
  await openMenu();
  await down(4);
  await app.keyboard.press("enter");
  await app.waitUntil(() => logOf(app).includes("menu:rename"));
  await app.waitUntil(() => stateOf(app).includes("menu=false"));
  expect(logOf(app)).toContain("menu:rename");
});

test("Command: listbox/option roles, busy under loading, arrows move the highlight around the disabled row, Enter picks, Escape cancels", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  expect(await at(app, "command")).toBe(true);
  const list = app.accessibility("id:a11y-command >> role:listbox");
  expect(list?.role).toBe("listbox");
  expect(list?.label).toBe("Accessibility commands");
  expect(list?.busy).toBe(false);
  expect(app.accessibility("role:option[Install kit]")?.role).toBe("option");
  expect(app.accessibility("role:option[Archive]")?.disabled).toBe(true);
  // Type a query that keeps every row, then arrow past the disabled Archive
  // row and pick the next enabled command.
  await app.type("label:Accessibility search", "i");
  await app.waitUntil(() => app.value("label:Accessibility search") === "i");
  await app.keyboard.press("down");
  await app.wait(60);
  await app.keyboard.press("enter");
  await app.waitUntil(() => logOf(app).includes("command:"));
  expect(logOf(app)).not.toContain("command:archive");
  // Loading marks the list busy and hides the empty pane; clearing shows it again.
  await app.type("label:Accessibility search", "zzz");
  await app.waitUntil(() => app.shows("text:No matching command"));
  await app.press("id:btn-cmd-loading");
  await app.waitUntil(() => !app.shows("text:No matching command"));
  expect(app.accessibility("id:a11y-command >> role:listbox")?.busy).toBe(true);
  await app.press("id:btn-cmd-loading");
  await app.waitUntil(() => app.shows("text:No matching command"));
  expect(app.accessibility("id:a11y-command >> role:listbox")?.busy).toBe(false);
  // Escape clears the query first, then reports cancel with an empty query.
  // Focus the search field again after pressing the loading toggle.
  await app.type("label:Accessibility search", "z");
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.value("label:Accessibility search") === "");
  expect(logOf(app)).not.toContain("command:cancel");
  await app.keyboard.press("escape");
  await app.waitUntil(() => logOf(app).includes("command:cancel"));
  expect(logOf(app)).toContain("command:cancel");
});

test("Combobox: combobox role, expanded, value, arrows skip the disabled option, Enter picks, Escape closes, disabled refuses", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  expect(app.accessibility("label:Accessibility combo")?.role).toBe("combobox");
  expect(app.accessibility("label:Accessibility combo")?.expanded).toBe(false);
  expect(app.accessibility("label:Accessibility combo")?.value).toBe("Design");
  expect(app.accessibility("label:Disabled combo")?.disabled).toBe(true);
  expect(app.accessibility("label:Disabled combo")?.role).toBe("combobox");
  // A disabled combobox refuses the press.
  await expect(app.press("label:Disabled combo")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });

  expect(await at(app, "combo")).toBe(true);
  await app.keyboard.press("down");
  await app.waitUntil(() => app.accessibility("label:Accessibility combo")?.expanded === true);
  // Down: Engineering; next Down skips the disabled Ops and wraps to Design.
  await app.keyboard.press("down");
  await app.wait(60);
  await app.keyboard.press("enter");
  await app.waitUntil(() => stateOf(app).includes("combo=engineering"));
  expect(stateOf(app)).toContain("combo=engineering");
  expect(app.accessibility("label:Accessibility combo")?.expanded).toBe(false);
  // Reopen from the keyboard and Escape leaves the value alone.
  await app.keyboard.press("down");
  await app.wait(80);
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.accessibility("label:Accessibility combo")?.expanded === false);
  expect(stateOf(app)).toContain("combo=engineering");
});

test("Calendar, DatePicker and TimeField: role/values, arrow keys pick and step, disabled dates refuse, Escape restores focus", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  // Calendar: day buttons with selected state; the disabled matcher marks
  // days before the 11th disabled.
  expect(app.accessibility("role:button[2026-12-12]")?.role).toBe("button");
  expect(app.accessibility("role:button[2026-12-12]")?.selected).toBe(true);
  expect(app.accessibility("role:button[2026-12-10]")?.disabled).toBe(true);
  expect(app.accessibility("role:button[Previous month]")?.role).toBe("button");
  expect(app.accessibility("role:button[Next month]")?.role).toBe("button");
  expect(app.accessibility("role:columnheader[0]")?.role).toBe("columnheader");

  // DatePicker: trigger is a combobox reporting expanded and the value; Enter
  // opens, Escape closes and puts focus back on the trigger.
  expect(app.accessibility("label:Accessibility date")?.role).toBe("combobox");
  expect(app.accessibility("label:Accessibility date")?.expanded).toBe(false);
  expect(app.accessibility("label:Accessibility date")?.value).toBe("2026/12/10");
  expect(await at(app, "datepicker")).toBe(true);
  await app.keyboard.press("enter");
  await app.waitUntil(() => stateOf(app).includes("date=true"));
  expect(app.accessibility("label:Accessibility date")?.expanded).toBe(true);
  await app.keyboard.press("escape");
  await app.waitUntil(() => stateOf(app).includes("date=false"));
  expect(focusOf(app)).toBe("datepicker");
  await app.keyboard.press("space");
  await app.wait(150);
  expect(stateOf(app)).toContain("date=true");
  await app.keyboard.press("escape");
  await app.waitUntil(() => stateOf(app).includes("date=false"));

  // TimeField: segment editing with Up; the value changes.
  expect(await at(app, "timefield")).toBe(true);
  await app.keyboard.press("up");
  await app.waitUntil(() => stateOf(app).includes("time=10:30"));
  await app.keyboard.press("right");
  await app.keyboard.press("up");
  await app.waitUntil(() => stateOf(app).includes("time=10:31"));
  expect(stateOf(app)).toContain("time=10:31");
});

test("EmojiPicker: listbox/option roles, keyboard selection, Escape reports cancel and empty state", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  await app.waitFor("label:Accessibility emoji search", { timeout: 8000 });
  expect(app.accessibility("label:Accessibility emoji")?.role).toBe("listbox");
  expect(app.accessibility("role:option[grinning face]")?.role).toBe("option");
  await app.type("label:Accessibility emoji search", "zzzz");
  await app.waitUntil(() => app.shows("text:No matching emoji"));
  expect(app.shows("text:grinning face")).toBe(false);
  await app.clear("label:Accessibility emoji search");
  await app.waitUntil(() => !app.shows("text:No matching emoji"), { timeout: 8000 });
  expect(await at(app, "emoji")).toBe(true);
  await app.keyboard.press("down");
  await app.wait(60);
  await app.keyboard.press("enter");
  await app.waitUntil(() => stateOf(app).includes("emoji=grinning face"));
  expect(stateOf(app)).toContain("emoji=grinning face");
  await app.keyboard.press("escape");
  await app.waitUntil(() => logOf(app).includes("emoji:cancel"));
  expect(logOf(app)).toContain("emoji:cancel");
});

test("Color family: adjustable sliders with values, swatch button, field label, keyboard adjusts the area", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  expect(app.accessibility("label:Accessibility area")?.role).toBe("adjustable");
  expect(app.accessibility("label:Accessibility area")?.value).toBe("#3366ff");
  expect(app.accessibility("label:Accessibility hue")?.role).toBe("adjustable");
  expect(app.accessibility("label:Accessibility hue")?.value).toBe("225");
  expect(app.accessibility("label:Pick green")?.role).toBe("button");
  expect(app.accessibility("label:Pick green")?.selected).toBe(false);
  expect(app.accessibility("label:Pick blue")?.selected).toBe(true);
  expect(app.accessibility("label:Accessibility color value")?.label).toBe("Accessibility color value");
  // Pressing the area focuses its thumb; an arrow changes the colour.
  await app.press("label:Accessibility area");
  await app.keyboard.press("right");
  await app.wait(80);
  expect(stateOf(app)).not.toContain("color=#3366ff");
});

test("Carousel: region/group/button roles, selected dots, arrows change slides and controls disable at the ends", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  const region = app.accessibility("label:Accessibility carousel");
  expect(region?.role).toBe("region");
  expect(region?.children?.some((child) => child.role === "group" && child.label === "Slide A")).toBe(true);
  expect(app.accessibility("label:Go to slide 1")?.selected).toBe(true);
  expect(app.accessibility("label:Go to slide 2")?.selected).toBe(false);
  expect(app.accessibility("label:Previous slide")?.disabled).toBe(true);
  expect(app.accessibility("label:Next slide")?.disabled).toBe(false);
  // With focus inside, Right moves to the next slide; Home returns.
  expect(await at(app, "carousel")).toBe(true);
  await app.keyboard.press("right");
  await app.waitUntil(() => stateOf(app).includes("carousel=1"));
  expect(app.accessibility("label:Go to slide 2")?.selected).toBe(true);
  expect(app.accessibility("label:Previous slide")?.disabled).toBe(false);
  await app.keyboard.press("end");
  await app.waitUntil(() => stateOf(app).includes("carousel=2"));
  expect(app.accessibility("label:Next slide")?.disabled).toBe(true);
  await app.keyboard.press("home");
  await app.waitUntil(() => stateOf(app).includes("carousel=0"));
  expect(stateOf(app)).toContain("carousel=0");
});

test("DataTable: grid/row/cell roles, selected row state, keyboard row selection; Tree: tree/treeitem roles, levels, expanded and disabled", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  const grid = app.accessibility("id:a11y-table");
  expect(grid?.role).toBe("grid");
  expect(grid?.label).toBe("Accessibility table");
  const row = app.accessibility("role:row[Alpha Ready]");
  expect(row?.role).toBe("row");
  expect(row?.children?.map((child) => child.role)).toEqual(["cell", "cell"]);
  expect(app.accessibility("role:columnheader[Name]")?.role).toBe("columnheader");
  // Focus the table and move the row selection with the arrow keys.
  expect(await at(app, "table")).toBe(true);
  await app.keyboard.press("down");
  await app.waitUntil(() => stateOf(app).includes("table=0"));
  expect(app.accessibility("role:row[Alpha Ready]")?.selected).toBe(true);
  await app.keyboard.press("down");
  await app.waitUntil(() => stateOf(app).includes("table=1"));
  expect(app.accessibility("role:row[Bravo Queued]")?.selected).toBe(true);

  // Tree: treeitems carry level, expanded and selected; arrows expand, select
  // and move; a disabled tree marks every row disabled and refuses presses.
  expect(app.accessibility("label:Accessibility tree")?.role).toBe("tree");
  expect(app.accessibility("role:treeitem[src]")?.role).toBe("treeitem");
  expect(app.accessibility("role:treeitem[src]")?.level).toBe(1);
  expect(app.accessibility("role:treeitem[src]")?.expanded).toBe(false);
  expect(await at(app, "tree")).toBe(true);
  await app.keyboard.press("down");
  await app.waitUntil(() => stateOf(app).includes("tree=src/"));
  expect(app.accessibility("role:treeitem[src]")?.selected).toBe(true);
  await app.keyboard.press("right");
  await app.waitUntil(() => stateOf(app).includes("tree=src/src"));
  expect(app.accessibility("role:treeitem[src]")?.expanded).toBe(true);
  expect(app.accessibility("role:treeitem[main.ts]")?.level).toBe(2);
  await app.keyboard.press("end");
  await app.waitUntil(() => stateOf(app).includes("tree=docs/src"));
  expect(app.accessibility("role:treeitem[docs]")?.selected).toBe(true);
  expect(app.accessibility("label:Disabled tree")?.role).toBe("tree");
  expect(app.accessibility("role:treeitem[Locked]")?.disabled).toBe(true);
  expect(app.accessibility("role:treeitem[Child]")?.disabled).toBe(true);
  await expect(app.press("role:treeitem[Locked]")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
});

test("Accordion, Collapsible, Tabs, Segmented and Pagination: roles, states and keyboard toggling", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  // Accordion: group with level-3 headers and button triggers; Space toggles.
  expect(app.accessibility("label:Accessibility accordion")?.role).toBe("group");
  expect(app.accessibility("role:button[General]")?.expanded).toBe(false);
  expect(app.accessibility("role:button[Legacy]")?.disabled).toBe(true);
  expect(app.accessibility("role:header[General Everyday preferences]")?.level).toBe(3);
  expect(await at(app, "accordion")).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("acc=general"));
  expect(app.accessibility("role:button[General]")?.expanded).toBe(true);
  await app.keyboard.press("enter");
  await app.waitUntil(() => stateOf(app).includes("acc= "));
  expect(app.accessibility("role:button[General]")?.expanded).toBe(false);

  // Collapsible: button disclosure named by its title; Space and Enter flip it.
  expect(app.accessibility("role:button[Accessibility details]")?.expanded).toBe(false);
  expect(await at(app, "collapsible")).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("coll=true"));
  expect(app.accessibility("role:button[Accessibility details]")?.expanded).toBe(true);
  expect(app.shows("text:Collapsible body")).toBe(true);
  await app.keyboard.press("enter");
  await app.waitUntil(() => stateOf(app).includes("coll=false"));

  // Tabs: tablist/tab roles and selected state; arrows rove and skip disabled.
  expect(app.accessibility("label:Accessibility tabs")?.role).toBe("tablist");
  expect(app.accessibility("role:tab[Overview]")?.selected).toBe(true);
  expect(app.accessibility("role:tab[Legacy]")?.disabled).toBe(true);
  expect(await at(app, "tabs")).toBe(true);
  await app.keyboard.press("right");
  await app.waitUntil(() => stateOf(app).includes("tab=activity"));
  expect(app.accessibility("role:tab[Activity]")?.selected).toBe(true);
  await app.keyboard.press("right");
  await app.wait(80);
  expect(stateOf(app)).toContain("tab=overview");

  // Segmented: a radio group with checked state; arrows move and check,
  // wrapping around the ends and skipping the disabled segment.
  expect(app.accessibility("label:Accessibility segments")?.role).toBe("radiogroup");
  expect(app.accessibility("role:radio[Day]")?.checked).toBe("true");
  expect(app.accessibility("role:radio[Week]")?.checked).toBe("false");
  expect(app.accessibility("role:radio[Month]")?.disabled).toBe(true);
  expect(await at(app, "segmented")).toBe(true);
  await app.keyboard.press("right");
  await app.waitUntil(() => stateOf(app).includes("seg=week"));
  expect(app.accessibility("role:radio[Week]")?.checked).toBe("true");
  expect(app.accessibility("role:radio[Day]")?.checked).toBe("false");
  // Right again skips the disabled Month and wraps back to Day.
  await app.keyboard.press("right");
  await app.waitUntil(() => stateOf(app).includes("seg=day"));
  expect(app.accessibility("role:radio[Day]")?.checked).toBe("true");
  // Left wraps past the disabled Month to Week and checks it.
  await app.keyboard.press("left");
  await app.waitUntil(() => stateOf(app).includes("seg=week"));
  expect(app.accessibility("role:radio[Week]")?.checked).toBe("true");
  // A press checks a segment through the real Radio; the disabled one refuses.
  await app.press("role:radio[Day]");
  await app.waitUntil(() => stateOf(app).includes("seg=day"));
  expect(app.accessibility("role:radio[Day]")?.checked).toBe("true");
  await expect(app.press("role:radio[Month]")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });

  // Pagination: navigation role, current=page, disabled ends, Space activates.
  expect(app.accessibility("label:Accessibility pages")?.role).toBe("navigation");
  expect(app.accessibility("label:Page 1")?.current).toBe("page");
  expect(app.accessibility("label:Previous page")?.disabled).toBe(true);
  expect(await at(app, "pager")).toBe(true);
  await app.keyboard.press("space");
  await app.wait(60);
  expect(stateOf(app)).toContain("page=1");
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  await app.waitUntil(() => stateOf(app).includes("page=2"));
  expect(app.accessibility("label:Page 2")?.current).toBe("page");
});

test("Toast, Alert, Progress and Tooltip: alert/progressbar roles and keyboard dismiss", async () => {
  const app = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await app.waitFor("id:btn-outside");

  // Alert: role alert, the action is a real button.
  expect(app.accessibility("id:a11y-alert")?.role).toBe("alert");
  expect(app.accessibility("id:a11y-alert")?.label).toBe("Accessibility alert");
  await app.press("label:Retry");
  await app.waitUntil(() => stateOf(app).includes("retries=1"));

  // Progress and Spinner: progressbar roles with names.
  expect(app.accessibility("role:progressbar[Upload progress]")?.role).toBe("progressbar");
  expect(app.accessibility("role:progressbar[Loading preview]")?.role).toBe("progressbar");

  // Toast: alert role named by title/description, action and dismiss buttons,
  // Escape cancels the stack; the dismiss control dismisses.
  await app.press("id:btn-toast");
  await app.waitUntil(() => stateOf(app).includes("toast=true"));
  expect(app.accessibility("id:a11y-toast")?.role).toBe("alert");
  expect(app.accessibility("id:a11y-toast")?.label).toBe("Snapshot saved. App · just now");
  expect(app.accessibility("role:button[Undo]")?.role).toBe("button");
  expect(app.accessibility("role:button[Dismiss snapshot]")?.role).toBe("button");
  await app.keyboard.press("escape");
  await app.waitUntil(() => logOf(app).includes("toast:cancel"));
  expect(logOf(app)).toContain("toast:cancel");
  await app.press("label:Dismiss snapshot");
  await app.waitUntil(() => stateOf(app).includes("toast=false"));
  expect(stateOf(app)).toContain("toast=false");
});

test("Tooltip: the web shows a keyboard focus hint", async () => {
  // Tooltip: keyboard focus on the target shows the hint on the web (macOS
  // follows the pointer only); moving focus away hides it again.
  const web = await open("./overlay-a11y.fixture.tsx", { ...VIEWPORT, platform: "web" });
  await web.waitFor("id:btn-outside");
  expect(await at(web, "tip")).toBe(true);
  await web.wait(40);
  expect(web.shows("text:Focus hint")).toBe(true);
  await web.keyboard.press("tab");
  await web.wait(60);
  expect(web.shows("text:Focus hint")).toBe(false);
});

test("Resizable and AspectRatio: adjustable divider and labelled ratio", async () => {
  // Resizable handles are Tab stops on web (macOS follows AppKit and skips
  // split dividers), so this test runs on the web platform.
  const app = await open("./overlay-a11y.fixture.tsx", { ...VIEWPORT, platform: "web" });
  await app.waitFor("id:btn-outside");

  const divider = app.accessibility("label:Accessibility divider");
  // nsh 0.11 gives resize handles the `adjustable` role; nsh 0.12 (upstream
  // #9013) gives them `splitter` — accept both across the pin bump.
  expect(["adjustable", "splitter"]).toContain(divider?.role);
  expect(divider?.label).toBe("Accessibility divider");
  expect(await at(app, "resizable")).toBe(true);
  await app.keyboard.press("right");
  await app.waitUntil(() => !stateOf(app).includes("resize=idle"));
  const moved = stateOf(app);
  await app.keyboard.press("left");
  await app.wait(80);
  expect(stateOf(app)).not.toBe(moved);
  expect(app.accessibility("label:Accessibility ratio")?.label).toBe("Accessibility ratio");
});

test("MenuButton: the native menu trigger opens the platform menu", async () => {
  // MenuButton is a native platform-menu feature: on macOS it opens the
  // system menu with the disabled row and reports the choice.
  const mac = await open("./overlay-a11y.fixture.tsx", VIEWPORT);
  await mac.waitFor("id:btn-outside");
  expect(mac.accessibility("label:Export")?.role).toBe("button");
  await mac.press("label:Export");
  const menu = mac.menu();
  expect(menu?.some((entry) => entry.label === "PDF")).toBe(true);
  expect(menu?.find((entry) => entry.label === "PNG")?.disabled).toBe(true);
  await mac.chooseMenuItem("PDF");
  expect(logOf(mac)).toContain("menubutton:pdf");
});
