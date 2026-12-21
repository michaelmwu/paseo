import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { gateNextAgentMessage } from "../support/helpers/agent-message-gate";
import { expectComposerDraft, fillComposerDraft, submitMessage } from "../support/helpers/composer";
import { expectAgentIdle } from "../support/helpers/agent-stream";
import { expectAgentTabActive } from "../support/helpers/launcher";
import { test, expect, type Page } from "../support/fixtures";
import { seedMockAgentWorkspace, openAgentRoute } from "../support/helpers/mock-agent";
import { getServerId } from "../support/helpers/server-id";
import { openChangesPanel, openChangesTreePanel } from "../support/helpers/workspace-tabs";

function visibleComposer(page: Page) {
  return page.locator("textarea[data-composer-input]").filter({ visible: true }).first();
}

for (const width of [1400, 390]) {
  test(`adds a changed file to the focused chat without replacing its composer draft at ${width}px`, async ({
    page,
  }) => {
    const workspace = await seedMockAgentWorkspace({
      repoPrefix: "add-file-to-chat-",
      title: "Target chat",
    });
    const relativePath = "src/changed file.ts";

    try {
      await mkdir(path.join(workspace.cwd, "src"), { recursive: true });
      await writeFile(path.join(workspace.cwd, relativePath), "export const changed = true;\n");
      await workspace.client.checkoutRefresh(workspace.cwd);

      await page.setViewportSize({ width, height: 900 });
      await openAgentRoute(page, {
        workspaceId: workspace.workspaceId,
        agentId: workspace.agentId,
      });

      const agentComposer = visibleComposer(page);
      await expect(agentComposer).toBeEditable({ timeout: 30_000 });
      await agentComposer.fill("Preserve this thought");

      if (width < 600) await openChangesTreePanel(page);
      else await openChangesPanel(page);
      const changedFile = page.getByTestId("diff-file-0-toggle");
      await expect(changedFile).toBeVisible({ timeout: 30_000 });
      await page.getByTestId("diff-file-0-toggle").click({ button: "right" });
      await page.getByTestId("diff-file-0-add-to-chat").click();

      const attachment = page.getByTestId("composer-workspace-file-attachment-pill");
      if (width < 600)
        await expect(
          page.getByTestId("workspace-explorer-sidebar").filter({ visible: true }),
        ).toHaveCount(0);
      await expect(attachment).toContainText("changed file.ts");
      await expect(agentComposer).toHaveValue("Preserve this thought");
      if (width >= 600) await expect(agentComposer).toBeFocused();
      else await expect(agentComposer).toBeEditable();
    } finally {
      await workspace.cleanup();
    }
  });
}

async function addChangedFileToChat(page: Page) {
  await openChangesPanel(page);
  await page.getByTestId("diff-file-0-toggle").click({ button: "right" });
  await page.getByTestId("diff-file-0-add-to-chat").click();
}

async function expectFollowUpAttachment(page: Page) {
  await expect(page.getByTestId("composer-workspace-file-attachment-pill")).toContainText(
    "follow-up.ts",
  );
}

test("keeps a file added from Changes when an earlier send fails", async ({ page }) => {
  const gate = await gateNextAgentMessage(page);
  const workspace = await seedMockAgentWorkspace({
    repoPrefix: "attachment-during-send-",
    title: "Target chat",
    featureValues: { mockPromptRejections: 1 },
  });

  try {
    await writeFile(path.join(workspace.cwd, "follow-up.ts"), "export const followUp = true;\n");
    await workspace.client.checkoutRefresh(workspace.cwd);
    await openAgentRoute(page, workspace);
    await expectAgentIdle(page);
    const firstMessage = "Send this first.";
    await submitMessage(page, firstMessage);
    expect(await gate.waitForRequest()).toMatchObject({
      agentId: workspace.agentId,
      text: firstMessage,
    });

    await addChangedFileToChat(page);
    await expectFollowUpAttachment(page);

    gate.accept();
    const outboxEntry = page
      .getByRole("button", { name: "Discard saved message", exact: true })
      .locator("xpath=../..")
      .filter({ has: page.getByText(firstMessage, { exact: true }) });
    await expect(
      outboxEntry.getByText("Requested mock prompt rejection", { exact: true }),
    ).toBeVisible();
    await expect(
      outboxEntry.getByText("Delivery is unconfirmed. Check status before taking another action.", {
        exact: true,
      }),
    ).toBeVisible();
    await expectAgentTabActive(page, workspace.agentId);
    await expectFollowUpAttachment(page);
    await expectComposerDraft(page, "");
  } finally {
    await workspace.cleanup();
  }
});

const unconfirmedDelivery = "Delivery is unconfirmed. Check status before taking another action.";

async function persistedReviewChecks(page: Page, agentId: string, text: string) {
  return page.evaluate(
    ({ agentId: targetId, text: prompt }) => {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith("paseo-message-outbox-item-v1:")) continue;
        const item = JSON.parse(localStorage.getItem(key) ?? "{}");
        if (item.agentId === targetId && item.text === prompt && item.status === "needs_review") {
          return Number(item.statusChecks ?? 0);
        }
      }
      return null;
    },
    { agentId, text },
  );
}

test("announces an unconfirmed foreground send once without disturbing the composer", async ({
  page,
}) => {
  const gate = await gateNextAgentMessage(page);
  const workspace = await seedMockAgentWorkspace({
    repoPrefix: "outbox-announcement-",
    title: "Synthetic announcement",
    featureValues: { mockPromptRejections: 1 },
  });
  try {
    await writeFile(path.join(workspace.cwd, "follow-up.ts"), "export const followUp = true;\n");
    await workspace.client.checkoutRefresh(workspace.cwd);
    await openAgentRoute(page, workspace);
    await expectAgentIdle(page);
    const announcement = page.getByTestId("composer-outbox-announcement");
    await expect(announcement).toHaveText("");
    await expect(announcement).toHaveAttribute("role", "status");
    await expect(announcement).toHaveAttribute("aria-live", "polite");

    const prompt = "Synthetic pending delivery.";
    await submitMessage(page, prompt);
    expect(await gate.waitForRequest()).toMatchObject({ agentId: workspace.agentId, text: prompt });
    await addChangedFileToChat(page);
    await expectFollowUpAttachment(page);
    const draft = "Synthetic unsent draft.";
    await fillComposerDraft(page, draft);
    await expect(visibleComposer(page)).toBeFocused();
    await expectComposerDraft(page, draft);
    await expect(announcement).toHaveText("");
    await announcement.evaluate((region) => {
      let changes = 0;
      new MutationObserver(() => {
        region.dataset.announcementChanges = String(++changes);
      }).observe(region, { childList: true, characterData: true, subtree: true });
    });

    gate.accept();
    await expect(announcement).toHaveText(unconfirmedDelivery);
    await expect(announcement).toHaveAttribute("data-announcement-changes", "1");
    await expect(visibleComposer(page)).toBeFocused();
    await expectAgentTabActive(page, workspace.agentId);
    await expectFollowUpAttachment(page);
    await expectComposerDraft(page, draft);

    const outboxEntry = page
      .getByRole("button", { name: "Discard saved message", exact: true })
      .locator("xpath=../..")
      .filter({ has: page.getByText(prompt, { exact: true }) });
    await expect(
      outboxEntry.getByText("Requested mock prompt rejection", { exact: true }),
    ).toBeVisible();
    if (process.env.PASEO_OUTBOX_ANNOUNCEMENT_SCREENSHOT) {
      await page.screenshot({ path: process.env.PASEO_OUTBOX_ANNOUNCEMENT_SCREENSHOT });
    }

    // Checking the same receipt is read-only and can put this item back into needs_review.
    const check = outboxEntry.getByRole("button", { name: "Check delivery status", exact: true });
    const checks = await persistedReviewChecks(page, workspace.agentId, prompt);
    await check.click();
    await expect
      .poll(async () => (await persistedReviewChecks(page, workspace.agentId, prompt)) ?? -1)
      .toBeGreaterThan(checks ?? 0);
    await expect(outboxEntry.getByText(unconfirmedDelivery, { exact: true })).toBeVisible();
    await expect(announcement).toHaveAttribute("data-announcement-changes", "1");
    await expectFollowUpAttachment(page);
    await expectComposerDraft(page, draft);
    expect(gate.requestCount()).toBe(1);

    await page.reload();
    await expect(outboxEntry.getByText(unconfirmedDelivery, { exact: true })).toBeVisible();
    await expect(announcement).toHaveText("");
    await expectFollowUpAttachment(page);
    await expectComposerDraft(page, draft);
    expect(gate.requestCount()).toBe(1);
  } finally {
    await workspace.cleanup();
  }
});

test("does not announce a send that becomes unconfirmed in another workspace", async ({ page }) => {
  const gate = await gateNextAgentMessage(page);
  const target = await seedMockAgentWorkspace({
    repoPrefix: "outbox-inactive-target-",
    title: "Synthetic inactive target",
    featureValues: { mockPromptRejections: 1 },
  });
  const other = await seedMockAgentWorkspace({
    repoPrefix: "outbox-inactive-control-",
    title: "Synthetic foreground control",
  });
  try {
    await openAgentRoute(page, target);
    await expectAgentIdle(page);
    const prompt = "Synthetic background result.";
    await submitMessage(page, prompt);
    expect(await gate.waitForRequest()).toMatchObject({ agentId: target.agentId, text: prompt });

    const row = (workspaceId: string) =>
      page.getByTestId(`sidebar-workspace-row-${getServerId()}:${workspaceId}`);
    await row(other.workspaceId).click();
    await expectAgentTabActive(page, other.agentId);
    const announcement = page.getByTestId("composer-outbox-announcement");
    await expect(announcement).toHaveText("");
    gate.accept();
    // Synchronize on the persisted outcome while the sending composer is inactive.
    await expect.poll(() => persistedReviewChecks(page, target.agentId, prompt)).not.toBeNull();
    await expect(announcement).toHaveText("");
    await row(target.workspaceId).click();
    await expectAgentTabActive(page, target.agentId);
    await expect(page.getByText(unconfirmedDelivery, { exact: true })).toBeVisible();
    await expect(announcement).toHaveText("");
    expect(gate.requestCount()).toBe(1);
  } finally {
    await other.cleanup();
    await target.cleanup();
  }
});
