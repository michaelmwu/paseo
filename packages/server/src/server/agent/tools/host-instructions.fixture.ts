import type { PaseoToolHostDependencies } from "./paseo-tools.js";

export const INSTRUCTION_ID = "00000000-0000-4000-8000-000000000001";

export const hostInstructionsFixture = {
  listDestinations: async () => ({
    targets: [{ destinationId: "receiver", workspaceId: "workspace", agentId: "agent" }],
    nextPages: [{ serverId: "receiver", afterAgentId: "agent" }],
  }),
  listActivitySummaries: async ({ serverId, workspaceId }) => {
    if (!serverId || !workspaceId) {
      return {
        registrations: [{ serverId: "receiver", workspaceId: "workspace" }],
        truncated: false,
      };
    }
    if (workspaceId === "unshared") return { serverId, workspaceId, coverage: "denied" };
    if (workspaceId === "offline") return { serverId, workspaceId, coverage: "unknown" };
    return { serverId, workspaceId, coverage: "available", rows: [], checkpoint: 1 };
  },
  submit: async () => ({
    id: INSTRUCTION_ID,
    state: "awaiting_approval" as const,
    reply: undefined,
    cancellationPending: false,
  }),
  reply: async (_agentId, _sourceId, id) => ({ id }),
  outbox: {
    status: async (id) => ({
      id,
      state: "waiting_for_host" as const,
      reply: undefined,
      cancellationPending: false,
    }),
    cancel: async (id) => ({
      id,
      state: "waiting_for_host" as const,
      reply: undefined,
      cancellationPending: true,
    }),
  },
} satisfies NonNullable<PaseoToolHostDependencies["hostInstructions"]>;
