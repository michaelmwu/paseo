import { describe, expect, test } from "vitest";
import {
  readLoopPresenceSample,
  summarizeLoopPresence,
  UNKNOWN_LOOP_PRESENCE,
} from "./loop-presence.js";
import { computeNextRunAt } from "./schedule/cron.js";

const now = Date.parse("2026-12-10T00:00:00.000Z");
const hour = 60 * 60_000;
const iso = (ms: number) => new Date(ms).toISOString();

describe("Loop presence summary", () => {
  test("distinguishes external device input from old in-Paseo engagement and uses the newest client's zone", () => {
    const app = readLoopPresenceSample(
      { lastInputAt: iso(now - hour), clientTimeZone: "Asia/Tokyo" },
      now,
    );
    const desktop = readLoopPresenceSample(
      {
        lastDeviceInputAt: iso(now - 25_000),
        clientTimeZone: "America/New_York",
      },
      now - 20_000,
    );
    expect(summarizeLoopPresence([app], now)).toMatchObject({ engagedInPaseo: "away" });
    expect(summarizeLoopPresence([app], now - 1)).toEqual(UNKNOWN_LOOP_PRESENCE);
    expect(summarizeLoopPresence([{ ...app, receivedAtMs: now - 1 }], now - 1)).toMatchObject({
      engagedInPaseo: "active",
    });
    expect(summarizeLoopPresence([app, desktop], now)).toEqual({
      atDevice: "active",
      engagedInPaseo: "away",
      heartbeatAgeSeconds: 15,
      timeZone: "America/New_York",
    });
    expect(
      summarizeLoopPresence([app, { ...desktop, lastDeviceInputAtMs: now - hour }], now).timeZone,
    ).toBeNull();
  });

  test("ignores legacy, stale, unsupported, and future evidence", () => {
    const legacy = readLoopPresenceSample({ clientTimeZone: "Asia/Tokyo" }, now);
    const invalid = readLoopPresenceSample(
      { lastInputAt: "1", lastDeviceInputAt: iso(now + 1) },
      now,
    );
    const stale = readLoopPresenceSample({ lastInputAt: iso(now - 45_000) }, now - 45_000);
    expect(summarizeLoopPresence([legacy, invalid, stale], now)).toEqual(UNKNOWN_LOOP_PRESENCE);
    const valid = readLoopPresenceSample({ lastInputAt: iso(now), clientTimeZone: "Made/Up" }, now);
    expect(summarizeLoopPresence([valid], now)).toMatchObject({
      atDevice: "active",
      timeZone: null,
    });
  });

  test("supports exactly one watcher catch-up while preserving the explicit Tokyo occurrence", () => {
    const due = computeNextRunAt(
      {
        type: "cron",
        expression: "30 8 * * *",
        timezone: "Asia/Tokyo",
      },
      new Date("2026-12-09T23:29:00Z"),
    ).toISOString();
    expect(due).toBe("2026-12-09T23:30:00.000Z");

    const away = readLoopPresenceSample({ lastInputAt: iso(now - hour) }, now);
    const back = readLoopPresenceSample(
      {
        lastDeviceInputAt: iso(now + 100),
        clientTimeZone: "America/New_York",
      },
      now + 100,
    );
    const trajectory = [
      summarizeLoopPresence([away], now),
      summarizeLoopPresence([], now + 10), // disconnected
      summarizeLoopPresence([{ ...away, receivedAtMs: now + 20 }], now + 20), // reconnect
      summarizeLoopPresence([back], now + 100),
      summarizeLoopPresence([back], now + 200), // repeated poll or focus
      summarizeLoopPresence([back], now + 300),
    ];
    expect(trajectory.map(({ atDevice }) => atDevice)).toEqual([
      "away",
      "unknown",
      "away",
      "active",
      "active",
      "active",
    ]);

    // Exercise the documented watcher contract without sending any notification.
    const catchUps: string[] = [];
    let lastKnown = UNKNOWN_LOOP_PRESENCE.atDevice;
    for (const { atDevice } of trajectory) {
      if (atDevice === "unknown") continue;
      if (lastKnown === "away" && atDevice === "active" && !catchUps.includes(due))
        catchUps.push(due);
      lastKnown = atDevice;
    }
    expect(catchUps).toEqual([due]);
  });
});
