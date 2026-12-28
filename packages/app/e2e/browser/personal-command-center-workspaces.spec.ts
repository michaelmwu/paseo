import { expect } from "@playwright/test";
import { test } from "../support/fixtures";
import { gotoAppShell } from "../support/helpers/app";
import { createMockIdleAgent } from "../support/helpers/archive-tab";
import { expectAgentTabActive } from "../support/helpers/launcher";
import {
  commandCenterSection,
  openCommandCenter,
  selectCommandCenterTab,
} from "../support/helpers/command-center";

import { expectAppRoute } from "../support/helpers/route-assertions";
import { seedWorkspace } from "../support/helpers/seed-client";
import { getServerId } from "../support/helpers/server-id";

import { buildHostWorkspaceRoute } from "@/utils/host-routes";

test.describe("Command center workspaces", () => {
  test.describe.configure({ timeout: 180_000 });

  test("archived workspaces follow active matches and open where they can be unarchived", async ({
    page,
  }, testInfo) => {
    const active = await seedWorkspace({
      repoPrefix: "command-center-archived-active-",
      title: "Billing dashboard",
    });
    const archived = await seedWorkspace({
      repoPrefix: "command-center-archived-",
      title: "Billing cleanup",
    });
    try {
      await active.client.renameProject(active.projectId, "Billing tools");
      await createMockIdleAgent(archived.client, {
        cwd: archived.repoPath,
        workspaceId: archived.workspaceId,
        title: "Audit invoice totals",
      });
      expect((await archived.client.archiveWorkspace(archived.workspaceId)).error).toBeNull();
      await gotoAppShell(page);
      const panel = await openCommandCenter(page);
      const input = panel.getByTestId("command-center-input");
      const activeRow = panel.getByTestId(
        `command-center-workspace-${getServerId()}:${active.workspaceId}`,
      );
      const archivedRow = panel.getByTestId(
        `command-center-workspace-${getServerId()}:${archived.workspaceId}`,
      );

      await test.step("an empty query previews archived workspaces after the active ones", async () => {
        await selectCommandCenterTab(panel, "Workspaces");
        await expect(activeRow).toBeVisible({ timeout: 30_000 });
        await expect(archivedRow).toBeVisible({ timeout: 30_000 });
        await expect(commandCenterSection(panel, "Archived workspaces")).toBeVisible();
        await expect(panel.getByRole("button", { name: "Show all archived" })).toBeVisible();
      });

      await test.step("a query lists the archived workspace after the active one", async () => {
        await input.fill("billing");
        await expect(archivedRow).toBeVisible({ timeout: 30_000 });
        await expect(archivedRow.getByRole("button", { name: "Unarchive" })).toBeVisible();
        await expect(activeRow.getByRole("button", { name: "Unarchive" })).toHaveCount(0);
        const activeTop = (await activeRow.boundingBox())?.y ?? Number.NaN;
        const archivedTop = (await archivedRow.boundingBox())?.y ?? Number.NaN;
        expect(archivedTop).toBeGreaterThan(activeTop);
      });

      await test.step("All places a project before matching active and archived workspaces", async () => {
        await selectCommandCenterTab(panel, "All");
        await input.fill("billing");
        await expect(commandCenterSection(panel, "Projects")).toBeVisible();
        const projectRow = panel.getByRole("button", { name: /^Billing tools/ });
        await expect(projectRow).toBeVisible();
        await expect(activeRow).toBeVisible();
        await expect(archivedRow).toBeVisible();
        const projectTop = (await projectRow.boundingBox())?.y ?? Number.NaN;
        const activeTop = (await activeRow.boundingBox())?.y ?? Number.NaN;
        const archivedTop = (await archivedRow.boundingBox())?.y ?? Number.NaN;
        expect(projectTop).toBeLessThan(activeTop);
        expect(activeTop).toBeLessThan(archivedTop);
        const screenshot = testInfo.outputPath("cmd-k-project-and-archive.png");
        await panel.screenshot({ path: screenshot, animations: "disabled" });
        await testInfo.attach("Projects and archived matches in Cmd-K", {
          path: screenshot,
          contentType: "image/png",
        });
      });

      await test.step("an agent title finds the archived workspace on All", async () => {
        // Opened from the app shell, outside any workspace.
        await selectCommandCenterTab(panel, "All");
        await input.fill("invoice totals");
        await expect(archivedRow.getByTestId("command-center-workspace-agent")).toHaveText(
          "Audit invoice totals",
          { timeout: 30_000 },
        );
        await expect(activeRow).toHaveCount(0);
      });

      await test.step("opening it lands where the workspace can be unarchived", async () => {
        await page.keyboard.press("Enter");
        await expect(page.getByTestId("workspace-archived-name")).toBeVisible({
          timeout: 30_000,
        });
        await expect(page.getByTestId("workspace-recovery-action")).toContainText("Unarchive");
      });
    } finally {
      await active.cleanup();
      await archived.cleanup();
    }
  });
});

test("Cmd-K finds an active workspace and its agent through name typos", async ({
  page,
}, testInfo) => {
  const workspace = await seedWorkspace({
    repoPrefix: "atlas-demo-",
    title: "Atlas migration",
  });
  const earlier = await seedWorkspace({ repoPrefix: "atlas-earlier-", title: "Atlas staging" });
  try {
    await workspace.client.renameProject(workspace.projectId, "Migration demo");
    await earlier.client.renameProject(earlier.projectId, "Staging demo");
    const agent = await createMockIdleAgent(workspace.client, {
      cwd: workspace.repoPath,
      workspaceId: workspace.workspaceId,
      title: "Receipt reconciliation",
    });
    await page.goto(buildHostWorkspaceRoute(getServerId(), earlier.workspaceId));
    const earlierPanel = await openCommandCenter(page);
    await selectCommandCenterTab(earlierPanel, "Workspaces");
    await earlierPanel
      .getByTestId(`command-center-workspace-${getServerId()}:${workspace.workspaceId}`)
      .click();
    await expectAppRoute(page, buildHostWorkspaceRoute(getServerId(), workspace.workspaceId));
    const panel = await openCommandCenter(page);
    await selectCommandCenterTab(panel, "Workspaces");
    const field = panel.getByTestId("command-center-input");
    const row = panel.getByTestId(
      `command-center-workspace-${getServerId()}:${workspace.workspaceId}`,
    );

    await field.fill("Atals");
    const earlierRow = panel.getByTestId(
      `command-center-workspace-${getServerId()}:${earlier.workspaceId}`,
    );
    await expect(row).toContainText("Atlas migration");
    await expect(earlierRow).toContainText("Atlas staging");
    await expect
      .poll(async () => {
        const [recent, previous] = await Promise.all([row.boundingBox(), earlierRow.boundingBox()]);
        return recent !== null && previous !== null && recent.y < previous.y;
      })
      .toBe(true);
    await panel.screenshot({ path: testInfo.outputPath("workspace-typo.png") });

    await field.fill("Recepit");
    await expect(row.getByTestId("command-center-workspace-agent")).toHaveText(
      "Receipt reconciliation",
    );
    await panel.screenshot({ path: testInfo.outputPath("agent-title-typo.png") });
    await page.keyboard.press("Enter");
    await expect(panel).toBeHidden();
    await expectAgentTabActive(page, agent.id);
  } finally {
    await Promise.allSettled([workspace.cleanup(), earlier.cleanup()]);
  }
});
