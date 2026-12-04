---
title: AI Agent & Skill
sidebar_label: AI Agent & Skill
description: Install the STX Skill for Claude Code, Codex, and other AI Agents, review practical ops prompts, and understand safety boundaries.
---

STX connects to AI Agents through the local `stx` CLI and its built-in **Skill**. Instead of driving a browser or SSHing directly into hosts, the agent calls the same `stx` CLI and STX Server HTTP API—enforcing identical read-only defaults, `--confirm` write gates, and audit records.

## What the Skill is

**The Skill is a local markdown instruction file (`SKILL.md`), not an extra daemon or proxy.** It instructs the AI Agent to:

- Verify the target environment and permissions first via `stx namespace list`, `stx whoami`, and `stx capability list`, instead of guessing commands.
- Prefer `--output json` and `--pick` for structured parsing, keeping progress output on stderr separate from JSON results.
- Default to read-only inspection; explain impact and wait for explicit human approval before passing `--confirm` on any mutation or diagnostic capture.

## Install and update the Skill

Run installation under the local OS user that executes your AI Agent (does not contact STX Server; you still run `stx login` before querying remote environments):

```bash
# 1. Install Skill files
stx skill install

# 2. Verify installed targets
stx skill status --output table
```

| `--target` | File path |
| :--- | :--- |
| `claude` | `~/.claude/skills/stx/SKILL.md` |
| `agents` | `~/.agents/skills/stx/SKILL.md` |
| `all` (default) | Writes to both locations |

`stx skill install` never overwrites existing files. After upgrading the `stx` binary, run `stx skill update` to refresh the instructions. Language follows your system locale by default, or pass `--language en` / `zh-CN`.

## Prerequisites

1. **Issue a dedicated token**: In [Token management](./token-management), create a separate token for the agent (for example `ai-oncall`) so its actions are easy to filter in audit logs, then run `stx login --server http://<STX_IP>:17800 --token stx_...`.
2. **Confirm the active namespace**: When managing both staging and production, check `stx namespace list` first so the agent queries the intended cluster.

## Practical ops prompts

Once the Skill is installed and logged in, you can hand routine tasks to your AI Agent in plain language. Here are eight real workflows and the verified `stx` commands behind them:

### Incident investigation

1. **Investigate an interrupted CDC or sync job**
   > Order CDC job #1842 stopped abruptly. Check its latest logs and cluster 6 JVM/GC metrics—read-only, do not restart anything.
   - Typical commands: `stx sync job logs 1842 --lines 40`, `stx dashboard home clusters --cluster_id 6`, `stx dashboard home cluster-detail --cluster_id 6 --group jvm --range 1h`
2. **Triage all failed jobs**
   > List all FAILED sync jobs, fetch the last 40 log lines for each, and summarize the main error patterns without modifying the environment.
   - Typical commands: `stx sync job list --status FAILED`, `stx sync job logs <job-id> --lines 40`
3. **Inspect a stuck Kubernetes Application job**
   > Job #2015 is stuck waiting for Pods. Pull its Kubernetes scheduling events and master logs.
   - Typical commands: `stx sync job k8s-events 2015`, `stx sync job logs 2015 --offset 0 --limit-bytes 65536`

### Health checks and alerts

4. **Run a cross-cluster health check**
   > Summarize health status, online nodes, and active alerts across all clusters, ordered by severity.
   - Typical commands: `stx cluster health list`, `stx monitoring alert-instance list`
5. **Inspect host metrics and cluster overview**
   > Pull the 6-hour monitoring overview for cluster 6 and host metrics, highlighting anomalies.
   - Typical commands: `stx monitoring cluster overview get 6`, `stx dashboard home hosts --range 6h`
6. **Review recent inspection reports**
   > List the last 5 inspection reports for cluster 6 and summarize critical findings. Ask before triggering a new inspection.
   - Typical commands: `stx diagnostics inspection list --cluster_id 6 --page_size 5`, `stx diagnostics inspection get <id>`

### Pre-deploy validation and audit review

7. **Precheck a task before release**
   > Validate task #320 config syntax, test its source/sink connections, and preview the SaveMode plan without submitting it.
   - Typical commands: `stx sync task validate 320`, `stx sync task test-connections 320`, `stx sync task preview-savemode 320`
8. **Audit recent CLI and probe commands**
   > List CLI operations from the last 2 hours and trace the `stx-agent` commands for any failed requests.
   - Typical commands: `stx audit list --client_type cli --size 50`, `stx audit command list --request_id <request_id>`

## Capabilities and safety boundaries

| Category | Behavior |
| :--- | :--- |
| **Runs automatically (R0 read-only)** | Cluster/host/node status, job logs, metrics, alert lists, config validation, connection prechecks, and audit logs. |
| **Requires explicit human approval (R1+ writes)** | Starting/stopping/restarting clusters or nodes, updating configs, submitting/canceling/recovering jobs, running inspections or `thread_dump`. `--confirm` is only passed after approval. |
| **Heavyweight diagnostics** | Heap dumps are admin-only and can pause the JVM while raising CPU, disk, and network load; the Skill surfaces performance warnings first. |
| **Not exposed in CLI** | Destructive delete actions (such as deleting clusters or hosts) are intentionally omitted from the CLI and handled in the Web UI. |
| **Secret handling** | Passwords, tokens, and masked fields are never printed or written into scripts and replies. |

Every AI Agent call carries `X-STX-Client: cli` and `X-Request-ID`, traceable end to end in [STX CLI · Audit logs](./cli#audit-logs).

## Next steps

- Review CLI login, namespaces, and audit tracing: [STX CLI](./cli)
- Browse the full command catalog: [CLI reference](./cli-reference)
- Issue or revoke dedicated tokens: [Token management](./token-management)
