// The default attachment card fixture: one user message carrying attachment
// parts that cover the thumbnail decisions — a host `thumbnailUri`, an image
// `uri` with no thumbnail, a non-image document (icon), an uploading and a
// processing attachment (spinner wins). Data URIs keep the headless test
// offline; no bytes live in the controller. A test fixture, not an export.

import { mount, View, token } from "nsh";
import { AIChatView } from "./view";
import type { AIChatAttachment, AIChatMessage } from "./controller";
import { createAIChat } from "./controller";

const THUMB_A =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiI+PHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjE2IiBmaWxsPSJyZ2IoMTIwLDE2MCwxNDQpIi8+PC9zdmc+";
const THUMB_B =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiI+PHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjE2IiBmaWxsPSJyZ2IoMTc2LDE1MCwxMTApIi8+PC9zdmc+";
const THUMB_C =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiI+PHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjE2IiBmaWxsPSJyZ2IoMTIwLDEzMCwxNzApIi8+PC9zdmc+";

const attachments: AIChatAttachment[] = [
  { id: "photo", name: "photo.png", thumbnailUri: THUMB_A, mimeType: "image/png" },
  { id: "scan", name: "scan.png", uri: THUMB_B, mimeType: "image/png" },
  { id: "doc", name: "notes.md", icon: "file-text", uri: "asset:/notes.md", mimeType: "text/markdown" },
  { id: "upload", name: "upload.png", thumbnailUri: THUMB_C, status: "uploading" },
  { id: "processing", name: "processing.png", thumbnailUri: THUMB_A, status: "processing" },
];

const message: AIChatMessage = {
  id: "a1",
  role: "user",
  status: "done",
  createdAt: 1,
  parts: attachments.map((attachment, index) => ({ kind: "attachment" as const, id: `p${index}`, attachment })),
};

const chat = createAIChat({
  transport: {
    capabilities: { attachments: true },
    send(_request, run) {
      run.emit({ type: "text-delta", delta: "ok" });
      return Promise.resolve();
    },
  },
  initialMessages: [message],
});

function Harness() {
  return (
    <View style={{ width: 520, height: 460, padding: 10, backgroundColor: token("background") }}>
      <AIChatView testID="attachments-chat" controller={chat} />
    </View>
  );
}

mount(Harness);
