export function hasDeliveryLocks() {
  return typeof navigator !== "undefined" && Boolean(navigator.locks);
}

export async function withDeliveryLock<T>(
  item: { serverId: string; agentId: string },
  operation: () => Promise<T>,
): Promise<T> {
  const name = JSON.stringify(["paseo-outbox", item.serverId, item.agentId]);
  if (hasDeliveryLocks()) return navigator.locks.request(name, operation);
  return operation();
}
