import { expect, test } from "../support/fixtures";
import {
  closeWorkspaceAgentTab,
  createMockIdleAgent,
  expectWorkspaceTabHidden,
  fetchAgentArchivedAt,
  openWorkspaceWithAgents,
  selectWorkspaceAgentTab,
} from "../support/helpers/archive-tab";

import { seedWorkspace } from "../support/helpers/seed-client";

async function expectAgentArchivedState(
  client: Parameters<typeof fetchAgentArchivedAt>[0],
  agentId: string,
  archived: boolean,
): Promise<void> {
  if (archived) {
    await expect.poll(() => fetchAgentArchivedAt(client, agentId)).not.toBeNull();
    return;
  }
  await expect.poll(() => fetchAgentArchivedAt(client, agentId)).toBeNull();
}

test.describe("tab recovery", () => {
  test("restores a closed agent from the desktop workspace header", async ({ page }, testInfo) => {
    const workspace = await seedWorkspace({ repoPrefix: "header-recovery-" });
    try {
      const agents = await Promise.all(
        ["Project planning", "Design review"].map((title) =>
          createMockIdleAgent(workspace.client, {
            cwd: workspace.repoPath,
            workspaceId: workspace.workspaceId,
            title,
          }),
        ),
      );
      await openWorkspaceWithAgents(page, agents);
      await selectWorkspaceAgentTab(page, agents[0].id);
      await closeWorkspaceAgentTab(page, agents[0].id);
      await expectWorkspaceTabHidden(page, agents[0].id);
      await expectAgentArchivedState(workspace.client, agents[0].id, true);
      await page.getByTestId("workspace-header-menu-trigger").click();
      const action = page.getByTestId("workspace-header-reopen-closed-tab");
      await expect(action).toBeVisible();
      await testInfo.attach("Reopen closed tab", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      await action.click();
      await expectAgentArchivedState(workspace.client, agents[0].id, false);
      await expect(page.getByTestId("workspace-header-menu")).toBeHidden();
    } finally {
      await workspace.cleanup();
    }
  });
});
