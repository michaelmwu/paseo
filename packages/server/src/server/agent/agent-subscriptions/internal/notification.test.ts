import { expect, test } from "vitest";
import { formatSubscriptionNotificationBody } from "./notification.js";

const failure = {
  targetAgentId: "child",
  title: "Worker",
  reason: "errored",
  lastAssistantMessage: null,
} as const;

test("failed agents point to their activity even without an error", () => {
  expect(formatSubscriptionNotificationBody(failure)).toContain("get_agent_activity");
});

test("a saved system error is not repeated as an error section", () => {
  const error = "Provider could not start";
  const lastAssistantMessage = `[System Error] ${error}\n\ncode: 1`;
  const notice = formatSubscriptionNotificationBody({ ...failure, error, lastAssistantMessage });
  expect(notice.split(error)).toHaveLength(2);
  expect(notice).toContain(lastAssistantMessage);
  expect(notice).toContain("get_agent_activity");
});

test("provider failures keep up to 4000 characters and preserve the truncation notice", () => {
  const error = "x".repeat(4001);
  const notice = formatSubscriptionNotificationBody({ ...failure, error });
  expect(notice).toContain(`Error: ${"x".repeat(4000)}\n[truncated 1 chars]`);
  expect(notice).not.toContain(error);
});
