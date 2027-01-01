---
title: DolphinScheduler external schedule
sidebar_label: DolphinScheduler
description: Push a published job as a DolphinScheduler SHELL node. The worker submits with a CLI token.
---

The workbench can push a published job to Apache DolphinScheduler. A SHELL node appears in the workflow; when it fires, the worker runs `stx sync task submit`. Push writes that node only. It does not issue or write the worker login token.

Built-in **Schedule** stays a single-machine lightweight cron. Complex dependencies and unified alerting live in the DolphinScheduler workflow; STX owns the script version and the submit.

## Open external schedule

In the Web UI dock, open **Workbench**, open the job, then switch the right pane to **Schedule → DolphinScheduler**:

![Workbench right pane: DolphinScheduler binding panel](/img/screenshots/33-dolphin-schedule.png)

| State | UI |
| :--- | :--- |
| Unbound | Hint: copy the SHELL script to create a node by hand, or push it to DolphinScheduler |
| Bound | Shows the workflow and node code, runtime environment, and auto-run latest published version |
| After bind | Built-in schedule stays off to prevent duplicate triggers |

Both built-in and external schedule run the **published version** only. Unpublished edits are not scheduled.

## Publish first

If the job is unpublished, **Dry run** and **Push** stay disabled. Routine edits to configuration, cluster, variables, or batch/streaming mode take effect upon publish without re-pushing; re-push only to change the runtime environment, sync the node name, or overwrite remote edits.

## Copy the script or push

| Button | What it does |
| :--- | :--- |
| **Copy node script** | Copies the SHELL body and worker reminder so you can create a node in Dolphin by hand |
| **Push to DolphinScheduler** | Opens the push dialog; STX writes the DolphinScheduler workflow |
| **Update node** | After bind, overwrites only this SHELL node script and runtime environment without changing edges; connection and project stay locked |
| **Open DolphinScheduler** | Opens the DolphinScheduler workflow page when a console URL exists |
| **Unbind** | Removes the STX-side binding only. It does not change the DolphinScheduler workflow or revoke login tokens |

The generated script keeps DolphinScheduler placeholders and defaults to `--log-mode on-failure` so tail logs are fetched only on failure:

```bash
exec stx sync task submit 12 --wait --log-mode on-failure --confirm \
  --external-ref "ds:${system.workflow.instance.id}:${system.task.definition.code}" \
  --schedule-time "${system.datetime}"
```

The script does not write `--timeout`; job duration is owned by the engine terminal state and the DolphinScheduler node timeout. Default worker group is **default**.

### Stop protection and long-running resilience

- **Automatic cancel on DolphinScheduler stop**: When you stop a task instance in DolphinScheduler (3.1.x / 3.2.x) and the worker kills the process tree, the CLI's detached guard process cancels the job on STX Server—covering both the pre-response submit window and the active wait phase—without requiring STX to hold a DolphinScheduler API token. By default **batch jobs are canceled** and **streaming jobs stay running**; pass `--close-job=false` or `--close-job=true` to override.
- **Resilience to STX restarts and transient load**: During `--wait`, if STX Server restarts for an upgrade or returns transient errors, the CLI backs off and reconnects for up to **15 minutes** by default (configurable via `--unreachable-timeout`). When engine observation stays `stale` for 3 minutes, the CLI warns and keeps waiting by default (`--observation-timeout` defaults to `0`). Exiting from either limit **never cancels** the running SeaTunnel job.
- **Safe retry takeover**: When a retry attaches to an active job under the same `--external-ref`, late cancel requests from the superseded run are rejected so the running job is not interrupted.

The reminder says the worker environment (default name `stx-cli-prod`) must bind the STX login token itself; push does not write `STX_TOKEN`.

## Save a scheduler connection

If there is no connection yet, **Push to DolphinScheduler** asks for an Open API URL and token before it can list projects.

| Field | Meaning |
| :--- | :--- |
| **Connection name** | A local label, for example `dolphin-prod` |
| **Open API URL** | For example `http://10.0.0.30:12345/dolphinscheduler`. The Dolphin API host must be reachable from STX; this is not the STX Web UI |
| **DolphinScheduler API Token** | Required, sent as the `token` header. This is **not** the worker `STX_TOKEN` |
| **DolphinScheduler version** | Optional; empty probes automatically. Only 3.x: 3.0 / 3.1 / 3.2 use `process-definition`; 3.3+ use `workflow-definition` |

After entering the URL and token, click **Test connection**. This does not save the connection. Check the project and tenant counts, then click **Save & use**. STX masks the saved token.

Choose a **Scheduler connection** and a **Project**, then create or reuse a workflow:

![Push to DolphinScheduler: connection, project, tenant, and workflow schedule](/img/screenshots/34-dolphin-push.png)

## New or reuse a workflow

| Mode | What it does |
| :--- | :--- |
| **New workflow** | Pre-fills the task name and lets you choose a **Tenant** (defaults to `default`, otherwise the first available tenant) and **Workflow schedule** (**No schedule**, **Custom schedule**, or **Reuse built-in**; custom uses 5-field cron and an IANA timezone, with optional immediate enable) |
| **Reuse workflow** | Pick a workflow, then **Upstream nodes** / **Downstream nodes** (cycles are blocked). Checks the remote workflow version before writing to avoid overwriting concurrent edits |

After binding, updates lock the original connection and project as read-only. The dialog compares **Current remote script** and **Script that will be written**; use **Dry run** first, then **Push**.

## Worker login token

Push does not bind the login token. The Dolphin worker must reach the STX install host API (default **17800**).

The STX client and server share the same binary. Copy it to the worker machine to use CLI features without starting a server there. See [Quick deploy → Install STX CLI](../get-started/quick-start#install-stx-cli).

Example: STX on `10.0.0.10`, Dolphin worker on `10.0.0.30`. Issue the token on `10.0.0.10`, then bind it on the worker:

```bash
stx login --server http://10.0.0.10:17800 --token stx_...
```

Or set `STX_SERVER` and `STX_TOKEN` on the worker. Issue steps: [Token management](../architecture/token-management).

- **Containerized workers**: When DolphinScheduler Worker runs in a container image, ensure `pstree` (`psmisc` package) is installed so task process trees terminate cleanly on stop.
- **Upgrade order**: Upgrade STX Server first, then update the `stx` binary on workers.

```mermaid
flowchart LR
  Publish["Publish the job"] --> Push["Push the Dolphin SHELL node"]
  Token["Admin issues stx_ token"] --> Worker["Worker binds the token"]
  Push --> Run["Dolphin triggers submit"]
  Worker --> Run
```

## CLI

Set `DOLPHIN_TOKEN` to your DolphinScheduler Open API token. Test the connection before saving it. For a saved connection, use `stx sync scheduler connection test --connection-id 1` instead.

```bash
stx sync scheduler connection test \
  --base-url http://10.0.0.30:12345/dolphinscheduler --token "$DOLPHIN_TOKEN"
```

Save the connection once the test succeeds:

```bash
stx sync scheduler connection create --name orders \
  --base-url http://10.0.0.30:12345/dolphinscheduler --token "$DOLPHIN_TOKEN" --confirm
```

For both the first dry run and the first push, pass `--connection-id` and either `--new-workflow` or `--workflow` with an existing workflow code. If the connection has no default project, include `--project-code` in both commands. The CLI requires `--confirm` even for a dry run, but `--dry-run` does not change the workflow.

Choose one of the following examples. Replace published task 12, connection 1, and project 1001 with your own IDs.

**New workflow**: List tenants with `stx sync scheduler connection tenants 1`. This example uses the `default` tenant and enables a daily schedule at 02:00 Shanghai time on push.

```bash
stx sync task dolphin push 12 --connection-id 1 --project-code 1001 \
  --new-workflow --workflow-name stx-orders \
  --tenant-code default --schedule-cron '0 2 * * *' \
  --schedule-timezone Asia/Shanghai --schedule-online=true --dry-run --confirm
```

After reviewing the dry run, push the change:

```bash
stx sync task dolphin push 12 --connection-id 1 --project-code 1001 \
  --new-workflow --workflow-name stx-orders \
  --tenant-code default --schedule-cron '0 2 * * *' \
  --schedule-timezone Asia/Shanghai --schedule-online=true --confirm
```

**Reuse a workflow**: Replace `2002` with the existing workflow code. The workflow keeps its own schedule.

```bash
stx sync task dolphin push 12 --connection-id 1 --project-code 1001 \
  --workflow 2002 --dry-run --confirm
```

After reviewing the dry run, push the change:

```bash
stx sync task dolphin push 12 --connection-id 1 --project-code 1001 \
  --workflow 2002 --confirm
```

Jobs triggered by DolphinScheduler carry a `ds:` reference. In the task list at the bottom of the workbench, use the run mode to distinguish scheduled jobs from manual runs and check each run’s status.

![Task list at the bottom of the workbench showing a successful and a failed run](/img/screenshots/35-dolphin-jobs.png)

Cancel by reference:

```bash
stx sync job cancel-by-ref --external-ref 'ds:123:456' --confirm
```

Writing, publishing, and built-in schedule: [Debug workbench](./overview).
