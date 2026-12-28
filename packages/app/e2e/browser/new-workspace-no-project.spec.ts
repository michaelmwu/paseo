import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync, rmSync } from "node:fs";
import path from "node:path";
import { closeCommandCenter, openCommandCenter } from "../support/helpers/command-center";
import { createTerminalFromCommandCenter } from "../support/helpers/command-center-workspace-actions";
import { openProjectContextMenu } from "../support/helpers/sidebar";
import { expectTerminalBufferLine, terminalInput } from "../support/helpers/terminal-dsl";
import { expect, test } from "../support/fixtures";
import { gotoAppShell } from "../support/helpers/app";
import { addConnectedHostAndReload } from "../support/helpers/hosts";
import {
  type IsolatedHostDaemon,
  startIsolatedHostDaemon,
} from "../support/helpers/isolated-host-daemon";
import { openNewWorkspaceComposer, selectNewWorkspaceHost } from "../support/helpers/new-workspace";
import {
  chooseProjectOption,
  expectInNoProjectGroup,
  expectNewWorkspaceProject,
  expectNewWorkspaceWithNoProject,
  expectNoProjectOptionAbsent,
  expectNoProjectPinnedFirst,
  expectSendRefused,
  expectUserMessage,
  noProjectGroup,
  openProjectPicker,
  openWorkspaceFromSidebar,
  sendNewWorkspacePrompt,
  startWorkspaceFromNoProjectGroup,
  startWorkspaceWithShortcut,
} from "../support/helpers/no-project";
import { seedWorkspace, type SeededWorkspace } from "../support/helpers/seed-client";
import { getServerId } from "../support/helpers/server-id";
import { buildNewWorkspaceRoute } from "../../src/utils/host-routes";

// The first journey starts from a host with no project at all, so this spec gets a daemon of its
// own that no other spec adds projects to.
test.use({ e2eDaemonEnvironment: { PASEO_E2E_SUITE: "new-workspace-no-project" } });

test.describe("Starting a workspace with no project", () => {
  test.describe.configure({ timeout: 240_000 });

  let project: SeededWorkspace | null = null;

  test.afterEach(async () => {
    await project?.cleanup();
    project = null;
  });

  test("starts from an empty Home, the No project '+', Ctrl+N and the Project picker", async ({
    page,
  }) => {
    const first =
      await test.step("With no project, Home is ready to send and the workspace lands under No project", async () => {
        await gotoAppShell(page);
        await expectNewWorkspaceWithNoProject(page);
        const created = await sendNewWorkspacePrompt(page, "Sketch a parser");
        await expectInNoProjectGroup(page, created);
        return created;
      });

    await test.step("The workspace and its first prompt are still there after a reload", async () => {
      await page.reload();
      await expectInNoProjectGroup(page, first);
      await expectUserMessage(page, "Sketch a parser");
    });

    await test.step("The No project '+' opens New workspace with No project", async () => {
      await startWorkspaceFromNoProjectGroup(page);
      await expectNewWorkspaceWithNoProject(page);
    });

    await test.step("Ctrl+N from a workspace with no project opens New workspace with No project", async () => {
      await openWorkspaceFromSidebar(page, first);
      await startWorkspaceWithShortcut(page);
      await expect(page).toHaveURL(/noProject=1/);
      await expectNewWorkspaceWithNoProject(page);
    });

    project = await seedWorkspace({ repoPrefix: "no-project-creation-" });
    const seeded = project;

    await test.step("With a project, New workspace keeps choosing the project", async () => {
      await page.goto(buildNewWorkspaceRoute({ serverId: getServerId() }));
      await expectNewWorkspaceProject(page, seeded.projectDisplayName);
      await openNewWorkspaceComposer(page, seeded);
      await expectNewWorkspaceProject(page, seeded.projectDisplayName);
      await expect(page.getByTestId("workspace-create-isolation-trigger")).toBeVisible();
    });

    await test.step("No project sits first in the Project picker and starts a workspace", async () => {
      const options = await openProjectPicker(page);
      await expectNoProjectPinnedFirst(page, options);
      await chooseProjectOption(options, "No project");
      await expectNewWorkspaceWithNoProject(page);
      const second = await sendNewWorkspacePrompt(page, "Draft release notes");
      await expectInNoProjectGroup(page, second);
    });
  });

  test("assigns an open workspace to a project and keeps its conversation, terminal and files", async ({
    page,
  }, info) => {
    await gotoAppShell(page);
    await page.goto(buildNewWorkspaceRoute({ serverId: getServerId(), noProject: true }));
    const prompt = "Review the release checklist";
    const workspace = await sendNewWorkspacePrompt(page, prompt);
    await expectInNoProjectGroup(page, workspace);
    project = await seedWorkspace({
      repoPrefix: "team-projects-",
      title: "Release tooling",
      git: false,
    });
    await project.client.renameProject(project.projectId, "Release tools");
    await project.client.setWorkspaceTitle(workspace.workspaceId, "Release checklist");

    // Independent projects with names distinct from their on-disk paths exercise both search fields.
    for (const name of [
      "Analytics",
      "API gateway",
      "Billing",
      "Build scripts",
      "Catalog",
      "Customer portal",
      "Data warehouse",
      "Design system",
      "Developer tools",
      "Documentation",
      "Events",
      "Finance",
      "Frontend",
      "Infrastructure",
      "Inventory",
      "Mobile",
      "Notifications",
      "Payments",
      "Reporting",
      "Search",
      "Support",
      "Webhooks",
    ]) {
      const directory = path.join(
        project.repoPath,
        "teams",
        name.toLowerCase().replaceAll(" ", "-"),
      );
      mkdirSync(directory, { recursive: true });
      const added = await project.client.addProject(directory);
      expect(added.error).toBeNull();
      await project.client.renameProject(added.project!.projectId, name);
    }

    const key = `${getServerId()}:${workspace.workspaceId}`;
    const row = page.getByTestId(`sidebar-workspace-row-${key}`);
    const agentTab = page
      .locator('[data-testid^="workspace-tab-agent_"]')
      .filter({ visible: true })
      .first();
    await createTerminalFromCommandCenter(page, await openCommandCenter(page));
    const input = terminalInput(page);
    await input.focus();
    await expect(page.getByTestId("terminal-attach-loading")).toBeHidden();
    await page.keyboard.type("pwd > assignment-cwd.txt && echo cwd-written");
    await input.press("Enter");
    await expectTerminalBufferLine(page, "cwd-written");
    await agentTab.click();
    await expectUserMessage(page, prompt);
    await row.click({ button: "right" });
    await page.getByTestId(`sidebar-workspace-assign-project-${key}`).click();
    const choice = page.getByTestId(`assign-workspace-project-${project.projectId}`);
    await expect(choice).toContainText("Release tools");
    const searchInput = page.getByTestId("assign-project-search");
    const choices = page.locator('[data-testid^="assign-workspace-project-"]');
    await expect(choices).toHaveCount(23);
    await expect(choices.first()).toContainText("Release tools");
    await expect(page.getByText("Suggested", { exact: true })).toBeVisible();
    await expect(page.getByText(/People with access to the selected project/i)).toHaveCount(0);
    const last = choices.last();
    await expect(last).toContainText("Webhooks");
    await expect(last).not.toBeInViewport();
    await choice.hover();
    await page.mouse.wheel(0, 1600);
    await expect(last).toBeInViewport();
    await page.screenshot({
      path: info.outputPath("assignment-scroll.png"),
      animations: "disabled",
    });
    await last.hover();
    await page.mouse.wheel(0, -1600);
    await expect(searchInput).toBeInViewport();
    await expect(choice).toBeInViewport();
    const pickerImage = info.outputPath("assign-project-picker.png");
    await page.screenshot({ path: pickerImage, animations: "disabled" });
    await info.attach("Assign to project", {
      path: pickerImage,
      contentType: "image/png",
    });
    await searchInput.fill("teams/developer");
    await expect(choices).toHaveCount(1);
    await expect(choices).toContainText("Developer tools");
    await page.screenshot({
      path: info.outputPath("assignment-filter.png"),
      animations: "disabled",
    });
    await searchInput.fill("no-such-project");
    await expect(page.getByText("No projects found", { exact: true })).toBeVisible();
    await searchInput.fill("ReLeAsE tOoLs");
    await expect(choices).toHaveCount(1);
    await choice.click();
    await expect(noProjectGroup(page).getByTestId(`sidebar-workspace-row-${key}`)).toHaveCount(0);
    await expect(row).toHaveCount(1);
    const search = await openCommandCenter(page);
    await search.getByTestId("command-center-input").fill("Release checklist");
    await expect(
      search
        .getByTestId(`command-center-workspace-${key}`)
        .getByTestId("command-center-workspace-subtitle"),
    ).toContainText("Release tools");
    await closeCommandCenter(page);

    const { entries } = await project.client.fetchWorkspaces({
      filter: { projectId: project.projectId },
    });
    const directory = entries.find(
      (entry) => entry.id === workspace.workspaceId,
    )!.workspaceDirectory;
    const file = path.join(directory, "assignment-cwd.txt");
    try {
      expect(realpathSync(readFileSync(file, "utf8").trim())).toBe(realpathSync(directory));
      await page
        .locator('[data-testid^="workspace-tab-terminal_"]')
        .filter({ visible: true })
        .first()
        .click();
      await input.focus();
      await page.keyboard.type('test "$PWD" = "$(cat assignment-cwd.txt)" && echo cwd-preserved');
      await input.press("Enter");
      await expectTerminalBufferLine(page, "cwd-preserved");
      await agentTab.click();
      await expectUserMessage(page, prompt);
      await page.reload();
      await expectUserMessage(page, prompt);
      await expect(
        page
          .getByRole("group", { name: "Release tools", exact: true })
          .getByTestId(`sidebar-workspace-row-${key}`),
      ).toBeVisible();
      const assignedImage = info.outputPath("assigned-workspace.png");
      await page.screenshot({ path: assignedImage, animations: "disabled" });
      await info.attach("Assigned workspace", {
        path: assignedImage,
        contentType: "image/png",
      });

      await openProjectContextMenu(page, project.projectKey);
      const canceled = page.waitForEvent("dialog").then(async (dialog) => {
        const message = dialog.message();
        await dialog.dismiss();
        return message;
      });
      await page.getByTestId(`sidebar-project-menu-remove-${project.projectKey}`).click();
      const warning = await canceled;
      expect(warning).toContain(directory);
      expect(warning).toContain("permanently deleted");
      await expect(row).toBeVisible();
      expect(realpathSync(readFileSync(file, "utf8").trim())).toBe(realpathSync(directory));
    } finally {
      rmSync(file, { force: true });
    }
  });

  test("an older host offers no No project and asks to update", async ({ page }) => {
    test.setTimeout(240_000);
    // Published before hosts could start a workspace with no project.
    const olderHost: IsolatedHostDaemon = await startIsolatedHostDaemon(
      `srv_no_project_old_${randomUUID()}`,
      { publishedVersion: "0.21.3" },
    );
    let olderProject: SeededWorkspace | null = null;
    try {
      await gotoAppShell(page);
      await addConnectedHostAndReload(page, {
        serverId: olderHost.serverId,
        label: "Older host",
        port: olderHost.port,
        primaryLabel: "This host",
        destination: buildNewWorkspaceRoute({ serverId: getServerId(), noProject: true }),
      });
      await expectNewWorkspaceWithNoProject(page);

      await test.step("With nothing to choose on the older host, sending asks to update it", async () => {
        await selectNewWorkspaceHost(page, "Older host");
        await expectNewWorkspaceProject(page, "Choose project");
        await expectSendRefused(
          page,
          "Sketch a parser",
          "Update the host to start a workspace with no project.",
        );
      });

      olderProject = await seedWorkspace({ repoPrefix: "no-project-old-", port: olderHost.port });
      const seeded = olderProject;

      await test.step("Switching from No project to the older host selects its project", async () => {
        await selectNewWorkspaceHost(page, "This host");
        await expectNewWorkspaceWithNoProject(page);
        await selectNewWorkspaceHost(page, "Older host");
        await expectNewWorkspaceProject(page, seeded.projectDisplayName);
        const options = await openProjectPicker(page);
        await expectNoProjectOptionAbsent(page, options);
      });
    } finally {
      await olderProject?.cleanup();
      await olderHost.close();
    }
  });
});
