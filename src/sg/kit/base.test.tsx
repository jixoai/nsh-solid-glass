// The base kit's contract, driven through the live gallery: real presses, real
// typing, a real popup. Every assertion reads the app, never a style object.

import { expect, open, test } from "nsh/test";

test("appearance props follow signals without remounting", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 2400 });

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
  const app = await open("./base.fixture.tsx", { width: 1000, height: 2400 });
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
  const app = await open("./base.fixture.tsx", { width: 1000, height: 2000 });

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
  const app = await open("./base.fixture.tsx", { width: 1000, height: 2000 });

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
  const app = await open("./base.fixture.tsx", { width: 1000, height: 2000 });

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
  const app = await open("./base.fixture.tsx", { width: 1000, height: 2000 });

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
  const app = await open("./base.fixture.tsx", { width: 1000, height: 2000, platform: "macos" });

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
  const app = await open("./base.fixture.tsx", { width: 1000, height: 2000 });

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
  const app = await open("./base.fixture.tsx", { width: 1000, height: 2000 });

  expect(app.shows("text:Row: none")).toBe(true);
  await app.press("label:Alpha row");

  expect(app.shows("text:Row: Alpha")).toBe(true);
  expect(app.accessibility("label:Alpha row")?.selected).toBe(true);
});

test("a button and a card wear a material with continuous-corner radii", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 2000 });

  const button = app.viewStyle("label:Save");
  expect(button?.backgroundColor).toBeDefined();
  expect(button?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(button?.boxShadow?.length).toBeGreaterThan(0);

  const card = app.viewStyle("id:card");
  expect(card?.backgroundColor).toBeDefined();
  expect(card?.cornerRadii).toEqual([14, 14, 14, 14]);
});

test("AvatarGroup draws unclipped rings and overlaps at a quarter", async () => {
  const app = await open("./base.fixture.tsx", { width: 1000, height: 2000 });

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
  const app = await open("./base.fixture.tsx", { width: 1000, height: 2000 });
  const first = app.spanStyle("text:Status").color;
  expect(first).toBeDefined();
  await app.press("label:Toggle scheme");
  await app.wait(80);
  const second = app.spanStyle("text:Status").color;
  expect(second).toBeDefined();
  expect(second).not.toBe(first);
});
