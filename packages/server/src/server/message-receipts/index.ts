import { MissingCodexProfile } from "../agent/providers/codex-resume-profile.js";
import { MessageDeliveryError, deliveryFailureOutcome } from "./outcome.js";
import { messageFingerprint } from "./fingerprint.js";
import type { Logger } from "pino";
import type { DaemonDatabase } from "../database/index.js";
import { ReceiptLifecycle } from "../receipt-lifecycle.js";
import { importLegacyReceipts } from "./legacy-import.js";
import { MessageReceiptsTable } from "./receipts-table.js";

export { messageReceiptsSchema } from "./receipts-table.js";

const PRUNE_BATCH_SIZE = 5000;

interface SendMessageInput {
  requireFailedReceipt?: boolean;
  agentId: string;
  messageId: string;
  request: unknown;
  isAccepted?: () => Promise<boolean>;
  isQueued?: () => Promise<boolean>;
  onCompleted?: () => Promise<void>;
  /**
   * Delivers the message. It awaits `beforeDispatch` immediately before the provider can receive
   * the message; a failure before that call proves nothing was submitted and records negative evidence.
   */
  send: (beforeDispatch: () => Promise<void>) => Promise<"queued" | void>;
}

interface AcceptMessageInput {
  agentId: string;
  messageId: string;
  request: unknown;
  /** Saves the message with its new owner. */
  admit: () => Promise<void>;
}

/** The identity `send` and `accept` compare a retried request against. */
export function fingerprintRequest(request: unknown): string {
  return messageFingerprint(request);
}

export interface MessageDeliveryStatus {
  status: "accepted" | "rejected" | "in_flight" | "unknown";
  failure?: { outcome: "not_submitted" | "rejected"; message: string };
}
type MessageDeliveryStatusInput = Omit<SendMessageInput, "send" | "onCompleted">;

export interface LegacyAgentCreation {
  fingerprint: string;
  agentId: string;
  /** `pending` when the daemon stopped before it knew whether the agent was created. */
  state: "pending" | "completed";
}

export interface MessageReceiptsOptions {
  database: DaemonDatabase;
  /** The JSON receipts of daemons from before `paseo.db`, imported once. */
  legacyDirectory: string;
  logger: Logger;
}

/** Owns message delivery receipts; creation is owned by CreationService. */
export class MessageReceipts {
  private readonly pending = new Map<string, Promise<void>>();
  private readonly table: MessageReceiptsTable;
  private readonly lifecycle: ReceiptLifecycle;

  constructor(options: MessageReceiptsOptions) {
    const { database, legacyDirectory } = options;
    const table = new MessageReceiptsTable(database);
    const logger = options.logger.child({ module: "message-receipts" });
    this.table = table;
    this.lifecycle = new ReceiptLifecycle({
      meta: table,
      legacyDirectory,
      logger,
      pruneBatchSize: PRUNE_BATCH_SIZE,
      prune: (beforeMs, limit) => table.pruneCompleted(beforeMs, limit),
      importLegacy: (cutoffMs, signal) =>
        importLegacyReceipts({ directory: legacyDirectory, table, cutoffMs, signal, logger }),
    });
  }

  /** Imports older receipts now instead of on the first message. */
  initialize(): Promise<void> {
    return this.lifecycle.ready();
  }

  /** Stops pruning. Call before closing the database. */
  close(): void {
    this.lifecycle.close();
  }

  // COMPAT(agentRequestReceipts): added in v0.8.0, remove after 2027-03-11 once old creation receipts can expire.
  /** The receipt of an agent created under `idempotencyKey` before creation had its own store. */
  async findLegacyAgentCreation(idempotencyKey: string): Promise<LegacyAgentCreation | null> {
    await this.lifecycle.ready();
    return this.table.get(messageFingerprint(["create", idempotencyKey]));
  }

  send(input: SendMessageInput): Promise<void> {
    const key = receiptKey(input);
    return this.exclusive(key, () => this.sendOnce(key, input));
  }

  /**
   * Hands a message to an owner that delivers it later. A delivered message is not handed over
   * again, and no receipt is written until that owner calls `complete`.
   */
  accept(input: AcceptMessageInput): Promise<void> {
    const key = receiptKey(input);
    return this.exclusive(key, async () => {
      const existing = this.table.get(key);
      if (existing && existing.fingerprint !== messageFingerprint(input.request)) {
        throw new MessageDeliveryError({
          outcome: "not_submitted",
          message: "agent_request_key_conflict",
        });
      }
      if (existing?.state === "completed") return;
      if (existing && !existing.failure) {
        throw new MessageDeliveryError({
          outcome: "unknown",
          message: "agent_request_outcome_unknown",
        });
      }
      try {
        await input.admit();
      } catch (error) {
        if (error instanceof MessageDeliveryError && error.deliveryOutcome === "not_submitted") {
          this.table.save(key, {
            agentId: input.agentId,
            fingerprint: messageFingerprint(input.request),
            state: "pending",
            failure: { outcome: "not_submitted" },
          });
        }
        throw error;
      }
    });
  }

  /** Records the delivery of an accepted message, so a client's retry reads as done. */
  complete(input: { agentId: string; messageId: string; fingerprint: string }): Promise<void> {
    const { agentId, fingerprint } = input;
    const key = receiptKey(input);
    return this.exclusive(key, async () =>
      this.table.save(key, { fingerprint, agentId, state: "completed" }),
    );
  }

  /** One operation per message at a time. */
  private exclusive(key: string, action: () => Promise<void>): Promise<void> {
    const previous = this.pending.get(key);
    const result = (previous ? previous.catch(() => undefined) : Promise.resolve())
      .then(() => this.lifecycle.ready())
      .then(action);
    this.pending.set(key, result);
    void result
      .finally(() => {
        if (this.pending.get(key) === result) this.pending.delete(key);
      })
      .catch(() => undefined);
    return result;
  }

  async getStatus(input: MessageDeliveryStatusInput): Promise<MessageDeliveryStatus> {
    await this.lifecycle.ready();
    const key = receiptKey(input);
    const existing = this.table.get(key);
    if (existing && existing.fingerprint !== messageFingerprint(input.request))
      throw new MessageDeliveryError({
        outcome: "not_submitted",
        message: "agent_request_key_conflict",
      });
    if (existing?.state === "completed" || (await input.isAccepted?.()))
      return { status: "accepted" };
    if (this.pending.has(key) || (await input.isQueued?.())) return { status: "in_flight" };
    if (existing?.failure) return this.rejectedStatus(existing.failure);
    // A completed receipt may replace the acceptance record during this read.
    const latest = this.table.get(key);
    if (latest && latest.fingerprint !== messageFingerprint(input.request))
      throw new MessageDeliveryError({
        outcome: "not_submitted",
        message: "agent_request_key_conflict",
      });
    if (latest?.state === "completed") return { status: "accepted" };
    if (latest?.failure) return this.rejectedStatus(latest.failure);
    // Absence is not proof of non-delivery: the message may predate durable receipts.
    return { status: "unknown" };
  }

  private rejectedStatus(failure: {
    outcome: "not_submitted" | "rejected";
  }): MessageDeliveryStatus {
    return {
      status: "rejected",
      failure: {
        outcome: failure.outcome,
        message:
          failure.outcome === "not_submitted"
            ? "The message was not submitted. You can retry it."
            : "The provider rejected this message. You can retry it.",
      },
    };
  }

  private async reconcileReceipt(
    key: string,
    fingerprint: string,
    input: SendMessageInput,
  ): Promise<boolean> {
    const existing = this.table.get(key);
    if (!existing && input.requireFailedReceipt) {
      throw new MessageDeliveryError({
        outcome: "not_submitted",
        message: "Permission recovery requires a failed delivery receipt.",
      });
    }
    if (existing) {
      if (existing.fingerprint !== fingerprint)
        throw new MessageDeliveryError({
          outcome: "not_submitted",
          message: "agent_request_key_conflict",
        });
      if (existing.state === "completed") {
        await input.onCompleted?.().catch(() => undefined);
        return true;
      }
      // A provider may have accepted the message before its receipt was committed.
      if (await input.isAccepted?.()) {
        this.table.save(key, { ...existing, state: "completed" });
        await input.onCompleted?.().catch(() => undefined);
        return true;
      }
      if (!existing.failure)
        throw new MessageDeliveryError({
          outcome: "unknown",
          message: "agent_request_outcome_unknown",
        });
      if (input.requireFailedReceipt && existing.failure.recovery !== "choose_codex_permissions")
        throw new MessageDeliveryError({
          outcome: "not_submitted",
          message: "This receipt did not fail because of a missing Codex profile.",
        });
    }
    return false;
  }

  private async sendOnce(key: string, input: SendMessageInput): Promise<void> {
    const fingerprint = messageFingerprint(input.request);
    if (await this.reconcileReceipt(key, fingerprint, input)) return;
    const receipt = { fingerprint, agentId: input.agentId };
    let pending: Promise<void> | null = null;
    try {
      const outcome = await input.send(() => {
        pending ??= Promise.resolve().then(() =>
          this.table.save(key, { ...receipt, state: "pending" }),
        );
        return pending.catch((cause) => {
          throw new MessageDeliveryError({ outcome: "not_submitted", cause });
        });
      });
      if (outcome === "queued") return;
    } catch (error) {
      if (!(await input.isAccepted?.())) {
        const outcome = deliveryFailureOutcome(error, pending ? "unknown" : "not_submitted");
        if (outcome !== "unknown") {
          this.table.save(key, {
            ...receipt,
            state: "pending",
            failure: {
              outcome,
              ...(!pending && error instanceof MissingCodexProfile
                ? { recovery: "choose_codex_permissions" }
                : {}),
            },
          });
        }
        if (error instanceof MessageDeliveryError && error.deliveryOutcome === outcome) throw error;
        throw new MessageDeliveryError({ outcome, cause: error });
      }
    }
    this.table.save(key, { ...receipt, state: "completed" });
    await input.onCompleted?.().catch(() => undefined);
  }
}

// Preserve the existing on-disk identity and shape across daemon upgrades.
function receiptKey(input: { agentId: string; messageId: string }): string {
  return messageFingerprint(["send", input.agentId, input.messageId]);
}
