import { parseHostPort } from "@getpaseo/protocol/daemon-endpoints";
import type {
  WorkspaceLaunchEndpointPayload,
  WorkspaceScriptPayload,
} from "@getpaseo/protocol/messages";
import type { ActiveConnection } from "@/runtime/host-runtime";

export interface WorkspaceScriptLinkTarget {
  label: string;
  url: string;
  /** Host-local URL for Electron's browser proxy when the direct route was learned. */
  proxiedUrl?: string;
}

function isLoopbackHost(host: string): boolean {
  const normalizedHost = host.trim().toLowerCase();
  return (
    normalizedHost === "localhost" || normalizedHost === "127.0.0.1" || normalizedHost === "::1"
  );
}

export function stripUrlProtocol(url: string): string {
  return url.replace(/^https?:\/\//, "");
}

function buildLocalServiceUrl(
  activeConnection: ActiveConnection | null,
  port: number | null,
): string | null {
  if (port === null) return null;
  if (activeConnection?.type !== "directTcp") {
    return `http://localhost:${port}`;
  }
  try {
    const { host, isIpv6 } = parseHostPort(activeConnection.endpoint);
    let base = host;
    if (isLoopbackHost(host)) {
      base = "localhost";
    } else if (isIpv6) {
      base = `[${host}]`;
    }
    return `http://${base}:${port}`;
  } catch {
    return `http://localhost:${port}`;
  }
}

export function resolveWorkspaceScriptLink(input: {
  script: WorkspaceScriptPayload;
  activeConnection: ActiveConnection | null;
}): WorkspaceScriptLinkTarget | null {
  const { script, activeConnection } = input;
  if (script.type !== "service" || script.lifecycle !== "running") {
    return null;
  }

  const url = buildLocalServiceUrl(activeConnection, script.port);
  if (!url) return null;
  const proxiedUrl =
    activeConnection?.type === "directTcp" &&
    activeConnection.learnedFromConnectionId &&
    script.port !== null
      ? `http://localhost:${script.port}`
      : null;
  return {
    label: stripUrlProtocol(url),
    url,
    ...(proxiedUrl ? { proxiedUrl } : {}),
  };
}

export type WorkspaceScriptLinkKind = "direct" | "paseo" | "public";
export interface WorkspaceLaunchLinkTarget extends WorkspaceScriptLinkTarget {
  kind: WorkspaceScriptLinkKind;
}

export function resolveWorkspaceLaunchEndpointLink(input: {
  endpoint: WorkspaceLaunchEndpointPayload;
  activeConnection: ActiveConnection | null;
  inAppRemotePreview?: boolean;
}): { primary: WorkspaceLaunchLinkTarget | null; targets: WorkspaceLaunchLinkTarget[] } {
  const { endpoint, activeConnection, inAppRemotePreview } = input;
  if (endpoint.protocol === "tcp") return { primary: null, targets: [] };
  const requiresBrowser =
    activeConnection?.type === "relay" ||
    activeConnection?.type === "remoteSsh" ||
    activeConnection?.type === "routed";
  if (requiresBrowser && !inAppRemotePreview) return { primary: null, targets: [] };
  const url = inAppRemotePreview
    ? `http://localhost:${endpoint.port}`
    : buildLocalServiceUrl(activeConnection, endpoint.port);
  if (!url) return { primary: null, targets: [] };
  const target = { kind: "direct" as const, url, label: stripUrlProtocol(url) };
  return { primary: target, targets: [target] };
}
