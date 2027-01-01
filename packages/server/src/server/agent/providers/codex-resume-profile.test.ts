import { expect, it, vi } from "vitest";
import {
  requireProfileApplied,
  MissingCodexProfile,
  resumeWithProfile,
  withResumeProfile,
} from "./codex-resume-profile.js";

const missing = new Error("Could not load saved permission profile `test`");

it("requires an explicit selection and scopes it to one retry on the same agent", async () => {
  const resume = vi.fn().mockRejectedValue(missing);
  await expect(resumeWithProfile("agent", true, resume)).rejects.toBeInstanceOf(
    MissingCodexProfile,
  );
  await withResumeProfile("agent", ":read-only", async () => {
    await expect(resumeWithProfile("other", true, resume)).rejects.toBeInstanceOf(
      MissingCodexProfile,
    );
    await expect(resumeWithProfile("agent", true, resume)).rejects.toBeInstanceOf(
      MissingCodexProfile,
    );
    await expect(resumeWithProfile("agent", true, resume)).rejects.toBeInstanceOf(
      MissingCodexProfile,
    );
  });
  expect(resume.mock.calls).toEqual([[], [], [], [":read-only"], []]);
});

it("returns the resumed thread and leaves unrelated failures alone", async () => {
  const resume = vi.fn().mockRejectedValueOnce(missing).mockResolvedValueOnce("original");
  await expect(
    withResumeProfile("agent", ":workspace", () => resumeWithProfile("agent", true, resume)),
  ).resolves.toBe("original");
  expect(resume).toHaveBeenLastCalledWith(":workspace");
  const other = new Error("active writer");
  await expect(resumeWithProfile("agent", true, () => Promise.reject(other))).rejects.toBe(other);
});

it("keeps the message unsent when the Codex version cannot select profiles", async () => {
  const resume = vi.fn().mockRejectedValue(missing);
  await expect(
    withResumeProfile("agent", ":workspace", () => resumeWithProfile("agent", false, resume)),
  ).rejects.toMatchObject({
    deliveryOutcome: "not_submitted",
    message: expect.stringContaining("Update Codex"),
  });
  expect(resume).toHaveBeenCalledTimes(1);
});

it("rejects a profile that would be overridden by the configured sandbox", async () => {
  const resume = vi.fn().mockRejectedValue(missing);
  await expect(
    withResumeProfile("agent", ":read-only", () =>
      resumeWithProfile("agent", true, resume, "danger-full-access"),
    ),
  ).rejects.toMatchObject({
    deliveryOutcome: "not_submitted",
    message: expect.stringContaining("conflict"),
  });
  expect(resume).toHaveBeenCalledTimes(1);
});

it("blocks stale consent and reports the actual error from a failed override", async () => {
  await withResumeProfile("agent", ":read-only", async () => {
    expect(() => requireProfileApplied("agent")).toThrow("already resumed");
    const resume = vi
      .fn()
      .mockRejectedValueOnce(missing)
      .mockRejectedValueOnce(new Error("active writer"));
    await expect(resumeWithProfile("agent", true, resume)).rejects.toMatchObject({
      deliveryOutcome: "not_submitted",
      message: "active writer",
    });
  });
});

it("preserves recovery on a native sandbox conflict", async () => {
  const resume = vi.fn().mockRejectedValueOnce(missing);
  await expect(
    withResumeProfile("agent", ":workspace", () =>
      resumeWithProfile("agent", true, resume, undefined, "read-only"),
    ),
  ).rejects.toMatchObject({
    name: expect.any(String),
    message: expect.stringContaining("conflict"),
  });
  expect(resume).toHaveBeenCalledTimes(1);
});
