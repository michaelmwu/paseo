# Local review intake on Linux

Use this opt-in supervisor mode from a **trusted Paseo installation** before registering a small, unfamiliar local project or worktree. Keep the target outside existing daemon workspaces. Do not start Paseo from the target or source its environment.

From the trusted fork checkout with the server built, pass a canonical absolute directory for this invocation only.

```sh
PASEO_REVIEW_ROOT=/absolute/path/to/contribution node packages/server/dist/scripts/supervisor-entrypoint.js
```

For source testing with the protocol built and locked dependencies installed, use the same variable with `node --import tsx packages/server/scripts/supervisor-entrypoint.ts`.

- **Review only** is the default. Inspect the filename sample and setup count. Enter closes intake. No project is registered, no Git commands run, and no worker, plugin, agent, hook, secret provider or network listener starts.
- **Isolated development** is unavailable. There is no verified sandbox. Unsupported input ends the session.
- **Trusted development** allows one run of the captured `paseo.json` worktree setup. Inspect the code independently before typing the displayed confirmation. Commands run under your host account with network and filesystem access. They can read host secrets even though the launcher passes only PATH and HOME. A copy is **not a sandbox**. Setup uses /bin/sh, discards output, and stops on failure. The printed copy remains for inspection. Remove it when finished.

The supervisor binds the confirmation to one directory and a digest of the exported files, including dirty and untracked files and executable bits. It captures again before setup and writes only the verified bytes to a private temporary directory. Git metadata and empty directories are omitted. A commit change with the same exported bytes is the same revision here. No decision persists. Use ordinary directories on a trusted local filesystem. Links, special entries, invalid config, over 4,096 entries including the root, depth over 32, or more than 32 MiB of file content stop intake.

Both stdin and stdout must be terminals for confirmation. A pipe accepts one JSON object per line. Only `{"type":"review.inspect.request"}` returns the passive inventory. Every other request is rejected. Keep this process local to the operator. A caller controlling a pseudo-terminal can act as the operator.

## Coverage

This mode replaces normal startup for one supervisor invocation. Session authorization denies all normal RPC and observations with the variable set, including for owners. It never elevates grants. Project scripts, agents, plugins and regular daemon operations remain unavailable even after trusted setup. There is no automatic handoff to a full workspace.

This prototype does not protect other daemons, ordinary app intake, clone or checkout, already running processes, existing workspaces or independent command lines. It does not inspect code for malicious intent, prevent host access after trust, enforce a process tree timeout or mediate subsequent development. Only use synthetic data when evaluating it.
