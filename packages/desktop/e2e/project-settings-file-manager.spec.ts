import { expect, test as base, type Page } from "../../app/e2e/support/fixtures";
import { installLocalDesktopHost } from "../../app/e2e/support/helpers/local-desktop-host";
import { openProjectSettings, openProjects } from "../../app/e2e/support/helpers/project-settings";
import { seedWorkspace } from "../../app/e2e/support/helpers/seed-client";
import type { OpenDesktopTargetInput } from "../../app/src/workspace/desktop-open-targets";

const test = base.extend<{ editableProject: { name: string; path: string } }>({
  editableProject: async ({ page: _page }, provide) => {
    const workspace = await seedWorkspace({
      repoPrefix: "projects-settings-file-manager-",
      repo: { paseoConfig: { worktree: { setup: ["echo initial setup"] } } },
    });
    try {
      await provide({ name: workspace.projectDisplayName, path: workspace.repoPath });
    } finally {
      await workspace.cleanup();
    }
  },
});

async function installFinderTarget(
  page: Page,
  open: (input: OpenDesktopTargetInput) => void,
): Promise<void> {
  await page.exposeFunction("openTestFinderTarget", open);
  await page.evaluate(() => {
    const desktop = window.paseoDesktop;
    if (!desktop) throw new Error("Test desktop bridge is missing");
    const openTarget = (
      window as typeof window & {
        openTestFinderTarget: (input: OpenDesktopTargetInput) => Promise<void>;
      }
    ).openTestFinderTarget;
    desktop.editor = {
      listTargets: async () => [
        {
          id: "finder",
          label: "Finder",
          kind: "file-manager",
          icon: { kind: "symbol", name: "folder" },
        },
      ],
      openTarget,
    };
  });
}

test.describe("Project settings file manager", () => {
  test("opens the source directory in Finder on the local desktop", async ({
    page,
    editableProject,
  }) => {
    const opened: OpenDesktopTargetInput[] = [];
    let failOpen = false;
    await installLocalDesktopHost(page, editableProject.path);
    await openProjects(page);
    await installFinderTarget(page, (target) => {
      if (failOpen) throw new Error("Unable to open directory");
      opened.push(target);
    });
    await openProjectSettings(page, editableProject.name);

    const details = page.getByTestId("project-details-section");
    const worktreeHeading = page.getByText("Worktree lifecycle hooks", { exact: true });
    const groupFontSize = await worktreeHeading.evaluate((heading) => {
      return getComputedStyle(heading).fontSize;
    });
    await expect(details.getByText("Project details", { exact: true })).toHaveCSS(
      "font-size",
      groupFontSize,
    );

    const open = details.getByRole("button", { name: "Open in Finder" });
    await open.click();
    await expect
      .poll(() => opened)
      .toEqual([{ editorId: "finder", workspacePath: editableProject.path }]);

    failOpen = true;
    await open.click();
    await expect(page.getByText("Couldn't open folder", { exact: true })).toBeVisible();
  });

  test("keeps only the copy action for a project on another host", async ({
    page,
    editableProject,
  }) => {
    await installLocalDesktopHost(page, editableProject.path, { serverId: "srv_other_desktop" });
    await openProjects(page);
    await installFinderTarget(page, () => {
      throw new Error("Should not open a path from a remote host");
    });
    await openProjectSettings(page, editableProject.name);

    const details = page.getByTestId("project-details-section");
    await expect(details.getByRole("button", { name: "Copy source directory" })).toBeVisible();
    await expect(details.getByRole("button", { name: "Open in Finder" })).toHaveCount(0);
  });
});
