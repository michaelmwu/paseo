# Personal Linux Paseo v0.21.5 — Projects, workspace menus, and schedules

The base of this Linux x64 build is the previously verified personal commit
`63947b488e76482dde1de60d904777c60466d5c4`, on release `64cadf189b75995e11d61016ea9b2ec940967a97`.
Keep the entire previous inventory, including connected-host review head
`f1f5b74d129ce51182441f10dd3d2d2063fd75ba` and Claude quota resume.

## Additional personal patch pins

Apply the following leaf diffs in order. Do not pull in the other commits on their source branches.

| Fork PR                                                                                                | Exact leaf revisions, in order                                                         | Purpose                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [#67](https://github.com/michaelmwu/paseo/pull/67)                                                     | `41836e76ab3de328d1cf67a99c55cf2673d4c04f`, `62b528e872bccc33ba044f73799ce64174a6d6cf` | Projects tab, host scope, and web menu stacking. The Archived test retains the personal Messages tab.                                                              |
| [#69](https://github.com/michaelmwu/paseo/pull/69)                                                     | `6aa2e4e6ee87c1cbe78735374f283c3dcdd1a70d`, `a76386e8bc0603c0c54580d37f24b4839aff7368` | Schedule search and Chromium coverage.                                                                                                                             |
| [#70](https://github.com/michaelmwu/paseo/pull/70)                                                     | `4612a0ae4b2c262d8a95083927fc159379faaf55`                                             | Desktop workspace menu parity. The later PR commit only attaches source-branch screenshots; use fresh Linux evidence.                                              |
| [#71](https://github.com/michaelmwu/paseo/pull/71)                                                     | `77a6eaa36c5aad6af6a75e6dffd1da01cfc58ee3`                                             | Each run: fresh workspace and agent, retained workspace with a fresh agent, or retained workspace and agent.                                                       |
| Cmd+K typo tolerance                                                                                   | `a0cc76e3ae2a9d08b83db74ef3230f75bf7161d8`                                             | Follow-up to #67 at `62b528e872bccc33ba044f73799ce64174a6d6cf`; append one-edit name matches after exact results without relaxing path/ref searches or host scope. |
| [#65](https://github.com/michaelmwu/paseo/pull/65), [#66](https://github.com/michaelmwu/paseo/pull/66) | `cb44173b242dd2e357d86e0e1f5c72c7c3d83854`, `b5ef38866d42a958baac3a582be6b1f51b2d99eb` | Compatible test-only fixtures for Projects and causal rollback; preserve the personal Projects link mock.                                                          |

Explicitly exclude [#68](https://github.com/michaelmwu/paseo/pull/68), the proposed plugin footer icons. No plugin or lockfile changes. No macOS base changes. No install, daemon replacement, or live schedule edits.

The Cmd+K leaf was verified from `michaelmwu/paseo:feat/v0215-command-center-typos`, with the pinned #67 head as its parent. The renderer-only change does not invalidate the daemon or CLI outputs.

## Current Linux x64 artifacts

Build root: `/home/michaelmwu/dev/paseo-personal-v0.21.5-projects-schedules`. The daemon and CLI use the frozen v0.21.5 lockfile (SHA-256 `f13adb39246b00b3ab71129d61c30a1684b23648d1c26d964ccfe6bffd25e40b`) with Node 22.23.1 and npm 10.9.8. Directory digests hash sorted relative-path file checksums.

| Artifact relative to the build root              | SHA-256                                                            |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| `packages/server/dist`                           | `404fb9c3396f02f24dcbe2dbfc0e3d7861a860089721d3ef8b8a239796606151` |
| `packages/cli/dist`                              | `21b9b797d01a0e5c37ddeef0fc14274e4f3d11ed588a5163f60b581f9b11e680` |
| `packages/app/.dev/personal-linux-web`           | `15265f6adc403e2e16a5598efcc19c887f5851b99a98036ce76998608fb32d9d` |
| `packages/desktop/release/Paseo-x86_64.AppImage` | `3d89aaacf4c91a6f58b2a489f324abd7e14fc797f4ba1df6742e4fddc9f7c49e` |

The AppImage contains a separately exported Electron renderer. Real packaged Linux x64 smoke passed under Xvfb: daemon cold start, renderer and preload, built-in startup, bundled CLI status, synthetic terminal, and isolated shutdown. No artifact was uploaded or installed. The multi-target packager was terminated after the AppImage completed; the `.deb` was not produced and the truncated tarball was moved to `packages/desktop/.dev/interrupted-Paseo-0.21.5-x64.tar.gz.partial`. Do not distribute the partial file.

### Checks on the integrated stack

- Frozen offline install with postinstall; server, CLI, audio, desktop main, matching web export, web size, formatting, lint and full workspace typecheck passed. Refreshed app typecheck and focused lint passed after the typo patch.
- 106 targeted schedule and archive tests and two schedule RPC schema tests passed. Tests exercise all three run policies, quota resume, restart, collision handling and policy edits. The exact protected-relay activity-summary test still passed.
- 59 app unit tests, Schedule search Chromium, and the causal rollback Chromium fixture passed. The typo pass reran 57 Command Center tests (some overlap). The 5,000-workspace/15,000-agent synthetic benchmark measured 543 ms versus 647 ms mean across five queries on this busy host; this is not interactive latency.
- Four packaged-web Playwright scenarios passed: typo-tolerant Projects and workspace search scoped to a host, Archived navigation with Projects and Messages tabs, inactive-workspace import via the desktop menus, and creation/editing of schedule reuse. Evidence reruns used the same web export.
- [Projects typo and host scope](docs/qa-evidence/linux-v0.21.5-projects-schedules/project-typo-mac-host.png), [schedule search](docs/qa-evidence/linux-v0.21.5-projects-schedules/schedules-desktop-matches.png), [desktop context menu](docs/qa-evidence/linux-v0.21.5-projects-schedules/workspace-row-right-click.png), [Each run modes](docs/qa-evidence/linux-v0.21.5-projects-schedules/schedule-each-run.png). These screenshots use synthetic fixtures. No live schedule, service, plugin config, or saved profile was edited.

## Previous verified build — connected-host activity summaries

This is a local-only artifact build. Its release base is `64cadf189b75995e11d61016ea9b2ec940967a97` (v0.21.5). The input personal head is `263bd789a46f57a00c170ec5c829668d9d160503` from fork #59. This manifest's inventory below lists the original feature order; source pins are not independent cherry-pick instructions.

### Integration order for this local build

1. The personal Linux tree at `e3a05b1e8bfe171ceb8b101ea4c9b686013d8829` carries the baseline inventory below. Its original #10320 source anchor `dc2ac9b33003569a96764a5f6494f473287e7130` is superseded by the complete review head in step 3.
2. Carry the exact first-parent continuation from fork #59: Claude quota resume `b8eb04b5c5f3ecda6a543688cb9306740f833371`, retained Linux Docker packaging fix `fd0bdca8e91cb066efbf6417ad4989320e8a520c`, quota-resume scheduler regression `b4601e0e173661ee478eb9d4c9e05cdc7acd1cf0` and Chromium evidence `263bd789a46f57a00c170ec5c829668d9d160503`.
3. Integrate the full [#10320](https://github.com/getpaseo/paseo/pull/10320) feature range `3016ffe3044959a36a05443cdd8277d0dcb7f663..f1f5b74d129ce51182441f10dd3d2d2063fd75ba`. GitHub ref `michaelmwu/paseo:feat/restricted-host-instructions` resolved to the exact review SHA; its only parent is `5cf46d54e58692a414ccd1e61824f912b76870a9`, whose second parent is `3016ffe3044959a36a05443cdd8277d0dcb7f663`. The merge retains that lineage as its second parent. Its tree ports the range onto the personal release, retaining release-local authenticated owner access, guarded instruction dispatch, and the rest of the personal behavior. It does not replay unrelated post-release main changes (including the new private IPC architecture) into the release tree. Workspace and grant checks, distinct grant credentials, protected relay identity pins, minimized activity rows, and the cursor/revocation path are carried.
4. Apply #49's portable provider fixture commits `cb5c0ff43eb91c9d27fd4462a3c204e3552ff2c2` then `f6dce106c18de760033ca501f2bf9b1fd219a4c6`.
5. Apply only the leaf deltas for fork #61 Send now `64f8db0b544b55cf0f1c40d99ac7d4f65a2c46d2`, #62 transcript layout `f411ad05cd966a90ae7d63ba4c5a602ef6a28e9a`, #63 Archived footer fixture `07b0190165b80f9d3a6705968da44d33553364ec`, and #64 wrapped rollback fixture `7d83a91366cb0d85fed3d2d4243a15bdadb4388c`, in that order. The shared app changes and fixtures apply on Linux; their Mac base, macOS packaging, and unrelated 508 Code work are excluded. Existing companion plugin pins are unchanged.

### Dependency provenance

`package-lock.json` is byte-identical to the release, personal input, and upstream review head. SHA-256: `f13adb39246b00b3ab71129d61c30a1684b23648d1c26d964ccfe6bffd25e40b`. The local toolchain available via mise is Node 22.20.0 and npm 10.9.3; the source review used Node 22.23.1 / npm 10.9.8.

## Prior Linux release provenance

Upstream [v0.21.5](https://github.com/getpaseo/paseo/releases/tag/v0.21.5), tag object `3c8ea70c93c7df3b00e6c29051fa237f0d342297`, commit `64cadf189b75995e11d61016ea9b2ec940967a97`. The dependency lock is unchanged from the tag. The port starts with the verified feature delta between the v0.21.3 tag (`78ce8ef31e010c3aaa8045b946b644d2a57e6db1`) and [fork #52](https://github.com/michaelmwu/paseo/pull/52) (`e7ba9c08f3587d99a81390bc844337d90c2566bd`).

## Inventory against the release

These are feature source revisions, not commits to cherry-pick a second time. Paths/surfaces distinguish the custom behavior from related changes in the exact tag.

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

## Upstream ownership and exclusions

- #12668 (`25c5e5cbd`) owns the phone's single scrolling sidebar and floating controls; #12858 (`0c2164020`) owns the compact Settings selection; #12255 (`879f0391e`) owns foldable sections. Do not replay the old footer geometry, workspace selection fallback, or section model. None implements sticky Workspaces or Cmd-K project reveal. #12897 (`178cf654e`) owns the simplified compact project header.
- #12505 (`91a0e0c49`) supplies explicit Codex Stop recovery. A replacement-send timeout still requires explicit Stop. Do not stack #9550, #5339 or #9518. #9332 contains #9547/#9548/#9552. #9333 was replaced by #10615. #6534/#10944 are not separate named-forwarding patches.
- Already release-owned: #12083/#12128 cover internal workspace links/default worktree base (do not replay #10256/#9522); #10801/#10903 supply Tailscale setup/refresh, not #9321 route learning. #9537, #9580, #9931, #7525, #11152, #11618, #10029, #11424, #11740, #11915, #11029, #10885, #10469, #10924 and #11547 are not backports. Keep release idle cleanup rather than #5259.
- Continue holding #11593 and #10083; no standalone #9946, #5777, #9713, #10736, #7684 or desktop fork #14. Do not resurrect historical optional Settings/desktop/SDK ports, old transcript patches, or other features outside the last validated operator inventory.
- Companion plugins are external to this build's dependency lock. No pin, installation, wrapper registration, or enabled-plugin list is changed. No macOS or native-device package is produced.

## v0.21.5 overlap audit

The exact tagged range from v0.21.3 is 48 commits. No full carried patch was superseded.

- [#13284](https://github.com/getpaseo/paseo/pull/13284) (`bad411676`) purges queued messages and revokes stale delivery on archive/delete, and reports that queued work was not delivered. [#13341](https://github.com/getpaseo/paseo/pull/13341) (`1fe87b475`) indexes submitted-message receipt lookups. Keep both. Neither implements device-side offline persistence or uncertain-send reconciliation (#9332), passive deferred delivery (#11339), or the provider error in an ordinary failed-child notification (#11106).
- [#10868](https://github.com/getpaseo/paseo/pull/10868) (`36b3b939f`) distinguishes ACP restored-session replay from live updates. [#13197](https://github.com/getpaseo/paseo/pull/13197) (`5578e3452`) retries an empty Antigravity version probe. Neither implements pending-prompt steering, passive queue admission, one-shot schedules, or text-question turn settlement (#11725/#11339/#10958).
- [#13427](https://github.com/getpaseo/paseo/pull/13427) (`ec1ff591c`, follow-up `fb194e60e`) owns the Claude in-process MCP server and external compatibility path. [#13170](https://github.com/getpaseo/paseo/pull/13170) (`42fecba1f`) owns the recorded prompt/append snapshot on resume. Retain both through the shared session opener and restore snapshot metadata alongside #10971 plan approval metadata. #12258 history backfill uses the same launcher, without registering it as an active agent.
- [#13300](https://github.com/getpaseo/paseo/pull/13300) (`11e1bef78`) retains the live terminal worker when its socket refuses a connection, not named launch definitions, port leases, or forwarding (#4525/#9334). [#13204](https://github.com/getpaseo/paseo/pull/13204) (`15b913b0a`) paginates Codex models; [#13225](https://github.com/getpaseo/paseo/pull/13225) (`2d2a2a8fd`) imports per-profile Codex state. Neither supplies the crash diagnostics or remote provider re-login/expiry changes.
- The remaining tagged UI, provider, and host changes do not replace learned direct routes, directional grants, cross-host project placement, Back/Forward history, project details, shared workspace actions, clone destination editing, CLI labels/PR context, latest-turn Changes, stored-message search, sticky headers, project jumps, or wrapper opt-in. The prior overlap decisions and external plugin pins remain unchanged.

## v0.21.3 overlap audit

- #12973 (`cd1dd0e2c`) owns search result placement, deferred input and hydration. Keep the search state machine. #12258 still supplies the host-backed Messages tab and message landing; #12811 still adds project-name/path search and sidebar placement without navigating away.
- #13053 (`c684397fd`), #13165 (`6a58210fc`) and #13176 (`29bb54dfe`) move archive discovery and unarchive actions into Command Center, replacing the old desktop Archived sidebar group. Drop its #12811 overlap-measurement adapter. Keep sticky headings, the pending reveal, and the compact bottom inset.
- #8574 (`4a6bfb8fe`) supplies subdirectory-safe Changes actions and Git paths. Keep it for working-tree Changes; #10615 still supplies the per-agent-turn mode.
- #13058 (`3d06992f5`) owns optimistic steer identity, including slash commands and capability gating. #9332 still supplies device persistence, receipt-only handling of uncertain sends, and attachment retention. Render outbox-related message focus through #13166's turn disclosure (`e667e3d4d`).
- #13128 (`1b836105f`) suppresses finish alerts while a lead waits; #11106 still adds the recorded provider error to the alerts that are delivered. #13152 (`56dac11f9`) reopens closed tabs, not Back/Forward visit history (#10173) or shared host workspace actions (#10446).
- No equivalent tagged path was identified for the other listed backports: named launch/forwarding, learned routes, instruction grants, project linking/details, clone destination, CLI metadata, crash logging, Neon steering/waits/questions, plan feedback, wrapper opt-in, or remote provider login. Preserve tag auth/relay validation (#12990, #13069), and do not activate any host grants or providers.

## Previous stack validation at `11a0d587a` (Linux x86-64, Node 22.20.0)

Installed from the unchanged tag lockfile and ran the repository postinstall. All builds and tests used `paseo-resources job`. The server/CLI and audio dependency built; the matching Expo web export passed the per-file limit of 25,165,824 bytes. Packaged CLI reported `0.21.1` and exposed `launch` and named `script forward`. Config-managed preflight passed with the saved loopback listener. Production was not restarted.

- Full workspace typecheck, formatting and lint passed (0 lint warnings/errors).
- Shared usage guard: 24 tests; Claude/Codex usage and Antigravity provider: 183; packaged built-in startup: 1.
- Codex unexpected exit, instruction outbox, launch manager, receipts, child finish notifications: 132. Telemetry, bootstrap auth, authorization, instruction inbox and runtime: 56.
- Sidebar, Command Center and device outbox: 54. Extended UI/host model set including Settings, sticky headers, route history, clone, Changes, plan feedback and project links: 165. Some suites overlap; these are run counts. CLI commands/surface: 21. Installed native list retention patch test: 1 (not device QA).
- Seven isolated Chromium E2E cases passed: compact clone including a collision/retry; workspace jump; offscreen empty project; overlay when a dock cannot fit; compact Settings; desktop-to-compact linking; orphaned project unlink. Both link cases passed again after sharing one sidebar subscription. No live provider, native-device or Windows runtime smoke.
- Entry manifest hashes of the local artifacts (SHA-256 of sorted `sha256sum` records using paths relative to repo root): `packages/server/dist` = `ab459ea2f10f9d830af7dab6ca8690b928b71a7db231802154523944f1f5fd06`, `packages/cli/dist` = `4ba79456c787c41ab2c60e8f00ac0e7a6d7477f51ac6a1764aaee1db28131e76`, `packages/app/dist` = `f33db74acdca7cf05482e261d8e0797b9530789cd4440343cc6f8910f45360a2`.

## Previous auth build validation at `ab5286da` (Linux x86-64, Node 22.20.0)

Built the server, CLI and matching Expo web client from the unchanged v0.21.1 dependency lock. Typecheck, lint, formatting, web size check, packaged CLI version/login help and check-only config-managed loopback preflight passed. No service was restarted, no web client was deployed, and no real account was used.

202 focused tests passed: 137 server provider, parser, installation and projection tests; 5 manager/session authority tests; 3 client tests; 5 CLI tests; and 52 app snapshot/localization tests. Live and persisted snapshots were exercised for Claude, Codex and Antigravity.

The separate Chromium test opened Settings on an isolated host, tried an invalid synthetic code, retried, and verified success. [Rejected code](docs/qa-evidence/remote-provider-login/provider-login-error.png) · [Login succeeded](docs/qa-evidence/remote-provider-login/provider-login-success.png). Real OAuth, native devices and Windows were not exercised.

| Local artifact         | SHA-256 of sorted file-hash records (paths relative to the repository root) |
| ---------------------- | --------------------------------------------------------------------------- |
| `packages/server/dist` | `a330e099292522f7fbbfce061b76e3c5bf8842bc6d55b6bed8bce0ada0c02ef7`          |
| `packages/cli/dist`    | `263b383da70d633e93efc0e74856464ad54b8a7c92b61948a7867541fb4272fa`          |
| `packages/app/dist`    | `0d9e77d423d2d335ec2866d6bc11c9696d05aa93227e1464c145f85b53c7109f`          |

## v0.21.3 validation (Linux x86-64, Node 22.20.0)

- Frozen offline install from the tag lockfile; daemon, CLI, audio dependency and matching Expo web export built using `paseo-resources job`. The web export passed the per-file size limit. CLI reports `0.21.3`; the config-managed loopback preflight passed without touching systemd or production.
- Formatting, lint and monorepo typecheck passed. 756 focused Vitest tests passed (187 daemon, 167 app, 209 plugin SDK/ACP, 183 bundled providers, 10 CLI); packaged built-in plugin startup passed.
- 13 distinct Chromium scenarios passed against the exported web client and disposable daemons: compact Add Project cancel/create, Usage More menu, stored message landing, two offscreen sidebar jumps, Explorer overlay, compact Settings gating, synthetic Claude login/retry, five-tab keyboard rotation, latest-turn Changes across daemon restart, archived agent open, and archived workspace search/recovery. The latter archive fixtures use mock agents; the original real-OpenCode setup was unavailable locally. Windows/native-device behavior and real OAuth were not exercised.
- Representative UI: [Messages next to Archived](docs/qa-evidence/linux-v0.21.3/message-search-results.png) and [compact project reveal](docs/qa-evidence/linux-v0.21.3/compact-project-reveal.png).
- The previous hosted Windows auth fixture spawned extensionless POSIX scripts. The Windows fixture was not changed or verified in this Linux build. The sidebar source assertion now checks wrapper forwarding and the shared phone test helper reuses the open More menu.

| Local artifact         | SHA-256 of sorted file-hash records (relative paths)               |
| ---------------------- | ------------------------------------------------------------------ |
| `packages/server/dist` | `7d770b9dc15842489a40f8bb63510a6a7dc64086ead6c0a435b583693d919e46` |
| `packages/cli/dist`    | `05036e403e14338c30514207df0154bd74e14df38cc049974da08afa500fb598` |
| `packages/app/dist`    | `6d9d06fffad636f16a75cd9092fafee0a188eb65cf3dbf650ac7e061ecaeadf7` |

## v0.21.5 validation (Linux x86-64, Node 22.20.0)

- Offline install from the unchanged lockfile and repository postinstall. Built the daemon, CLI, built-in plugins, audio dependency and matching Expo web export with `paseo-resources job`. Exported files passed the 25,165,824-byte limit. The CLI reported `0.21.5`; the check-only replacement script passed with the configured loopback. No production service, plugin configuration or web deployment was changed.
- Formatting, lint (0 warnings/errors) and full workspace typecheck passed. 942 focused Vitest tests passed: 369 daemon, 165 app, 211 plugin SDK/ACP, 187 built-in provider and 10 CLI. The packaged built-in plugin startup check also passed. The first cold-import outbox test exceeded the local five-second default; its explicit fifteen-second budget changed no assertions, and the focused app rerun passed.
- 369 focused daemon checks covered guarded delivery, durable history backfill and search, provider login/expiry, Codex crash diagnostics, child failure notifications, instruction outbox, workspace launches, receipts, and Claude prompt snapshots/plan approvals. Seven Chromium scenarios passed against the export with mock providers and isolated daemons: stored message landing, latest-turn Changes across a disposable restart, synthetic Claude login with invalid-code retry, and four sidebar/project jump cases.
- Exact-export evidence: [stored message search](docs/qa-evidence/linux-v0.21.5/message-search-results.png), [compact project reveal](docs/qa-evidence/linux-v0.21.5/compact-project-reveal.png), [mock Claude login success](docs/qa-evidence/linux-v0.21.5/provider-login-success.png). No live OAuth, Windows, macOS or native-device smoke was run.

| Local artifact         | SHA-256 of sorted file-hash records (relative paths)               |
| ---------------------- | ------------------------------------------------------------------ |
| `packages/server/dist` | `993193be93e5c6ead6eb46e46475875d2e86095e9e69ac8198514eabc726fd04` |
| `packages/cli/dist`    | `f71c05c8736b975af5a8d741f49fbd18ad6e7bba74ef08d709a8e31ca94fe1f0` |
| `packages/app/dist`    | `48106287b7b70451154ffd16a154a4565099146b64c6b44e88152ac8c9d83f5d` |

## Local artifacts and verification

The local build root is `/home/michaelmwu/dev/paseo-personal-v0.21.5-f1f5b74d`. No compiled artifacts, plugin settings, saves, or service configuration were installed or published.

| Artifact directory, relative to the build root | SHA-256 of sorted file-hash records (paths relative to the build root) |
| ---------------------------------------------- | ---------------------------------------------------------------------- |
| `packages/server/dist`                         | `fd9a4fc3478f94c10c037057975a94203830418e5eefb893199ff212a00e3b5b`     |
| `packages/cli/dist`                            | `20a46bb1d1d0ff9e0fa1f552d6443825793077c30a2379a25867710e9f365d41`     |
| `packages/app/dist`                            | `8dcf0b4551a3b5c51492727273d43e7c2abaec7c3911ad26af8899ee1eb4e400`     |

The daemon entry point is `packages/server/dist/scripts/supervisor-entrypoint.js`, the CLI entry point is `packages/cli/dist/index.js`, and the matching web export entry point is `packages/app/dist/index.html`. The build is staged in this checkout alongside its frozen dependencies; the dist directories are not a standalone installer.

- Frozen offline `npm ci`, repository postinstall, server/CLI and audio builds, CLI version `0.21.5`, and matching Expo web export passed. No web file exceeded 25,165,824 bytes.
- The exact connected-host activity-summary E2E passed with a disposable protected local relay: separately granted receiver workspace allowed; another workspace, an instruction-only token, and the revoked grant denied. The test also covered pagination, minimization, pending permission and completed outcome, wrong-receiver protection, and offline/unknown status.
- Two additional relay E2Es passed: receiver policy override and Stop-held instruction behavior. Ten Chromium cases against the staged export passed: five transcript/acknowledgment cases, Queue vs. Send now, saved policy loading, the separate grant/revoke flow, and a sender without instruction support, and the Archived footer’s open, search, and unarchive flow.
- Typecheck and lint passed (0 warnings/errors), along with 53 daemon unit tests and 122 composer/Settings tests. The first E2E attempt hit an obsolete fixture directory property before assertions; the fixture now uses `workDir`, and the requested test passed on retry.
- [Integrated Settings evidence using mock hosts](docs/qa-evidence/host-activity-summary/linux-integrated-grant.png).
