import { create } from "zustand";

interface SidebarJump {
  kind: "workspace" | "project";
  key: string;
}
export const useSidebarJump = create<{ pending: SidebarJump | null }>(() => ({ pending: null }));
