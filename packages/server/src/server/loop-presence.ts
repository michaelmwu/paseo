import { createHash, timingSafeEqual } from "node:crypto";

const IDLE_THRESHOLD_MS = 60 * 60_000;
const HEARTBEAT_FRESHNESS_MS = 45_000;

export interface LoopPresenceConfig {
  clientIds: readonly string[];
  readTokenHash: Buffer;
}

export interface LoopPresenceSample {
  receivedAtMs: number;
  lastInputAtMs: number | null;
  lastDeviceInputAtMs: number | null;
  timeZone: string | null;
}

type Presence = "active" | "away" | "unknown";

export interface LoopPresenceSummary {
  atDevice: Presence;
  engagedInPaseo: Presence;
  heartbeatAgeSeconds: number | null;
  timeZone: string | null;
}

export const UNKNOWN_LOOP_PRESENCE: LoopPresenceSummary = {
  atDevice: "unknown",
  engagedInPaseo: "unknown",
  heartbeatAgeSeconds: null,
  timeZone: null,
};

export function loadLoopPresenceConfig(env: NodeJS.ProcessEnv): LoopPresenceConfig | undefined {
  const token = env.PASEO_LOOP_PRESENCE_READ_TOKEN;
  const clientIds = env.PASEO_LOOP_PRESENCE_CLIENT_IDS?.split(",").map((value) => value.trim());
  if (
    !token ||
    !/^[A-Za-z0-9_-]{32,128}$/.test(token) ||
    !clientIds?.length ||
    !clientIds.every((id) => /^cid_[a-z0-9]{8,64}$/i.test(id))
  ) {
    return undefined;
  }
  return {
    clientIds: [...new Set(clientIds)],
    readTokenHash: createHash("sha256").update(token).digest(),
  };
}

export function canReadLoopPresence(config: LoopPresenceConfig, token: string | null): boolean {
  return (
    token !== null &&
    timingSafeEqual(config.readTokenHash, createHash("sha256").update(token).digest())
  );
}

export function readLoopPresenceSample(
  heartbeat: { lastInputAt?: string; lastDeviceInputAt?: string; clientTimeZone?: string },
  receivedAtMs: number,
): LoopPresenceSample {
  const readInputAt = (value?: string) => {
    if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return null;
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp) && timestamp <= receivedAtMs ? timestamp : null;
  };
  const timeZone = heartbeat.clientTimeZone;
  let validTimeZone: string | null = null;
  if (timeZone && /^[A-Za-z][A-Za-z0-9_+/-]{0,63}$/.test(timeZone)) {
    try {
      validTimeZone = new Intl.DateTimeFormat("en", { timeZone }).resolvedOptions().timeZone;
    } catch {
      // Invalid clock settings supply no timezone evidence.
    }
  }
  return {
    receivedAtMs,
    lastInputAtMs: readInputAt(heartbeat.lastInputAt),
    lastDeviceInputAtMs: readInputAt(heartbeat.lastDeviceInputAt),
    timeZone: validTimeZone,
  };
}

export function summarizeLoopPresence(
  samples: readonly LoopPresenceSample[],
  nowMs: number,
): LoopPresenceSummary {
  const eligible = samples
    .flatMap((sample) => {
      const heartbeatAge = nowMs - sample.receivedAtMs;
      const lastUse = Math.max(
        sample.lastInputAtMs ?? -Infinity,
        sample.lastDeviceInputAtMs ?? -Infinity,
      );
      return heartbeatAge >= 0 && heartbeatAge < HEARTBEAT_FRESHNESS_MS && Number.isFinite(lastUse)
        ? [{ ...sample, lastUse, heartbeatAge }]
        : [];
    })
    .sort((left, right) => right.lastUse - left.lastUse);
  const newest = eligible[0];
  if (!newest) return UNKNOWN_LOOP_PRESENCE;
  const engagedAt = Math.max(...eligible.map((sample) => sample.lastInputAtMs ?? -Infinity));
  const engagedInPaseo = nowMs - engagedAt < IDLE_THRESHOLD_MS ? "active" : "away";
  return {
    atDevice: nowMs - newest.lastUse < IDLE_THRESHOLD_MS ? "active" : "away",
    engagedInPaseo: Number.isFinite(engagedAt) ? engagedInPaseo : "unknown",
    heartbeatAgeSeconds: Math.floor(newest.heartbeatAge / 15_000) * 15,
    timeZone: eligible.some(
      (sample) => sample.lastUse === newest.lastUse && sample.timeZone !== newest.timeZone,
    )
      ? null
      : newest.timeZone,
  };
}
