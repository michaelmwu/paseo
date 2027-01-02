import { resolveSidebarJumpProject, useSidebarJump } from "./sidebar-jump";
import { describe, expect, test, vi } from "vitest";
import type { ProjectSummary } from "@/utils/projects";
import { useSidebarViewStore } from "@/stores/sidebar-view-store";
import { revealSidebarProject, reconcileSidebarProjectFilters } from "./project-reveal";
import type { SidebarWorkspaceEntry } from "@/hooks/use-sidebar-workspaces-list";
import {
  resolveActiveProjectFilters,
  resolveSidebarProjectFilterHosts,
  toggleSidebarProjectFilter,
  upgradeSidebarProjectFilters,
} from "@/projects/sidebar-project-filter";
import { filterWorkspacesByProjects } from "./sidebar-project-filter";

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn().mockResolvedValue(null),
    setItem: vi.fn().mockResolvedValue(undefined),
    removeItem: vi.fn().mockResolvedValue(undefined),
  },
}));

const alpha = { viewKey: "alpha", hosts: [{ serverId: "desktop", projectId: "app " }] };
const beta = { viewKey: "beta", hosts: [{ serverId: "laptop", projectId: "app " }] };
const gamma = { viewKey: "gamma", hosts: [{ serverId: "desktop", projectId: "other" }] };
const linked = { viewKey: "linked", hosts: [...alpha.hosts, ...beta.hosts] };

function workspace(workspaceId: string, projectViewKey: string): SidebarWorkspaceEntry {
  return {
    workspaceKey: `host:${workspaceId}`,
    serverId: "host",
    workspaceId,
    projectViewKey,
    projectName: projectViewKey,
    projectRootPath: `/repo/${projectViewKey}`,
    workspaceDirectory: `/repo/${projectViewKey}/${workspaceId}`,
    workspaceDirectoryLabel: workspaceId,
    projectKind: "git",
    workspaceKind: "worktree",
    name: workspaceId,
    title: null,
    pinnedAt: null,
    labels: [],
    currentBranch: "main",
    statusBucket: "done",
    statusEnteredAt: null,
    waitingOn: 0,
    heartbeatCount: 0,
    createdAt: null,
    lastUserMessageAt: null,
    archivingAt: null,
    diffStat: null,
    prHint: null,
    archiveHasUncommittedChanges: null,
    archiveUnpushedCommitCount: null,
    scripts: [],
    hasRunningScripts: false,
  };
}

describe("resolveActiveProjectFilters", () => {
  test("reads an empty stored filter as every project", () => {
    expect(resolveActiveProjectFilters([], [alpha, beta])).toEqual([]);
  });

  test("keeps only the keys that still name a project it can see", () => {
    expect(resolveActiveProjectFilters(["alpha", "gone"], [alpha, beta])).toEqual(["alpha"]);
    expect(resolveActiveProjectFilters(["alpha", "beta"], [alpha, beta])).toEqual([
      "alpha",
      "beta",
    ]);
  });

  // Nothing deletes the stored keys, so a filter naming only projects on a host that has not
  // connected yet must go inert rather than blank the sidebar. It comes back with the host.
  test("goes inert instead of matching nothing", () => {
    expect(resolveActiveProjectFilters(alpha.hosts, [beta])).toEqual([]);
    expect(resolveActiveProjectFilters(alpha.hosts, [])).toEqual([]);
  });

  test("follows only the selected members through link and unlink with another project selected", () => {
    const filters = [...alpha.hosts, ...gamma.hosts];
    expect(resolveActiveProjectFilters(filters, [linked, gamma])).toEqual(["linked", "gamma"]);
    expect(resolveActiveProjectFilters(filters, [alpha, beta, gamma])).toEqual(["alpha", "gamma"]);
  });

  test("selects both placements of a linked row and can clear that row after regrouping", () => {
    const filters = toggleSidebarProjectFilter(gamma.hosts, linked);
    expect(resolveActiveProjectFilters(filters, [alpha, beta, gamma])).toEqual([
      "alpha",
      "beta",
      "gamma",
    ]);
    expect(toggleSidebarProjectFilter(filters, { ...linked, viewKey: "regrouped" })).toEqual(
      gamma.hosts,
    );
  });

  test("saves and clears the full group from a row scoped to one host", () => {
    const fullHosts = resolveSidebarProjectFilterHosts(alpha, [linked, gamma]);
    const filters = toggleSidebarProjectFilter(gamma.hosts, alpha, fullHosts);

    expect(filters).toEqual([...gamma.hosts, ...linked.hosts]);
    expect(resolveActiveProjectFilters(filters, [beta])).toEqual(["beta"]);
    expect(toggleSidebarProjectFilter(filters, alpha, fullHosts)).toEqual(gamma.hosts);
  });

  test("selects an unchecked row even if a hidden group member is already selected", () => {
    const filters = toggleSidebarProjectFilter(beta.hosts, alpha, linked.hosts);

    expect(filters).toEqual([...beta.hosts, ...alpha.hosts]);
    expect(resolveActiveProjectFilters(filters, [alpha])).toEqual(["alpha"]);
  });

  test("upgrades only legacy keys whose placements have loaded", () => {
    const filters = ["alpha", "gamma"];
    expect(upgradeSidebarProjectFilters(filters, [])).toBe(filters);
    const upgraded = upgradeSidebarProjectFilters(filters, [alpha]);
    expect(upgraded).toEqual([...alpha.hosts, "gamma"]);
    expect(resolveActiveProjectFilters(upgraded, [linked, gamma])).toEqual(["linked", "gamma"]);
  });
});

describe("filterWorkspacesByProjects", () => {
  const workspaces = [
    workspace("one", "alpha"),
    workspace("two", "alpha"),
    workspace("three", "beta"),
  ];

  function filtered(projectFilters: string[]) {
    return filterWorkspacesByProjects({ workspaces, projectFilters }).map(
      (entry) => entry.workspaceId,
    );
  }

  test("keeps every workspace when nothing is pinned", () => {
    expect(filtered([])).toEqual(["one", "two", "three"]);
  });

  test("keeps the workspaces of the pinned projects", () => {
    expect(filtered(["alpha"])).toEqual(["one", "two"]);
    expect(filtered(["beta"])).toEqual(["three"]);
    expect(filtered(["alpha", "beta"])).toEqual(["one", "two", "three"]);
  });

  test("keeps nothing for a project with no workspaces", () => {
    expect(filtered(["gamma"])).toEqual([]);
  });
});

test("a jump only extends an allowlist that is active after selecting the project's host", () => {
  function project(viewKey: string, serverId: string): ProjectSummary {
    return {
      viewKey,
      projectName: viewKey,
      hostCount: 1,
      onlineHostCount: 1,
      totalWorkspaceCount: 0,
      hosts: [
        {
          serverId,
          projectId: viewKey,
          projectName: viewKey,
          projectCustomName: null,
          serverName: serverId,
          isOnline: true,
          repoRoot: "/" + viewKey,
          worktreeSupport: "supported",
          workspaceCount: 0,
          workspaces: [],
        },
      ],
    };
  }
  const b = project("b", "host-b");
  const c = project("c", "host-b");
  const catalog = [b, c].map(({ viewKey, hosts }) => ({ viewKey, hosts, workspaces: [] }));
  // Cmd-K's globally allocated key can differ from the filtered sidebar's key.
  const selected = { ...b, viewKey: "b:collision" };
  const previous = useSidebarViewStore.getState();
  try {
    useSidebarViewStore.setState({ hostFilters: ["host-b"], projectFilters: ["a"] });
    revealSidebarProject(selected, { isCompact: false, docked: true });
    const pending = useSidebarJump.getState().pending;
    if (pending?.kind !== "project") throw new Error("Expected a project jump");
    const target = resolveSidebarJumpProject(pending, catalog);
    expect(target?.viewKey).toBe("b");
    reconcileSidebarProjectFilters(target!.viewKey, catalog, new Map());
    expect(useSidebarViewStore.getState().projectFilters).toEqual(["a"]);
    useSidebarViewStore.setState({ hostFilters: ["host-a"], projectFilters: ["c"] });
    revealSidebarProject(selected, { isCompact: false, docked: true });
    reconcileSidebarProjectFilters(b.viewKey, catalog.slice(1), new Map());
    expect(useSidebarViewStore.getState().projectFilters).toEqual(["c"]);
    reconcileSidebarProjectFilters(b.viewKey, catalog, new Map());
    expect(useSidebarViewStore.getState().hostFilters).toContain("host-b");
    expect(useSidebarViewStore.getState().projectFilters).toEqual([
      "c",
      { serverId: "host-b", projectId: "b" },
    ]);
  } finally {
    useSidebarViewStore.setState(previous);
    useSidebarJump.setState({ pending: null });
  }
});

test("a late directory entry reconciles only the filters that still hide the heading", () => {
  const row = { ...workspace("one", "beta"), labels: ["urgent"], background: true };
  const catalog = [{ ...beta, workspaces: [row] }];
  const previous = useSidebarViewStore.getState();
  try {
    const labelFilter = { ...previous.labelFilter, labels: ["urgent"] };
    useSidebarViewStore.setState({ showBackground: false, labelFilter });
    reconcileSidebarProjectFilters("beta", catalog, new Map());
    expect(useSidebarViewStore.getState().showBackground).toBe(false);
    expect(useSidebarViewStore.getState().labelFilter).toEqual(labelFilter);
    reconcileSidebarProjectFilters("beta", catalog, new Map([[row.workspaceKey, row]]));
    expect(useSidebarViewStore.getState().showBackground).toBe(true);
    expect(useSidebarViewStore.getState().labelFilter).toEqual(labelFilter);
  } finally {
    useSidebarViewStore.setState(previous);
  }
});
