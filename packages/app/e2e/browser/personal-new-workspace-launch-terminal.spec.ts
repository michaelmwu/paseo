import { expect, test } from "../support/fixtures";
import { gotoAppShell } from "../support/helpers/app";
import { waitForSidebarHydration } from "../support/helpers/workspace-ui";
import {
  expectNewWorkspaceDraft,
  fillNewWorkspaceDraft,
  openNewWorkspaceComposer,
  selectWorkspaceIsolation,
} from "../support/helpers/new-workspace";
import { attachComposerTestImage, expectAttachmentPill } from "../support/helpers/composer";
import { seedWorkspace, type SeededWorkspace } from "../support/helpers/seed-client";
import {
  expectTerminalLaunchSelected,
  expectTerminalOutputContains,
  expectTerminalPreviewCommand,
  expectWorkspaceOpensWithTerminalTab,
  fillTerminalPrompt,
  selectLaunchOption,
  rejectTerminalCreation,
  submitTerminalLaunch,
  terminalLaunchSubmit,
  terminalPromptInput,
  type TerminalProfile,
} from "../support/helpers/new-workspace-launch";

// Someone who wants a terminal agent instead of a chat: they pick a profile
// from the meta-row control, type a prompt, and the daemon actually spawns the
// resolved command with their prompt substituted in — no mocking Paseo's own
// code, the "profile" here is a real, harmless binary the daemon really runs.
//
// The sentinel becomes `$0` (a positional shell parameter, not string
// interpolation into the script source), so the prompt reaches the process
// exactly as typed with no injection risk. `cat` waits for input until project
// cleanup kills the terminal, so attachment does not race a fixed process lifetime.
const PROMPT_PROFILE: TerminalProfile = {
  id: "e2e-echo-prompt",
  name: "Echo Prompt",
  command: "/bin/sh",
  args: ["-c", 'echo captured: "$0"; exec cat', "{{{prompt}}}"],
};

// No sentinel anywhere: takes no prompt, composer goes read-only.
const BARE_PROFILE: TerminalProfile = {
  id: "e2e-echo-bare",
  name: "Bare Echo",
  command: "/bin/sh",
  args: ["-c", "echo bare-launch-static-line; exec cat"],
};

test.use({
  e2eDaemonConfig: { version: 1, daemon: { terminalProfiles: [PROMPT_PROFILE, BARE_PROFILE] } },
});

test.describe("New workspace: launching a terminal", () => {
  let workspace: SeededWorkspace;

  test.beforeEach(async () => {
    workspace = await seedWorkspace({ repoPrefix: "launch-terminal-" });
  });

  test.afterEach(async () => {
    await workspace?.cleanup();
  });

  test("a failed terminal launch can become the first chat agent after reload", async ({
    page,
  }) => {
    await rejectTerminalCreation(page);
    await gotoAppShell(page);
    await waitForSidebarHydration(page);
    await openNewWorkspaceComposer(page, workspace);
    await selectWorkspaceIsolation(page, "local");
    await selectLaunchOption(page, "blank");
    await submitTerminalLaunch(page);
    await expect(
      page.getByText("Terminal creation failed for test").filter({ visible: true }).first(),
    ).toBeVisible();
    const created = (await workspace.client.fetchWorkspaces()).entries.filter(
      (entry) => entry.projectId === workspace.projectId && entry.id !== workspace.workspaceId,
    );
    expect(created).toHaveLength(1);
    await page.reload();
    await selectLaunchOption(page, "chat");
    await fillNewWorkspaceDraft(page, "First chat after terminal failure");
    await page.getByRole("button", { name: "Create", exact: true }).click();
    await expect(
      page
        .getByTestId("user-message")
        .filter({ visible: true, hasText: "First chat after terminal failure" }),
    ).toBeVisible();
    const agents = (await workspace.client.fetchAgents()).entries.filter(
      (entry) => entry.agent.workspaceId === created[0]!.id,
    );
    expect(agents).toHaveLength(1);
    const after = (await workspace.client.fetchWorkspaces()).entries.filter(
      (entry) => entry.projectId === workspace.projectId && entry.id !== workspace.workspaceId,
    );
    expect(after.map((entry) => entry.id)).toEqual([created[0]!.id]);
  });

  test("a profile that takes a prompt launches with it as its trailing argument; a profile without the sentinel launches bare from Launch", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await gotoAppShell(page);
    await waitForSidebarHydration(page);

    await test.step("pick a profile that takes a prompt, type one, and submit", async () => {
      await openNewWorkspaceComposer(page, {
        projectKey: workspace.projectKey,
        projectDisplayName: workspace.projectDisplayName,
      });
      await fillNewWorkspaceDraft(page, "Saved chat draft, not a terminal command");
      await attachComposerTestImage(page);
      await selectLaunchOption(page, PROMPT_PROFILE.id);
      await expectTerminalLaunchSelected(page, PROMPT_PROFILE.name);

      await fillTerminalPrompt(page, "fix the flaky test");
      await submitTerminalLaunch(page);
    });

    await test.step("the workspace opens with a terminal tab, and the profile received the prompt", async () => {
      await expectWorkspaceOpensWithTerminalTab(page);
      await expectTerminalOutputContains(page, "captured: fix the flaky test");
    });
    const firstWorkspaceUrl = page.url();

    await test.step("a profile without the sentinel is read-only and shows the resolved command", async () => {
      await openNewWorkspaceComposer(page, {
        projectKey: workspace.projectKey,
        projectDisplayName: workspace.projectDisplayName,
      });
      await page.reload();
      await selectLaunchOption(page, "chat");
      await expectNewWorkspaceDraft(page, "Saved chat draft, not a terminal command");
      await expectAttachmentPill(page, "composer-image-attachment-pill");
      await selectLaunchOption(page, BARE_PROFILE.id);
      await expect(terminalPromptInput(page)).toHaveCount(0);
      await expectTerminalPreviewCommand(page, "/bin/sh -c echo bare-launch-static-line; exec cat");
      await expect(terminalLaunchSubmit(page)).toHaveText("Launch");
    });

    await test.step("Launch starts the profile bare, with no prompt to send", async () => {
      await submitTerminalLaunch(page);
      await expectWorkspaceOpensWithTerminalTab(page);
      await expectTerminalOutputContains(page, "bare-launch-static-line");
      expect(page.url()).not.toBe(firstWorkspaceUrl);
    });
  });
});
