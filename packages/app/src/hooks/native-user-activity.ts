const listeners = new Set<() => void>();

export function reportNativeUserActivity(): void {
  for (const listener of listeners) listener();
}

export function subscribeNativeUserActivity(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
