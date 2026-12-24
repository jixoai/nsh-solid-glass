// The ModelSelector additive contract, driven through one live fixture:
// controlled open (`open`/`onOpenChange`), the popup slots (`header`, `empty`,
// `note`, `footer`) and `renderOption` (host row content reading the reactive
// option state). Every assertion reads the live accessibility tree or a
// plain-text readout, never a style object.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 900, height: 900, platform: "macos" as const, reducedMotion: true };

const eventsOf = (app: Awaited<ReturnType<typeof open>>) => app.texts("id:ms-events").join("");
const slotsEventsOf = (app: Awaited<ReturnType<typeof open>>) => app.texts("id:ms-slots-events").join("");

test("controlled open: external `open` toggles the popup, and choose/Escape/outside report `onOpenChange(false)`", async () => {
  const app = await open("./model-selector-slots.fixture.tsx", VIEWPORT);

  // Controlled from the start: the popup stays closed until the host's
  // `open` signal is true.
  expect(app.shows("id:ms-controlled-model-tenant-b")).toBe(false);
  await app.press("id:ms-open-external");
  await app.waitUntil(() => app.shows("id:ms-controlled-model-tenant-b"));
  expect(app.shows("id:ms-controlled-model-session-a")).toBe(true);
  expect(app.accessibility("id:ms-controlled")?.expanded).toBe(true);

  // Choosing a row updates the model and reports a close; the host's own
  // external `open.set(true)` never reports back as a kit change.
  await app.press("id:ms-controlled-model-tenant-b");
  await app.waitUntil(() => !app.shows("id:ms-controlled-model-tenant-b"));
  expect(eventsOf(app)).toBe("events=model:tenant-b,open:false model=tenant-b effort=low");
  expect(app.accessibility("id:ms-controlled")?.expanded).toBe(false);

  // Reopen externally; Escape closes and reports `open:false`.
  await app.press("id:ms-open-external");
  await app.waitUntil(() => app.shows("id:ms-controlled-model-tenant-b"));
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("id:ms-controlled-model-tenant-b"));
  expect(eventsOf(app)).toBe("events=model:tenant-b,open:false,open:false model=tenant-b effort=low");

  // Reopen externally and press the trigger: the trigger requests a close.
  await app.press("id:ms-open-external");
  await app.waitUntil(() => app.shows("id:ms-controlled-model-tenant-b"));
  await app.press("id:ms-controlled");
  await app.waitUntil(() => !app.shows("id:ms-controlled-model-tenant-b"));
  expect(eventsOf(app)).toBe("events=model:tenant-b,open:false,open:false,open:false model=tenant-b effort=low");
  expect(app.accessibility("id:ms-controlled")?.expanded).toBe(false);

  // Reopen externally and press a control outside the popup: the popover
  // dismisses as an outside press and reports `open:false` once.
  await app.press("id:ms-open-external");
  await app.waitUntil(() => app.shows("id:ms-controlled-model-tenant-b"));
  await app.press("id:ms-close-external");
  await app.waitUntil(() => !app.shows("id:ms-controlled-model-tenant-b"));
  expect(eventsOf(app)).toBe("events=model:tenant-b,open:false,open:false,open:false,open:false model=tenant-b effort=low");

  // The effort row still works under controlled open.
  await app.press("id:ms-open-external");
  await app.waitUntil(() => app.shows("id:ms-controlled-effort-low"));
  await app.press("id:ms-controlled-effort-high");
  await app.waitUntil(() => eventsOf(app).includes("model=tenant-b effort=high"));
  expect(app.accessibility("id:ms-controlled-effort-high")?.checked).toBe("true");
});

test("slots: header, note and footer render inside the popup and stay reactive (note hides, footer follows the pick)", async () => {
  const app = await open("./model-selector-slots.fixture.tsx", VIEWPORT);

  await app.press("id:ms-slots");
  await app.waitUntil(() => app.shows("id:ms-slots-model-session-a"));
  // header above the model list, note between the list and the effort row,
  // footer below the effort row.
  expect(app.shows("id:ms-header")).toBe(true);
  expect(app.shows("text:Scope: session")).toBe(true);
  expect(app.shows("id:ms-note")).toBe(true);
  expect(app.shows("text:Registry synced")).toBe(true);
  expect(app.shows("id:ms-footer")).toBe(true);
  expect(app.shows("text:footer:session-a")).toBe(true);
  const headerY = app.layout("id:ms-header")?.y ?? 0;
  const rowY = app.layout("id:ms-slots-model-session-a")?.y ?? 0;
  const effortY = app.layout("id:ms-slots-effort-low")?.y ?? 0;
  const noteY = app.layout("id:ms-note")?.y ?? 0;
  const footerY = app.layout("id:ms-footer")?.y ?? 0;
  expect(headerY <= rowY).toBe(true);
  expect(rowY < noteY).toBe(true);
  expect(noteY < effortY).toBe(true);
  expect(effortY < footerY).toBe(true);

  // Swapping the header element while the popup stays open re-renders the slot
  // (the slot is read through a computed memo over props.slots).
  await app.press("id:ms-swap-header");
  await app.waitUntil(() => app.shows("text:Scope: tenant"));
  expect(app.shows("text:Scope: session")).toBe(false);
  expect(app.shows("id:ms-slots-model-session-a")).toBe(true);

  // The footer action hides the reactive note slot without closing the popup.
  await app.press("id:ms-hide-note");
  await app.waitUntil(() => !app.shows("id:ms-note"));
  expect(app.shows("id:ms-note")).toBe(false);
  expect(app.shows("id:ms-slots-model-session-a")).toBe(true);

  // The footer action sets a model externally; the footer text and the row
  // selection follow the live value.
  await app.press("id:ms-set-tenant");
  await app.waitUntil(() => app.shows("text:footer:tenant-b"));
  expect(app.shows("text:footer:tenant-b")).toBe(true);
  expect(app.accessibility("id:ms-slots-model-tenant-b")?.selected).toBe(true);
  expect(app.accessibility("id:ms-slots-model-session-a")?.selected).toBe(false);
  expect(slotsEventsOf(app)).toContain("external:tenant-b");
});

test("renderOption: host content draws every row, the row still chooses and the selected state updates reactively (A -> B)", async () => {
  const app = await open("./model-selector-slots.fixture.tsx", VIEWPORT);

  await app.press("id:ms-slots");
  await app.waitUntil(() => app.shows("id:ms-slots-model-session-a"));

  // Default row content is replaced: no detail line, and the host's selected
  // suffix follows the value.
  expect(app.shows("text:Read-only session")).toBe(false);
  expect(app.shows("text:Session A (selected)")).toBe(true);
  expect(app.shows("text:Tenant B")).toBe(true);
  expect(app.shows("text:Tenant B (selected)")).toBe(false);
  expect(app.shows("id:ms-enabled-session-a")).toBe(true);
  expect(app.shows("id:ms-enabled-locked-c")).toBe(false);
  // The row keeps its role, testID and accessibility state contract.
  expect(app.accessibility("id:ms-slots-model-session-a")?.role).toBe("menuitem");
  expect(app.accessibility("id:ms-slots-model-session-a")?.selected).toBe(true);
  expect(app.accessibility("id:ms-slots-model-locked-c")?.disabled).toBe(true);

  // Press chooses Tenant B; reopening shows B selected and A unselected (no
  // stale capture of the selected accessor).
  await app.press("id:ms-slots-model-tenant-b");
  await app.waitUntil(() => !app.shows("id:ms-slots-model-session-a"));
  expect(slotsEventsOf(app)).toContain("model:tenant-b");
  await app.press("id:ms-slots");
  await app.waitUntil(() => app.shows("id:ms-slots-model-tenant-b"));
  expect(app.shows("text:Tenant B (selected)")).toBe(true);
  expect(app.shows("text:Session A (selected)")).toBe(false);

  // External set while the popup is open (the footer action toggles back to
  // Session A): the custom row content updates in place without a reopen.
  await app.press("id:ms-set-tenant");
  await app.waitUntil(() => app.shows("text:footer:session-a"));
  expect(app.shows("text:Session A (selected)")).toBe(true);
  expect(app.shows("text:Tenant B (selected)")).toBe(false);
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("id:ms-slots-model-session-a"));
  // The trigger follows the live value.
  expect(app.texts("id:ms-slots").join("")).not.toContain("Tenant B");
});

test("renderOption: disabled rows stay skipped by arrow roving and refuse choose; Enter chooses and effort keys still work", async () => {
  const app = await open("./model-selector-slots.fixture.tsx", VIEWPORT);

  // Focus the slotted trigger from the keyboard and open with Space.
  for (let i = 0; i < 30; i += 1) {
    if ((app.texts("id:ms-focus").join("")) === "Focus: slots") break;
    await app.keyboard.press("tab");
  }
  expect(app.texts("id:ms-focus").join("")).toBe("Focus: slots");
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("id:ms-slots-model-session-a"));

  // The disabled row refuses direct presses.
  await expect(app.press("id:ms-slots-model-locked-c")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });

  // ArrowDown roves Session A -> Tenant B, skipping the disabled Locked C;
  // the host's active marker follows.
  await app.keyboard.press("down");
  await app.waitUntil(() => app.shows("id:ms-active-session-a"));
  expect(app.shows("id:ms-active-session-a")).toBe(true);
  await app.keyboard.press("down");
  await app.waitUntil(() => app.shows("id:ms-active-tenant-b"));
  expect(app.shows("id:ms-active-session-a")).toBe(false);
  expect(app.shows("id:ms-active-tenant-b")).toBe(true);

  // Home returns to the first enabled row, End goes to the last enabled row.
  await app.keyboard.press("home");
  await app.waitUntil(() => app.shows("id:ms-active-session-a"));
  expect(app.shows("id:ms-active-session-a")).toBe(true);
  await app.keyboard.press("end");
  await app.waitUntil(() => app.shows("id:ms-active-tenant-b"));
  expect(app.shows("id:ms-active-tenant-b")).toBe(true);

  // Enter chooses the roved row once and closes.
  await app.keyboard.press("enter");
  await app.waitUntil(() => !app.shows("id:ms-slots-model-tenant-b"));
  const slotsEventsAfterEnter = slotsEventsOf(app);
  expect(slotsEventsAfterEnter).toContain("model:tenant-b");
  expect(slotsEventsAfterEnter.split("model:tenant-b").length - 1).toBe(1);

  // The effort radio keys keep working alongside renderOption.
  await app.press("id:ms-slots");
  await app.waitUntil(() => app.shows("id:ms-slots-effort-high"));
  await app.press("id:ms-slots-effort-high");
  await app.waitUntil(() => slotsEventsOf(app).includes("effort:high"));
  expect(app.accessibility("id:ms-slots-effort-high")?.checked).toBe("true");
});

test("slots.empty: an empty model registry renders the host's empty content and no rows", async () => {
  const app = await open("./model-selector-slots.fixture.tsx", VIEWPORT);

  await app.press("id:ms-empty");
  await app.waitUntil(() => app.shows("id:ms-empty-slot"));
  expect(app.shows("text:No models registered")).toBe(true);
  // No model rows and no effort row when both lists are empty.
  expect(app.shows("role:menuitem")).toBe(false);
  expect(app.shows("role:radio")).toBe(false);
});

test("slots.empty with a non-empty model list renders the rows and not the empty content", async () => {
  const app = await open("./model-selector-slots.fixture.tsx", VIEWPORT);
  await app.press("id:ms-nonempty-slot");
  await app.waitUntil(() => app.shows("id:ms-nonempty-slot-model-session-a"));
  expect(app.shows("id:ms-nonempty-slot-model-tenant-b")).toBe(true);
  expect(app.shows("id:ms-nonempty-empty-slot")).toBe(false);
  expect(app.shows("role:menuitem")).toBe(true);
});
