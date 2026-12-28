import { useCallback, useMemo, useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { SearchField } from "@/components/ui/search-field";
import { workspaceMruStore } from "@/workspace-switcher/mru";
import { assignmentProjectChoices, filterAssignmentProjects } from "./assignment-project-choices";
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
            scrollable: true,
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
  const workspace = useSessionStore((state) =>
    state.sessions[serverId]?.workspaces.get(workspaceId),
  );
  const [recentIds] = useState(() => {
    const workspaces = useSessionStore.getState().sessions[serverId]?.workspaces;
    const visited = new Set<string>();
    for (const entry of workspaceMruStore.getOrder()) {
      if (entry.serverId !== serverId) continue;
      const projectId = workspaces?.get(entry.workspaceId)?.projectId;
      if (projectId) visited.add(projectId);
    }
    return [...visited];
  });
  const parentProjectId = useSessionStore((state) =>
    workspace?.parentWorkspaceId
      ? state.sessions[serverId]?.workspaces.get(workspace.parentWorkspaceId)?.projectId
      : null,
  );
  const choices = useMemo(
    () => assignmentProjectChoices(projects?.values() ?? [], workspace, parentProjectId, recentIds),
    [projects, workspace, parentProjectId, recentIds],
  );
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";
  const matches = useMemo(
    () => (searching ? filterAssignmentProjects(choices.sorted, query) : choices.others),
    [choices, query, searching],
  );
  const { width } = useWindowDimensions();
  const pickerStyle = useMemo(
    () => (menu.presentation === "popover" ? { width: Math.min(width - 32, 360) } : undefined),
    [width, menu.presentation],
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

  function choice(project: ProjectDescriptor) {
    return (
      <ProjectChoice key={project.projectId} project={project} pending={pending} assign={assign} />
    );
  }

  return (
    <View style={pickerStyle}>
      {choices.sorted.length > 0 && (
        <>
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder={t("schedules.searchProjects")}
            clearAccessibilityLabel={t("hostChooser.clearSearch")}
            size="sm"
            fullWidth
            autoFocus={menu.presentation === "popover"}
            testID="assign-project-search"
          />
          <MenuLabel>{t("workspaceAssignment.visibility")}</MenuLabel>
        </>
      )}
      {!searching && choices.suggested.length > 0 && (
        <>
          <MenuLabel>{t("workspaceAssignment.suggested")}</MenuLabel>
          {choices.suggested.map(choice)}
          {matches.length > 0 && <MenuLabel>{t("workspaceAssignment.otherProjects")}</MenuLabel>}
        </>
      )}
      {matches.map(choice)}
      {(searching || choices.sorted.length === 0) && matches.length === 0 && (
        <MenuLabel>{t("schedules.noProjects")}</MenuLabel>
      )}
      {error && <MenuLabel>{error}</MenuLabel>}
    </View>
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
