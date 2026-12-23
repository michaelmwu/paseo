import { expect, test } from "vitest";
import { hashDaemonPassword } from "./auth.js";
import { loadLoopPresenceConfig, UNKNOWN_LOOP_PRESENCE } from "./loop-presence.js";
import { DaemonClient } from "./test-utils/daemon-client.js";
import { createTestPaseoDaemon } from "./test-utils/paseo-daemon.js";

test("the local watcher sees only enrolled live sockets and a reconnect starts without evidence", async () => {
  const password = "synthetic-daemon-password";
  const token = "synthetic-presence-read-capability";
  const clientId = "cid_enrolledclient";
  const secondId = "cid_enrolledmobile";
  const daemon = await createTestPaseoDaemon({
    auth: { password: hashDaemonPassword(password) },
    loopPresence: loadLoopPresenceConfig({
      PASEO_LOOP_PRESENCE_CLIENT_IDS: [clientId, secondId].join(","),
      PASEO_LOOP_PRESENCE_READ_TOKEN: token,
    }),
  });
  const base = `http://127.0.0.1:${daemon.port}`;
  const clients: DaemonClient[] = [];
  const connect = async (cid: string, clientType: "browser" | "mobile" | "cli" = "browser") => {
    const client = new DaemonClient({
      url: `ws://127.0.0.1:${daemon.port}/ws`,
      clientId: cid,
      clientType,
      password,
    });
    clients.push(client);
    await client.connect();
    return client;
  };
  const read = async () => {
    const response = await fetch(`${base}/api/loop-presence`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    return response.json();
  };
  const heartbeat = { deviceType: "web" as const, focusedAgentId: null, appVisible: true };
  const timestamp = new Date().toISOString();
  try {
    const unauthorized = await fetch(`${base}/api/loop-presence`, {
      headers: { Authorization: `Bearer ${password}` },
    });
    expect(unauthorized.status).toBe(404);
    const browser = await fetch(`${base}/api/loop-presence`, {
      headers: { Authorization: `Bearer ${token}`, Origin: base },
    });
    expect(browser.status).toBe(404);

    const outsider = await connect("cid_unenrolledclient");
    outsider.sendHeartbeat({
      ...heartbeat,
      lastActivityAt: timestamp,
      lastInputAt: timestamp,
      clientTimeZone: "UTC",
    });
    await outsider.ping();
    expect(await read()).toEqual(UNKNOWN_LOOP_PRESENCE);

    const automation = await connect(clientId, "cli");
    expect(automation.getLastServerInfoMessage()?.features?.loopPresence).toBe(false);
    automation.sendHeartbeat({
      ...heartbeat,
      lastActivityAt: timestamp,
      lastInputAt: timestamp,
      clientTimeZone: "UTC",
    });
    await automation.ping();
    expect(await read()).toEqual(UNKNOWN_LOOP_PRESENCE);
    await automation.close();

    const desktop = await connect(clientId);
    expect(desktop.getLastServerInfoMessage()?.features?.loopPresence).toBe(true);
    desktop.sendHeartbeat({ ...heartbeat, lastActivityAt: timestamp });
    await desktop.ping();
    expect(await read()).toEqual(UNKNOWN_LOOP_PRESENCE);
    desktop.sendHeartbeat({
      ...heartbeat,
      lastActivityAt: timestamp,
      lastInputAt: timestamp,
      clientTimeZone: "Asia/Tokyo",
    });
    await desktop.ping();
    expect(await read()).toMatchObject({
      atDevice: "active",
      engagedInPaseo: "active",
      timeZone: "Asia/Tokyo",
    });

    const mobile = await connect(secondId, "mobile");
    const later = new Date().toISOString();
    mobile.sendHeartbeat({
      ...heartbeat,
      deviceType: "mobile",
      lastActivityAt: later,
      lastInputAt: later,
      clientTimeZone: "America/New_York",
    });
    await mobile.ping();
    expect(await read()).toMatchObject({ timeZone: "America/New_York" });

    const duplicate = await connect(clientId);
    expect(await read()).toEqual(UNKNOWN_LOOP_PRESENCE);
    await duplicate.close();
    await mobile.close();
    await desktop.close();
    await expect.poll(read, { timeout: 10000 }).toEqual(UNKNOWN_LOOP_PRESENCE);

    const reconnected = await connect(clientId);
    reconnected.sendHeartbeat({ ...heartbeat, lastActivityAt: new Date().toISOString() });
    await reconnected.ping();
    expect(await read()).toEqual(UNKNOWN_LOOP_PRESENCE);
  } finally {
    await Promise.all(clients.map((client) => client.close()));
    await daemon.close();
  }
});
