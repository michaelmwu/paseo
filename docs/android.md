# Android

## App variants and EAS profiles

`APP_VARIANT` and `PASEO_ANDROID_NIGHTLY` drive variants in `packages/app/app.config.js`:

| Variant       | App name      | Package ID         | Firebase config secret         |
| ------------- | ------------- | ------------------ | ------------------------------ |
| `508`         | Paseo 508     | `dev.co508.paseo`  | `GOOGLE_SERVICES_FILE_508`     |
| `production`  | Paseo         | `sh.paseo`         | `GOOGLE_SERVICES_FILE_PROD`    |
| `development` | Paseo Debug   | `sh.paseo.debug`   | `GOOGLE_SERVICES_FILE_DEBUG`   |
| `nightly`     | Paseo Nightly | `sh.paseo.nightly` | `GOOGLE_SERVICES_FILE_NIGHTLY` |

EAS profiles in `packages/app/eas.json`: `play-508`, `development`, `production`, `production-apk`, `nightly-apk`, and `nightly-ios`.

## 508 Android preview

This fork uses a separate package, app storage and `paseo508://` link scheme.
Pair a host inside the preview. Existing `paseo://` links still open the upstream app.
Local previews omit the upstream Expo project and can run without push credentials.

From a clean checkout with the Android toolchain below, run these commands with
an ARM64 emulator as the only connected device. Use a dedicated checkout because
Expo regenerates the native project with `--clean`.

```sh
npm ci
npm run build:app-deps
cd packages/app
export APP_VARIANT=508 NODE_ENV=production
npx expo prebuild --platform android --clean --no-install
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a --max-workers=3
adb install -r app/build/outputs/apk/release/app-release.apk
adb shell am start -n dev.co508.paseo/.MainActivity
```

The generated project uses a debug key for this local APK. Use an emulator or a spare device.
Switching to Play signing requires uninstalling the local APK, which clears its app data.
For a resume check, open a chat on a test host, send the app to the background for
75 seconds, add a message from another client, and return. Time the reconnect and
message update separately. Check that the added message appears exactly once.

The Android 15 emulator run on 0.22.3 shows the [separate app identity](android-508/identity.png)
and the [chat after returning](android-508/resumed.png). This fixture uses an isolated
daemon and a fake agent over a direct ADB connection. Test cellular handoff and relay
recovery separately on a physical phone.

### Cached workspace navigation

Paseo 508 can keep three recent workspace screens mounted while the process
is alive. After process death the app uses the saved host directory and local
layout to open a known chat while the host reconnects. A sidebar tap during
directory restore can start navigation. Once the directory is available,
missing workspaces are rejected.

The 508 replica cache has a 96 MiB payload budget. Under pressure it drops
disposable sync data, then chat histories with their cursors, before evicting
whole hosts. A saved workspace can therefore open without its transcript.
New messages and uncached history still require a connection.

To test, visit two chats in different workspaces, disconnect the test host,
force-stop the app, reopen it and select the other workspace in the sidebar.
Check the workspace name and saved messages. Add a message from a second
client and restore connectivity. Verify the new message appears once without
switching workspaces again.

### Reliability checks

Use the [loopback lab](mobile-testing.md#reproducing-unreliable-android-connections)
to separate time to replace a silent socket from time to load the chat.
The 508 app verifies foreground network changes, including same-type VPN events.
Online hosts retain their socket while offline hosts retry their routes.
A silent socket gets two 1.5 second foreground checks. A pending send starts
a liveness check after 3 seconds.

Ordinary chat submissions are saved locally. A capable host can answer
a delivery query after 12 seconds without a receipt. Other sends retain
the normal 150 second timeout. A lost response can leave an item waiting
for review, particularly on hosts without the delivery-status RPC from
[getpaseo/paseo#9548](https://github.com/getpaseo/paseo/pull/9548).
Checking delivery never sends the message again. Review the conversation
before manually composing a replacement. Uninstalling deletes pending items.

### Android build workflow

Pushes to `android/508-delivery` build a preview when Actions is enabled.
After merging the workflow into the default branch on the fork, select
**Paseo 508 Android** in GitHub Actions. The default `preview-apk` option builds
a test-signed ARM64 APK, verifies its signature and app ID and retains it for
seven days. No Expo or Google Play account is required. Treat the generated
debug key as public. Use synthetic data in the preview.

For `play-bundle`, protect the `android-508-play` environment with a required
reviewer and restrict deployments to the default branch. Add the GitHub
environment variables `EXPO_OWNER_508` and `EAS_PROJECT_ID_508` plus the
environment secret `EXPO_TOKEN_508`. Configure the matching Expo project
and Android credentials interactively first. The workflow requests an AAB
from EAS and stops before submission. The workflow never has Play credentials.

### Internal testing

Create a dedicated Expo project with slug `paseo-508`. Configure `EXPO_OWNER_508`
and `EAS_PROJECT_ID_508` locally and in the 508 build environment. For push, provide
the matching Android Firebase config via `GOOGLE_SERVICES_FILE_508` and configure
FCM credentials for this project. Keep credential files out of Git.

From `packages/app`, use `APP_VARIANT=508 npx --no-install eas build --platform android --profile play-508` with
a dedicated upload key. Register `dev.co508.paseo` in the 508 Play Console, enable
Play App Signing and upload the first signed AAB manually to internal testing.
Review branding, license notices, privacy disclosures and tester access before rollout.
For later versions use `APP_VARIANT=508 eas submit --platform android --profile play-508 --id <build-id>`
with a configured Play service account. This profile creates an internal draft.
Use a higher version code for every upload.

## Version codes

`packages/app/native-release-version.js` is the single source of truth for native and F-Droid version-code math. Do not re-derive these numbers elsewhere.

- Base formula: `major * 1_000_000 + minor * 1_000 + patch` (ignores prerelease metadata on Android).
- iOS reserves 1,000 slots per version (`versionCode * 1_000 + slot`): beta `N` uses `N`, stable uses `999`. Minor `999` is reserved for iOS Nightly (`0.999.0`).
- Nightly builds (`X.Y.Z-nightly.YYYYMMDD.N`, `1 <= N <= 99`) use `YYYYMMDDNN` on both platforms.
- Do not re-enable EAS remote version counters or Android `autoIncrement`; F-Droid needs build numbers in the repo.

## Local toolchain and emulator loopback

Pin `android-sdk 21.0` in `.tool-versions`, not `latest`. The mise plugin's `latest` resolved to an ancient `1.0` bundle whose `sdkmanager` predates `emulator`.

The Android emulator does not share host loopback (`localhost` is the emulator itself). Point both Metro and the daemon at `10.0.2.2`, or use `adb reverse`:

```bash
REACT_NATIVE_PACKAGER_HOSTNAME=10.0.2.2 \
  EXPO_PUBLIC_LOCAL_DAEMON=10.0.2.2:$PASEO_SERVICE_DAEMON_PORT \
  npm run android
```

Alternative: run `adb reverse tcp:8081 tcp:8081` and `adb reverse tcp:$PASEO_SERVICE_DAEMON_PORT tcp:$PASEO_SERVICE_DAEMON_PORT`, then pass `localhost`. Remember `EXPO_PUBLIC_LOCAL_DAEMON` is inlined at Metro bundle time (`npx expo start -c` on change).

## Dogfood APKs and diagnostics

`npm run build:apk` writes `artifacts/paseo-dogfood-universal.apk`; `npm run build:apk:arm64` writes `artifacts/paseo-dogfood-arm64.apk`. Both enable `PASEO_WATCHDOG_BUILD=1` and the React profiling renderer while keeping package ID `sh.paseo`.

- Collect logs from Files → Downloads → **Paseo diagnostics** (eight rotating `.jsonl` files, ~5 MiB each). Reinstall can orphan older files.
- `android.frame.metrics` uses native `monoMs`; JS events use `jsMonoMs`. Convert using `workspace.switch.press` (`monoMs = jsMonoMs - clockJsMonoMs + clockMonoMs`).
- A heartbeat overdue by more than 500 ms (250 ms interval) logs a stall gap; it bounds unresponsive time rather than naming a blocked stack. `recorder.dropped` means the queue overflowed, so missing events do not prove inactivity.
- Set `PASEO_REACT_PROFILING=0` to disable React commit timings. System trace markers (`perfetto`) require `PASEO_PROFILE_BUILD=1` and do not write Downloads files.

## Native runtime traps

- **Scroll view (`modules/paseo-scroll`):** See [chat-timeline.md](chat-timeline.md) for the timeline corrections. Register the module before React Native core through its Expo config plugin because prebuilt `react-android` ignores Java patches inside `node_modules`.
- **View preallocation (`src/view-preallocation`):** Prevents [react-native#60018](https://github.com/facebook/react-native/issues/60018) by keeping plain `View`s out of the queue. Three things bypass it: view transitions (flag off), `useTraitHiddenOnAndroid`/`enableViewCulling` (both off), and toggling `display: "contents"` on a non-plain component. On React Native upgrades, break on `PreAllocateViewMountItem.execute` and verify `fabricComponentName` is never `RCTView`. Delete once upgraded past [react-native#60019](https://github.com/facebook/react-native/pull/60019).
- **React version lockstep:** Keep `react` and `react-dom` pinned to the exact React version embedded by `react-native-renderer` in the installed `react-native` release. A newer patch can build cleanly and crash on Android startup with `Incompatible React versions`.

## F-Droid source-only builds

`expo prebuild` edits `packages/app/package.json` in place under F-Droid mode, and `--clean` does not undo it. Always build in a disposable clone (`git clone --local --no-hardlinks`), and pass `PASEO_FDROID_BUILD=1` to **install, prebuild, and Gradle**:

```bash
BUILD_DIR="$(mktemp -d)" && git clone --local --no-hardlinks . "$BUILD_DIR" && cd "$BUILD_DIR"
PASEO_FDROID_BUILD=1 npm ci
npm run build:app-deps
cd packages/app
PASEO_FDROID_BUILD=1 APP_VARIANT=production npx expo prebuild --platform android --clean --non-interactive
cd android
PASEO_FDROID_BUILD=1 ./gradlew assembleRelease --no-daemon --max-workers=1 -Dorg.gradle.parallel=false
```

- Keep the Gradle run serial and daemon-free; parallel workers exhaust memory when compiling all Expo modules from source.
- Pass `-PreactNativeArchitectures=<abi>` (`armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`) for single-ABI builds. The version code becomes `baseVersionCode * 10 + abiSuffix` (`1..4`); F-Droid metadata uses four `VercodeOperation` blocks (`10 * %c + 1` through `4`).
- Keep excluded npm packages (camera, Firebase, dev-client) installed; the F-Droid profile strips only their Android native modules and config plugins.
- Keep `resourceClass: "large"` on EAS `production-apk`; default workers OOM-kill Hermes with exit code 137.

### F-Droid store metadata

F-Droid reads `fastlane/metadata/android/<locale>/` at the repo root (`en` becomes `en-US`). Google Play shares those screenshot symlinks; see [Store screenshots](release.md#store-screenshots).

`npm run fdroid:changelogs` (wired into the npm `version` lifecycle) writes four ABI-coded entries per stable release and aborts if `CHANGELOG.md` lacks the version heading. It must run before tagging because fdroidserver reads metadata from the tag commit. Beta releases are a no-op.

See [release.md](release.md) for EAS store submissions and [release.md#nightly](release.md#nightly) for Android Nightly.
