import { describe, expect, it } from "vitest";
import { missingRemoteRepo } from "./missing-remote";
import { openAddProjectFlow } from "./model";
const app = { projectKey: "remote:github.com/team/app", hosts: [{ serverId: "a" }] };
describe("remote projects", () => {
  it("suggests a missing GitHub checkout only on hosts without it", () => {
    expect(missingRemoteRepo(app, [app], "b")).toBe("team/app");
    expect(missingRemoteRepo(app, [app], "a")).toBeNull();
    expect(missingRemoteRepo(app, [app, { ...app, hosts: [{ serverId: "b" }] }], "b")).toBeNull();
  });
  it("never guesses a remote from local paths, subdirectories or credentials", () => {
    for (const projectKey of [
      "path:/repo",
      "remote:github.com/team/app#subdir:site",
      "remote:git@github.com/team/app",
      null,
    ]) {
      expect(missingRemoteRepo({ ...app, projectKey }, [app], "b")).toBeNull();
    }
  });
  it("opens the intended clone form without submitting", () => {
    expect(
      openAddProjectFlow({ hosts: [], preferredHostId: "b", cloneRepo: "team/app" }),
    ).toMatchObject({
      hostId: "b",
      tab: "clone",
      clone: { query: "team/app" },
      submission: { status: "idle" },
    });
  });
});
