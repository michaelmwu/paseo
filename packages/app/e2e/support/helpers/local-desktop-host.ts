import type { Page } from "@playwright/test";
import type { OpenDesktopTargetInput } from "@/workspace/desktop-open-targets";

interface FileManagerFixture {
  id: string;
  label: string;
  onOpen: (input: OpenDesktopTargetInput) => void;
}

// Poses as the desktop app running the e2e daemon as its own managed daemon, so
// `useIsLocalDaemon` reports the host as this machine. `directory` is where the
// desktop bridge claims dropped files live on disk.
export async function installLocalDesktopHost(
  page: Page,
  directory: string,
  // `fileManager` adds the editor bridge: a file manager of that name, and the default-app opener.
  // `launchFolder` is the folder the desktop app was launched with.
  {
    fileManager = null,
    launchFolder = null,
    serverId = process.env.E2E_SERVER_ID,
  }: {
    fileManager?: string | FileManagerFixture | null;
    launchFolder?: string | null;
    serverId?: string;
  } = {},
): Promise<void> {
  if (!serverId) {
    throw new Error("E2E_SERVER_ID is not set");
  }
  const fileManagerTarget =
    typeof fileManager === "string" ? { id: "file-manager", label: fileManager } : fileManager;
  const onOpen = typeof fileManager === "object" ? fileManager?.onOpen : undefined;
  if (onOpen) await page.exposeFunction("openTestFileManagerTarget", onOpen);
  await page.addInitScript(
    (localHost: {
      serverId: string;
      directory: string;
      target: { id: string; label: string } | null;
      trackOpen: boolean;
      launchFolder: string | null;
    }) => {
      const { target } = localHost;
      const editor = target
        ? {
            listTargets: async () => [
              {
                id: target.id,
                label: target.label,
                kind: "file-manager",
                icon: { kind: "symbol", name: "folder" },
              },
            ],
            openTarget: async (input: OpenDesktopTargetInput) => {
              if (!localHost.trackOpen) return;
              await (
                window as typeof window & {
                  openTestFileManagerTarget(input: OpenDesktopTargetInput): Promise<void>;
                }
              ).openTestFileManagerTarget(input);
            },
            openDefaultApp: async () => undefined,
          }
        : undefined;
      (window as unknown as { paseoDesktop: unknown }).paseoDesktop = {
        platform: "linux",
        editor,
        invoke: async (command: string) => {
          if (command === "desktop_daemon_status" || command === "start_desktop_daemon") {
            return {
              serverId: localHost.serverId,
              status: "running",
              listen: null,
              hostname: null,
              pid: null,
              home: "",
              version: null,
              desktopManaged: true,
              error: null,
            };
          }
          return null;
        },
        getPendingOpenProject: async () => localHost.launchFolder,
        events: { on: async () => () => undefined },
        webUtils: { getPathForFile: (file: File) => `${localHost.directory}/${file.name}` },
      };
    },
    {
      serverId,
      directory,
      target: fileManagerTarget && { id: fileManagerTarget.id, label: fileManagerTarget.label },
      trackOpen: Boolean(onOpen),
      launchFolder,
    },
  );
}
