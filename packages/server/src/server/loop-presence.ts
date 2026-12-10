import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const LoopPresenceEnrollmentSchema = z
  .object({
    clientIds: z
      .array(z.string().regex(/^[cC][iI][dD]_[a-zA-Z0-9]{8,64}$/))
      .min(1)
      .max(64),
    readTokenSha256: z.string().regex(/^[a-fA-F0-9]{64}$/),
  })
  .strict();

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

export function loadLoopPresenceConfig(
  env: NodeJS.ProcessEnv,
  enrollment?: z.infer<typeof LoopPresenceEnrollmentSchema>,
): LoopPresenceConfig | undefined {
  const token = env.PASEO_LOOP_PRESENCE_READ_TOKEN;
  const configuredIds = env.PASEO_LOOP_PRESENCE_CLIENT_IDS;
  if (token !== undefined || configuredIds !== undefined) {
    if (!token || !/^[A-Za-z0-9_-]{32,128}$/.test(token) || !configuredIds) return undefined;
    const parsed = LoopPresenceEnrollmentSchema.safeParse({
      clientIds: configuredIds.split(",").map((value) => value.trim()),
      readTokenSha256: createHash("sha256").update(token).digest("hex"),
    });
    enrollment = parsed.success ? parsed.data : undefined;
  }
  if (!enrollment) return undefined;
  return {
    clientIds: [...new Set(enrollment.clientIds)],
    readTokenHash: Buffer.from(enrollment.readTokenSha256, "hex"),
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
