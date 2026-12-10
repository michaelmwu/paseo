import { expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createClientActivityTracker, type HeartbeatPayload } from "./client-activity-tracker";
import { subscribeWebUserActivity } from "./web-user-activity";

it("distinguishes trusted browser input from focus and synthetic DOM events", async () => {
  const heartbeats: HeartbeatPayload[] = [];
  let now = Date.parse("2026-12-10T00:00:00.000Z");
  const tracker = createClientActivityTracker({
    client: {
      isConnected: true,
      sendHeartbeat: (payload) => {
        heartbeats.push(payload);
      },
    },
    deviceType: "web",
    initialAppVisible: true,
    initialFocusedAgentId: null,
    initialFocusedTerminalId: null,
    now: () => now,
    isLoopPresenceEnabled: () => true,
    getTimeZone: () => "Asia/Tokyo",
  });
  const unsubscribe = subscribeWebUserActivity(window, tracker.recordAppInput);
  const button = document.createElement("button");
  button.textContent = "Presence fixture control";
  const editor = document.createElement("textarea");
  document.body.append(button, editor);
  try {
    editor.focus();
    let trustedTextEdit = false;
    editor.addEventListener("input", (event) => {
      trustedTextEdit = event.isTrusted;
    });
    expect(document.execCommand("insertText", false, "scripted")).toBe(true);
    expect(trustedTextEdit).toBe(true);
    button.focus();
    window.dispatchEvent(new FocusEvent("focus"));
    button.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true }));
    tracker.sendHeartbeat();
    expect(heartbeats.at(-1)?.lastInputAt).toBeUndefined();

    await userEvent.click(page.getByRole("button", { name: "Presence fixture control" }));
    tracker.sendHeartbeat();
    const inputAt = new Date(now).toISOString();
    expect(heartbeats.at(-1)).toMatchObject({ lastInputAt: inputAt, clientTimeZone: "Asia/Tokyo" });

    now += 10_000;
    button.blur();
    button.focus();
    tracker.sendHeartbeat();
    expect(heartbeats.at(-1)?.lastInputAt).toBe(inputAt);

    editor.addEventListener("keydown", (event) => event.stopPropagation());
    editor.focus();
    await userEvent.keyboard("a");
    tracker.sendHeartbeat();
    expect(heartbeats.at(-1)?.lastInputAt).toBe(new Date(now).toISOString());
    expect(heartbeats.at(-1)?.lastActivityAt).toBe(inputAt);
  } finally {
    unsubscribe();
    button.remove();
    editor.remove();
  }
});
