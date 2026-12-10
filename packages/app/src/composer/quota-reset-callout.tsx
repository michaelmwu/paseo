import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ScheduleSummary } from "@getpaseo/protocol/schedule/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useScheduleMutations } from "@/hooks/use-schedule-mutations";
import { useSchedules } from "@/hooks/use-schedules";
import { useHostFeature } from "@/runtime/host-features";
import { useSessionStore } from "@/stores/session-store";

interface QuotaResetCalloutProps {
  serverId: string;
  agentId: string;
  connected: boolean;
}

export function QuotaResetCallout(props: QuotaResetCalloutProps) {
  const { serverId, agentId } = props;
  const supported = useHostFeature(serverId, "quotaResetResume");
  const latest = useSessionStore((state) => {
    const session = state.sessions[serverId];
    if (session?.agents?.get(agentId)?.archivedAt) return undefined;
    return session?.agentStreamHead.get(agentId)?.at(-1);
  });

  if (
    !supported ||
    latest?.kind !== "assistant_message" ||
    !latest.messageId ||
    !latest.quotaResetAt
  ) {
    return null;
  }
  const resetsAt = Date.parse(latest.quotaResetAt);
  if (!Number.isFinite(resetsAt)) return null;
  return (
    <QuotaResetActions
      key={latest.messageId}
      {...props}
      messageId={latest.messageId}
      resetsAt={resetsAt}
    />
  );
}

function descriptionKey(schedule: ScheduleSummary | undefined, hasError: boolean) {
  if (hasError) return "composer.quotaReset.error";
  if (schedule?.status === "paused") return "composer.quotaReset.paused";
  if (schedule) return "composer.quotaReset.scheduled";
  return "composer.quotaReset.available";
}

function QuotaResetActions({
  serverId,
  agentId,
  connected,
  messageId,
  resetsAt,
}: QuotaResetCalloutProps & { messageId: string; resetsAt: number }) {
  const { t, i18n } = useTranslation();
  const { loadState, hostWarnings, isError, refetch } = useSchedules();
  const hostWarning = hostWarnings.find((warning) => warning.serverId === serverId);
  const loadFailed = isError || hostWarning?.reason === "request-failed";
  const loaded = loadState.status === "loaded" && !hostWarning;
  const { createSchedule, deleteSchedule, isCreating, isDeleting } = useScheduleMutations({
    serverId,
  });
  const [actionFailed, setActionFailed] = useState(false);
  const schedule =
    loadState.status === "loaded"
      ? loadState.data.find(
          (item) =>
            item.serverId === serverId &&
            item.target.type === "agent" &&
            item.target.agentId === agentId &&
            item.quotaReset?.messageId === messageId,
        )
      : undefined;
  const onPress = useCallback(() => {
    setActionFailed(false);
    if (loadFailed) {
      refetch();
      return;
    }
    const operation = schedule
      ? deleteSchedule(schedule.id)
      : createSchedule({
          target: { type: "agent", agentId },
          quotaResetMessageId: messageId,
          prompt: "Continue the previous task from where you left off.",
          cadence: { type: "cron", expression: "0 0 * * *" },
          runOnCreate: false,
          // A host without this feature must never dispatch a normal schedule for this request.
          expiresAt: new Date(0).toISOString(),
          maxRuns: 1,
        });
    void operation.catch(() => setActionFailed(true));
  }, [agentId, createSchedule, deleteSchedule, loadFailed, messageId, refetch, schedule]);

  if (schedule?.status === "completed" || (!schedule && resetsAt <= Date.now())) return null;
  const time = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(schedule?.quotaReset ? Date.parse(schedule.quotaReset.runAt) : resetsAt);
  const error = actionFailed || loadFailed;
  const action = schedule ? "common.actions.cancel" : "composer.quotaReset.action";
  return (
    <Alert
      variant={error ? "error" : "info"}
      size="sm"
      description={t(descriptionKey(schedule, error), { time })}
    >
      <Button
        variant="secondary"
        size="sm"
        onPress={onPress}
        disabled={!connected || (!loadFailed && !loaded) || isCreating || isDeleting}
        testID="composer-quota-reset"
      >
        {t(loadFailed ? "common.actions.retry" : action)}
      </Button>
    </Alert>
  );
}
