import type { AgentSnapshotPayload } from "@getpaseo/protocol/messages";
import type { DaemonClient } from "@getpaseo/client/internal/daemon-client";
import { useSessionStore } from "@/stores/session-store";
import type { AttachmentMetadata } from "@/attachments/types";
import type { ComposerSendClient, MessageSubmissionWriter } from "@/composer/actions";
import { isQueuedDeliveryResult } from "@/composer/submission/model";
import { createUserMessage } from "@/types/stream";
import { createMessageSubmissionWriter } from "@/composer/submission/writer";
import { encodeAttachmentsForSend, prepareImageAttachmentsForSend } from "@/attachments/service";
import { withDeliveryLock } from "./lock";
import {
  awaitingDeliveryLock,
  enqueueOutboxItem,
  refreshOutbox,
  removeOutboxItem,
  updateOutboxItem,
  useOutboxStore,
  type OutboxItem,
} from "./store";

export type OutboxDeliveryClient = Pick<ComposerSendClient, "sendAgentMessage"> &
  Partial<Pick<DaemonClient, "getAgentMessageDeliveryStatus" | "uploadFile" | "isRelayed">> & {
    getLastServerInfoMessage?: () => {
      features?: { agentMessageQueue?: boolean; uploadedImageAttachments?: boolean };
    } | null;
    readonly isConnected: boolean;
    fetchAgent(agentId: string): Promise<{
      agent: Pick<AgentSnapshotPayload, "status" | "activeTurn">;
    } | null>;
  };

const inFlight = new Set<string>();
const activeAgents = new Set<string>();
const drains = new Set<string>();

function hasOutboxSubmission(item: OutboxItem): boolean {
  const session = useSessionStore.getState().sessions[item.serverId];
  const timeline = [
    ...(session?.agentStreamTail.get(item.agentId) ?? []),
    ...(session?.agentStreamHead.get(item.agentId) ?? []),
  ];
  return timeline.some(
    (row) =>
      row.kind === "user_message" && (row.clientMessageId === item.id || row.messageId === item.id),
  );
}

function beginOutboxSubmission(item: OutboxItem) {
  const submission = createMessageSubmissionWriter(item.serverId);
  if (!hasOutboxSubmission(item)) {
    submission.begin(
      item.agentId,
      createUserMessage({
        clientMessageId: item.id,
        text: item.text,
        timestamp: new Date(item.createdAt),
        images: item.images,
        attachments: item.attachments,
      }),
    );
  }
  return submission;
}

function requestOptions(item: OutboxItem) {
  const behavior = item.queuedOnHost ? ("queue" as const) : item.activeTurnBehavior;
  return {
    messageId: item.id,
    ...(behavior ? { activeTurnBehavior: behavior } : {}),
    images: item.wireImages ?? [],
    attachments: item.wireAttachments ?? item.attachments,
  };
}

function profileRecovery(error: unknown, failed: boolean) {
  if (
    failed &&
    error instanceof Error &&
    "recovery" in error &&
    error.recovery === "choose_codex_permissions"
  )
    return "choose_codex_permissions" as const;
  return undefined;
}

function definitelyUnsent(error: unknown): boolean {
  return (
    error instanceof Error &&
    "deliveryOutcome" in error &&
    (error.deliveryOutcome === "not_submitted" || error.deliveryOutcome === "rejected")
  );
}

async function readyToDeliver(item: OutboxItem, client: OutboxDeliveryClient): Promise<boolean> {
  if (
    client.getLastServerInfoMessage?.()?.features?.agentMessageQueue &&
    item.sendBehavior === "queue"
  )
    return client.isConnected;
  if (item.sendBehavior && item.sendBehavior !== "queue") return client.isConnected;
  const current = await client.fetchAgent(item.agentId);
  return (
    client.isConnected &&
    current !== null &&
    current.agent.status !== "running" &&
    !current.agent.activeTurn
  );
}

/** Reads evidence only. Neither a missing row nor an unknown receipt authorizes resending. */
export async function checkOutboxItem(input: {
  item: OutboxItem;
  client: OutboxDeliveryClient;
}): Promise<void> {
  const { item, client } = input;
  if (inFlight.has(item.id) || !client.isConnected) return;
  inFlight.add(item.id);
  try {
    await reconcileReceipt(item, client);
  } finally {
    inFlight.delete(item.id);
  }
}

async function reconcileReceipt(item: OutboxItem, client: OutboxDeliveryClient) {
  try {
    await updateOutboxItem(item.id, (current) => ({
      ...current,
      error: item.error,
      recovery: item.recovery,
      status: "checking",
    }));
    if (!client.getAgentMessageDeliveryStatus)
      throw new Error("Update the Paseo host to check message delivery status.");
    // New attempts retain the exact wire images. Legacy interrupted attempts may lack them.
    if (!item.wireImages && !item.wireAttachments && item.images.length)
      throw new Error(
        "Delivery is unconfirmed. The original image payload is unavailable; check the conversation.",
      );
    const result = await client.getAgentMessageDeliveryStatus({
      agentId: item.agentId,
      text: item.text,
      ...requestOptions(item),
    });
    if (result.status === "accepted") {
      createMessageSubmissionWriter(item.serverId).accept(item.agentId, item.id);
      await removeOutboxItem(item.id);
    } else {
      const checks = (item.statusChecks ?? 0) + 1;
      let status: OutboxItem["status"] = "needs_review";
      if (result.status === "rejected") status = "failed";
      else if (result.status === "in_flight" && checks < 30) status = "in_flight";
      await updateOutboxItem(item.id, (current) => ({
        ...current,
        status,
        statusChecks: checks,
        error: result.failure?.message ?? current.error,
      }));
    }
  } catch (error) {
    await updateOutboxItem(item.id, (current) => ({
      ...current,
      status: "needs_review",
      error: error instanceof Error ? error.message : String(error),
    }));
  }
}

interface DeliveryInput {
  codexResumeProfile?: ":read-only" | ":workspace";
  item: OutboxItem;
  client: OutboxDeliveryClient;
  encode?: (
    images: AttachmentMetadata[],
  ) => Promise<Array<{ data: string; mimeType: string }> | undefined>;
}
function supportsHostQueue(client: OutboxDeliveryClient) {
  return client.getLastServerInfoMessage?.()?.features?.agentMessageQueue === true;
}
async function prepareDelivery(item: OutboxItem, input: DeliveryInput) {
  const { client } = input;
  let images = item.wireImages;
  let attachments = item.wireAttachments;
  if (!images && !attachments) {
    if (
      item.images.length &&
      !input.encode &&
      client.uploadFile &&
      client.getLastServerInfoMessage?.()?.features?.uploadedImageAttachments
    ) {
      const payload = await prepareImageAttachmentsForSend({
        client: {
          isRelayed: client.isRelayed ?? true,
          uploadFile: client.uploadFile.bind(client),
          getLastServerInfoMessage: client.getLastServerInfoMessage.bind(client),
        },
        images: item.images,
      });
      if (payload.attachments?.length !== item.images.length)
        throw new Error("Could not prepare every outbox attachment.");
      attachments = [...item.attachments, ...payload.attachments];
    } else {
      images = (await (input.encode ?? encodeAttachmentsForSend)(item.images)) ?? [];
      if (images.length !== item.images.length)
        throw new Error("Could not read every outbox image.");
      if (JSON.stringify(images).length > 512_000)
        throw new Error("Update the host to send large saved images.");
    }
  }
  const queuedOnHost =
    item.queuedOnHost ?? (item.sendBehavior === "queue" && supportsHostQueue(client));
  const prepared = { ...item, wireImages: images, wireAttachments: attachments, queuedOnHost };
  await updateOutboxItem(item.id, (current) => ({
    ...current,
    wireImages: images,
    wireAttachments: attachments,
    queuedOnHost,
    status: "sending",
    error: undefined,
  }));
  return prepared;
}
export function deliverOutboxItem(input: DeliveryInput) {
  return withDeliveryLock(input.item, async () => {
    await refreshOutbox();
    return deliverLocked(input);
  });
}
function canStartDelivery(id: string, agentKey: string, client: OutboxDeliveryClient) {
  return !inFlight.has(id) && !activeAgents.has(agentKey) && client.isConnected;
}
function retryCandidate(input: DeliveryInput) {
  const first = useOutboxStore
    .getState()
    .items.find(
      (row) => row.serverId === input.item.serverId && row.agentId === input.item.agentId,
    );
  if (!first || first.id !== input.item.id || ["checking", "sending"].includes(first.status))
    return null;
  if (first.recovery && first.status === "failed" && !input.codexResumeProfile) return null;
  if (input.codexResumeProfile && (first.status !== "failed" || !first.recovery)) return null;
  return first;
}

function deferUnsent(item: OutboxItem) {
  return updateOutboxItem(item.id, (current) => ({
    ...current,
    status: current.recovery ? "failed" : "pending",
    error: undefined,
  }));
}

async function deliverLocked(input: DeliveryInput): Promise<boolean> {
  const { client } = input;
  // Reread under the delivery lock so a stale tap cannot replay an accepted request.
  const storedItem = retryCandidate(input);
  if (!storedItem) return false;
  let item: OutboxItem = storedItem;
  if (item.status === "needs_review" || item.status === "in_flight") {
    await checkOutboxItem({ item, client });
    return false;
  }
  const agentKey = `${item.serverId}:${item.agentId}`;
  if (!canStartDelivery(item.id, agentKey, client)) return false;
  inFlight.add(item.id);
  activeAgents.add(agentKey);
  let invoked = false;
  let submission = hasOutboxSubmission(item)
    ? createMessageSubmissionWriter(item.serverId)
    : undefined;
  try {
    if (!(await readyToDeliver(item, client))) {
      await deferUnsent(item);
      return false;
    }
    item = await prepareDelivery(item, input);
    if (!useOutboxStore.getState().items.some((current) => current.id === item.id)) return false;
    if (!client.isConnected) {
      await deferUnsent(item);
      return false;
    }
    if (!item.queuedOnHost) submission ??= beginOutboxSubmission(item);
    invoked = true;
    const result = await client.sendAgentMessage(item.agentId, item.text, {
      ...requestOptions(item),
      ...(input.codexResumeProfile ? { codexResumeProfile: input.codexResumeProfile } : {}),
    });
    settleOutboxSubmission(submission, item, result);
    await removeOutboxItem(item.id);
  } catch (error) {
    const failed = !invoked || definitelyUnsent(error);
    if (failed) submission?.reject(item.agentId, item.id);
    else submission?.release?.(item.agentId, item.id);
    await resolveDeliveryFailure(item, client, failed, error);
  } finally {
    inFlight.delete(item.id);
    activeAgents.delete(agentKey);
  }
  return true;
}

async function resolveDeliveryFailure(
  item: OutboxItem,
  client: OutboxDeliveryClient,
  failed: boolean,
  error: unknown,
) {
  const failure = {
    recovery: profileRecovery(error, failed),
    error: error instanceof Error ? error.message : String(error),
  };
  // Keep ownership through the first lookup. Only publish review if the receipt cannot resolve it.
  if (!failed && client.isConnected && client.getAgentMessageDeliveryStatus) {
    await reconcileReceipt({ ...item, ...failure }, client);
  } else {
    await updateOutboxItem(item.id, (current) => ({
      ...current,
      ...failure,
      status: failed ? "failed" : "needs_review",
    }));
  }
}

function settleOutboxSubmission(
  submission: MessageSubmissionWriter | undefined,
  item: OutboxItem,
  result: unknown,
) {
  // A host can defer even a direct send. Only its queue should represent that message.
  if (isQueuedDeliveryResult(result)) submission?.reject(item.agentId, item.id);
  else submission?.accept(item.agentId, item.id);
}

export async function submitOutboxMessage({
  item,
  client,
  onOptimistic,
  onSaved,
}: {
  item: OutboxItem;
  client: OutboxDeliveryClient | null;
  onOptimistic: () => void;
  onSaved?: () => void;
}): Promise<boolean> {
  const hasEarlierMessage = useOutboxStore
    .getState()
    .items.some(
      (pending) => pending.serverId === item.serverId && pending.agentId === item.agentId,
    );
  const optimisticSubmission =
    client && item.sendBehavior !== "queue" && !hasEarlierMessage
      ? beginOutboxSubmission(item)
      : null;
  if (optimisticSubmission) onOptimistic();
  try {
    await enqueueOutboxItem(item);
  } catch (error) {
    optimisticSubmission?.reject(item.agentId, item.id);
    throw error;
  }
  onSaved?.();
  if (!client) return false;

  await drainAgentOutbox({ serverId: item.serverId, agentId: item.agentId, client });
  const saved = useOutboxStore.getState().items.find((pending) => pending.id === item.id);
  if (saved?.status === "pending") optimisticSubmission?.reject(item.agentId, item.id);
  return saved === undefined;
}

interface DrainInput {
  serverId: string;
  client: OutboxDeliveryClient;
  checkUnknown?: boolean;
}

export async function drainPendingOutbox(input: DrainInput): Promise<void> {
  const agents = new Set(
    useOutboxStore
      .getState()
      .items.filter((item) => item.serverId === input.serverId)
      .map((item) => item.agentId),
  );
  for (const agentId of agents) await drainAgentOutbox({ ...input, agentId });
}

async function drainAgentOutbox(input: DrainInput & { agentId: string }): Promise<void> {
  const key = JSON.stringify([input.serverId, input.agentId]);
  if (drains.has(key)) return;
  drains.add(key);
  const matches = (item: OutboxItem) =>
    item.serverId === input.serverId && item.agentId === input.agentId;
  try {
    // Reconcile earlier sends before dispatching anything else for this agent.
    const uncertain = useOutboxStore
      .getState()
      .items.filter(
        (item) =>
          matches(item) &&
          (awaitingDeliveryLock(item) ||
            item.status === "in_flight" ||
            (input.checkUnknown !== false && item.status === "needs_review")),
      );
    for (const item of uncertain)
      await withDeliveryLock(item, async () => {
        await refreshOutbox();
        const latest = useOutboxStore.getState().items.find((row) => row.id === item.id);
        if (
          latest &&
          (awaitingDeliveryLock(latest) ||
            latest.status === "in_flight" ||
            latest.status === "needs_review")
        )
          await checkOutboxItem({ item: latest, client: input.client });
      });
    while (input.client.isConnected) {
      const next = useOutboxStore.getState().items.find(matches);
      if (!next || next.status !== "pending" || inFlight.has(next.id)) break;
      const attempted = await deliverOutboxItem({ item: next, client: input.client });
      if (!attempted || !next.sendBehavior || next.sendBehavior === "queue") break;
    }
  } finally {
    drains.delete(key);
  }
}
