// The AI Chat View's contract, driven through the live fixture: the
// virtualized transcript (bounded mounted rows, anchor by viewable message,
// load-earlier + scroll load-more + skeleton), the visible status live region,
// the reactive kit Tool (running -> done in place), the seams
// (renderTranscript, renderModelPicker, composer slot, renderApproval
// details, renderMessage, empty slot, renderMessagePart) and the controller
// ownership lifecycle.

import { expect, open, test, type LayoutTreeNode } from "nsh/test";
import { attachmentThumbnailSource } from "./view";

const VIEWPORT = { width: 960, height: 1400, platform: "macos" as const };

const statusOf = (app: Awaited<ReturnType<typeof open>>, id: string): string =>
  app.texts(`id:${id}-status`).join("") || "";

test("AIChatView: header slot, empty state, send and a streamed reply with a visible status live region", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);
  expect(app.shows("id:chat-header-slot")).toBe(true);
  expect(app.shows("text:Header slot")).toBe(true);
  expect(app.shows("id:chat-empty")).toBe(true);
  expect(app.shows("text:No messages yet")).toBe(true);
  // The status region is a visible small line with real words: idle + 0 messages.
  expect(statusOf(app, "chat")).toBe("Ready · 0 messages");
  const idleStatus = app.viewStyle("id:chat-status");
  expect(idleStatus?.effectiveOpacity).toBe(1);
  expect(app.layout("id:chat-status")?.height ?? 0).toBeGreaterThan(0);
  // One transcript landmark only: the wrapper carries no landmark role and the
  // List owns role=region with the transcript label.
  expect(app.accessibility("id:chat")?.role ?? null).toBe(null);
  expect(app.accessibility("id:chat-list")?.role).toBe("region");

  // The composer is bound to the controller draft.
  await app.type("id:chat-composer-input", "Hello view");
  expect(app.value("id:chat-composer-input")).toBe("Hello view");
  expect(app.shows("id:chat-message-m1")).toBe(false);
  expect(app.shows("id:chat-composer >> label:Send")).toBe(true);

  await app.press("id:chat-composer >> label:Send");
  await app.waitUntil(() => app.shows("id:chat-message-m1"));
  expect(app.shows("text:Hello view")).toBe(true);
  expect(app.shows("id:chat-message-m2")).toBe(true);
  expect(app.shows("text:Responding…")).toBe(true);
  // Streaming status words and the count update the live region.
  expect(statusOf(app, "chat")).toBe("Responding · 2 messages");
  // While streaming the composer shows Stop; a new submit is refused.
  expect(app.shows("id:chat-composer >> label:Stop")).toBe(true);

  await app.press("id:emit-chunk");
  await app.waitFor("text:streamed");
  await app.wait(60);
  expect(app.shows("text:streamed")).toBe(true);
  await app.press("id:settle");
  await app.waitUntil(() => !app.shows("text:Responding…"));
  expect(app.shows("text:streamed")).toBe(true);
  expect(app.shows("id:chat-status")).toBe(true);
  // The status region reports idle after the settle, with the final count.
  expect(statusOf(app, "chat")).toBe("Ready · 2 messages");
  // The region is a real polite live region.
  const status = app.accessibility("id:chat-status");
  expect(status?.role).toBe("status");
  expect(status?.name).toBe("Ready · 2 messages");
});

test("AIChatView: stop, error + retry, status words and the custom renderMessagePart", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);

  await app.type("id:chat-composer-input", "Hello");
  await app.press("id:chat-composer >> label:Send");
  await app.waitUntil(() => app.shows("id:chat-message-m2"));
  await app.press("id:emit-notice");
  await app.waitUntil(() => app.shows("id:custom-notice-n2"));
  expect(app.shows("text:notice: Heads up (assistant)")).toBe(true);
  expect(app.shows("text:Heads up")).toBe(false);
  // The default notice Alert is replaced by the render prop (testID differs).
  expect(app.shows("id:chat-notice-n1")).toBe(false);
  // A streamed chunk keeps the assistant turn so Stop leaves a stopped message.
  await app.press("id:emit-chunk");
  await app.waitFor("text:streamed");
  await app.wait(60);
  expect(app.shows("text:streamed")).toBe(true);

  await app.press("id:chat-composer >> label:Stop");
  await app.waitUntil(() => !app.shows("text:Responding…"));
  expect(app.shows("text:Stopped")).toBe(true);
  expect(statusOf(app, "chat")).toBe("Ready · 2 messages");

  // A failed turn shows the error banner with Retry and Dismiss, and the live
  // region reports the error status.
  await app.type("id:chat-composer-input", "Hello again");
  await app.press("id:chat-composer >> label:Send");
  await app.waitUntil(() => app.shows("id:chat-message-m4"));
  await app.press("id:fail");
  await app.waitUntil(() => app.shows("id:chat-error"));
  expect(app.shows("text:The response failed")).toBe(true);
  expect(app.shows("text:Boom")).toBe(true);
  expect(app.shows("id:chat-error-retry")).toBe(true);
  expect(statusOf(app, "chat")).toBe("Error · 3 messages");

  await app.press("id:chat-error-retry");
  await app.waitUntil(() => !app.shows("id:chat-error"));
  expect(app.shows("id:chat-error")).toBe(false);
  // Retry asked the transport again; the transcript did not duplicate the user turn.
  expect(app.shows("text:Hello again")).toBe(true);
  expect(statusOf(app, "chat")).toBe("Responding · 4 messages");

  await app.press("id:chat-composer >> label:Stop");
  await app.waitUntil(() => !app.shows("id:chat-composer >> label:Stop"));
  expect(statusOf(app, "chat")).toBe("Ready · 3 messages");
});

test("AIChatView: model switch, capability-gated lean view, tool running -> done in place and approval details via renderApproval", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);

  // Models appear from the controller's model list and update it.
  expect(app.shows("id:chat-composer-model")).toBe(true);
  await app.press("id:chat-composer-model");
  await app.waitUntil(() => app.shows("id:chat-composer-model-model-nova-fast"));
  await app.press("id:chat-composer-model-model-nova-fast");
  await app.waitUntil(() => !app.shows("id:chat-composer-model-model-nova-fast"));
  expect(app.shows("text:Nova Fast")).toBe(true);

  // The lean controller has no capabilities: the custom empty slot renders, no model picker.
  expect(app.shows("id:lean-chat")).toBe(true);
  expect(app.shows("id:lean-empty-slot")).toBe(true);
  expect(app.shows("text:Custom empty slot")).toBe(true);
  expect(app.shows("id:lean-chat-composer-model")).toBe(false);

  // Send, emit a tool and ask approval with protocol details.
  await app.type("id:chat-composer-input", "write it");
  await app.press("id:chat-composer >> label:Send");
  await app.waitUntil(() => app.shows("id:chat-message-m1"));
  await app.press("id:emit-tool");
  await app.waitUntil(() => app.shows("id:chat-tool-call-1"));
  expect(app.shows("text:Running")).toBe(true);
  // Running -> done updates the SAME row in place (no remount: the same tool
  // testID stays, the status word becomes Done and the output appears).
  const before = app.workCounts();
  await app.press("id:finish-tool");
  await app.waitUntil(() => app.shows("text:Done"));
  const after = app.workCounts();
  expect(app.shows("id:chat-tool-call-1")).toBe(true);
  expect(app.shows("text:Running")).toBe(false);
  expect(after.mountItems - before.mountItems).toBeLessThan(120);
  expect(app.shows("id:chat-tool-call-1")).toBe(true);

  await app.press("id:ask-approval");
  await app.waitUntil(() => app.shows("id:custom-approval-a2"));
  // The host approval card receives the controller's protocol `details`.
  expect(app.texts("id:custom-approval-deadline-a2").join("")).toBe("deadline: 2026-12-24T12:00:00Z");
  expect(app.texts("id:custom-approval-status-a2").join("")).toBe("status: pending");
  expect(statusOf(app, "chat")).toBe("Waiting for approval · 2 messages");
  await app.press("id:custom-approval-deny-a2");
  await app.waitUntil(() => app.texts("id:custom-approval-status-a2").join("") === "status: denied");
  expect(app.texts("id:custom-approval-status-a2").join("")).toBe("status: denied");
  expect(statusOf(app, "chat")).toBe("Responding · 2 messages");
  await app.press("id:settle");
  await app.waitUntil(() => statusOf(app, "chat") === "Ready · 2 messages");
});

test("AIChatView with options owns its controller and releases it on unmount", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);
  // The view created its own controller: empty state, composer, send works.
  expect(app.shows("id:owned-chat-empty")).toBe(true);
  await app.type("id:owned-chat-composer-input", "owned hello");
  await app.press("id:owned-chat-composer >> label:Send");
  await app.waitUntil(() => app.shows("id:owned-chat-message-m1"));
  expect(app.shows("text:owned hello")).toBe(true);
  expect(app.texts("id:owned-cancel").join("")).toBe("owned cancel: no");
  // Unmount the owned view: the effect cleanup calls release(), which aborts
  // the active run and calls transport.cancel.
  await app.press("id:toggle-owned");
  await app.waitUntil(() => app.texts("id:owned-cancel").join("") === "owned cancel: cancelled");
  expect(app.shows("id:owned-chat")).toBe(false);
  // Remount: a fresh owned controller starts empty and is usable again.
  await app.press("id:toggle-owned");
  await app.waitUntil(() => app.shows("id:owned-chat-empty"));
  await app.type("id:owned-chat-composer-input", "again");
  await app.press("id:owned-chat-composer >> label:Send");
  await app.waitUntil(() => app.shows("id:owned-chat-message-m1"));
  expect(app.shows("text:again")).toBe(true);
});

test("AIChatView: windowed list, anchor follows viewable messages, load-earlier + skeleton + loadMoreAtStart", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);
  // The paged view starts empty; the header load-earlier button is there only
  // once history is loaded. Load the newest page through the controller.
  expect(app.shows("id:paged-chat-empty")).toBe(true);
  await app.press("id:load-paged");
  await app.waitUntil(() => app.shows("id:paged-chat-list"));
  await app.waitUntil(() => app.shows("id:paged-chat-load-earlier"));
  expect(app.shows("id:paged-chat-message-h59")).toBe(true);

  // A long enough history is virtualized: within the 10-message first page
  // every row fits, so load another page to overflow the 170 pt viewport and
  // prove only visible + overscan rows are mounted.
  await app.press("id:paged-chat-load-earlier");
  await app.waitUntil(() => statusOf(app, "paged-chat") === "Ready · 20 messages");
  await app.wait(120);
  expect(app.count("id:paged-chat-message-h59")).toBe(1);
  // The newest message stays reachable; older offscreen rows are not mounted.
  expect(app.shows("id:paged-chat-message-h40")).toBe(false);

  // Anchor: the list reports its lowest-index viewable message; after the
  // initial load the viewport sits at the newest edge, so the anchor is null.
  expect(app.texts("id:anchor-calls").join("")).toContain("null");

  // Scroll up: more rows become viewable and the anchor follows the
  // lowest-index viewable message (not null anymore).
  await app.scroll("id:paged-chat-list", -1000);
  await app.wait(120);
  const anchors = app.texts("id:anchor-calls").join("");
  expect(anchors.includes("h")).toBe(true);

  // Scroll toward the start: `onLoadMoreAtStart` calls ensureLoaded("older").
  const ensureBefore = app.texts("id:ensure-calls").join("");
  await app.scroll("id:paged-chat-list", -100000);
  await app.wait(200);
  const ensureAfter = app.texts("id:ensure-calls").join("");
  expect(ensureAfter).not.toBe(ensureBefore);
  expect(ensureAfter).toContain("older");

  // The load-earlier control sits at the start edge of the list (in the
  // header, scrolling with the content) and loads older history: with a held
  // page, the static skeleton mounts while loading.
  await app.press("id:paged-chat-load-earlier");
  await app.wait(80);
  // The page resolves immediately unless held; drive the held path explicitly.
  await app.press("id:hold-pages");
  await app.press("id:paged-chat-load-earlier");
  await app.wait(80);
  expect(app.shows("id:paged-chat-loading-older")).toBe(true);
  await app.press("id:release-page");
  await app.waitUntil(() => !app.shows("id:paged-chat-loading-older"));
});

test("AIChatView: renderTranscript, renderModelPicker, composer slot, renderMessage and empty slot seams", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);

  // renderTranscript replaces the default List: the host's custom transcript
  // renders the view's message renderers through `api.renderMessage`.
  expect(app.shows("id:custom-transcript")).toBe(true);
  expect(app.texts("id:custom-transcript-count").join("")).toBe("custom rows: 2");
  expect(app.shows("id:custom-slot-c1")).toBe(true);
  expect(app.shows("id:custom-slot-c2")).toBe(true);
  expect(app.shows("text:Custom row one")).toBe(true);
  expect(app.shows("text:Custom row two")).toBe(true);
  // The default list is absent in that view.
  expect(app.shows("id:custom-transcript-chat-list")).toBe(false);
  // The host can anchor through the api (records on the controller).
  await app.press("id:custom-transcript-anchor");

  // renderModelPicker receives models/model/setModel and switches the model;
  // the model `data` (provider facts) is available to the host picker.
  expect(app.texts("id:picker-models").join("")).toBe("picker models: nova-pro,nova-fast");
  expect(app.texts("id:picker-picked").join("")).toBe("picker picked: none / nova-pro");
  await app.press("id:picker-choose-nova-fast");
  await app.waitUntil(() => app.texts("id:picker-picked").join("") === "picker picked: test-lab-fast / nova-fast");
  expect(app.texts("id:picker-picked").join("")).toBe("picker picked: test-lab-fast / nova-fast");

  // slots.composer replaces the default composer while the controller's draft,
  // submit and stop still work through useAIChat().
  expect(app.shows("id:composer-slot-chat-composer-input")).toBe(false);
  expect(app.shows("id:slot-composer")).toBe(true);
  expect(app.texts("id:slot-draft").join("")).toBe("slot draft: ");
  await app.press("id:slot-prefill");
  await app.waitUntil(() => app.texts("id:slot-draft").join("") === "slot draft: from slot");
  expect(app.enabled("id:slot-send")).toBe(true);
  await app.press("id:slot-send");
  await app.waitUntil(() => app.texts("id:composer-emits").join("") === "composer emits: 1");
  await app.waitUntil(() => app.texts("id:composer-slot-chat-status").join("").includes("2 messages"));
  await app.press("id:slot-stop");
  await app.waitUntil(() => app.texts("id:composer-slot-chat-status").join("").startsWith("Ready"));
  expect(app.texts("id:composer-slot-chat-status").join("")).toBe("Ready · 2 messages");

  // renderMessage replaces the whole row while keeping the list virtualization.
  expect(app.shows("id:override-message-r1")).toBe(true);
  expect(app.shows("text:override: r1")).toBe(true);
  expect(app.shows("text:Override body")).toBe(false);
});

test("AIChatView: AIChatProvider supplies the controller to useAIChat readers without AIChatView", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);
  expect(app.texts("id:provider-draft").join("")).toBe("provider draft: ");
  expect(app.texts("id:provider-messages").join("")).toBe("provider messages: 0");
  await app.press("id:provider-prefill");
  await app.waitUntil(() => app.texts("id:provider-draft").join("") === "provider draft: provider text");
  await app.press("id:provider-send");
  await app.waitUntil(() => app.texts("id:provider-messages").join("") === "provider messages: 2");
});

test("AIChatView: a failed tool renders the error and the tool stays a live row", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);
  await app.type("id:chat-composer-input", "fail the tool");
  await app.press("id:chat-composer >> label:Send");
  await app.waitUntil(() => app.shows("id:chat-message-m1"));
  await app.press("id:emit-tool");
  await app.waitUntil(() => app.shows("id:chat-tool-call-1"));
  // Open the running tool to see its input; a running tool defaults open.
  expect(app.shows("text:theme.json")).toBe(true);
  expect(app.shows("text:Running")).toBe(true);
  await app.press("id:fail-tool");
  await app.waitUntil(() => app.shows("text:Failed"));
  // The error body renders as the Failed output block and the title stays live.
  expect(app.shows("text:Failed")).toBe(true);
  expect(app.shows("text:denied path")).toBe(true);
  expect(app.shows("id:chat-tool-call-1")).toBe(true);
  expect(app.shows("text:Running")).toBe(false);
});

test("AIChatView: jump-to-latest appears after scrolling up and returns to the end", async () => {
  const app = await open("./view.fixture.tsx", VIEWPORT);
  await app.press("id:load-paged");
  await app.waitUntil(() => app.shows("id:paged-chat-list"));
  await app.press("id:paged-chat-load-earlier");
  await app.waitUntil(() => statusOf(app, "paged-chat") === "Ready · 20 messages");
  expect(app.shows("id:paged-chat-jump-latest")).toBe(false);
  // Scroll up: the reader leaves the bottom, so the jump control appears.
  await app.scroll("id:paged-chat-list", -300);
  await app.waitUntil(() => app.shows("id:paged-chat-jump-latest"));
  expect(app.shows("id:paged-chat-jump-latest")).toBe(true);
  // The jump control calls scrollToEnd; the list returns to the newest row.
  await app.press("id:paged-chat-jump-latest");
  await app.waitUntil(() => !app.shows("id:paged-chat-jump-latest"));
  expect(app.shows("id:paged-chat-jump-latest")).toBe(false);
  expect(app.shows("id:paged-chat-message-h59")).toBe(true);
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

/** The AttachmentMedia square is the card root's first child (media, content,
 *  actions in order); scoping to it keeps the remove icon's Canvas out. */
function cardMedia(app: Awaited<ReturnType<typeof open>>, id: string): LayoutTreeNode {
  const card = findNode(app.layoutTree(), `attachments-chat-attachment-${id}`);
  expect(card).not.toBeNull();
  const media = card!.children[0];
  expect(media).not.toBeNull();
  return media;
}

test("attachmentThumbnailSource: thumbnailUri first, image uri fallback, spinner wins, icon otherwise", () => {
  // Uploading and processing win over every URI: the kit spinner shows.
  expect(attachmentThumbnailSource({ id: "u", name: "u.png", thumbnailUri: "data:image/png;base64,AA", status: "uploading" })).toEqual({ kind: "spinner" });
  expect(attachmentThumbnailSource({ id: "p", name: "p.png", uri: "data:image/png;base64,AA", mimeType: "image/png", status: "processing" })).toEqual({ kind: "spinner" });
  // A host thumbnail wins over the full URI regardless of the mime type.
  expect(attachmentThumbnailSource({ id: "t", name: "doc.pdf", thumbnailUri: "asset:/thumb.png", uri: "asset:/doc.pdf", mimeType: "application/pdf" })).toEqual({ kind: "thumb", src: "asset:/thumb.png" });
  // No thumbnail: an image-mime URI is the preview; whitespace-only URIs are ignored.
  expect(attachmentThumbnailSource({ id: "i", name: "scan.png", uri: "  asset:/scan.png  ", mimeType: " image/png " })).toEqual({ kind: "thumb", src: "asset:/scan.png" });
  expect(attachmentThumbnailSource({ id: "I", name: "scan.png", uri: "https://example.test/scan.png", mimeType: "IMAGE/JPEG" })).toEqual({ kind: "thumb", src: "https://example.test/scan.png" });
  expect(attachmentThumbnailSource({ id: "w", name: "w.png", thumbnailUri: "   ", uri: "asset:/w.png", mimeType: "image/png" })).toEqual({ kind: "thumb", src: "asset:/w.png" });
  // Non-image or untyped URIs never become an Image; no URI keeps the icon.
  expect(attachmentThumbnailSource({ id: "d", name: "notes.md", uri: "asset:/notes.md", mimeType: "text/markdown" })).toEqual({ kind: "icon" });
  expect(attachmentThumbnailSource({ id: "m", name: "unknown.bin", uri: "asset:/unknown.bin" })).toEqual({ kind: "icon" });
  expect(attachmentThumbnailSource({ id: "n", name: "plain.txt" })).toEqual({ kind: "icon" });
});

test("AIChatView: attachment card shows host thumbnails, keeps the uploading spinner and falls back to the icon on image error", async () => {
  const app = await open("./attachments.fixture.tsx", { width: 640, height: 520, platform: "macos" });

  // Thumbnails: host thumbnailUri, and an image uri when no thumbnail is given.
  expect(app.shows("id:attachments-chat-attachment-photo-thumb")).toBe(true);
  expect(app.shows("id:attachments-chat-attachment-scan-thumb")).toBe(true);
  const tree = app.layoutTree();
  const photoThumb = findNode(tree, "attachments-chat-attachment-photo-thumb");
  expect(photoThumb?.type).toBe("image");
  expect(photoThumb?.frame.width).toBe(28);
  expect(photoThumb?.frame.height).toBe(28);
  const scanThumb = findNode(tree, "attachments-chat-attachment-scan-thumb");
  expect(scanThumb?.type).toBe("image");
  expect(scanThumb?.frame.width).toBe(28);

  // No usable URI: the type icon, no thumb node, the icon's Canvas present.
  expect(app.shows("id:attachments-chat-attachment-doc-thumb")).toBe(false);
  expect(findNode(cardMedia(app, "doc").children, "attachments-chat-attachment-doc-thumb")).toBeNull();
  expect(hasCanvas(cardMedia(app, "doc").children)).toBe(true);

  // Uploading and processing win over a thumbnailUri: no thumb node, no icon.
  expect(app.shows("id:attachments-chat-attachment-upload-thumb")).toBe(false);
  expect(app.shows("id:attachments-chat-attachment-processing-thumb")).toBe(false);
  const uploadMedia = cardMedia(app, "upload");
  expect(findNode(uploadMedia.children, "attachments-chat-attachment-upload-thumb")).toBeNull();
  expect(hasCanvas(uploadMedia.children)).toBe(false);
  expect(uploadMedia.children.length).toBeGreaterThan(0);
  const processingMedia = cardMedia(app, "processing");
  expect(findNode(processingMedia.children, "attachments-chat-attachment-processing-thumb")).toBeNull();
  expect(hasCanvas(processingMedia.children)).toBe(false);

  // Image load error: every thumbnail card falls back to the type icon (no
  // broken image box), while the uploading spinner still wins.
  await app.failImages("data:image/*");
  await app.waitUntil(() => !app.shows("id:attachments-chat-attachment-photo-thumb"));
  expect(app.shows("id:attachments-chat-attachment-photo-thumb")).toBe(false);
  expect(app.shows("id:attachments-chat-attachment-scan-thumb")).toBe(false);
  expect(app.shows("id:attachments-chat-attachment-doc-thumb")).toBe(false);
  expect(hasCanvas(cardMedia(app, "photo").children)).toBe(true);
  expect(hasCanvas(cardMedia(app, "scan").children)).toBe(true);
  expect(hasCanvas(cardMedia(app, "upload").children)).toBe(false);
  expect(hasCanvas(cardMedia(app, "processing").children)).toBe(false);
});
