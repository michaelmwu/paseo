# Loop presence pilot

The fork pilot provides a read-only presence summary for a local watcher on one
owner-controlled daemon. It is off by default. On a daemon with password
authentication, configure `PASEO_LOOP_PRESENCE_CLIENT_IDS` with a comma-separated
list of explicitly enrolled Paseo client installation IDs for a deployment-mode
daemon. Set `PASEO_LOOP_PRESENCE_READ_TOKEN` to a separate random base64url
capability of 32–128 characters. Managed desktop daemons read
`daemon.loopPresence.clientIds` and `daemon.loopPresence.readTokenSha256` from
their private `config.json`. The latter is the 64-character hexadecimal SHA-256
digest of that same capability. Configure the daemon password separately in
Paseo Settings or through its daemon CLI. Restart the disposable or managed
daemon to load changed enrollment. Use the daemon's local connection logs to identify and
verify the installations before enrolling them. On v0.20.3 only authenticated owner app
sessions connected directly or over the protected relay qualify. CLI and plugin
clients, host links and sessions with narrowed permissions are ineligible.
Client IDs select installations
within the daemon's existing trust boundary. They do not authenticate a human on
a shared daemon. Keep the read capability private and the route off any proxy.

The local watcher polls `GET /api/loop-presence` over loopback using the read
capability as a bearer token. The browser origin and daemon password are
ineligible for this read. The route returns a non-cacheable summary.

| Field                 | Meaning                                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------------------- |
| `atDevice`            | In-Paseo input or verified desktop OS-wide input within one hour is `active`. Older input is `away`. |
| `engagedInPaseo`      | Based on input in the foreground Paseo client, with the same threshold.                              |
| `heartbeatAgeSeconds` | A 0, 15, or 30 second bucket from the contributing client's latest heartbeat.                        |
| `timeZone`            | IANA timezone captured by the eligible client with the most recent genuine use, when known.          |

Without qualifying input the corresponding state is `unknown`. Disconnected
clients, legacy clients without these fields, and heartbeats at least 45 seconds
old supply no evidence. Two eligible live sockets claiming the same enrolled
ID make the summary unknown. Equally recent clients with differing zones produce a null
timezone. Reconnect starts with an empty socket sample and can report the
client's previously recorded input without refreshing that input time.

Browser and desktop in-app input uses trusted foreground pointer, key, wheel,
and touch events. Scripted editor changes can emit trusted text events, so
text events alone do not count. Native uses foreground touch and composer text
events.
Foreground, window focus, app restore, and programmatic agent selection can
change the existing notification heartbeat without advancing this pilot's input
time. A human returning by clicking or typing supplies corroborating input. On
Electron, a verified reset of the OS idle counter between consecutive valid
samples also counts as device input outside Paseo. It records the conservative
end of Electron's one-second quantization interval. Startup, suspend, resume,
lock, unlock, and unsupported or interrupted sampling establish a new baseline.
A counter that holds at zero provides no new evidence. Input injected by
privileged OS automation can be indistinguishable from physical input. Browser
and mobile have no OS-wide observation. No input contents, other-app
names, or per-client history are included in the summary.

The watcher can retain its last known state across an unknown sample and use its
existing fallback until a reliable sample returns. For a deferred occurrence,
claim its stable schedule ID and scheduled instant once when `atDevice` moves
from known away to active. Repeated active observations leave the same claim
in place. Keep the configured timezone on explicit schedules such as 08:30
Asia/Tokyo. The summary timezone is a client hint. No scheduling or notification
delivery is performed by this endpoint.

Clients connected only to another daemon or with a suspended background app are
outside this pilot. This endpoint is enabled by a daemon update. A patched
desktop wrapper and renderer are both needed for desktop device input. Browser
and native input need their corresponding patched client builds.
