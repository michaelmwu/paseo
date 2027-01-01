import type { PaseoApi } from "@getpaseo/client";
import { expect, it, vi } from "vitest";
import { z } from "zod";
import { inferenceCommand, pluginInference } from "./inference.js";

const claude = { provider: "claude", model: "haiku" };
const pi = { provider: "pi", model: "demo/mini" };
const codex = { provider: "codex", model: "gpt-6.2-sol" };
function api(providers: { provider: string; model?: string }[]) {
  return {
    config: { get: async () => ({ config: { metadataGeneration: { providers } } }) },
    providers: {
      snapshot: async () => ({
        entries: [claude, pi, codex].map(({ provider, model }) => ({
          provider,
          status: "ready",
          enabled: true,
          models: [{ id: model }],
        })),
      }),
    },
  } as unknown as PaseoApi;
}
const request = { instructions: "Choose an item", input: "Test data" };
it("never uses unlisted models or native agent tools", async () => {
  const run = vi.fn(async () => "private");
  for (const list of [[], [codex], [{ provider: "pi" }], [{ ...claude, model: "missing" }]]) {
    expect((await pluginInference(api(list), run).generate(request)).ok).toBe(false);
  }
  expect(run).not.toHaveBeenCalled();
  expect(inferenceCommand(codex, "test")).toBeNull();
  expect(inferenceCommand(claude, "test")?.args.join(" ")).toContain(
    "--strict-mcp-config --tools  --no-session-persistence",
  );
  expect(inferenceCommand(pi, "test")?.args).toEqual(
    expect.arrayContaining(["--no-tools", "--no-extensions", "--no-session"]),
  );
});
it("validates structured output, skips duplicate choices and reports the winning model", async () => {
  const run = vi.fn().mockResolvedValueOnce('{"index":-1}').mockResolvedValueOnce('{"index":1}');
  const result = await pluginInference(api([claude, claude, pi]), run).generate({
    ...request,
    schema: z.object({ index: z.number().nonnegative() }),
  });
  expect(result).toEqual({
    ok: true,
    ...pi,
    value: { index: 1 },
    attempts: [{ ...claude, reason: "invalid_output" }],
  });
  expect(run).toHaveBeenCalledTimes(2);
});
it("keeps errors private during fallback and stops on first success", async () => {
  const run = vi
    .fn()
    .mockRejectedValueOnce(new Error("sensitive output"))
    .mockResolvedValue("done");
  expect(await pluginInference(api([pi, claude]), run).generate(request)).toEqual({
    ok: true,
    ...claude,
    value: "done",
    attempts: [{ ...pi, reason: "failed" }],
  });
  expect(await pluginInference(api([pi, claude]), run).generate(request)).toMatchObject({
    ok: true,
    ...pi,
    attempts: [],
  });
  expect(run).toHaveBeenCalledTimes(3);
});
it("declines oversized inputs before generation", async () => {
  const run = vi.fn();
  await expect(
    pluginInference(api([pi]), run).generate({ ...request, input: "x".repeat(32769) }),
  ).rejects.toThrow("Invalid inference request");
  expect(run).not.toHaveBeenCalled();
});

it("bounds shared work and releases slots after a failed generation", async () => {
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  const run = vi.fn(async () => {
    await waiting;
    throw new Error("private");
  });
  const inference = pluginInference(api([claude]), run);
  const first = inference.generate(request);
  const second = inference.generate(request);
  try {
    expect(await inference.generate(request)).toEqual({ ok: false, reason: "busy", attempts: [] });
  } finally {
    release();
    await Promise.all([first, second]);
  }
  expect(await inference.generate(request)).toEqual({
    ok: false,
    reason: "exhausted",
    attempts: [{ ...claude, reason: "failed" }],
  });
});

it("uses a ready model while unrelated providers are loading", async () => {
  const host = api([pi]);
  const snapshot = await host.providers.snapshot();
  snapshot.entries[0]!.status = "loading";
  vi.spyOn(host.providers, "snapshot").mockResolvedValue(snapshot);
  const wait = vi.fn();
  Object.assign(host.providers, { waitForReady: wait });
  expect(await pluginInference(host, async () => "done").generate(request)).toMatchObject({
    ok: true,
    ...pi,
  });
  expect(wait).not.toHaveBeenCalled();
});
it("releases capacity when setup or schema validation stalls", async () => {
  vi.useFakeTimers();
  try {
    const host = api([pi]);
    vi.spyOn(host.config, "get").mockImplementationOnce(() => new Promise(() => {}));
    const inference = pluginInference(host, async () => "1");
    const setup = inference.generate(request);
    const validation = inference.generate({
      ...request,
      schema: z.number().refine(() => new Promise<boolean>(() => {})),
    });
    await vi.advanceTimersByTimeAsync(20000);
    expect(await setup).toMatchObject({ ok: false, reason: "unavailable" });
    expect(await validation).toMatchObject({ ok: false, attempts: [{ ...pi, reason: "timeout" }] });
    expect(await inference.generate(request)).toMatchObject({ ok: true });
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
