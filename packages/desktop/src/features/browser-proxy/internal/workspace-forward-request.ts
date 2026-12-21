import { z } from "zod";

const forwardId = z.string().min(1).max(255);
const forwardScope = z.object({ serverId: forwardId, workspaceId: forwardId });
const forwardEndpoint = z.object({
  terminalId: forwardId,
  port: z.number().int().min(1).max(65535),
});
export const forwardRequest = z.discriminatedUnion("action", [
  forwardScope.extend({ ...forwardEndpoint.shape, action: z.literal("get") }),
  forwardScope.extend({ ...forwardEndpoint.shape, action: z.literal("stop") }),
  forwardScope.extend({
    ...forwardEndpoint.shape,
    action: z.literal("start"),
    target: z.unknown(),
  }),
  forwardScope.extend({
    action: z.literal("prune"),
    endpoints: z.array(forwardEndpoint).max(4096),
  }),
]);
