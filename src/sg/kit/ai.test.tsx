// The AI Elements contract, driven through the live gallery: a transcript that
// follows the reader, a real composer, disclosures that open and close, a
// confirmation that reports both decisions, popups that choose, and file/test
// views that select. Assertions read the app, never a style object.

import { expect, open, test, type LayoutTreeNode } from "nsh/test";

const VIEWPORT = { width: 1280, height: 3000, platform: "macos" as const };

test("the transcript follows the end and the jump control returns (MessageGroup, BubbleGroup)", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Message 6: a longer line so the transcript has somewhere to scroll.")).toBe(true);
  expect(app.shows("label:Jump to latest")).toBe(false);

  await app.scroll("id:chat-viewport", -360);
  await app.waitUntil(() => app.shows("label:Jump to latest"));

  expect(app.shows("label:Jump to latest")).toBe(true);

  await app.press("label:Jump to latest");
  await app.waitUntil(() => !app.shows("label:Jump to latest"));

  expect(app.shows("label:Jump to latest")).toBe(false);
});

test("a bubble reaction counts and a bubble wears the card radius (BubbleGroup)", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Reactions: 2")).toBe(true);
  await app.scroll("id:chat-viewport", -1000);
  await app.press("label:Helpful, 2");
  expect(app.shows("text:Reactions: 3")).toBe(true);

  const bubble = app.viewStyle("id:bubble-assistant");
  expect(bubble?.backgroundColor).toBeDefined();
  expect(bubble?.cornerRadii?.map((radius) => Math.round(Number(radius)))).toEqual([20, 20, 20, 20]);

  // In-flow layout: the reaction row sits inside the Bubble column, below the
  // bubble content and above the following sibling (MessageFooter). The bubble
  // column's height includes both the content and the row; the row starts at or
  // below the content's bottom edge, and the footer starts below the row — no
  // overlap.
  const rowBox = app.layout("id:bubble-reactions");
  const helpful = app.layout("label:Helpful, 3");
  const notQuite = app.layout("id:bubble-reactions >> label:Not quite, 0");
  const contentBox = app.layout("id:bubble-assistant");
  const footer = app.layout("id:message-footer");
  expect(rowBox && helpful && notQuite && contentBox && footer).toBeTruthy();
  expect(rowBox!.y).toBeGreaterThanOrEqual(contentBox!.y + contentBox!.height);
  expect(footer!.y).toBeGreaterThanOrEqual(rowBox!.y + rowBox!.height);
  // The row is measured inside the bubble's column and the footer is below the
  // bubble; the row is not clipped and does not sit over either sibling.
  expect(app.layout("id:chat-viewport >> id:bubble-reactions")).not.toBeNull();
  expect(rowBox!.clipped).toBe(false);
  // The pills are inside the row's horizontal span and each pill is at least
  // the 28 pt touch height with a 13 pt label that fits (18 pt line + 2 × 4 pt
  // padding = 26, floored at 28), so the label is not clipped.
  const helpText = app.layout("id:bubble-reactions >> text:Helpful");
  const countText = app.layout("id:bubble-reactions >> text:3");
  expect(helpText && countText).toBeTruthy();
  expect(helpful!.height).toBeGreaterThanOrEqual(28);
  expect(notQuite!.height).toBeGreaterThanOrEqual(28);
  expect(helpful!.x).toBeGreaterThanOrEqual(rowBox!.x);
  expect(notQuite!.x + notQuite!.width).toBeLessThanOrEqual(rowBox!.x + rowBox!.width);
  expect(helpText!.y).toBeGreaterThanOrEqual(helpful!.y);
  expect(helpText!.y + helpText!.height).toBeLessThanOrEqual(helpful!.y + helpful!.height);
  expect(countText!.y).toBeGreaterThanOrEqual(helpful!.y);
  expect(countText!.y + countText!.height).toBeLessThanOrEqual(helpful!.y + helpful!.height);
  expect(app.spanStyle("id:bubble-reactions >> text:Helpful")?.fontSize).toBe(13);
  expect(app.spanStyle("id:bubble-reactions >> text:3")?.fontSize).toBe(13);
  // The row is one flat pane: popover fill, pill corners, no nested ring shadow.
  const rowStyle = app.viewStyle("id:bubble-reactions");
  expect(rowStyle?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(rowStyle?.backgroundColor).toBeDefined();
  // The active pill wears the shared selected pane; the inactive one stays flat.
  const active = app.viewStyle("id:bubble-reactions >> label:Helpful, 3");
  const inactive = app.viewStyle("id:bubble-reactions >> label:Not quite, 0");
  expect(active?.boxShadow?.length ?? 0).toBeGreaterThan(0);
  expect(inactive?.boxShadow ?? []).toEqual([]);

  // side="top" keeps the row in flow: as the Bubble's first child it sits above
  // the bubble content and the following sibling starts below the bubble.
  const topBubble = app.layout("id:bubble-top-reactions");
  const topRow = app.layout("id:bubble-reactions-top");
  const topContent = app.layout("id:bubble-top-content");
  const topSibling = app.layout("id:bubble-top-sibling");
  expect(topBubble && topRow && topContent && topSibling).toBeTruthy();
  expect(topRow!.y + topRow!.height).toBeLessThanOrEqual(topContent!.y);
  expect(topSibling!.y).toBeGreaterThanOrEqual(topBubble!.y + topBubble!.height);
  // side="top" alone does not change alignment: a side="top" row without align
  // inside an end-aligned bubble follows the bubble's end (no start default),
  // and the bubble content follows the bubble's end through the align context.
  const topEndBubble = app.layout("id:bubble-top-end");
  const topEndRow = app.layout("id:bubble-reactions-top-end");
  const topEndContent = app.layout("id:bubble-top-end-content");
  expect(topEndBubble && topEndRow && topEndContent).toBeTruthy();
  expect(topEndRow!.x + topEndRow!.width).toBe(topEndBubble!.x + topEndBubble!.width);
  expect(topEndContent!.x + topEndContent!.width).toBe(topEndBubble!.x + topEndBubble!.width);
  // align="end" pins the row to the end of its bubble column.
  const endBubble = app.layout("id:bubble-end-reactions");
  const endRow = app.layout("id:bubble-reactions-end");
  expect(endBubble && endRow).toBeTruthy();
  expect(endRow!.x + endRow!.width).toBe(endBubble!.x + endBubble!.width);
  // A short end-aligned bubble whose reaction row is wider than its content:
  // the bubble column widens to the row, and BubbleContent without an explicit
  // align still sits at the end (it reads the Bubble's align from context).
  const shortBubble = app.layout("id:bubble-short-end");
  const shortContent = app.layout("id:bubble-short-content");
  const shortRow = app.layout("id:bubble-reactions-short");
  expect(shortBubble && shortContent && shortRow).toBeTruthy();
  expect(shortContent!.width).toBeLessThan(shortRow!.width);
  expect(shortContent!.x + shortContent!.width).toBe(shortBubble!.x + shortBubble!.width);
  expect(shortRow!.x + shortRow!.width).toBe(shortBubble!.x + shortBubble!.width);
  // A reaction row in a narrow 120 pt container wraps its pills inside the
  // pane instead of running past it: both pills stay inside the pane's bounds
  // and the second pill lands on a lower line.
  const narrowPane = app.layout("id:bubble-narrow");
  const narrowRow = app.layout("id:bubble-reactions-narrow");
  const narrowFirst = app.layout("id:bubble-reactions-narrow >> label:Very helpful reaction, 12");
  const narrowSecond = app.layout("id:bubble-reactions-narrow >> label:Not quite reaction, 3");
  expect(narrowPane && narrowRow && narrowFirst && narrowSecond).toBeTruthy();
  expect(narrowRow!.width).toBeLessThanOrEqual(narrowPane!.width);
  expect(narrowFirst!.x).toBeGreaterThanOrEqual(narrowRow!.x);
  expect(narrowFirst!.x + narrowFirst!.width).toBeLessThanOrEqual(narrowRow!.x + narrowRow!.width);
  expect(narrowSecond!.x).toBeGreaterThanOrEqual(narrowRow!.x);
  expect(narrowSecond!.x + narrowSecond!.width).toBeLessThanOrEqual(narrowRow!.x + narrowRow!.width);
  expect(narrowSecond!.y).toBeGreaterThanOrEqual(narrowFirst!.y + narrowFirst!.height);
});

test("the prompt composer types, sends with its attachments, stops and removes a file", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.enabled("id:prompt-send")).toBe(false);
  await app.type("id:prompt-input", "Hello kit");
  expect(app.value("id:prompt-input")).toBe("Hello kit");
  expect(app.enabled("id:prompt-send")).toBe(true);

  await app.press("id:prompt-send");
  expect(app.shows("text:Submitted: Hello kit / 1 attachments")).toBe(true);
  expect(app.value("id:prompt-input")).toBe("");

  expect(app.shows("label:Remove notes.md")).toBe(true);
  await app.press("label:Remove notes.md");
  expect(app.shows("label:Remove notes.md")).toBe(false);

  await app.press("id:set-loading");
  expect(app.shows("id:prompt-stop")).toBe(true);
  expect(app.shows("id:prompt-send")).toBe(false);

  await app.press("id:prompt-stop");
  expect(app.shows("text:Stopped: yes")).toBe(true);
});

test("reasoning opens while streaming, closes when done, and stays where the reader put it", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Auto reasoning is streaming.")).toBe(true);
  expect(app.shows("text:The model read the issue and split the work into base components and patterns.")).toBe(true);
  // While streaming, the summary is the gradient-clipped shimmer: its ink is
  // transparent so the gradient shows, and the words are still real text.
  expect(app.shows("text:Thinking…")).toBe(true);
  expect(app.spanStyle("text:Thinking…")?.color).toBe("#00000000");

  await app.press("id:reasoning-auto");
  expect(app.shows("text:The model read the issue and split the work into base components and patterns.")).toBe(false);

  await app.press("label:Finish auto reasoning");
  expect(app.shows("text:The model read the issue and split the work into base components and patterns.")).toBe(false);
  // At rest the summary goes back to the plain muted ink, not the gradient.
  expect(app.shows("text:Thought process")).toBe(true);
  expect(app.spanStyle("text:Thought process")?.color).not.toBe("#00000000");

  expect(app.shows("text:A trace the reader opened by hand.")).toBe(true);
  await app.press("id:reasoning-manual");
  expect(app.shows("text:A trace the reader opened by hand.")).toBe(false);
  await app.press("label:Finish manual reasoning");
  expect(app.shows("text:A trace the reader opened by hand.")).toBe(false);
});

test("a tool discloses its input and output and reports every status", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:run_tests")).toBe(true);
  expect(app.shows("text:Input")).toBe(true);
  expect(app.shows("text:12 passed")).toBe(true);

  await app.press("id:tool");
  expect(app.shows("text:12 passed")).toBe(false);

  await app.press("label:Set tool error");
  expect(app.shows("text:Failed")).toBe(true);

  await app.press("id:tool");
  expect(app.shows("text:12 passed")).toBe(true);

  await app.press("label:Set tool denied");
  expect(app.shows("text:Denied")).toBe(true);

  await app.press("label:Set tool done");
  expect(app.shows("text:Done")).toBe(true);
});

test("the confirmation approves and denies, and resets between decisions", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Decision: pending")).toBe(true);

  await app.press("id:confirm-approve");
  expect(app.shows("text:Decision: approved")).toBe(true);
  expect(app.shows("text:Approved")).toBe(true);
  expect(app.shows("id:confirm-approve")).toBe(false);

  await app.press("label:Reset confirmation");
  expect(app.shows("text:Decision: pending")).toBe(true);

  await app.press("id:confirm-deny");
  expect(app.shows("text:Decision: denied")).toBe(true);
  expect(app.shows("text:Denied")).toBe(true);
  expect(app.shows("id:confirm-deny")).toBe(false);
});

test("the model selector chooses a model and an effort, then closes", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Model: nova-pro / high")).toBe(true);

  await app.press("id:model-selector");
  expect(app.shows("text:Nova Fast")).toBe(true);

  await app.press("id:model-selector-model-nova-fast");
  await app.waitUntil(() => !app.shows("text:Low latency"));
  expect(app.shows("text:Model: nova-fast / high")).toBe(true);

  await app.press("id:model-selector");
  await app.press("id:model-selector-effort-low");
  expect(app.shows("text:Model: nova-fast / low")).toBe(true);
  await app.press("id:model-selector");
  await app.waitUntil(() => !app.shows("text:Low latency"));
});

test("the code block copies its text and shows the copied state", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Copied: no")).toBe(true);
  expect(app.shows("label:Copy")).toBe(true);

  await app.press("id:code-copy");
  await app.waitUntil(() => app.shows("text:Copied: yes"));

  expect(app.shows("text:Copied")).toBe(true);
  expect(app.clipboard()).toContain("const answer = 42;");
});

test("sources open their snippet and an inline citation shows its source", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Keep the transcript anchored at the end.")).toBe(false);
  await app.press("label:Native interface notes");

  expect(app.shows("text:Keep the transcript anchored at the end.")).toBe(true);
  expect(app.shows("text:Source: s1")).toBe(true);

  expect(app.shows("text:A transcript should follow the reader until they scroll away, then offer a way back.")).toBe(false);
  await app.press("id:citation");

  expect(app.shows("text:Designing native AI interfaces")).toBe(true);
  expect(app.shows("text:A transcript should follow the reader until they scroll away, then offer a way back.")).toBe(true);
});

test("plan, task, queue and context report their progress", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:1 of 3 steps")).toBe(true);
  expect(app.shows("text:1/3")).toBe(true);
  expect(app.shows("text:1 of 3 complete")).toBe(true);

  await app.press("label:Context usage");
  expect(app.shows("text:48,200 of 128,000 tokens used")).toBe(true);
  expect(app.shows("text:Conversation")).toBe(true);
  expect(app.shows("text:31,200")).toBe(true);
});

test("a checkpoint restores and a suggestion selects", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Checkpoint: not restored")).toBe(true);
  await app.press("label:Restore");
  expect(app.shows("text:Checkpoint: restored")).toBe(true);
  expect(app.shows("text:Restored")).toBe(true);

  expect(app.shows("text:Suggestion: none")).toBe(true);
  await app.press("text:Summarize the thread");
  expect(app.shows("text:Suggestion: suggestion-0")).toBe(true);
});

test("a stack trace, a subagent, a terminal and test results disclose their detail", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:submit();")).toBe(false);
  await app.press("id:stack-trace");
  expect(app.shows("text:src/sg/kit/ai.tsx:410:9")).toBe(true);
  expect(app.shows("text:submit();")).toBe(true);

  expect(app.shows("text:Read the failing test")).toBe(false);
  await app.press("id:subagent");
  expect(app.shows("text:Read the failing test")).toBe(true);
  expect(app.shows("text:Patch the composer")).toBe(true);

  expect(app.shows("text:nsh test src/sg/kit/ai.test.tsx")).toBe(true);
  expect(app.shows("text:Running")).toBe(true);
  await app.press("label:Finish terminal");
  expect(app.shows("text:Done")).toBe(true);

  expect(app.shows("text:1 passed, 1 failed, 1 skipped")).toBe(true);
  expect(app.shows("text:prompt input sends")).toBe(false);
  await app.press("id:test-results-trigger");
  expect(app.shows("text:prompt input sends")).toBe(true);
  expect(app.shows("text:expected Denied")).toBe(true);
});

// MarkerIcon and MarkerContent are the two parts of the Marker row asserted
// below; the transcript tests exercise the bubble, message and attachment
// families end to end.
test("a changed-file tree selects a file", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:File: none")).toBe(true);
  expect(app.shows("text:src/sg/kit/ai.tsx")).toBe(false);

  await app.press("label:src/sg/kit/ai.tsx");
  expect(app.shows("text:File: src/sg/kit/ai.tsx")).toBe(true);
  expect(app.accessibility("label:src/sg/kit/ai.tsx")?.selected).toBe(true);
});

test("the raw scroller also reports its anchor and jumps", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Raw row 8")).toBe(true);
  expect(app.count("label:Jump to latest")).toBe(0);

  await app.scroll("id:raw-viewport", -160);
  await app.waitUntil(() => app.count("label:Jump to latest") > 0);

  await app.press("label:Jump to latest");
  await app.waitUntil(() => app.count("label:Jump to latest") === 0);
});

test("legacy AttachmentMedia numeric size and Marker tone stay usable", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("text:Legacy marker")).toBe(true);
  expect(app.shows("text:Row marker")).toBe(true);
  expect(app.shows("text:COMPAT (v1.3.x)")).toBe(true);
});

function findNode(nodes: LayoutTreeNode[], id: string): LayoutTreeNode | null {
  for (const node of nodes) {
    if (node.testID === id) return node;
    const hit = node.children ? findNode(node.children, id) : null;
    if (hit) return hit;
  }
  return null;
}

function hasCanvas(nodes: LayoutTreeNode[]): boolean {
  for (const node of nodes) {
    if (node.type === "canvas") return true;
    if (node.children && hasCanvas(node.children)) return true;
  }
  return false;
}

test("suggestions pick from pills and stacked touch rows with per-item testIDs", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("id:suggestion-pill-0")).toBe(true);
  expect(app.shows("id:suggestion-row-0")).toBe(true);
  expect(app.shows("id:suggestion-row-1")).toBe(true);
  expect(app.accessibility("id:suggestion-row-0")?.role).toBe("button");
  expect(app.accessibility("id:suggestion-row-0")?.selected).toBe(false);

  // Rows press and update the selection signal, and report their chosen state.
  await app.press("id:suggestion-row-0");
  expect(app.shows("text:Row suggestion: row-summarize")).toBe(true);
  expect(app.accessibility("id:suggestion-row-0")?.selected).toBe(true);
  expect(app.accessibility("id:suggestion-row-1")?.selected).toBe(false);

  await app.press("id:suggestion-row-1");
  expect(app.shows("text:Row suggestion: row-plan")).toBe(true);
  expect(app.accessibility("id:suggestion-row-1")?.selected).toBe(true);
  expect(app.accessibility("id:suggestion-row-0")?.selected).toBe(false);

  // The optional description mounts only in the rows layout.
  expect(app.shows("text:A short recap of the conversation")).toBe(true);
  expect(app.shows("text:Pills never show the description")).toBe(false);

  // Pills keep their own press path and per-item testID.
  await app.press("id:suggestion-pill-0");
  expect(app.shows("text:Suggestion: pill-object")).toBe(true);

  // rowMinHeight: the default row is at least the 44 pt touch floor and the
  // 56 pt welcome row is taller than it.
  const defaultRow = app.layout("id:suggestion-default-row");
  const welcomeRow = app.layout("id:suggestion-row-1");
  expect(defaultRow?.height ?? 0).toBeGreaterThanOrEqual(44);
  expect(welcomeRow?.height ?? 0).toBeGreaterThanOrEqual(56);
  expect(welcomeRow!.height).toBeGreaterThan(defaultRow!.height);
});

test("AttachmentMedia image variant fills its square with the child; uploading hides it", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  // Image variant: the child thumbnail mounts inside the clipped square and
  // the type icon does not.
  const tree = app.layoutTree();
  const imageBox = findNode(tree, "attachment-image-box")!;
  expect(imageBox).not.toBeNull();
  expect(findNode(imageBox.children, "attachment-thumb")).not.toBeNull();
  expect(hasCanvas(imageBox.children)).toBe(false);

  // Uploading: the spinner view replaces the child and the icon, so the child
  // does not mount and the box holds only the spinner (one view).
  const uploadingBox = findNode(tree, "attachment-uploading-box")!;
  expect(uploadingBox).not.toBeNull();
  expect(findNode(uploadingBox.children, "attachment-uploading-thumb")).toBeNull();
  expect(hasCanvas(uploadingBox.children)).toBe(false);
  const spinnerBox = uploadingBox.children[0];
  expect(spinnerBox?.type).toBe("view");
  // A non-empty spinner subtree mounts instead of the child or the icon.
  const spinnerLeaves = (node: LayoutTreeNode): number =>
    node.children.length === 0 ? 1 : node.children.reduce((sum, child) => sum + spinnerLeaves(child), 0);
  expect(spinnerLeaves(spinnerBox)).toBeGreaterThan(0);

  // No children or a non-image variant keeps the icon fallback.
  const iconBox = findNode(tree, "attachment-icon-box")!;
  expect(iconBox).not.toBeNull();
  expect(hasCanvas(iconBox.children)).toBe(true);
  const iconOnlyBox = findNode(tree, "attachment-icon-only-box")!;
  expect(iconOnlyBox).not.toBeNull();
  expect(findNode(iconOnlyBox.children, "attachment-icon-only-thumb")).toBeNull();
  expect(hasCanvas(iconOnlyBox.children)).toBe(true);
});

test("MessageHeader and MessageFooter testIDs are reachable on their roots", async () => {
  const app = await open("./ai.fixture.tsx", VIEWPORT);

  expect(app.shows("id:message-header")).toBe(true);
  expect(app.shows("id:message-footer")).toBe(true);
  // Both land on the message column's direct row roots (siblings of the bubble).
  const parent = (nodes: LayoutTreeNode[], id: string): LayoutTreeNode | null => {
    for (const node of nodes) {
      if (node.children?.some((child) => child.testID === id)) return node;
      const hit = node.children ? parent(node.children, id) : null;
      if (hit) return hit;
    }
    return null;
  };
  const tree = app.layoutTree();
  const headerParent = parent(tree, "message-header");
  const footerParent = parent(tree, "message-footer");
  expect(headerParent).not.toBeNull();
  expect(headerParent).toBe(footerParent);
  expect(headerParent!.children.some((child) => child.testID === "message-header")).toBe(true);
  expect(headerParent!.children.some((child) => child.testID === "message-footer")).toBe(true);
  expect(findNode(headerParent!.children, "bubble-assistant")).not.toBeNull();
});
