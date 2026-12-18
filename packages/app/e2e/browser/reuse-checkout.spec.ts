import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test, expect } from "../support/fixtures";
import { gotoAppShell } from "../support/helpers/app";
import {
  openAddProjectFlow,
  chooseAddProjectTab,
  addProjectFlowInput,
  chooseAddProjectLocation,
  addProjectFlowSubmit,
  addProjectFlow,
} from "../support/helpers/add-project-flow";

test("a matching clone collision can open the checkout without discarding local work", async ({
  page,
}) => {
  const root = await mkdtemp(path.join(tmpdir(), "paseo-reuse-"));
  const cwd = path.join(root, "sample-app");
  try {
    await mkdir(cwd);
    execFileSync("git", ["init", "-q", cwd]);
    execFileSync("git", ["remote", "add", "origin", "git@github.invalid:example/sample-app.git"], {
      cwd,
    });
    await writeFile(path.join(cwd, "draft.txt"), "keep this draft");
    await gotoAppShell(page);
    await openAddProjectFlow(page);
    await chooseAddProjectTab(page, "clone");
    await addProjectFlowInput(page).fill("https://github.invalid/example/sample-app.git");
    await chooseAddProjectLocation(page, root);
    await expect(addProjectFlowSubmit(page)).toBeEnabled();
    const dialog = page.waitForEvent("dialog");
    const click = addProjectFlowSubmit(page).click();
    const prompt = await dialog;
    const message = prompt.message();
    await prompt.accept();
    await click;
    expect(message).toContain("Folder already exists");
    expect(message).toContain(cwd);
    await expect(addProjectFlow(page)).toBeHidden();
    await expect(page).toHaveURL(/\/new\?.*projectId=/u);
    await expect(page.getByText("sample-app", { exact: true }).first()).toBeVisible();
    expect(await readFile(path.join(cwd, "draft.txt"), "utf8")).toBe("keep this draft");
    if (process.env.PASEO_REUSE_CAPTURE)
      await page.screenshot({ path: process.env.PASEO_REUSE_CAPTURE });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
