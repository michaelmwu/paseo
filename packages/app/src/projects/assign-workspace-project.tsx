import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { MenuLabel, MenuItem, useMenuContext, type MenuPageDefinition } from "@/components/ui/menu";
import { useHostFeature } from "@/runtime/host-features";
import { getHostRuntimeStore } from "@/runtime/host-runtime";
import { type ProjectDescriptor, useSessionStore } from "@/stores/session-store";

interface Target {
  serverId: string;
  workspaceId: string;
}

export function useAssignProjectPage(target: Target | null): MenuPageDefinition | null {
  const { t } = useTranslation();
  const enabled = useHostFeature(target?.serverId, "workspaceAssignProject");
  return useMemo(
    () =>
      target && enabled
        ? {
            id: "assignProject",
            title: t("workspaceAssignment.action"),
            hoverIntent: false,
            content: <AssignProjectPicker {...target} />,
          }
        : null,
    [target, enabled, t],
  );
}

function AssignProjectPicker({ serverId, workspaceId }: Target) {
  const { t } = useTranslation();
  const menu = useMenuContext("AssignProjectPicker");
  const projects = useSessionStore((state) => state.sessions[serverId]?.projects);
  const choices = useMemo(
    () =>
      Array.from(projects?.values() ?? []).sort(
        (a, b) =>
          a.projectDisplayName.localeCompare(b.projectDisplayName) ||
          a.projectRootPath.localeCompare(b.projectRootPath),
      ),
    [projects],
  );
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const assign = useCallback(
    async (projectId: string) => {
      const client = getHostRuntimeStore().getClient(serverId);
      if (!client) {
        setError(t("sidebar.project.toasts.hostDisconnected"));
        return;
      }
      setPending(projectId);
      setError(null);
      try {
        await client.assignWorkspaceProject(workspaceId, projectId);
        menu.setOpen(false);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        setPending(null);
      }
    },
    [menu, serverId, t, workspaceId],
  );

  return (
    <>
      <MenuLabel>
        {t(choices.length ? "workspaceAssignment.visibility" : "schedules.noProjects")}
      </MenuLabel>
      {choices.map((project) => (
        <ProjectChoice
          key={project.projectId}
          project={project}
          pending={pending}
          assign={assign}
        />
      ))}
      {error && <MenuLabel>{error}</MenuLabel>}
    </>
  );
}

function ProjectChoice({
  project,
  pending,
  assign,
}: {
  project: ProjectDescriptor;
  pending: string | null;
  assign: (projectId: string) => Promise<void>;
}) {
  const select = useCallback(() => {
    void assign(project.projectId);
  }, [assign, project.projectId]);
  return (
    <MenuItem
      testID={`assign-workspace-project-${project.projectId}`}
      description={project.projectRootPath}
      disabled={pending !== null}
      status={pending === project.projectId ? "pending" : "idle"}
      closeOnSelect={false}
      onSelect={select}
    >
      {project.projectDisplayName}
    </MenuItem>
  );
}
