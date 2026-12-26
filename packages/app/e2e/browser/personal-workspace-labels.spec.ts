import { expect, test, type Page } from "../support/fixtures";

import { getServerId } from "../support/helpers/server-id";
import { seedWorkspace } from "../support/helpers/seed-client";

import { buildHostWorkspaceRoute } from "@/utils/host-routes";

async function readWorkspaceLabels(seeded: Awaited<ReturnType<typeof seedWorkspace>>) {
  const workspaces = await seeded.client.fetchWorkspaces();
  for (const workspace of workspaces.entries) {
    if (workspace.id === seeded.workspaceId) return (workspace.labels ?? []).slice().sort();
  }
  return undefined;
}

async function expectWorkspaceLabels(
  seeded: Awaited<ReturnType<typeof seedWorkspace>>,
  labels: string[],
) {
  await expect.poll(() => readWorkspaceLabels(seeded)).toEqual(labels);
}

async function toggleLabelFromWorkspaceHeader(page: Page, interaction: "click" | "tap") {
  const seeded = await seedWorkspace({ repoPrefix: "workspace-labels-header-" });
  const label = { name: "Header label", color: "red" } as const;
  try {
    await seeded.client.setWorkspaceLabel({
      workspaceId: seeded.workspaceId,
      label,
      assigned: true,
    });
    await page.goto(buildHostWorkspaceRoute(getServerId(), seeded.workspaceId));
    await page.getByRole("button", { name: "Workspace actions", exact: true })[interaction]();
    await page.getByRole("menuitem", { name: "Labels", exact: true })[interaction]();
    await expectAssigned(page, label.name, true);

    const item = page.getByRole("menuitem", { name: label.name, exact: true });
    await item[interaction]();
    await expectAssigned(page, label.name, false);
    await expectWorkspaceLabels(seeded, []);

    await item[interaction]();
    await expectAssigned(page, label.name, true);
    await expectWorkspaceLabels(seeded, [label.name]);
  } finally {
    await seeded.cleanup();
  }
}

function labelRow(page: import("@playwright/test").Page, name: string) {
  return page.getByTestId(`workspace-label-picker-row-${name}`);
}

async function expectAssigned(
  page: import("@playwright/test").Page,
  name: string,
  assigned: boolean,
) {
  await expect(labelRow(page, name)).toHaveAttribute("aria-checked", String(assigned));
}

test.describe("Workspace labels", () => {
  test.describe.configure({ timeout: 180_000 });

  test("assigns and removes a label from the wide workspace header", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 844 });
    await toggleLabelFromWorkspaceHeader(page, "click");
  });

  test.describe("compact picker", () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

    test("assigns and removes a label from the compact workspace header", async ({ page }) => {
      await toggleLabelFromWorkspaceHeader(page, "tap");
    });
  });
});
