# Personal Linux Paseo v0.23.4-nightly.20270101.2

Linux x64, staged only. The daemon, CLI and web export share source `8ac47f54837c8f64b189011b36d2249b0dac3597`, tree `da4a00152ba10a814aeffdc69e3a60ed8b272ab6`. The next commit adds this manifest and six synthetic screenshots only.

## Release and personal stack

- [v0.23.4-nightly.20270101.2](https://github.com/getpaseo/paseo/tree/v0.23.4-nightly.20270101.2) is the highest of 274 SemVer tags including prereleases. Lightweight ref `2336ddad4e7aef0c21d727e698ccf48deb291c78`, tree `942a8473dab70c9d95eb5e54657afc924a97e4de`. This outranks v0.23.3 and v0.23.4-nightly.20270101.1.
- [Linux #165](https://github.com/michaelmwu/paseo/pull/165) used v0.23.3-nightly.20261231.1 at `d3589eb76987f92cdb624cdca840fe39edae5685`, unchanged. Apply the verified source delta `d3589eb76987f92cdb624cdca840fe39edae5685..8cf824985668e435c3cf74f24f8b9ffeb2007e9d` once, excluding its workspace version stamps. Ledger `0c0ad72803870bcc7acd1280890fa7fa09b9ddb8`. Keep the new lock, stamp the workspaces and helper, retain the network-tunnel export.
- Compared 38 commits and 393 tagged paths with the 684-file carry delta (66 overlapping paths). No further full replacement or relevant revert found. The current audit overrides historical port decisions below.

## Tagged behavior and remaining patches

- #15736 11bb538cf gives complete permission IDs and explicit selection, not #13730 attention, cross-host enumeration or description suppression. #15784 279d9761a retains PR metadata on the wire, not #10346 CLI context. Keep both tagged changes. #15830 0b2efc2bd allows read-only registry browsing; #15811 db7bc5dc7, #15815 3488aee0e and #15844 b884377ac change plugin UI, not #14548 commands or reads. Leave MCP authority and external plugin pins unchanged. Keep tagged #14087 (a63f1ae6c) instead of replaying it or #154. Keep #148 assignment and #146 Overview.
- #15783 9c4757aae, #15788 cb49fe65c and #15792 d526a3d7c share chat find and outline work. They do not search across agents. Connect #12258 to the shared find model. Keep the personal result landing without the widget, the tagged long-message expansion, native row collapse and search selection, and personal submission highlighting.
- #15871 99851b023, #15880 53d6f87fc and #15888 2336ddad4 address resize cost, not sticky #10325, #12811 project reveal, #10173 history or project filters, grouping and typo matching. #15860 cf4504dc6 changes held rows, not #10446 management or #10674 details. No replacement for #4524 linking, remote pickers, checkout reuse, #8202 naming, #157 spacing, #10615 capture or personal menus.
- #15786 cd1afa168 tolerates preference write failure; it does not reconcile #9713 starts. #15759 2662e410c and #15796 cec786e9a add rich text and shortcut handling, not outbox receipts, project drafts or #158 grace. #15805 be49f20bd supplies mode rejection handling, not #9332 admission or #10320 reply holds. Keep the typed unavailable mode error, classify other pre-dispatch failures as not submitted for receipt-aware callers, and retain Stop and permission barriers. Keep connected-host grants, activity summaries and replies through a96130d91f, and #11106 bounded child failure guidance.
- #15762 5201caf36 tracks OMP autonomous turns; preserve that alongside personal model validation. Keep tagged model resolution and share the catalog lookup with schedule reuse. #15833 842f3da89 concerns workflow steps, not #69 search, #71 run policies or #89 existing targets. #15808 d2e853f20 and #15859 a3b0a5fb3 address missing replies and retry notices; #15852 fe284dbb4 adjusts provider handoff history. None supplies #9820 crash diagnostics, #10971 feedback, #127/#133 permission recovery or #59 quota resume.
- #15826 c134c2899 and the Grok series add provider transformers, including ordinary steering. Keep guarded deferred steering exclusive to opted-in runtimes. Retain #11339 queue readiness, one-shot cleanup veto and #10958 question handling. #15846 c9819d026 changes ACP session search, not delivery. Keep #14432 pending steering without #11725. Grok/Cursor usage changes do not replace 508-dev #21 wrapper attestation or #11807 + NightMachinery #1 re-login.
- #13346 845d563df and #15849 10d7a01d5 change terminal environment, #15850 8275f851c and #14206 14319ba48 change display. Keep #4525 leases and worker v10 compatibility. #15789 88a869bb3 adds reconnect tests, not #9321 learning or #9334 named forwarding. No replacement for personal Docker archive packaging or portable fixtures. Earlier exclusions still apply.

## Linux replacement helper

When porting `scripts/replace-local-patched-daemon.sh`, keep the systemd runtime directory and the external owner socket check together. A daemon can serve Desktop while its owner socket is hidden in the service's private `/tmp`. Run the helper from an independent login during an approved maintenance window. Its `--check` mode only checks artifacts and listener settings.

For a read-only check from a fresh SSH session, put `$HOME/.local/bin` on `PATH` so the CLI can find Node. Run `paseo daemon status --home "$HOME/.paseo"` and confirm the expected version, a reachable daemon and an owner socket under `/run/paseo-owner/paseo/`.

## Verification on Linux x64

Locked npm ci with scripts disabled, reviewed postinstall, dependency builds, daemon/CLI/audio builds, Expo web export and size gate passed. Workspace typecheck, lint and formatting passed after simplifying the ACP capability branches. CLI 0.23.4-nightly.20270101.2 and `--check --config-listen` passed with config-managed loopback. All build and test jobs ran through paseo-resources. No service changes, deployment, live-provider use, plugin activation or native packages.

918 focused passes:

- 272 delivery, prompt, host instructions, workspace directory and launch checks (one skipped), 51 CLI permission and plugin checks, 46 protocol checks and 34 model, schedule and autonomous turn checks.
- 5 isolated message searches and 5 relay cases for explicit replies and separately granted workspace summaries. 119 ACP, 8 Antigravity, 2 projectless service/scoped plugin and 14 terminal and worker checks.
- 307 message landing, input, bindings and route checks. 45 Chromium component cases for clone keyboard fit, sidebar, viewport, chat find and Changes, plus the queue warning grace and Retry case.
- 9 Playwright cases against the static export and disposable daemons with retries disabled. Close Find and scroll by keyboard, expand and collapse a match in a long prompt, open a message from Command Center, inspect Latest turn and reveal three project or workspace destinations. Select Overview in wide and compact Settings and open the legacy link.

[compact project reveal](.artifacts/linux-v0.23.4-nightly.20270101.2/compact-project-reveal.png) · [latest turn 390](.artifacts/linux-v0.23.4-nightly.20270101.2/latest-turn-390.png) · [message search landed](.artifacts/linux-v0.23.4-nightly.20270101.2/message-search-landed.png) · [overview compact](.artifacts/linux-v0.23.4-nightly.20270101.2/overview-compact.png) · [overview wide](.artifacts/linux-v0.23.4-nightly.20270101.2/overview-wide.png) · [sidebar jump no project](.artifacts/linux-v0.23.4-nightly.20270101.2/sidebar-jump-no-project.png)

## Artifact fingerprints

From the build root, for each directory D: `find D -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum`.

```text
fd403ccc8133e2887f955269354fa981f04644faba87424548c31700b65388f0  packages/server/dist
ba350926ee18fd7603b202eb1283973f5f7b5452385c080fabd445e8f5390cba  packages/cli/dist
bb74709ecb8a0c8051aae3a1a4b34bb24e5c975bab6f038ff299ad0c6a578aa6  packages/client/dist
a9eda44dddb87b91284874144c6a3464cda6023cfbe7169f23a757f7b2b14ae9  packages/app/dist
51b646a13ce3995c4bf51aded94107cf93a37e70dc6b91944ae373dfc3433f52  packages/plugin/dist
d45a8908f8afd7f4794e12204c89474273911661fb2c4c3e68ecda27c5c79eab  packages/protocol/dist
80e8b4b41f471f974b98313b8322d7a252294204bcdf675dc62ab553275da0d2  packages/relay/dist
28340d245f9d8eb12fc048b69e8744051f5fd07bc3f72bed1dc92a5dee381395  packages/highlight/dist
```

## Personal updates beyond #139

1. Add [#10320](https://github.com/getpaseo/paseo/pull/10320) reply leaf 265e26991a52299e449061eedb621c536289e361 (parent b76affb311ca9e269d99013967597fb1ee0d0a98). Retain the origin locally, bind status and cancellation to the caller, and queue explicit replies through the existing receipt store into the initiating conversation. No reverse grant needed. Use the nightly test receipt fixture and real daemon store in the relay test. Keep the skill guidance, not the retired connected-hosts mirror.
2. Follow [#139](https://github.com/michaelmwu/paseo/pull/139) through the [#144](https://github.com/michaelmwu/paseo/pull/144) fixes, head ca575d629a3bc026eeba713c083a3648c9dd791b, merged as 7c38e6b11c157a845c378f9fd881af5ca27ff7fa (identical tree c65645afa8f7669a50c0faba1345d1b615e8db4a). Reconcile only the five-file delta against the previous local Linux source 4e7f261a1d06edd389000558cb3b3f62a9152f77 (ledger ff5c48106659ed94f4f2dd98f3abd7e627f91482). Keep #140's Settings cancel guard, #141's protocol 8 fixtures, #142's full timeline reader and existing heartbeat stub, and #143's location reset on cancelled switch without erasing the reload error.
3. Apply [#146](https://github.com/michaelmwu/paseo/pull/146) from bfb5c286bc68ba5dbefde5c027798c25ce6cbbb9: 6a32d9335b0f4de38705711096aaef358a83bfa8 (Overview), db3a8a1cd3bd84607878eef33244ba268dabd30c (visible navigation) and 6a6832ea51ac0e08bba91efa12f521af1fa01eda (persistent host for legacy URLs). Additionally assert the directory opens the named host and capture Add host. No replay of #145 or v0.21.1. Only the personal Linux stack is in scope.
4. [#148 Assign projectless workspaces to a project](https://github.com/michaelmwu/paseo/pull/148): 40e67d07cf4bd91ad04d69bd1565663ea29687b3 then b1cd529d926fd795041e9686121e12b9b25a15f6.
5. Replace fork #154 (2a77c888fb9cd49360323604e34bf80a89a89581) with [upstream #14087](https://github.com/getpaseo/paseo/pull/14087) at deeb689e5d06b0fbbc8995e59b69f76b1d655853. Port only the diff from fd46d84e1d47a8ad8f44ee7a6e9291078da8ccb6. Keep the release SDK capabilities and add projectless workspaces in the common factory for service and scoped clients. No per-plugin flag. Keep #148 and the remaining stack from 993ffa64a8f1261aafe34bf4767bc7215ce3190c unchanged.
6. [Fork #157](https://github.com/michaelmwu/paseo/pull/157): port 23b2fcf42a38550384e23bb8008e0ace5a7852a6 from #139 to 6ba2b6f8d88b18b25364c65ef7584c4702448d54.
7. Apply the theme fixture 7e42cbee3d1a8a43cbff79a18a711ac93bf3d007 and the 109 px fit correction 0c8ab7ebad1f66fa97ea268ee3dcbf73d49e573b. Both result-list files match the last source commit byte for byte. Linux source `7f53211458f02625c082c9c20fb7f69408b2df37`, tree `556d4fb5f2ee92a78e298226f70166e9383fe5a1`. Only this ledger and synthetic screenshots follow.
8. Apply only [#158, Give the composer queue warning a one-second grace period](https://github.com/michaelmwu/paseo/pull/158), d1a7d0e9d868b84980374e74284b37a0c3bea5ec from 7c38e6b11c157a845c378f9fd881af5ca27ff7fa. Stable patch ID 31affe2e8258e5ed0371e3eba422a8e302ff42c5. Combined Linux commit `836e5a127bb32654ef16e0b87ec9f9440f3676b0`, tree `c2e5e3eea6ac86d7e955d7c54f5f557b65a55d7e`.
9. [#14548](https://github.com/getpaseo/paseo/pull/14548) plugin commands: apply d11d29674843acc3bf70151f20a095d54452487d only, relative to 8357a0d00051dcd54fc4fcb1b45019039e0811d4, on the existing f1099fbf8f reads port. Keep the release install options in the CLI references. Use `plugin commands` and `plugin run` in place of the earlier CLI names. Keep the two read RPCs.
10. [#10320](https://github.com/getpaseo/paseo/pull/10320) reply steering and holds: c1596310607d227497c11c58b41259efa511c14c, then 7927221665eeb73324bcde12036943761024154e (server and test only; skip the screenshot relocation), then a96130d91fbb8a5bbca0f732832e228e439ce6d5 for withdrawals and superseded startup resumes. Skip main merges 6f1b42788 and 534c22f0f. Keep the release's manual temporary-directory cleanup option.

## Earlier integration history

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
