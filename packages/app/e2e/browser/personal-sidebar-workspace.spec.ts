import { writeFile } from "node:fs/promises";
import path from "node:path";

import { test, expect } from "../support/fixtures";
import { buildHostWorkspaceRoute } from "@/utils/host-routes";
import { expectExplorerEntryVisible } from "../support/helpers/file-explorer";
import { gotoAppShell } from "../support/helpers/app";
import { addConnectedHostsAndReload } from "../support/helpers/hosts";
import { startIsolatedHostDaemon } from "../support/helpers/isolated-host-daemon";

import { seedWorkspace } from "../support/helpers/seed-client";

import { ensureWorkspaceAgentPaneVisible } from "../support/helpers/workspace-tabs";

test.describe("Sidebar workspace list", () => {
  test("opens Files for an idle workspace on another host", async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    const host = await startIsolatedHostDaemon("sidebar-open-files");
    try {
      const workspace = await seedWorkspace({
        repoPrefix: "payments-service-",
        title: "Payments service",
        port: host.port,
      });
      try {
        await writeFile(
          path.join(workspace.repoPath, "architecture.md"),
          "# Payments architecture\n",
        );
        await page.setViewportSize({ width: 1440, height: 900 });
        await gotoAppShell(page);
        await addConnectedHostsAndReload(page, [{ ...host, label: "Build host" }]);

        const workspaceKey = `${host.serverId}:${workspace.workspaceId}`;
        const row = page.getByTestId(`sidebar-workspace-row-${workspaceKey}`);
        await row.hover();
        await page.getByTestId(`sidebar-workspace-kebab-${workspaceKey}`).click();
        const action = page.getByTestId(`sidebar-workspace-menu-open-files-${workspaceKey}`);
        await expect(action).toHaveText("Open Files");
        await action.click();

        await expect(page).toHaveURL(buildHostWorkspaceRoute(host.serverId, workspace.workspaceId));
        await expectExplorerEntryVisible(page, "architecture.md");
        await testInfo.attach("Open Files on a connected host", {
          body: await page.screenshot(),
          contentType: "image/png",
        });

        for (const width of [1440, 390]) {
          await ensureWorkspaceAgentPaneVisible(page);
          await page.setViewportSize({ width, height: 900 });
          await page.getByTestId("workspace-header-menu-trigger").click();
          const headerAction = page.getByTestId("workspace-header-open-files");
          await expect(headerAction).toHaveText("Open Files");
          if (width === 1440) {
            await testInfo.attach("Open Files in the workspace header", {
              body: await page.screenshot(),
              contentType: "image/png",
            });
          }
          await headerAction.click();

          await expectExplorerEntryVisible(page, "architecture.md");
        }
      } finally {
        await workspace.cleanup();
      }
    } finally {
      await host.close();
    }
  });
});
