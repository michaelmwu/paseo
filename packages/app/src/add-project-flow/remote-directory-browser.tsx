import { useCallback, useMemo, useState } from "react";
import { Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import Folder from "lucide-react-native/icons/folder";
import { Button } from "@/components/ui/button";
import { useFetchQuery } from "@/data/query";
import { useHostRuntimeClient, useHostRuntimeIsConnected } from "@/runtime/host-runtime";
import { joinDirectoryPath, parentDirectory } from "./options";
import { ResultList, type ResultListNotice } from "./result-list";

export function RemoteDirectoryBrowser({
  hostId,
  initialDirectory,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  hostId: string;
  initialDirectory: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: (directory: string) => void;
}) {
  const [directory, setDirectory] = useState(initialDirectory);
  const client = useHostRuntimeClient(hostId);
  const connected = useHostRuntimeIsConnected(hostId);
  const listing = useFetchQuery({
    queryKey: ["add-project-folder-listing", hostId, directory],
    enabled: Boolean(client && connected),
    dataShape: "value",
    staleTimeMs: 0,
    retry: false,
    queryFn: async () => {
      if (!client) throw new Error("Host is unavailable");
      const result = await client.listDirectory(directory, ".");
      return result.entries
        .filter((entry) => entry.kind === "directory")
        .map((entry) => entry.name)
        .sort((left, right) => left.localeCompare(right));
    },
  });

  const ready = Boolean(client && connected && listing.isSuccess);
  const rows = useMemo(
    () =>
      ready
        ? (listing.data ?? []).map((name) => ({
            id: name,
            title: name,
            subtitle: null,
            icon: Folder,
            testID: `add-project-browse-folder-${encodeURIComponent(name)}`,
          }))
        : [],
    [listing.data, ready],
  );
  let notice: ResultListNotice;
  if (!connected) notice = { kind: "error", text: "Host is offline" };
  else if (listing.isError) notice = { kind: "error", text: "Unable to list this folder" };
  else if (!ready) notice = { kind: "pending", text: "Loading folders..." };
  else notice = { kind: "empty", text: "No subfolders" };

  const parent = parentDirectory(directory);
  const goHome = useCallback(() => setDirectory("~"), []);
  const goUp = useCallback(() => {
    if (parent) setDirectory(parent);
  }, [parent]);
  const enterFolder = useCallback(
    (index: number) => {
      const row = rows[index];
      if (row) setDirectory(joinDirectoryPath(directory, row.id));
    },
    [directory, rows],
  );
  const confirm = useCallback(() => {
    if (ready) onConfirm(directory);
  }, [directory, onConfirm, ready]);
  return (
    <View style={styles.body} testID="add-project-directory-browser">
      <View style={styles.pathRow}>
        <Button variant="secondary" onPress={goHome} disabled={directory === "~"}>
          Home
        </Button>
        <Button variant="secondary" leftIcon={ArrowUp} onPress={goUp} disabled={!parent}>
          Up
        </Button>
        <Text style={styles.path} numberOfLines={2} testID="add-project-browse-path">
          {directory}
        </Text>
      </View>
      <ResultList
        rows={rows}
        activeIndex={-1}
        selectOnFocus={false}
        notice={notice}
        onSelect={enterFolder}
        testID="add-project-browse-folders"
      />
      <View style={styles.actions}>
        <Button variant="secondary" onPress={onCancel}>
          Back
        </Button>
        <Button
          variant="default"
          disabled={!ready}
          onPress={confirm}
          testID="add-project-browse-confirm"
        >
          {confirmLabel}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  body: {
    flex: 1,
    minHeight: 0,
    gap: theme.spacing[3],
  },
  pathRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  path: {
    flex: 1,
    color: theme.colors.foreground,
    fontSize: theme.fontSize.sm,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: theme.spacing[2],
  },
}));
