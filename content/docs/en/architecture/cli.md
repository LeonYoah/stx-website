---
title: STX CLI
sidebar_label: STX CLI
description: Connect to STX Server from the terminal, manage namespaces, understand risk tiers and output formats, and trace CLI audit logs.
---

The STX client and server share the same `stx` binary: run `stx server` to launch the service, or run `stx login` and `stx cluster list` to operate a remote STX instance. You can copy the binary to any Linux machine of the same architecture and use it strictly as a CLI without signing in to the STX install machine. Operations targeting managed hosts are still dispatched by STX Server through `stx-agent`.

:::note
`stx server` starts STX Server. Copying `stx` to another host and running `stx login`, `stx host …`, and similar commands does not start a server process.
:::

## Try a few commands

Assuming STX Server runs at `10.0.0.10` (or `127.0.0.1` on the same machine):

```bash
stx login --server http://10.0.0.10:17800
stx whoami
stx cluster list --output table
stx sync job list --status FAILED --output table
```

`login` prompts for a username and password. Read-only commands never mutate the remote environment. Once you have a failed job ID, inspect its logs with `stx sync job logs <job-id> --lines 40`, or check flags with `stx <subcommand> --help`.

Need to install the binary first? See [STX CLI (optional)](../get-started/quick-start#install-stx-cli). To connect an AI Agent to STX, continue to [AI Agent & Skill](./ai-agent-skill).

## How it works

```mermaid
flowchart LR
  You["Your terminal"] -->|HTTP /api/v1| Server["STX Server<br/>default :17800"]
  You --> Local["Local config<br/>~/.config/stx/config.yaml"]
  Local -.->|stores server / token| You
```

1. Sign in to the STX install machine HTTP API (default port **`17800`**) with `stx login`.
2. The CLI stores the server URL and token under a local namespace.
3. Subsequent commands send that token to the same HTTP API; any action on managed hosts still flows through STX Server and `stx-agent`, keeping permissions and audit logs intact.

## Login and namespaces

Local configuration defaults to `$XDG_CONFIG_HOME/stx/config.yaml` or `~/.config/stx/config.yaml`. A single file can store multiple **namespaces**—each mapping a Server URL and login session—so switching between staging and production stays explicit.

```bash
# Interactive login (issues a 7-day token by default)
stx login --server http://10.0.0.10:17800

# Custom lifetime: 7d / 30d / 90d / never, or 60d
stx login --server http://10.0.0.10:17800 --expires-in 30d

# Bind an admin-issued token (do not mix with username/password)
stx login --server http://10.0.0.10:17800 --token stx_...

# Inspect identity and available capabilities
stx whoami
stx capability list

# List or switch local namespaces
stx namespace list
stx namespace use <name>

stx logout
```

| Scenario | Approach |
| :--- | :--- |
| Single STX environment | Run `stx login --server http://10.0.0.10:17800`, then run commands directly |
| Staging and production | Log in to separate `--server` endpoints and switch with `stx namespace use <name>` |
| One-off command target | Pass `--namespace`, or set `STX_SERVER` / `STX_NAMESPACE` |

Common environment variables: `STX_SERVER`, `STX_NAMESPACE`, `STX_TOKEN`, `STX_TIMEOUT` (default **30s**), `STX_OUTPUT`, `STX_USERNAME`. See [Token management](./token-management) for issuing and revoking tokens.

## Command risk tiers

Every operation is registered on STX Server with a risk level:

| Level | Typical actions | CLI behavior |
| :--- | :--- | :--- |
| **R0** | Queries, listings, log reads, prechecks | Runs directly; **no** `--confirm` required |
| **R1+** | Create, update, start/stop, install, submit | Requires `--confirm`, otherwise rejected |
| **Higher-impact writes** | Restarts and destructive changes | Requires `--confirm` plus server-side re-confirmation when prompted |

Write commands also accept:

- `--idempotency-key`: keep retries idempotent (auto-generated if omitted)
- `--confirmation-id`: pass back the ID returned by the server when re-confirmation is required

```bash
# Read-only: no --confirm needed
stx host list

# Write: explicit confirmation required
stx host create --name node-1 --ip-address 10.0.0.21 --environment dev --confirm
stx cluster create --name demo --deployment-mode hybrid --version 2.3.13 --environment dev --confirm
stx cluster restart 6 --confirm
```

On the `main` branch (post-v1.8.0), host and cluster create/update commands accept `--environment` (`dev`, `test`, `prod`, or empty to clear). Table output adds an `ENV` column for `sync job list`, `monitoring alert-instance list`, `monitoring notification-delivery list`, `diagnostics` list commands, `audit list`, and `audit command list`.

## Output formats

| Global flag | Description |
| :--- | :--- |
| `--output` / `-f` | `json` (default for scripts and AI Agents), `table` (human-friendly), `yaml`, `raw` |
| `--pick` | Retain only specified top-level fields (comma-separated) |

```bash
stx host list --output table
stx whoami --pick username,roles
```

## Waiting, log modes, and rate limiting (main branch)

On the `main` branch (post-v1.8.0), `stx sync task submit --wait` and `stx sync job recover --wait` improve high-concurrency control-plane behavior:

- **Long polling**: Calls `GET /api/v1/sync/jobs/:id/wait` first and automatically falls back to stepped polling with jitter against older servers (`404` / `405` / `501`).
- **Log modes**: Supports `--log-mode=stream|on-failure|summary` (`--no-follow-logs` aliases `--log-mode summary`). DolphinScheduler-generated scripts default to `on-failure`.
- **Rate limits and reconnects**: When submissions hit per-cluster rate limits (HTTP `429`, `Retry-After`, and `SYNC_SUBMIT_RATE_LIMITED`), the CLI backs off and retries up to 8 times. Temporary control-plane disconnects or `429` / `502` / `503` / `504` responses trigger exponential backoff reconnects without killing running engine jobs.

## Web UI vs. CLI

| Aspect | Web UI | STX CLI |
| :--- | :--- | :--- |
| Entry point | Browser → install host **`17880`** | Terminal / AI Agent → API **`17800`** |
| Best for | Visual workflows, guided onboarding, charts | Scripts, external schedulers, AI Agent ops |
| Auth | Browser session | `stx_` token stored in local namespace |
| Write guard | Confirmation dialogs | `--confirm` and server re-confirmation |

## Audit logs {#audit-logs}

Every remote `stx` call is logged so you can trace who ran what and when. The Web UI **Audit log** tags each source as **CLI**, **Web**, or **System**, and shows the CLI token name and prefix.

![Audit log: Source column shows CLI and Web](/img/screenshots/10-audit-log.png)

Each CLI call sends two tracing headers automatically:

| Header | Purpose |
| :--- | :--- |
| `X-STX-Client: cli` | Marks the invocation as originating from the CLI |
| `X-Request-ID` | Shared across STX Server and dispatched `stx-agent` commands for end-to-end tracing |

Sensitive parameters are redacted before storage. Open any entry's **execution and command trace** to verify the exact commands executed on `stx-agent` (such as `get_logs` or `thread_dump`):

![Execution and command trace: actual commands run](/img/screenshots/17-command-trace.png)

To audit recent CLI or AI Agent activity:

```bash
# 1. List recent CLI calls (add --result_status failed to filter errors)
stx audit list --client_type cli --size 50 --output table

# 2. Inspect one audit entry
stx audit get <audit-id>

# 3. Trace stx-agent commands under the same request_id
stx audit command list --request_id <request_id> --output table
```

## Next steps

- Install the Skill for AI Agents: [AI Agent & Skill](./ai-agent-skill)
- Browse monitoring, diagnostics, and Kubernetes commands: [CLI reference](./cli-reference)
- Issue scoped tokens for scripts or AI Agents: [Token management](./token-management)
