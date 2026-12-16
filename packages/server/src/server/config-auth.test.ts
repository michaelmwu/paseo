import { createHash } from "node:crypto";
import { mkdir, mkdtemp, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, test } from "vitest";

import { loadConfig } from "./config.js";
import { isBearerTokenValidAsync } from "./auth.js";
import { daemonLaunchEnvironment } from "./config-environment.js";
import { canReadLoopPresence } from "./loop-presence.js";

const roots: string[] = [];
const CONFIG_PASSWORD_HASH = "$2b$12$OLxyuuP9uLK30Uzc4wQX0O6liuU/Q1t5P2b0Ebf36mULvpVK3DRZW";

async function createPaseoHome(config: unknown): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "paseo-config-auth-"));
  roots.push(root);
  const paseoHome = path.join(root, ".paseo");
  await mkdir(paseoHome, { recursive: true });
  await writeFile(path.join(paseoHome, "config.json"), JSON.stringify(config, null, 2));
  return paseoHome;
}

describe("daemon auth config", () => {
  afterEach(async () => {
    await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
  });

  test("loads optional auth password hash from config.json", async () => {
    const paseoHome = await createPaseoHome({
      version: 1,
      daemon: {
        auth: { password: CONFIG_PASSWORD_HASH },
      },
    });

    const config = loadConfig(paseoHome, { env: {} });

    expect(config.auth?.password).toBe(CONFIG_PASSWORD_HASH);
    expect(
      await isBearerTokenValidAsync({ password: config.auth?.password, token: "correct-password" }),
    ).toBe(true);
  });

  test("loads hash-only Loop enrollment in a managed launch and environment enrollment for deployments", async () => {
    const token = "synthetic-managed-presence-capability";
    const clientIds = ["cid_desktopenrolled"];
    const persisted = await createPaseoHome({
      version: 1,
      daemon: {
        auth: { password: CONFIG_PASSWORD_HASH },
        loopPresence: {
          clientIds,
          readTokenSha256: createHash("sha256").update(token).digest("hex"),
        },
      },
    });
    const runtime = {
      PASEO_PASSWORD: "synthetic-env-password",
      PASEO_LOOP_PRESENCE_CLIENT_IDS: "cid_remoteenrolled",
      PASEO_LOOP_PRESENCE_READ_TOKEN: token,
    };
    const env = daemonLaunchEnvironment({
      env: runtime,
      home: persisted,
      mode: "managed",
      desktopManaged: true,
    });
    expect(env.PASEO_LOOP_PRESENCE_READ_TOKEN).toBeUndefined();
    const managed = loadConfig(persisted, { env });
    expect(managed.auth?.password).toBe(CONFIG_PASSWORD_HASH);
    expect(managed.loopPresence?.clientIds).toEqual(clientIds);
    expect(managed.loopPresence && canReadLoopPresence(managed.loopPresence, token)).toBe(true);

    const deployment = loadConfig(persisted, { env: runtime });
    expect(deployment.loopPresence?.clientIds).toEqual(["cid_remoteenrolled"]);
    expect(
      loadConfig(persisted, { env: { PASEO_LOOP_PRESENCE_READ_TOKEN: token } }).loopPresence,
    ).toBeUndefined();
  });

  test("lets PASEO_PASSWORD override config.json auth password hash", async () => {
    const paseoHome = await createPaseoHome({
      version: 1,
      daemon: {
        auth: { password: CONFIG_PASSWORD_HASH },
      },
    });

    const config = loadConfig(paseoHome, {
      env: { PASEO_PASSWORD: "from-env" },
    });

    expect(config.auth?.password).not.toBe(CONFIG_PASSWORD_HASH);
    expect(config.auth?.password).toMatch(/^\$2[aby]\$12\$/);
    expect(
      await isBearerTokenValidAsync({ password: config.auth?.password, token: "from-env" }),
    ).toBe(true);
  });

  test.each([undefined, ""])("treats %j as unset and keeps the persisted hash", async (value) => {
    const paseoHome = await createPaseoHome({
      version: 1,
      daemon: { auth: { password: CONFIG_PASSWORD_HASH } },
    });
    const config = loadConfig(paseoHome, { env: { PASEO_PASSWORD: value } });
    expect(config.auth).toEqual({ password: CONFIG_PASSWORD_HASH, managedByEnv: false });
  });

  test("leaves auth disabled when PASEO_PASSWORD is empty and nothing is persisted", async () => {
    const paseoHome = await createPaseoHome({ version: 1 });
    expect(loadConfig(paseoHome, { env: { PASEO_PASSWORD: "" } }).auth).toBeUndefined();
  });

  test.each([" ", "   ", "\t\n"])(
    "rejects whitespace-only PASEO_PASSWORD %j instead of running without a password",
    async (value) => {
      const paseoHome = await createPaseoHome({ version: 1 });
      expect(() => loadConfig(paseoHome, { env: { PASEO_PASSWORD: value } })).toThrow(
        expect.objectContaining({ variable: "PASEO_PASSWORD", reason: "whitespace_only" }),
      );
    },
  );

  test("accepts a password of exactly 72 UTF-8 bytes", async () => {
    const paseoHome = await createPaseoHome({ version: 1 });
    const config = loadConfig(paseoHome, { env: { PASEO_PASSWORD: "a".repeat(72) } });
    expect(config.auth?.managedByEnv).toBe(true);
  });

  test("accepts a PASEO_PASSWORD over 72 UTF-8 bytes", async () => {
    const paseoHome = await createPaseoHome({ version: 1 });
    // Long generated secrets (for example `openssl rand -hex 64`) have always been accepted.
    const config = loadConfig(paseoHome, { env: { PASEO_PASSWORD: "a".repeat(128) } });
    expect(config.auth?.managedByEnv).toBe(true);
    expect(config.auth?.password).toEqual(expect.any(String));
  });
});
