# Local Linux build from upstream main

Base: [`6eb595f55`](https://github.com/getpaseo/paseo/commit/6eb595f556de1cf5cdd53cb909b09781cb197824) on
`getpaseo/paseo:main`, using its lockfile and Node.js 22.20.0. The build reports
`0.19.0-beta.1` because that is the version in the main tree; it is not a build
of the beta tag.

## Included

- [#9321](https://github.com/getpaseo/paseo/pull/9321) at `4022ee8a9779e724ed3975d1e5c40cde49a124a1`.
- [#11106](https://github.com/getpaseo/paseo/pull/11106) at `0409624b73612a76c195b4b084d352cbc5d4ad56`.
- [#11029](https://github.com/getpaseo/paseo/pull/11029) is already in main at
  `397d1e14d60569349238f852ddfe986dc6072854`; do not apply it again.
- Navigation and workspace changes: #10173, #10256, #10446 (keep main's
  file-manager tests), #10674, #8202, #9522, #10346, #4524, and the sticky
  Workspaces header from `8e9daba8e`.
- #9820 readable Codex exits, #10971 plan feedback, and #10615 latest-turn Changes.

- [#9332](https://github.com/getpaseo/paseo/pull/9332) at `72cf6d021`: device offline outbox and read-only reconciliation against the host queue and receipts.
- [#4525](https://github.com/getpaseo/paseo/pull/4525) at `402f3befe`: workspace launches on the service-tunnel runtime.
- [#9334](https://github.com/getpaseo/paseo/pull/9334) at `9cc4e1517`: named CLI forwarding over the upstream network tunnel.

## Differences from the v0.18.2 local bundle

Keep main's [durable message queues](https://github.com/getpaseo/paseo/pull/11424)
and [SQLite storage](https://github.com/getpaseo/paseo/pull/11740). The old
provider/admission patches (#9550, #9946, #10083, #5777)
are not reapplied. They overlap newer queue, Stop, or question handling and
need separate compatibility work where functionality still differs.

The following local patches were also left out: uncertain-start deduplication
(#9713), native Watch PR setup (#10736), project PR instructions (#7684),
cross-host instruction grants (#10320), and fork #14 desktop service forwarding. Their v0.18.2
build is retained. This is not a feature-for-feature upgrade.

## Replace the daemon

Run the replacement script only from an independent SSH login or console.
Run `--check --config-listen` first; it does not change systemd or restart the
service. Back up the daemon home with the service stopped before upgrading a
live home. A downgrade needs that backup as well as the previous build.
The web export is separate; the script keeps the built-in web UI disabled.
