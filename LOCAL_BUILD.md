# Local Linux build from Paseo v0.20.2

Base: [upstream v0.20.2](https://github.com/getpaseo/paseo/releases/tag/v0.20.2), commit `6d9c2f71d`. This carries the patch revisions from [fork build #28](https://github.com/michaelmwu/paseo/pull/28) onto the release lockfile with Node.js 22.20.0. The release owns draft revision checks and in-flight attachment retention; the outbox separately protects persisted attachments.

## Included

- [#12258](https://github.com/getpaseo/paseo/pull/12258) at `120de756b`: Command Center Messages searches stored user and assistant messages. Use the matching web build for the Messages tab; Files uses the release’s sub-list.
- v0.20.1 owns [internal workspace links](https://github.com/getpaseo/paseo/pull/12083) and [the default worktree base](https://github.com/getpaseo/paseo/pull/12128). The old #10256 and #9522 implementations are not replayed.

- [#9321](https://github.com/getpaseo/paseo/pull/9321) at `4022ee8a9779e724ed3975d1e5c40cde49a124a1`.
- [#11106](https://github.com/getpaseo/paseo/pull/11106) at `0409624b73612a76c195b4b084d352cbc5d4ad56`.
- [#11029](https://github.com/getpaseo/paseo/pull/11029) is already in main at
  `397d1e14d60569349238f852ddfe986dc6072854`; do not apply it again.
- Navigation and workspace changes: #10173, #10446 (keep main's
  file-manager tests), #10674, #8202, #10346, #4524, and the sticky
  Workspaces header from `8e9daba8e`.
- #9820 readable Codex exits, [#10971 plan feedback](https://github.com/getpaseo/paseo/pull/10971) at `ae1b1e282` (plain Implement from the feedback editor, cancelable approval startup, and deferred Claude plan decisions), and #10615 latest-turn Changes.

- [#9332](https://github.com/getpaseo/paseo/pull/9332) at `98979145b`: device offline outbox and read-only reconciliation against the host queue and receipts.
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
