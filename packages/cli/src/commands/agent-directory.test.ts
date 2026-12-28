import { expect, it, vi } from "vitest";
import type { DaemonClientCore } from "@getpaseo/client/node/lean";
import { listAcrossHosts } from "../utils/list-hosts.js";
import { render } from "../output/render.js";

const daemonTarget = { kind: "endpoint" as const, host: "example.test:12345" };

it("releases routes before starting more reads and keeps duplicate ids distinct across hosts", async () => {
  const hosts = Array.from({ length: 80 }, (_, i) => ({
    serverId: "server-" + i,
    status: "online",
  }));
  const close = vi.fn();
  const origin = {
    listHosts: async () => ({
      self: { serverId: "local" },
      hosts: [...hosts, { serverId: "offline", status: "offline" }],
    }),
    close,
  } as unknown as DaemonClientCore;
  let open = 0;
  let peak = 0;
  const warn = vi.spyOn(process.stderr, "write").mockReturnValue(true);
  try {
    const result = await listAcrossHosts(
      { daemonTarget },
      async () => ({
        type: "list",
        data: [{ id: "same" }],
        schema: { idField: "id", columns: [] },
      }),
      async () => origin,
      (_, serverId) =>
        ({
          async connect() {
            peak = Math.max(peak, ++open);
            if (serverId === "server-0") throw new Error("private failure");
          },
          getLastServerInfoMessage: () => ({
            serverId: serverId === "server-1" ? "wrong" : serverId,
          }),
          async close() {
            await Promise.resolve();
            open--;
          },
        }) as unknown as DaemonClientCore,
    );
    expect(peak).toBeLessThanOrEqual(16);
    expect(open).toBe(0);
    expect(close).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledWith('Unavailable hosts: ["offline","server-0","server-1"]\n');
    expect(render(result, { quiet: true }).split("\n")).toEqual([
      "local:same",
      ...hosts.slice(2).map((h) => h.serverId + ":same"),
    ]);
    expect(JSON.parse(render(result, { format: "json" }))[1]).toEqual({
      serverId: "server-2",
      id: "same",
    });
  } finally {
    warn.mockRestore();
  }
});
