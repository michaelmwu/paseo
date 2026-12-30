import { openCommandCenterWithShortcut } from "../support/helpers/command-center";
import { expect, test as base, type Page } from "../support/fixtures";
import {
  expectProjectContainsWorkspaces,
  openProjectDirectory,
  openProjectDirectoryWithHosts,
} from "../support/helpers/project-grouping";
import { startIsolatedHostDaemon } from "../support/helpers/isolated-host-daemon";
import { waitForConnectedHost } from "../support/helpers/hosts";
import { connectSeedClient, type SeedDaemonClient } from "../support/helpers/seed-client";
import { getServerId } from "../support/helpers/server-id";
import { createTempGitRepo } from "../support/helpers/workspace";
import { waitForSidebarHydration } from "../support/helpers/workspace-ui";

const PRIMARY_HOST_LABEL = "Primary Host";
const SECONDARY_HOST_LABEL = "Secondary Host";
const GROUPED_PROJECT_NAME = "paseo-e2e/grouped-project";
const SHARED_REMOTE_URL = "https://github.com/paseo-e2e/grouped-project.git";
interface HostConnection {
  serverId: string;
  label: string;
  port: number;
}

interface ProjectDirectoryScenario {
  hosts: HostConnection[];
  primaryLabel?: string;
}

interface CrossHostProjectScenario extends ProjectDirectoryScenario {
  primaryProjectId: string;
  primaryProjectPath: string;
  secondaryProjectId: string;
  secondaryProjectPath: string;
}

interface PersistedLocalProjectLink {
  id: string;
  members: Array<{ serverId: string; projectId: string }>;
  identity: { repository: string; subdirectory: string };
}

interface CreatedProject {
  projectId: string;
}

async function createProject(
  client: SeedDaemonClient,
  input: {
    projectPath: string;
    serverId: string;
    workspaceName: string;
    projectName?: string;
  },
): Promise<CreatedProject> {
  const created = await client.createWorkspace({
    source: { kind: "directory", path: input.projectPath },
    title: input.workspaceName,
  });
  if (!created.workspace?.projectId) {
    throw new Error(created.error ?? `Failed to create project on ${input.serverId}`);
  }
  if (input.projectName) {
    await client.renameProject(created.workspace.projectId, input.projectName);
  }
  return { projectId: created.workspace.projectId };
}

const test = base.extend<{
  crossHostSecondaryRemote: string;
  crossHostProject: CrossHostProjectScenario;
}>({
  crossHostSecondaryRemote: [SHARED_REMOTE_URL, { option: true }],
  crossHostProject: async ({ page: _page, crossHostSecondaryRemote }, provide) => {
    const secondaryHost = await startIsolatedHostDaemon("project-grouping-secondary");
    const primaryRepo = await createTempGitRepo("grouped-primary-", {
      originUrl: SHARED_REMOTE_URL,
    });
    const secondaryRepo = await createTempGitRepo("grouped-secondary-", {
      originUrl: crossHostSecondaryRemote,
    });
    const primaryClient = await connectSeedClient();
    const secondaryClient = await connectSeedClient({ port: secondaryHost.port });
    let primary: CreatedProject | null = null;
    let secondary: CreatedProject | null = null;

    try {
      primary = await createProject(primaryClient, {
        projectPath: primaryRepo.path,
        serverId: getServerId(),
        workspaceName: "Primary workspace",
        projectName: GROUPED_PROJECT_NAME,
      });
      secondary = await createProject(secondaryClient, {
        projectPath: secondaryRepo.path,
        serverId: secondaryHost.serverId,
        workspaceName: "Secondary workspace",
        projectName: GROUPED_PROJECT_NAME,
      });
      await provide({
        primaryLabel: PRIMARY_HOST_LABEL,
        primaryProjectId: primary.projectId,
        primaryProjectPath: primaryRepo.path,
        secondaryProjectId: secondary.projectId,
        secondaryProjectPath: secondaryRepo.path,
        hosts: [
          {
            serverId: secondaryHost.serverId,
            label: SECONDARY_HOST_LABEL,
            port: secondaryHost.port,
          },
        ],
      });
    } finally {
      if (primary) await primaryClient.removeProject(primary.projectId).catch(() => undefined);
      if (secondary)
        await secondaryClient.removeProject(secondary.projectId).catch(() => undefined);
      await primaryClient.close().catch(() => undefined);
      await secondaryClient.close().catch(() => undefined);
      await primaryRepo.cleanup().catch(() => undefined);
      await secondaryRepo.cleanup().catch(() => undefined);
      await secondaryHost.close().catch(() => undefined);
    }
  },
});
async function openScenario(
  page: Parameters<typeof openProjectDirectory>[0],
  scenario: ProjectDirectoryScenario,
): Promise<void> {
  if (scenario.hosts.length === 0) {
    await openProjectDirectory(page);
    return;
  }
  await openProjectDirectoryWithHosts(page, scenario);
}

function localProjectLinkFor(scenario: CrossHostProjectScenario): PersistedLocalProjectLink {
  const secondaryHost = scenario.hosts[0];
  if (!secondaryHost) throw new Error("Expected a secondary host for the local project link.");
  return {
    id: "project-link-e2e",
    members: [
      { serverId: getServerId(), projectId: scenario.primaryProjectId },
      { serverId: secondaryHost.serverId, projectId: scenario.secondaryProjectId },
    ],
    identity: {
      repository: "github.com/paseo-e2e/grouped-project",
      subdirectory: "",
    },
  };
}

async function reloadWithLocalProjectLinks(
  page: Page,
  scenario: ProjectDirectoryScenario,
  links: PersistedLocalProjectLink[],
): Promise<void> {
  await page.evaluate((storedLinks) => {
    const seedNonce = localStorage.getItem("@paseo:e2e-seed-nonce");
    if (!seedNonce)
      throw new Error("Expected e2e seed nonce before restoring local project links.");
    localStorage.setItem(
      "local-project-links",
      JSON.stringify({ state: { links: storedLinks }, version: 0 }),
    );
    localStorage.setItem("@paseo:e2e-disable-default-seed-once", seedNonce);
  }, links);
  await page.reload();
  for (const host of scenario.hosts) {
    await waitForConnectedHost(page, {
      serverId: host.serverId,
      endpoint: `localhost:${host.port}`,
    });
  }
  await waitForSidebarHydration(page);
}

test("Cmd-K shows a linked project once and scopes its hosts", async ({
  page,
  crossHostProject,
}, testInfo) => {
  await openScenario(page, crossHostProject);
  await reloadWithLocalProjectLinks(page, crossHostProject, [
    localProjectLinkFor(crossHostProject),
  ]);
  await expectProjectContainsWorkspaces(page, {
    projectName: GROUPED_PROJECT_NAME,
    workspaceNames: ["Primary workspace", "Secondary workspace"],
  });
  const url = page.url();
  await openCommandCenterWithShortcut(page);
  const panel = page.getByTestId("command-center-panel");
  await panel.getByTestId("command-center-input").fill("grouped-project");
  const results = panel.locator('[data-testid^="command-center-project-"]');
  await expect(results).toHaveCount(1);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(results).toHaveCount(1);
  await expect(results).toContainText("Primary Host · Secondary Host");
  await panel.screenshot({ path: testInfo.outputPath("grouped-search.png") });
  await page.keyboard.press("F2");
  await page.getByRole("menuitem", { name: SECONDARY_HOST_LABEL, exact: true }).click();
  await expect(results).toHaveCount(1);
  await expect(results).toContainText(SECONDARY_HOST_LABEL);
  await expect(results).not.toContainText(PRIMARY_HOST_LABEL);
  await panel.screenshot({ path: testInfo.outputPath("grouped-scoped.png") });
  await page.keyboard.press("Enter");
  await expect(panel).toBeHidden();
  const group = page.getByTestId("sidebar-project-jump-highlight").locator("..");
  await expect(group).toContainText("Primary workspace");
  await expect(group).toContainText("Secondary workspace");
  await group.screenshot({ path: testInfo.outputPath("grouped-reveal.png") });
  await expect(page).toHaveURL(url);
});
