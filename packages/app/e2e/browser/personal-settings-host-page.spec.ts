import type { Page } from "@playwright/test";

import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { DaemonClient } from "@getpaseo/client/internal/daemon-client";
import { WSOutboundMessageSchema } from "@getpaseo/protocol/messages";
import { connectDaemonClient } from "../support/helpers/daemon-client-loader";
import { expect, test } from "../support/fixtures";
import { openSettings } from "../support/helpers/app";
import { getE2EDaemonPort, wsRoutePatternForPort } from "../support/helpers/daemon-port";
import { TEST_HOST_LABEL } from "../support/helpers/daemon-registry";
import { startIsolatedHostDaemon } from "../support/helpers/isolated-host-daemon";
import { getServerId } from "../support/helpers/server-id";
import {
  openSettingsHost,
  openHostSection,
  seedSavedSettingsHosts,
  selectSettingsHost,
} from "../support/helpers/settings";

async function holdInstructionPolicy(page: Page, port: string) {
  let releasePolicy = false;
  let fetchedWorkspaces = false;
  const heldResponses: (() => void)[] = [];
  await page.routeWebSocket(wsRoutePatternForPort(port), (browser) => {
    const server = browser.connectToServer();
    server.onMessage((message) => {
      if (typeof message === "string" && message.includes('"fetch_workspaces_response"')) {
        fetchedWorkspaces = true;
      }
      if (typeof message === "string" && message.includes('"host.instructions.manage.response"')) {
        const frame = WSOutboundMessageSchema.parse(JSON.parse(message));
        if (
          frame.type === "session" &&
          frame.message.type === "host.instructions.manage.response"
        ) {
          frame.message.payload.requests = ["Build review", "Release review"].map(
            (agentTitle, index) => ({
              id: `00000000-0000-4000-8000-00000000000${index}`,
              sourceId: "test-instruction-sender",
              workspaceId: "receiving-workspace",
              agentId: `conversation-${index}`,
              agentTitle,
              prompt: "Run the local checks",
            }),
          );
          const sendResponse = () => browser.send(JSON.stringify(frame));
          if (releasePolicy) sendResponse();
          else heldResponses.push(sendResponse);
          return;
        }
      }
      browser.send(message);
    });
  });
  return {
    responsesHeld: () => heldResponses.length,
    workspacesFetched: () => fetchedWorkspaces,
    release() {
      releasePolicy = true;
      for (const send of heldResponses.splice(0)) send();
    },
  };
}

async function omitHostInstructionCapability(page: Page, port: string) {
  await page.routeWebSocket(wsRoutePatternForPort(port), (browser) => {
    const server = browser.connectToServer();
    server.onMessage((message) => {
      if (typeof message === "string" && message.includes('"server_info"')) {
        const frame = WSOutboundMessageSchema.parse(JSON.parse(message));
        if (
          frame.type === "session" &&
          frame.message.type === "status" &&
          frame.message.payload.status === "server_info" &&
          frame.message.payload.features
        ) {
          Reflect.deleteProperty(
            frame.message.payload.features,
            "hostInstructionWorkspacePolicies",
          );
          browser.send(JSON.stringify(frame));
          return;
        }
      }
      browser.send(message);
    });
  });
}

test.describe("Settings host page", () => {
  test("instruction overrides wait for the saved policies", async ({ page }) => {
    const serverId = getServerId();
    const port = getE2EDaemonPort();
    const hydration = await holdInstructionPolicy(page, port);
    await seedSavedSettingsHosts(page, [
      { serverId, label: TEST_HOST_LABEL, endpoint: `127.0.0.1:${port}` },
      { serverId: "test-instruction-sender", label: "Instruction sender", endpoint: "127.0.0.1:1" },
    ]);
    await page.reload();
    await openSettings(page);
    await openSettingsHost(page, serverId);
    await openHostSection(page, serverId, "devices");
    await expect.poll(hydration.responsesHeld).toBeGreaterThan(0);
    await expect.poll(hydration.workspacesFetched).toBe(true);
    await page.getByTestId("host-instruction-source").click();
    await page.getByText("Instruction sender", { exact: true }).last().click();
    await expect(page.getByTestId("host-instruction-policy")).toBeDisabled();
    await expect(page.getByTestId("host-instruction-workspace")).toBeDisabled();

    hydration.release();
    await expect(page.getByTestId("host-instruction-policy")).toBeEnabled();
    await expect(page.getByTestId("host-instruction-workspace")).toBeEnabled();
    const instructions = page.getByTestId("host-instructions-section");
    await expect(instructions.getByText(/Instruction sender is offline/)).toBeVisible();
    await expect(
      instructions.getByRole("button", { name: "Save instruction policy" }),
    ).toBeDisabled();
    await expect(instructions.getByText("Build review · conversation-0")).toBeVisible();
    await expect(instructions.getByText("Release review · conversation-1")).toBeVisible();
    await expect(instructions.getByText("Run the local checks", { exact: true })).toHaveCount(2);
    const deny = instructions.getByRole("button", { name: "Deny", exact: true }).first();
    await deny.click();
    await expect(
      instructions.getByText("Could not update incoming instructions. Try again."),
    ).toBeVisible();
    await expect(instructions.getByText("Instruction does not exist")).toHaveCount(0);
    await expect(deny).toBeEnabled();
  });

  test("shares and revokes workspace activity independently of instructions", async ({
    page,
  }, testInfo) => {
    const readerId = getServerId();
    const receiver = await startIsolatedHostDaemon("srv_e2e_activity_receiver", {
      mutableRelay: { enabled: true },
    });
    const client = await connectDaemonClient<DaemonClient>({
      clientIdPrefix: "activity-summary",
      port: receiver.port,
    });
    try {
      const directory = path.join(receiver.paseoHome, "Release checks");
      await mkdir(directory);
      const { workspace } = await client.createWorkspace({
        source: { kind: "directory", path: directory },
      });
      if (!workspace) throw new Error("Could not create summary workspace");
      await seedSavedSettingsHosts(page, [
        {
          serverId: readerId,
          label: "Build workstation",
          endpoint: `127.0.0.1:${getE2EDaemonPort()}`,
        },
        {
          serverId: receiver.serverId,
          label: "Review host",
          endpoint: `127.0.0.1:${receiver.port}`,
        },
      ]);
      await page.reload();
      await openSettings(page);
      await selectSettingsHost(page, receiver.serverId);
      await openSettingsHost(page, receiver.serverId);
      await openHostSection(page, receiver.serverId, "devices");
      const panel = page.getByTestId("host-activity-summary-panel");
      const share = panel.getByRole("button", { name: "Share activity summary", exact: true });
      await expect(share).toBeDisabled();
      await panel.getByTestId("host-activity-summary-reader").click();
      await page.getByRole("option", { name: "Build workstation", exact: true }).click();
      await panel.getByTestId("host-activity-summary-workspace").click();
      await page.getByRole("option", { name: "Release checks", exact: true }).click();
      await expect(share).toBeEnabled();
      await share.click();
      const revoke = panel.getByRole("button", { name: "Revoke", exact: true });
      await expect(revoke).toBeEnabled();
      expect(await client.manageHostInstructions({ action: "list" })).toMatchObject({
        hostPolicies: [],
        summaryGrants: [{ sourceId: readerId, workspaceId: workspace.id }],
      });
      const screenshot = await panel.screenshot({
        animations: "disabled",
        path: testInfo.outputPath("host-activity-summary.png"),
      });
      await testInfo.attach("Shared activity summary", {
        body: screenshot,
        contentType: "image/png",
      });
      await revoke.click();
      await expect(revoke).toHaveCount(0);
      expect((await client.manageHostInstructions({ action: "list" })).summaryGrants).toEqual([]);
    } finally {
      await client.close();
      await receiver.close();
    }
  });

  test("shows when the sending daemon lacks host instruction support", async ({ page }) => {
    const serverId = getServerId();
    const sender = await startIsolatedHostDaemon("srv_e2e_instruction_sender");
    try {
      await omitHostInstructionCapability(page, String(sender.port));
      await seedSavedSettingsHosts(page, [
        { serverId, label: TEST_HOST_LABEL, endpoint: `127.0.0.1:${getE2EDaemonPort()}` },
        { serverId: sender.serverId, label: "Minibox", endpoint: `127.0.0.1:${sender.port}` },
      ]);
      await page.reload();
      await openSettings(page);
      await openSettingsHost(page, serverId);
      await openHostSection(page, serverId, "devices");

      const instructions = page.getByTestId("host-instructions-section");
      await instructions.getByTestId("host-instruction-source").click();
      await page.getByRole("option", { name: "Minibox", exact: true }).click();
      await expect(instructions.getByText(`Minibox → ${TEST_HOST_LABEL}`)).toBeVisible();
      await expect(
        instructions.getByText(/The daemon on Minibox does not support host instructions/),
      ).toBeVisible();
      await expect(
        instructions.getByRole("button", { name: "Save instruction policy" }),
      ).toBeDisabled();
    } finally {
      await sender.close();
    }
  });
});
