import { create } from "zustand";
import { usePanelStore } from "@/stores/panel-store";
import { useSessionStore } from "@/stores/session-store";
import { useSidebarCollapsedSectionsStore } from "@/stores/sidebar-collapsed-sections-store";
import { useSidebarViewStore } from "@/stores/sidebar-view-store";
import type { ProjectSummary } from "@/utils/projects";
import { filterWorkspacesByLabels } from "./sidebar-labels";

export const useSidebarProjectReveal = create<{ pending: { viewKey: string } | null }>(() => ({
  pending: null,
}));

export function revealSidebarProject(project: ProjectSummary) {
  const view = useSidebarViewStore.getState();
  const firstHost = project.hosts[0];
  if (!firstHost) return;
  let placements = project.hosts.filter(
    (host) => !view.hostFilters.length || view.hostFilters.includes(host.serverId),
  );
  if (!placements.length) {
    view.toggleHostFilter(firstHost.serverId);
    placements = [firstHost];
  }
  if (view.projectFilters.length && !view.projectFilters.includes(project.viewKey)) {
    view.toggleProjectFilter(project.viewKey);
  }
  const workspaces = placements.flatMap((host) => host.workspaces);
  if (!view.showBackground && workspaces.length && workspaces.every((row) => row.background)) {
    view.toggleBackground();
  }
  if (view.labelFilter.labels.length) {
    const showBackground = useSidebarViewStore.getState().showBackground;
    const sessions = useSessionStore.getState().sessions;
    const visible = placements.flatMap((host) =>
      host.workspaces.flatMap((row) => {
        const entry = sessions[host.serverId]?.workspaces.get(row.id);
        return entry && (!entry.background || showBackground) ? [entry] : [];
      }),
    );
    if (!filterWorkspacesByLabels({ workspaces: visible, ...view.labelFilter }).length)
      view.clearLabelFilter();
  }
  if (view.groupMode !== "project") view.setGroupMode("project");
  const sections = useSidebarCollapsedSectionsStore.getState();
  if (sections.collapsedWorkspaces) sections.toggleWorkspacesCollapsed();
  if (sections.collapsedProjectKeys.has(project.viewKey))
    sections.setProjectCollapsed(project.viewKey, false);
  useSidebarProjectReveal.setState({ pending: { viewKey: project.viewKey } });
  const panels = usePanelStore.getState();
  panels.exitFocusMode();
  panels.openAgentListForLayout(panels.layout);
}
