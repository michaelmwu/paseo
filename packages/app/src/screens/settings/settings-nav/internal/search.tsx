import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  buildSettingsSearchIndex,
  getSettingsSearchTextIndex,
  type SettingsSearchGroup,
} from "@/screens/settings/settings-search-index";
import { createCoreRegistries, getKeyboardShortcutSearchText } from "@/core-actions";
import { SearchField } from "@/components/ui/search-field";
import { SETTINGS_CONTENT_TRANSLATION_KEYS } from "../../settings-search-source.generated";

import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import { getDisplayPlatform } from "@/keyboard";
import { isElectronRuntime } from "@/desktop/host";
import { isWeb } from "@/constants/platform";
import { useIsHostOffline } from "@/hosts/use-is-host-offline";
import type { HostProfile } from "@/types/host-connection";
import type { HostSectionSlug, SettingsSectionSlug } from "@/utils/host-routes";
import { AppearanceText as Text } from "@/appearance/text";
import {
  APP_PAGE_LABEL_KEYS,
  HOST_PAGE_LABEL_KEYS,
  CONNECTION_PAGE,
  useDaemonPages,
  useAppPages,
  PLUGINS_SHORTCUT,
} from "./pages";
import { AppPageRow, HostPageRow } from "./page-rows";
import { NavRow } from "./nav-row";
import { useOrderedHosts } from "./ordered-hosts";
const deviceSearchGroups: Partial<Record<SettingsSectionSlug, SettingsSearchGroup[]>> = {
  general: [
    { translationPrefixes: ["settings.general.language", "settings.general.setup"] },
    {
      id: "general.integrations",
      translationPrefixes: SETTINGS_CONTENT_TRANSLATION_KEYS.IntegrationsSection,
    },
  ],
  appearance: [{ translationPrefixes: SETTINGS_CONTENT_TRANSLATION_KEYS.AppearanceSection }],
  sidebar: [{ translationPrefixes: SETTINGS_CONTENT_TRANSLATION_KEYS.SidebarNavSection }],
  chat: [
    {
      id: "chat.sending",
      titleKey: "settings.general.sending",
      translationPrefixes: [
        "settings.general.sending",
        "settings.general.sendShortcut",
        "settings.general.defaultSend",
      ],
    },
    { id: "chat.display", translationPrefixes: SETTINGS_CONTENT_TRANSLATION_KEYS.ChatSection },
    { id: "chat.location", translationPrefixes: ["settings.layout.openInSidePane"] },
    { id: "chat.editor", translationPrefixes: SETTINGS_CONTENT_TRANSLATION_KEYS.EditorSection },
    { id: "chat.terminal", translationPrefixes: SETTINGS_CONTENT_TRANSLATION_KEYS.TerminalSection },
    { id: "chat.files", translationPrefixes: SETTINGS_CONTENT_TRANSLATION_KEYS.FilesSection },
    {
      id: "chat.browser",
      translationPrefixes: SETTINGS_CONTENT_TRANSLATION_KEYS.BrowserDataSection,
    },
  ],
  shortcuts: [
    {
      translationPrefixes: SETTINGS_CONTENT_TRANSLATION_KEYS.KeyboardShortcutsSection,
      getSearchText: (translate) =>
        getKeyboardShortcutSearchText(translate, getDisplayPlatform(), coreShortcutBindings),
    },
  ],
  notifications: [{ translationPrefixes: ["settings.notifications", "settings.permissions"] }],
  about: [{ translationPrefixes: ["settings.about", "settings.diagnostics"] }],
};

const hostSearchGroups: Record<HostSectionSlug, SettingsSearchGroup[]> = {
  connection: [
    {
      translationPrefixes: [
        "settings.host.connections",
        "settings.host.appearance",
        "settings.clientHosts",
      ],
    },
  ],
  providers: [{ translationPrefixes: ["settings.providers"] }],
  "agent-profiles": [
    { translationPrefixes: ["settings.host.agentProfiles"], resultMode: "sidebar-only" },
  ],
  tools: [
    {
      translationPrefixes: [
        "settings.host.tools",
        "settings.host.orchestration",
        "settings.host.skills",
      ],
    },
  ],
  projects: [{ translationPrefixes: ["settings.projects"] }],
  workspaces: [
    { translationPrefixes: ["settings.host.workspaces", "settings.metadataGeneration"] },
  ],
  voice: [{ translationPrefixes: ["settings.voice"] }],
  usage: [{ translationPrefixes: ["providerUsage"] }],
  "mcp-server": [{ translationPrefixes: ["mcpServer"], resultMode: "sidebar-only" }],
  terminals: [
    { id: "terminals.profiles", translationPrefixes: ["settings.host.terminalProfiles"] },
    {
      id: "terminals.agents",
      translationPrefixes: ["settings.host.terminalAgents"],
    },
  ],
  plugins: [{ translationPrefixes: ["settings.plugins"], resultMode: "sidebar-only" }],
  devices: [{ translationPrefixes: ["devices", "settings.host.instructions"] }],
  daemon: [
    {
      id: "daemon.status",
      translationPrefixes: ["settings.host.daemon.update", "settings.host.daemon.local"],
    },
    {
      id: "daemon.runtime",
      titleKey: "settings.host.daemon.runtimeTitle",
      translationPrefixes: [
        "settings.host.agents.resumeOnStartup.title",
        "settings.host.agents.resumeOnStartup.hint",
        "settings.host.agents.idleRuntimeCleanup.title",
        "settings.host.agents.idleRuntimeCleanup.hint",
      ],
    },
    {
      id: "daemon.danger",
      titleKey: "settings.host.daemon.dangerZone",
      translationPrefixes: [
        "settings.host.daemon.restart.title",
        "settings.host.daemon.restart.hint",
      ],
    },
  ],
};

const coreShortcutBindings = createCoreRegistries().keybindings.getBindings();

const index = buildSettingsSearchIndex([
  ...Object.entries(APP_PAGE_LABEL_KEYS).map(([key, labelKey]) => {
    const id = key as SettingsSectionSlug;
    return { id, labelKey, searchGroups: deviceSearchGroups[id] };
  }),
  ...Object.entries(HOST_PAGE_LABEL_KEYS).map(([key, labelKey]) => {
    const id = key as HostSectionSlug;
    return { id, labelKey, searchGroups: hostSearchGroups[id] };
  }),
]);
export function useSettingsMatches(query: string) {
  const { t, i18n } = useTranslation();
  const q = query.trim().toLocaleLowerCase();
  const appPages = useAppPages();
  if (!q) return [];
  const text = getSettingsSearchTextIndex(index, i18n.language, t);
  return index.filter((entry) => {
    if (
      !isElectronRuntime() &&
      ["chat.location", "chat.browser", "general.integrations"].includes(entry.id)
    )
      return false;
    if (!isWeb && entry.id === "chat.editor") return false;
    if (entry.section in APP_PAGE_LABEL_KEYS && !appPages.some((p) => p.id === entry.section))
      return false;
    return text.get(entry.id)?.includes(q);
  });
}
interface SearchProps {
  query: string;
  setQuery: (value: string) => void;
  onOpenAppPage: (id: SettingsSectionSlug) => void;
  onOpenHostPage: (id: string, page: HostSectionSlug) => void;
  onOpenPlugins: () => void;
}
type SectionSet = ReadonlySet<HostSectionSlug | SettingsSectionSlug>;
export function MatchingHost({
  host,
  sections,
  frame,
  onOpen,
}: {
  host: HostProfile;
  sections: SectionSet;
  frame: "rail" | "tile" | "detail";
  onOpen: SearchProps["onOpenHostPage"];
}) {
  const offline = useIsHostOffline(host.serverId);
  const pages = useDaemonPages(host.serverId);
  const visible = [CONNECTION_PAGE, ...(offline ? [] : pages)].filter((p) => sections.has(p.id));
  const select = useCallback(
    (id: HostSectionSlug) => onOpen(host.serverId, id),
    [host.serverId, onOpen],
  );
  if (!visible.length) return null;
  return (
    <>
      <Text style={styles.label}>{host.label}</Text>
      {visible.map((page) =>
        frame === "detail" ? (
          <HostLink key={page.id} page={page.id} onOpen={select} />
        ) : (
          <HostPageRow
            key={page.id}
            isOffline={offline}
            frame={frame}
            page={page}
            onOpen={select}
          />
        ),
      )}
    </>
  );
}
function HostLink({
  page,
  onOpen,
}: {
  page: HostSectionSlug;
  onOpen: (id: HostSectionSlug) => void;
}) {
  const { t } = useTranslation();
  const open = useCallback(() => onOpen(page), [onOpen, page]);
  return (
    <Button variant="ghost" onPress={open}>
      {t(HOST_PAGE_LABEL_KEYS[page])}
    </Button>
  );
}
export function SettingsSearch({ search, frame }: { search: SearchProps; frame: "rail" | "tile" }) {
  const { t } = useTranslation();
  const hosts = useOrderedHosts();
  const handleOpenAppPage = useCallback(
    (id: SettingsSectionSlug) => {
      search.setQuery("");
      search.onOpenAppPage(id);
    },
    [search],
  );
  const handleOpenHostPage = useCallback(
    (id: string, page: HostSectionSlug) => {
      search.setQuery("");
      search.onOpenHostPage(id, page);
    },
    [search],
  );
  const handleOpenPlugins = useCallback(() => {
    search.setQuery("");
    search.onOpenPlugins();
  }, [search]);
  const sections = new Set(useSettingsMatches(search.query).map((e) => e.section));
  const pages = useAppPages().filter((p) => sections.has(p.id));
  return (
    <>
      <View style={styles.field}>
        <SearchField
          value={search.query}
          onChangeText={search.setQuery}
          placeholder={t("common.placeholders.search")}
          accessibilityLabel={t("common.actions.search")}
          clearAccessibilityLabel={t("hostChooser.clearSearch")}
          testID="settings-search"
          clearTestID="settings-search-clear"
        />
      </View>
      {search.query.trim() ? (
        <>
          {pages.map((page) => (
            <AppPageRow key={page.id} page={page} frame={frame} onOpen={handleOpenAppPage} />
          ))}
          {hosts.map((host) => (
            <MatchingHost
              key={host.serverId}
              host={host}
              frame={frame}
              sections={sections}
              onOpen={handleOpenHostPage}
            />
          ))}
          {sections.has("plugins") ? (
            <NavRow
              label={t(PLUGINS_SHORTCUT.labelKey)}
              icon={PLUGINS_SHORTCUT.icon}
              frame={frame}
              onPress={handleOpenPlugins}
              testID={PLUGINS_SHORTCUT.testID}
            />
          ) : null}
          {!sections.size ? <Text style={styles.label}>{t("common.empty.noResults")}</Text> : null}
        </>
      ) : null}
    </>
  );
}
export type { SearchProps };
const styles = StyleSheet.create((theme) => ({
  field: { padding: theme.spacing[2] },
  label: { color: theme.colors.foreground, padding: theme.spacing[3], fontWeight: "600" },
}));
