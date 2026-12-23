// The headless AI Chat controller (runtime): state, actions, transport,
// capability gates and bounded memory for an AI chat, with no rendering and no
// i18n import.
//
// State lives in nsh signals; a view reads it reactively and calls the action
// API. The host injects a transport (`send` streaming one turn, optional
// `cancel`, optional page/around/part loaders, optional capability claims);
// the controller owns the UX invariants every chat repeats:
//
// - optimistic user message, streamed assistant parts, finalize on settle;
// - stop/abort (the transport's AbortSignal aborts and `cancel` runs);
// - error + retry without duplicating the user turn;
// - tool lifecycle (running → done/error/denied) through the parts model;
// - default-deny approvals (pending until approve/deny; stop/error/finish deny);
// - attachments queue, capability-gated (no capability → no state/actions);
// - capability-driven richness instead of `showX` switches: `tools`,
//   `approvals` (only with tools), `attachments`, `models` (inferred from the
//   model list); options override transport claims.
//
// Messages are a parts array (text, reasoning, tool, approval, data, notice,
// attachment), so tool steps, approvals and generative data stay in order with
// the text around them and custom renderers dispatch on `part.kind`.
//
// Memory & infinite context (design invariants):
// - the controller never holds the whole transcript: a bounded window of
//   retained messages (maxMessages and maxChars) backs `messages()`;
// - pages are loaded on demand via `transport.loadPage` + `ensureLoaded`
//   (`"older"`, `"newer"`, `{ aroundId }`), with `hasOlder`/`hasNewer`; evicted
//   pages are dropped from memory and re-fetched from their edge cursor;
// - a streaming assistant message is held separately (`streamingSignal`) until
//   finalize, then becomes cache-eligible; ids can be reconciled with the
//   server through the `adopt-id` event (idempotent, deduped by id);
// - `send` carries the user message plus bounded recent context and an older
//   context cursor handle — never the full transcript;
// - text/reasoning/tool output are capped (`maxPartChars`) with truncation
//   markers and lazy `ref` handles (`loadPart` caches by a bounded LRU);
//   attachments carry asset/uri/thumbnail metadata, never inline bytes;
// - streaming deltas are coalesced through an injectable scheduler (default
//   16 ms), with a bounded pending buffer (`maxPendingChars`);
// - telemetry events live in a bounded ring (`maxEvents`); `cacheStats()`
//   reports the retained footprint; `clearCache({ keep })` and `release()`
//   drop caches and cancel timers/streams (call `release()` on unmount).
//
// Copy is prop-driven with English defaults (`labels`); no i18n module is
// imported. All ids and timestamps are deterministic given a fake transport,
// an injected `now` and an injected coalescing scheduler.

import { computed, signal, type Accessor } from "nsh";
import type { IconName } from "../../Icon";

// ---------------------------------------------------------------------------
// Models, attachments and messages
// ---------------------------------------------------------------------------

/** A model offered by the model picker (when `capabilities.models` is on). */
export interface AIChatModel {
  id: string;
  title: string;
  detail?: string;
  icon?: IconName;
  /** Opaque host data carried beside the model (provider facts, session vs
   *  default, reset handles). Kept by reference, never serialized or copied;
   *  keep it small (static model-list metadata, not transcript state). */
  data?: unknown;
}

/** A file attached to a prompt or message: metadata and lazy handles only,
 *  never inline bytes. */
export interface AIChatAttachment {
  id: string;
  name: string;
  detail?: string;
  icon?: IconName;
  /** The host asset store's id (lazy fetch through the host). */
  assetId?: string;
  /** A lazy URI (asset:, https: or a host URI) the view loads on demand. */
  uri?: string;
  /** A small preview URI when the host can provide one. */
  thumbnailUri?: string;
  mimeType?: string;
  sizeBytes?: number;
  /** Upload state when the host reports one; defaults to done. */
  status?: "uploading" | "processing";
}

export type AIChatRole = "user" | "assistant" | "system";

export type AIChatToolStatus = "running" | "done" | "error" | "denied";
export type AIChatApprovalStatus = "pending" | "approved" | "denied";
export type AIChatNoticeTone = "info" | "warning" | "error" | "success";

export interface AIChatTextPart {
  kind: "text";
  id: string;
  text: string;
  /** The text was capped to `maxPartChars`; the full text is at `ref`. */
  truncated?: boolean;
  /** A lazy handle for `loadPart(ref)`. */
  ref?: string;
}

export interface AIChatReasoningPart {
  kind: "reasoning";
  id: string;
  text: string;
  truncated?: boolean;
  ref?: string;
}

export interface AIChatToolPart {
  kind: "tool";
  id: string;
  toolName: string;
  label: string;
  status: AIChatToolStatus;
  input?: string;
  output?: string;
  error?: string;
  patch?: string;
  truncated?: boolean;
  /** `loadPart(ref)` handles for capped fields (`<id>:output`, `:error`, `:input`, `:patch`, `:label`, `:name`). */
  refs?: { output?: string; error?: string; input?: string; patch?: string; label?: string; name?: string };
}

export interface AIChatApprovalPart {
  kind: "approval";
  id: string;
  toolCallId?: string;
  toolName: string;
  title: string;
  description?: string;
  status: AIChatApprovalStatus;
  /** Opaque host protocol fields from `AIChatApprovalRequest.details`
   *  (deadline, questions, receipts) passed through to `renderApproval` by
   *  reference: not serialized, counted or truncated; keep it small and use a
   *  `data` part/`ref` for heavy payloads. */
  details?: unknown;
  /** `title`/`description` were capped to `maxPartChars`; see `refs`. */
  truncated?: boolean;
  refs?: { title?: string; description?: string };
}

export interface AIChatDataPart {
  kind: "data";
  id: string;
  dataType: string;
  /** Absent when the serialized payload exceeded `maxPartChars` (see `ref`). */
  payload?: unknown;
  /** The serialized payload was capped; the full text is at `ref`. */
  truncated?: boolean;
  ref?: string;
}

export interface AIChatNoticePart {
  kind: "notice";
  id: string;
  tone: AIChatNoticeTone;
  text: string;
  truncated?: boolean;
  ref?: string;
}

export interface AIChatAttachmentPart {
  kind: "attachment";
  id: string;
  attachment: AIChatAttachment;
}

/** A message part: a discriminated union by `kind`. `id` is the part's
 *  identity within its message; host pages should give parts unique ids
 *  (message ids are unique too — the controller mints its own `mN` ids for
 *  turns it creates). The view tolerates colliding part ids across messages
 *  and kinds by keying each part row on `kind` + `id` and dispatching on the
 *  current part's `kind`. */
export type AIChatMessagePart =
  | AIChatTextPart
  | AIChatReasoningPart
  | AIChatToolPart
  | AIChatApprovalPart
  | AIChatDataPart
  | AIChatNoticePart
  | AIChatAttachmentPart;

export type AIChatMessageStatus = "streaming" | "done" | "stopped" | "error";

/** One transcript message. `id` must be unique across the window: the List
 *  keys rows by it, and `setAnchor`/`loadAround` address messages by it. The
 *  controller enforces this for its own optimistic/assistant ids (`m1`, `m2`,
 *  ...); host-supplied history pages and `initialMessages` should likewise
 *  use unique message ids and unique part ids (the view still tolerates
 *  colliding part ids by keying parts on `kind` + `id` and switching branch
 *  on the current part's kind). */
export interface AIChatMessage {
  id: string;
  role: AIChatRole;
  parts: AIChatMessagePart[];
  status?: AIChatMessageStatus;
  createdAt: number;
  /** Parts were dropped or truncated to keep the streaming/retained budgets. */
  truncated?: boolean;
  /** How many parts the streaming budget dropped (oldest first). */
  droppedParts?: number;
}

// ---------------------------------------------------------------------------
// Transport, pages and capabilities
// ---------------------------------------------------------------------------

/** One page of history; pages are ordered oldest → newest. `nextCursor` loads
 *  the next newer page, `prevCursor` the previous older page. */
export interface AIChatMessagePage {
  items: AIChatMessage[];
  nextCursor?: string;
  prevCursor?: string;
}

export interface AIChatPageRequest {
  /** The cursor returned by a page edge; absent loads the newest page. */
  cursor?: string;
  direction: "older" | "newer";
  limit: number;
}

/** What the controller hands the transport for one turn: the user message,
 *  bounded recent context and an older-history cursor — never the whole
 *  transcript. */
export interface AIChatRequest {
  /** The turn number, increasing per run (1, 2, ...). */
  turn: number;
  /** The new user message (with its text and attachment parts). */
  message: AIChatMessage;
  /** The most recent `maxContextMessages` messages before `message`. */
  context: AIChatMessage[];
  /** The cursor of the oldest retained page (a handle to older history). */
  contextCursor?: string;
  model: string;
  /** The attachments sent with this turn (empty unless `attachments` is on). */
  attachments: AIChatAttachment[];
}

/** A decision a tool call asks the user for; the promise is default-deny. */
export interface AIChatApprovalRequest {
  toolCallId?: string;
  toolName: string;
  title: string;
  description?: string;
  /** Opaque host protocol fields (deadline, questions, receipts), copied onto
   *  the approval part's `details` for `renderApproval`. */
  details?: unknown;
}

export type AIChatEvent =
  | { type: "text-delta"; delta: string }
  | { type: "reasoning-delta"; delta: string }
  | { type: "tool-start"; id?: string; toolName: string; label?: string; input?: string }
  | { type: "tool-end"; id: string; status?: "done" | "error" | "denied"; output?: string; error?: string; patch?: string }
  | { type: "data"; id?: string; dataType: string; payload?: unknown }
  | { type: "notice"; tone?: AIChatNoticeTone; text: string }
  /** Reconciles an optimistic message id with the server's id (idempotent,
   *  deduped by id). */
  | { type: "adopt-id"; messageId: string; serverId: string };

/** The live run handed to `transport.send`. */
export interface AIChatRun {
  /** Aborted when the user stops the turn or the run is superseded. */
  signal: AbortSignal;
  /** Emits a streaming event; ignored once the run is no longer active. */
  emit(event: AIChatEvent): void;
  /** Asks the user; resolves false when approvals are off, stopped or failed. */
  requestApproval(call: AIChatApprovalRequest): Promise<boolean>;
}

export interface AIChatTransport {
  /** Capability claims from the transport (options override them). */
  capabilities?: Partial<AIChatCapabilities>;
  /** Streams one turn. Resolve ends it; throw fails it (retryable by default). */
  send(request: AIChatRequest, run: AIChatRun): Promise<void>;
  /** Optional explicit cancel beside `run.signal` aborting. */
  cancel?(request: AIChatRequest): void;
  /** Loads one history page on demand. Absent = unbounded in-memory history. */
  loadPage?(request: AIChatPageRequest): Promise<AIChatMessagePage>;
  /** Loads the page containing a message (jump/trimmed-edge reload). */
  loadAround?(messageId: string): Promise<AIChatMessagePage>;
  /** Loads the full text behind a truncated part's `ref`. */
  loadPart?(ref: string): Promise<string>;
}

/** Feature visibility, driven by the transport and options — never `showX`. */
export interface AIChatCapabilities {
  tools: boolean;
  approvals: boolean;
  attachments: boolean;
  models: boolean;
}

// ---------------------------------------------------------------------------
// Labels (prop-driven, English defaults; no i18n import)
// ---------------------------------------------------------------------------

export interface AIChatLabels {
  transcript: string;
  messageInput: string;
  placeholder: string;
  send: string;
  stop: string;
  retry: string;
  dismiss: string;
  jumpToLatest: string;
  loadEarlier: string;
  emptyTitle: string;
  emptyDescription: string;
  assistant: string;
  thinking: string;
  stopped: string;
  errorTitle: string;
  approve: string;
  deny: string;
  approved: string;
  denied: string;
  model: string;
  reasoning: string;
  removeAttachment: (name: string) => string;
  /** Status line words (the polite live region): idle, streaming, awaiting
   *  approval, error, and the message count builder. */
  statusIdle: string;
  statusStreaming: string;
  statusAwaitingApproval: string;
  statusError: string;
  messageCount: (count: number) => string;
  /** The older-history skeleton's accessible name. */
  loadingEarlier: string;
  /** Tool row labels: status words and the input/output heads. */
  toolInput: string;
  toolOutput: string;
  toolRunning: string;
  toolDone: string;
  toolFailed: string;
  toolDenied: string;
}

export const DEFAULT_AI_CHAT_LABELS: AIChatLabels = {
  transcript: "Conversation",
  messageInput: "Message",
  placeholder: "Send a message",
  send: "Send",
  stop: "Stop",
  retry: "Retry",
  dismiss: "Dismiss",
  jumpToLatest: "Jump to latest",
  loadEarlier: "Load earlier messages",
  emptyTitle: "No messages yet",
  emptyDescription: "Ask a question to start the conversation.",
  assistant: "Assistant",
  thinking: "Responding…",
  stopped: "Stopped",
  errorTitle: "The response failed",
  approve: "Approve",
  deny: "Deny",
  approved: "Approved",
  denied: "Denied",
  model: "Model",
  reasoning: "Thought process",
  removeAttachment: (name: string) => `Remove ${name}`,
  statusIdle: "Ready",
  statusStreaming: "Responding",
  statusAwaitingApproval: "Waiting for approval",
  statusError: "Error",
  messageCount: (count: number) => (count === 1 ? "1 message" : `${count} messages`),
  loadingEarlier: "Loading earlier messages…",
  toolInput: "Input",
  toolOutput: "Output",
  toolRunning: "Running",
  toolDone: "Done",
  toolFailed: "Failed",
  toolDenied: "Denied",
};

/** Defaults merged with a partial override; functions are kept as given. */
export function resolveAIChatLabels(labels?: Partial<AIChatLabels>): AIChatLabels {
  return { ...DEFAULT_AI_CHAT_LABELS, ...(labels ?? {}) };
}

// ---------------------------------------------------------------------------
// Telemetry (optional sink; runtime-adjacent, never UI gating)
// ---------------------------------------------------------------------------

export type AIChatTelemetryEvent =
  | { kind: "send"; turn: number; model: string; textLength: number; attachments: number }
  | { kind: "stop"; turn: number }
  | { kind: "retry"; turn: number; previousTurn: number }
  | { kind: "tool"; turn: number; id: string; name: string; status: AIChatToolStatus }
  | { kind: "approval"; turn: number; id: string; toolName: string; approved: boolean }
  | { kind: "error"; turn: number; message: string; retryable: boolean }
  | { kind: "ttft"; turn: number; ms: number };

// ---------------------------------------------------------------------------
// Controller state and options
// ---------------------------------------------------------------------------

export type AIChatStatus = "idle" | "streaming" | "awaiting-approval" | "error";

export interface AIChatError {
  message: string;
  code?: string;
  retryable: boolean;
  turn: number;
}

/** Streaming coalescing: a flush callback scheduler and pending-buffer cap. */
export interface AIChatCoalesceOptions {
  /** Schedules `flush`; default `setTimeout(flush, 16)`. */
  schedule?: (flush: () => void) => unknown;
  /** Cancels the pending schedule; default `clearTimeout`. */
  cancel?: (handle: unknown) => void;
  /** Flushes immediately once the pending buffer reaches this many chars. */
  maxPendingChars?: number;
}

/** Retained footprint, in approximate characters (UTF-16 units). */
export interface AIChatCacheStats {
  messages: number;
  chars: number;
  pages: number;
  streamingChars: number;
  pendingChars: number;
  parts: number;
  partChars: number;
  events: number;
}

export interface AIChatOptions {
  transport: AIChatTransport;
  /** History to start with (oldest first); seeded as one cursorless page. */
  initialMessages?: AIChatMessage[];
  /** When the window starts empty and the transport provides `loadPage`,
   *  `AIChatView` calls `ensureLoaded("older")` once on mount to load the
   *  newest page (the one-request initial history load; an empty server page
   *  is returned once and never retried in a loop). Default true; set false to
   *  keep the window empty until the host drives history loading itself. */
  autoLoadInitialPage?: boolean;
  draft?: string;
  models?: AIChatModel[];
  defaultModel?: string;
  capabilities?: Partial<AIChatCapabilities>;
  labels?: Partial<AIChatLabels>;
  /** Wall clock for createdAt / ttft (injectable for deterministic tests). */
  now?: () => number;
  /** Optional telemetry sink; errors thrown by it are swallowed. */
  events?: (event: AIChatTelemetryEvent) => void;
  /** The bounded retained window: max messages (default 200). */
  maxMessages?: number;
  /** The bounded retained window: max approximate chars (default 200000). */
  maxChars?: number;
  /** Messages sent as `request.context` (default 20). */
  maxContextMessages?: number;
  /** The page size requested from `loadPage` and `loadAround` (default 50). */
  pageSize?: number;
  /** Cap for text/reasoning/tool output/error chars (default 8000). */
  maxPartChars?: number;
  /** Loaded lazy part cache: entries (default 32) and chars (default 64000). */
  maxLoadedParts?: number;
  maxLoadedPartChars?: number;
  /** Telemetry ring size (default 50). */
  maxEvents?: number;
  /** Streaming delta coalescing (default 16 ms timer, 8192 pending chars). */
  coalesce?: AIChatCoalesceOptions;
  /** Max parts on one streaming assistant message (default 64). */
  maxStreamingParts?: number;
  /** Max chars on one streaming assistant message (default 32000). */
  maxStreamingChars?: number;
  /** Max queued attachments (default 16). */
  maxAttachments?: number;
}

export interface AIChatController {
  readonly capabilities: Accessor<AIChatCapabilities>;
  readonly labels: Accessor<AIChatLabels>;
  readonly models: Accessor<AIChatModel[]>;
  readonly model: Accessor<string>;
  readonly status: Accessor<AIChatStatus>;
  /** The retained window plus the active streaming assistant message. */
  readonly messages: Accessor<AIChatMessage[]>;
  readonly draft: Accessor<string>;
  readonly attachments: Accessor<AIChatAttachment[]>;
  readonly pendingApproval: Accessor<AIChatApprovalPart | null>;
  readonly error: Accessor<AIChatError | null>;
  readonly canSubmit: Accessor<boolean>;
  readonly hasOlder: Accessor<boolean>;
  readonly hasNewer: Accessor<boolean>;
  readonly loading: Accessor<"older" | "newer" | "around" | null>;
  /** Whether `AIChatView` may auto-load the newest page once on an empty
   *  window (`AIChatOptions.autoLoadInitialPage`, default true). */
  readonly autoLoadInitialPage: Accessor<boolean>;

  setDraft(text: string): void;
  /** Sends `text` (or the draft) with `attachments` (or the queue). */
  submit(text?: string, attachments?: AIChatAttachment[]): boolean;
  /** Aborts the active run; pending approvals default-deny. */
  stop(): boolean;
  /** Re-runs the last failed turn when the error is retryable. */
  retry(): boolean;
  approveTool(approvalId: string): boolean;
  denyTool(approvalId: string): boolean;
  setModel(id: string): boolean;
  attach(attachment: AIChatAttachment): boolean;
  removeAttachment(id: string): boolean;
  dismissError(): boolean;
  /** Loads older/newer pages, or the page around a message id. */
  ensureLoaded(target: "older" | "newer" | { aroundId: string }): Promise<boolean>;
  /** Sets the viewport anchor used by eviction (null = newest). */
  setAnchor(messageId: string | null): void;
  /** Loads the full text behind a truncated part's `ref` (bounded LRU). */
  loadPart(ref: string): Promise<string | null>;
  /** The retained footprint, for memory tests and host diagnostics. */
  cacheStats(): AIChatCacheStats;
  /** The recent telemetry ring (newest last, bounded by `maxEvents`). */
  recentEvents(): AIChatTelemetryEvent[];
  /** Drops cached pages/parts, keeping the newest `keep` messages (default 0). */
  clearCache(options?: { keep?: number }): void;
  /** Stops active streams, cancels timers and drops every cache (unmount). */
  release(): void;
}

interface RunState {
  turn: number;
  assistantId: string;
  request: AIChatRequest;
  abort: AbortController;
  startedAt: number;
  firstDeltaAt: number | null;
}

interface FailedTurn {
  turn: number;
  assistantId: string;
  request: AIChatRequest;
}

interface ApprovalResolver {
  resolve: (approved: boolean) => void;
  turn: number;
}

interface PageEntry {
  key: string;
  items: AIChatMessage[];
  prevCursor?: string;
  nextCursor?: string;
  /** Id adjacent to a within-page trim: the last dropped older message is
   *  loaded via `loadAround(trimmedOlderId)`; the first dropped newer message
   *  via `loadAround(trimmedNewerId)`. */
  trimmedOlderId?: string;
  trimmedNewerId?: string;
  chars: number;
}

/** Merge transport claims, options overrides and the model-list inference. */
export function resolveAIChatCapabilities(
  transport: AIChatTransport,
  options: Pick<AIChatOptions, "capabilities" | "models">,
): AIChatCapabilities {
  const declared = { ...(transport.capabilities ?? {}), ...(options.capabilities ?? {}) };
  const tools = declared.tools ?? false;
  const models = declared.models ?? (options.models?.length ?? 0) > 0;
  return {
    tools,
    approvals: tools && (declared.approvals ?? false),
    attachments: declared.attachments ?? false,
    models,
  };
}

function errorMessage(reason: unknown): { message: string; code?: string; retryable: boolean } {
  if (reason instanceof Error) {
    const withCode = reason as Error & { code?: string; retryable?: boolean };
    return {
      message: reason.message || "Request failed",
      code: withCode.code,
      retryable: withCode.retryable !== false,
    };
  }
  if (reason && typeof reason === "object") {
    const record = reason as { message?: unknown; code?: unknown; retryable?: unknown };
    return {
      message: typeof record.message === "string" && record.message ? record.message : "Request failed",
      code: typeof record.code === "string" ? record.code : undefined,
      retryable: record.retryable !== false,
    };
  }
  return { message: typeof reason === "string" && reason ? reason : "Request failed", retryable: true };
}

/** Approximate character count of one part (for the memory budget). */
export function partChars(part: AIChatMessagePart): number {
  let chars = 24;
  if (part.kind === "text" || part.kind === "reasoning") chars += part.text.length;
  else if (part.kind === "tool") {
    chars += part.label.length + part.toolName.length;
    chars += (part.input?.length ?? 0) + (part.output?.length ?? 0) + (part.error?.length ?? 0) + (part.patch?.length ?? 0);
  } else if (part.kind === "approval") chars += part.title.length + (part.description?.length ?? 0);
  else if (part.kind === "notice") chars += part.text.length;
  else if (part.kind === "attachment") chars += part.attachment.name.length + (part.attachment.detail?.length ?? 0);
  else if (part.kind === "data") {
    if (part.payload !== undefined) {
      try {
        const serialized = JSON.stringify(part.payload);
        chars += typeof serialized === "string" ? serialized.length : 0;
      } catch {
        chars += 64;
      }
    }
    chars += part.ref?.length ?? 0;
  }
  return chars;
}

/** Approximate character count of one message (for the memory budget). */
export function messageChars(message: AIChatMessage): number {
  let chars = 80;
  for (const part of message.parts) chars += partChars(part);
  return chars;
}

function serializePayload(payload: unknown): string {
  try {
    const serialized = JSON.stringify(payload ?? null);
    return typeof serialized === "string" ? serialized : String(payload);
  } catch {
    return "[unserializable]";
  }
}

function capText(value: string, limit: number, ref: string): { text: string; truncated: boolean; ref?: string } {
  if (value.length <= limit) return { text: value, truncated: false };
  const cut = Math.max(0, limit - 1);
  return { text: `${value.slice(0, cut)}…`, truncated: true, ref };
}

/** Shortens a string field by `take` chars (never below 0) with a marker;
 *  returns the shortened text and whether it changed. */
function shortenField(value: string, take: number): string {
  if (take <= 0 || value.length === 0) return value;
  const next = Math.max(0, value.length - take);
  return next === 0 ? "" : `${value.slice(0, Math.max(0, next - 1))}…`;
}

/** Reduces one part's chars by up to `excess`, marking `truncated` and
 *  recording `ref`s for the shortened fields. Returns null when the part has
 *  no shrinkable content (an attachment, an already-empty part). */
function reducePartChars(part: AIChatMessagePart, excess: number): AIChatMessagePart | null {
  if (excess <= 0) return part;
  if (part.kind === "text" || part.kind === "reasoning") {
    if (part.text.length === 0) return null;
    const ref = part.ref ?? `${part.id}:${part.kind}`;
    const text = shortenField(part.text, excess);
    return { ...part, text, truncated: true, ref };
  }
  if (part.kind === "notice") {
    if (part.text.length === 0) return null;
    const ref = part.ref ?? `${part.id}:notice`;
    const text = shortenField(part.text, excess);
    return { ...part, text, truncated: true, ref };
  }
  if (part.kind === "tool") {
    let left = excess;
    let changed = false;
    const refs = { ...(part.refs ?? {}) };
    const fields: Array<"output" | "error" | "patch" | "input" | "label" | "toolName"> = [
      "output",
      "error",
      "patch",
      "input",
      "label",
      "toolName",
    ];
    const next: AIChatToolPart = { ...part, refs };
    for (const field of fields) {
      if (left <= 0) break;
      const current = next[field];
      if (!current || current.length === 0) continue;
      const shortened = shortenField(current, left);
      const saved = current.length - shortened.length;
      if (saved <= 0) continue;
      if (field === "toolName") {
        next.toolName = shortened;
      } else {
        next[field] = shortened;
        refs[field === "label" ? "label" : field] = part.refs?.[field === "label" ? "label" : field] ?? `${part.id}:${field}`;
      }
      left -= saved;
      changed = true;
    }
    if (!changed) return null;
    return { ...next, truncated: true };
  }
  if (part.kind === "approval") {
    let left = excess;
    let changed = false;
    const refs = { ...(part.refs ?? {}) };
    const next: AIChatApprovalPart = { ...part, refs };
    if (next.description && next.description.length > 0) {
      const shortened = shortenField(next.description, left);
      left -= next.description.length - shortened.length;
      next.description = shortened;
      refs.description = part.refs?.description ?? `${part.id}:description`;
      changed = true;
    }
    if (left > 0 && next.title.length > 1) {
      // Never shrink a pending approval's title to empty: the card must stay
      // readable so its approve/deny choice makes sense; floor at one char.
      const shortened = shortenField(next.title, Math.min(left, next.title.length - 1));
      left -= next.title.length - shortened.length;
      next.title = shortened;
      refs.title = part.refs?.title ?? `${part.id}:title`;
      changed = true;
    }
    if (left > 0 && next.toolName.length > 0) {
      const shortened = shortenField(next.toolName, left);
      next.toolName = shortened;
      changed = true;
    }
    if (!changed) return null;
    return { ...next, truncated: true };
  }
  if (part.kind === "data") {
    if (part.payload !== undefined) {
      return { ...part, payload: undefined, truncated: true, ref: part.ref ?? `${part.id}:data` };
    }
    if (part.dataType.length > 0) {
      const shortened = shortenField(part.dataType, excess);
      if (shortened.length !== part.dataType.length) return { ...part, dataType: shortened, truncated: true };
    }
    return null;
  }
  return null;
}

/** Shrinks a part so its `partChars` fits `budget`; null when impossible. */
function shrinkPartTo(part: AIChatMessagePart, budget: number): AIChatMessagePart | null {
  let current: AIChatMessagePart | null = part;
  let excess = partChars(part) - budget;
  while (current && excess > 0) {
    const next = reducePartChars(current, excess);
    if (!next || next === current) return null;
    current = next;
    excess = partChars(current) - budget;
  }
  return current;
}

const DEFAULT_MESSAGES = 200;
const DEFAULT_CHARS = 200_000;
const DEFAULT_CONTEXT = 20;
const DEFAULT_PAGE_SIZE = 50;
const DEFAULT_PART_CHARS = 8_000;
const DEFAULT_LOADED_PARTS = 32;
const DEFAULT_LOADED_PART_CHARS = 64_000;
const DEFAULT_EVENTS = 50;
const DEFAULT_PENDING_CHARS = 8_192;
const DEFAULT_STREAMING_PARTS = 64;
const DEFAULT_STREAMING_CHARS = 32_000;
const DEFAULT_ATTACHMENTS = 16;

/** Creates one chat controller; create it once per chat (not per render). */
export function createAIChat(options: AIChatOptions): AIChatController {
  const transport = options.transport;
  const caps = resolveAIChatCapabilities(transport, options);
  const labels = resolveAIChatLabels(options.labels);
  const now = options.now ?? (() => Date.now());
  const modelList = options.models ?? [];
  const initialModel = options.defaultModel ?? modelList[0]?.id ?? "";

  const maxMessages = Math.max(1, Math.floor(options.maxMessages ?? DEFAULT_MESSAGES));
  const maxChars = Math.max(1, Math.floor(options.maxChars ?? DEFAULT_CHARS));
  const maxContextMessages = Math.max(1, Math.floor(options.maxContextMessages ?? DEFAULT_CONTEXT));
  const pageSize = Math.max(1, Math.floor(options.pageSize ?? DEFAULT_PAGE_SIZE));
  const maxPartChars = Math.max(2, Math.floor(options.maxPartChars ?? DEFAULT_PART_CHARS));
  const maxLoadedParts = Math.max(1, Math.floor(options.maxLoadedParts ?? DEFAULT_LOADED_PARTS));
  const maxLoadedPartChars = Math.max(1, Math.floor(options.maxLoadedPartChars ?? DEFAULT_LOADED_PART_CHARS));
  const maxEvents = Math.max(1, Math.floor(options.maxEvents ?? DEFAULT_EVENTS));
  const maxPendingChars = Math.max(1, Math.floor(options.coalesce?.maxPendingChars ?? DEFAULT_PENDING_CHARS));
  const maxStreamingParts = Math.max(1, Math.floor(options.maxStreamingParts ?? DEFAULT_STREAMING_PARTS));
  const maxStreamingChars = Math.max(120, Math.floor(options.maxStreamingChars ?? DEFAULT_STREAMING_CHARS));
  const maxAttachments = Math.max(1, Math.floor(options.maxAttachments ?? DEFAULT_ATTACHMENTS));
  const autoLoadInitialPage = options.autoLoadInitialPage !== false;
  // A single streaming part may never exceed the streaming char ceiling.
  const streamPartCap = Math.max(2, Math.min(maxPartChars, maxStreamingChars));
  const scheduleFlush = options.coalesce?.schedule ?? ((flush: () => void) => setTimeout(flush, 16));
  const cancelFlush = options.coalesce?.cancel ?? ((handle: unknown) => clearTimeout(handle as number));

  // Persisted/signaled state.
  const windowSignal = signal<AIChatMessage[]>([]);
  const streamingSignal = signal<AIChatMessage | null>(null);
  const draftSignal = signal(options.draft ?? "");
  const attachmentsSignal = signal<AIChatAttachment[]>([]);
  const modelSignal = signal(initialModel);
  const errorSignal = signal<AIChatError | null>(null);
  const activeTurnSignal = signal<number | null>(null);
  const loadingSignal = signal<"older" | "newer" | "around" | null>(null);
  const hasOlderSignal = signal(false);
  const hasNewerSignal = signal(false);

  // Page store: pages ordered oldest → newest in `pageOrder`; the window is
  // their flattened, deduped, budget-trimmed content.
  const pages = new Map<string, PageEntry>();
  let pageOrder: string[] = [];
  let pageCounter = 0;
  let anchorId: string | null = null;

  let active: RunState | null = null;
  let failedTurn: FailedTurn | null = null;
  let turnCounter = 0;
  let messageCounter = 0;
  let partCounter = 0;
  const approvalResolvers = new Map<string, ApprovalResolver>();
  const nextMessageId = () => `m${++messageCounter}`;
  const nextPartId = (prefix: string) => `${prefix}${++partCounter}`;

  const eventsLog: AIChatTelemetryEvent[] = [];
  const emitTelemetry = (event: AIChatTelemetryEvent) => {
    eventsLog.push(event);
    if (eventsLog.length > maxEvents) eventsLog.splice(0, eventsLog.length - maxEvents);
    if (!options.events) return;
    try {
      options.events(event);
    } catch {
      // A telemetry sink never breaks the chat.
    }
  };

  // Loaded lazy parts: a bounded LRU (Map preserves insertion order).
  const partCache = new Map<string, string>();
  let partCacheChars = 0;
  // Cache generation: bumped by clearCache/release, so in-flight loaders that
  // resolve later are ignored instead of repopulating the caches.
  let cacheEpoch = 0;
  let loadSeq = 0;
  let released = false;

  // Streaming coalescing buffer.
  let pendingText = "";
  let pendingReasoning = "";
  let flushScheduled = false;
  let flushHandle: unknown = null;

  const messages = computed<AIChatMessage[]>(() => {
    const streaming = streamingSignal();
    if (!streaming) return windowSignal();
    return [...windowSignal(), streaming];
  });

  const pendingApproval = computed<AIChatApprovalPart | null>(() => {
    for (const message of messages()) {
      for (const part of message.parts) {
        if (part.kind === "approval" && part.status === "pending") return part;
      }
    }
    return null;
  });

  const status = computed<AIChatStatus>(() => {
    if (errorSignal() !== null) return "error";
    if (pendingApproval() !== null) return "awaiting-approval";
    if (activeTurnSignal() !== null) return "streaming";
    return "idle";
  });

  const canSubmit = computed<boolean>(() => {
    const current = status();
    if (current === "streaming" || current === "awaiting-approval") return false;
    return draftSignal().trim().length > 0 || attachmentsSignal().length > 0;
  });

  // --- page/window management ---------------------------------------------

  const pageChars = (entry: PageEntry) => entry.items.reduce((sum, message) => sum + messageChars(message), 0);

  const rebuildWindow = () => {
    const seen = new Set<string>();
    const flat: AIChatMessage[] = [];
    for (const key of pageOrder) {
      const entry = pages.get(key);
      if (!entry) continue;
      for (const message of entry.items) {
        if (seen.has(message.id)) continue;
        seen.add(message.id);
        flat.push(message);
      }
    }
    windowSignal.set(flat);
    const first = pageOrder.length > 0 ? pages.get(pageOrder[0]) : undefined;
    const last = pageOrder.length > 0 ? pages.get(pageOrder[pageOrder.length - 1]) : undefined;
    // A trimmed edge is reachable through `loadAround(trimmedId)` when the
    // transport provides it; otherwise only a real page cursor counts.
    hasOlderSignal.set(Boolean(first && ((first.trimmedOlderId && transport.loadAround) || first.prevCursor)));
    hasNewerSignal.set(Boolean(last && ((last.trimmedNewerId && transport.loadAround) || last.nextCursor)));
  };

  /** Deduped retained totals (the same view `rebuildWindow` flattens). */
  const retainedTotals = () => {
    const seen = new Set<string>();
    let messages = 0;
    let chars = 0;
    for (const key of pageOrder) {
      const entry = pages.get(key);
      if (!entry) continue;
      for (const message of entry.items) {
        if (seen.has(message.id)) continue;
        seen.add(message.id);
        messages += 1;
        chars += messageChars(message);
      }
    }
    return { messages, chars };
  };
  const totalChars = () => retainedTotals().chars;
  const totalMessages = () => retainedTotals().messages;

  const anchorPageIndex = () => {
    if (anchorId) {
      const index = pageOrder.findIndex((key) => pages.get(key)?.items.some((message) => message.id === anchorId));
      if (index >= 0) return index;
    }
    return pageOrder.length - 1;
  };

  /** Trims one oversized page from the side farthest from the anchor, keeping
   *  the anchor against the newest edge by default (anchor null or absent =
   *  newest). Dropped items stay reachable: a start trim records
   *  `trimmedOlderId` (the dropped message adjacent to the kept start) while
   *  keeping the original `prevCursor`; an end trim records `trimmedNewerId`
   *  (the first dropped newer message) while keeping `nextCursor`. */
  const trimSinglePage = (entry: PageEntry) => {
    if (entry.items.length === 0) return;
    const found = anchorId ? entry.items.findIndex((message) => message.id === anchorId) : -1;
    const anchorIdKept = entry.items[found >= 0 ? found : entry.items.length - 1].id;
    // First honour maxMessages with a contiguous window containing the anchor.
    if (entry.items.length > maxMessages) {
      const anchorIndex = entry.items.findIndex((message) => message.id === anchorIdKept);
      let start = Math.max(0, anchorIndex - Math.floor(maxMessages / 2));
      let end = Math.min(entry.items.length, start + maxMessages);
      if (end - start < maxMessages && start > 0) {
        start = Math.max(0, entry.items.length - maxMessages);
        end = Math.min(entry.items.length, start + maxMessages);
      }
      if (start > 0) entry.trimmedOlderId = entry.items[start - 1].id;
      if (end < entry.items.length) entry.trimmedNewerId = entry.items[end].id;
      entry.items = entry.items.slice(start, end);
    }
    // Then the char budget, dropping one item at a time from the far side;
    // the anchor message itself is never dropped (a lone oversized message is
    // kept as the page's single item).
    while (entry.items.length > 1) {
      const chars = entry.items.reduce((sum, message) => sum + messageChars(message), 0);
      if (chars <= maxChars) break;
      const anchorIndex = entry.items.findIndex((message) => message.id === anchorIdKept);
      const current = anchorIndex >= 0 ? anchorIndex : entry.items.length - 1;
      const endDistance = entry.items.length - 1 - current;
      // Ties drop the newer side (below the viewport when the anchor is the
      // topmost visible row), so older items loaded at the top stay.
      if (endDistance >= current) {
        const dropped = entry.items.pop();
        if (dropped) entry.trimmedNewerId = dropped.id;
      } else {
        const dropped = entry.items.shift();
        if (dropped) entry.trimmedOlderId = dropped.id;
      }
    }
    entry.chars = pageChars(entry);
  };

  /** Evicts whole pages farthest from the viewport anchor until the retained
   *  window fits the budget; a single oversized page is trimmed from the side
   *  farthest from the anchor. */
  const enforceBudget = () => {
    while (pageOrder.length > 1 && (totalMessages() > maxMessages || totalChars() > maxChars)) {
      const anchorIndex = anchorPageIndex();
      let bestIndex = 0;
      let bestDistance = -1;
      for (let index = 0; index < pageOrder.length; index += 1) {
        if (index === anchorIndex) continue;
        const distance = Math.abs(index - anchorIndex);
        if (distance > bestDistance || (distance === bestDistance && index < bestIndex)) {
          bestDistance = distance;
          bestIndex = index;
        }
      }
      const [removed] = pageOrder.splice(bestIndex, 1);
      if (removed) pages.delete(removed);
    }
    if (pageOrder.length === 1 && (totalMessages() > maxMessages || totalChars() > maxChars)) {
      const entry = pages.get(pageOrder[0]);
      if (entry) trimSinglePage(entry);
    }
    rebuildWindow();
  };

  const appendPage = (
    entry: Omit<PageEntry, "key" | "chars">,
    position: "end" | "start" | "replace",
    anchor?: string,
  ) => {
    const key = `page-${++pageCounter}`;
    const page: PageEntry = { key, ...entry, chars: 0 };
    page.chars = pageChars(page);
    if (position === "replace") {
      pages.clear();
      pageOrder = [];
    }
    // A newly loaded page replaces the stale within-page trim handle on the
    // edge it extends.
    if (position === "start" && pageOrder.length > 0) {
      const previousFirst = pages.get(pageOrder[0]);
      if (previousFirst) previousFirst.trimmedOlderId = undefined;
    }
    if (position === "end" && pageOrder.length > 0) {
      const previousLast = pages.get(pageOrder[pageOrder.length - 1]);
      if (previousLast) previousLast.trimmedNewerId = undefined;
    }
    pages.set(key, page);
    if (position === "start") pageOrder.unshift(key);
    else pageOrder.push(key);
    if (anchor !== undefined) anchorId = anchor;
    enforceBudget();
  };

  const addFinalizedMessage = (message: AIChatMessage) => {
    const lastFromOrder = pageOrder[pageOrder.length - 1];
    const last = lastFromOrder ? pages.get(lastFromOrder) : undefined;
    if (last) {
      last.items = [...last.items, message];
      last.chars = pageChars(last);
      enforceBudget();
      return;
    }
    appendPage({ items: [message] }, "end");
  };

  const withoutMessage = (id: string): boolean => {
    let removed = false;
    for (const key of pageOrder) {
      const entry = pages.get(key);
      if (!entry) continue;
      const items = entry.items.filter((message) => message.id !== id);
      if (items.length !== entry.items.length) {
        entry.items = items;
        entry.chars = pageChars(entry);
        removed = true;
      }
    }
    if (removed) rebuildWindow();
    return removed;
  };

  /** Updates one message wherever it lives (retained window or streaming). */
  const updateMessage = (id: string, update: (message: AIChatMessage) => AIChatMessage | null) => {
    const streaming = streamingSignal();
    if (streaming && streaming.id === id) {
      streamingSignal.set(update(streaming));
      return;
    }
    let changed = false;
    for (const key of pageOrder) {
      const entry = pages.get(key);
      if (!entry) continue;
      const index = entry.items.findIndex((message) => message.id === id);
      if (index < 0) continue;
      const updated = update(entry.items[index]);
      const items = entry.items.slice();
      if (updated) items[index] = updated;
      else items.splice(index, 1);
      entry.items = items;
      entry.chars = pageChars(entry);
      changed = true;
      break;
    }
    if (changed) rebuildWindow();
  };

  // --- streaming coalescing ----------------------------------------------

  const withDeltaParts = (message: AIChatMessage, text: string, reasoning: string): AIChatMessage => {
    let parts = message.parts;
    if (text) parts = appendDelta(parts, "text", text);
    if (reasoning) parts = appendDelta(parts, "reasoning", reasoning);
    return parts === message.parts ? message : { ...message, parts };
  };

  const appendDelta = (parts: AIChatMessagePart[], kind: "text" | "reasoning", delta: string): AIChatMessagePart[] => {
    const last = parts[parts.length - 1];
    const current = last && last.kind === kind ? (last as AIChatTextPart | AIChatReasoningPart) : null;
    if (current) {
      const combined = current.text + delta;
      const ref = current.ref ?? `${current.id}:${kind}`;
      const capped = capText(combined, streamPartCap, ref);
      const nextPart: AIChatTextPart | AIChatReasoningPart = {
        ...current,
        text: capped.text,
        truncated: capped.truncated || Boolean(current.truncated),
        ref: capped.truncated || current.truncated ? ref : undefined,
      };
      const next = parts.slice();
      next[next.length - 1] = nextPart;
      return next;
    }
    const id = nextPartId(kind === "text" ? "t" : "r");
    const capped = capText(delta, streamPartCap, `${id}:${kind}`);
    return [
      ...parts,
      {
        kind,
        id,
        text: capped.text,
        truncated: capped.truncated,
        ref: capped.ref,
      } as AIChatTextPart | AIChatReasoningPart,
    ];
  };

  const flushDeltas = () => {
    flushScheduled = false;
    flushHandle = null;
    const text = pendingText;
    const reasoning = pendingReasoning;
    pendingText = "";
    pendingReasoning = "";
    if (!text && !reasoning) return;
    const streaming = streamingSignal();
    if (!streaming) return;
    streamingSignal.set(enforceStreamingCap(withDeltaParts(streaming, text, reasoning)));
  };

  const cancelScheduledFlush = () => {
    if (flushScheduled && flushHandle !== null) cancelFlush(flushHandle);
    flushScheduled = false;
    flushHandle = null;
  };

  const scheduleFlushIfNeeded = () => {
    if (flushScheduled) return;
    flushScheduled = true;
    flushHandle = scheduleFlush(() => {
      flushHandle = null;
      flushDeltas();
    });
  };

  const enqueueDelta = (kind: "text" | "reasoning", delta: string) => {
    if (!delta || !streamingSignal()) return;
    if (kind === "text") pendingText += delta;
    else pendingReasoning += delta;
    if (pendingText.length + pendingReasoning.length >= maxPendingChars) {
      cancelScheduledFlush();
      flushDeltas();
      return;
    }
    scheduleFlushIfNeeded();
  };

  // --- message updates and events ----------------------------------------

  const isCurrent = (run: RunState) => active === run && !run.abort.signal.aborted;

  const updateAssistant = (run: RunState, update: (message: AIChatMessage) => AIChatMessage | null) => {
    updateMessage(run.assistantId, update);
  };

  /** Resolves a dropped approval's promise `false` (default deny) so a
   *  budget overflow never leaves a hanging decision. */
  const resolveOverflowApproval = (part: AIChatMessagePart) => {
    if (part.kind !== "approval" || part.status !== "pending") return;
    const resolver = approvalResolvers.get(part.id);
    if (!resolver) return;
    approvalResolvers.delete(part.id);
    resolver.resolve(false);
  };

  const protectPart = (part: AIChatMessagePart) => part.kind === "approval" && part.status === "pending";

  /** Hard cap for one streaming assistant message. The invariant is
   *  `messageChars(result) <= maxStreamingChars` and
   *  `result.parts.length <= maxStreamingParts`:
   *  1. overloaded part count drops the oldest droppable part (pending
   *     approvals are last to go; a dropped approval resolves false);
   *  2. an excess char budget first drops the oldest droppable non-approval
   *     part that is not the last part, then shrinks the longest parts one by
   *     one (each shrinkable field records `truncated` + a `ref`), approval
   *     title/description included, and finally drops parts when nothing can
   *     shrink any more (a dropped approval resolves false).
   *  The message records `truncated` / `droppedParts`. */
  const enforceStreamingCap = (message: AIChatMessage, resolveDropped = true): AIChatMessage => {
    let parts = message.parts.slice();
    let dropped = message.droppedParts ?? 0;
    let changed = false;
    const dropAt = (index: number) => {
      const [removed] = parts.splice(index, 1);
      if (removed && resolveDropped) resolveOverflowApproval(removed);
      dropped += 1;
      changed = true;
    };
    const droppableIndex = (): number => {
      for (let index = 0; index < parts.length; index += 1) {
        if (!protectPart(parts[index])) return index;
      }
      return parts.length > 0 ? 0 : -1;
    };
    const shrinkableIndex = (): number => {
      // Prefer non-approval parts so a pending approval's title/description
      // survive as long as possible; only shrink approvals when nothing else
      // can shrink.
      let best = -1;
      let bestChars = -1;
      let fallback = -1;
      let fallbackChars = -1;
      for (let index = 0; index < parts.length; index += 1) {
        const part = parts[index];
        if (reducePartChars(part, 1) === null) continue;
        const chars = partChars(part);
        if (protectPart(part)) {
          if (chars > fallbackChars) {
            fallbackChars = chars;
            fallback = index;
          }
        } else if (chars > bestChars) {
          bestChars = chars;
          best = index;
        }
      }
      return best >= 0 ? best : fallback;
    };
    while (parts.length > maxStreamingParts) {
      const index = droppableIndex();
      if (index < 0) break;
      dropAt(index);
    }
    let guard = 0;
    while (messageChars({ ...message, parts }) > maxStreamingChars) {
      guard += 1;
      if (guard > 4096) break;
      // 1) drop the oldest non-approval part that is not the protected last part.
      let droppedOne = false;
      for (let index = 0; index < parts.length - 1; index += 1) {
        if (!protectPart(parts[index])) {
          dropAt(index);
          droppedOne = true;
          break;
        }
      }
      if (droppedOne) continue;
      // 2) still over: shrink the longest shrinkable part by the remaining excess.
      const excess = messageChars({ ...message, parts }) - maxStreamingChars;
      const index = shrinkableIndex();
      if (index >= 0) {
        const next = reducePartChars(parts[index], excess);
        if (next && next !== parts[index]) {
          parts = parts.map((part, i) => (i === index ? next : part));
          changed = true;
          continue;
        }
      }
      // 3) nothing can shrink: drop a part (pending approvals resolve false).
      if (parts.length === 0) break;
      dropAt(parts.length - 1);
    }
    if (!changed) return message;
    return { ...message, parts, truncated: true, droppedParts: dropped };
  };

  const appendPart = (run: RunState, part: AIChatMessagePart) => {
    updateAssistant(run, (message) => enforceStreamingCap({ ...message, parts: [...message.parts, part] }));
  };

  const markFirstDelta = (run: RunState) => {
    if (run.firstDeltaAt !== null) return;
    run.firstDeltaAt = now();
    emitTelemetry({ kind: "ttft", turn: run.turn, ms: Math.max(0, run.firstDeltaAt - run.startedAt) });
  };

  /** Reconciles an optimistic id with the server's id, deduping by id. */
  const adoptId = (run: RunState, messageId: string, serverId: string) => {
    if (!serverId || messageId === serverId) return;
    const streaming = streamingSignal();
    if (streaming && streaming.id === messageId) {
      if (windowSignal().some((message) => message.id === serverId)) {
        streamingSignal.set(null);
        return;
      }
      streamingSignal.set({ ...streaming, id: serverId });
      run.assistantId = serverId;
      if (failedTurn && failedTurn.assistantId === messageId) failedTurn = { ...failedTurn, assistantId: serverId };
      return;
    }
    if (streaming && streaming.id === serverId) return;
    const hasServer = windowSignal().some((message) => message.id === serverId);
    for (const key of pageOrder) {
      const entry = pages.get(key);
      if (!entry) continue;
      let touched = false;
      const items: AIChatMessage[] = [];
      for (const message of entry.items) {
        if (message.id !== messageId) {
          items.push(message);
          continue;
        }
        touched = true;
        if (!hasServer) items.push({ ...message, id: serverId });
      }
      if (touched) {
        entry.items = items;
        entry.chars = pageChars(entry);
      }
    }
    if (run.request.message.id === messageId) {
      const adopted = { ...run.request.message, id: serverId };
      run.request = { ...run.request, message: adopted };
      if (failedTurn && failedTurn.request.message.id === messageId) {
        failedTurn = { ...failedTurn, request: { ...failedTurn.request, message: adopted } };
      }
    }
    rebuildWindow();
  };

  const handleEvent = (run: RunState, event: AIChatEvent) => {
    if (event.type === "text-delta") {
      if (!event.delta) return;
      markFirstDelta(run);
      enqueueDelta("text", event.delta);
      return;
    }
    if (event.type === "reasoning-delta") {
      if (!event.delta) return;
      markFirstDelta(run);
      enqueueDelta("reasoning", event.delta);
      return;
    }
    if (event.type === "tool-start") {
      if (!caps.tools) return;
      flushDeltas();
      const id = event.id ?? nextPartId("tool");
      if (messages().some((message) => message.parts.some((part) => part.kind === "tool" && part.id === id))) return;
      const labelRaw = event.label ?? event.toolName;
      const label = capText(labelRaw, streamPartCap, `${id}:label`);
      const toolName = capText(event.toolName, streamPartCap, `${id}:name`);
      const input = event.input === undefined ? undefined : capText(event.input, streamPartCap, `${id}:input`);
      appendPart(run, {
        kind: "tool",
        id,
        toolName: toolName.text,
        label: label.text,
        status: "running",
        input: input ? input.text : undefined,
        truncated: Boolean(input?.truncated || label.truncated || toolName.truncated) || undefined,
        refs: {
          ...(input?.ref ? { input: input.ref } : {}),
          ...(label.ref ? { label: label.ref } : {}),
          ...(toolName.ref ? { name: toolName.ref } : {}),
        },
      });
      emitTelemetry({ kind: "tool", turn: run.turn, id, name: event.toolName, status: "running" });
      return;
    }
    if (event.type === "tool-end") {
      if (!caps.tools) return;
      flushDeltas();
      const statusNext: AIChatToolStatus = event.status ?? "done";
      let name = event.id;
      let found = false;
      updateAssistant(run, (message) => {
        let touched = false;
        const parts = message.parts.map((part) => {
          if (part.kind !== "tool" || part.id !== event.id) return part;
          touched = true;
          found = true;
          name = part.toolName;
          const output = event.output === undefined ? undefined : capText(event.output, streamPartCap, `${part.id}:output`);
          const error = event.error === undefined ? undefined : capText(event.error, streamPartCap, `${part.id}:error`);
          const patch = event.patch === undefined ? undefined : capText(event.patch, streamPartCap, `${part.id}:patch`);
          return {
            ...part,
            status: statusNext,
            output: event.output === undefined ? part.output : output?.text,
            error: event.error === undefined ? part.error : error?.text,
            patch: patch ? patch.text : part.patch,
            truncated: Boolean(part.truncated || output?.truncated || error?.truncated || patch?.truncated),
            refs: {
              ...(part.refs ?? {}),
              ...(output?.ref ? { output: output.ref } : {}),
              ...(error?.ref ? { error: error.ref } : {}),
              ...(patch?.ref ? { patch: patch.ref } : {}),
            },
          };
        });
        return touched ? enforceStreamingCap({ ...message, parts }) : message;
      });
      if (found) emitTelemetry({ kind: "tool", turn: run.turn, id: event.id, name, status: statusNext });
      return;
    }
    if (event.type === "data") {
      flushDeltas();
      const id = event.id ?? nextPartId("d");
      const dataType = capText(event.dataType, streamPartCap, `${id}:type`).text;
      const serialized = event.payload === undefined ? "" : serializePayload(event.payload);
      if (serialized.length > streamPartCap) {
        appendPart(run, {
          kind: "data",
          id,
          dataType,
          payload: undefined,
          truncated: true,
          ref: `${id}:data`,
        });
      } else {
        appendPart(run, {
          kind: "data",
          id,
          dataType,
          payload: event.payload,
          truncated: serialized.length >= streamPartCap ? true : undefined,
          ref: serialized.length >= streamPartCap ? `${id}:data` : undefined,
        });
      }
      return;
    }
    if (event.type === "notice") {
      flushDeltas();
      const id = nextPartId("n");
      const text = capText(event.text, streamPartCap, `${id}:notice`);
      appendPart(run, {
        kind: "notice",
        id,
        tone: event.tone ?? "info",
        text: text.text,
        truncated: text.truncated,
        ref: text.ref,
      });
      return;
    }
    if (event.type === "adopt-id") {
      adoptId(run, event.messageId, event.serverId);
    }
  };

  const resolveApproval = (id: string, approved: boolean): boolean => {
    let found = false;
    const apply = (message: AIChatMessage): AIChatMessage => {
      const target = message.parts.find(
        (part): part is AIChatApprovalPart => part.kind === "approval" && part.id === id && part.status === "pending",
      );
      if (!target) return message;
      found = true;
      const toolCallId = target.toolCallId;
      const parts = message.parts.map((part) => {
        if (part.kind === "approval" && part.id === id && part.status === "pending") {
          return { ...part, status: approved ? ("approved" as const) : ("denied" as const) };
        }
        if (!approved && toolCallId && part.kind === "tool" && part.id === toolCallId && part.status === "running") {
          return { ...part, status: "denied" as const };
        }
        return part;
      });
      return { ...message, parts };
    };
    const streaming = streamingSignal();
    if (streaming) {
      const next = apply(streaming);
      if (next !== streaming) streamingSignal.set(next);
    }
    for (const key of pageOrder) {
      const entry = pages.get(key);
      if (!entry) continue;
      let touched = false;
      const items = entry.items.map((message) => {
        const next = apply(message);
        if (next !== message) touched = true;
        return next;
      });
      if (touched) {
        entry.items = items;
        entry.chars = pageChars(entry);
      }
    }
    if (!found) return false;
    const pending = approvalResolvers.get(id);
    if (pending) {
      approvalResolvers.delete(id);
      pending.resolve(approved);
    }
    return true;
  };

  const findPendingApproval = (id: string): { part: AIChatApprovalPart; turn: number } | null => {
    const turn = active?.turn ?? 0;
    for (const message of messages()) {
      for (const part of message.parts) {
        if (part.kind === "approval" && part.id === id && part.status === "pending") return { part, turn };
      }
    }
    return null;
  };

  const approve = (id: string): boolean => {
    const target = findPendingApproval(id);
    if (!target) return false;
    resolveApproval(id, true);
    emitTelemetry({ kind: "approval", turn: target.turn, id, toolName: target.part.toolName, approved: true });
    return true;
  };

  const deny = (id: string): boolean => {
    const target = findPendingApproval(id);
    if (!target) return false;
    resolveApproval(id, false);
    emitTelemetry({ kind: "approval", turn: target.turn, id, toolName: target.part.toolName, approved: false });
    return true;
  };

  /** Default-deny: every pending approval of a stopped, failed or finished turn
   *  resolves false, and its running tool turns denied. */
  const denyPendingApprovals = (turn: number) => {
    for (const [id, resolver] of [...approvalResolvers.entries()]) {
      if (resolver.turn !== turn) continue;
      resolveApproval(id, false);
    }
  };

  const finalizeAssistant = (run: RunState, statusNext: AIChatMessageStatus, dropEmpty: boolean) => {
    cancelScheduledFlush();
    flushDeltas();
    const streaming = streamingSignal();
    if (!streaming || streaming.id !== run.assistantId) {
      updateMessage(run.assistantId, (message) => (dropEmpty && message.parts.length === 0 ? null : { ...message, status: statusNext }));
      return;
    }
    streamingSignal.set(null);
    if (dropEmpty && streaming.parts.length === 0) return;
    addFinalizedMessage({ ...streaming, status: statusNext });
  };

  const requestApproval = (run: RunState, call: AIChatApprovalRequest): Promise<boolean> => {
    if (!isCurrent(run)) return Promise.resolve(false);
    if (!caps.tools || !caps.approvals) return Promise.resolve(false);
    flushDeltas();
    const id = nextPartId("a");
    const title = capText(call.title, streamPartCap, `${id}:title`);
    const description = capText(call.description ?? "", streamPartCap, `${id}:description`);
    const toolName = capText(call.toolName, streamPartCap, `${id}:name`);
    const part: AIChatApprovalPart = {
      kind: "approval",
      id,
      toolCallId: call.toolCallId,
      toolName: toolName.text,
      title: title.text,
      description: call.description === undefined ? undefined : description.text,
      status: "pending",
      details: call.details,
      truncated: Boolean(title.truncated || description.truncated || toolName.truncated) || undefined,
      refs: {
        ...(title.ref ? { title: title.ref } : {}),
        ...(description.ref ? { description: description.ref } : {}),
      },
    };
    // Default deny when the streaming budget cannot hold another approval:
    // never displace an existing pending approval to make room — refuse the
    // new one (`false`) instead; the approval only commits (and its resolver
    // registers) when it survives the cap alongside every existing pending
    // approval.
    const current = streamingSignal() ?? { id: run.assistantId, role: "assistant", parts: [], status: "streaming", createdAt: 0 };
    const pendingBefore = current.parts.filter((candidate) => candidate.kind === "approval" && candidate.status === "pending");
    // Probe without resolving anything: displacing a pending approval is a
    // refusal here, never a silent default-deny of an approval already asked.
    const projected = enforceStreamingCap({ ...current, parts: [...current.parts, part] }, false);
    const survived = projected.parts.some((candidate) => candidate.id === id && candidate.kind === "approval" && candidate.status === "pending");
    const existingKept = pendingBefore.every((before) => projected.parts.some((candidate) => candidate.id === before.id));
    if (!survived || !existingKept || messageChars(projected) > maxStreamingChars || projected.parts.length > maxStreamingParts) {
      return Promise.resolve(false);
    }
    updateAssistant(run, () => projected);
    return new Promise<boolean>((resolve) => {
      approvalResolvers.set(id, { resolve, turn: run.turn });
    });
  };

  const launchRun = (request: Omit<AIChatRequest, "turn">, assistantId: string): number => {
    const turn = ++turnCounter;
    const run: RunState = {
      turn,
      assistantId,
      request: { ...request, turn },
      abort: new AbortController(),
      startedAt: now(),
      firstDeltaAt: null,
    };
    active = run;
    activeTurnSignal.set(turn);
    streamingSignal.set({ id: assistantId, role: "assistant", parts: [], status: "streaming", createdAt: now() });
    const runApi: AIChatRun = {
      signal: run.abort.signal,
      emit: (event) => {
        if (!isCurrent(run)) return;
        handleEvent(run, event);
      },
      requestApproval: (call) => requestApproval(run, call),
    };
    let pending: Promise<void>;
    try {
      pending = Promise.resolve(transport.send(run.request, runApi));
    } catch (reason) {
      failRun(run, reason);
      return turn;
    }
    pending.then(
      () => {
        if (!isCurrent(run)) return;
        denyPendingApprovals(run.turn);
        finishRun(run, "done");
      },
      (reason: unknown) => {
        if (!isCurrent(run)) return;
        failRun(run, reason);
      },
    );
    return turn;
  };

  const finishRun = (run: RunState, statusNext: "done" | "stopped") => {
    if (active === run) {
      active = null;
      activeTurnSignal.set(null);
    }
    finalizeAssistant(run, statusNext, true);
  };

  const failRun = (run: RunState, reason: unknown) => {
    if (active === run) {
      active = null;
      activeTurnSignal.set(null);
    }
    denyPendingApprovals(run.turn);
    finalizeAssistant(run, "error", true);
    const info = errorMessage(reason);
    const error: AIChatError = { message: info.message, code: info.code, retryable: info.retryable, turn: run.turn };
    failedTurn = { turn: run.turn, assistantId: run.assistantId, request: run.request };
    errorSignal.set(error);
    emitTelemetry({ kind: "error", turn: run.turn, message: info.message, retryable: info.retryable });
  };

  const submit = (text?: string, explicitAttachments?: AIChatAttachment[]): boolean => {
    const current = status();
    if (current === "streaming" || current === "awaiting-approval") return false;
    const trimmed = (text ?? draftSignal()).trim();
    const queue = caps.attachments ? (explicitAttachments ?? attachmentsSignal()).slice(0, maxAttachments) : [];
    if (!trimmed && queue.length === 0) return false;
    if (errorSignal() !== null) {
      errorSignal.set(null);
      failedTurn = null;
    }
    const parts: AIChatMessagePart[] = [];
    if (trimmed) {
      const id = nextPartId("t");
      const textPart = capText(trimmed, maxPartChars, `${id}:text`);
      parts.push({ kind: "text", id, text: textPart.text, truncated: textPart.truncated || undefined, ref: textPart.ref });
    }
    let attachmentIndex = 0;
    for (const attachment of queue) {
      if (attachmentIndex >= maxAttachments) break;
      attachmentIndex += 1;
      parts.push({ kind: "attachment", id: nextPartId("f"), attachment });
    }
    const createdAt = now();
    const userMessage: AIChatMessage = { id: nextMessageId(), role: "user", parts, status: "done", createdAt };
    // Bounded context: the most recent messages before the new user turn + the
    // oldest retained cursor as a handle to older history — never the transcript.
    const prior = messages().filter((message) => message.id !== userMessage.id);
    const context = prior.slice(Math.max(0, prior.length - maxContextMessages));
    const oldestKey = pageOrder[0];
    const contextCursor = oldestKey ? pages.get(oldestKey)?.prevCursor : undefined;
    const attachments = caps.attachments ? [...queue] : [];
    const model = modelSignal();
    const assistantId = nextMessageId();
    addFinalizedMessage(userMessage);
    draftSignal.set("");
    attachmentsSignal.set([]);
    const turn = launchRun({ message: userMessage, context, contextCursor, model, attachments }, assistantId);
    emitTelemetry({ kind: "send", turn, model, textLength: Math.min(trimmed.length, maxPartChars), attachments: attachments.length });
    return true;
  };

  const stop = (): boolean => {
    if (!active) return false;
    const run = active;
    active = null;
    activeTurnSignal.set(null);
    run.abort.abort();
    denyPendingApprovals(run.turn);
    try {
      transport.cancel?.(run.request);
    } catch {
      // A cancel callback never blocks the stop.
    }
    finishRun(run, "stopped");
    emitTelemetry({ kind: "stop", turn: run.turn });
    return true;
  };

  const retry = (): boolean => {
    if (active) return false;
    const currentError = errorSignal();
    if (!currentError || !currentError.retryable || !failedTurn || failedTurn.turn !== currentError.turn) return false;
    const previousTurn = failedTurn.turn;
    const failed = failedTurn;
    failedTurn = null;
    errorSignal.set(null);
    withoutMessage(failed.assistantId);
    const assistantId = nextMessageId();
    const prior = messages().filter((message) => message.id !== failed.request.message.id);
    const context = prior.slice(Math.max(0, prior.length - maxContextMessages));
    const oldestKey = pageOrder[0];
    const contextCursor = oldestKey ? pages.get(oldestKey)?.prevCursor : undefined;
    const turn = launchRun(
      { message: failed.request.message, context, contextCursor, model: modelSignal(), attachments: [...failed.request.attachments] },
      assistantId,
    );
    emitTelemetry({ kind: "retry", turn, previousTurn });
    return true;
  };

  const dismissError = (): boolean => {
    if (errorSignal() === null) return false;
    errorSignal.set(null);
    failedTurn = null;
    return true;
  };

  const setModel = (id: string): boolean => {
    if (!caps.models) return false;
    if (!modelList.some((model) => model.id === id)) return false;
    modelSignal.set(id);
    return true;
  };

  const attach = (attachment: AIChatAttachment): boolean => {
    if (!caps.attachments) return false;
    if (!attachment.id || attachmentsSignal().some((entry) => entry.id === attachment.id)) return false;
    if (attachmentsSignal().length >= maxAttachments) return false;
    attachmentsSignal.set([...attachmentsSignal(), attachment]);
    return true;
  };

  const removeAttachment = (id: string): boolean => {
    if (!attachmentsSignal().some((entry) => entry.id === id)) return false;
    attachmentsSignal.set(attachmentsSignal().filter((entry) => entry.id !== id));
    return true;
  };

  // --- paging, lazy parts and cache controls --------------------------------

  /** Merges a loaded page into the adjacent edge page when they overlap (a
   *  trim or paging overlap at a page boundary), deduping by id: older puts
   *  the loaded items before the existing ones, newer after. Keeps the outer
   *  cursors and clears the now-covered trim handle. */
  const mergeLoadedIntoEdge = (
    direction: "older" | "newer",
    items: AIChatMessage[],
    cursors: { prevCursor?: string; nextCursor?: string },
  ): boolean => {
    if (items.length === 0 || pageOrder.length === 0) return false;
    const edgeKey = direction === "older" ? pageOrder[0] : pageOrder[pageOrder.length - 1];
    const edge = pages.get(edgeKey);
    if (!edge) return false;
    const existingIds = new Set(edge.items.map((message) => message.id));
    if (!items.some((message) => existingIds.has(message.id))) return false;
    const ordered = direction === "older" ? [...items, ...edge.items] : [...edge.items, ...items];
    const seen = new Set<string>();
    const merged: AIChatMessage[] = [];
    for (const message of ordered) {
      if (seen.has(message.id)) continue;
      seen.add(message.id);
      merged.push(message);
    }
    edge.items = merged;
    edge.chars = pageChars(edge);
    if (direction === "older") {
      if (cursors.prevCursor) edge.prevCursor = cursors.prevCursor;
      edge.trimmedOlderId = undefined;
    } else {
      if (cursors.nextCursor) edge.nextCursor = cursors.nextCursor;
      edge.trimmedNewerId = undefined;
    }
    enforceBudget();
    return true;
  };

  const ensureLoaded = async (target: "older" | "newer" | { aroundId: string }): Promise<boolean> => {
    if (released || loadingSignal() !== null) return false;
    // `loadAround` replaces the whole window; while a turn streams, the
    // optimistic user message + streaming slot would be lost, so refuse.
    if (typeof target === "object" && activeTurnSignal() !== null) return false;
    const epoch = cacheEpoch;
    const loadViaAround = async (messageId: string, direction: "older" | "newer" | "around"): Promise<boolean> => {
      if (!transport.loadAround) return false;
      loadingSignal.set(direction);
      try {
        const page = await transport.loadAround(messageId);
        if (epoch !== cacheEpoch) return false;
        const items = page.items ? [...page.items] : [];
        if (direction === "around") {
          anchorId = messageId;
          appendPage({ items, prevCursor: page.prevCursor, nextCursor: page.nextCursor }, "replace", messageId);
          return true;
        }
        const edgeKey = direction === "older" ? pageOrder[0] : pageOrder[pageOrder.length - 1];
        const edge = edgeKey ? pages.get(edgeKey) : undefined;
        if (direction === "older" && anchorId === null && edge?.items[0]) anchorId = edge.items[0].id;
        if (direction === "newer" && anchorId === null && edge?.items.length) anchorId = edge.items[edge.items.length - 1].id;
        if (items.length === 0) return false;
        if (mergeLoadedIntoEdge(direction, items, { prevCursor: page.prevCursor, nextCursor: page.nextCursor })) return true;
        appendPage(
          { items, prevCursor: page.prevCursor, nextCursor: page.nextCursor },
          direction === "older" ? "start" : "end",
        );
        return true;
      } catch {
        return false;
      } finally {
        if (epoch === cacheEpoch) loadingSignal.set(null);
      }
    };
    if (typeof target === "object") return loadViaAround(target.aroundId, "around");
    if (!transport.loadPage) return false;
    const direction = target;
    let cursor: string | undefined;
    if (pageOrder.length === 0) {
      cursor = undefined; // no cursor loads the newest page
    } else if (direction === "older") {
      const first = pages.get(pageOrder[0]);
      if (first?.trimmedOlderId && transport.loadAround) return loadViaAround(first.trimmedOlderId, "older");
      cursor = first?.prevCursor;
      if (!cursor) return false;
    } else {
      const last = pages.get(pageOrder[pageOrder.length - 1]);
      if (last?.trimmedNewerId && transport.loadAround) return loadViaAround(last.trimmedNewerId, "newer");
      cursor = last?.nextCursor;
      if (!cursor) return false;
    }
    loadingSignal.set(direction);
    try {
      const page = await transport.loadPage({ cursor, direction, limit: pageSize });
      if (epoch !== cacheEpoch) return false;
      const items = page.items ? [...page.items] : [];
      // An empty page is the end of history, not a new page to append: the
      // window and its cursors stay as they were, so a start-edge loader
      // cannot loop on an empty server response.
      if (items.length === 0) return false;
      const beforeOldest = pageOrder.length > 0 ? pages.get(pageOrder[0])?.items[0]?.id : undefined;
      // Keep the reading position on the boundary when older history arrives.
      if (direction === "older" && anchorId === null && beforeOldest) anchorId = beforeOldest;
      if (mergeLoadedIntoEdge(direction, items, { prevCursor: page.prevCursor, nextCursor: page.nextCursor })) return true;
      appendPage(
        { items, prevCursor: page.prevCursor, nextCursor: page.nextCursor },
        pageOrder.length === 0 || direction === "newer" ? "end" : "start",
      );
      return true;
    } catch {
      return false;
    } finally {
      if (epoch === cacheEpoch) loadingSignal.set(null);
    }
  };

  const setAnchor = (messageId: string | null) => {
    anchorId = messageId;
  };

  // In-flight `loadPart` requests by ref: a second call for the same ref
  // shares the first promise, so concurrent loads never double-count chars.
  const partLoading = new Map<string, Promise<string | null>>();

  const loadPart = async (ref: string): Promise<string | null> => {
    if (released) return null;
    const cached = partCache.get(ref);
    if (cached !== undefined) {
      partCache.delete(ref);
      partCache.set(ref, cached);
      return cached;
    }
    if (!transport.loadPart) return null;
    const existing = partLoading.get(ref);
    if (existing) return existing;
    const epoch = cacheEpoch;
    let pending: Promise<string | null> | null = null;
    const task = (async () => {
      try {
        const value = await transport.loadPart!(ref);
        if (typeof value !== "string") return null;
        if (epoch !== cacheEpoch) return null;
        const capped = value.length > maxLoadedPartChars ? value.slice(0, maxLoadedPartChars) : value;
        const prev = partCache.get(ref);
        if (prev !== undefined) {
          partCacheChars -= prev.length;
          partCache.delete(ref);
        }
        partCache.set(ref, capped);
        partCacheChars += capped.length;
        while (partCache.size > maxLoadedParts || partCacheChars > maxLoadedPartChars) {
          const oldest = partCache.keys().next().value as string | undefined;
          if (oldest === undefined) break;
          const removed = partCache.get(oldest);
          partCache.delete(oldest);
          partCacheChars -= removed?.length ?? 0;
        }
        return capped;
      } catch {
        return null;
      } finally {
        if (partLoading.get(ref) === pending) partLoading.delete(ref);
      }
    })();
    pending = task;
    partLoading.set(ref, task);
    return task;
  };

  const pendingChars = () => pendingText.length + pendingReasoning.length;

  const cacheStats = (): AIChatCacheStats => {
    const retained = windowSignal();
    return {
      messages: retained.length,
      chars: retained.reduce((sum, message) => sum + messageChars(message), 0),
      pages: pageOrder.length,
      streamingChars: streamingSignal() ? messageChars(streamingSignal() as AIChatMessage) : 0,
      pendingChars: pendingChars(),
      parts: partCache.size,
      partChars: partCacheChars,
      events: eventsLog.length,
    };
  };

  const recentEvents = (): AIChatTelemetryEvent[] => [...eventsLog];

  const clearCache = (clearOptions?: { keep?: number }) => {
    cacheEpoch += 1;
    // A pending load's finally skips clearing on an epoch mismatch; clear the
    // loading state here so ensureLoaded is not stuck behind a stale load.
    loadingSignal.set(null);
    const keep = Math.max(0, Math.floor(clearOptions?.keep ?? 0));
    const current = windowSignal();
    const kept = keep > 0 ? current.slice(Math.max(0, current.length - keep)) : [];
    const oldestKeptIndex = current.length - kept.length;
    // Preserve history reachability: the first dropped message (older edge)
    // and the newest page edge (newer). A kept tail never drops newer messages,
    // so the newer edge cursor stays valid; the older edge is the dropped
    // neighbour (reloaded via loadAround) or the original prevCursor when
    // nothing was dropped.
    const firstKey = pageOrder[0];
    const lastKey = pageOrder[pageOrder.length - 1];
    const first = firstKey ? pages.get(firstKey) : undefined;
    const last = lastKey ? pages.get(lastKey) : undefined;
    const droppedOlderId = oldestKeptIndex > 0 ? current[oldestKeptIndex - 1].id : undefined;
    const trimmedOlderId = droppedOlderId ?? (keep > 0 && kept.length === current.length ? first?.trimmedOlderId : undefined);
    const prevCursor = oldestKeptIndex > 0 || kept.length < current.length ? undefined : first?.prevCursor;
    const nextCursor = last?.nextCursor;
    const trimmedNewerId = last?.trimmedNewerId;
    const keptIds = new Set(kept.map((message) => message.id));
    pages.clear();
    pageOrder = [];
    for (const key of [...partCache.keys()]) partCache.delete(key);
    partCacheChars = 0;
    partLoading.clear();
    if (kept.length > 0 || prevCursor || nextCursor || trimmedOlderId || trimmedNewerId) {
      const key = `page-${++pageCounter}`;
      pages.set(key, {
        key,
        items: kept,
        prevCursor,
        nextCursor,
        trimmedOlderId: trimmedOlderId && !keptIds.has(trimmedOlderId) ? trimmedOlderId : undefined,
        trimmedNewerId: trimmedNewerId && !keptIds.has(trimmedNewerId) ? trimmedNewerId : undefined,
        chars: kept.reduce((sum, message) => sum + messageChars(message), 0),
      });
      pageOrder = [key];
    }
    if (anchorId && !keptIds.has(anchorId)) anchorId = null;
    // The kept tail is still subject to the configured budget.
    enforceBudget();
    if (pageOrder.length === 0) rebuildWindow();
  };

  const release = () => {
    released = true;
    cacheEpoch += 1;
    partLoading.clear();
    if (active) {
      const run = active;
      active = null;
      activeTurnSignal.set(null);
      run.abort.abort();
      denyPendingApprovals(run.turn);
      try {
        transport.cancel?.(run.request);
      } catch {
        // release never throws on cancel.
      }
      streamingSignal.set(null);
    }
    cancelScheduledFlush();
    pendingText = "";
    pendingReasoning = "";
    approvalResolvers.clear();
    eventsLog.length = 0;
    clearCache({ keep: 0 });
    // Release is terminal: no edge page stays behind.
    pages.clear();
    pageOrder = [];
    anchorId = null;
    rebuildWindow();
    errorSignal.set(null);
    failedTurn = null;
    loadingSignal.set(null);
  };

  if (options.initialMessages && options.initialMessages.length > 0) {
    appendPage({ items: [...options.initialMessages] }, "end");
  }

  return {
    capabilities: () => caps,
    labels: () => labels,
    models: () => modelList,
    model: () => modelSignal(),
    status: () => status(),
    messages: () => messages(),
    draft: () => draftSignal(),
    attachments: () => attachmentsSignal(),
    pendingApproval: () => pendingApproval(),
    error: () => errorSignal(),
    canSubmit: () => canSubmit(),
    hasOlder: () => hasOlderSignal(),
    hasNewer: () => hasNewerSignal(),
    loading: () => loadingSignal(),
    autoLoadInitialPage: () => autoLoadInitialPage,
    setDraft: (text: string) => draftSignal.set(text),
    submit,
    stop,
    retry,
    approveTool: approve,
    denyTool: deny,
    setModel,
    attach,
    removeAttachment,
    dismissError,
    ensureLoaded,
    setAnchor,
    loadPart,
    cacheStats,
    recentEvents,
    clearCache,
    release,
  };
}
