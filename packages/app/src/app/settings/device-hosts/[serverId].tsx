import { Redirect, useLocalSearchParams } from "expo-router";
import { buildSettingsHostSectionRoute, buildSettingsSectionRoute } from "@/utils/host-routes";

export default function SettingsDeviceHostDetailRoute() {
  const params = useLocalSearchParams<{ serverId?: string }>();
  const serverId = typeof params.serverId === "string" ? params.serverId.trim() : "";
  return (
    <Redirect
      href={
        serverId
          ? buildSettingsHostSectionRoute(serverId, "overview")
          : buildSettingsSectionRoute("hosts")
      }
    />
  );
}
