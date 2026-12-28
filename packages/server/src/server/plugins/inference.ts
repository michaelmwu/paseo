import { createProviderEnv } from "../agent/provider-launch-config.js";
import { execFile } from "node:child_process";
import { homedir, tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import type { PaseoApi } from "@getpaseo/client";
import type { ZodType } from "zod";
import type { InferenceAttempt, InferenceResult, PluginInference } from "@getpaseo/plugin/server";

interface Candidate {
  provider: string;
  model: string;
}
type Run = (
  candidate: Candidate,
  instructions: string,
  input: string,
  timeout: number,
) => Promise<string>;

export function inferenceCommand({ provider, model }: Candidate, instructions: string) {
  // A read-only agent can still use tools. Only register runners with explicit isolation.
  if (provider === "claude")
    return {
      file: "claude",
      args: [
        "-p",
        "--safe-mode",
        "--strict-mcp-config",
        "--tools",
        "",
        "--no-session-persistence",
        "--output-format",
        "text",
        "--model",
        model,
        "--system-prompt",
        instructions,
      ],
    };
  if (provider === "pi")
    return {
      file: "pi",
      args: [
        "-p",
        "--no-tools",
        "--no-extensions",
        "--no-skills",
        "--no-context-files",
        "--no-prompt-templates",
        "--no-session",
        "--model",
        model,
        "--system-prompt",
        instructions,
      ],
    };
  return null;
}

class RunnerTimeout extends Error {}

const runCli: Run = (candidate, instructions, input, timeout) =>
  new Promise((resolve, reject) => {
    const command = inferenceCommand(candidate, instructions);
    if (!command) return reject(new Error("Unsupported runner"));
    const path = [
      process.env.PATH,
      join(homedir(), ".local", "bin"),
      "/opt/homebrew/bin",
      "/usr/local/bin",
    ]
      .filter(Boolean)
      .join(delimiter);
    const child = execFile(
      command.file,
      command.args,
      {
        cwd: tmpdir(),
        env: createProviderEnv({ overlays: [{ PATH: path }] }),
        timeout,
        killSignal: "SIGKILL",
        maxBuffer: 65536,
      },
      (error, stdout) => {
        if (error) reject(error.killed ? new RunnerTimeout() : new Error("Generation failed"));
        else resolve(stdout.trim());
      },
    );
    child.stdin?.on("error", () => {});
    child.stdin?.end(input);
  });

function validateRequest(instructions: string, input: string) {
  if (
    typeof instructions !== "string" ||
    typeof input !== "string" ||
    !input.trim() ||
    !instructions.trim() ||
    instructions.includes("\0") ||
    Buffer.byteLength(instructions) > 8192 ||
    Buffer.byteLength(input) > 32768
  )
    throw new Error("Invalid inference request");
}

async function withinDeadline<T>(work: Promise<T>, deadline: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new RunnerTimeout()), Math.max(0, deadline - Date.now()));
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function discover(
  paseo: PaseoApi,
  configured: readonly { provider: string; model?: string }[],
) {
  const cwd = tmpdir();
  const snapshot = await paseo.providers.snapshot({ cwd });
  const eligible = configured.filter(
    ({ model, provider }) => model && (provider === "claude" || provider === "pi"),
  );
  const first = eligible
    .map(({ provider }) => snapshot.entries.find((e) => e.provider === provider && e.enabled))
    .find((e) => e?.status === "loading" || e?.status === "ready");
  if (!eligible.length || (snapshot.entries.length && first?.status !== "loading")) return snapshot;
  // Discovery waits on every provider. Preserve usable candidates even if an unrelated one hangs.
  try {
    return await paseo.providers.waitForReady({ cwd, timeoutMs: 3000 });
  } catch {
    return paseo.providers.snapshot({ cwd }).catch(() => snapshot);
  }
}

async function validateOutput(schema: ZodType | undefined, text: string, deadline: number) {
  if (!text) throw new Error("Empty output");
  if (!schema) return text;
  return withinDeadline(schema.parseAsync(JSON.parse(text)), deadline);
}

let pending = 0;

export function pluginInference(paseo: PaseoApi, run: Run = runCli): PluginInference {
  interface Prompt {
    instructions: string;
    input: string;
  }
  function generate(request: Prompt & { schema?: undefined }): Promise<InferenceResult<string>>;
  function generate<T>(request: Prompt & { schema: ZodType<T> }): Promise<InferenceResult<T>>;
  async function generate({
    instructions,
    input,
    schema,
  }: Prompt & { schema?: ZodType }): Promise<InferenceResult<unknown>> {
    validateRequest(instructions, input);
    const attempts: InferenceAttempt[] = [];
    if (pending >= 2) return { ok: false, reason: "busy", attempts };
    pending++;
    try {
      const deadline = Date.now() + 20000;
      const { config } = await withinDeadline(paseo.config.get(), deadline);
      const configured = config.metadataGeneration.providers;
      if (!configured.length) return { ok: false, reason: "unconfigured", attempts };
      const { entries } = await withinDeadline(discover(paseo, configured), deadline);
      const seen = new Set<string>();
      for (const { provider, model } of configured) {
        // Never substitute a provider default or the active agent's model.
        if (!model || seen.has(JSON.stringify([provider, model]))) continue;
        seen.add(JSON.stringify([provider, model]));
        const candidate = { provider, model };
        if (!inferenceCommand(candidate, instructions)) {
          attempts.push({ ...candidate, reason: "unsupported" });
          continue;
        }
        if (
          !entries.some(
            (entry) =>
              entry.provider === provider &&
              entry.enabled &&
              entry.status === "ready" &&
              entry.models?.some((item) => item.id === model && item.isSelectable !== false),
          )
        ) {
          attempts.push({ ...candidate, reason: "unavailable" });
          continue;
        }
        const timeout = Math.min(10000, deadline - Date.now());
        if (timeout <= 0) break;
        let text: string;
        try {
          text = await run(candidate, instructions, input, timeout);
        } catch (error) {
          attempts.push({
            ...candidate,
            reason: error instanceof RunnerTimeout ? "timeout" : "failed",
          });
          continue;
        }
        try {
          const value = await validateOutput(schema, text, deadline);
          return { ok: true, ...candidate, value, attempts };
        } catch (error) {
          attempts.push({
            ...candidate,
            reason: error instanceof RunnerTimeout ? "timeout" : "invalid_output",
          });
        }
      }
      return { ok: false, reason: attempts.length ? "exhausted" : "unconfigured", attempts };
    } catch {
      return { ok: false, reason: "unavailable", attempts };
    } finally {
      pending--;
    }
  }
  return { generate };
}
