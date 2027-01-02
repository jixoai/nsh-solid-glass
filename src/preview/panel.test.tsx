// Live interaction tests for the panel inside the real app. The app opens on
// Components Preview (the home), so each test either uses the default Button
// entry or filters the rail to the component it drives; a static specimen
// would fail the readouts that follow each press.
import { expect, open, test } from "nsh/test";

const SEARCH = "label:Search components, tags or notes";

/** The rail ramp's reveal progress: its root `accessibilityValue.text` (0.00
 * .. 1.00). Headless frames in `app.layout` are pre-transform and
 * `app.viewStyle` has no `translate`, so this is the readable reveal state. */
const progress = (app: Awaited<ReturnType<typeof open>>, id: string): number => Number(app.accessibility(`id:${id}`)?.value ?? Number.NaN);

/** Replace the rail's search with `term` (the clear control is only shown while
 * a query is present, so the first query types directly). */
async function filter(app: Awaited<ReturnType<typeof open>>, term: string, previous = false) {
  if (previous) await app.press("Clear");
  await app.type(SEARCH, term);
}

test("panel: the Scrollbar specimen keeps its rows clear of the bar", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "Scrollbar");
  await app.press("Scrollbar");
  await app.waitUntil(() => app.shows("id:preview-scrollbar"));

  const row = app.layout("id:preview-scrollbar-row-1");
  const bar = app.layout("id:preview-scrollbar");
  expect(row && bar).toBeTruthy();
  // The row's content box ends where the bar's gutter begins.
  expect((row?.x ?? 0) + (row?.width ?? 0) <= (bar?.x ?? 0) - 0.5).toBe(true);
});

test("panel: the app opens on the preview and the Button counts presses", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  expect(app.texts()).toContain("Components Preview");
  expect(app.texts()).toContain("Presses: 0");
  // Fused panel: picker labels carry option counts, the body has no duplicate
  // theme toggle, and the Variant/State Selects use the standard md trigger.
  expect(app.texts()).toContain("VARIANTS (7)");
  expect(app.texts()).toContain("STATES (7)");
  expect(app.shows("label:Toggle preview theme")).toBe(false);
  expect(app.layout("id:preview-variant-picker-select")?.height).toBe(36);
  expect(app.layout("id:preview-state-picker-select")?.height).toBe(36);
  await app.press("Install component");
  expect(app.texts()).toContain("Presses: 1");
  await app.press("Install component");
  expect(app.texts()).toContain("Presses: 2");
});

test("panel: Button pill and custom-icon variants use the real kit Button slots", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  // The Button entry's custom-icon variant: both marks render inside the
  // fixed 16 pt icon boxes, the label sits between them.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Custom icons");
  expect(app.shows("id:preview-button-head-mark")).toBe(true);
  expect(app.shows("id:preview-button-tail-mark")).toBe(true);
  expect(app.layout("id:preview-button-slot-icon")?.width).toBe(16);
  expect(app.layout("id:preview-button-slot-icon-right")?.width).toBe(16);
  const head = app.layout("id:preview-button-slot-icon");
  const tail = app.layout("id:preview-button-slot-icon-right");
  const text = app.layout("text:Check updates");
  expect(Boolean(head && tail && text)).toBe(true);
  expect((head?.x ?? 0) < (text?.x ?? 0)).toBe(true);
  expect((tail?.x ?? 0) > (text?.x ?? 0)).toBe(true);
  expect(app.viewStyle("id:preview-button-slot")?.cornerRadii).toEqual([11, 11, 11, 11]);
  await app.press("label:Check updates");
  expect(app.texts()).toContain("Presses: 1");
  // The pill variant: the pill radius; its chevron is a string icon (no
  // custom box), the md height stays 34.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Pill");
  await app.waitUntil(() => app.viewStyle("id:preview-button-slot")?.cornerRadii?.[0] === 999);
  expect(app.viewStyle("id:preview-button-slot")?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(app.layout("id:preview-button-slot")?.height).toBe(34);
  expect(app.shows("id:preview-button-slot-icon")).toBe(false);
});

test("panel: search overlays the component rail with progressive blur while scrolling", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await app.waitUntil(() => app.shows("id:preview-rail-blur-bottom"));
  // Overflow keeps both stacks mounted: the top is translated out (progress
  // 0) and the bottom rests (progress 1).
  expect(app.shows("id:preview-rail-blur-top")).toBe(true);
  expect(progress(app, "preview-rail-blur-top")).toBe(0);
  expect(progress(app, "preview-rail-blur-bottom")).toBe(1);
  // The rail is grounded at its own host surface (an opaque background ground
  // under the panel fill gradient), never with extra band base Views.
  expect(app.shows("id:preview-rail-blur-base-top")).toBe(false);
  expect(app.shows("id:preview-rail-blur-base-bottom")).toBe(false);
  expect(app.viewStyle("id:preview-rail-panel")?.backgroundColor).toBeDefined();

  const rail = app.layout("id:preview-rail");
  const scroll = app.layout("id:preview-rail-scroll");
  const search = app.layout(SEARCH);
  const first = app.layout("label:Button");
  expect(rail && scroll && search && first).toBeTruthy();
  // Search sits inside the rail, the scroll starts at the rail's top edge
  // beneath it, and the first row clears the overlaid field.
  expect(search!.x >= rail!.x && search!.x + search!.width <= rail!.x + rail!.width).toBe(true);
  expect(scroll!.y).toBe(rail!.y);
  expect(search!.y >= rail!.y).toBe(true);
  expect(first!.y >= search!.y + search!.height).toBe(true);

  const bottom = app.layout("id:preview-rail-blur-bottom");
  expect(bottom && rail).toBeTruthy();
  // The ramp spans the rail's true outer box: the panel's internal padding
  // moved into the scroll content, so no inset strip is left un-ramped.
  expect(bottom?.x).toBe(rail?.x);
  expect(bottom?.width).toBe(rail?.width);
  expect((bottom?.y ?? 0) + (bottom?.height ?? 0)).toBe((rail?.y ?? 0) + (rail?.height ?? 0));

  await app.scroll("id:preview-rail-scroll", 120);
  expect(progress(app, "preview-rail-blur-top")).toBe(1);
  expect(progress(app, "preview-rail-blur-bottom")).toBe(1);
  const top = app.layout("id:preview-rail-blur-top");
  const overlay = app.layout("id:preview-rail-search");
  expect(top?.y).toBe(rail?.y);
  expect(top?.x).toBe(rail?.x);
  expect(top?.width).toBe(rail?.width);
  expect((top?.height ?? 0) >= (overlay?.height ?? 0)).toBe(true);
  expect(overlay?.height).toBe(52);
  // The search band starts at the panel's top edge, and the field keeps its
  // 8 pt inset inside it (the rail's pad moved inward).
  expect(overlay?.y).toBe(rail?.y);
  expect((search?.x ?? 0) > (rail?.x ?? 0)).toBe(true);

  // The rounded panel is the clip container: its own radius follows the
  // ramp, so the blur/tint never draws square corners over the panel.
  expect(app.viewStyle("id:preview-rail-panel")?.cornerRadii).toEqual([14, 14, 14, 14]);

  // Filtering after scrolling scrolls the real list back to the top: the
  // matching rows start below the overlay and the ramps agree with the offset.
  await app.type(SEARCH, "Button");
  await app.waitUntil(() => !app.shows("text:140 of 140"));
  expect(app.value(SEARCH)).toBe("Button");
  const firstFiltered = app.layout("label:Button");
  expect(firstFiltered && firstFiltered.y >= (overlay?.y ?? 0) + (overlay?.height ?? 0)).toBe(true);
  // A filtered list that fits unmounts the ramps; if it still overflows the
  // top slides back to 0 at the scroll reset.
  if (app.shows("id:preview-rail-blur-top")) expect(progress(app, "preview-rail-blur-top")).toBe(0);
  else expect(app.shows("id:preview-rail-blur-bottom")).toBe(false);

  await app.press("label:Clear");
  await app.waitUntil(() => app.shows("text:140 of 140"));
  expect(app.shows("id:preview-rail-blur-top")).toBe(true);
  expect(progress(app, "preview-rail-blur-top")).toBe(0);
  expect(progress(app, "preview-rail-blur-bottom")).toBe(1);

  // A query with no match shows the zero count and the empty state.
  await app.type(SEARCH, "zzzz-no-such-entry");
  await app.waitUntil(() => app.shows("text:0 of 140"));
  expect(app.shows("text:0 of 140")).toBe(true);
  expect(app.shows("role:button[Clear search]")).toBe(true);
  await app.press("label:Clear");
  await app.waitUntil(() => app.shows("text:140 of 140"));

  await app.scroll("id:preview-rail-scroll", 5000);
  expect(progress(app, "preview-rail-blur-top")).toBe(1);
  expect(progress(app, "preview-rail-blur-bottom")).toBe(0);
});

test("panel: Linux fallback ramps still follow the rail scroll", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900, platform: "linux" });
  await app.waitUntil(() => app.shows("id:preview-rail-blur-bottom"));
  expect(app.shows("id:preview-rail-blur-bottom")).toBe(true);
  await app.scroll("id:preview-rail-scroll", 120);
  expect(app.shows("id:preview-rail-blur-top")).toBe(true);
  expect(app.shows("id:preview-rail-blur-bottom")).toBe(true);
  // The opaque fallback tint spans the panel edge too, not just the pad.
  const rail = app.layout("id:preview-rail");
  const top = app.layout("id:preview-rail-blur-top");
  expect(top?.x).toBe(rail?.x);
  expect(top?.width).toBe(rail?.width);
  expect(app.viewStyle("id:preview-rail-panel")?.cornerRadii).toEqual([14, 14, 14, 14]);
  // No band base overlays exist on any path: the rail's own surface is
  // grounded and the fallback tint covers the band.
  expect(app.shows("id:preview-rail-blur-base-top")).toBe(false);
  expect(app.shows("id:preview-rail-blur-base-bottom")).toBe(false);
  await app.scroll("id:preview-rail-scroll", 5000);
  expect(progress(app, "preview-rail-blur-top")).toBe(1);
  expect(progress(app, "preview-rail-blur-bottom")).toBe(0);
});

test("panel: narrow layout keeps the search above the component picker", async () => {
  const app = await open("../../App.tsx", { width: 700, height: 900 });
  const search = app.layout(SEARCH);
  const picker = app.layout("id:preview-component-picker-select");
  expect(search && picker).toBeTruthy();
  expect(app.shows("id:preview-rail")).toBe(false);
  expect(picker!.y > search!.y + search!.height).toBe(true);

  await app.type(SEARCH, "Calendar");
  await app.waitUntil(() => !app.shows("text:140 of 140"));
  expect(app.value(SEARCH)).toBe("Calendar");
  expect(app.shows("id:preview-search-count")).toBe(true);
  await app.press("label:Clear");
  await app.waitUntil(() => app.shows("text:140 of 140"));
  expect(app.shows("text:140 of 140")).toBe(true);
});

test("panel: switch and checkbox own their values", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "Switch");
  await app.press("Switch");
  expect(app.texts()).toContain("Off · press to turn it on");
  await app.press("role:switch[Wi-Fi]");
  expect(app.texts()).toContain("On · press to turn it off");

  await filter(app, "Checkbox", true);
  await app.press("Checkbox");
  await app.press("role:checkbox[Send release notes]");
  expect(app.texts()).toContain("Checked · a press clears it");
});

test("panel: unsupported states explain themselves instead of rendering", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await app.press("id:preview-state-picker-select");
  await app.press("error · unsupported");
  expect(app.texts()).toContain("This state has no preview");
});

test("panel: HUD Waveform error renders the real error state and loading is refused", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "Waveform");
  await app.press("Waveform");
  await app.waitUntil(() => app.shows("id:preview-waveform"));
  await app.press("id:preview-state-picker-select");
  await app.press("text:error");
  await app.waitUntil(() => app.texts().includes("Error · interrupted signal"));
  expect(app.shows("id:preview-waveform")).toBe(true);
  expect(app.texts()).toContain("Error · interrupted signal");
  await app.press("id:preview-state-picker-select");
  await app.press("text:loading · unsupported");
  expect(app.texts()).toContain("This state has no preview");
});

test("panel: dialog, tabs, progress and toast respond", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });

  await filter(app, "Dialog");
  await app.press("Dialog");
  await app.press("Delete workspace…");
  expect(app.texts()).toContain("The workspace and its local history are removed. This cannot be undone.");
  await app.press("Cancel");
  expect(app.texts()).toContain("Closed · press the trigger");

  await filter(app, "Tabs", true);
  await app.press("Tabs");
  await app.press("Activity");
  expect(app.texts()).toContain("Selected: Activity");

  await filter(app, "Progress", true);
  await app.press("Progress");
  await app.press("Advance");
  expect(app.texts()).toContain("51%");

  await filter(app, "Toast", true);
  await app.press("Toast");
  await app.press("Show a toast");
  expect(app.texts()).toContain("2 in the stack · up to 3");
});

test("panel: the theme toggle re-reads tokens for live styles", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900, colorScheme: "dark" });
  const darkButton = app.viewStyle("id:preview-button");
  expect(Boolean(darkButton)).toBe(true);

  await app.press("label:Switch to light appearance >> nth=0");
  await app.wait(400);
  expect(app.texts()).not.toContain("dark");
  expect(app.texts()).toContain("Light");
  const lightButton = app.viewStyle("id:preview-button");
  expect(Boolean(lightButton)).toBe(true);
  expect(lightButton?.backgroundColor === darkButton?.backgroundColor).toBe(false);

  // The Popover trigger's material is built by the app, not the runtime: it
  // must follow the same live change and come back when the theme returns.
  await filter(app, "Popover");
  await app.press("Popover");
  await app.wait(150);
  const lightPopover = app.viewStyle("id:preview-popover-trigger");
  expect(Boolean(lightPopover)).toBe(true);
  await app.press("label:Switch to dark appearance >> nth=0");
  await app.wait(400);
  const darkPopover = app.viewStyle("id:preview-popover-trigger");
  expect(Boolean(darkPopover)).toBe(true);
  expect(darkPopover?.backgroundColor === lightPopover?.backgroundColor).toBe(false);
  await app.press("label:Switch to light appearance >> nth=0");
  await app.wait(400);
  const lightPopoverAgain = app.viewStyle("id:preview-popover-trigger");
  expect(lightPopoverAgain?.backgroundColor).toBe(lightPopover?.backgroundColor);
});

test("panel: SmallWindow opens the native window specimen on a desktop host", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900, platform: "macos" });
  await filter(app, "SmallWindow");
  await app.press("label:Small window");
  await app.waitUntil(() => app.shows("id:preview-small-window"));
  expect(app.shows("id:preview-small-window-native")).toBe(true);
  // Top variant: 420 × 392 native window with the SmallWindow view.
  await app.press("id:preview-small-window-native");
  await app.waitUntil(() => app.window("sg-small-window-preview").state() !== null);
  const state = app.window("sg-small-window-preview").state()!;
  expect(state.bounds.size.width).toBe(420);
  expect(state.bounds.size.height).toBe(392);
  expect(app.shows("id:preview-small-window-native-view")).toBe(true);
  await app.window("sg-small-window-preview").pressClose();
  await app.waitUntil(() => app.window("sg-small-window-preview").state() === null);
  expect(app.shows("id:preview-small-window-native")).toBe(true);

  // Bottom variant: 420 × 372, opened with `transparent: true` so its exposed
  // bottom glass band can show the desktop material (Window.open does not
  // inherit nsh.json's window options).
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Bottom");
  await app.waitUntil(() => app.shows("id:preview-small-window-native"));
  await app.press("id:preview-small-window-native");
  await app.waitUntil(() => app.window("sg-small-window-preview").state() !== null);
  const bottomState = app.window("sg-small-window-preview").state()!;
  expect(bottomState.bounds.size.width).toBe(420);
  expect(bottomState.bounds.size.height).toBe(372);
  expect(app.shows("id:preview-small-window-native-view")).toBe(true);
  await app.window("sg-small-window-preview").pressClose();
  await app.waitUntil(() => app.window("sg-small-window-preview").state() === null);
});

test("panel: Bubble reaction row sits in flow above its siblings", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "Bubble");
  await app.press("Bubble");
  await app.waitUntil(() => app.shows("id:preview-bubble-reactions"));
  const bubble = app.layout("id:preview-bubble");
  const content = app.layout("id:preview-bubble-content");
  const row = app.layout("id:preview-bubble-reactions");
  const helpful = app.layout("id:preview-bubble-reactions >> label:Helpful, 2");
  const followUp = app.layout("id:preview-bubble-follow-up");
  const note = app.layout("id:preview-bubble-note");
  expect(bubble && content && row && helpful && followUp && note).toBeTruthy();
  // In flow: the bubble column's box grows to hold its content and the row
  // (the old absolute/translate overlay left the bubble at the content's
  // height), the row starts at/below the content's bottom, the next bubble
  // starts below the row and the note below that — no overlap. `app.layout`
  // reports pre-transform frames, so the container height discriminates.
  expect(bubble!.height).toBeGreaterThanOrEqual(content!.height + row!.height);
  expect(row!.y).toBeGreaterThanOrEqual(content!.y + content!.height);
  expect(row!.y + row!.height).toBeLessThanOrEqual(followUp!.y);
  expect(followUp!.y + followUp!.height).toBeLessThanOrEqual(note!.y);
  expect(helpful!.height).toBeGreaterThanOrEqual(28);
  // Pressing the active pill still increments the count and relabels the button.
  await app.press("id:preview-bubble-reactions >> label:Helpful, 2");
  await app.waitUntil(() => app.shows("id:preview-bubble-reactions >> label:Helpful, 3"));
  expect(app.shows("id:preview-bubble-reactions >> label:Helpful, 3")).toBe(true);
});

test("panel: Badge exposes the info tone variant live", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "Badge");
  await app.press("Badge");
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Info");
  expect(app.texts()).toContain("Running");
  expect(app.shows("id:preview-badge")).toBe(true);
});

test("panel: Command dialog variant opens and closes on Escape with an empty query", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "Command");
  await app.press("Command palette");
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Dialog palette");

  expect(app.shows("id:preview-command-dialog")).toBe(false);
  await app.press("label:Open command palette");
  await app.waitUntil(() => app.shows("id:preview-command-dialog"));
  expect(app.shows("text:Run a command")).toBe(true);
  expect(app.shows("label:Search commands")).toBe(true);

  // Escape on the empty query fires onCancel and the wrapping Dialog closes.
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("id:preview-command-dialog"));
  expect(app.shows("id:preview-command-dialog")).toBe(false);
  expect(app.texts()).toContain("Dialog: cancelled · Escape on an empty query cancels");
});

test("panel: Batch 1 specimens follow a live language switch", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "Calendar");
  await app.press("Calendar");
  expect(app.texts()).toContain("December");

  await app.press("label:Language");
  await app.press("id:sg-lang-zh-CN");
  await app.waitUntil(() => app.texts().includes("十二月"));
  expect(app.texts()).toContain("十二月");
  expect(app.shows("label:上个月")).toBe(true);
});

test("panel: switching to zh-CN relabels the panel and the private PreviewPanel specimen", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  expect(app.texts()).toContain("VARIANTS (7)");
  expect(app.texts()).toContain("Metadata");
  await app.press("label:Language");
  await app.press("id:sg-lang-zh-CN");
  await app.waitUntil(() => app.shows("label:搜索组件、标签或说明"));
  // Every panel label field follows the language switch in place: picker
  // labels, metadata headings and the metadata row labels are Chinese.
  expect(app.texts()).toContain("变体（7）");
  expect(app.texts()).toContain("状态（7）");
  expect(app.texts()).toContain("元数据");
  expect(app.texts()).toContain("来源");
  expect(app.texts()).toContain("渲染方式");
  expect(app.texts()).not.toContain("VARIANTS (7)");
  expect(app.texts()).not.toContain("Metadata");
  // Filter to the PreviewPanel entry and press it: the private mini catalog
  // specimen passes every PreviewPanelLabels field through `t()` too, so its
  // own search field, metadata heading, category and rows are Chinese (the
  // specimen sits in the narrow layout, where the rail is the component Select).
  await app.type("label:搜索组件、标签或说明", "PreviewPanel");
  await app.waitUntil(() => app.shows("label:预览面板"));
  await app.press("label:预览面板");
  await app.waitUntil(() => app.shows("label:搜索私有目录"));
  expect(app.shows("label:搜索私有目录")).toBe(true);
  expect(app.texts()).toContain("私有元数据");
  expect(app.texts()).toContain("账单组件");
  expect(app.texts()).toContain("营收卡片");
  expect(app.texts()).toContain("来源");
  expect(app.texts()).toContain("渲染方式");
  expect(app.texts()).toContain("已声明 2 个状态");
  expect(app.texts()).toContain("2 / 2");
  expect(app.texts()).toContain("default 已声明并实时渲染。");
  expect(app.texts()).not.toContain("Search the private catalog");
  expect(app.texts()).not.toContain("Private metadata");
  expect(app.texts()).not.toContain("2 of 2");
});

test("panel: the Combobox credential variant commits an unlisted name from its prefix kind control", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "Combobox");
  await app.press("Combobox");
  await app.waitUntil(() => app.shows("text:1 of 140"));
  await app.press("id:preview-variant-picker-select");
  await app.waitUntil(() => app.shows("text:Credential"));
  await app.press("text:Credential");
  await app.waitUntil(() => app.shows("id:preview-credential-input"));

  // The inline prefix control switches the kind; the host answers the query
  // with its own suggestion list (filterable={false}).
  expect(app.shows("id:preview-combobox-kind")).toBe(true);
  expect(app.texts().some((text) => text.startsWith("Committed: env:API_TOKEN"))).toBe(true);
  await app.type("id:preview-credential-input", "API");
  await app.waitUntil(() => app.shows("text:API_TOKEN"));
  expect(app.shows("text:signing-key")).toBe(false);
  await app.clear("id:preview-credential-input");
  await app.wait(80);

  // An unlisted name commits on Enter, through Enter scoped to the focused field.
  await app.type("id:preview-credential-input", "MISSING_KEY");
  await app.waitUntil(() => app.value("id:preview-credential-input") === "MISSING_KEY");
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("Committed: env:MISSING_KEY")));
  expect(app.value("id:preview-credential-input")).toBe("");

  // Switching the prefix kind commits the same unlisted name as a secret.
  await app.press("label:Secret");
  await app.waitUntil(() => app.accessibility("label:Secret")?.pressed === "true");
  expect(app.accessibility("label:Env")?.pressed).toBe("false");
  await app.type("id:preview-credential-input", "NEW_SECRET");
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("Committed: secret:NEW_SECRET")));
  expect(app.texts().some((text) => text.startsWith("Committed: secret:NEW_SECRET"))).toBe(true);
});

test("panel: Item variants change the live specimen (group vs flat vs leading)", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "Item");
  await app.press("Item");
  await app.waitUntil(() => app.shows("id:preview-item-group"));
  expect(app.shows("id:preview-item-group")).toBe(true);
  expect(app.shows("id:preview-item-list")).toBe(false);

  // Flat list: the group wrapper and heading are gone.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Flat list");
  await app.waitUntil(() => app.shows("id:preview-item-list"));
  expect(app.shows("id:preview-item-list")).toBe(true);
  expect(app.shows("id:preview-item-group")).toBe(false);
  expect(app.shows("text:Workspace")).toBe(false);

  // Leading: the first row shows the custom leading tile instead of the icon tile.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Custom leading");
  await app.waitUntil(() => app.shows("id:preview-item-leading"));
  expect(app.shows("id:preview-item-leading")).toBe(true);
  expect(app.shows("text:Custom leading")).toBe(true);
});

test("panel: ModelSelector variants exercise the slots and custom rows (slots vs custom)", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "ModelSelector");
  await app.press("ModelSelector");
  await app.waitUntil(() => app.shows("text:Nova Pro"));

  // Slots variant: controlled open, header/note/footer inside the popup.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:With slots");
  await app.waitUntil(() => app.shows("id:preview-model-slots"));
  expect(app.shows("id:preview-model-slots-model-nova-pro")).toBe(false);
  await app.press("label:Model");
  await app.waitUntil(() => app.shows("id:preview-model-slots-model-nova-pro"));
  expect(app.shows("text:Scope: session")).toBe(true);
  expect(app.shows("text:Registry synced · 3 models available")).toBe(true);
  expect(app.shows("text:Read-only session · tenant default")).toBe(true);
  await app.press("label:Reset");
  await app.waitUntil(() => app.texts("id:preview-model-slots").length === 1);
  expect(app.shows("text:Reset")).toBe(true);
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("id:preview-model-slots-model-nova-pro"));

  // Custom variant: renderOption replaces the default row content.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Custom rows");
  await app.waitUntil(() => app.shows("id:preview-model-custom"));
  await app.press("label:Model");
  await app.waitUntil(() => app.shows("id:preview-model-custom-model-nova-pro"));
  expect(app.shows("text:Selected")).toBe(true);
  await app.keyboard.press("escape");
});

test("panel: MessageScroller variants show the raw viewport and the virtualized List body", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "MessageScroller");
  await app.press("MessageScroller");
  await app.waitUntil(() => app.shows("id:preview-ai-scroller"));
  // Default variant: the raw viewport composition.
  expect(app.shows("id:preview-ai-viewport")).toBe(true);
  // Virtual variant: the nsh recycling List with a bounded mounted window.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Virtualized list");
  await app.waitUntil(() => app.shows("id:preview-ai-scroller-list"));
  expect(app.shows("id:preview-ai-viewport")).toBe(false);
  expect(app.shows("text:Virtual row 240")).toBe(true);
  expect(app.shows("text:Virtual row 1")).toBe(false);
  expect(app.shows("id:preview-ai-scroller-header")).toBe(true);
  expect(app.shows("id:preview-ai-scroller-footer")).toBe(true);
});

test("panel: Command empty, Alert error, OtpInput error, Empty empty and MorphSwitch disabled render real states", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });

  // Command: the empty state forces a no-match query so the empty text shows
  // and the default rows disappear.
  await filter(app, "Command");
  await app.press("Command palette");
  await app.waitUntil(() => app.shows("id:preview-command"));
  expect(app.shows("text:Install kit")).toBe(true);
  await app.press("id:preview-state-picker-select");
  await app.press("text:empty");
  await app.waitUntil(() => app.shows("text:No matching command"));
  expect(app.shows("text:No matching command")).toBe(true);
  expect(app.shows("text:Install kit")).toBe(false);

  // Alert: error is a destructive alert with its own failure copy.
  await filter(app, "Alert", true);
  await app.press("Alert");
  await app.waitUntil(() => app.shows("id:preview-alert"));
  expect(app.texts()).toContain("Deployment failed");
  await app.press("id:preview-state-picker-select");
  await app.press("text:error");
  await app.waitUntil(() => app.shows("text:Signature verification failed"));
  expect(app.shows("text:Signature verification failed")).toBe(true);
  expect(app.texts()).toContain("The package signature did not match the release key. Nothing was installed.");
  expect(app.shows("text:Deployment failed")).toBe(false);
  expect(app.texts().some((text) => text.startsWith("Error · a destructive alert"))).toBe(true);

  // Empty: the empty state is a compact block with no action button.
  await filter(app, "Empty", true);
  await app.press("Empty");
  await app.waitUntil(() => app.shows("id:preview-empty"));
  expect(app.shows("text:New project")).toBe(true);
  await app.press("id:preview-state-picker-select");
  await app.press("text:empty");
  await app.waitUntil(() => app.shows("text:No matching items"));
  expect(app.shows("text:No matching items")).toBe(true);
  expect(app.shows("text:New project")).toBe(false);
  expect(app.texts().some((text) => text.startsWith("Empty · the compact block"))).toBe(true);

  // OTP: the error state renders the destructive error line and its readout.
  await filter(app, "OTP", true);
  await app.press("OTP input");
  await app.waitUntil(() => app.shows("id:preview-otp"));
  await app.press("id:preview-state-picker-select");
  await app.press("text:error");
  await app.waitUntil(() => app.shows("text:The code did not match"));
  expect(app.shows("text:The code did not match")).toBe(true);
  expect(app.texts()).toContain("Error · the code is rejected and the error line shows why");
  expect(app.shows("id:preview-otp")).toBe(true);

  // MorphSwitch: the disabled state disables the real switch and dims its track.
  await filter(app, "Morph switch", true);
  await app.press("Morph switch");
  await app.waitUntil(() => app.shows("id:preview-morph-switch"));
  expect(app.accessibility("label:Dark appearance")?.disabled).toBe(false);
  await app.press("id:preview-state-picker-select");
  await app.press("text:disabled");
  await app.waitUntil(() => app.accessibility("label:Dark appearance")?.disabled === true);
  expect(app.accessibility("label:Dark appearance")?.disabled).toBe(true);
  expect(app.shows("text:Disabled · the control refuses presses.")).toBe(true);
});

test("panel: Attachment error, PromptInput disabled/loading and Composer loading render real states", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });

  // Attachment: the error state uses the destructive card edge and failure copy.
  await filter(app, "Attachment");
  await app.press("Attachment");
  await app.waitUntil(() => app.shows("text:12 KB · JSON"));
  expect(app.texts().some((text) => text.startsWith("Ready"))).toBe(true);
  await app.press("id:preview-state-picker-select");
  await app.press("text:error");
  await app.waitUntil(() => app.shows("text:Upload failed · check the connection"));
  expect(app.shows("text:Upload failed · check the connection")).toBe(true);
  expect(app.shows("text:12 KB · JSON")).toBe(false);
  expect(app.texts().some((text) => text.startsWith("Error · the upload failed"))).toBe(true);

  // PromptInput: disabled refuses input and its send mark; loading swaps to Stop.
  await filter(app, "PromptInput", true);
  await app.press("PromptInput");
  await app.waitUntil(() => app.shows("id:preview-prompt-input"));
  expect(app.accessibility("id:preview-prompt-input-field")?.disabled).toBe(false);
  await app.press("id:preview-state-picker-select");
  await app.press("text:disabled");
  await app.waitUntil(() => app.accessibility("id:preview-prompt-input-field")?.disabled === true);
  expect(app.accessibility("id:preview-prompt-input-field")?.disabled).toBe(true);
  expect(app.shows("text:Disabled · the control refuses presses.")).toBe(true);
  await app.press("id:preview-state-picker-select");
  await app.press("text:loading");
  await app.waitUntil(() => app.shows("role:button[Stop]"));
  expect(app.shows("role:button[Stop]")).toBe(true);
  expect(app.shows("role:button[Send]")).toBe(false);
  expect(app.texts().some((text) => text.startsWith("Generating · the send mark became Stop"))).toBe(true);
  await app.press("role:button[Stop]");
  await app.waitUntil(() => app.shows("text:Stopped · generation cancelled"));
  expect(app.shows("text:Stopped · generation cancelled")).toBe(true);

  // Composer: loading replaces the send mark with Stop and stops the turn.
  await filter(app, "Composer", true);
  await app.press("Composer");
  await app.waitUntil(() => app.shows("label:Send"));
  expect(app.shows("label:Send")).toBe(true);
  await app.press("id:preview-state-picker-select");
  await app.press("text:loading");
  await app.waitUntil(() => app.shows("label:Stop"));
  expect(app.shows("label:Stop")).toBe(true);
  expect(app.shows("label:Send")).toBe(false);
  await app.press("label:Stop");
  await app.waitUntil(() => app.texts().includes("Stopped · the turn was cancelled"));
  expect(app.texts()).toContain("Stopped · the turn was cancelled");
});

test("panel: Segmented and Accordion disabled states disable the real controls, not a dim container", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });

  // Segmented: disabled disables every segment, so presses are refused by the
  // runtime and each radio reports disabled.
  await filter(app, "Segmented");
  await app.press("Segmented");
  await app.waitUntil(() => app.shows("role:radio[Week]"));
  expect(app.accessibility("role:radio[Day]")?.disabled).toBe(false);
  await app.press("id:preview-state-picker-select");
  await app.press("text:disabled");
  await app.waitUntil(() => app.accessibility("role:radio[Day]")?.disabled === true);
  expect(app.accessibility("role:radio[Week]")?.disabled).toBe(true);
  expect(app.texts()).toContain("Disabled · the control refuses presses.");
  await expect(app.press("role:radio[Day]")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });

  // Accordion: disabled disables every section; the enabled section's trigger
  // reports disabled and refuses presses, while the open section stays readable.
  await filter(app, "Accordion", true);
  await app.press("Accordion");
  await app.waitUntil(() => app.shows("role:button[General]"));
  expect(app.accessibility("role:button[General]")?.disabled).toBe(false);
  expect(app.accessibility("role:button[General]")?.expanded).toBe(true);
  await app.press("id:preview-state-picker-select");
  await app.press("text:disabled");
  await app.waitUntil(() => app.accessibility("role:button[General]")?.disabled === true);
  expect(app.accessibility("role:button[Legacy]")?.disabled).toBe(true);
  expect(app.shows("text:General preferences are live controls owned by the caller.")).toBe(true);
  await expect(app.press("role:button[General]")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
});

test("panel: Command and Combobox loading states run the real loading prop", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });

  // Command: loading marks the list busy and hides the empty pane, with its
  // own readout instead of a look-alike default list.
  await filter(app, "Command");
  await app.press("Command palette");
  await app.waitUntil(() => app.shows("id:preview-command"));
  await app.press("id:preview-state-picker-select");
  await app.press("text:loading");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("Searching · the list is busy")));
  expect(app.accessibility("id:preview-command >> role:listbox")?.busy).toBe(true);
  expect(app.shows("text:No matching command")).toBe(false);
  expect(app.texts().some((text) => text.startsWith("Searching · the list is busy"))).toBe(true);

  // Combobox: loading opens its list busy with the spinner suffix and its own
  // readout.
  await filter(app, "Combobox", true);
  await app.press("Combobox");
  await app.waitUntil(() => app.shows("label:Tags"));
  await app.press("id:preview-state-picker-select");
  await app.press("text:loading");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("Searching · the list is busy")));
  expect(app.accessibility("role:listbox")).toBeTruthy();
  expect(app.accessibility("role:listbox")?.busy).toBe(true);
  expect(app.texts().some((text) => text.startsWith("Searching · the list is busy"))).toBe(true);
  // The busy suffix renders the Spinner progressbar with its loading name.
  expect(app.accessibility("role:progressbar")?.label).toBeTruthy();
});

test("panel: AIChatView empty state renders the empty text with no message rows (state=empty is honest)", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "AIChatView");
  await app.press("AI Chat View");
  await app.waitUntil(() => app.shows("id:preview-ai-chat-view"));
  // Default variant/state: the scripted conversation shows its two rows.
  expect(app.shows("id:preview-ai-chat-message-chat-m1")).toBe(true);
  expect(app.shows("id:preview-ai-chat-empty")).toBe(false);
  // State=empty overrides the default variant: empty title/text show and no
  // message row remains mounted.
  await app.press("id:preview-state-picker-select");
  await app.press("text:empty");
  await app.waitUntil(() => app.shows("id:preview-ai-chat-empty"));
  expect(app.shows("id:preview-ai-chat-empty")).toBe(true);
  expect(app.texts()).toContain("No messages yet");
  expect(app.texts()).toContain("Ask a question to start the conversation.");
  expect(app.shows("id:preview-ai-chat-message-chat-m1")).toBe(false);
  expect(app.shows("id:preview-ai-chat-message-chat-m2")).toBe(false);
  expect(app.accessibility("id:preview-ai-chat-status")?.name).toBe("Ready · 0 messages");

  // The paged variant starts empty and auto-loads the newest page (no manual
  // ensureLoaded): history rows appear on mount.
  await app.press("id:preview-state-picker-select");
  await app.press("text:default");
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Paged history");
  await app.waitUntil(() => app.shows("text:Earlier message 29"));
  expect(app.shows("id:preview-ai-chat-empty")).toBe(false);
  expect(app.texts("id:preview-ai-chat-status").join("")).toContain("Ready · ");
  expect(app.shows("id:preview-ai-chat-message-chat-h29")).toBe(true);

  // The error state shows the error banner and the error status words.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Default");
  await app.press("id:preview-state-picker-select");
  await app.press("text:error");
  await app.waitUntil(() => app.shows("id:preview-ai-chat-error"));
  expect(app.shows("id:preview-ai-chat-error")).toBe(true);
  expect(app.texts()).toContain("The response failed");
  expect(app.texts("id:preview-ai-chat-status").join("")).toBe("Error · 1 message");
});

test("panel: AIChatCommandView renders the command row and bounded result pane, with honest variants and states", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "AIChatCommandView");
  await app.press("AI Chat Command View");
  await app.waitUntil(() => app.shows("id:preview-ai-chat-command-view"));
  // Default variant: the command row and the latest exchange in the result pane.
  expect(app.shows("id:preview-ai-chat-command-input")).toBe(true);
  expect(app.shows("id:preview-ai-chat-command-result-message-cmd-m1")).toBe(true);
  expect(app.shows("id:preview-ai-chat-command-result-message-cmd-m2")).toBe(true);
  expect(app.shows("id:preview-ai-chat-command-empty")).toBe(false);

  // Streaming variant: a pending turn shows Stop in the command row.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Streaming");
  await app.waitUntil(() => app.shows("id:preview-ai-chat-command-stop"));
  expect(app.shows("id:preview-ai-chat-command-stop")).toBe(true);
  expect(app.texts("id:preview-ai-chat-command-status").join("")).toBe("Responding · 4 messages");

  // Tools variant: the tool row renders through the controlled kit Tool.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Tools");
  await app.waitUntil(() => app.shows("id:preview-ai-chat-command-tool-call-1"));
  expect(app.shows("text:Done")).toBe(true);

  // Approval variant: the pending approval renders in the result pane with
  // the default-deny card and the waiting status words.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Approval");
  await app.waitUntil(() => app.shows("id:preview-ai-chat-command-approval-a1"));
  expect(app.shows("text:Write the theme file?")).toBe(true);
  expect(app.texts("id:preview-ai-chat-command-status").join("")).toBe("Waiting for approval · 2 messages");

  // state=empty overrides the variant: the empty state renders with no rows.
  await app.press("id:preview-state-picker-select");
  await app.press("text:empty");
  await app.waitUntil(() => app.shows("id:preview-ai-chat-command-empty"));
  expect(app.shows("id:preview-ai-chat-command-empty")).toBe(true);
  expect(app.texts()).toContain("No messages yet");
  expect(app.shows("id:preview-ai-chat-command-result-message-cmd-m1")).toBe(false);
  expect(app.texts("id:preview-ai-chat-command-status").join("")).toBe("Ready · 0 messages");

  // state=error: the failed turn shows the error banner and error status.
  await app.press("id:preview-state-picker-select");
  await app.press("text:error");
  await app.waitUntil(() => app.shows("id:preview-ai-chat-command-error"));
  expect(app.shows("id:preview-ai-chat-command-error")).toBe(true);
  expect(app.texts()).toContain("The response failed");
  expect(app.texts("id:preview-ai-chat-command-status").join("")).toBe("Error · 1 message");
});

test("panel: DecisionCard variants exercise sensitive, deadline, batch and the honest states", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "Decision card");
  await app.press("Decision card");
  await app.waitUntil(() => app.shows("id:preview-decision-default"));
  // Default variant: the 56 pt option rows, free text and Skip.
  expect(app.shows("id:preview-decision-card-option-staging")).toBe(true);
  expect(app.shows("id:preview-decision-card-option-production")).toBe(true);
  expect(app.accessibility("id:preview-decision-card-option-hold")?.disabled).toBe(true);
  expect(app.shows("id:preview-decision-card-submit")).toBe(true);
  expect(app.shows("id:preview-decision-card-skip")).toBe(true);
  // Answering an option settles the card and the reactive receipt renders.
  await app.press("id:preview-decision-card-option-staging");
  await app.waitUntil(() => app.shows("id:preview-decision-card-receipt"));
  expect(app.shows("id:preview-decision-card-receipt")).toBe(true);
  expect(app.texts("id:preview-decision-card-receipt-answer").join("")).toBe("Production · approved by Ada at 12:04");

  // Sensitive variant: masked free text with its reveal toggle and hint.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Masked");
  await app.waitUntil(() => app.shows("id:preview-decision-card-sensitive-sensitive-toggle"));
  expect(app.shows("id:preview-decision-card-sensitive-sensitive-hint")).toBe(true);
  expect(app.accessibility("id:preview-decision-card-sensitive-sensitive-toggle")?.label).toBe("Show answer");

  // Deadline variant: countdown badge, pause control and pause/resume calls.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Timed");
  await app.waitUntil(() => app.shows("id:preview-decision-card-deadline-pause"));
  expect(app.shows("id:preview-decision-card-deadline-time-left")).toBe(true);
  await app.press("id:preview-decision-card-deadline-pause");
  await app.waitUntil(() => app.shows("id:preview-decision-card-deadline-resume"));
  expect(app.texts("id:preview-decision-deadline").join("")).toContain("Last action: pause");

  // Batch variant: one locked question, two answerable, remaining count 2.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Group");
  await app.waitUntil(() => app.shows("id:preview-decision-batch"));
  expect(app.shows("id:preview-decision-card-batch-answer-canary")).toBe(true);
  expect(app.texts("id:preview-decision-card-batch-remaining").join("")).toBe("2 remaining");

  // Honest states: disabled -> readOnly with a reason, loading -> submitting,
  // error -> the inline conflict alert.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Default");
  await app.press("id:preview-state-picker-select");
  await app.press("text:disabled");
  await app.waitUntil(() => app.shows("id:preview-decision-card-readonly"));
  expect(app.shows("id:preview-decision-card-readonly-reason")).toBe(true);
  await app.press("id:preview-state-picker-select");
  await app.press("text:loading");
  await app.waitUntil(() => app.shows("id:preview-decision-card-submitting"));
  expect(app.texts("id:preview-decision-card-submitting").join("")).toContain("Submitting…");
  await app.press("id:preview-state-picker-select");
  await app.press("text:error");
  await app.waitUntil(() => app.shows("id:preview-decision-card-conflict"));
  expect(app.accessibility("id:preview-decision-card-conflict")?.role).toBe("alert");
});

test("panel: SearchField variants and states drive the live field (md/sm, loading, clear)", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "SearchField");
  await app.press("Search field");
  await app.waitUntil(() => app.shows("id:preview-search-field"));
  expect(app.layout("id:preview-search-field-field")?.height).toBe(36);
  // Default md filled specimen: a query with a clear control and a submit readout.
  expect(app.value("id:preview-search-field")).not.toBe("");
  expect(app.shows("id:preview-search-field-clear")).toBe(true);
  // Compact variant: 30 pt sm frame.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Compact");
  await app.waitUntil(() => app.layout("id:preview-search-field-field")?.height === 30);
  expect(app.layout("id:preview-search-field-field")?.height).toBe(30);
  // Loading state: busy + spinner, and the clear control stays, so the field
  // still shows its trailing slot.
  await app.press("id:preview-state-picker-select");
  await app.press("text:loading");
  await app.waitUntil(() => app.shows("id:preview-search-field-spinner"));
  expect(app.accessibility("id:preview-search-field")?.busy).toBe(true);
  expect(app.shows("id:preview-search-field-clear")).toBe(true);
  // Empty state: no trailing slot and no clear control.
  await app.press("id:preview-state-picker-select");
  await app.press("text:empty");
  await app.waitUntil(() => !app.shows("id:preview-search-field-trailing"));
  expect(app.value("id:preview-search-field")).toBe("");
  expect(app.shows("id:preview-search-field-clear")).toBe(false);
});

test("panel: Collapsible variants switch the framed face for a bare row inside a host Card", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "Collapsible");
  await app.press("Collapsible");
  await app.waitUntil(() => app.shows("id:preview-collapsible"));
  // Framed (default): the specimen itself is the panel — one face, row concentric.
  expect(app.shows("id:preview-collapsible-host-card")).toBe(false);
  const framedRoot = app.viewStyle("id:preview-collapsible");
  expect(framedRoot?.cornerRadii).toEqual([14, 14, 14, 14]);
  expect((framedRoot?.boxShadow ?? []).length).toBe(3);
  // Bare: the specimen sits inside the host Card and the root adds no face.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Bare");
  await app.waitUntil(() => app.shows("id:preview-collapsible-host-card"));
  const bareRoot = app.viewStyle("id:preview-collapsible");
  expect(bareRoot?.backgroundColor).toBeUndefined();
  expect(bareRoot?.boxShadow ?? []).toEqual([]);
  expect(bareRoot?.cornerRadii ?? null).toBeNull();
  const hostCard = app.viewStyle("id:preview-collapsible-host-card");
  expect(hostCard?.cornerRadii).toEqual([14, 14, 14, 14]);
  // Card uses the heavier pane() finish (5 layers) — the only outer face.
  expect((hostCard?.boxShadow ?? []).length).toBe(5);
});

test("panel: ChartStatCard variants and states drive the traceable card (week, sparse, empty hint, detail dialog)", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "ChartStatCard");
  await app.press("label:Traceable stat card");
  await app.waitUntil(() => app.shows("id:preview-chart-stat-card"));
  // Week variant: the sums of the 7-day window build the big value and the
  // sub-line; the mini chart is the 40 pt read-only canvas inside the card.
  const card = app.accessibility("id:preview-chart-stat-card");
  expect(card?.role).toBe("button");
  expect(card?.label).toContain("click to view statistics detail");
  expect(app.texts("id:preview-chart-stat-card-value").join("")).toBe("37");
  expect(app.texts("id:preview-chart-stat-card-sub").join("")).toContain("Delivered rate 94.6%");
  const mini = app.layout("id:preview-chart-stat-card-mini-chart");
  expect(Math.round(mini?.height ?? 0)).toBe(40);
  // Pressing the card opens the detail dialog with chart, axis labels, legend
  // and the per-day table; close dismisses it.
  await app.press("id:preview-chart-stat-card");
  await app.waitUntil(() => app.shows("id:preview-chart-stat-card-detail"));
  expect(app.shows("id:preview-chart-stat-card-detail-chart")).toBe(true);
  expect(app.shows("id:preview-chart-stat-card-detail-table")).toBe(true);
  expect(app.texts("id:preview-chart-stat-card-detail-summary").join("")).toContain("Total 37");
  await app.press("id:preview-chart-stat-card-detail-close");
  await app.waitUntil(() => !app.shows("id:preview-chart-stat-card-detail"));

  // Sparse variant: two buckets over the 7-day window; the omitted days are
  // zero-height points (value and table still carry the two real days).
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Sparse days");
  await app.waitUntil(() => app.texts("id:preview-chart-stat-card-value").join("") === "18");
  expect(app.texts("id:preview-chart-stat-card-value").join("")).toBe("18");
  // Empty state: all-zero window -> the card shows the empty hint instead of a
  // 0% chart, and the detail shows the empty hint with no chart or table.
  await app.press("id:preview-state-picker-select");
  await app.press("text:empty");
  await app.waitUntil(() => app.shows("id:preview-chart-stat-card-empty"));
  expect(app.texts("id:preview-chart-stat-card-empty").join("")).toBe("No records in this window");
  expect(app.shows("id:preview-chart-stat-card-mini-chart")).toBe(true);
  expect(app.texts("id:preview-chart-stat-card-value").join("")).toBe("—");
  await app.press("id:preview-chart-stat-card");
  await app.waitUntil(() => app.shows("id:preview-chart-stat-card-detail-empty"));
  expect(app.shows("id:preview-chart-stat-card-detail-chart")).toBe(false);
  expect(app.shows("id:preview-chart-stat-card-detail-table")).toBe(false);
  await app.press("id:preview-chart-stat-card-detail-close");
  await app.waitUntil(() => !app.shows("id:preview-chart-stat-card-detail"));
});

test("panel: NavStack specimen follows the official NavPage back contract (header back, guard, discard, dismiss)", async () => {
  // Desktops and the web draw the app's `header` slot; iOS/Android draw the
  // system header instead (no app back control), so the desktop header path is
  // measured on `platform: "macos"`.
  const app = await open("../../App.tsx", { width: 1280, height: 900, platform: "macos" });
  await filter(app, "NavStack");
  await app.press("Navigation stack");
  await app.waitUntil(() => app.shows("id:preview-navstack"));
  const has = (text: string) => app.texts().includes(text);
  // The stack starts with the library page and the pushed detail page; the
  // desktop header draws the back control while a page stands below.
  expect(has("Routes: library › details")).toBe(true);
  expect(has("Back presses: 0")).toBe(true);
  expect(has("Blocked: 0")).toBe(true);
  expect(has("Dismissed pages: 0")).toBe(true);
  expect(app.shows("id:preview-navstack-back")).toBe(true);

  // The header back control calls state.pop() (a programmatic pop: no back
  // press or dismiss report).
  await app.press("id:preview-navstack-back");
  await app.waitUntil(() => has("Routes: library"));
  expect(app.shows("id:preview-navstack-back")).toBe(false);
  expect(has("Back presses: 0")).toBe(true);
  expect(has("Dismissed pages: 0")).toBe(true);

  // "Open details" pushes a page again; the header back returns.
  await app.press("id:preview-navstack-push");
  await app.waitUntil(() => has("Routes: library › page-2"));
  expect(app.shows("id:preview-navstack-back")).toBe(true);

  // Guard on: popOnBack={false} keeps the page on back and reports the blocked
  // press without a dismiss.
  await app.press("id:preview-navstack-guard");
  await app.waitUntil(() => has("Guarded · back keeps the page and reports the blocked press."));
  await app.back();
  await app.waitUntil(() => has("Back presses: 1"));
  expect(has("Routes: library › page-2")).toBe(true);
  expect(has("Blocked: 1")).toBe(true);
  expect(has("Dismissed pages: 0")).toBe(true);

  // The explicit discard action still pops from code while guarded.
  await app.press("id:preview-navstack-discard");
  await app.waitUntil(() => has("Routes: library"));
  expect(has("Dismissed pages: 0")).toBe(true);

  // Unguard: the next back pops the pushed page and increments the dismiss.
  await app.press("id:preview-navstack-push");
  await app.waitUntil(() => has("Routes: library › page-2"));
  await app.press("id:preview-navstack-guard");
  await app.waitUntil(() => has("Unguarded · back pops the page."));
  await app.back();
  await app.waitUntil(() => has("Routes: library"));
  expect(has("Back presses: 2")).toBe(true);
  expect(has("Dismissed pages: 1")).toBe(true);
});

test("panel: shell specimens switch brandMode through the brand-logo and brand-none variants", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  await filter(app, "AppShell");
  await app.press("App shell · Glass Shell");
  await app.waitUntil(() => app.shows("id:preview-appshell-frame"));
  const frame = "id:preview-appshell-frame";
  // Classic (default) keeps the full brand block: mark, name and subtitle.
  expect(app.shows(`${frame} >> id:sg-bar-brand >> id:sg-brand-mark`)).toBe(true);
  expect(app.shows(`${frame} >> text:Solid Glass`)).toBe(true);
  expect(app.shows(`${frame} >> text:NSH · Theme demo`)).toBe(true);
  // Logo only: the mark renders, the name and subtitle yield.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Logo only");
  await app.waitUntil(() => !app.shows(`${frame} >> text:NSH · Theme demo`));
  expect(app.shows(`${frame} >> id:sg-bar-brand >> id:sg-brand-mark`)).toBe(true);
  expect(app.shows(`${frame} >> text:Solid Glass`)).toBe(false);
  expect(app.shows(`${frame} >> text:NSH · Theme demo`)).toBe(false);
  // No brand: the mark and the name/subtitle are gone; the toggle stays.
  await app.press("id:preview-variant-picker-select");
  await app.press("text:No brand");
  await app.waitUntil(() => !app.shows(`${frame} >> id:sg-brand-mark`));
  expect(app.shows(`${frame} >> id:sg-bar-brand`)).toBe(false);
  expect(app.shows(`${frame} >> text:Solid Glass`)).toBe(false);
  expect(app.shows(`${frame} >> label:Collapse sidebar`)).toBe(true);
});

test("panel: NativeShell and UnifiedShell specimens switch brandMode too", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900 });
  // NativeShell: the top toolbar carries the brand (expanded sidebar included);
  // brand-none hides it.
  await filter(app, "NativeShell");
  await app.press("Native shell · Native Vibrancy");
  await app.waitUntil(() => app.shows("id:preview-nativeshell-frame"));
  expect(app.shows("id:preview-nativeshell-frame >> id:native-toolbar-brand >> id:native-brand-mark")).toBe(true);
  expect(app.shows("id:preview-nativeshell-frame >> id:native-sidebar-header >> id:native-brand-mark")).toBe(false);
  expect(app.shows("id:preview-nativeshell-frame >> text:Solid Glass")).toBe(true);
  // The specimen's toolbar action is selected inside the toolbarActions
  // capsule: it follows the capsule pill curve (concentric(999, 3) = 996),
  // not the button's own R.control 11.
  const alertStyle = app.viewStyle("id:preview-nativeshell-frame >> label:Alerts");
  expect(alertStyle).not.toBeNull();
  expect(alertStyle?.cornerRadii).toEqual([996, 996, 996, 996]);
  await app.press("id:preview-variant-picker-select");
  await app.press("text:No brand");
  await app.waitUntil(() => !app.shows("id:preview-nativeshell-frame >> id:native-brand-mark"));
  expect(app.shows("id:preview-nativeshell-frame >> id:native-brand-mark")).toBe(false);
  expect(app.shows("id:preview-nativeshell-frame >> label:Collapse sidebar")).toBe(true);

  // UnifiedShell: the sidebar control row carries the brand; logo-only drops the name.
  await filter(app, "UnifiedShell", true);
  await app.press("Unified shell · Unified Toolbar");
  await app.waitUntil(() => app.shows("id:preview-unifiedshell-frame"));
  expect(app.shows("id:preview-unifiedshell-frame >> id:unified-sidebar-bar >> id:unified-brand-mark")).toBe(true);
  expect(app.shows("id:preview-unifiedshell-frame >> text:Solid Glass")).toBe(true);
  await app.press("id:preview-variant-picker-select");
  await app.press("text:Logo only");
  await app.waitUntil(() => !app.shows("id:preview-unifiedshell-frame >> text:Solid Glass"));
  expect(app.shows("id:preview-unifiedshell-frame >> id:unified-sidebar-bar >> id:unified-brand-mark")).toBe(true);
  expect(app.shows("id:preview-unifiedshell-frame >> text:Solid Glass")).toBe(false);
});
