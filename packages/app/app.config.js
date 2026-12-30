// 508 fork: isolate Android identity, Expo configuration and license assets.
const fs = require("node:fs");
const path = require("node:path");
const pkg = require("./package.json");
const withAndroidAsyncStorageSize = require("./plugins/with-android-async-storage-size");
const withAndroidIgnoreBoldText = require("./plugins/with-android-ignore-bold-text");
const withAndroidOptionalCamera = require("./plugins/with-android-optional-camera");
const withAndroidProfileable = require("./plugins/with-android-profileable");
const withAndroidSplashWindowBackground = require("./plugins/with-android-splash-window-background");
const withAndroidTransparentNavigationBar = require("./plugins/with-android-transparent-navigation-bar");
const withFdroidAutolinking = require("./plugins/with-fdroid-autolinking");
const withPasteInput = require("./plugins/with-paste-input");
const withAndroidScroll = require("./modules/paseo-scroll/app.plugin");
const withAndroidDisplayMetrics = require("./modules/paseo-display-metrics/app.plugin");
const withAndroidSavedState = require("./modules/paseo-saved-state/app.plugin");
const { getAppConfigVersion } = require("./native-release-version");
const { shipsAndroidReactProfiling } = require("./react-profiling");

function readTrimmedEnv(key) {
  const value = process.env[key];
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function resolveSecretFile(params) {
  const fromEnv = readTrimmedEnv(params.envKey);
  if (fromEnv) {
    return fromEnv;
  }

  const fallbackAbsolutePath = path.resolve(__dirname, params.fallbackRelativePath);
  if (fs.existsSync(fallbackAbsolutePath)) {
    return params.fallbackRelativePath;
  }

  return undefined;
}

function resolveBuildProfile(isFdroidBuild) {
  if (isFdroidBuild) {
    return {
      androidPermissions: [
        "RECORD_AUDIO",
        "android.permission.RECORD_AUDIO",
        "android.permission.MODIFY_AUDIO_SETTINGS",
      ],
      cameraPlugins: [],
      fdroidPlugins: [withFdroidAutolinking],
      notificationPlugins: [],
    };
  }

  return {
    androidPermissions: [
      "RECORD_AUDIO",
      "android.permission.RECORD_AUDIO",
      "android.permission.MODIFY_AUDIO_SETTINGS",
      "CAMERA",
      "android.permission.CAMERA",
    ],
    cameraPlugins: [
      [
        "expo-camera",
        {
          cameraPermission:
            "Allow $(PRODUCT_NAME) to access your camera to take photos for your agents and to scan pairing QR codes.",
        },
      ],
    ],
    fdroidPlugins: [],
    notificationPlugins: [
      [
        "expo-notifications",
        {
          icon: "./assets/images/notification-icon.png",
          color: "#20744A",
        },
      ],
    ],
  };
}

function resolveVariant(appVariant, isAndroidNightly) {
  if (isAndroidNightly) {
    return {
      name: "Paseo Nightly",
      packageId: "sh.paseo.nightly",
      googleServicesFile: resolveSecretFile({
        envKey: "GOOGLE_SERVICES_FILE_NIGHTLY",
        fallbackRelativePath: "./.secrets/google-services.nightly.json",
      }),
      googleServiceInfoPlist: undefined,
    };
  }

  const variants = {
    508: {
      name: "Paseo 508",
      packageId: "dev.co508.paseo",
      googleServicesFile: readTrimmedEnv("GOOGLE_SERVICES_FILE_508"),
    },
    production: {
      name: "Paseo",
      packageId: "sh.paseo",
      googleServicesFile: resolveSecretFile({
        envKey: "GOOGLE_SERVICES_FILE_PROD",
        fallbackRelativePath: "./.secrets/google-services.prod.json",
      }),
      googleServiceInfoPlist: resolveSecretFile({
        envKey: "GOOGLE_SERVICE_INFO_PLIST_PROD",
        fallbackRelativePath: "./.secrets/GoogleService-Info.prod.plist",
      }),
    },
    development: {
      name: "Paseo Debug",
      packageId: "sh.paseo.debug",
      googleServicesFile: resolveSecretFile({
        envKey: "GOOGLE_SERVICES_FILE_DEBUG",
        fallbackRelativePath: "./.secrets/google-services.debug.json",
      }),
      googleServiceInfoPlist: resolveSecretFile({
        envKey: "GOOGLE_SERVICE_INFO_PLIST_DEBUG",
        fallbackRelativePath: "./.secrets/GoogleService-Info.debug.plist",
      }),
    },
  };

  return variants[appVariant] ?? variants.production;
}

function resolveIdentity(appVariant, isMobileNightly, isFdroidBuild) {
  if (appVariant !== "508") {
    return {
      slug: "voice-mobile",
      scheme: "paseo",
      owner: "getpaseo",
      eas: { projectId: "0e7f65ce-0367-46c8-a238-2b65963d235a" },
      plugins: [],
    };
  }
  if (isMobileNightly || isFdroidBuild) {
    throw new Error("The 508 Android build cannot use Nightly or F-Droid settings");
  }
  const projectId = readTrimmedEnv("EAS_PROJECT_ID_508");
  if (process.env.EAS_BUILD_PROFILE === "play-508" && !projectId) {
    throw new Error("Set EAS_PROJECT_ID_508 for the 508 Expo project before building for Play");
  }
  return {
    slug: "paseo-508",
    scheme: "paseo508",
    owner: readTrimmedEnv("EXPO_OWNER_508"),
    eas: projectId ? { projectId } : undefined,
    plugins: ["./plugins/with-508-license"],
  };
}

module.exports = ({ config } = {}) => {
  const appVariant = process.env.APP_VARIANT ?? "production";
  const isFdroidBuild = process.env.PASEO_FDROID_BUILD === "1";
  const isWatchdogBuild = process.env.PASEO_WATCHDOG_BUILD === "1";
  const isProfileBuild = process.env.PASEO_PROFILE_BUILD === "1";
  const isIosNightly = process.env.PASEO_IOS_NIGHTLY === "1";
  const isAndroidNightly = process.env.PASEO_ANDROID_NIGHTLY === "1";
  const isMobileNightly = isIosNightly || isAndroidNightly;

  const identity = resolveIdentity(appVariant, isMobileNightly, isFdroidBuild);

  const nightlyVersionInput = isMobileNightly
    ? (readTrimmedEnv("PASEO_NIGHTLY_VERSION") ?? config?.version ?? pkg.version)
    : (config?.version ?? pkg.version);
  const nightlyCommit = readTrimmedEnv("PASEO_NIGHTLY_COMMIT");

  const buildProfile = resolveBuildProfile(isFdroidBuild);
  const variant = resolveVariant(appVariant, isAndroidNightly);
  const appConfigVersion = getAppConfigVersion(nightlyVersionInput, {
    iosNightly: isIosNightly,
    androidNightly: isAndroidNightly,
  });

  return {
    name: variant.name,
    slug: identity.slug,
    version: appConfigVersion.version,
    orientation: "default",
    icon: "./assets/images/icon.png",
    scheme: identity.scheme,
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    ios: {
      icon: "./assets/images/Paseo.icon",
      supportsTablet: true,
      infoPlist: {
        NSMicrophoneUsageDescription: "This app needs access to the microphone for voice commands.",
        ITSAppUsesNonExemptEncryption: false,
      },
      bundleIdentifier: variant.packageId,
      ...(variant.googleServiceInfoPlist
        ? { googleServicesFile: variant.googleServiceInfoPlist }
        : {}),
      ...(appConfigVersion.native?.iosBuildNumber
        ? { buildNumber: appConfigVersion.native.iosBuildNumber }
        : {}),
    },
    android: {
      adaptiveIcon: {
        backgroundColor: "#000000",
        foregroundImage: "./assets/images/android-icon-foreground.png",
        monochromeImage: "./assets/images/android-icon-monochrome.png",
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      softwareKeyboardLayoutMode: "resize",
      // Allow HTTP connections for local network hosts (required for release builds)
      usesCleartextTraffic: true,
      permissions: buildProfile.androidPermissions,
      package: variant.packageId,
      ...(appConfigVersion.native?.androidVersionCode != null
        ? { versionCode: appConfigVersion.native.androidVersionCode }
        : {}),
      ...(variant.googleServicesFile ? { googleServicesFile: variant.googleServicesFile } : {}),
    },
    web: {
      output: "single",
      favicon: "./assets/images/favicon.png",
    },
    autolinking: {
      searchPaths: ["../../node_modules", "./node_modules"],
    },
    plugins: [
      "./modules/paseo-hardware-keyboard/app.plugin",
      "expo-router",
      withPasteInput,
      withAndroidScroll,
      withAndroidDisplayMetrics,
      withAndroidSavedState,
      withAndroidIgnoreBoldText,
      [withAndroidAsyncStorageSize, 64],
      ...buildProfile.cameraPlugins,
      withAndroidOptionalCamera,
      [
        "expo-splash-screen",
        {
          image: "./assets/images/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#ffffff",
          dark: {
            backgroundColor: "#000000",
          },
        },
      ],
      withAndroidSplashWindowBackground,
      withAndroidTransparentNavigationBar,
      ...buildProfile.notificationPlugins,
      "expo-audio",
      [
        "expo-gradle-jvmargs",
        {
          xmx: "4096m",
          maxMetaspace: "1024m",
        },
      ],
      [
        "expo-build-properties",
        {
          ios: { enableSceneSupport: true },
          android: {
            minSdkVersion: 29,
            kotlinVersion: "2.1.20",
            enableMinifyInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
            // Allow HTTP connections for local network hosts in release builds
            usesCleartextTraffic: true,
          },
        },
      ],
      ...buildProfile.fdroidPlugins,
      ...identity.plugins,
      ...(isProfileBuild || isWatchdogBuild ? [withAndroidProfileable] : []),
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
      autolinkingModuleResolution: true,
    },
    extra: {
      fdroidBuild: isFdroidBuild,
      profileBuild: isProfileBuild,
      watchdogBuild: isWatchdogBuild,
      androidReactProfiling: shipsAndroidReactProfiling(process.env),
      ...(appConfigVersion.nightlyVersion
        ? { nightlyVersion: appConfigVersion.nightlyVersion }
        : {}),
      ...(nightlyCommit ? { nightlyCommit } : {}),
      diagnosticRevision: process.env.PASEO_DIAGNOSTIC_REVISION,
      diagnosticBuildTime: process.env.PASEO_DIAGNOSTIC_BUILD_TIME,
      router: {},
      eas: identity.eas,
    },
    owner: identity.owner,
  };
};
