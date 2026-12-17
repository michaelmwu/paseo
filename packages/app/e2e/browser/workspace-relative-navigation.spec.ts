import type { Page } from "@playwright/test";
import { test, expect } from "../support/fixtures";
import { gotoAppShell } from "../support/helpers/app";
import { seedWorkspace } from "../support/helpers/seed-client";
import { getServerId } from "../support/helpers/server-id";
import {
  openShortcutSettings,
  pressCapturedKeys,
  saveRebinding,
  startRebinding,
} from "../support/helpers/shortcut-settings";
import { revealSidebarProjectWorkspaces } from "../support/helpers/sidebar";
import {
  expectSidebarWorkspaceSelected,
  switchWorkspaceViaSidebar,
} from "../support/helpers/workspace-ui";

const relativeWorkspaceShortcuts = {
  previous: { action: "Previous workspace", combo: "Alt+Shift+J" },
  next: { action: "Next workspace", combo: "Alt+Shift+L" },
} as const;

async function bindRelativeWorkspaceShortcuts(page: Page): Promise<void> {
  await openShortcutSettings(page);
  for (const { action, combo } of Object.values(relativeWorkspaceShortcuts)) {
    await startRebinding(page, action);
    await pressCapturedKeys(page, combo);
    await saveRebinding(page, action);
  }
}

async function readVisibleWorkspaceOrder(page: Page): Promise<string[]> {
  const rows = page.getByRole("button", { name: /^Workspace \d{2}$/ });
  await expect(rows).toHaveCount(12);
  return rows.evaluateAll(
    (elements, prefix) =>
      elements.map((element) => element.getAttribute("data-testid")!.slice(prefix.length)),
    `sidebar-workspace-row-${getServerId()}:`,
  );
}

async function navigateWorkspace(
  page: Page,
  direction: "next" | "previous",
  workspaceId: string,
): Promise<void> {
  await page.keyboard.press(relativeWorkspaceShortcuts[direction].combo);
  await expectSidebarWorkspaceSelected({ page, serverId: getServerId(), workspaceId });
  await expect(page).toHaveURL(new RegExp(`/workspace/${workspaceId}$`));
}

test("previous and next traverse every visible workspace while digit shortcuts stop at nine", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const project = await seedWorkspace({
    repoPrefix: "relative-navigation-",
    title: "Workspace 01",
  });
  try {
    for (let index = 2; index <= 12; index += 1) {
      const created = await project.client.createWorkspace({
        source: { kind: "directory", path: project.repoPath },
        title: `Workspace ${String(index).padStart(2, "0")}`,
      });
      expect(created.error).toBeNull();
    }
    await page.setViewportSize({ width: 1440, height: 1100 });
    await bindRelativeWorkspaceShortcuts(page);
    await gotoAppShell(page);
    await revealSidebarProjectWorkspaces(page, project.projectKey);
    const order = await readVisibleWorkspaceOrder(page);

    await test.step("next crosses the ninth workspace and previous returns to it", async () => {
      await switchWorkspaceViaSidebar({ page, serverId: getServerId(), workspaceId: order[8] });
      await navigateWorkspace(page, "next", order[9]);
      await navigateWorkspace(page, "previous", order[8]);
    });

    await test.step("wrapping uses the true first and last visible workspace", async () => {
      await switchWorkspaceViaSidebar({ page, serverId: getServerId(), workspaceId: order[0] });
      await navigateWorkspace(page, "previous", order[11]);
      await navigateWorkspace(page, "next", order[0]);
    });

    await test.step("the ninth digit shortcut still selects the ninth workspace", async () => {
      await page.keyboard.press("Alt+9");
      await expectSidebarWorkspaceSelected({
        page,
        serverId: getServerId(),
        workspaceId: order[8],
      });
    });
    await test.step("collapsed groups keep shortcut targets selected without expanding", async () => {
      await expectCollapsedWorkspaceShortcuts(page, order);
    });
  } finally {
    await project.cleanup();
  }
});

async function expectCollapsedWorkspaceShortcuts(page: Page, order: string[]) {
  await page.getByLabel("Show less", { exact: true }).click();
  const rows = page.getByRole("button", { name: /^Workspace \d{2}$/ });
  await expect(rows).toHaveCount(8);
  await expectSidebarWorkspaceSelected({ page, serverId: getServerId(), workspaceId: order[8] });
  await switchWorkspaceViaSidebar({ page, serverId: getServerId(), workspaceId: order[0] });
  await expect(rows).toHaveCount(7);
  await page.keyboard.press("Alt+9");
  await expect(page).toHaveURL(new RegExp(`/workspace/${order[8]}$`));
  await expectSidebarWorkspaceSelected({ page, serverId: getServerId(), workspaceId: order[8] });
  await expect(rows).toHaveCount(8);
  await page.keyboard.press(relativeWorkspaceShortcuts.next.combo);
  await expect(page).toHaveURL(new RegExp(`/workspace/${order[9]}$`));
  await expectSidebarWorkspaceSelected({ page, serverId: getServerId(), workspaceId: order[9] });
  await expect(rows).toHaveCount(8);
  await expect(page.getByTestId(`sidebar-workspace-row-${getServerId()}:${order[8]}`)).toHaveCount(
    0,
  );
  // Twelve workspaces: seven in order, the open one leading, four behind the link.
  await expect(page.getByLabel("Show 4 more", { exact: true })).toBeVisible();
}
