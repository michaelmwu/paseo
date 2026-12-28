import AsyncStorage from "@react-native-async-storage/async-storage";
import { hasDeliveryLocks, withDeliveryLock } from "./lock";
import { create } from "zustand";
import { z } from "zod";
import { AgentAttachmentSchema } from "@getpaseo/protocol/messages";
import type { AttachmentMetadata } from "@/attachments/types";
import { AttachmentMetadataSchema } from "@/stores/draft-store/state";

const STORAGE_KEY = "paseo-message-outbox-v1";
export const ITEM_PREFIX = "paseo-message-outbox-item-v1:";
const recoveryKey = (id: string) => "paseo-profile-recovery:" + encodeURIComponent(id);
const ownedSending = new Set<string>();
const itemKey = (id: string) => `${ITEM_PREFIX}${encodeURIComponent(id)}`;

const OutboxItemSchema = z.strictObject({
  id: z.string(),
  serverId: z.string(),
  agentId: z.string(),
  text: z.string(),
  sendBehavior: z.enum(["queue", "interrupt", "steer"]).optional(),
  activeTurnBehavior: z.enum(["interrupt", "steer"]).optional(),
  activeTurnId: z.string().optional(),
  images: z.array(AttachmentMetadataSchema),
  attachments: z.array(AgentAttachmentSchema),
  status: z.enum(["pending", "sending", "needs_review", "failed", "in_flight", "checking"]),
  wireImages: z.array(z.object({ data: z.string(), mimeType: z.string() })).optional(),
  wireAttachments: z.array(AgentAttachmentSchema).optional(),
  queuedOnHost: z.boolean().optional(),
  statusChecks: z.number().optional(),
  createdAt: z.number(),
  error: z.string().optional(),
  recovery: z.literal("choose_codex_permissions").optional(),
});
const StoredOutboxSchema = z.strictObject({
  version: z.literal(1),
  items: z.array(OutboxItemSchema),
});
export type OutboxItem = z.infer<typeof OutboxItemSchema>;

interface OutboxState {
  items: OutboxItem[];
  hydrated: boolean;
}

export const useOutboxStore = create<OutboxState>(() => ({ items: [], hydrated: false }));
let hydration: Promise<void> | null = null;
let mutation: Promise<unknown> = Promise.resolve();

export function awaitingDeliveryLock(item: OutboxItem) {
  return item.status === "checking" && !ownedSending.has(item.id);
}

async function readItems(): Promise<OutboxItem[]> {
  const allKeys = await AsyncStorage.getAllKeys();
  const keys = allKeys.filter((key) => key.startsWith(ITEM_PREFIX));
  const entries = await AsyncStorage.multiGet(keys);
  return entries
    .flatMap(([, raw]) => {
      if (!raw) return [];
      const item = OutboxItemSchema.parse(JSON.parse(raw));
      if (allKeys.includes(recoveryKey(item.id))) item.recovery = "choose_codex_permissions";
      if ((item.status === "sending" || item.status === "checking") && !ownedSending.has(item.id))
        // A peer may still own the request. Wait for its lock and reread before deciding.
        item.status = hasDeliveryLocks() ? "checking" : "needs_review";
      return [item];
    })
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}

export function hydrateOutbox(): Promise<void> {
  hydration ??= (async () => {
    const legacy = await AsyncStorage.getItem(STORAGE_KEY);
    if (legacy) {
      const parsed = StoredOutboxSchema.parse(JSON.parse(legacy));
      for (const item of parsed.items) {
        if ((await AsyncStorage.getItem(itemKey(item.id))) === null) {
          await AsyncStorage.setItem(itemKey(item.id), JSON.stringify(item));
        }
      }
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
    useOutboxStore.setState({ items: await readItems(), hydrated: true });
  })().catch((error) => {
    hydration = null;
    throw error;
  });
  return hydration;
}

function mutateItem(operation: () => Promise<void>): Promise<void> {
  const next = mutation
    .catch(() => undefined)
    .then(async () => {
      await hydrateOutbox();
      await operation();
      const previous = new Map(useOutboxStore.getState().items.map((item) => [item.id, item]));
      const items = (await readItems()).map((item) => {
        const old = previous.get(item.id);
        return old && JSON.stringify(old) === JSON.stringify(item) ? old : item;
      });
      useOutboxStore.setState({ items });
      return undefined;
    });
  mutation = next;
  return next;
}

export function refreshOutbox(): Promise<void> {
  return mutateItem(async () => {});
}

export function enqueueOutboxItem(item: OutboxItem): Promise<void> {
  // Separate keys prevent one window's cached array from replacing another window's messages.
  return mutateItem(() => AsyncStorage.setItem(itemKey(item.id), JSON.stringify(item)));
}

export function updateOutboxItem(
  id: string,
  update: (item: OutboxItem) => OutboxItem,
): Promise<void> {
  return mutateItem(async () => {
    const raw = await AsyncStorage.getItem(itemKey(id));
    if (!raw) return;
    const current = OutboxItemSchema.parse(JSON.parse(raw));
    const marker = recoveryKey(id);
    if (await AsyncStorage.getItem(marker)) current.recovery = "choose_codex_permissions";
    const { recovery, ...item } = update(current);
    // Older app versions parse each v1 row strictly. Keep the optional action separate.
    if (recovery) await AsyncStorage.setItem(marker, recovery);
    else if (current.recovery) await AsyncStorage.removeItem(marker);
    if (item.status === "sending" || item.status === "checking") ownedSending.add(id);
    else ownedSending.delete(id);
    await AsyncStorage.setItem(itemKey(id), JSON.stringify(item));
  });
}

export function removeOutboxItem(id: string): Promise<void> {
  return mutateItem(async () => {
    await AsyncStorage.removeItem(itemKey(id));
    await AsyncStorage.removeItem(recoveryKey(id));
    ownedSending.delete(id);
  });
}

export async function discardOutboxItem(id: string): Promise<void> {
  const item = useOutboxStore.getState().items.find((row) => row.id === id);
  if (!item) return;
  await withDeliveryLock(item, () =>
    mutateItem(async () => {
      const raw = await AsyncStorage.getItem(itemKey(id));
      if (!raw || ownedSending.has(id)) return;
      await AsyncStorage.removeItem(itemKey(id));
      await AsyncStorage.removeItem(recoveryKey(id));
    }),
  );
}

export async function getOutboxImageIds(): Promise<ReadonlySet<string>> {
  await hydrateOutbox();
  // A peer window can persist new images after our one-time hydration.
  const persisted = await readItems();
  return new Set(
    [...persisted, ...useOutboxStore.getState().items].flatMap((item) =>
      item.images.map((image) => image.id),
    ),
  );
}

export function createPendingOutboxItem({
  sendNow,
  ...input
}: {
  id: string;
  serverId: string;
  agentId: string;
  text: string;
  sendNow?: true;
  sendBehavior?: "queue" | "interrupt" | "steer";
  activeTurnBehavior?: "interrupt" | "steer";
  activeTurnId?: string;
  images: AttachmentMetadata[];
  attachments: OutboxItem["attachments"];
}): OutboxItem {
  return {
    ...input,
    ...(sendNow && input.sendBehavior === "queue"
      ? { sendBehavior: "interrupt", activeTurnBehavior: "interrupt" }
      : {}),
    status: "pending",
    createdAt: Date.now(),
  };
}
