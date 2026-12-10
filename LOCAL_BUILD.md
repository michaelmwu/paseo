# Local Linux build from Paseo v0.20.3

Base is [upstream v0.20.3](https://github.com/getpaseo/paseo/releases/tag/v0.20.3), commit `8fab14848`. The port carries the [Linux fork build #30](https://github.com/michaelmwu/paseo/pull/30) delta from v0.20.2 and uses the v0.20.3 lockfile. The replacement script pins the daemon to Node.js 22.20.0. The release owns draft revision checks and in-flight attachment retention; the outbox separately protects persisted attachments.

## Included

- [508-dev/paseo#21](https://github.com/508-dev/paseo/pull/21), patch `patches/usage-wrapper-opt-in.patch` from `3be3597da41bc3db45efd549a341b4380e52b0bd`: the Claude and Codex usage sources accept one operator-designated absolute wrapper path per provider. Set `PASEO_508_CLAUDE_USAGE_WRAPPER` or `PASEO_508_CODEX_USAGE_WRAPPER` in the daemon environment only for a wrapper known to preserve the normal login. The configured provider command must use that exact path; a basename, an agent-supplied variable, or an account-switching launch does not qualify. No wrapper is registered by this build or its replacement script.

- [Upstream #12811](https://github.com/getpaseo/paseo/pull/12811) at `090bc4916`, originating in [fork #31](https://github.com/michaelmwu/paseo/pull/31): Cmd-K finds projects by name or root path, including empty projects, and reveals them without switching chats. The port retains the sticky Workspaces header, keeps unchanged search results stable, and uses the originating workspace during compact Settings visits. The v0.20.3 footer sits outside the list; no floating-controls inset is needed. Use the matching client; restarting the daemon alone does not update the UI.

- [#12258](https://github.com/getpaseo/paseo/pull/12258) at `120de756b`: Command Center Messages searches stored user and assistant messages. Use the matching web build for the Messages tab; Files uses the release’s sub-list.
- v0.20.1 owns [internal workspace links](https://github.com/getpaseo/paseo/pull/12083) and [the default worktree base](https://github.com/getpaseo/paseo/pull/12128). The old #10256 and #9522 implementations are not replayed.

- [#9321](https://github.com/getpaseo/paseo/pull/9321) at `4022ee8a9779e724ed3975d1e5c40cde49a124a1`.
- [#10320](https://github.com/getpaseo/paseo/pull/10320) at `dc2ac9b33`: directional, revocable instruction grants over the protected relay to existing conversations. Both hosts need the feature. Configure the sender and workspace policy under **Settings → [receiving host] → Devices → Allow instructions from another host**. Instructions wait for their own turn, including when a Neon recipient accepts ordinary deferred steers.
- [#11106](https://github.com/getpaseo/paseo/pull/11106) at `0409624b73612a76c195b4b084d352cbc5d4ad56`.
- [#11029](https://github.com/getpaseo/paseo/pull/11029) is already in main at
  `397d1e14d60569349238f852ddfe986dc6072854`; do not apply it again.
- Navigation and workspace changes: #10173, #10446 (keep main's
  file-manager tests), #10674, #8202, #10346, #4524, and the sticky
  Workspaces header from `8e9daba8e`.
- [#10971 plan feedback](https://github.com/getpaseo/paseo/pull/10971) at `ae1b1e282` and #10615 latest-turn Changes.
- [#9820 readable Codex crashes](https://github.com/getpaseo/paseo/pull/9820), including `f564acc0c`: fail the turn at exit and log the final stderr and the original turn identity at close.
- [#12505 Codex Stop recovery](https://github.com/getpaseo/paseo/pull/12505) ships in upstream v0.20.3 at `f7e214070`: a quick double-tap joins the first Stop; a later explicit Stop can terminate a stalled Codex process. Only an explicit Stop can escalate. If replacement times out, use Stop explicitly.
- Antigravity (Neon): [#11725](https://github.com/getpaseo/paseo/pull/11725) at `d1e84e5a2` steers a pending prompt without canceling running work; [#11339](https://github.com/getpaseo/paseo/pull/11339) at `5a341c6fb` admits queued input only on passive waits and preserves one-shot timers; [#10958](https://github.com/getpaseo/paseo/pull/10958) at `db4f54175` allows text-only questions to finish their turn.

- [#9332](https://github.com/getpaseo/paseo/pull/9332) at `98979145b`: device offline outbox and read-only reconciliation against the host queue and receipts.
- [#4525](https://github.com/getpaseo/paseo/pull/4525) at `402f3befe`: workspace launches on the service-tunnel runtime.
- [#9334](https://github.com/getpaseo/paseo/pull/9334) at `9cc4e1517`: named CLI forwarding over the upstream network tunnel.

## Differences from the v0.18.2 local bundle

Keep main's [durable message queues](https://github.com/getpaseo/paseo/pull/11424)
and [SQLite storage](https://github.com/getpaseo/paseo/pull/11740). The old
provider/admission patches (#9550, #9946, #10083, #5777) are not reapplied. #9332 already includes #9547, #9548 and #9552. Linux keeps the release send deadlines (120 s daemon, 150 s client). Hold #11593 until direct-send retry is tested against the outbox, and #10083 for its remaining Claude-specific behavior.

The release itself includes #9537, #9580, #9931, #7525, #11152, #11618, #10029, #11424, #11740, #11915, #11029, #10885, #10469, #10924 and #11547. No separate backports for these.

The following local patches were also left out: uncertain-start deduplication
(#9713), native Watch PR setup (#10736), project PR instructions (#7684),
and fork #14 desktop service forwarding. Their v0.18.2
build is retained. This is not a feature-for-feature upgrade.

## Wrapper usage verification

On Linux, the shared guard and the Claude and Codex usage-source suites passed 167 fixture tests. A packaged Codex plugin smoke checked both host and session discovery in fresh subprocesses with the operator variable unset and set: only the designated path returned the synthetic account, and an API key still suppressed it. No real usage was fetched. The packaged built-in plugin startup test also passed.

## Sidebar port verification

The v0.20.3 port of #12811 passed 11 Settings model tests and four Chromium sidebar scenarios: workspace reveal, empty-project reveal above the footer, narrow overlay, and project jumps disabled in Settings. Native clients were not tested.

## Replace the daemon

Run the replacement script only from an independent SSH login or console.
Run `--check --config-listen` first; it does not change systemd or restart the
service. Back up the daemon home with the service stopped before upgrading a
live home. A downgrade needs that backup as well as the previous build.
The web export is separate; the script keeps the built-in web UI disabled.
