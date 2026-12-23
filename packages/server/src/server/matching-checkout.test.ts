import { removeTempDir, createTempDir } from "../test-utils/temp-dir.js";
import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdir, symlink, writeFile, readFile } from "node:fs/promises";

import { join } from "node:path";
import { isMatchingCheckout } from "./matching-checkout.js";
it("offers only a matching existing checkout and preserves dirty files", async () => {
  const root = await createTempDir("matching-checkout-", { cleanup: "manual" });
  try {
    const cwd = join(root, "repo");
    await mkdir(cwd);
    const remote = "https://github.com/example/repo.git";
    expect(await isMatchingCheckout(cwd, remote)).toBe(false);
    execFileSync("git", ["init", "-q", cwd]);
    execFileSync("git", ["remote", "add", "origin", "git@github.com:example/repo.git"], { cwd });
    await writeFile(join(cwd, "draft"), "preserve");
    expect(await isMatchingCheckout(cwd, remote)).toBe(true);
    for (const other of [
      "https://github.com/other/repo.git",
      "https://example.com/example/repo.git",
      "https://github.com:8443/example/repo.git",
    ]) {
      expect(await isMatchingCheckout(cwd, other)).toBe(false);
    }
    const link = join(root, "link");
    await symlink(cwd, link, "dir");
    expect(await isMatchingCheckout(link, remote)).toBe(false);
    expect(await readFile(join(cwd, "draft"), "utf8")).toBe("preserve");
  } finally {
    await removeTempDir(root);
  }
});
