import { AsyncLocalStorage } from "node:async_hooks";
import { MessageDeliveryError } from "../../message-receipts/outcome.js";

export const codexProfileModes = { ":read-only": "read-only", ":workspace": "auto" } as const;

export class MissingCodexProfile extends MessageDeliveryError {
  constructor(cause: unknown) {
    super({ outcome: "not_submitted", cause });
  }
}

// Keep consent local to one direct send, including when agent initialization
// runs through the manager's shared load path. Never persist a pending choice.
const selection = new AsyncLocalStorage<{
  agentId: string;
  profile: ":read-only" | ":workspace";
  consumed: boolean;
}>();

export async function withResumeProfile<T>(
  agentId: string,
  profile: ":read-only" | ":workspace",
  send: () => Promise<T>,
) {
  const choice = { agentId, profile, consumed: false };
  try {
    return await selection.run(choice, send);
  } finally {
    // Detached provider work may outlive the original request.
    choice.consumed = true;
  }
}

function missingProfile(error: unknown) {
  return (
    error instanceof Error && error.message.includes("Could not load saved permission profile")
  );
}

export function requireProfileApplied(agentId: string) {
  const choice = selection.getStore();
  if (choice && choice.agentId === agentId && !choice.consumed) {
    throw new MessageDeliveryError({
      outcome: "not_submitted",
      message: "This session has already resumed. Check its current permissions before retrying.",
    });
  }
}

export async function resumeWithProfile<T>(
  agentId: string | undefined,
  supported: boolean,
  resume: (permissions?: string) => Promise<T>,
  configuredSandbox?: string,
  nativeSandbox?: string,
): Promise<T> {
  try {
    return await resume();
  } catch (error) {
    if (!missingProfile(error)) throw error;
    if (!supported) {
      throw new MessageDeliveryError({
        outcome: "not_submitted",
        message: "Update Codex to 0.178.0 or newer or restore the saved permission profile.",
        cause: error,
      });
    }
    const choice = selection.getStore();
    if (!choice || choice.agentId !== agentId || choice.consumed)
      throw new MissingCodexProfile(error);
    // Explicit host sandbox settings take precedence over the mode at turn/start.
    const requestedSandbox = choice.profile === ":read-only" ? "read-only" : "workspace-write";
    if (
      [configuredSandbox, nativeSandbox].some(
        (value) => value !== undefined && value !== requestedSandbox,
      )
    ) {
      throw new MissingCodexProfile(
        new Error(
          nativeSandbox === "unknown"
            ? "Could not verify the Codex sandbox. Check the host configuration before retrying."
            : "The selected permissions conflict with the Codex sandbox configured on this host.",
        ),
      );
    }
    choice.consumed = true;
    try {
      return await resume(choice.profile);
    } catch (cause) {
      if (missingProfile(cause)) throw new MissingCodexProfile(cause);
      throw new MessageDeliveryError({ outcome: "not_submitted", cause });
    }
  }
}
