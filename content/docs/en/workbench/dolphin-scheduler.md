---
title: DolphinScheduler external schedule
sidebar_label: DolphinScheduler
description: Push a published job as a DolphinScheduler SHELL node. The worker submits with a CLI token.
---

The workbench can push a published job to Apache DolphinScheduler. A SHELL node appears in the workflow; when it fires, the worker runs `stx sync task submit`. Push writes that node only. It does not issue or write the worker login token.

Built-in **Schedule** stays a single-machine lightweight cron. Complex dependencies and unified alerting live in the DolphinScheduler workflow; STX owns the script version and the submit.

## Open external schedule

In the Web UI dock, open **Workbench**, open the job, then switch the right pane to **Schedule**:

![Workbench right pane: built-in schedule and external schedule](/img/screenshots/33-dolphin-schedule.png)

Cron and **schedule preview** are at the top; **External schedule** is below. When unbound, the hint says you can copy the SHELL script to create a node by hand, or push it to DolphinScheduler.

| State | UI |
| :--- | :--- |
| Unbound | Hint: copy the SHELL script to create a node by hand, or push it to DolphinScheduler |
| Bound | Shows the workflow / node code and "Published vN · pushed vM" |
| After bind | Built-in schedule stays off: "This task is bound to Dolphin, so the built-in schedule stays off" |

Both built-in and external schedule run the **published version** only. Unpublished edits are not scheduled.

## Publish first

If the job is unpublished, the UI says "Publish the task before pushing it to Dolphin" and keeps **Dry run** and **Push** disabled. On production clusters, unpublished draft edits are also blocked with HTTP `409` and `PRODUCTION_PUBLISH_REQUIRED`.

On the `main` branch (post-v1.8.0), routine edits to configuration, cluster, variables, or batch/streaming mode take effect upon publish without re-pushing. Re-push only when changing the runtime environment, syncing the node name, or overwriting remote edits; same-version updates are now allowed and check the remote workflow version before writing.

## Copy the script or push

| Button | What it does |
| :--- | :--- |
| **Copy node script** | Copies the SHELL body and worker reminder so you can create a node in Dolphin by hand |
| **Push to Dolphin** | Opens the push dialog; STX writes the DolphinScheduler workflow |
| **Update node** | After bind, overwrites only this SHELL node script and runtime environment without changing edges; connection and project stay locked to the binding |
| **Open Dolphin** | Opens `{origin}/projects/{projectCode}/workflow/definitions/{workflowCode}` for DolphinScheduler 3.x when a console URL exists |
| **Unbind** | Removes the STX-side binding only. It does not change the DolphinScheduler workflow or revoke login tokens |

The copied script submits the current job and keeps DolphinScheduler placeholders. On the `main` branch (post-v1.8.0), it defaults to `--log-mode on-failure` so routine runs avoid flooding worker logs while failures still fetch the tail log:

```bash
exec stx sync task submit 12 --wait --log-mode on-failure --confirm \
  --external-ref "ds:${system.workflow.instance.id}:${system.task.definition.code}" \
  --schedule-time "${system.datetime}"
```

The script does not write `--timeout`; job duration is owned by the engine terminal state and the DolphinScheduler node timeout. Default worker group is **default**. On `v1.8.0` and earlier, generated scripts omit `--log-mode on-failure` and streaming jobs emit `--wait --close-job=false --confirm`.

The reminder says the worker environment (default name `stx-cli-prod`) must bind the STX login token itself; push does not write `STX_TOKEN`.

## Save a scheduler connection

If there is no connection yet, **Push to Dolphin** asks for an Open API URL and token before it can list projects.

| Field | Meaning |
| :--- | :--- |
| **Connection name** | A local label, for example `dolphin-prod` |
| **Open API URL** | For example `http://10.0.0.30:12345/dolphinscheduler`. The Dolphin API host must be reachable from STX; this is not the STX Web UI |
| **Dolphin Open API token** | Required, sent as the `token` header. This is **not** the worker `STX_TOKEN` |
| **Dolphin version** | Optional; empty probes automatically. Only 3.x: 3.0 / 3.1 / 3.2 use `process-definition`; 3.3+ use `workflow-definition` |

After save, the token is masked as "Open API token saved (masked)". Pick a **Scheduler connection** and **Project**, then create or reuse a workflow.

![Push to DolphinScheduler: connection, project, and new workflow](/img/screenshots/34-dolphin-push.png)

## New or reuse a workflow

| Mode | What it does |
| :--- | :--- |
| **New workflow** | Pre-fills the task name as the workflow name. On the `main` branch (post-v1.8.0), choose a **Tenant** fetched from DolphinScheduler (defaults to `default`, otherwise the first available tenant; returns HTTP `400` if none exist), and duplicate workflow names return HTTP `409`. **Workflow schedule** supports **No schedule**, **Custom schedule** (5-field cron, IANA timezone, and optional immediate enable), or **Reuse built-in schedule** |
| **Reuse workflow** | Pick a workflow, then **Upstream nodes** / **Downstream nodes**. Checks the remote workflow version before writing so concurrent edits are never overwritten silently |

If the selected edges would cycle, the UI says "The selected edges would create a cycle, so push is blocked" and does not write DolphinScheduler.

After binding, updates lock the original connection and project as read-only; passing a different connection or project through the API or CLI returns HTTP `400`. The dialog compares **Current Dolphin script** and **Script that will be written**. Use **Dry run** first, then **Push**. Failed fetches offer inline **Retry**, and deleting a connection uses inline confirmation.

## Worker login token

Push does not bind the login token. The Dolphin worker must reach the STX install host API (default **17800**).

The STX client and server share the same binary. Copy it to the worker machine to use CLI features without starting a server there. See [Quick deploy → Install STX CLI](../get-started/quick-start#install-stx-cli).

Example: STX on `10.0.0.10`, Dolphin worker on `10.0.0.30`. Issue the token on `10.0.0.10`, then bind it on the worker:

```bash
stx login --server http://10.0.0.10:17800 --token stx_...
```

Or set `STX_SERVER` and `STX_TOKEN` on the worker. Issue steps: [Token management](../architecture/token-management).

```mermaid
flowchart LR
  Publish["Publish the job"] --> Push["Push the Dolphin SHELL node"]
  Token["Admin issues stx_ token"] --> Worker["Worker binds the token"]
  Push --> Run["Dolphin triggers submit"]
  Worker --> Run
```

## CLI

```bash
# List tenants on a scheduler connection (main branch)
stx sync scheduler connection tenants 1

# Dry run / push (needs --confirm)
stx sync task dolphin push 12 --dry-run --confirm
stx sync task dolphin push 12 --new-workflow --workflow-name stx-orders \
  --tenant-code default --schedule-cron '0 2 * * *' \
  --schedule-timezone Asia/Shanghai --schedule-online=true --confirm

# Save a Dolphin connection
stx sync scheduler connection create --name dolphin-prod \
  --base-url http://10.0.0.30:12345/dolphinscheduler \
  --token <dolphin-open-api-token> --confirm
```

`--tenant-code`, `--schedule-cron`, `--schedule-timezone`, `--schedule-online`, `--expected-version`, and `tenants` are added on the `main` branch (post-v1.8.0), backed by `GET /api/v1/sync/scheduler-connections/:id/tenants`.

After Dolphin triggers, the job carries a `ds:` reference. The bottom job list **Mode** column shows **Dolphin schedule**, separate from manual runs and built-in cron:

![Job list: Mode column shows Dolphin schedule](/img/screenshots/35-dolphin-jobs.png)

Cancel by reference:

```bash
stx sync job cancel-by-ref --external-ref 'ds:123:456' --confirm
```

Writing, publishing, and built-in schedule: [Debug workbench](./overview).
