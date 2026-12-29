import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";

import { daemonWsRoutePattern } from "../support/helpers/daemon-port";
import { parseWsJsonFrame } from "../support/helpers/ws-frames";
import {
  archiveWorkspaceFromDaemon,
  connectNewWorkspaceDaemonClient,
  createWorktreeViaDaemon,
  openProjectViaDaemon,
} from "../support/helpers/new-workspace";
import { expectAppRoute } from "../support/helpers/route-assertions";
import { getServerId } from "../support/helpers/server-id";
import { openMobileAgentSidebar } from "../support/helpers/sidebar";
import { createTempGitRepo } from "../support/helpers/workspace";
import { answerArchiveWarning, workspaceRow } from "../support/helpers/workspace-archive-undo";

import { buildHostWorkspaceRoute } from "@/utils/host-routes";

type DaemonClient = Awaited<ReturnType<typeof connectNewWorkspaceDaemonClient>>;

const UNCOMMITTED_FILE_WARNING = "1 uncommitted file will be permanently deleted";

async function seedUncommittedFile(client: DaemonClient, worktreeDirectory: string): Promise<void> {
  await writeFile(path.join(worktreeDirectory, "DIRTY.md"), "# dirty\n");
  await refreshCheckout(client, worktreeDirectory);
}

async function refreshCheckout(client: DaemonClient, directory: string): Promise<void> {
  const refreshed = await client.checkoutRefresh(directory);
  if (!refreshed.success) {
    throw new Error(`Failed to refresh checkout for ${directory}`);
  }
}

// A clean Paseo worktree's primary git action in the workspace header is Archive.

interface SessionEnvelope {
  type?: unknown;
  message?: {
    type?: unknown;
    workspaceId?: unknown;
    workspaceIds?: unknown;
    payload?: Record<string, unknown>;
  };
}

function parseSessionEnvelope(message: string | Buffer): SessionEnvelope | null {
  return parseWsJsonFrame<SessionEnvelope>(message);
}

function isArchiveInspectRequestFor(
  request: SessionEnvelope["message"],
  workspaceId: string,
): boolean {
  return (
    request?.type === "workspace.archive.inspect.request" &&
    Array.isArray(request.workspaceIds) &&
    request.workspaceIds.includes(workspaceId)
  );
}

async function holdArchiveInspectRequest(page: Page, worktree: { workspaceId: string }) {
  let armed = false;
  let held: (() => void) | null = null;
  let archiveRequests = 0;
  await page.routeWebSocket(daemonWsRoutePattern(), (browser) => {
    const server = browser.connectToServer();
    browser.onMessage((message) => {
      const request = parseSessionEnvelope(message)?.message;
      if (
        request?.type === "archive_workspace_request" &&
        request.workspaceId === worktree.workspaceId
      ) {
        archiveRequests += 1;
      }
      if (armed && !held && isArchiveInspectRequestFor(request, worktree.workspaceId)) {
        held = () => server.send(message);
        return;
      }
      server.send(message);
    });
    server.onMessage((message) => browser.send(message));
  });
  return {
    arm: () => {
      armed = true;
    },
    waitForHeld: () => expect.poll(() => held !== null).toBe(true),
    archiveRequests: () => archiveRequests,
    release: () => {
      if (!held) throw new Error("No archive inspect request is held");
      held();
    },
  };
}

test.describe("Workspace archive risk warning for worktree backing", () => {
  let client: DaemonClient;
  let tempRepo: { path: string; cleanup: () => Promise<void> };
  const createdWorktreeDirectories = new Set<string>();

  test.describe.configure({ retries: 1, timeout: 120_000 });

  test.beforeEach(async () => {
    client = await connectNewWorkspaceDaemonClient();
    tempRepo = await createTempGitRepo("wt-archive-risk-");
  });

  test.afterEach(async () => {
    for (const directory of createdWorktreeDirectories) {
      await archiveWorkspaceFromDaemon(client, directory).catch(() => undefined);
    }
    createdWorktreeDirectories.clear();
    await client?.close().catch(() => undefined);
    await tempRepo?.cleanup().catch(() => undefined);
  });

  async function createWorktree(slug: string, repoPath = tempRepo.path) {
    const project = await openProjectViaDaemon(client, repoPath);
    const worktree = await createWorktreeViaDaemon(client, {
      cwd: repoPath,
      slug: `${slug}-${Date.now()}`,
    });
    createdWorktreeDirectories.add(worktree.workspaceDirectory);
    expect(existsSync(worktree.workspaceDirectory)).toBe(true);
    return { ...worktree, project };
  }

  async function hostListsWorkspace(workspaceId: string): Promise<boolean> {
    const { entries } = await client.fetchWorkspaces();
    return entries.some((entry) => entry.id === workspaceId);
  }

  async function archiveFromCompactHeader(page: Page) {
    await page.getByRole("button", { name: "Workspace actions", exact: true }).click();
    await page.getByRole("menuitem", { name: "Archive workspace", exact: true }).click();
  }

  test("the compact workspace header confirms risky worktree archive", async ({ page }) => {
    const worktree = await createWorktree("archive-risk-header");
    await seedUncommittedFile(client, worktree.workspaceDirectory);
    await page.setViewportSize({ width: 390, height: 844 });
    const route = buildHostWorkspaceRoute(getServerId(), worktree.workspaceId);
    await page.goto(route);
    const openArchive = () => archiveFromCompactHeader(page);

    const warning = await answerArchiveWarning(page, "dismiss", openArchive);
    expect(warning.message()).toContain(UNCOMMITTED_FILE_WARNING);
    await expectAppRoute(page, route);
    expect(await hostListsWorkspace(worktree.workspaceId)).toBe(true);
    expect(existsSync(worktree.workspaceDirectory)).toBe(true);

    await answerArchiveWarning(page, "accept", openArchive);
    await expect(page).toHaveURL(/\/new(?:\?|$)/);
    await expect.poll(() => hostListsWorkspace(worktree.workspaceId)).toBe(false);
    await expect.poll(() => existsSync(worktree.workspaceDirectory)).toBe(false);
    createdWorktreeDirectories.delete(worktree.workspaceDirectory);
  });

  test("the compact workspace header archive keeps a subsequently opened workspace active", async ({
    page,
  }) => {
    const serverId = getServerId();
    const worktree = await createWorktree("archive-risk-header-switch");
    const inspectRequest = await holdArchiveInspectRequest(page, worktree);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(buildHostWorkspaceRoute(serverId, worktree.workspaceId));

    await page.getByRole("button", { name: "Workspace actions", exact: true }).click();
    await expect(
      page.getByRole("menuitem", { name: "Copy branch name", exact: true }),
    ).toBeVisible();
    inspectRequest.arm();
    await page.getByRole("menuitem", { name: "Archive workspace", exact: true }).click();
    await inspectRequest.waitForHeld();
    await openMobileAgentSidebar(page);
    await workspaceRow(page, worktree.project.workspaceId).click();
    const openedRoute = buildHostWorkspaceRoute(serverId, worktree.project.workspaceId);
    await expectAppRoute(page, openedRoute);

    inspectRequest.release();
    await expect.poll(() => hostListsWorkspace(worktree.workspaceId)).toBe(false);
    await expectAppRoute(page, openedRoute);
  });

  // Archives the open worktree with `startArchive`, opens the project's main workspace while the
  // host's archive inspect answer is held, then lets the answer through.
});
