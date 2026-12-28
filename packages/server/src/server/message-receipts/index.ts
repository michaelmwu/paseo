import { MissingCodexProfile } from "../agent/providers/codex-resume-profile.js";
import { MessageDeliveryError, deliveryFailureOutcome } from "./outcome.js";
import { messageFingerprint } from "./fingerprint.js";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { writeJsonFileAtomic } from "../atomic-file.js";

const ReceiptSchema = z.object({
  fingerprint: z.string(),
  state: z.enum(["pending", "completed"]),
  agentId: z.string(),
  failure: z
    .object({
      recovery: z.literal("choose_codex_permissions").optional(),
      outcome: z.enum(["not_submitted", "rejected"]),
    })
    .optional(),
});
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

/** Owns message delivery receipts; creation is owned by CreationService. */
export class MessageReceipts {
  private readonly pending = new Map<string, Promise<void>>();
  constructor(private readonly directory: string) {}

  send(input: SendMessageInput): Promise<void> {
    // Preserve the existing on-disk identity and shape across daemon upgrades.
    const key = messageFingerprint(["send", input.agentId, input.messageId]);
    return this.exclusive(key, () => this.sendOnce(key, input));
  }

  accept(input: AcceptMessageInput): Promise<void> {
    const key = receiptKey(input);
    return this.exclusive(key, async () => {
      const existing = await readReceipt(this.file(key));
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
          await writeJsonFileAtomic(this.file(key), {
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
    return this.exclusive(key, () =>
      writeJsonFileAtomic(this.file(key), { fingerprint, agentId, state: "completed" }),
    );
  }

  /** One operation per message at a time. */
  private exclusive(key: string, action: () => Promise<void>): Promise<void> {
    const previous = this.pending.get(key);
    const result = (previous ? previous.catch(() => undefined) : Promise.resolve()).then(action);
    this.pending.set(key, result);
    void result
      .finally(() => {
        if (this.pending.get(key) === result) this.pending.delete(key);
      })
      .catch(() => undefined);
    return result;
  }

  private file(key: string): string {
    return path.join(this.directory, `${key}.json`);
  }

  async getStatus(input: MessageDeliveryStatusInput): Promise<MessageDeliveryStatus> {
    const key = messageFingerprint(["send", input.agentId, input.messageId]);
    const existing = await readReceipt(path.join(this.directory, `${key}.json`));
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
    const latest = await readReceipt(path.join(this.directory, `${key}.json`));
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
    file: string,
    fingerprint: string,
    input: SendMessageInput,
  ): Promise<boolean> {
    const existing = await readReceipt(file);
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
        await writeJsonFileAtomic(file, { ...existing, state: "completed" });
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
    const file = path.join(this.directory, `${key}.json`);
    const fingerprint = messageFingerprint(input.request);
    if (await this.reconcileReceipt(file, fingerprint, input)) return;
    const receipt = { fingerprint, agentId: input.agentId };
    let pending: Promise<void> | null = null;
    try {
      const outcome = await input.send(() => {
        pending ??= writeJsonFileAtomic(file, { ...receipt, state: "pending" });
        return pending.catch((cause) => {
          throw new MessageDeliveryError({ outcome: "not_submitted", cause });
        });
      });
      if (outcome === "queued") return;
    } catch (error) {
      if (!(await input.isAccepted?.())) {
        const outcome = deliveryFailureOutcome(error, pending ? "unknown" : "not_submitted");
        if (outcome !== "unknown") {
          await writeJsonFileAtomic(file, {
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
    await writeJsonFileAtomic(file, { ...receipt, state: "completed" });
    await input.onCompleted?.().catch(() => undefined);
  }
}

// Preserve the existing on-disk identity and shape across daemon upgrades.
function receiptKey(input: { agentId: string; messageId: string }): string {
  return messageFingerprint(["send", input.agentId, input.messageId]);
}

async function readReceipt(file: string): Promise<z.infer<typeof ReceiptSchema> | null> {
  try {
    return ReceiptSchema.parse(JSON.parse(await readFile(file, "utf8")));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return null;
    throw error;
  }
}
