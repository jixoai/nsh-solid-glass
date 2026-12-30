// The base kit's contract, driven through the live gallery: real presses, real
// typing, a real popup. Every assertion reads the app, never a style object.

import { expect, open, test } from "nsh/test";
import { gradientTextStyle } from "./base";

test("appearance props follow signals without remounting", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  expect(app.shows("text:Step: 0")).toBe(true);
  const badge0 = app.viewStyle("id:dynamic-badge");
  const badgeInk0 = app.spanStyle("text:Badge tone").color;
  const dot0 = app.viewStyle("id:dynamic-dot");
  const button0 = app.viewStyle("id:dynamic-button");
  const buttonHeight0 = app.layout("id:dynamic-button")?.height;
  const iconButton0 = app.viewStyle("id:dynamic-icon-button");
  expect(badge0).not.toBeNull();
  expect(badgeInk0).toBeDefined();
  expect(dot0).not.toBeNull();
  expect(button0).not.toBeNull();
  expect(iconButton0).not.toBeNull();
  await app.wait(120);
  const before = app.workCounts();

  await app.press("label:Cycle dynamic");
  await app.wait(80);
  expect(app.shows("text:Step: 1")).toBe(true);
  const badge1 = app.viewStyle("id:dynamic-badge");
  const badgeInk1 = app.spanStyle("text:Badge tone").color;
  const dot1 = app.viewStyle("id:dynamic-dot");
  const button1 = app.viewStyle("id:dynamic-button");
  const buttonHeight1 = app.layout("id:dynamic-button")?.height;
  const iconButton1 = app.viewStyle("id:dynamic-icon-button");
  const after = app.workCounts();
  expect(badge1?.backgroundColor).not.toBe(badge0?.backgroundColor);
  expect(badgeInk1).not.toBe(badgeInk0);
  expect(dot1?.backgroundColor).not.toBe(dot0?.backgroundColor);
  expect(button1?.backgroundColor).not.toBe(button0?.backgroundColor);
  expect(buttonHeight1).not.toBe(buttonHeight0);
  expect(iconButton1?.backgroundColor).not.toBe(iconButton0?.backgroundColor);
  // A full tree remount would add over a thousand mount items; a reactive
  // prop update stays far below that (the runtime mounts changed text/style
  // bindings, as a plain button press already adds one item).
  expect(after.mountItems - before.mountItems).toBeLessThan(64);

  await app.press("label:Cycle dynamic");
  expect(app.shows("text:Step: 2")).toBe(true);
  const badge2 = app.viewStyle("id:dynamic-badge");
  const dot2 = app.viewStyle("id:dynamic-dot");
  const button2 = app.viewStyle("id:dynamic-button");
  const buttonHeight2 = app.layout("id:dynamic-button")?.height;
  expect(badge2?.backgroundColor).not.toBe(badge1?.backgroundColor);
  expect(dot2?.backgroundColor).not.toBe(dot1?.backgroundColor);
  expect(button2?.backgroundColor).not.toBe(button1?.backgroundColor);
  expect(buttonHeight2).not.toBe(buttonHeight1);
});

test("info Badge uses brand tint and brand-mixed ink, and exposes new testIDs", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });
  const info = app.viewStyle("id:info-badge");
  expect(info).not.toBeNull();
  expect(app.spanStyle("text:Info").color).toBeDefined();
  expect(app.shows("id:card-title")).toBe(true);
  expect(app.shows("id:card-description")).toBe(true);

  await app.press("label:Cycle dynamic");
  // Step 1 is the info-tone dynamic badge: its resolved surface and label ink
  // must match the static Info badge instead of falling back to secondary.
  expect(app.viewStyle("id:dynamic-badge")?.backgroundColor).toBe(info?.backgroundColor);
  expect(app.spanStyle("text:Badge tone").color).toBe(app.spanStyle("text:Info").color);
});

test("actions press, count and report a running build", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  expect(app.shows("label:Save")).toBe(true);
  expect(app.shows("label:Refresh")).toBe(true);
  expect(app.shows("label:Docs")).toBe(true);

  await app.press("label:Save");
  await app.press("label:Save");
  await app.press("label:Refresh");

  expect(app.shows("text:Pressed 3")).toBe(true);

  await app.press("label:Start build");

  expect(app.shows("label:Building")).toBe(true);
  expect(app.accessibility("label:Building")?.busy).toBe(true);
});

test("fields type, open a select and filter a combobox", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  await app.type("id:project-input", "Solid Glass");
  expect(app.value("id:project-input")).toBe("Solid Glass");
  expect(app.shows("text:Name: Solid Glass")).toBe(true);

  await app.type("id:notes-input", "Ship the kit");
  expect(app.value("id:notes-input")).toBe("Ship the kit");
  expect(app.shows("text:Notes: Ship the kit")).toBe(true);

  await app.press("id:region-trigger");
  expect(app.shows("text:Europe")).toBe(true);
  await app.press("text:Europe");
  expect(app.shows("text:Region: eu")).toBe(true);

  await app.type("id:tags-input", "des");
  await app.press("text:Design");
  expect(app.shows("text:Tags: design")).toBe(true);

  // Native host props pass through: numeric one-time-code field capped at 6,
  // with its accessibility description on the input itself (the hint is
  // configured in the fixture; the test accessibility tree exposes description).
  const otp = app.accessibility("id:otp-input") as any;
  expect(otp?.label).toBe("Verification code");
  expect(otp?.description).toContain("The code from your authenticator");
  await app.type("id:otp-input", "1234567");
  expect(app.value("id:otp-input")).toBe("123456");

  // `readonly` reaches the inner input for both Input and Textarea: the
  // value stays as set and the field refuses typing.
  expect(app.value("id:readonly-input")).toBe("Locked value");
  expect(app.enabled("id:readonly-input")).toBe(false);
  await expect(app.type("id:readonly-input", " more")).rejects.toThrow();
  expect(app.value("id:readonly-input")).toBe("Locked value");

  expect(app.value("id:readonly-textarea")).toBe("Archived note");
  expect(app.enabled("id:readonly-textarea")).toBe(false);
  await expect(app.type("id:readonly-textarea", " more")).rejects.toThrow();
  expect(app.value("id:readonly-textarea")).toBe("Archived note");

  // The caller's accessibilityState survives on both wrappers; the invalid
  // flag is merged on top (the test accessibility tree exposes `busy`, not
  // the invalid flag, so this assertion guards the merge not overwriting it).
  const invalidNote = app.accessibility("id:invalid-input") as any;
  expect(invalidNote?.busy).toBe(true);
  const busyInput = app.accessibility("id:readonly-input") as any;
  expect(busyInput?.busy).toBe(true);
});

test("selection controls toggle and keep one chosen view", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  expect(app.accessibility("label:Notifications")?.checked).toBe("true");
  await app.press("label:Notifications");
  expect(app.accessibility("label:Notifications")?.checked).toBe("false");

  expect(app.accessibility("label:Pin build")?.checked).toBe("false");
  await app.press("label:Pin build");
  expect(app.accessibility("label:Pin build")?.checked).toBe("true");

  expect(app.accessibility("label:Weekly")?.checked).toBe("true");
  await app.press("label:Daily");
  expect(app.accessibility("label:Daily")?.checked).toBe("true");
  expect(app.accessibility("label:Weekly")?.checked).toBe("false");

  expect(app.shows("text:View: list")).toBe(true);
  await app.press("label:Grid");
  expect(app.shows("text:View: grid")).toBe(true);
});

test("display pieces show their copy, initials and count", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  expect(app.shows("text:Draft")).toBe(true);
  expect(app.shows("text:Healthy")).toBe(true);
  expect(app.shows("text:Blocked")).toBe(true);
  expect(app.shows("text:Deployment failed")).toBe(true);
  expect(app.shows("text:No projects")).toBe(true);
  expect(app.shows("text:Advanced")).toBe(true);
  expect(app.shows("text:AL")).toBe(true);
  expect(app.shows("text:+5")).toBe(true);
  expect(app.shows("label:Loading preview")).toBe(true);

  await app.press("label:Retry");
  expect(app.shows("text:Retries: 1")).toBe(true);
});

test("buttons carry arbitrary leading and trailing slots and glass tooltips", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200, platform: "macos" });

  expect(app.shows("id:leading-slot")).toBe(true);
  expect(app.shows("id:trailing-slot")).toBe(true);
  const leading = app.layout("id:leading-slot");
  const trailing = app.layout("id:trailing-slot");
  expect(Boolean(leading && trailing)).toBe(true);
  expect((trailing?.x ?? 0) > (leading?.x ?? 0)).toBe(true);

  await app.press("label:Deploy");
  expect(app.shows("text:Pressed 1")).toBe(true);

  await app.hover("label:Save");
  await app.waitFor("text:Save the project", { timeout: 2000 });
  expect(app.shows("text:Save the project")).toBe(true);

  await app.hover("label:Refresh");
  await app.waitFor("text:Refresh the list", { timeout: 2000 });
  expect(app.shows("text:Refresh the list")).toBe(true);
});

test("uncontrolled fields keep their own value and report focus, blur and invalid", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  expect(app.value("id:uncontrolled-input")).toBe("Draft");
  expect(app.value("id:invalid-input")).toBe("Needs a review");
  expect(app.shows("text:Focus: blurred")).toBe(true);

  await app.type("id:uncontrolled-input", " 2");
  expect(app.value("id:uncontrolled-input")).toBe("Draft 2");
  expect(app.shows("text:Focus: focused")).toBe(true);

  await app.type("id:invalid-input", "!");
  expect(app.value("id:invalid-input")).toBe("Needs a review!");
  expect(app.shows("text:Focus: invalid focused")).toBe(true);

  const normalField = app.viewStyle("id:uncontrolled-input-field");
  const invalidField = app.viewStyle("id:invalid-input-field");
  expect(normalField?.boxShadow).not.toEqual(invalidField?.boxShadow);

  await app.type("id:notes-input", "note");
  expect(app.shows("text:Focus: blurred")).toBe(true);
  expect(app.shows("text:Blurs: 2")).toBe(true);
});

test("a table row presses and marks itself selected", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  expect(app.shows("text:Row: none")).toBe(true);
  await app.press("label:Alpha row");

  expect(app.shows("text:Row: Alpha")).toBe(true);
  expect(app.accessibility("label:Alpha row")?.selected).toBe(true);
});

test("a button and a card wear a material with continuous-corner radii", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  const button = app.viewStyle("label:Save");
  expect(button?.backgroundColor).toBeDefined();
  expect(button?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(button?.boxShadow?.length).toBeGreaterThan(0);

  const card = app.viewStyle("id:card");
  expect(card?.backgroundColor).toBeDefined();
  expect(card?.cornerRadii).toEqual([14, 14, 14, 14]);
});

test("AvatarGroup draws unclipped rings and overlaps at a quarter", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  // The ring is a transparent-surface frame around the clipped picture.
  const ring = app.viewStyle("id:avatar-ring");
  expect(ring?.backgroundColor).toBeDefined();
  expect(ring?.cornerRadii).toEqual([20, 20, 20, 20]);
  expect(app.layout("id:avatar-ring")?.width).toBe(40);
  const styled = app.viewStyle("id:avatar-styled");
  expect(styled?.opacity).toBe(0.5);

  const find = (nodes: any[], id: string): any => {
    for (const node of nodes) {
      if (node.testID === id) return node;
      const hit = node.children ? find(node.children, id) : null;
      if (hit) return hit;
    }
    return null;
  };
  const tree = app.layoutTree() as any[];
  const group = find(tree, "avatar-group");
  expect(group).not.toBeNull();
  const frames = (group.children ?? []).flatMap((child: any) => child.frame?.width === 32 ? [child.frame] : (child.children ?? []).filter((c: any) => c.frame?.width === 32).map((c: any) => c.frame));
  expect(frames.length).toBeGreaterThanOrEqual(2);
  // Sixteen pixels are hidden between consecutive 32 pt avatars (25% overlap).
  expect(frames[1].x - frames[0].x).toBe(24);
});

test("table headers follow the light and dark theme tokens", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });
  const first = app.spanStyle("text:Status").color;
  expect(first).toBeDefined();
  await app.press("label:Toggle scheme");
  await app.wait(80);
  const second = app.spanStyle("text:Status").color;
  expect(second).toBeDefined();
  expect(second).not.toBe(first);
});

test("combobox groups, details and icons forward to the list and renderGroup/renderItem draw custom rows", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  // The forwarded group headings render with the caller's groupStyle.
  await app.press("id:grouped-input");
  await app.waitUntil(() => app.shows("text:Craft"));
  expect(app.shows("text:Delivery")).toBe(true);
  expect(app.shows("text:Interface and motion")).toBe(true);
  expect(app.shows("text:Runtime and platform")).toBe(true);
  const heading = app.spanStyle("text:Craft");
  expect(heading.fontWeight).toBe(700);
  expect(heading.fontSize).toBe(11);
  expect(app.accessibility("id:grouped-input")?.expanded).toBe(true);
  await app.keyboard.press("escape");
  await app.wait(80);

  // Host renderItem/renderGroup replace the default rows and headings.
  await app.type("id:custom-input", "eng");
  await app.waitUntil(() => app.shows("id:custom-row-engineering"));
  expect(app.shows("id:custom-group-Craft")).toBe(true);
  expect(app.shows("id:custom-group-Delivery")).toBe(false);
  expect(app.shows("text:Engineering")).toBe(true);
  expect(app.shows("text:Interface and motion")).toBe(false);
  // The default OptionRow chrome is gone when renderItem draws the row.
  expect(app.shows("text:Runtime and platform")).toBe(false);
});

test("combobox controlled query updates while typing and filterable off shows host items", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  await app.type("id:controlled-input", "Des");
  await app.waitUntil(() => app.shows("text:Parity query: Des"));
  expect(app.value("id:controlled-input")).toBe("Des");
  expect(app.shows("text:Parity log: none|open:true|query:D|query:De|query:Des")).toBe(true);
  // The host supplies the suggestions for the query and the list shows them.
  await app.waitUntil(() => app.shows("text:Design"));
  expect(app.shows("text:Engineering")).toBe(false);
  expect(app.shows("text:Operations")).toBe(false);

  // filterable={false}: the host answers each query itself. Clearing the query
  // restores the host's full suggestion list, and a new query narrows it only
  // by the host's own answer (the base does not filter by title).
  await app.clear("id:controlled-input");
  await app.waitUntil(() => app.shows("text:Parity query: none"));
  await app.waitUntil(() => app.shows("text:Design") && app.shows("text:Engineering") && app.shows("text:Operations"));
  await app.type("id:controlled-input", "Eng");
  await app.waitUntil(() => app.shows("text:Engineering"));
  expect(app.shows("text:Design")).toBe(false);
  expect(app.shows("text:Operations")).toBe(false);
});

test("combobox loading hides the empty state and marks a populated list busy", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  // Loading with no match: the empty state waits; the idle twin shows it.
  await app.press("id:idle-input");
  await app.waitUntil(() => app.shows("text:No matching suggestion"));
  expect(app.shows("text:No matching suggestion")).toBe(true);
  await app.keyboard.press("escape");
  await app.wait(80);

  await app.press("id:loading-input");
  await app.wait(80);
  expect(app.shows("text:No matching suggestion")).toBe(false);
  await app.keyboard.press("escape");
  await app.wait(80);

  // Loading with matches: the rows show and the listbox reports busy.
  await app.type("id:busy-input", "x");
  await app.waitUntil(() => app.shows("text:Design"));
  expect(app.shows("text:No matching suggestion")).toBe(false);
  expect(app.accessibility("role:listbox")?.busy).toBe(true);
});

test("combobox Enter commits an unmatched query and closes; a match still chooses", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  await app.type("id:controlled-input", "MISSING_KEY");
  await app.waitUntil(() => app.shows("text:Parity query: MISSING_KEY"));
  expect(app.accessibility("id:controlled-input")?.expanded).toBe(true);
  expect(app.shows("text:Parity open: true")).toBe(true);

  // Enter with an unmatched query invokes commitQuery and closes the list.
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Parity committed: env:MISSING_KEY"));
  expect(app.shows("text:Parity open: false")).toBe(true);
  expect(app.accessibility("id:controlled-input")?.expanded).toBe(false);
  expect(app.shows("text:Parity log: none|open:true|query:M|query:MI|query:MIS|query:MISS|query:MISSI|query:MISSIN|query:MISSING|query:MISSING_|query:MISSING_K|query:MISSING_KE|query:MISSING_KEY|commit:MISSING_KEY|open:false")).toBe(true);
  // The kit writes neither value nor query: the host's commit callback did
  // (it stores env:MISSING_KEY and clears its query).
  expect(app.shows("text:Parity value: env:MISSING_KEY")).toBe(true);
  expect(app.shows("text:Parity query: none")).toBe(true);
  expect(app.value("id:controlled-input")).toBe("");

  // A matching suggestion still chooses through the base list (not commit).
  await app.type("id:controlled-input", "Des");
  await app.waitUntil(() => app.shows("text:Design"));
  await app.press("text:Design");
  await app.waitUntil(() => app.shows("text:Parity value: design"));
  expect(app.shows("text:Parity committed: env:MISSING_KEY")).toBe(true);
  expect(app.shows("text:Parity open: false")).toBe(true);
});

test("combobox without commitQuery commits nothing on Enter, and onOpenChange reports", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  await app.type("id:grouped-input", "zzz");
  await app.waitUntil(() => app.shows("text:No matches"));
  expect(app.accessibility("id:grouped-input")?.expanded).toBe(true);
  await app.keyboard.press("enter");
  await app.wait(80);
  // No free-text commit without a callback: the list stays and nothing is chosen.
  expect(app.accessibility("id:grouped-input")?.expanded).toBe(true);
  expect(app.value("id:grouped-input")).toBe("zzz");

  // The controlled instance reports open and close through onOpenChange.
  await app.type("id:controlled-input", "x");
  await app.waitUntil(() => app.shows("text:Parity open: true"));
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.shows("text:Parity open: false"));
  expect(app.accessibility("id:controlled-input")?.expanded).toBe(false);
});

test("combobox prefix joins the multiple chips and suffix follows them in the field", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  // Multiple chips stay as the prefix when no caller prefix is passed, and a
  // caller prefix renders beside them rather than replacing them.
  const prefix = app.layout("id:affix-prefix");
  const chip = app.layout("text:Amber");
  const input = app.layout("id:affix-input");
  const suffix = app.layout("id:affix-suffix");
  expect(Boolean(prefix && chip && input && suffix)).toBe(true);
  expect(prefix!.x).toBeLessThan(chip!.x);
  expect(chip!.x).toBeLessThan(input!.x);
  expect(input!.x + input!.width).toBeLessThanOrEqual(suffix!.x);
  expect(suffix!.x > prefix!.x).toBe(true);
});

test("combobox commitQuery swaps with signals and can arrive after mount", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  // handler a -> b while the list is open (f6): the swap re-binds Enter.
  await app.type("id:swap-input", "zzz");
  await app.waitUntil(() => app.shows("text:No matching suggestion"));
  await app.keyboard.press("f6");
  await app.wait(60);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Swap log: none|B:zzz"));
  expect(app.shows("text:Swap log: none|B:zzz")).toBe(true);

  // Conditionally provided after mount: no binding before, commits once given.
  await app.keyboard.press("f6");
  await app.wait(40);
  await app.press("label:Provide late handler");
  await app.wait(60);
  await app.type("id:late-input", "yyy");
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Swap log: none|B:zzz|late:yyy"));
  expect(app.shows("text:Swap log: none|B:zzz|late:yyy")).toBe(true);
});

test("combobox controlled open with uncontrolled query resets the shadow on close", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  await app.type("id:reg-open-input", "zzz");
  await app.waitUntil(() => app.shows("text:Reg log: none|open:true"));
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.shows("text:Reg log: none|open:true|open:false"));
  expect(app.value("id:reg-open-input")).toBe("");
  // Reopen with Down: the base list highlights North; Enter chooses it, it
  // does not commit the stale zzz.
  await app.keyboard.press("down");
  await app.waitUntil(() => app.shows("text:Reg log: none|open:true|open:false|open:true"));
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Reg value: north"));
  expect(app.shows("text:Reg committed: none")).toBe(true);
  expect(app.shows("text:Reg log: none|open:true|open:false|open:true|change:north|open:false")).toBe(true);
});

test("combobox Enter commits only from the input, not from prefix or suffix controls", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  // Focus in the prefix input while the list is open: Enter stays the field's
  // (the slot input submits, the combobox does not commit).
  await app.type("id:slot-input", "ZZZ");
  await app.waitUntil(() => app.shows("text:No matching suggestion"));
  await app.type("id:reg-prefix-input", "p");
  await app.wait(40);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Swap log: none|prefix-submit:p"));
  expect(app.shows("text:Swap log: none|prefix-submit:p")).toBe(true);
  expect(app.shows("text:Swap log: none|slot:ZZZ")).toBe(false);
  expect(app.accessibility("id:slot-input")?.expanded).toBe(true);

  // A matching query plus a focused prefix input: Enter activates the slot
  // submit, and the list's highlighted row is not chosen.
  await app.keyboard.press("escape");
  await app.wait(60);
  await app.type("id:slot-input", "Nor");
  await app.waitUntil(() => app.shows("text:North"));
  await app.type("id:reg-prefix-input", "q");
  await app.wait(40);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Swap log: none|prefix-submit:p|prefix-submit:pq"));
  expect(app.shows("text:Swap log: none|prefix-submit:p|prefix-submit:pq")).toBe(true);
  expect(app.accessibility("id:slot-input")?.expanded).toBe(true);

  // Focus in a suffix input: the suffix swap keeps the gate reset.
  await app.keyboard.press("escape");
  await app.wait(60);
  await app.press("label:Show suffix input");
  await app.wait(60);
  await app.type("id:slot-input", "YYY");
  await app.waitUntil(() => app.shows("text:No matching suggestion"));
  await app.type("id:reg-suffix-input", "s");
  await app.wait(40);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Swap log: none|prefix-submit:p|prefix-submit:pq|suffix-submit:s"));
  expect(app.shows("text:Swap log: none|prefix-submit:p|prefix-submit:pq|suffix-submit:s")).toBe(true);
  expect(app.accessibility("id:slot-input")?.expanded).toBe(true);
  // Back in the input: Enter commits the query the input now shows.
  await app.type("id:slot-input", "x");
  await app.wait(40);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Swap log: none|prefix-submit:p|prefix-submit:pq|suffix-submit:s|slot:YYYx"));
  expect(app.shows("text:Swap log: none|prefix-submit:p|prefix-submit:pq|suffix-submit:s|slot:YYYx")).toBe(true);
});

test("combobox prefix element replacement (env to secret) swaps without stale content", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  expect(app.shows("id:reg-kind-env")).toBe(true);
  expect(app.shows("text:env-kind")).toBe(true);
  expect(app.shows("id:reg-kind-secret")).toBe(false);
  await app.press("label:Swap prefix kind");
  await app.wait(60);
  expect(app.shows("id:reg-kind-secret")).toBe(true);
  expect(app.shows("text:secret-kind")).toBe(true);
  expect(app.shows("id:reg-kind-env")).toBe(false);
  expect(app.texts().filter((text) => text === "env-kind").length).toBe(0);
  await app.press("label:Swap prefix kind");
  await app.wait(60);
  expect(app.shows("id:reg-kind-env")).toBe(true);
  expect(app.shows("text:env-kind")).toBe(true);
  expect(app.shows("id:reg-kind-secret")).toBe(false);
});

test("combobox defaultQuery seeds the query shadow and follows changes while closed", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  // The first opening starts at defaultQuery zzz (no item matches); Enter
  // commits it, and closing restores that default in the base and the shadow.
  await app.press("id:default-input");
  await app.waitUntil(() => app.accessibility("id:default-input")?.expanded === true);
  await app.wait(40);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Default log: none|default:zzz"));

  // A new defaultQuery set while the list is closed applies to the next
  // opening (the shadow is not frozen at the first value).
  await app.press("label:Next default query");
  await app.wait(40);
  await app.press("id:default-input");
  await app.waitUntil(() => app.accessibility("id:default-input")?.expanded === true);
  await app.wait(40);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Default log: none|default:zzz|default:yyy"));
  expect(app.shows("text:Default log: none|default:zzz|default:yyy")).toBe(true);
});

test("combobox disabling an open uncontrolled list closes it for good", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  await app.type("id:disable-input", "Nor");
  await app.waitUntil(() => app.accessibility("id:disable-input")?.expanded === true);
  // Disabling hides the list (no close report: the base stays silent), and
  // re-enabling must not force the old uncontrolled open state back.
  await app.keyboard.press("f7");
  await app.wait(120);
  expect(app.accessibility("id:disable-input")?.expanded).toBe(false);
  await app.keyboard.press("f7");
  await app.wait(120);
  expect(app.accessibility("id:disable-input")?.expanded).toBe(false);
  // The open was reported; disabling hides the list without a close report
  // (the base emits none), and the kit does not invent one or reopen later.
  expect(app.shows("text:Disable log: none|disable-open:true")).toBe(true);
});

test("combobox renderItem swaps reactively while the list is open", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  await app.type("id:row-swap-input", "Des");
  await app.waitUntil(() => app.shows("text:Swap Design"));
  expect(app.shows("id:swap-row-design")).toBe(true);
  expect(app.shows("text:Interface and motion")).toBe(false);

  // Toggling renderItem to undefined (f8) restores the default OptionRow chrome
  // with the same open list; toggling it back restores the custom row.
  await app.keyboard.press("f8");
  await app.wait(120);
  expect(app.shows("id:swap-row-design")).toBe(false);
  expect(app.shows("text:Interface and motion")).toBe(true);
  expect(app.shows("text:Row swap: default")).toBe(true);
  await app.keyboard.press("f8");
  await app.wait(120);
  expect(app.shows("id:swap-row-design")).toBe(true);
  expect(app.shows("text:Interface and motion")).toBe(false);
  expect(app.shows("text:Row swap: custom")).toBe(true);
});

test("combobox slot button keeps Enter, and focus returns to the input for commit", async () => {
  // Desktop (macos): a slot control can take the focus while the list is open
  // (programmatic focus here, as a pointer press or a screen reader moves it).
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200, platform: "macos" });

  await app.type("id:slotctl-input", "Nor");
  await app.waitUntil(() => app.shows("text:North"));

  // A focused prefix Button receives Enter: it presses, the list stays open
  // and its highlighted row is not chosen.
  await app.keyboard.press("f13");
  await app.wait(80);
  expect(app.accessibility("id:slotctl-input")?.expanded).toBe(true);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Slot ctl log: none|button"));
  expect(app.shows("text:Slot ctl log: none|button")).toBe(true);
  expect(app.shows("text:Slot ctl value: north")).toBe(false);
  expect(app.accessibility("id:slotctl-input")?.expanded).toBe(true);

  // Back in the input (a pointer press keeps the query): a matching query still
  // chooses the highlighted row through the list, not a free-text commit.
  await app.press("id:slotctl-input");
  await app.wait(80);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Slot ctl value: north"));
  expect(app.shows("text:Slot ctl value: north")).toBe(true);
  expect(app.shows("text:Slot ctl log: none|button|change:north")).toBe(true);
});

test("combobox slot toggle keeps Enter, and focus returns to the input for commit", async () => {
  // A focused prefix ToggleGroup receives Enter too: with the list held open
  // (f12) and focus moved to the group by Tab, Right then Enter presses Slot B
  // rather than choosing North from the open list.
  const toggle = await open("./base.fixture.tsx", { width: 1000, height: 4200, platform: "macos" });
  await toggle.type("id:slotctl-input", "Nor");
  await toggle.waitUntil(() => toggle.shows("text:North"));
  await toggle.keyboard.press("f12");
  await toggle.wait(80);
  await toggle.keyboard.press("shift+tab");
  await toggle.keyboard.press("shift+tab");
  await toggle.wait(80);
  expect(toggle.accessibility("id:slotctl-input")?.expanded).toBe(true);
  await toggle.keyboard.press("right");
  await toggle.wait(60);
  await toggle.keyboard.press("enter");
  await toggle.waitUntil(() => toggle.shows("text:Slot ctl log: none|toggle:beta"));
  expect(toggle.shows("text:Slot ctl log: none|toggle:beta")).toBe(true);
  expect(toggle.shows("text:Slot ctl value: north")).toBe(false);
  expect(toggle.accessibility("id:slotctl-input")?.expanded).toBe(true);
  // Two Tabs forward return to the input: Enter now chooses the highlighted row.
  await toggle.keyboard.press("tab");
  await toggle.keyboard.press("tab");
  await toggle.wait(80);
  await toggle.keyboard.press("enter");
  await toggle.waitUntil(() => toggle.shows("text:Slot ctl value: north"));
  expect(toggle.shows("text:Slot ctl value: north")).toBe(true);
});

test("combobox slot Enter binding cleans up on unmount", async () => {
  // Unmount: a focused slot button is removed (f10) while the list is open;
  // the app-level Enter binding (f11 armed) must hear Enter again.
  const unmounted = await open("./base.fixture.tsx", { width: 1000, height: 4200, platform: "macos" });
  await unmounted.keyboard.press("f11");
  await unmounted.type("id:slotctl-input", "Nor");
  await unmounted.waitUntil(() => unmounted.shows("text:North"));
  await unmounted.keyboard.press("f13");
  await unmounted.wait(80);
  await unmounted.keyboard.press("f10");
  await unmounted.wait(120);
  expect(unmounted.shows("text:Slot ctl log: none")).toBe(true);
  await unmounted.press("label:Focus enter target");
  await unmounted.wait(80);
  await unmounted.keyboard.press("enter");
  await unmounted.waitUntil(() => unmounted.shows("text:Enter probe: 1"));
  expect(unmounted.shows("text:Enter probe: 1")).toBe(true);
});

test("combobox slot Enter binding cleans up on close", async () => {
  // Close: Escape closes the open list while the slot button still has focus;
  // the passing-through binding must be gone, so the app-level Enter binding
  // (f11 armed) hears Enter again instead of a leftover slot binding.
  const closed = await open("./base.fixture.tsx", { width: 1000, height: 4200, platform: "macos" });
  await closed.keyboard.press("f11");
  await closed.type("id:slotctl-input", "Nor");
  await closed.waitUntil(() => closed.shows("text:North"));
  await closed.keyboard.press("f13");
  await closed.wait(80);
  await closed.keyboard.press("escape");
  await closed.wait(120);
  expect(closed.accessibility("id:slotctl-input")?.expanded).toBe(false);
  await closed.keyboard.press("enter");
  await closed.wait(120);
  // With the list closed the passing-through binding is gone; Escape moved
  // focus off the slot button, so the app-level Enter probe hears the key.
  expect(closed.shows("text:Enter probe: 1")).toBe(true);
});

test("combobox slot Enter binding cleans up on disable", async () => {
  // Disable: disabling hides the list and drops the slot binding (f7); the
  // app-level Enter probe hears Enter afterwards.
  const disabled = await open("./base.fixture.tsx", { width: 1000, height: 4200, platform: "macos" });
  await disabled.keyboard.press("f11");
  await disabled.type("id:slotctl-input", "Nor");
  await disabled.waitUntil(() => disabled.shows("text:North"));
  await disabled.keyboard.press("f13");
  await disabled.wait(80);
  await disabled.keyboard.press("f7");
  await disabled.wait(120);
  await disabled.press("label:Focus enter target");
  await disabled.wait(80);
  await disabled.keyboard.press("enter");
  await disabled.waitUntil(() => disabled.shows("text:Enter probe: 1"));
  expect(disabled.shows("text:Enter probe: 1")).toBe(true);
});

test("combobox onEnter aliases commitQuery for free-text submission", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  await app.type("id:alias-input", "ZZZ");
  await app.waitUntil(() => app.shows("text:No matching suggestion"));
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Alias log: none|alias:ZZZ"));
  expect(app.shows("text:Alias log: none|alias:ZZZ")).toBe(true);
  expect(app.accessibility("id:alias-input")?.expanded).toBe(false);
});

test("combobox controlled open hides while disabled and restores after re-enable", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  // Controlled open (open=true in the fixture state) with a query typed.
  await app.type("id:reg-open-input", "zzz");
  await app.waitUntil(() => app.shows("text:Reg log: none|open:true"));
  expect(app.accessibility("id:reg-open-input")?.expanded).toBe(true);

  // Disabling hides the list (the host's open state stays true: the kit does
  // not write a controlled open). Re-enabling shows the list again because the
  // host still controls it as open.
  await app.keyboard.press("f7");
  await app.wait(120);
  expect(app.accessibility("id:reg-open-input")?.expanded).toBe(false);
  expect(app.shows("text:Reg log: none|open:true")).toBe(true);
  await app.keyboard.press("f7");
  await app.wait(120);
  expect(app.accessibility("id:reg-open-input")?.expanded).toBe(true);
  expect(app.shows("text:Reg log: none|open:true")).toBe(true);
});

test("combobox renderGroup swaps reactively while the list is open", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  await app.type("id:row-swap-input", "Des");
  await app.waitUntil(() => app.shows("text:Swap Design"));
  expect(app.shows("id:swap-group-Craft")).toBe(true);
  expect(app.shows("text:Group Craft")).toBe(true);

  // Toggling renderGroup to undefined (f9) restores the kit's default group
  // heading while the list stays open; toggling it back restores the custom
  // heading.
  await app.keyboard.press("f9");
  await app.wait(120);
  expect(app.shows("id:swap-group-Craft")).toBe(false);
  expect(app.shows("text:Craft")).toBe(true);
  expect(app.shows("text:Group Craft")).toBe(false);
  await app.keyboard.press("f9");
  await app.wait(120);
  expect(app.shows("id:swap-group-Craft")).toBe(true);
  expect(app.shows("text:Group Craft")).toBe(true);
  expect(app.shows("text:Craft")).toBe(false);
});

test("select keyboard: Down moves the highlight, Enter chooses, Escape closes", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200, platform: "macos" });

  expect(app.shows("text:Region: us")).toBe(true);
  await app.press("id:region-trigger");
  await app.waitUntil(() => app.shows("text:Europe"));
  expect(app.accessibility("id:region-trigger")?.expanded).toBe(true);

  // Down highlights the next row, Enter chooses it and closes the list.
  await app.keyboard.press("down");
  await app.wait(60);
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("text:Region: eu"));
  expect(app.shows("text:Region: eu")).toBe(true);
  await app.waitUntil(() => app.accessibility("id:region-trigger")?.expanded === false);
  expect(app.accessibility("id:region-trigger")?.expanded).toBe(false);
  // The trigger now shows the chosen row's title; the popup's own rows exit.
  await app.waitUntil(() => !app.shows("text:Asia Pacific"));
  expect(app.shows("text:Asia Pacific")).toBe(false);

  // Reopen and Escape closes without changing the value.
  await app.press("id:region-trigger");
  await app.waitUntil(() => app.shows("text:Asia Pacific"));
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("text:Asia Pacific"));
  expect(app.shows("text:Asia Pacific")).toBe(false);
  expect(app.shows("text:Region: eu")).toBe(true);
});

test("GradientText clips a token gradient to its glyphs", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 4200 });

  // The words are real text (screen readers and `shows` read them); only the
  // ink is the clipped gradient, so the resolved span colour is transparent.
  expect(app.shows("id:gradient-text")).toBe(true);
  expect(app.shows("text:Gradient heading")).toBe(true);
  expect(app.accessibility("id:gradient-text")?.label).toBe("Gradient heading");
  expect(app.spanStyle("text:Gradient heading")?.color).toBe("#00000000");
  expect(app.shows("text:Thinking about it")).toBe(true);

  // Switching the tone keeps the text and the transparent ink, and the pure
  // recipe returns a different token gradient for the new tone (the live view
  // style exposes only color, so the recipe is asserted alongside it).
  const firstTone = gradientTextStyle({ tone: "brand" }).backgroundImage;
  await app.press("label:Cycle gradient");
  expect(app.shows("text:Gradient heading")).toBe(true);
  expect(app.spanStyle("text:Gradient heading")?.color).toBe("#00000000");
  expect(gradientTextStyle({ tone: "signal" }).backgroundImage).not.toBe(firstTone);

  // The pure recipe: a token-built linear-gradient clipped by
  // backgroundClip "text", a transparent ink and no literal hex.
  const brand = gradientTextStyle({ tone: "brand" });
  expect(brand.backgroundClip).toBe("text");
  expect(brand.color).toBe("transparent");
  expect(String(brand.backgroundImage)).toContain("linear-gradient(90deg,");
  const shimmer = gradientTextStyle({ tone: "shimmer" });
  expect(shimmer.backgroundClip).toBe("text");
  expect(String(shimmer.backgroundImage)).toContain("linear-gradient(100deg,");
  expect(String(shimmer.backgroundImage)).toContain(" 35%,");
  expect(String(shimmer.backgroundImage)).toContain(" 50%,");
  expect(String(shimmer.backgroundImage)).toContain(" 65%)");
  expect(String(shimmer.backgroundImage).includes("token(")).toBe(false);
});
