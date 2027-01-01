---
title: Debug workbench
sidebar_label: Debug workbench
description: Write jobs with curated templates and raw default parameter templates, test connections, preview data, and view Checkpoints.
---

Open **Workbench** from the Web UI bottom bar. Filter the left **Files** tree by assigned cluster (**All clusters** or a specific cluster), switch the current task's **Execution cluster** directly in the editor top bar (shown as **Unbound** when unassigned), and collapse either sidebar from its panel header edge when needed. You can debug and run the current draft manually. Publish a version before enabling built-in scheduling or pushing to DolphinScheduler.

## Open the workbench

![Order sync draft and a completed SeaTunnel job in the workbench](/img/screenshots/02-workbench.png)

## Use templates

After selecting a cluster, open **Templates** on the right. There are two tabs:

| Tab | Usage |
| :--- | :--- |
| **Curated** | Open by default. Filter by **Template type** in a single-row multi-select: `env` (Environment), `source` (Source), `transform` (Transform), `sink` (Sink), or `job` (Full job · replaces all). Click **Preview** to inspect the full HOCON, then copy or click **Insert**. |
| **Plugin defaults** | Choose a Source, Transform, or Sink plugin and insert the raw HOCON parameter template it provides. Switch here when you need the full raw parameters for a plugin. |

![One-click insert from curated templates into the editor](/img/screenshots/27-workbench-template-insert.png)

Curated templates can be combined as fragments. Click **Preview** to inspect the full HOCON before inserting. When you insert `env`, an existing `env` block in the script is replaced; inserting a **`job` (Full job)** template replaces the entire editor and prompts to confirm when the editor is not empty. After inserting, check sample addresses, databases, tables, paths, and credential variables before saving or publishing.

**Template management** lets you filter by **All origins**, **System**, or **Mine**, and create, duplicate, edit, or delete your own curated templates. System templates are read-only; clicking **Create copy** saves an editable copy under **My curated** named `{name} · Copy`. To save part of the current script, select text in the editor, right-click **Save as curated template**, then enter a name and template type. Use `{{variable_name}}` for passwords or secrets—do not write them in plain text.

While editing configuration, you can use:

| Capability | Behavior |
| :--- | :--- |
| **Hover docs** | Hover over a parameter name to see its description, default value, whether it is required, and enum values |
| **Enum completion** | After `=`, valid values appear (for example `DROP_DATA` / `APPEND_DATA` / `CUSTOM_PROCESSING` / `ERROR_WHEN_DATA_EXISTS`) |

Descriptions and enum values come from the connector package on the selected cluster. To use these features, select a specific cluster. On nodes, `stx-java-proxy` listens on **18080** by default; STX Server must be able to reach it.

![Parameter hover: description and enum values](/img/screenshots/13-workbench-param-docs.png)

![Enum value completion](/img/screenshots/11-workbench-enum.png)

## Debug script

After writing configuration, use the current script to check connections, job structure, and data samples:

| Capability | What it solves | How to use |
| :--- | :--- | :--- |
| **DAG** | Hard to see script dependencies | Parses Source / Transform / Sink into nodes and edges; on the Sink side, also parses the **CREATE TABLE** statements that would run |
| **Test connection** | Verify connectivity and object existence without running the full job | Click **Test** in the toolbar to see the result for each connection |
| **Preview** | See what real data looks like before writing Transform / Sink | Reads sample rows from Source with the current script, optionally through Transform; does not write to the configured Sink |

:::tip
DAG, connection tests, and preview use the current editor script without publishing. Save a new job once before using these tools.
:::

### DAG and Flow view

See what the script does: which upstream table data comes from, how it is transformed, and where it is written downstream. Click an operator to inspect table paths and fields; on Sink nodes, compare the actual CREATE TABLE DDL.

![Order sync DAG: read from orders and write to orders_copy](/img/screenshots/08-dag.png)

Job details also provide a **Flow view** and an engine event rail. For SeaTunnel 2.3.12+ cluster-mode jobs with event reporting enabled, inspect live multi-table flow, DDL events, and operator details:

![Multi-table live flow view with particle stream](/img/screenshots/63-flow-live-cdc.gif)

![Flow view linked with engine event rail and operator detail drawer](/img/screenshots/64-flow-ddl-drawer.gif)

### Test connection

After changing an address, credentials, or a table name, click **Test**. The **Test Connections** dialog shows the result for each connection without running the full job.

![Connection test passed for both the PostgreSQL source and sink](/img/screenshots/47-workbench-test.png)

### Preview

Click **Preview**, confirm the row limit (default: **100**) and timeout (default: **10 minutes**), then click **Start Preview**. View sample rows from the Source or Transform in the **Preview** tab at the bottom. Preview does not write to the original Sink.

:::note
Kubernetes Application templates have no persistent execution nodes and do not support online data preview. Switch to a physical/VM or Kubernetes Session cluster to preview sample rows, or submit the job directly.
:::

![Preview tab showing order rows read from PostgreSQL](/img/screenshots/48-workbench-preview.png)

## Save and publish

| Action | Effect |
| :--- | :--- |
| **Save** | Updates the draft without creating a version. The workbench automatically saves the current draft shortly after you pause editing an existing job. |
| **Publish** | Confirm in the **Publish Version** dialog to save the current contents as an immutable version for history, scheduling, and CLI submissions. |

If you navigate away from the workbench within the site with unsaved edits, choose **Stay and keep editing**, **Save and leave**, or **Discard and leave**. Discarding affects only changes that have not been saved.

**Run** in the workbench uses the current editor draft; CLI submissions and built-in schedules use a published version. **Recover run** in the toolbar uses the current draft to recover from the latest recoverable historical job, and requires at least one published version. **Recover** from a job history row uses the original submitted configuration when available. On production clusters, submissions, schedules, recoveries, and pushes run published content only; publish draft edits first.

## Variable management

Reference variables with double curly braces in configuration, for example `{{mysql_password}}` or `{{system.biz.date}}`.

| Type | Purpose |
| :--- | :--- |
| **Built-in time variables** | Date/time expressions provided by the platform (such as business date); hover to preview the resolved value under the current baseline |
| **Custom variables** | Plain text at job level, useful for extracting database names, paths, and so on |
| **Password / secret variables** | Masked in the UI after saving; plaintext is not shown again |
| **Shared variables** | Platform-level variables reused across jobs, scoped by environment |

The variables panel on the right lists placeholders from the script. Avoid reusing built-in time variable names for custom variables.

Choose `dev`, `test`, or `prod` when creating a shared variable. Runs and previews use the target cluster’s environment. For example, if `orders-test` belongs to `test`, set a `test` value for `{{mysql_password}}`. STX will not substitute the `dev` value. Only administrators can manage `prod` values.

## Task bundle migration

Export JSON task bundles from the workbench task tree to move tasks and folder layouts across environments:

- **Export**: Select a single task, multiple items, a folder, or all visible tasks. Bundles contain saved configurations, folder paths, and variable declarations, but not alert rules, version history, or schedule switches. You can include `dev`, `test`, and `prod` values for non-secret shared variables referenced by the tasks. STX never exports secrets and warns when it masks sensitive fields in scripts.
- **Limits**: Up to 32 MiB per bundle, 1,000 tasks or folders, 1,000 variable declarations, and 64 folder levels.
- **Import**: Click **Import Tasks**, upload the JSON file, and choose a **Target folder**, **Target cluster** (**Leave unbound** by default, or **Keep current bindings** when overwriting), and a **Name conflicts** policy (**Skip**, **Rename**, or **Overwrite**). When preflight finds nothing to write (for example, all conflicting tasks are skipped), the import button stays disabled with a hint to rename, overwrite, or change the target folder; production impact and overwrite risks are highlighted in preflight. Tasks import as drafts with scheduling off, and you can click **View imported tasks** afterward to jump straight to them.
- **Fill missing values**: You can add missing non-secret shared values from the bundle without overwriting existing values. To fill shared secrets during preflight, select a **Target cluster** first. Only administrators can fill production shared secrets.

![Import Tasks dialog: preflight summary, production overwrite warning, redaction notice, and in-place secret filling](/img/screenshots/65-task-bundle-import.png)

For CLI usage, see [CLI reference](../architecture/cli-reference#task-bundles-and-shared-variables).

## Scheduling (lightweight, not production orchestration)

The workbench includes simple **scheduling** (cron). After changing schedule settings, click **Save** for them to take effect; before **Enable scheduling**, the job must have at least one **published version**. When triggered, the latest published content runs—not unsaved drafts.

This is **single-machine lightweight** periodic triggering. For complex workflows, dependencies, and unified alerting, [push the published job to DolphinScheduler](./dolphin-scheduler). Built-in and external schedule both run the published version only.

## Find a job and inspect previous runs

In **Job list**, search by source table name (such as `srch_orders`) or full path (such as `stx_search_e2e.srch_orders`). Even if the task selects tables with a regular expression, you can search for a table by its resolved name.

Open the job’s **Execution Graph** and select a source node. The plan lists tables matched by the selection rules. A checkpoint records assignments or positions for a specific pipeline in that run. Assignment to a reader does not confirm a write to the destination. If the checkpoint contains no columns, STX identifies the schema as coming from the current plan.

When an external job reuses an engine job ID in the same cluster, the list shows the latest run by default. Open the menu showing the job number and start time at the top of job details. Select a run from the history, then open **Events** for that run.

The screenshot shows the canceled run `#48`. Select `#47` to see when the previous run completed its savepoint.

![Run history: external job run #48 selected, with #47 available](/img/screenshots/66-external-job-runs.png)

**Run unconfirmed** means STX is checking the engine’s creation time. You cannot stop or delete the job until STX confirms the run.

## Checkpoint and one-click recovery {#checkpoint-and-one-click-recovery}

When Checkpoint is enabled for a streaming job, after a failure, cancellation, or savepoint stop, you can recover directly from the UI or CLI:

- Toolbar **Recover run** (recovers using the current draft)
- Row-level **Recover** in the bottom job list or the global job list (recovers from that historical instance)

```bash
# Recover with restore mode (auto by default; also accepts checkpoint or savepoint)
stx sync job recover <job-id> --restore-mode auto --confirm

# Stop a running job cleanly with a savepoint
stx sync job cancel <job-id> --savepoint --confirm
```

### Recovery modes and boundaries

Both `POST /api/v1/sync/jobs/:id/recover` and `stx sync job recover` accept `restore_mode` / `--restore-mode` (`auto`, `checkpoint`, or `savepoint`, defaulting to `auto`). In the Web UI recovery dialog, these correspond to **Auto**, **Checkpoint**, and **Savepoint**:

| Engine version / execution mode | Recovery and Savepoint stop behavior |
| :--- | :--- |
| **SeaTunnel 3.0.0 and later** | In `auto` mode, **Savepoint done** jobs restore via `savepoint` (reusing the original job ID), while **Failed** or **Canceled** jobs restore via `checkpoint` from the latest retained Checkpoint (generating a new job ID). If a job originally started from a Savepoint fails or is canceled before completing a new periodic Checkpoint, `auto` inspects the latest completed checkpoint and continues with `savepoint`. Manual `checkpoint` or `savepoint` selection is also supported. |
| **SeaTunnel below 3.0.0 (such as 2.3.13) or unknown version** | Keeps the existing recovery behavior (reusing the original job ID). The Web UI uses automatic recovery only. |
| **Kubernetes Application mode** | Supports Checkpoint restore only (generates a new job ID). Passing `restore_mode=savepoint` returns HTTP `400`. |
| **`local` execution mode** | Rejects Savepoint stop (returns HTTP `400` and leaves job state unchanged) and does not support Checkpoint or Savepoint recovery. |

:::note Prerequisite for recovering canceled jobs from Checkpoint
`checkpoint.retain-after-job-cancelled=true` is an existing SeaTunnel engine setting (not a breaking change in STX). Non-savepoint cancellation deletes the latest checkpoint by default. To recover a normally canceled job from a Checkpoint, enable this setting in the job `env` block **before stopping the job** so a restorable directory remains on disk. Failed and savepoint-stopped jobs retain their checkpoint directories by default; if no restorable directory exists, recovery returns HTTP `409` with the reason.
:::

### Bulk actions in the job list

- **Bulk Savepoint Stop**: Select multiple jobs in the global job list and click **Savepoint Stop** in the bulk bar. STX automatically skips jobs without permission, `local`-mode jobs, non-running jobs, and batch jobs without Checkpoint enabled (`checkpoint.interval > 0`), showing eligible and skipped counts in the confirmation dialog.
- **Bulk Recover**: When clicking **Recover** on a selection, choose the recovery mode and filter by status (**Savepoint done**, **Failed**, **Canceled**) with a live preview of skip reasons.

### Inspecting Checkpoint details

In the workbench, open **Checkpoint** at the bottom. Find a completed checkpoint in the history and click **View details**. In **CK File Detail**, expand **Source objects and schemas**, search for a table, and expand its row to inspect the columns and primary key saved in that checkpoint.

![Checkpoint 1979: source columns, primary key, and Binlog position for pipeline 1](/img/screenshots/14-checkpoint-detail.png)

Checkpoint 1979 on pipeline 1 recorded eight source objects. Searching for `srch_orders` shows seven columns and the primary key `id`. The MySQL CDC Binlog position and lag appear below. File details also show sink-side two-phase commit state. Check the **Checkpoint** tab for trigger and failure counts and duration trends.

Streaming jobs usually need to wait for `checkpoint.interval` before the first checkpoint; **BATCH** does not trigger checkpoints by default (requires `checkpoint.interval > 0`).

## From debugging to running

1. Pick the task's **Execution cluster** from the editor top bar, or open the right **Properties** panel to choose the **Execution Mode** (**Bare-Metal** / **K8s Session** / **K8s Application** / **Local**) and the matching online cluster or **Application Template** below (filtered by mode, with ephemeral instances excluded). Under **K8s Application**, expand **Application overrides** to inspect template defaults, override workers, slots, memory, CPU, or max deadline per task, or click **Reset defaults** to inherit template values again.  
2. Create or open a job → insert fragments such as `MySQL-CDC` / `Jdbc` or a full `job` template from **Curated**, or choose a plugin under **Plugin defaults**.
3. Edit parameters with hover docs and enum completion; put passwords in secret variables.  
4. **Test connection** → **DAG** to verify execution graph and table creation → **Preview** sample rows (you can **Save** at any time).
5. Click **Run** to execute the current draft. Publish it when you want to schedule it. For streaming jobs, view position and lag on the Checkpoint page; for Kubernetes jobs, filter Pod logs by Master / Worker role in job details, and for Application jobs, also inspect **K8s events**.

New jobs default to a `FakeSource` → `Console` skeleton so you can practice editing and preview. You can also [install a Standalone cluster](../host-cluster/clusters/standalone) or [deploy a Kubernetes Session cluster](../host-cluster/clusters/k8s-session) for integration testing. On physical/VM clusters, download and install missing connector JARs from the [Plugin Marketplace](../packages-plugins/plugin-marketplace); on Kubernetes clusters, update connectors via image upgrade.

For CLI usage, see [STX CLI](../architecture/cli). For cluster onboarding and mode selection, see [Overview & choosing a mode](../host-cluster/overview) and [Cluster management](../host-cluster/cluster-management).
