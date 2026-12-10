import { expect, test } from "vitest";
import { hashDaemonPassword } from "./auth.js";
import { readLocalCredential } from "./local-credential.js";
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
  const connect = async (
    cid: string,
    clientType: "browser" | "mobile" | "cli" = "browser",
    options: Partial<ConstructorParameters<typeof DaemonClient>[0]> = {},
  ) => {
    const client = new DaemonClient({
      url: `ws://127.0.0.1:${daemon.port}/ws`,
      clientId: cid,
      clientType,
      password,
      ...options,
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

    const desktopInfo = desktop.observeEvents(["status.server_info"]);
    await desktopInfo.ready;
    const sameIdCli = await connect(clientId, "cli");
    const cliInfo = sameIdCli.observeEvents(["status.server_info"]);
    await cliInfo.ready;
    expect(sameIdCli.getLastServerInfoMessage()?.features?.loopPresence).toBe(false);

    expect(await read()).toMatchObject({ timeZone: "Asia/Tokyo" });

    // A password removal rebroadcasts server info separately to the two sockets.
    await desktop.setDaemonPassword({ password: null, currentPassword: password });
    await expect.poll(() => desktop.getLastServerInfoMessage()?.passwordConfigured).toBe(false);
    await desktop.setDaemonPassword({ password });
    await expect.poll(() => desktop.getLastServerInfoMessage()?.features?.loopPresence).toBe(true);
    await expect.poll(() => sameIdCli.getLastServerInfoMessage()?.passwordConfigured).toBe(true);
    expect(sameIdCli.getLastServerInfoMessage()?.features?.loopPresence).toBe(false);
    expect(await read()).toMatchObject({ timeZone: "Asia/Tokyo" });
    await sameIdCli.close();
    expect(await read()).toMatchObject({ timeZone: "Asia/Tokyo" });

    const limited = await connect(clientId, "browser", { sessionPermissions: [] });
    expect(limited.getLastServerInfoMessage()?.features?.loopPresence).toBe(false);
    expect(await read()).toMatchObject({ timeZone: "Asia/Tokyo" });
    await limited.close();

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
    await expect.poll(read).toEqual(UNKNOWN_LOOP_PRESENCE);

    const reconnected = await connect(clientId);
    reconnected.sendHeartbeat({ ...heartbeat, lastActivityAt: new Date().toISOString() });
    await reconnected.ping();
    expect(await read()).toEqual(UNKNOWN_LOOP_PRESENCE);
  } finally {
    await Promise.all(clients.map((client) => client.close()));
    await daemon.close();
  }
});

test("an enrolled local socket starts reporting when a password is configured without reconnecting", async () => {
  const token = "synthetic-presence-read-capability";
  const clientId = "cid_localenrollment";
  const daemon = await createTestPaseoDaemon({
    loopPresence: loadLoopPresenceConfig({
      PASEO_LOOP_PRESENCE_CLIENT_IDS: clientId,
      PASEO_LOOP_PRESENCE_READ_TOKEN: token,
    }),
  });
  const url = `http://127.0.0.1:${daemon.port}`;
  const client = new DaemonClient({
    url: `ws://127.0.0.1:${daemon.port}/ws`,
    clientId,
    clientType: "browser",
    localCredential: () => readLocalCredential(daemon.paseoHome),
    reconnect: { enabled: false },
  });
  const read = () =>
    fetch(`${url}/api/loop-presence`, { headers: { Authorization: `Bearer ${token}` } });
  try {
    await client.connect();
    const status = client.observeEvents(["status.server_info"]);
    await status.ready;
    expect(client.getLastServerInfoMessage()?.localCredentialAuth).toBe(true);
    expect(client.getLastServerInfoMessage()?.features?.loopPresence).toBe(false);
    expect((await read()).status).toBe(404);

    await client.setDaemonPassword({ password: "synthetic-admission-password" });
    await expect.poll(() => client.getLastServerInfoMessage()?.features?.loopPresence).toBe(true);
    const now = new Date().toISOString();
    client.sendHeartbeat({
      deviceType: "web",
      focusedAgentId: null,
      appVisible: true,
      lastActivityAt: now,
      lastInputAt: now,
      clientTimeZone: "Asia/Tokyo",
    });
    await client.ping();
    const response = await read();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      engagedInPaseo: "active",
      timeZone: "Asia/Tokyo",
    });
  } finally {
    await client.close();
    await daemon.close();
  }
});
