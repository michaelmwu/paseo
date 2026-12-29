export interface RouteLeaveGuard {
  isDirty: () => boolean;
  confirmDiscard: () => Promise<boolean>;
  onStayed?: () => void;
}

let activeGuard: RouteLeaveGuard | null = null;

export function registerActiveRouteLeaveGuard(guard: RouteLeaveGuard | null): () => void {
  activeGuard = guard;
  return () => {
    if (activeGuard === guard) activeGuard = null;
  };
}

export function confirmRouteLeaveIfDirty(): Promise<boolean> | undefined {
  const guard = activeGuard;
  if (!guard?.isDirty()) return undefined;
  return guard.confirmDiscard().then((approved) => {
    // App visit replay asks before it navigates, so there is no popstate to restore on Cancel.
    if (!approved) guard.onStayed?.();
    return approved;
  });
}
