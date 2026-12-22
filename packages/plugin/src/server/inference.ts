import type { ZodType } from "zod";

export interface InferenceAttempt {
  provider: string;
  model: string;
  reason: "unavailable" | "unsupported" | "timeout" | "failed" | "invalid_output";
}

export type InferenceResult<T> =
  | { ok: true; provider: string; model: string; value: T; attempts: InferenceAttempt[] }
  | {
      ok: false;
      reason: "unconfigured" | "unavailable" | "exhausted" | "busy";
      attempts: InferenceAttempt[];
    };

interface Prompt {
  instructions: string;
  input: string;
}

/** One bounded generation using only the host's explicit metadata model list. */
export interface PluginInference {
  generate(request: Prompt & { schema?: undefined }): Promise<InferenceResult<string>>;
  /** Describe the JSON format in instructions. The schema validates the reply locally. */
  generate<T>(request: Prompt & { schema: ZodType<T> }): Promise<InferenceResult<T>>;
}
