interface Project {
  projectKey: string | null;
  hosts: readonly { serverId: string }[];
}

export function githubRepoFromProjectKey(key: string | null | undefined): string | null {
  return /^remote:github\.com\/([a-z0-9_-]+\/[a-z0-9_.-]+)$/iu.exec(key ?? "")?.[1] ?? null;
}

/** Only a full, public-format GitHub identity can safely seed a clone on a different host. */
export function missingRemoteRepo(
  selected: Project | null,
  projects: readonly Project[],
  serverId: string,
): string | null {
  const key = selected?.projectKey;
  if (
    !key ||
    projects.some(
      (project) =>
        project.projectKey?.toLowerCase() === key.toLowerCase() &&
        project.hosts.some((host) => host.serverId === serverId),
    )
  )
    return null;
  return githubRepoFromProjectKey(key);
}
