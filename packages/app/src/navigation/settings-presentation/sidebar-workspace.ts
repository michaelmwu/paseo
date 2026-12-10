import { useStore } from "zustand";
import { useIsCompactFormFactor } from "@/constants/layout";
import { useActiveWorkspaceSelection } from "@/stores/navigation-active-workspace-store";
import { resolveSidebarRevealWorkspace } from "./model";
import { settingsPresentation } from "./session";

export function useSidebarRevealWorkspace(pathname: string) {
  const active = useActiveWorkspaceSelection();
  const compact = useIsCompactFormFactor();
  const origin = useStore(settingsPresentation.store, (state) => state.sidebarReturn);
  return resolveSidebarRevealWorkspace(active, origin, pathname, compact);
}
