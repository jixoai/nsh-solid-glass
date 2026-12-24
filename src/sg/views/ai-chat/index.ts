// The public entry of the AI Chat View module: the headless controller/runtime
// (`createAIChat` + types), the context-reading primitives (`AIChatProvider` /
// `useAIChat`), the slot view with defaults (`AIChatView`), the second
// command/result view over the same controller (`AIChatCommandView`), plus the
// prop-driven English label defaults and the label resolver. Consumers import
// these from the Solid Glass barrel (`src/sg/index.ts`).

export { AIChatProvider, AIChatView, useAIChat } from "./view";
export { AIChatCommandView, aiChatCommandSlice } from "./command-view";
export { DEFAULT_AI_CHAT_LABELS, createAIChat, resolveAIChatLabels } from "./controller";
export type {
  AIChatApprovalPart,
  AIChatApprovalRequest,
  AIChatApprovalStatus,
  AIChatAttachment,
  AIChatAttachmentPart,
  AIChatCacheStats,
  AIChatCapabilities,
  AIChatCoalesceOptions,
  AIChatController,
  AIChatDataPart,
  AIChatError,
  AIChatEvent,
  AIChatLabels,
  AIChatMessage,
  AIChatMessagePage,
  AIChatMessagePart,
  AIChatMessageStatus,
  AIChatModel,
  AIChatNoticePart,
  AIChatNoticeTone,
  AIChatOptions,
  AIChatPageRequest,
  AIChatReasoningPart,
  AIChatRequest,
  AIChatRole,
  AIChatRun,
  AIChatStatus,
  AIChatTelemetryEvent,
  AIChatTextPart,
  AIChatToolPart,
  AIChatToolStatus,
  AIChatTransport,
} from "./controller";
export type {
  AIChatModelPickerApi,
  AIChatRenderers,
  AIChatTranscriptApi,
  AIChatViewProps,
  AIChatViewSlots,
} from "./view";
export type {
  AIChatCommandRenderers,
  AIChatCommandViewProps,
  AIChatCommandViewSlots,
} from "./command-view";
