import type { AgentDirectoryEntry } from "@/types/agent-directory";
import type { ProjectSummary } from "@/utils/projects";
import { shortenPath } from "@/utils/shorten-path";

export const PROJECT_OPTION_PREFIX = "project:";

export interface ScheduleAgentOption {
  id: string;
  value: string;
  label: string;
  description: string;
  provider: string;
}
export interface ScheduleWorkspaceOption {
  id: string;
  value: string;
  label: string;
  description: string;
  agents: ScheduleAgentOption[];
}

export interface ScheduleProjectTarget {
  workspaces?: ScheduleWorkspaceOption[];
  optionId: string;
  serverId: string;
  serverName: string;
  projectViewKey: string;
  projectName: string;
  cwd: string;
  isGit: boolean;
}

export function buildProjectOptionId(serverId: string, projectViewKey: string): string {
  return `${PROJECT_OPTION_PREFIX}${serverId}:${projectViewKey}`;
}

/**
 * The project roots the schedule form can target: one per online host of each
 * project, keyed by (serverId, cwd). The schedules list reuses this set to name
 * a schedule's stored cwd; the two surfaces must agree on what "a project" is.
 */
export function buildScheduleProjectTargets(
  projects: readonly ProjectSummary[],
  agents?: readonly Pick<
    AgentDirectoryEntry,
    "id" | "workspaceId" | "serverId" | "title" | "archivedAt" | "provider"
  >[],
): ScheduleProjectTarget[] {
  const targets: ScheduleProjectTarget[] = [];
  const byWorkspace = new Map<string, ScheduleAgentOption[]>();
  for (const agent of agents ?? []) {
    if (agent.archivedAt || !agent.workspaceId) continue;
    const key = JSON.stringify([agent.serverId, agent.workspaceId]);
    const list = byWorkspace.get(key) ?? [];
    list.push({
      id: agent.id,
      value: agent.id,
      label: agent.title?.trim() || "Untitled agent",
      description: agent.provider + " · " + agent.id.slice(0, 8),
      provider: agent.provider,
    });
    byWorkspace.set(key, list);
  }
  for (const project of projects) {
    for (const host of project.hosts) {
      const cwd = host.repoRoot.trim();
      if (!host.isOnline || !cwd) {
        continue;
      }
      targets.push({
        workspaces:
          agents &&
          host.workspaces
            .filter((w) => !w.archivingAt)
            .map((w) => ({
              id: w.id,
              value: w.id,
              label: w.title?.trim() || w.name,
              description: [w.currentBranch, w.id].filter(Boolean).join(" · "),
              agents: byWorkspace.get(JSON.stringify([host.serverId, w.id])) ?? [],
            })),
        optionId: buildProjectOptionId(host.serverId, project.viewKey),
        serverId: host.serverId,
        serverName: host.serverName,
        projectViewKey: project.viewKey,
        projectName: host.projectName,
        cwd,
        isGit: host.worktreeSupport === "supported",
      });
    }
  }
  return targets;
}

function projectNameKey(serverId: string, cwd: string): string {
  return `${serverId}:${cwd.trim()}`;
}

/** Map (serverId, cwd) -> project name for naming a schedule's stored cwd. */
export function buildProjectNameByCwd(
  targets: readonly ScheduleProjectTarget[],
): Map<string, string> {
  const byCwd = new Map<string, string>();
  for (const target of targets) {
    byCwd.set(projectNameKey(target.serverId, target.cwd), target.projectName);
  }
  return byCwd;
}

/**
 * Name a stored cwd for display: the matching project name when the client
 * knows this root on this host, otherwise the shortened path itself. Never
 * blank, never a claim the client cannot back up.
 */
export function describeScheduleCwd(input: {
  serverId: string;
  cwd: string;
  projectNameByCwd: ReadonlyMap<string, string>;
}): string {
  return (
    input.projectNameByCwd.get(projectNameKey(input.serverId, input.cwd)) ?? shortenPath(input.cwd)
  );
}
