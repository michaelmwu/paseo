# Personal Linux Paseo v0.22.5-nightly.20261226.1

2026-12-27 JST • scheduled run `f49a2b5c-4aa7-4af5-9611-a31adb846367` • Linux x64, staged only. No deployment, service or plugin changes; no macOS or Electron build.

## Build inputs and release audit

1. [v0.22.5-nightly.20261226.1](https://github.com/getpaseo/paseo/tree/v0.22.5-nightly.20261226.1), highest SemVer including prereleases (stable v0.22.4 sorts below it). Direct and peeled `4b5aa365c3bc85e4ac14115755387247080d95c8`, tree `c08da9fd4a6188b4ae72bbbb5f73cca8cf9507f6`. Prior tag v0.22.5-nightly.20261225.1 still points to `ce9f26ac541632a1ba67409da61162d168517cb1`.
2. Apply only the net Linux delta from that prior tag to [#138](https://github.com/michaelmwu/paseo/pull/138) `fb4f9c40a90f7b0099e666f4c6ee9a10fa8da79f` (built source `4aec49c4150e9e64c335410ba29ba70728d69af6`), excluding previous nightly evidence. The earlier ledgers below list the source pins in integration order, not extra inputs. Keep #133 follow-ups and the two net diffs #13730 and #14548 once.
3. Resolve against this tag's APIs, refresh internal package versions and the operator script's version assertions. Use the new upstream lockfile. No dependency upgrade outside the tag.

Reviewed the 148 intervening commits and 155 paths overlapping the prior personal delta. No additional complete replacement or relevant revert identified. Main-only changes and textual conflicts do not establish equivalence.

- #15061 `9a5e5eb33`, #15008 `554b6fa52`, #15031 `3ed27846b`, #15043 `5a1a43374`, #15081 `9f6bb5c4e`: use bounded history traversal, crash evidence, in-chat Find and SDK activity. They do not supply #12258's indexed multi-agent search, #9332 device outbox and receipt checks, #9713 scoped draft ownership, or #10320 summary grants. Use the tagged disclosure key for revealing folded messages; retain #11106's bounded activity guidance. Preserve separate reload and send errors.
- #14968 `1a7d0d161`, #14995 `8f6cc8711`, #14911 `8fb46d654` and #14978 `45efd8d70`: keep reconnect-aware reads and split project settings. Fetch each host's search independently. Preserve remote folders, clone naming (#8202), checkout reuse, project links (#4524), details (#10674), machine filters, grouped project jumps (#12811), typos, sticky Workspaces and the host menu. Keep tagged offline/edit forms, including disabled launch actions while offline.
- #14981 `073230662`, #14976 `00fd46222`, #15044 `12bc3e8a6` and #15098: use tagged terminal IDs, optimistic creation and synchronous emulator writes. Pass launch names into pending tab creation; retain #4525 process retention, leases, launch controls and #9334 named forwarding. #14975 `9d71ce836` archive warnings and #15090 `a4e452489` switch timing do not replace #10446 shared actions, #10173 history, reopening tabs or #10615 turn changes.
- #14931 `85e6c8d55` adds SDK schedule CRUD and the new service tracks live heartbeats. Keep the shared summary projection, omit retained session internals, preserve search, quota trigger, existing targets, three run modes and provider preflight. #14954 `ccd2d8431` adds an attention subscription, not #13730 CLI attention and all-host lists; no replacement for #14548 trusted reads, #10346 labels or PR context.
- #15107 `7148ae3c2` and #15136 `4b5aa365c` own authentication and roles. Preserve the tagged password store and permission checks alongside #9321 learned listeners, protected routed writes, and #10320 separately revocable activity. Keep #15093 `3b8781e26` provider Save and #14967 `d00e0c5b6` usage SDK: neither performs #11807/NightMachinery #1 remote login and expiry handling or 508-dev #21 exact-wrapper opt-in. No trust or plugin pin changes.
- #13683 `ff2759467` concerns OpenCode, not Antigravity. Preserve the tagged Stop and pending steer behavior plus #11339 passive delivery and #10958 question completion. Keep #9820 diagnostics, Codex profile recovery, #10971 plan feedback and async answer retention. No replays of #9550, #11725, #68, #115 or the older held and release-owned items listed below.

## Staged Linux artifacts

Branch `personal/linux-v0.22.5-nightly.20261226.1`, built source `59732c813c7104db4981429a08c3f577273fdecd`, tree `c12ff5a3656635b8925942d6fb5ba6c78e8de558`. Only evidence and this manifest follow. Root `/home/michaelmwu/dev/paseo-personal-v0.22.5-nightly.20261226.1`; CLI entry `packages/cli/bin/paseo`. Directory checksums use `find DIR -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum` from this root. Last two entries are file hashes.

```text
f76c0e6db00ff61df1d35ea7c42d4af81a8b08ed381ec34abe1e10fd440d5acc  packages/server/dist
d4b03fbc9bf42230ff6b3e8614432cae9690beaccbc6e629c1a79234972b1c5d  packages/cli/dist
1d8d77739d9f19dc0cf0a5b5802aa5f64f38a6a4eb23ee5d8f466d6da545ca6e  packages/client/dist
392c427f9b3aa18c8ec9b46ba3ff7b4547bc3b6cb6cb655e4c3164e253b505b3  packages/app/dist
9b4d1eec2ff277224984893e29a433282e18f50c165556623ac483ee6dfc531e  package-lock.json
cee010f1ad2c49da925f8f92f42dea63434f129a993c8c875b58d827d9f97cb3  scripts/replace-local-patched-daemon.sh
```

## Verification

- Linux x64, Node 22.23.1 / npm 10.9.8. Initial install terminated (143); locked npm ci retry with scripts disabled installed 2,811 packages, repository postinstall applied explicitly. Built server dependencies including SDK, server plus built-ins, CLI, audio and matching Expo web. Web size, typecheck, lint and format passed. Git whitespace check excludes only the embedded patch whose two blank context lines require a space.
- Focused passes: 315 server (252 search, delivery, notifications, providers, launches, grants and authorization; one protected relay, two creation receipt cases; 24 index/schedule/worker and 36 further timeline/terminal/schedule cases), 124 CLI, 422 client, 30 browser component. Initial app run stopped after 596 passes on the new SettingsItemRow missing in the Projects mock; corrected fixture and 13/13 Projects and message search checks passed. No full-suite, live login, native, Electron or hosted CI claim.
- [22 synthetic screenshots](docs/qa-evidence/linux-v0.22.5-nightly.20261226.1/) from the final export: 18/18 Chromium cases without retries. Covered compact and wide permission recovery, image retry with original identity, uncertain and rejected messages, message jump, Cmd-K results to chat, pending and consumed drafts, Add to another host, summary sharing and revocation with no instruction policy, grouped search, fake provider login, checkout collision, editing saved schedule workspace/agent, launch menu, inactive-workspace import, and independent send/settings errors.
- Lean fixture discovered and re-checked a read, queried it and rejected a host mismatch. Built CLI version and ls, permit ls, plugin reads/read help passed. Disposable packaged daemon on Node 22.20.0 at 127.0.0.1:39895 reported 0.22.5-nightly.20261226.1, relay off. Empty ls and permit ls across hosts, clean fixture exit. Removed only the scratch fixture. `./scripts/replace-local-patched-daemon.sh --check --config-listen` passed; replacement not run.

## Previous Linux #138 audit (historical)

### Composition and tag audit

1. Start at [v0.22.5-nightly.20261225.1](https://github.com/getpaseo/paseo/tree/v0.22.5-nightly.20261225.1) (highest of 270 live SemVer tags including prereleases). Direct and peeled `ce9f26ac541632a1ba67409da61162d168517cb1`, tree `5cb2d6285310511dfb1765c422a03b7e748670da`. Previous tag v0.22.5-nightly.20261224.1 remains `cf95fd29495a72ab98d668b379e492aaeac60b41`. Latest stable v0.22.4 sorts below these prereleases.
2. Carry the net source delta from that prior tag through [Linux #137](https://github.com/michaelmwu/paseo/pull/137), `8608ee512a9870cf9079bd3739eb694182cccb66`, built source `daa6263219585613b84dd93b0d6ca009fabde87c`. Historical sources below are provenance, not separate cherry-picks. Keep the #133 follow-ups once and preserve all earlier exclusions.
3. Apply this nightly's compatibility and QA fixes described here. Refresh internal versions and replacement assertions without changing the locked dependencies.

Reviewed 85 commits between the exact tags and 63 overlapping files. No complete replacement of an active personal delta or relevant revert identified. No main-only change counted.

- #14779 `b4e5051d1` owns scheduled worktree support before Git status arrives. Preserve the tagged field and #12589 `01c0c5f00` metadata index. Feed workspace Git facts to saved local link verification; without these, the sidebar grouped two hosts but Cmd-K returned two results. Keep machine filters, search, workspace and agent target modes, stored selections, launch settings and quota triggers.
- #14918 `5a0d802c7` adds workspace SDK attention, labels, recovery and scripts. Use SDK_CLIENT_CAPABILITIES for routed hosts. Keep the Linux transport and #13730 all-host CLI, #10346 labels and context, #4525 port leases and #9334 named forwarding. #14900 and #14908 do not supply #14548 plugin reads. Keep the tag's client bundle hash approval path (#14819, #14822, #14833), without changing plugin trust.
- #14921 `ce9f26ac5` retains sign-in commands, #14905 refreshes Installation and #14901 splits list/detail. Keep the new provider layout and the gated remote login action from #11807 + NightMachinery #1. Keep the exact-wrapper usage opt-in, auth expiry detection, quota resume and provider recovery. #14786 bounds quota readings and #14799, #14797, #14796 speed provider work, without replacing #11339 deferred delivery, #10958 questions, plan feedback, #9820 diagnostics or Codex permission recovery.
- #14807 `171441e25` and #14904 own host password retention and session expiry. Do not restore the old forget-password-on-key-admission behavior. Keep #9321 learned endpoint updates on connect and refresh. #14842 handles a resumed remote child, not #11106 notification guidance or #10320 instruction and separate activity grants.
- #14910 `64a966751` distinguishes transport failures from missing features. Keep this error as the cause of the typed pre-dispatch creation failure where applicable. Keep #9713 receipt and placement protection and #9332 outbox identity, checks and attachment retention. Isolate foreground drains by host and agent so another agent's pending send cannot block a new send. Retain per-item checks and cross-window locking.
- #14824 first visit mounting, #14836 Changes tree resize, #14838, #14855 and #14870 code blocks and plugin navigation #11787 do not replace #10173 history, #10615 turn diffs, #12258 Messages, sticky header, host-scoped Cmd-K, workspace actions, fork and tab controls, clone folder and checkout reuse. Keep the tagged code-block surface around the personal chat-find callbacks.
- Preserve tagged test reductions including terminal-worker cases; exercise the last unsupported protocol (7) for the personal protocol 9 build. Keep tagged Stop, Antigravity steering and lazy Explorer. No separate #9550, #11725, #68 or #115, and no external plugin installation or activation.

## Previous Linux #137 audit (historical, not additional applications)

1. [v0.22.5-nightly.20261224.1](https://github.com/getpaseo/paseo/tree/v0.22.5-nightly.20261224.1), highest SemVer including prereleases: direct and peeled `cf95fd29495a72ab98d668b379e492aaeac60b41`, tree `41db98c899223d55a8db88e808409766ed660cfb`. Previous nightly v0.22.5-nightly.20261223.4 unchanged at `a104cda3a9c2cc3885dcc842a060137929333e52`. Stable v0.22.4 is older.
2. Carry the Linux [#134](https://github.com/michaelmwu/paseo/pull/134) net delta through `7841bad2b32563c6981214d582b3bc7a86129e65`, tree `996099a59a708ff6bb6132442c6097793880ae64`. Restore the client tunnel export, sync internal versions and pin the replacement helper to this nightly. The prior ledger below gives the exact order, including the two CLI net diffs, not duplicate applications.
3. From personal [#133](https://github.com/michaelmwu/paseo/pull/133), after `692cee29ddfb19a61073c1963cac8ca85fdb7a36`, take these updates in order:

```text
e1336b2d13591bb298407513b1d757206fc03363 Hide the saved draft while its first message is pending
c6aeccf7974d5f2ff473ed3c94572026a687eb22 Keep the workspace draft tab mounted through agent handoff
840500e0d885de523667aaa7650f9df90a156793 Verify uncertain messages survive an unrelated running turn
1684f72092fa22a4c0786cd0ff05c41c9a557a9d Restore provider options when reopening a saved fork draft
7336d4c927f1bc824e365f927ac11940f0eced3f Keep background workspace recovery tests inside the app
88e00c27f324561e2d20bf44b7acb2b82beef629 Verify rejected messages remain reviewable in the outbox
```

Exclude its next leaf `aa0660dc9f035ed012ec52dd741f4ccc7f126957`: [#14586](https://github.com/getpaseo/paseo/pull/14586) `28a456b4b543bc02dabf6ea2f4b1f16acbd8ab96` already defers hidden Explorer via workspace-keyed MountOnFirstUse. Both Explorer files match the tag; use its large restored-workspace test. No other full replacement identified.

Compared the 49 commits between peeled tags, including paths shared with the prior Linux delta, for equivalent implementations and reversions. Keep these boundaries:

- #14686 (`f124705e86`) owns Claude startup, prompt holding, interruption and steering. Layer #10971's proposal identity and cancellation checks at dispatch and keep #129/133 permission decisions. Use the new SDK withdrawal contract in tests. #12394 (`550a67330f`) suppresses cancelled-turn notifications; #11106 still supplies failed-child details. #12537 and subagent status changes do not replace that delivery. No change to #9820 or the #84/93/127 Codex recovery ports. Tagged #12505 and #14432 still own explicit Stop and Antigravity steering. Keep #11339 and #10958 only for the missing passive-delivery, timer and question handling.
- #14763 (`cb1a9ad1a2`) preserves a chosen tab on delayed link completion; it does not reconcile admission after reload or preserve a draft through handoff. Keep #9713, navigation, outbox #9332, Send now, tab retention and host-specific rejection handling. Preserve the tagged prompt-pill renderer, authors across reconnect (#14730), retained-panel context and iOS send pin. Give the empty submitting editor a distinct document identity. Keep image retry, ambiguous delivery and compact outbox tests together.
- #14655 adds archive warnings, not shared actions. #14694 adds provider rows, not machine filtering. No replacement for linked projects, host picker and checkout reuse, grouped Cmd-K search, typo tolerance, message search, sticky header, menus, workspace management, reopen, labels, latest-turn changes, or schedule search, triggers and reuse. Workflow outcome routing is independent.
- #14663, #14685, #14693 and #14780 affect provider storage and status; keep #11807 + NightMachinery #1 and opt-in wrapper quotas. #14676/14677 change decoding and relay performance, not #9321 address learning, #4525 launches or #9334 named forwarding. #14706 and host access changes do not grant #10320 scoped instructions or activity summaries. Keep routed write-start, relay and capability handling. #14731 (`ab5b57b2e`) lets collaborators list plugins; #14548 still provides the read catalog and queries. Keep #13730, with no expansion of MCP authority.
- No independent replay of older inputs. Keep the exclusions below, including #68, #115, #9550 and #11725. Preserve external companion pins; they are not bundled or enabled.

## Inherited Linux inputs (historical pins, newest first)

### Ordered carry ledger

1. Start with fork [#134](https://github.com/michaelmwu/paseo/pull/134) `c40dede612d41f67991d69941c0bcfd21e22b546`. It already contains the Linux equivalents of #14578 (#129 plus #133) and #12811 grouped search (#122). No second application.
2. From common base `6b85c816751c670ac802fc8f1d461030de414bac`, use the **net diff** through `09ed308502cd1ed5fbf2d2d0742af1bb7fce5c7e`, [#13730](https://github.com/getpaseo/paseo/pull/13730) — list attention and connected hosts. Carry `ls --attention`, `ls --all-hosts` and `permit ls --all-hosts`. Keep Linux's existing host actions, per-host credentials, capabilities, relay, drain and write-start semantics when splitting the transport. Do not import old inbox history.
3. From that same base, use the **net diff** through `f1099fbf8ffc6069f4f8cbf7802d7db3873065ae`, [#14548](https://github.com/getpaseo/paseo/pull/14548) — discover and query trusted plugin reads. Carry `plugin reads`, `plugin read`, `describePluginReads` and `queryPluginRead`. No plugin activation, RPC authority or MCP permission expansion.
4. Fork [#133](https://github.com/michaelmwu/paseo/pull/133) follow-ups only, after `10e75ab819f6fc540294e798912569c889054da5` through `692cee29ddfb19a61073c1963cac8ca85fdb7a36`. Keep the tagged input serializer and dismissible composer error, scoping the error to the selected host. Preserve No project across fallback, flush immediately typed drafts before handoff, keep empty-chat hints visible and declare existing host tool output shapes. Retain the newer fixture coverage. The older test expected a raw rejection and resubmission after an ambiguous response; test local write rejection, unknown delivery and confirmed non-delivery separately.

```text
9c65353b72269c07f541171edbe3399b623bbafc Supply terminal enumeration in the workspace script test
53e62be1852f8ea5b182733604fb349688497238 Match the Chinese schedules guide section order
7d0671874ad104f3c9f3bb4471c4fbb7040963d1 Derive terminal upgrade fixture versions from the runtime
fd8d728ea61ef35488479f6acde584fdce5ca485 Match checkout status fixtures to forge URL resolution
c3cdc6556b67c32604538da7887ff2715a826413 Stub the unbound HTTP address in websocket server tests
7b680291a97998d228b38c2eb8a92d3c9178ab03 Align startup recovery and terminal list test expectations
1d04fe57c14f6cd5dd04b2f12b4b5b7fc6b94bef Verify snapshot ownership against serialized storage records
0b5a1c14ef73f5e18c4855d7dfd476ec252d9737 Verify typed Codex exit during unconfirmed plan start
259750fbc338ebec4b33e61e4c66de89983dbe96 Declare host instruction tool output schemas
fcfa5a5d5940a690472fede30f729f9535c8e84c Test Stable preference on installed Nightly builds
354b9ba625f5e8c5c4f4021f06c6e79a04dbb21b Preserve No project when returning to a capable host
31e6aa4557a5522c3f2f786afc65343f0bcdc7e2 Keep workspace creation errors scoped to their host
83cbcf68d8f5e63c861d643adb7252a815756478 Keep mocked Claude queries open during plan approval
725424695c557002451ecebae0a4b386fd8d4a66 Cover adding a project after switching to an empty host
4e07a4d106fa0074676208c1119e97efccfbcc0b Consume drafts typed immediately before workspace submission
dac9595ed86b84eea80c65111e2236699dc805fe Match daemon fixtures to startup recovery and nightly updates
4fff6fb32f4ab2be7dad88484f0ee1cf11e6382f Keep the empty chat prompt visible above the composer
a38128a08e0236ba9597e014d81ea603c558c687 Exercise composer queues with a running mock turn
3a81a1d67f78425a58b72f93b42148a725086042 Inject draft retirement failure for the selected project
e6808db9844fc756b36648f20f1284328469d939 Align sidebar jump tests below the sticky header
93904bc61cc4fce7605fd01e12817f0961e83d96 Verify recovery against durable message and workspace identities
3d82daa37869845557c055e2af8b7bf296488861 Verify follow-up drafts during uncertain delivery
857cdeba73b6adf6116203d142a77fe27f25e7a3 Verify fullscreen delivery checks and safe retry
09237a397421bd2dfaa4e5ebf6d761832ab26681 Verify locating uncertain messages across clients
692cee29ddfb19a61073c1963cac8ca85fdb7a36 Verify hidden messages and uncertain steering safely
```

Integrated commits: `46cebc323d84d88ceddd78ffaa033fcd5008c3a2` (CLI and lean client), then `a161d53bcae8f8e32d3e1fca88fac709f5074dce` (#133 and fixture integration), source tree `c31ab902535fc086f96254fc257bd8f3c06c8e48`. The following commit is evidence only.

### Prior nightly v0.22.5-nightly.20261223.4 source order

### Previous provenance

- Highest of 270 upstream SemVer tags including prereleases: [v0.22.5-nightly.20261223.4](https://github.com/getpaseo/paseo/tree/v0.22.5-nightly.20261223.4), direct and peeled `a104cda3a9c2cc3885dcc842a060137929333e52`, tree `df55f39c4719d243d447dc2d81c26529514b4b2a`. Latest stable v0.22.4 peels to `c0accf5796c054f3c5a7efb20db2e85ea9af049e`.
- Prior tag v0.22.4-nightly.20261222.6 is unchanged at `980436776a5ff5cb044aeb68a62e3adf726719f3`. The validated personal [Linux #120](https://github.com/michaelmwu/paseo/pull/120) source plus qualified [#133](https://github.com/michaelmwu/paseo/pull/133) `10e75ab819f6fc540294e798912569c889054da5` supplied the cumulative input. #133 is a local test baseline, not a signed channel release or a claim about hosted CI. Compare with all 61 commits on the exact nightly.
- #133 already includes #127 Codex permission recovery, #129 async answer plan retention, #130 host action icon, and #122 grouped project search. Use the integrated versions once (in that order), then #133's permission and Stop safeguards. Do not mix in the Mac versions, 508 distribution, held #68, or plugin proposal #115. Keep external plugin pins.
- Verified Linux source `970ee8d631e768951f2a8b0ee1c607e15b2ccb2d`, tree `a1eccab4f56da167e780143b298d80a0feea4cc8`. The following commit adds just the manifest and synthetic browser evidence.
- Ordered history including test and evidence commits; integration decisions supersede older source anchors. #11725 is historical only below.

```text
021d87046a0011f4d70027a83eab6b415dc165ce Port connected-host grants and activity summaries to the nightly IPC and relay stack
90a78ac9c61abf76008e6dfedb141c0ee4ebe7f4 Keep child failure context and activity guidance on durable subscriptions
dce66f761e1eea83a9edafd238fb120bbd218ead Integrate nightly-compatible launches, routes, navigation and creation recovery
9bd65b19cae9f5195ca13d252960619b4b950a5e Port offline delivery and Send now to nightly draft and visual-turn ownership
f0549307609443672cb30324a23312b102c2cc91 Combine schedule search, run policies and existing target selection on nightly storage
e693b9d3f23a31355c91b398a3fa52f9f70ffdf9 Preserve saved schedule identities and recheck providers at guarded dispatch
455c7321c14a45117f5ccbbae851dcce713ec846 Rank one-edit Command Center matches without losing project and visit filters
2b203c41cfd0b61454db69f2591d739d0857683f Port Command Center Messages while retaining scoped hosts, MRU and projectless results
112e5974a24f20f31cfd19d8d3667780d1b0b53a Keep pending Antigravity steers, passive delivery and question settlement on nightly ACP
2e94b4cc0dff391f672ac55aaa96685d41891390 Keep cross-host links and sidebar reveals compatible with launch and projectless caches
eeee24db35126f32a1d61bf8d4d4149d0570c2dc Unify project details and workspace actions with local launches and import menus
16e9d59dfd6794275f9c831a494f7333a7b271f8 Forward named services through the selected daemon transport and existing ticket tunnel
50b9589f4c687c3f9fb5416e77cdf9f3e20a4114 Retain provider login, expiry detection and exact-path usage opt-in
47c757c71ff6ad0373092e1df67b690ec50dadfc Keep local npm archive output separate from the locked Docker runtime closure
2dcf879911f6039dd0d9f6a48f9ace8a16e49541 Resume once after a hard Claude quota rejection without changing turn metrics
8b80795a78f92d4aee7bd3b9e4d7eb55f10e3984 Keep per-turn Changes and plan decisions coordinated with remote grants and guarded launches
0c21a149e1a22fb70fe499843f24292e858cf71a Port personal checkout reuse, repository and Files menus, fork placement and unsent admission
ef2dc13879145de4bb944893bdd7790424999185 Carry the sticky Workspaces bar and preserve Projects, clone and outbox behavior on nightly
81b529d2a44913a26f399dbe09bf9a5a05719b15 Stamp Linux v0.21.7-nightly.20261218.2 and pin the guarded daemon replacement helper
e72af25fd7f1305c918e20a392319b3dd505010c Document nightly patch provenance, Linux checks and exported browser evidence
a24859cd811c5c5f0781d11b772698774511b46d Fix browser ownership and workspace list test fixtures
aa20cf46ce75bc58b53f56330f6a8ce6d93e1d17 Scope shortcut unassignment assertions to the target row
bf76373356dd47ffc6c42ea30886bf135dc06225 Add Chinese docs for direct connections and quota reset
61612602f3b9c5e32007de6276d27020b0157976 Provide menu shadow token in workspace scripts tests
8326cc702423afc095325ed64dae1a545b3debb7 Align website E2E release seed with the loader
414dda1dcdbe2b5282fc13f360854a7df5959397 Reveal Cmd+K projects in the upper third and briefly highlight the expanded group
3aea88461a3c439f73138969f2e5c6f6186630a0 Apply the project tint with opacity so web theme variables remain valid
37bf60f33954ed64d6aba555ec8220a552606a93 Complete the jump when the sidebar fits without scrolling
176491f4a4616a7ab5ec31ffc2d0c5609e924f9f Align sidebar regression tests with current layout and wait for workspace agent registration
8671fae6f86e85796b5ded784f89e977abc5080d Make cross-host project cloning explicit
2e6a9f6d3e40a8f3a30242f4248cdbce602e6ebc Verify cross-host checkout reuse and host switching
3808d5fccfeea82538f05f6e1b535ed8c8ec12f7 Port personal Linux stack and cross-host project controls to v0.22.2-nightly.20261219.1
4f541021bdf2d2bb758a73236a556e24f1eb580c Record v0.22.2-nightly.20261219.1 Linux inventory, artifact hashes and isolated checks
a59d47630a16fe8bae37f8d63aec899517324a89 Port the personal Linux stack to v0.22.2-nightly.20261220.2 with scoped access and sender attribution
7796eead5435791328466263b72ef765e091891a Record nightly Linux provenance, validation and isolated browser evidence
2d12f68cefe762a1a25974aaf46de694a3f773c5 Port personal Linux patches to v0.22.3-nightly.20261221.1 with persisted session and route integration
d79fb7be14e96a99c66ec86845271e71f8a31f45 Record Linux nightly provenance, validation and synthetic browser evidence
bdd2718826665a779057cd908f6c0ad872e5fd08 Port personal Linux stack to v0.22.4-nightly.20261222.6 with SQLite receipt and agent recovery
973f0a9f5be0bfbc0b6f6bcef360e1c1fa36a8d1 Record v0.22.4-nightly.20261222.6 Linux patch provenance, verification and browser evidence
f195554b082f58610c88b6a74b92fe13f1f6ac12 Recover missing Codex permissions in the original conversation
63957c826e65694e0f5256d217b5f85b3d3f0d4d Validate profile recovery before dispatch and preserve failed receipt metadata
a553eb2a479e2115f6c9661c5488a0c68dd2a641 Preserve Codex plans while answering async questions
9080b9f718716947d6be9757fb15a786703497cb Keep the proposal row live while approval is suspended
8296eb5fc9165ced52b1cbded92e3bd014d83a28 Merge commit '9080b9f718' into fix/qualified-personal-linux
d1dc62edfb237dbf45464cdffb676711b62dd93b Show a monitor icon for Add to another host in project menus
d2cf572692a46016c1090a9a3cc301d88a12d307 Show each linked sidebar project once in Cmd+K and retain host search
f1184c8300d7115f6bca9e35636bbf516c921711 Verify linked project search, scope and reveal across two hosts
c6dc3c22368b21503484712f5cb6cebc0fa954ee Settle interrupted Codex proposals and bind permission retries to eligible receipts
67d68c72b5c2fd66651ae10370f2dd6fe9680a77 Invalidate pending receipt dispatch when Stop arrives during reconnect
10e75ab819f6fc540294e798912569c889054da5 Invalidate reconnect at Stop entry and keep recovery checks within lint limits
```

### Previous audit against v0.22.5-nightly.20261223.4

- **Remove #11725 as an implementation.** #14432 `b8c06a3b816c2fc9361317b59060da1fc88fa5ea` supplies Antigravity pending-prompt steering. Keep its two-request limit, ordered queue, update draining, cancellation, limit and failure settlement, and unsent notices. Retain regression coverage. It still holds one-shot schedules and questions open and does not gate passive queue delivery. Port #11339's readiness check, readiness events and timer ownership onto that adapter, plus #10958's text-only question handling. #14535 `2a512de0ea` handles framed provider errors, not those behaviors.
- #14545 `d252550427c61ed723908c5c254617af0b79afc5` captures the original Codex client before preparing a prompt. Pass it through the recovery path so a replacement never receives the old request. This does not replace #9820's readable crashes, #10971's plan feedback or #133's reconnect invalidation, permission-bound receipts and suspended plan rows. Keep those and the explicit Stop inherited from #12505.
- #14542 `2c5a54c600` retains the compact composer when switching workspaces. #14608 `522aa200b6` owns dismissal. Carry failed message identity inside the keyed error state, with the matching View message action. Keep #9332/#61/#91 saved outbox, confirmed non-delivery, uncertainty and #9713/#87 draft reconciliation. #14594 `6dcb255004` lifts the direct upload limit; use its per-route check while preserving image receipt reuse. Retain #62's transcript handling and #10615's comparisons: #14573/#14595/#14604 keep chats loaded or speed up switches, not turn snapshots.
- #14565 `4718feb646` gives the CLI per-host keys; #14571/#14579/#14606/#14607/#14623/#14628 update pairing, reconnect and login replacement; #14646 `08c954682e` isolates socket output. Neither host authorization nor transport backpressure grants activity. Keep #9321 learned routes, #10320 instructions and separate protected summary grants, #9334 named forwards, #4525 launch leases and #10346 labels and PR context. Preserve #14643 `a104cda3a9` caller-scoped creation descriptions. #14520 `2382ae7fce` moves server history and archive lookup to SQLite, not Command Center search.
- #14592/#14621/#14625 change provider directories and instance settings, not exact wrapper trust (508-dev #21), credential expiry or CLI re-login (#11807/NightMachinery #1). #14610/#14589 change plugin management and snapshots, not registrations. Keep #59 quota continuation, #69/#71/#84/#89 schedule policies and the #11106 notification gaps on tagged child settlement.
- #14631 tab width, #14632 diagnostics and #14604 sidebar performance are orthogonal to #10173 navigation, #10674 details, #10446 actions, #10325 sticky header, #70/#76/#77 menus and reopen-tab handling. Keep #12258 Messages, #12811/#67/#72/#104/#122 scoped project jumps, matching and typo handling; #4524 links, #78/#79/#8202/#83/#106/#130 remote folder, clone placement, checkout reuse and icon. No other equivalent implementation or revert found in the tagged range. Keep earlier exclusions, including personal #68 and standalone #9550. Older inventory below records ancestry, not additional patch applications.

## Earlier #120 integration decisions

No complete personal feature was replaced in this delta. Reuse the tagged implementations for the overlapping parts:

- SQLite: #14477 `14fbac02b` owns creation and delivery records. Keep #9713 placement/admission, authorization and orphan reconciliation, plus #9332 queue checks and distinct definitive rejection vs unknown. Import old pending records with notSubmitted=true as rejected. #14452 `5478be2dd` reports post-attempt outcomes, #14461 `c0b8f0231` handles queue rewind and #14500 `12aa614b4` handles percent filenames. None reconciles uncertain device sends or owns local attachment retention.
- #14486 `e52de8fa1` and #14442 `4d9906871` own agent and workspace tables. Keep synchronous lookup, lifecycle change timestamps, protected activity summaries and explicit project placement. #14427 `d2af00506` owns agent persistence. Use #14341 `e188d87e6` configuration changes for plan review and schedule tests. #14411 `455d1d18a` resolves caller cwd, not target reuse; #14480 `9f7580ccd` limits recovery concurrency. Keep tagged resume takeover, schedule policies and the archive race guard.
- #14382 `b1b4d5d80` owns the command hook. Carry it through the personal launch manager alongside port block size, reservations and shell environment. Keep named CLI forwards on the tagged tunnel.
- #14531 `980436776` attributes accounts and #14496 `74b33f807` adds instance settings. Keep exact wrapper opt-in, remote login and expiry recovery. #14455 `577a1d24e` changes plugin storage/startup, not those features or Antigravity prompt handling. #14501 `e81d0ce04`, #14470 `479a4503e` and #14433 `575b51b38` own login credentials, not route learning or cross-host grants.
- #14324 `6590313c2` handles remote child settlement, not #11106's bounded failure guidance. #14508 `884379264` and #14449 `1f8239cc9` improve list mounting and timeline fetch. Retain turn diffs, plan review, navigation and outbox UI on those paths. No replacement in this range for Codex crash logging, quota resume, project links/actions, folder naming, checkout reuse, header/menu, CLI labels or Command Center search, filters and reveal. See carried inventory below for exclusions and prior partial replacements.

## Earlier #113 integration decisions

No further complete personal feature supersession in the 41-commit delta. Only replace equivalent helpers and adapt the overlapping behavior. The tag, rather than current main or a merge preview, determines inclusion.

- #14306 `b9b114aef` owns stored-agent projection and events, #14323 `f5d02e9ca` persists session controls, #14327 `376e033f1` caches modes and #14330 `3eea6566a` restores authoritative settings. Use the tagged loader and stored-update events for login recovery. Keep personal expiry detection, login, exact wrapper opt-in, Claude quota handling and schedule policies. Use the shared Pi/OMP model parser for slash and colon names instead of duplicating the old parser. Require provider qualification where the personal schedule policy does. Keep read-only message backfill separate from interactive tool registration. Advance the combined directory checkpoint from 6 to 7 to revalidate both launches/placement and sleeping agent facts without clearing timelines.
- #14332 `78f8f3b81` reports remote MCP creation disconnects; #14363 `b2606f6c6` updates queued sender titles. Neither reconciles device outbox receipts nor protects changed draft retries. Keep #9332, #9713 and follow-ups, preserve tagged sender resolution and upload limits. Keep #10320 grants and protected relay handling: observing a disconnect is not an activity grant.
- #14269 `5b6aa4523` adds settled turn IDs and #14348 `592555561` moves GPUI diffs. Neither stores latest-turn Changes. Retain both fields and wait for personal diff capture before publishing terminal events. #14294 `7e46759ae` reverts #12831 to restore idle mode selection and Rewind; retain it alongside Claude mode validation and plan feedback. #14276 `11d2d3370` projects ACP to-do status, not pending steering, passive waits, timers or question settlement. #14312 `b13351ee9` preserves child status on rewind, not failure notification detail or crash diagnostics.
- #14316 `35959b841`, #14317 `264c5b7f4`, #14337 `bd6976ba7` and #14339 `9de3c71c9` alter switching and timeline paint. Use current committed routes for visit replay and a small observer for sidebar jumps. Keep project reveal limited to workspace contexts through the split Command Center mount. Preserve Projects, host filter, typo ranking, Messages, Archived, Back/Forward and the sticky header. #14335 `4e9fff559` adjusts desktop drag boundaries, not workspace menu actions.
- #14319 `88ff8d0bc` retries workflow targets, not saved schedule workspace/agent reuse. No new replacements for learned routes, forwarding, launch leases, CLI context, project management, cross-host folder browsing, clone/reuse, repository and Files menus, or Docker archive separation. All earlier exclusions and companion pins remain unchanged.

## Earlier #110 integration decisions

No new complete replacement or revert of a personal feature found in the release delta. Keep the previous exclusions. The tagged code owns these overlaps:

- #14231 `211678462` scopes sessions; #14216 `651b33fe0` tracks prompt callers. Require in-scope agents for receipts and plan feedback, and workspaces for launch RPCs. Filter message search before backfill and on egress. Check schedule reuse targets on create, update and read. Decline scoped login and grant management. Carry caller and message author through feedback, including Claude steering, and keep tagged capture ownership.
- #14224 `36652cdfa`, #14175 `30ba44cc7`, #14152 `631dd7b5b`, #14164 `c18821b17` handle external accounts, services and invitations; #14203 `e83692e60` changes plugin hooks. Keep independent remote grants, relay protection, learned routes, provider login/expiry and exact wrapper opt-in. These do not follow from a device invitation.
- #14065 `5b821ea31`, #14058 `370ec49b5`, #14050 `9cb1fefd7` and #14168 `b57bb4e64` bound relay/transport work, change snapshot writing and observation. Preserve tagged behavior. Device receipts, identity recovery, child failure guidance and named forwarding remain distinct. Test the blocked attention write with the writer captured at storage construction.
- #14124 `d6d19248e` steers autonomous Codex goals. Keep crash diagnostics and plan decisions. #14108 `4b95e8839` recovers the next scheduled slot after extending a final run, not workspace or agent selection, search or quota guards. #14215 `129c3c138` and #12868 `5241afc5a` handle ACP thinking and usage sorting, not pending steer, passive queue admission, timers or questions. #10493 `4acabdf62` reuses indexes, not host-scoped message search or quota continuation.
- #14184 `4a7143c72` rebinds workspaces. #14135 `047879112` and #14155 `15ac7cdad` update commands and shell. #12957 `f8dc9e934` and #12530 `83707639d` change scale and label replicas. #14045 `27acce51d` handles registry corruption. None supplies the personal project link, machine filter, folder browse/clone/reuse, workspace menus, navigation, sticky header, typo handling, turn Changes or CLI context. Preserve the tagged layouts, command API and consolidated test structure. Command Center offers Projects in workspace context, not Settings.
- No change to the Docker archive split, companion pins, optional or held items. See the complete source inventory below. A merge on main outside the tag is not counted.

## Earlier #108 integration decisions

No newly complete feature replacement found. Keep the prior exclusions below. Specific overlaps with this tag:

- Accounts #13803 `6cb85e40c`, #14006 `01bb43b43`, #14009 `efb694d2f` and #14039 `a9636e454` own device authorization, invitations and human attribution. These are not #10320 instruction or independent summary grants. Keep both, including the agent-scoped pending message key, authors on rejected prompts and direct transport protection. #14023 `21a99c903` is pairing and Tailscale setup, not #9321 private route discovery/removal.
- Authentication sources #13418 `e0e46db05` and provider instances #14017/#14033 `00db6fa07` / `d7cb5c2d3` do not supply the personal CLI login plus expiry flows or attest wrappers. Resolve login with the runtime client rather than the static preview. Keep the read-only history marker static.
- #13895 `50e379c2b` preserves relay frames; #13893 `015db3e4f` guards malformed frames. Neither reconciles device receipts or uncertain creation. Keep #9332, #9713 and personal follow-ups. #13971 `9f1a8bdc7`, #13976 `d1271fb66`, #6122 `a3873cfac` own rich text, pills and paste. Carry Send now and drafts via the new composer API, including its text reader in tests. Keep tagged author badges alongside highlighted messages.
- #14034 `f04fc84ac` and #14078 `a99dda04e` replace the terminal reply path. Leave replies inside the backend: Ghostty writes its own, xterm consumes the input mode tracker. Do not replay the terminal-level feed loop. Keep #4525 launch/service metadata, lease recovery and #9334 names over the existing ticket tunnel, including account protection tests. #14066 `0c838e657` owns script operations and #14109 `248fc91d7` owns header rendering; bind launch tracking, #10446 actions and history reconciliation in the new components.
- #13948 `005bdb1a7` preserves saved labels while connecting, #14024 `e33a83c85` reduces drag rendering. Neither supplies project highlight, remote clone selection or search. Port #104 to the unified group with the resolved project view key; port #106 to its mobile trigger, context menu and project choice. Keep the host distinction for identical names and preserve folder browsing, names and existing checkout drafts.
- #13987 `01cf9b823` resolves relative CLI paths, not schedule search, session modes, reuse or quota triggers. #14026 `4a804306a` guards nested subagent completion, not Antigravity question, steer or pending queue behavior. Preserve the prior child error and provider patches. Keep the #101 decisions below for the remaining inventory. No newer equivalent identified for Codex exits, plan actions, turn diffs, labels, repository tools, or the archive build output.

## Carried #101 port decisions and revised pins

1. #13415 `21b2705f93` owner IPC and #13741 `3978c7f53` route auth do not grant remote activity. Port #10320 `b76affb311ca9e269d99013967597fb1ee0d0a98` including `f1f5b74d1`. Keep the separate grant, workspace and revocation checks.
2. #13335 `b97d21a7df` replaces finish subscriptions and supplies child errors. Only carry the #11106 gaps: 4,000-character bound, deduplication and activity guidance on the new notification path.
3. Compatible feature sources in integration order: #9820 `e68d3eb0d4ecd112fc0271c7774d9c0fe3ef46cf`, #4525 `afa83a5d24c1a21f94fb5fc6bb8f48b0dfca81db`, #9321 `559df99cecdc828880dc3c4b1cfb98ab41571465`, #10173 `a419efa3018777faf92ec251c9f1f9086fec10fb`, #8202 `7eaea0150c93201c8cf066e6e9d48c0aea778edb`, #10346 `2871c75964d6125e41b478fb9848c85b6c8e9522`, #12811 `60fe4473008603389dc8595d8585f413b1175434`, #9713 `97ce3b89a3794b76c32d80a82eda9bbededbc513`. Preserve the tagged Stop and startup paths; crash diagnostics remain distinct. #12815 `ef68be74c` does not replace route learning. Projects and machine filter use #12811's updated integration.
4. #13555 `2160f2c850` owns visual turns, not durable device delivery. Integrate #9332 and fork #61/#62/#64/#66 without speculative steer turn IDs; retain tagged invalid-mode handling and receipt ownership.
5. #13539 `7ab16a9f7` changes the schedule store, not the target policy. Apply search `c76bb1a3ec0cd6a6405814cc0d17a7acb6cc89f1`, session modes `cb6c88bdf11359abc26ce96ca7e59c930763fdf1`, #89 and #84. Reject projectless targets for project-scoped jobs. A synthetic v0.21.6 v2 setting failed before the port. Support v2/v3, bind resolved Pi identities to v4, verify settings again before provider dispatch.
6. #72 via `738c5033bbd2d95fe0b09a64758bbe63304f18b9` ranks before truncation. Port #12258 and restore host scoping from #97. Keep #13411 `c2bce9530e` visit order, #13327 `fb22808c79` projectless results, #13104 `0b53c93fff` font scaling and the nightly provider history path.
7. #11981 `5c4623460c` maps to-do updates, not pending steers or passive waits. Port #11725, #11339, #10958 with #95 adapter semantics (`3698616447317a125d41cdbf54086205e332ea68`), cancel replaced calls, distinguish explicit pending steer from guarded deferred-only queue admission.
8. #4524 `e33d2f6eb3c060111f0889dae2a58bcb8702e9f2`: placement-based reveal with #12811. Independent v5 cache writers could skip launches or placement facts; v6 invalidates just the cursor. #10674 `0e846a8702a7274652bbdef1ad8f29cc76debe4a` and #10446 `6ba5e365c3014a78ee3aed76852cbbd4e6500260` keep launch UI. #13456/#13459 unify the sidebar. Keep the tagged dropdown fallback, port the other #70 menu actions and fallback to the unified row.
9. Use #9334 named forwarding only, via owner IPC when advertised and a protected relay floor. Keep the existing tagged browser tunnel and desktop pipe resolution.
10. #13420 `8bef857e87` supplies source locator keys, not exact wrapper attestation. Carry 508-dev #21 without any registration. Use #11807 then NightMachinery #1 and the portable #49 login fixture. No account changes.
11. Restore the archive-only Docker stage with #96 (`9288329c483990f131b2a1b57e3676229e1e06a3`, `c1168cbd3ac82419c72875caa01a2ec8e1a501d2`) runtime contract coverage. Tagged #13084 `068975d379` keeps the runtime on root-lockfile dependencies; the extra output is not a runtime input.
12. #13789 `351b0a54e3` moves metrics to the turn footer. #13791 `48193a8715` adds Claude missing-session context. Neither schedules a reset. Keep both, port the Claude quota timestamp, continuation and scheduler fixture (#59). Historical screenshots do not count as nightly evidence.

13. Port #10615 `4719a1efd2cad402fd55d5b7b3d6746d094d351f` with the lazy diff panel from #13786 `ec3dd45745`. #10971 `f115bd50abe8e6933d2522e30e136f8ff8b96468` reports independent admission and stream completion to #10320. Keep delayed capture cancellation, #84 guards and queue admission.
14. #13340 `a3b7374f37` supports projectless starts. #13077 `49c2dcfebf` provides pending background UI. Neither provides identity reconciliation. #9713 includes #87 project-scoped draft keys and the placement fixes. Take fork #81 leaves `24805bcacb..e8d5a35d9` for #76–79, scoped fork drafts, remote checkout, repository and Files menus and tab reopening. Port #83 detached-source guard and #91 definitive unsent disconnect separately. Keep #8202 shorthand normalization while preserving explicit custom names.
15. #13456 `e129787f6` and #13459 `384572923` replaced the two sidebar lists. Port #10325 to the unified section scroll. Keep #13470 `7d693b26d2` highlight isolation, virtualized reveal, the pinned prefix, scroll reset and toast clearance. Restore #63 Archived/Messages and #65 Projects fixtures with #13327 unowned-workspace state. Keep #13543 `bfbbe155d` without fork #68. Use the available trash icon in the outbox (the locked package has no trash-2 module).
16. #12887 `e3b759f925` already supplies the workspace registry synchronous lookup needed by #10320. Keep it once. The hook for #10173 lives in navigation, the #12811 retained index in the sidebar drag sequence, and #10446 checks status before rendering read actions. Keep #13415 desktop transport separate from the Node CLI port. No personal feature dropped for a merge conflict.

## Complete inherited patch inventory and original pins

The following is the full input inventory from fork #97, including historical ownership notes. Read it as provenance. The nightly decisions above take precedence, including the updated #10320, #9713, #10615 and #10971 heads. The per-checkpoint evidence describes actual coverage.

The baseline below is `e3a05b1e8bfe171ceb8b101ea4c9b686013d8829`. Source identifiers describe integrated behavior, not a second set of cherry-picks. #10320 shows the final connected-host revision.

| Feature                              | Source revision                            | Behavior carried beyond the tag                                                                                                                                                                                                                                                   |
| ------------------------------------ | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #9332 offline outbox                 | `98979145be22a19004cedc2fdf259fc49ce2873d` | The device saves the send and attachments before dispatch and reconciles uncertain delivery with queue/receipts. #12571 improves queue UI; it does not persist a disconnected device's send.                                                                                      |
| #9820 readable Codex crashes         | `f564acc0c2191377d015f396585e5deafa7d6343` | Friendly failure at exit; once-only structured final stderr and original turn identity at close. #12505 handles explicit Stop, not unexpected process exits.                                                                                                                      |
| #11106 child failure notifications   | `0409624b73612a76c195b4b084d352cbc5d4ad56` | Recorded provider error and activity pointer in the finish subscription. Tagged notification deduplication (#12565) does not supply that payload.                                                                                                                                 |
| #11725 Antigravity pending steer     | `d1e84e5a2490065499f5928f689a60b93b248af9` | Opt-in steering into a live pending prompt without canceling its tool.                                                                                                                                                                                                            |
| #11339 Antigravity deferred delivery | `5a341c6fbc3f7dc4f4f503ac02f5000235c0b566` | Guarded delivery during a passive wait and a nonblocking one-shot schedule. Tagged waiting badges (#12252) and settled permission cleanup (#12720) do not implement admission.                                                                                                    |
| #10958 Antigravity questions         | `db4f54175d68e0f1573ccec1c40ac2f4e56d5872` | Text-only ask_question does not keep the deferred turn open.                                                                                                                                                                                                                      |
| #4525 workspace launches             | `402f3befeb8ca0e98ee5607c0b2df361047c16c7` | Named launch definitions, lease recovery, CLI and workspace launch actions on the tag's runtime.                                                                                                                                                                                  |
| #9334 named CLI forwarding           | `9cc4e151798cee33c5b492783a2e6a20031756ff` | Named script forwarding over the release network tunnel; no second tunnel implementation.                                                                                                                                                                                         |
| #9321 learned direct routes          | `4022ee8a9779e724ed3975d1e5c40cde49a124a1` | Relay pairing can learn or drop a direct endpoint. Tagged transport trust and explicit-password admission remain in force.                                                                                                                                                        |
| #10320 cross-host instructions       | `f1f5b74d129ce51182441f10dd3d2d2063fd75ba` | Receiver-owned directional grants over the protected relay; separate read-only status/outcome/attention summary consent for one workspace. Never enables a grant or changes live policy.                                                                                          |
| #4524 cross-host project links       | `4e2c4d7bb4c15a26573b1d05648414da7d7f7203` | Device-local placement links in Settings and sidebar. #12897 removes the phone project kebab; retain the release rail and expose a compact link action only for a match/saved link. Preserve loading and empty states, including access to saved links after project removal.     |
| #10173 Back/Forward history          | `5471a0a86c9a367de404cd6852ec5930955056ce` | App visit history. #12583 removes the standalone History page; do not restore it.                                                                                                                                                                                                 |
| #10674 Project details               | `0085ae2d85684255a42663bf391f0735fe6ec535` | ProjectDetailsGroup in project Settings.                                                                                                                                                                                                                                          |
| #10446 shared workspace actions      | `9d915bec3afdc2151492a44afe1ce4da0978e300` | Shared label/read/archive/file-manager actions, preserving the tag's workspace menu and current read state.                                                                                                                                                                       |
| #8202 editable clone folder          | `17ca4f893b901c824c629f48320c053fa306435a` | Editable destination on the release Clone tab, including host-scoped drafts and validation. Compact Add project lives in More.                                                                                                                                                    |
| #10346 CLI labels and PR context     | `9fc7c3a58390c94eb6d40dc43c61920f2f52cdf5` | Workspace listing/filtering exposes labels, branch and PR data.                                                                                                                                                                                                                   |
| #10615 latest-turn Changes           | `7c1ee1ffa37fb61ab2bdac104ae0bcd29ac1111e` | Latest turn diff, not just Changes menu contributions (#12882).                                                                                                                                                                                                                   |
| #10971 plan feedback                 | `ae1b1e282663b369e3b04a3b6327bd565b9ab892` | Shared feedback editor for requesting changes and implementing with notes; fork #16 is not additive.                                                                                                                                                                              |
| #12258 Command Center Messages       | `120de756b046077117295ad442ae2b46715ffcf4` | Stored chat-message search next to the release's Files and Archived lists.                                                                                                                                                                                                        |
| #10325 sticky Workspaces header      | `8e9daba8ecc857361764eaa791a3df9755a6dca1` | Fixed when first; sticks after pinned/leading content. The #44 manifest claimed this, but its project and status list code scrolled the heading away. Restore it without undoing the new mobile scrolling layout.                                                                 |
| #12811 Command Center project jumps  | `1b434b80c179c0c5c9ba51b76f2b9685921894a9` | Feature delta relative to tagged ancestor `15aea04c7`. Finds empty/offscreen projects without switching chats, reveals workspace rows, honors compact Settings, sticky header, Archived and floating controls. Fork #31 is the same feature. No post-tag main merge is pulled in. |
| 508-dev/paseo#21 usage wrappers      | `3be3597da41bc3db45efd549a341b4380e52b0bd` | Operator opt-in for one exact absolute wrapper path per usage source. Neither a basename nor a session-provided variable confers trust. No wrapper is registered by the build.                                                                                                    |

### Remote provider login

The two auth patches apply in this order on top of the verified #48 baseline `11a0d587a`. No earlier feature or companion plugin pin was removed.

| Source                                                                   | Revision                                                                                      | What it adds                                                                                                                                                                              |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [getpaseo/paseo#11807](https://github.com/getpaseo/paseo/pull/11807)     | `1b95891bf7b894b8a0e7aaea1c4635bd25caae09` through `cc5f80123602c1c061210546b3a639fe596eac97` | Start, finish or cancel a host-side provider login from Settings or `paseo provider login <provider>`. A host owner can sign in again when a supported agent reports expired credentials. |
| [NightMachinery/paseo#1](https://github.com/NightMachinery/paseo/pull/1) | `ec18a1a57cfb5ca8811e81c081fc83042bcf9a2c` (direct child of #11807)                           | Antigravity paste-code login and recognition of Codex refresh-token failures. A generic 401 by itself does not trigger the Codex refresh-token rule.                                      |

Custom providers that extend Codex can use the login capability, but their configured ID may prevent the Codex-specific expiry prompt from appearing ([source review](https://github.com/NightMachinery/paseo/pull/1#discussion_r4902777966)). This build preserves the pinned source behavior.

### Personal follow-ups through #75

1. The personal Linux tree at `e3a05b1e8bfe171ceb8b101ea4c9b686013d8829` carries the baseline inventory above. Its original #10320 source anchor `dc2ac9b33003569a96764a5f6494f473287e7130` is superseded by the complete review head in step 3.
2. Carry the exact first-parent continuation from fork #59: Claude quota resume `b8eb04b5c5f3ecda6a543688cb9306740f833371`, retained Linux Docker packaging fix `fd0bdca8e91cb066efbf6417ad4989320e8a520c`, quota-resume scheduler regression `b4601e0e173661ee478eb9d4c9e05cdc7acd1cf0` and Chromium evidence `263bd789a46f57a00c170ec5c829668d9d160503`.
3. Integrate the full [#10320](https://github.com/getpaseo/paseo/pull/10320) feature range `3016ffe3044959a36a05443cdd8277d0dcb7f663..f1f5b74d129ce51182441f10dd3d2d2063fd75ba`. GitHub ref `michaelmwu/paseo:feat/restricted-host-instructions` resolved to the exact review SHA; its only parent is `5cf46d54e58692a414ccd1e61824f912b76870a9`, whose second parent is `3016ffe3044959a36a05443cdd8277d0dcb7f663`. The merge retains that lineage as its second parent. Its tree ports the range onto the personal release, retaining release-local authenticated owner access, guarded instruction dispatch, and the rest of the personal behavior. It does not replay unrelated post-release main changes (including the new private IPC architecture) into the release tree. Workspace and grant checks, distinct grant credentials, protected relay identity pins, minimized activity rows, and the cursor/revocation path are carried.
4. Apply #49's portable provider fixture commits `cb5c0ff43eb91c9d27fd4462a3c204e3552ff2c2` then `f6dce106c18de760033ca501f2bf9b1fd219a4c6`.
5. Apply only the leaf deltas for fork #61 Send now `64f8db0b544b55cf0f1c40d99ac7d4f65a2c46d2`, #62 transcript layout `f411ad05cd966a90ae7d63ba4c5a602ef6a28e9a`, #63 Archived footer fixture `07b0190165b80f9d3a6705968da44d33553364ec`, and #64 wrapped rollback fixture `7d83a91366cb0d85fed3d2d4243a15bdadb4388c`, in that order. The shared app changes and fixtures apply on Linux; their Mac base, macOS packaging, and unrelated 508 Code work are excluded. Existing companion plugin pins are unchanged.

Apply the following leaf diffs in order. Do not pull in the other commits on their source branches.

| Fork PR                                                                                                | Exact leaf revisions, in order                                                         | Purpose                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [#67](https://github.com/michaelmwu/paseo/pull/67)                                                     | `41836e76ab3de328d1cf67a99c55cf2673d4c04f`, `62b528e872bccc33ba044f73799ce64174a6d6cf` | Projects tab, host scope, and web menu stacking. The Archived test retains the personal Messages tab.                                                              |
| [#69](https://github.com/michaelmwu/paseo/pull/69)                                                     | `6aa2e4e6ee87c1cbe78735374f283c3dcdd1a70d`, `a76386e8bc0603c0c54580d37f24b4839aff7368` | Schedule search and Chromium coverage.                                                                                                                             |
| [#70](https://github.com/michaelmwu/paseo/pull/70)                                                     | `4612a0ae4b2c262d8a95083927fc159379faaf55`                                             | Desktop workspace menu parity. The later PR commit only attaches source-branch screenshots; use fresh Linux evidence.                                              |
| [#71](https://github.com/michaelmwu/paseo/pull/71)                                                     | `77a6eaa36c5aad6af6a75e6dffd1da01cfc58ee3`                                             | Each run: fresh workspace and agent, retained workspace with a fresh agent, or retained workspace and agent.                                                       |
| Fork #72 Cmd+K typo tolerance                                                                          | `a0cc76e3ae2a9d08b83db74ef3230f75bf7161d8`                                             | Follow-up to #67 at `62b528e872bccc33ba044f73799ce64174a6d6cf`; append one-edit name matches after exact results without relaxing path/ref searches or host scope. |
| [#65](https://github.com/michaelmwu/paseo/pull/65), [#66](https://github.com/michaelmwu/paseo/pull/66) | `cb44173b242dd2e357d86e0e1f5c72c7c3d83854`, `b5ef38866d42a958baac3a582be6b1f51b2d99eb` | Compatible test-only fixtures for Projects and causal rollback; preserve the personal Projects link mock.                                                          |

Explicitly exclude [#68](https://github.com/michaelmwu/paseo/pull/68), the proposed plugin footer icons. No plugin or lockfile changes. No macOS base changes. No install, daemon replacement, or live schedule edits.

### Projects, schedules and recovery after #75

1. Fork #81 (`33640077c8f037773a8db53047bd895f2e403968`, source `e8d5a35d969b647695dd4313a6f488713bc5b646`): #9713 uncertainty and placement recovery, #79 matching checkout reuse and cross-host clone, #76 repository menu, #77 Files, #78 remote folders, Reopen closed tab, scoped fork selection and RPC codes.
2. Fork #83 `aabd99ebf94210faa11cff242701be81e3dc81e1`: require a starting ref on detached forks.
3. Fork #84 first range `571b58ad61174d84c79c62daca1becbc6b407228` through `db1c821a12272cf28da7e3f7fff3e631cbcd8d0e`: normalize models and revalidate session settings before dispatch.
4. Fork #89 `68925bab0bb56375283ddbcc654a2e6b95f743b0`: select an existing workspace and optional agent through the schedule editor, tools and client.
5. Fork #93 `05110103246b90220ed61d61881465216213c425`: remaining #84 provider safeguards through `2131c11b10d1ccfcc2fef3f4708766c3f45b9e7b`, #87 project-scoped drafts `a27db68df3abc12c2d38925e791d7785422b4f6a` and #91 proven-unsent disconnect handling `ec3a766751348da4f2bdf14412c9ae5978051448`.
6. Release integration: #95 adapter and #96 test-only correction above, and local replacement helper pinned to 0.21.6.

## Upstream ownership and exclusions

- #12668 (`25c5e5cbd`) owns the phone's single scrolling sidebar and floating controls; #12858 (`0c2164020`) owns the compact Settings selection; #12255 (`879f0391e`) owns foldable sections. Do not replay the old footer geometry, workspace selection fallback, or section model. None implements sticky Workspaces or Cmd-K project reveal. #12897 (`178cf654e`) owns the simplified compact project header.
- #12505 (`91a0e0c49`) supplies explicit Codex Stop recovery. A replacement-send timeout still requires explicit Stop. Do not stack #9550, #5339 or #9518. #9332 contains #9547/#9548/#9552. #9333 was replaced by #10615. #6534/#10944 are not separate named-forwarding patches.
- Already release-owned: #12083/#12128 cover internal workspace links/default worktree base (do not replay #10256/#9522); #10801/#10903 supply Tailscale setup/refresh, not #9321 route learning. #9537, #9580, #9931, #7525, #11152, #11618, #10029, #11424, #11740, #11915, #11029, #10885, #10469, #10924 and #11547 are not backports. Keep release idle cleanup rather than #5259.
- Continue holding #11593 and #10083; no standalone #9946, #5777, #10736, #7684 or desktop fork #14. Do not resurrect historical optional Settings/desktop/SDK ports, old transcript patches, or other features outside the last validated operator inventory.
- Companion plugins are external to this build's dependency lock. No pin, installation, wrapper registration, or enabled-plugin list is changed. No macOS or native-device package is produced.
