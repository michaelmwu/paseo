import { lstat } from "node:fs/promises";
import { join } from "node:path";
import { parseGitRemoteLocation } from "@getpaseo/protocol/git-remote";
import { runGitCommand } from "../utils/run-git-command.js";

export async function isMatchingCheckout(cwd: string, remote: string): Promise<boolean> {
  const wanted = parseGitRemoteLocation(remote);
  if (!wanted) return false;
  try {
    if (!(await lstat(cwd)).isDirectory()) return false;
    const marker = await lstat(join(cwd, ".git"));
    if (!marker.isDirectory() && !marker.isFile()) return false;
    const options = { cwd, timeout: 5000, maxOutputBytes: 4096 };
    const root = await runGitCommand(["rev-parse", "--show-prefix"], options);
    if (root.stdout.trim() || root.truncated) return false;
    const result = await runGitCommand(["remote", "get-url", "origin"], options);
    if (result.truncated) return false;
    const actual = parseGitRemoteLocation(result.stdout.trim());
    if (!actual || actual.host !== wanted.host || actual.port !== wanted.port) return false;
    return actual.host === "github.com"
      ? actual.path.toLowerCase() === wanted.path.toLowerCase()
      : actual.path === wanted.path;
  } catch {
    return false;
  }
}
