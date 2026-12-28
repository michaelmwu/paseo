import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { createInterface } from "node:readline/promises";
import {
  normalizeLifecycleCommands,
  PaseoConfigRawSchema,
} from "@getpaseo/protocol/paseo-config-schema";

// The reviewed revision is the complete exported tree, including dirty and untracked files.
// Never ask Git to enumerate it (filters, fsmonitor, local config). Pin parent directories
// by fd so replacing a directory with a symlink cannot redirect a later read.
function capture(root: string) {
  if (process.platform !== "linux" || !isAbsolute(root) || realpathSync(root) !== root) {
    throw new Error("Expected a canonical absolute Linux path");
  }
  const files = new Map<string, { data: Buffer; mode: number }>();
  const hash = createHash("sha256");
  let remaining = 32 * 1024 * 1024;
  let entries = 0;
  function visit(path: string, name: string, depth: number) {
    if (++entries > 4096 || depth > 32) throw new Error("Review limit exceeded");
    const entry = lstatSync(path);
    if (!entry.isDirectory() && !entry.isFile()) throw new Error("Unsupported review entry");
    const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const stat = fstatSync(fd);
      if (stat.dev !== entry.dev || stat.ino !== entry.ino) throw new Error("Entry replaced");
      if (stat.isDirectory()) {
        if (!name) hash.update(JSON.stringify([root, stat.dev, stat.ino]));
        const dir = "/proc/self/fd/" + fd;
        for (const child of readdirSync(dir).sort()) {
          if (child === ".git") continue;
          if (child.includes("\uFFFD")) throw new Error("Unsupported filename");
          visit(join(dir, child), join(name, child), depth + 1);
        }
        return;
      }
      if (!name || !stat.isFile() || stat.nlink !== 1 || stat.size > remaining) {
        throw new Error("Unsupported review entry");
      }
      remaining -= stat.size;
      const data = Buffer.alloc(stat.size);
      if (readSync(fd, data) !== data.length || readSync(fd, Buffer.alloc(1)) !== 0) {
        throw new Error("File changed during review");
      }
      const mode = stat.mode & 0o111 ? 0o700 : 0o600;
      hash.update(JSON.stringify([name, mode, data.length])).update(data);
      files.set(name, { data, mode });
    } finally {
      closeSync(fd);
    }
  }
  visit(root, "", 0);
  const config = files.get("paseo.json");
  const setup = config
    ? normalizeLifecycleCommands(
        PaseoConfigRawSchema.parse(JSON.parse(config.data.toString("utf8"))).worktree?.setup,
      )
    : [];
  return { files, setup, revision: hash.digest("hex") };
}

function setupCopy(snapshot: ReturnType<typeof capture>) {
  if (!snapshot.setup.length) throw new Error("No setup configured");
  const cwd = mkdtempSync(join(tmpdir(), "paseo-trusted-"));
  for (const [name, file] of snapshot.files) {
    const dest = join(cwd, name);
    mkdirSync(dirname(dest), { recursive: true, mode: 0o700 });
    writeFileSync(dest, file.data, { flag: "wx", mode: file.mode });
  }
  for (const command of snapshot.setup) {
    const result = spawnSync("/bin/sh", ["-c", command], {
      cwd,
      env: { PATH: "/usr/bin:/bin", HOME: cwd },
      stdio: "ignore",
      timeout: 30000,
      killSignal: "SIGKILL",
    });
    if (result.status !== 0) return { cwd, ok: false };
  }
  return { cwd, ok: true };
}

// Local supervisor owns the decision. No wire message can mint or carry approval.
export function openReview(root: string) {
  const { files, setup, revision } = capture(root);
  let closed = false;
  const summary = { mode: "review", revision, files: [...files.keys()], commands: setup.length };
  return {
    summary,
    request(message: unknown) {
      if (
        !closed &&
        typeof message === "object" &&
        message !== null &&
        "type" in message &&
        message.type === "review.inspect.request"
      ) {
        return summary;
      }
      return { type: "rpc_error", code: "access_denied" };
    },
    finish(answer: string) {
      if (closed) throw new Error("Review closed");
      closed = true;
      if (answer === "") return;
      if (answer !== "trust " + revision.slice(0, 12)) throw new Error("Unsupported decision");
      const current = capture(root);
      if (current.revision !== revision) throw new Error("Review expired");
      return setupCopy(current);
    },
  };
}

// Never render controls, bidi overrides, markdown or repository instructions.
function literal(value: string) {
  return JSON.stringify(value).replace(
    /[^ -~]/g,
    (ch) => "\\u" + ch.charCodeAt(0).toString(16).padStart(4, "0"),
  );
}

export async function runReviewIntake(root: string) {
  const review = openReview(root);
  const input = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: Boolean(process.stdin.isTTY && process.stdout.isTTY),
  });
  try {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      for await (const line of input) {
        let message: unknown;
        try {
          message = JSON.parse(line);
        } catch {
          message = null;
        }
        console.log(JSON.stringify(review.request(message)));
      }
      return;
    }
    const { revision, files, commands } = review.summary;
    console.log(
      [
        "\n  PASEO   /   Project and worktree intake\n",
        "  Folder    " + literal(root),
        "  Revision  " +
          revision.slice(0, 12) +
          "    " +
          files.length +
          " files    " +
          commands +
          (commands === 1 ? " setup command" : " setup commands"),
        "\n  Untrusted filenames",
        ...files.slice(0, 5).map((name) => "    " + literal(name).slice(0, 60)),
        ...(files.length > 5 ? ["    ..."] : []),
        "\n  [Enter]  Review only  (default)",
        "           No setup, agents, plugins or project scripts.",
        "\n  [Off]    Isolated development",
        "           No verified sandbox available.",
        "\n  [Trust]  Trusted development",
        "           Run setup once in a fresh copy with your host access.",
        "           This can read host files and use the network.\n",
      ].join("\n"),
    );
    const answer = await input.question(
      "  Press Enter or type trust " + revision.slice(0, 12) + " > ",
    );
    const result = review.finish(answer);
    if (!result) console.log("  Review closed. Nothing ran.");
    else {
      console.log("  Setup " + (result.ok ? "completed" : "failed") + " in " + literal(result.cwd));
      if (!result.ok) process.exitCode = 1;
    }
  } finally {
    input.close();
  }
}
