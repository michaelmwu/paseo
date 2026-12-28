import type { ProjectDescriptor, WorkspaceDescriptor } from "@/stores/session-store";

type WorkspaceContext = Pick<WorkspaceDescriptor, "workspaceDirectory" | "title" | "name">;

function normalizedPath(path: string): string {
  const slashed = path.replaceAll("\\", "/");
  return (/^(?:[a-z]:\/|\/\/)/i.test(slashed) ? slashed.toLowerCase() : slashed).replace(
    /\/+$/,
    "",
  );
}

function words(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** Only the first three positive matches become suggestions. Keep the rest in the normal directory order. */
export function assignmentProjectChoices(
  projects: Iterable<ProjectDescriptor>,
  workspace: WorkspaceContext | undefined,
  parentProjectId: string | null | undefined,
  recentIds: readonly string[],
) {
  const cwd = normalizedPath(workspace?.workspaceDirectory ?? "");
  const titleWords = new Set(words(workspace?.title || workspace?.name || ""));
  const sorted = Array.from(projects).sort(
    (a, b) =>
      a.projectDisplayName.localeCompare(b.projectDisplayName) ||
      a.projectRootPath.localeCompare(b.projectRootPath) ||
      a.projectId.localeCompare(b.projectId),
  );
  const recentRank = new Map(recentIds.map((id, index) => [id, recentIds.length - index]));
  const ranked = sorted
    .map((project) => {
      const root = normalizedPath(project.projectRootPath);
      const contains = root !== "" && (cwd === root || cwd.startsWith(root + "/"));
      const nameWords = new Set(words(project.projectDisplayName));
      const shared = [...nameWords].filter(
        (word) => word.length >= 3 && titleWords.has(word),
      ).length;
      const recent = recentRank.get(project.projectId) ?? 0;
      return {
        project,
        parent: project.projectId === parentProjectId,
        rootLength: contains ? root.length : 0,
        shared,
        recent,
      };
    })
    .filter((row) => row.parent || row.rootLength || row.shared || row.recent > 0);
  ranked.sort(
    (a, b) =>
      Number(b.parent) - Number(a.parent) ||
      b.rootLength - a.rootLength ||
      b.shared - a.shared ||
      b.recent - a.recent,
  );
  const suggested = ranked.slice(0, 3).map((row) => row.project);
  const suggestedIds = new Set(suggested.map((project) => project.projectId));
  return {
    sorted,
    suggested,
    others: sorted.filter((project) => !suggestedIds.has(project.projectId)),
  };
}

export function filterAssignmentProjects(projects: readonly ProjectDescriptor[], query: string) {
  const terms = query.toLowerCase().replaceAll("\\", "/").trim().split(/\s+/);
  return projects.filter((project) => {
    const candidate = (project.projectDisplayName + " " + project.projectRootPath)
      .toLowerCase()
      .replaceAll("\\", "/");
    return terms.every((term) => candidate.includes(term));
  });
}
