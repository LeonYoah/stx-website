---
title: STX CLI
sidebar_label: STX CLI
description: Use the stx command to connect to STX Server, query clusters, view logs, and perform operations.
---

The STX client and server share the same binary: run `stx server` to start the service; run `stx login`, `stx cluster list`, and similar commands to operate a remote STX instance. You can copy this file to another Linux machine with the same architecture and use only its CLI capabilities—you do not need to log in to the STX install machine. This is similar to using the `hadoop` command after deploying Hadoop. Operations that must run on managed hosts are still dispatched by STX Server through `stx-agent`.

## Try a few commands

Assume STX Server is at `10.0.0.10`. On a machine with the CLI installed, run:

```bash
stx login --server http://10.0.0.10:17800
stx whoami
stx cluster list --output table
stx sync job list --status FAILED --output table
```

`login` prompts for a username and password. Query commands do not change the remote environment. After you see a failed job ID, use `stx sync job logs <job-id> --lines 40` to view logs; run `stx sync job logs --help` for available flags. STX CLI does not diagnose failures for you—a person or AI Agent can continue troubleshooting from the output.

To let an AI Agent call `stx`, run `stx skill install` on your machine (see [Install Skill for AI Agents](#install-skill-for-ai-agents)). **The Skill is local command documentation, not another service.**

Haven't installed the CLI yet? See [Install STX CLI](../get-started/quick-start#install-stx-cli) in the quick deploy guide and follow the steps for your layout (same machine as STX Server or separate).

## Client and server

The default STX Server API address is `http://10.0.0.10:17800` (sample IP). When using the CLI on the same machine, you can also connect to `http://127.0.0.1:17800`. After login, use read-only commands to inspect the environment first; write operations require explicit confirmation.

:::note
`stx server` starts STX Server. Copying `stx` to another machine and running `stx login`, `stx host …`, and similar commands does not start the service.
:::

## How it works

```mermaid
flowchart LR
  You["Your terminal"] -->|HTTP /api/v1| Server["STX Server<br/>default :17800"]
  You --> Local["Local config<br/>~/.config/stx/config.yaml"]
  Local -.->|stores server / token| You
```

1. Use `stx login` to sign in to an STX install machine API (default port **17800**).
2. After a successful login, your machine stores that environment's address and token (see **Namespaces** below).
3. Subsequent commands such as `stx host …` and `stx cluster …` call the same HTTP API with that token. When managed hosts must be touched, STX Server still dispatches through `stx-agent`.

The CLI talks only to **STX Server**. To change SeaTunnel on managed hosts, STX Server still goes through **stx-agent** (the probe process on each host)—the CLI does not bypass that layer.

## Login and namespaces

Default local config path:

- `$XDG_CONFIG_HOME/stx/config.yaml`, or
- `~/.config/stx/config.yaml`

One config file can hold multiple **namespaces**: each maps to a **Server address + login state**, so you can switch between test and production.

```bash
# Login (prompts for username/password; issues a 7-day token by default)
stx login --server http://10.0.0.10:17800

# Lifetime: 7d / 30d / 90d / never, or 60d
stx login --server http://10.0.0.10:17800 --expires-in 30d

# Bind an admin-issued token (do not combine with username/password)
stx login --server http://10.0.0.10:17800 --token stx_...

# Show current identity
stx whoami

# List / switch local namespaces
stx namespace list
stx namespace use <name>

stx logout
```

Admins issue and revoke `stx_` tokens in [Token management](./token-management). A worker can also use only `STX_SERVER` and `STX_TOKEN`.

### Examples

| Scenario | Approach |
| :--- | :--- |
| One STX environment | `stx login --server http://10.0.0.10:17800`, then run business commands |
| Test and production | Log in to different `--server` values, switch with `stx namespace use …` |
| One-off environment | Add `--namespace` on a command, or set `STX_SERVER` / `STX_NAMESPACE` |

Common environment variables: `STX_SERVER`, `STX_NAMESPACE`, `STX_TOKEN`, `STX_TIMEOUT` (default request timeout **30s**), `STX_OUTPUT`, `STX_USERNAME`.

## Command risk model

Operations are registered on the server with a risk level. What that means for the CLI:

| Level | Typical meaning | CLI behavior |
| :--- | :--- | :--- |
| **R0** | Queries, pre-checks, and other read-only or low-impact actions | Runs immediately; **no** `--confirm` required |
| **R1+** | Create, update, start/stop, install, and other state-changing actions | Requires `--confirm`; otherwise rejected |
| Higher risk (some delete / restart operations) | Broader impact | Still requires `--confirm`; some operations also need server-side re-confirmation (below) |

Write operations can also take:

- `--idempotency-key`: keep retries idempotent (CLI generates one if omitted)
- `--confirmation-id`: when the server returns "needs re-confirmation", pass the returned ID on the next run

```bash
# Read-only: list hosts
stx host list

# Write: confirmation required
stx host create --name node-1 --ip-address 10.0.0.21 --confirm
stx cluster create --name demo --deployment-mode hybrid --version 2.3.13 --confirm
stx cluster restart 6 --confirm
```

## Output formats

Global flags (root command):

| Flag | Description |
| :--- | :--- |
| `--output` / `-f` | `json` (default), `table`, `yaml`, `raw` |
| `--pick` | Keep only the listed top-level fields in the result (comma-separated) |

Use `table` for human browsing; use default `json` for scripts.

```bash
stx host list --output table
stx whoami --pick username,roles
```

## Web UI, CLI, and AI Agents

| | Web UI | CLI |
| :--- | :--- | :--- |
| Entry | Browser → install machine **17880** | Terminal / AI Agent → install machine API **17800** |
| Best for | Visual workflows, guided install, cluster views and progress | Scripts, batch jobs, CI; models driving STX via commands |
| Auth | Browser session | Token from `login` stored in a local namespace |
| Write protection | Confirmation dialogs in the UI | `--confirm` (and re-confirmation when required) |

People and AI Agents follow the same commands and confirmation rules. AI Agents call `stx` through the local Skill—they do not simulate clicking the Web UI.

## Install Skill for AI Agents

On the same user account that runs the AI Agent, install local documentation files (does not contact the server; you still need `stx login` before querying or changing the environment):

```bash
stx skill install
stx skill status --output table
```

| `--target` | Path |
| :--- | :--- |
| `claude` | `~/.claude/skills/stx/SKILL.md` |
| `agents` | `~/.agents/skills/stx/SKILL.md` |
| `all` (default) | Writes to both |

`install` does not overwrite existing files; after upgrading the CLI, run `stx skill update`. Language follows your locale by default; use `--language zh-CN` or `en`.

## Audit logs

Audit logging is optimized for CLI use (especially AI Agent calls): **every** remote `stx` invocation should be traceable. A model might stop a cluster or change config by mistake; without a clear source and request ID, it is hard to tell who—or which call—caused a problem later.

In the Web UI audit list, **Source** shows **CLI** / **Web** / **System**, so you can tell command-line from page-initiated actions at a glance. The **Token** column shows the CLI token name and prefix, or **Session** for Web.

![Audit log: Source column shows CLI and Web](/img/screenshots/10-audit-log.png)

### What each call sends

When the CLI accesses STX Server, it automatically includes:

| Header | Purpose |
| :--- | :--- |
| **`X-STX-Client: cli`** | Marks the source as the command line (not Web UI) |
| **`X-Request-ID`** | Request ID for this invocation; commands dispatched to `stx-agent` in the same operation share this ID for end-to-end tracing |

Write operations also send confirmation / idempotency headers (see `--confirm` above). Sensitive parameters are redacted before storage—passwords should not appear in audit records.

### Two record types

| Record | What it shows | Typical query |
| :--- | :--- | :--- |
| **Audit log** | Who (user), which client, what resource, what action, outcome | `stx audit list --client_type cli` |
| **Command log** | Commands STX Server actually sent to `stx-agent` and their status | `stx audit command list --request_id <id>` |

Details include **execution and command trace**: for one operation (e.g. `diagnostics.task.create`), which commands the local `stx-agent` actually ran—such as `get_logs`, `thread_dump` (including `jcmd … Thread.print`)—so you can verify the AI or script issued the right instructions.

![Execution and command trace: actual commands run](/img/screenshots/17-command-trace.png)

Typical path when investigating "what did the AI / script just run?":

1. `stx audit list --client_type cli --size 50` (add `--result_status failed` or a time range if needed)
2. Take `request_id` from an entry
3. `stx audit get <audit-entry-id>` for details; then `stx audit command list` with the same `request_id` to see whether the probe executed successfully

The Web UI **Audit log** page filters on the same data (including client type). CLI and Web UI query the same records.

```bash
# CLI-sourced operations only
stx audit list --client_type cli --size 50 --output table

# stx-agent-side commands for one request
stx audit command list --request_id <request_id> --output table
```

## Alerts and monitoring

```bash
# Alert instances
stx monitoring alert-instance list
stx monitoring alert-instance ack <id> --confirm
stx monitoring alert-instance silence <id> --confirm
stx monitoring alert-instance close <id> --confirm

# Detection rule catalog
stx monitoring alert-rule catalog

# Notification channels and routes
stx monitoring notification-channel list
stx monitoring notification-route list
```

Notification routes can match channels by alert category (`source_type`: `platform_health` / `metric` / `job`). Write operations on channels and routes—create, update, delete—require passing the request file as prompted and confirming.

## Diagnostics and debugging

```bash
# Auto-inspection policy (example: match by rule key when an alert fires)
stx diagnostics auto-policy create --cluster-id <id> --name <name> --condition ALERT_FIRING --alert-rule-key <rule_key> --confirm
stx diagnostics auto-policy update <id> --alert-rule-key <rule_key> --confirm

# Process profiling (admin only, off by default; enable in config)
stx debug pprof <name>
```

For `stx debug pprof` profile types and flags, see `stx debug pprof --help`; the feature is off by default and must be enabled in server config first.

## Kubernetes

Common commands for Kubernetes hosts, container registries, Session clusters, and Application templates (read-only and precheck commands are R0 without `--confirm`; write commands require `--confirm`):

```bash
# 1. Inspect kubeconfig contexts and probe unsaved credentials (read-only)
stx host inspect-kubeconfig --kubeconfig @~/.kube/config
stx host test-k8s --request-file k8s-draft.json

# 2. Register a Kubernetes host (including in-cluster local host), configure external VM Agent endpoints, probe RBAC, and inspect namespaces/objects (--kind: secrets|all_secrets|serviceaccounts|pvcs|configmaps|sa_pull_secrets)
stx host k8s local
stx host k8s local register --confirm
stx host agent-endpoint get
stx host agent-endpoint set --external-url https://stx.example.com --grpc-addr 10.0.0.30:30890 --confirm
stx self-upgrade rollout-agents --confirm             # Sync bundled Agent & Proxy to outdated external physical/VM hosts after Helm/Docker upgrade (--dry-run / --wait)
stx host create --request-file k8s-host.json --confirm
stx host test-connection <host-id>
stx host k8s-namespaces <host-id>
stx host k8s-namespace-objects <host-id> seatunnel --kind configmaps
stx host k8s-namespace-objects <host-id> seatunnel --kind sa_pull_secrets --sa default
stx host k8s-discover <host-id> --k8s-namespace seatunnel

# 3. Container registries (write commands are admin-only; prefer --password-stdin)
stx package registry list
stx package registry probe --host harbor.example.com --username robot --password-stdin
stx package registry create --host harbor.example.com --default-repo bigdata/seatunnel --username robot --password-stdin --confirm
stx package registry test <registry-id>
stx package registry tags <registry-id> --repo bigdata/seatunnel

# 4. Kubernetes Session cluster precheck, creation, and operations (--component accepts master / worker / hybrid)
stx cluster k8s-precheck --host-id <host-id> --namespace seatunnel
stx cluster kubernetes-create --request-file k8s-cluster.json --confirm
stx cluster k8s-pods <cluster-id>
stx cluster k8s-pod-logs <cluster-id> <pod-name> --tail-lines 200 --mode tail   # --mode: tail (default) | head
stx cluster k8s-pod-logs-download <cluster-id> <pod-name> --file ./pod.log
stx cluster k8s-scale <cluster-id> --component worker --replicas 3 --confirm
stx cluster k8s-rollout-restart <cluster-id> --component worker --confirm
stx cluster k8s-upgrade-image <cluster-id> --image apache/seatunnel:3.1.1 --target-version 3.1.1 --confirm
stx cluster k8s-configmap <cluster-id>
stx cluster k8s-configmap-update <cluster-id> seatunnel.yaml --content-file seatunnel.yaml --restart --confirm
stx cluster k8s-java-proxy-retry <cluster-id> --confirm

# 5. Kubernetes Application templates, scope listing, config reset, full log download, and ephemeral cleanup
stx cluster list --scope app_templates            # managed (default) | persistent | session | app_templates | app_instances | all
stx cluster k8s-app-precheck --host-id <host-id> --k8s-namespace seatunnel --service-account seatunnel-application
stx cluster k8s-app-template-create --request-file app-template.json --confirm
stx cluster k8s-app-template-update <template-id> --worker-count 2 --confirm
stx cluster k8s-config-defaults <template-id>
stx cluster k8s-app-config-reset <template-id> --file-name hazelcast-worker.yaml --confirm
stx cluster k8s-applications <template-id>
stx sync task submit <task-id> --application-overrides-file overrides.json --confirm
stx sync job logs <job-id> --offset 0 --limit-bytes 65536
stx sync job logs-download <job-id> --role master --file ./job-master.log
stx sync job k8s-events <job-id>
stx cluster k8s-ephemeral-cleanup --confirm
stx cluster k8s-ephemeral-cleanup --parent-cluster-id <template-id> --older-than-hours 24 --confirm
stx cluster k8s-ephemeral-cleanup --all --delete-k8s-jobs --confirm
```

Run `stx <subcommand> --help` for full flag details. See [Kubernetes hosts](../host-cluster/hosts/kubernetes), [Kubernetes Session](../host-cluster/clusters/k8s-session), and [Kubernetes Application](../host-cluster/clusters/k8s-application) for RBAC and cluster operations.

## Minimal getting-started path

```bash
# 1. Reach STX API
curl -sS http://10.0.0.10:17800/api/v1/health

# 2. Login
stx login --server http://10.0.0.10:17800 --username admin

# 3. Read-only exploration
stx whoami
stx host list --output table

# 4. Writes (always use --confirm)
stx cluster create --name demo --deployment-mode hybrid --version 2.3.13 --confirm
```

For host and cluster operations, see [Overview & choosing a mode](../host-cluster/overview), [Host management](../host-cluster/host-management), and [Cluster management](../host-cluster/cluster-management). For process layout and ports, see [System architecture](./overview).
