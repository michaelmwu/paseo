import net from "node:net";
import { expect, it, vi } from "vitest";
import { startLocalForward } from "./local-forward.js";

it.each(["EACCES", "EADDRINUSE"])("uses a free loopback port after %s", async (code) => {
  const listen = vi
    .spyOn(net.Server.prototype, "listen")
    .mockImplementationOnce(function (this: net.Server) {
      queueMicrotask(() => this.emit("error", Object.assign(new Error("Bind failed"), { code })));
      return this;
    });
  try {
    const forward = await startLocalForward({
      remotePort: 80,
      verifyOwner: async () => false,
      connect: async () => {},
    });
    try {
      expect(forward.port).toBeGreaterThan(0);
      expect(listen.mock.calls.map(([options]) => options)).toEqual([
        { host: "127.0.0.1", port: 80, exclusive: true },
        { host: "127.0.0.1", port: 0, exclusive: true },
      ]);
    } finally {
      await forward.close();
    }
  } finally {
    listen.mockRestore();
  }
});
