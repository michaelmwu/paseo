import type { Page, WebSocketRoute } from "@playwright/test";
import { daemonWsRoutePattern } from "./daemon-port";
import { parseWsJsonFrame } from "./ws-frames";

type WebSocketMessage = string | Buffer;

interface SendAgentMessageRequest {
  type: "send_agent_message_request";
  requestId: string;
  text: unknown;
  attachments: unknown;
  agentId: string;
  codexResumeProfile?: unknown;
  messageId?: string;
  /** Absent when the client sends into an idle agent. */
  activeTurnBehavior?: string;
}

function readSendRequest(message: WebSocketMessage): SendAgentMessageRequest | null {
  const envelope = parseWsJsonFrame<{
    type?: unknown;
    message?: Record<string, unknown>;
  }>(message);
  if (!envelope) return null;
  const request = envelope.type === "session" ? envelope.message : null;
  if (
    request?.type !== "send_agent_message_request" ||
    typeof request.requestId !== "string" ||
    typeof request.agentId !== "string"
  ) {
    return null;
  }
  return {
    type: "send_agent_message_request",
    requestId: request.requestId,
    codexResumeProfile: request.codexResumeProfile,
    text: request.text,
    attachments: request.attachments,
    agentId: request.agentId,
    messageId: typeof request.messageId === "string" ? request.messageId : undefined,
    activeTurnBehavior:
      typeof request.activeTurnBehavior === "string" ? request.activeTurnBehavior : undefined,
  };
}

export async function gateNextAgentMessage(page: Page) {
  let loseAcknowledgement = false;
  const checks: string[] = [];
  let serverSocket: WebSocketRoute | null = null;
  let browserSocket: WebSocketRoute | null = null;
  const heldMessages: Array<WebSocketMessage | null> = [];
  const requests: SendAgentMessageRequest[] = [];
  const requestWaiters = new Set<() => void>();

  await page.routeWebSocket(daemonWsRoutePattern(), (ws) => {
    browserSocket = ws;
    const server = ws.connectToServer();
    serverSocket = server;

    ws.onMessage((message) => {
      const request = readSendRequest(message);
      if (request) {
        heldMessages.push(message);
        requests.push(request);
        for (const resolve of requestWaiters) resolve();
        requestWaiters.clear();
        return;
      }
      const rpc = parseWsJsonFrame<{ message?: { type: string; messageId: string } }>(
        message,
      )?.message;
      if (rpc?.type === "agent.message.get_delivery_status.request") checks.push(rpc.messageId);
      server.send(message);
    });

    server.onMessage((message) => {
      if (loseAcknowledgement) {
        const envelope = parseWsJsonFrame<{
          message?: { type: string; payload: { requestId: string; accepted: boolean } };
        }>(message);
        const response = envelope?.message;
        if (
          response?.type === "send_agent_message_response" &&
          response.payload.accepted &&
          response.payload.requestId === requests[0]?.requestId
        ) {
          loseAcknowledgement = false;
          Object.assign(response.payload, {
            accepted: false,
            deliveryOutcome: "unknown",
            error: "Acknowledgement lost",
          });
          ws.send(JSON.stringify(envelope));
          return;
        }
      }
      ws.send(message);
    });
  });

  let nextIndex = 0;

  const waitForRequest = async (count = 1): Promise<SendAgentMessageRequest> => {
    while (requests.length < count) {
      await new Promise<void>((resolve) => requestWaiters.add(resolve));
    }
    return requests[count - 1];
  };

  const accept = (index = 0) => {
    const heldMessage = heldMessages[index];
    if (!serverSocket || !heldMessage) {
      throw new Error("No held send-agent-message request to accept");
    }
    serverSocket.send(heldMessage);
    heldMessages[index] = null;
  };

  return {
    waitForRequest,
    requestCount: () => requests.length,
    checks,
    acceptWithoutAcknowledgement() {
      loseAcknowledgement = true;
      accept();
    },
    accept,
    async waitForNext() {
      const index = nextIndex;
      nextIndex += 1;
      const request = await waitForRequest(index + 1);
      return {
        request,
        accept: () => accept(index),
      };
    },
    // A simulated rejection never created a real negative receipt. Its retry
    // needs a matching simulated acknowledgement from the same socket.
    acknowledge(index: number) {
      const request = requests[index];
      if (!browserSocket || !heldMessages[index] || !request)
        throw new Error("No held message to acknowledge");
      heldMessages[index] = null;
      browserSocket.send(
        JSON.stringify({
          type: "session",
          message: {
            type: "send_agent_message_response",
            payload: {
              requestId: request.requestId,
              agentId: request.agentId,
              messageId: request.messageId,
              accepted: true,
              error: null,
            },
          },
        }),
      );
    },
    reject(input: {
      recovery?: "choose_codex_permissions";
      index?: number;
      outcome: "not_submitted" | "rejected" | "unknown";
    }) {
      const index = input.index ?? 0;
      const request = requests[index];
      if (!browserSocket || !heldMessages[index] || !request)
        throw new Error("No held message to reject");
      heldMessages[index] = null;
      browserSocket.send(
        JSON.stringify({
          type: "session",
          message: {
            type: "send_agent_message_response",
            payload: {
              requestId: request.requestId,
              agentId: request.agentId,
              accepted: false,
              error: "Submission failed in recovery test",
              deliveryOutcome: input.outcome,
              recovery: input.recovery,
            },
          },
        }),
      );
    },
    async disconnect(): Promise<void> {
      if (!browserSocket) throw new Error("No browser daemon socket to disconnect");
      await browserSocket.close({ code: 1008, reason: "Dropped by submission test." });
    },
  };
}
