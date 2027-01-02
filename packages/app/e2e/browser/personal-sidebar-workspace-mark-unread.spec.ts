import { test as base, expect } from "../support/fixtures";
import {
  openAgentRoute,
  seedMockAgentWorkspace,
  type MockAgentWorkspace,
} from "../support/helpers/mock-agent";
import { gotoAppShell } from "../support/helpers/app";

import {
  delayBrowserAgentCreatedStatus,
  openNewWorkspaceComposer,
  submitNewWorkspacePrompt,
} from "../support/helpers/new-workspace";
import { seedWorkspace } from "../support/helpers/seed-client";
import { waitForSidebarHydration } from "../support/helpers/workspace-ui";

interface FinishedWorkspaces {
  subject: MockAgentWorkspace;
  other: MockAgentWorkspace;
}

const test = base.extend<{ workspaces: FinishedWorkspaces }>({
  workspaces: async ({ browserName: _browserName }, provide) => {
    const seeded: MockAgentWorkspace[] = [];
    async function finishedWorkspace(title: string) {
      const workspace = await seedMockAgentWorkspace({
        repoPrefix: "workspace-mark-unread-",
        title,
        initialPrompt: "Finish this turn.",
      });
      seeded.push(workspace);
      await workspace.client.waitForFinish(workspace.agentId, 20_000);
      await workspace.client.clearWorkspaceAttention(workspace.workspaceId);
      return workspace;
    }
    try {
      await provide({
        subject: await finishedWorkspace("Unread subject"),
        other: await finishedWorkspace("Other workspace"),
      });
    } finally {
      for (const workspace of seeded) await workspace.cleanup();
    }
  },
});

for (const [layout, width] of [
  ["compact", 390],
  ["wide", 1280],
] as const) {
  base(
    `the ${layout} workspace header hides Mark as unread while initial agent creation is pending`,
    async ({ page }, testInfo) => {
      const project = await seedWorkspace({ repoPrefix: "pending-first-agent-" });
      const delay = await delayBrowserAgentCreatedStatus(page);
      try {
        const knownIds = new Set(
          (await project.client.fetchWorkspaces()).entries.map(({ id }) => id),
        );
        await gotoAppShell(page);
        await waitForSidebarHydration(page);
        await openNewWorkspaceComposer(page, project);
        await submitNewWorkspacePrompt(page, "Prepare the release checklist.");
        await delay.waitForDelayedCreatedStatus();

        const { entries } = await project.client.fetchWorkspaces();
        const workspace = entries.find(({ id }) => !knownIds.has(id));
        if (!workspace) throw new Error("The daemon did not create a workspace");
        const menuButton = page.getByRole("button", { name: "Workspace actions", exact: true });
        await expect(page).toHaveURL(new RegExp(`/workspace/${workspace.id}`));

        // Let the host publish a done workspace while the client still awaits creation.
        const agents = await project.client.fetchAgents({ scope: "active" });
        const initialAgent = agents.entries.find(
          ({ agent }) => agent.workspaceId === workspace.id,
        )?.agent;
        if (!initialAgent)
          throw new Error("The daemon did not create the workspace's initial agent");
        await project.client.waitForFinish(initialAgent.id, 20_000);
        await project.client.clearWorkspaceAttention(workspace.id);
        const title = "Release Checklist";
        await project.client.setWorkspaceTitle(workspace.id, title);
        await expect(
          page.getByTestId("workspace-header-title").filter({ visible: true }),
        ).toHaveText(title);

        await page.setViewportSize({ width, height: 900 });
        await menuButton.click();
        const archive = page.getByRole("menuitem", { name: "Archive workspace", exact: true });
        await expect(archive).toBeInViewport();
        const markUnread = page.getByRole("menuitem", { name: "Mark as unread", exact: true });
        await expect(markUnread).toHaveCount(0);
        if (layout === "compact") {
          await expect(page.getByTestId("workspace-header-reopen-closed-tab")).toBeVisible();
        }
        await expect
          .poll(() =>
            archive.evaluate((item) => {
              for (let node: Element | null = item; node; node = node.parentElement) {
                if (Number(getComputedStyle(node).opacity) < 1) return false;
              }
              return true;
            }),
          )
          .toBe(true);
        const clip = layout === "wide" ? { x: 310, y: 0, width: 790, height: 380 } : undefined;
        await page.screenshot({
          path: testInfo.outputPath(`${layout}-initial-agent-pending.png`),
          animations: "disabled",
          clip,
        });
        delay.release();
        await expect(markUnread).toBeInViewport();
        await page.screenshot({
          path: testInfo.outputPath(`${layout}-initial-agent-settled.png`),
          animations: "disabled",
          clip,
        });
      } finally {
        delay.release();
        await project.cleanup();
      }
    },
  );

  test(`the ${layout} workspace header toggles read state`, async ({
    page,
    workspaces: { subject },
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await openAgentRoute(page, subject);
    const workspaceActions = page.getByRole("button", { name: "Workspace actions", exact: true });
    const readHostStatus = async () => {
      const { entries } = await subject.client.fetchWorkspaces();
      return entries.find((entry) => entry.id === subject.workspaceId)?.status;
    };

    await workspaceActions.click();
    await page.getByRole("menuitem", { name: "Mark as unread", exact: true }).click();
    await expect.poll(readHostStatus).toBe("attention");

    await workspaceActions.click();
    await page.getByRole("menuitem", { name: "Mark as read", exact: true }).click();
    await expect.poll(readHostStatus).toBe("done");
  });
}
