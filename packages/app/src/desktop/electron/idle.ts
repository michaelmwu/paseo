const DESKTOP_SYSTEM_IDLE_COMMAND = "desktop_get_system_idle_time";

export type DesktopIpcInvoker = <T>(command: string) => Promise<T>;

export interface DesktopPresenceSample {
  idleMs: number;
  sampledAtMs: number;
  powerEpoch: number;
  state: "active" | "idle" | "locked" | "unknown";
}

export async function readDesktopPresenceSample(
  invoke: DesktopIpcInvoker,
): Promise<DesktopPresenceSample | null> {
  try {
    const sample = await invoke<DesktopPresenceSample>("desktop_get_presence_sample");
    return sample &&
      isValidIdleTimeMs(sample.idleMs) &&
      Number.isFinite(sample.sampledAtMs) &&
      Number.isInteger(sample.powerEpoch) &&
      ["active", "idle", "locked", "unknown"].includes(sample.state)
      ? sample
      : null;
  } catch {
    // An older desktop wrapper only supports the notification idle timer.
    return null;
  }
}

function isValidIdleTimeMs(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export async function readDesktopSystemIdleTimeMs(
  invoke: DesktopIpcInvoker,
): Promise<number | null> {
  try {
    const idleTimeMs = await invoke<unknown>(DESKTOP_SYSTEM_IDLE_COMMAND);
    if (!isValidIdleTimeMs(idleTimeMs)) {
      console.warn("[DesktopIdle] Invalid system idle time", idleTimeMs);
      return null;
    }
    return idleTimeMs;
  } catch (error) {
    console.warn("[DesktopIdle] Failed to read system idle time", error);
    return null;
  }
}
