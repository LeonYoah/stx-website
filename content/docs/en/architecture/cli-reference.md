---
title: CLI reference
sidebar_label: CLI reference
description: Task-oriented STX CLI command reference covering clusters, sync jobs, monitoring, alerts, diagnostics, and Kubernetes operations.
---

Use `stx capability list` to check available operations and `stx <subcommand> --help` to inspect flags. Read-only queries run directly. Writes require `--confirm`.

## Minimal getting-started path

```bash
# 1. Verify STX HTTP API reachability
curl -sS http://10.0.0.10:17800/api/v1/health

# 2. Sign in
stx login --server http://10.0.0.10:17800 --username admin

# 3. Read-only checks
stx whoami
stx host list --output table
stx cluster list --output table

# 4. Write action (requires --confirm)
stx cluster create --name demo --deployment-mode hybrid --version 2.3.13 --confirm
```

## Clusters and sync jobs

```bash
# Cluster health, nodes, and logs
stx cluster health list --output table
stx cluster get 6
stx cluster node list 6 --output table
stx cluster status get 6
stx cluster node logs 6 1 --lines 100 --mode tail

# Job listings, logs, live status, stop, and recovery
stx sync job list --status FAILED --sort started_at --order desc --output table
stx sync job logs 1842 --lines 40
stx sync job realtime 1842 --window_ms 180000
stx sync job checkpoint 1842
stx sync job list --source-table srch_orders
stx sync job source-metadata 6 --pipeline-id 1 --checkpoint-id 1979 --source-index 0
stx sync job cancel 1842 --savepoint --confirm
stx sync job recover 1842 --restore-mode auto --confirm

# Pre-release task checks (read-only)
stx sync task validate <task-id>
stx sync task test-connections <task-id>
stx sync task preview-savemode <task-id>

# Dashboard cluster JVM / GC and host metrics
stx dashboard home clusters --cluster_id 6 --range 1h
stx dashboard home cluster-detail --cluster_id 6 --group jvm --range 6h
stx dashboard home hosts --range 6h
```

### Find jobs by source table

`--source-table` matches source tables only. Use `--keyword` for a partial match on a source table, sink table, task name, or job name, or an exact match on an engine or platform job ID.

You can search by a resolved table name even if the task uses a regular expression. The source node’s plan shows which tables matched, not whether any rows reached the sink.

**Inspect a checkpoint**: `stx sync job source-metadata` reads source objects and columns from completed checkpoints. Here `6` is the STX job ID and `--source-index 0` selects the first source. Always include `--pipeline-id` with `--checkpoint-id`. Runtime reads are unavailable for local and Kubernetes execution modes.

The equivalent `GET /api/v1/sync/jobs/:id/source-metadata` uses underscores in query parameters, for example `?pipeline_id=1&checkpoint_id=1979&source_index=0`.

### Job sorting and recovery

- **Job list sorting**: `stx sync job list --sort` (and `GET /api/v1/sync/jobs?sort=`) accepts `attention`, `started_at`, `created_at`, `finished_at`, `duration`, `read_total`, `write_total`, `read_rate`, and `write_rate` (`rate` aliases `write_rate`).
- **Stop and recovery boundaries**: `stx sync job cancel --savepoint` rejects `local`-mode jobs with HTTP `400` and leaves job state unchanged. `stx sync job recover --restore-mode` accepts `auto` (default), `checkpoint`, or `savepoint`; on SeaTunnel 3.0.0+, failed or canceled jobs default to restoring from the latest retained Checkpoint with a new job ID, and Kubernetes Application mode rejects `savepoint` with HTTP `400`.

## Submit and wait {#submit-and-wait}

Each cluster allows 30 submissions per second by default, with a burst limit of 60. When rate-limited, the CLI waits and retries automatically up to eight times. If your API client receives HTTP 429, wait the number of seconds in the `Retry-After` header before retrying.

`stx sync task submit 12 --wait --confirm` submits published task 12 and waits for its terminal state. On interruption (`Ctrl+C`, `SIGTERM`) or when an external scheduler kills the process tree, the CLI's detached guard process requests cancellation on STX Server without requiring scheduler API access or tokens: **batch jobs are canceled** and **streaming jobs stay running** by default, covering both the in-flight submit window (before the submit response returns) and the active wait window. When a retry takes over the same `--external-ref`, stale cancel requests from the earlier run are ignored so the active job is not stopped by mistake.

| Flag | Default | Behavior |
| :--- | :--- | :--- |
| `--close-job` | `true` for batch, `false` for streaming | Controls whether interruption, scheduler termination, or an explicit `--timeout` cancels the engine job. Pass `--close-job=false` to keep a batch job running, or `--close-job=true` to cancel a streaming job too (verify final status with `stx sync job get <job-id>`) |
| `--timeout <duration>` | Unlimited | Optional `--wait` ceiling such as `6h`. Exits with code `8` on timeout and requests cancellation only when `--close-job=true` |
| `--unreachable-timeout <duration>` | `15m` | Continuous retry window with backoff when STX Server is temporarily unreachable, restarting, or returning transient `408`/`429`/`5xx` errors during `--wait`. Exits with code `7` when exceeded **without cancelling** the running engine job |
| `--observation-timeout <duration>` | `0` | Exit limit when engine status observation stays `stale`. Default `0` warns after 3 minutes and keeps waiting; an explicit positive duration exits with code `8` **without cancelling** the running engine job |
| `--log-mode` | `stream` | Wait-time log mode: `stream`, `on-failure`, or `summary` (`--no-follow-logs` aliases `summary`). Available on `submit --wait`, `preview --wait`, and `recover --wait` |

If your scheduler worker runs inside a minimal container image, install `pstree` (typically from the `psmisc` package) so the scheduler can terminate task process trees cleanly. When upgrading STX, upgrade STX Server first and then update the `stx` CLI on workers.

## Task bundles and shared variables {#task-bundles-and-shared-variables}

Choose `--ids` or `--all`. Add `--include-variable-values` to export the `dev`, `test`, and `prod` values of non-secret shared variables referenced by the selected tasks. Secrets are never exported. On import, `--import-variable-values` adds missing values without overwriting existing ones.

Tasks import as unbound drafts by default. To bind them, add `--cluster 2` to both preflight and import. For name conflicts, choose `skip`, `rename`, or `overwrite`. Select a target cluster before filling shared secrets in the [Web UI](../workbench/overview#task-bundle-migration). Only administrators can fill production shared secrets.

```bash
stx sync bundle export --ids 4,8 --include-variable-values -o tasks.json
stx sync bundle preflight -f tasks.json --conflict rename --import-variable-values --json
stx sync bundle import -f tasks.json --conflict rename --import-variable-values --confirm --json
```

When creating a shared variable, set `--env` to `dev`, `test`, or `prod`. Use `--type string` or `--type secret`. Tasks use only the value for the target cluster’s environment. Only administrators can write `prod` values.

```bash
stx sync variable list --env dev
stx sync variable create --key DEFAULT_BATCH --value 1000 --env dev --type string --confirm
stx sync variable update 1 --value 2000 --env dev --confirm
stx sync variable replace --request-file values.json --confirm
```

## Test a connection and push to DolphinScheduler

Before saving a connection, test it with the Open API token in `DOLPHIN_TOKEN`. The test does not save settings. For an existing connection, pass its ID instead.

```bash
stx sync scheduler connection test \
  --base-url http://10.0.0.30:12345/dolphinscheduler --token "$DOLPHIN_TOKEN"
stx sync scheduler connection test --connection-id 1
stx sync scheduler connection tenants 1
```

For both the first dry run and the first push, pass `--connection-id` and either `--new-workflow` or `--workflow` with an existing workflow code. If the connection has no default project, include `--project-code` in both commands. The CLI requires `--confirm` even for a dry run, but `--dry-run` does not change the workflow.

This example uses saved connection 1 and project 1001 to create a workflow for published task 12. To reuse workflow 2002, replace `--new-workflow --workflow-name stx-orders` with `--workflow 2002` in both commands. See [DolphinScheduler](../workbench/dolphin-scheduler#cli) for more examples.

```bash
stx sync task dolphin push 12 --connection-id 1 --project-code 1001 \
  --new-workflow --workflow-name stx-orders --dry-run --confirm
```

After reviewing the dry run, push the change:

```bash
stx sync task dolphin push 12 --connection-id 1 --project-code 1001 \
  --new-workflow --workflow-name stx-orders --confirm
```

## Alerts and monitoring

`stx monitoring platform` and `GET /api/v1/monitoring/platform` default to the last hour. Use `--range 6h` (API: `?range=6h`) for the last six hours, or specify `--start` and `--end` (`start` and `end` in the API). Setting `start` overrides `range`. If you omit `end`, the window ends at the current time.

```bash
stx monitoring platform
stx monitoring platform --range 6h
stx monitoring platform --start 2026-12-30T08:00:00Z --end 2026-12-30T09:00:00Z
```

```bash
# Monitoring overviews
stx monitoring overview get
stx monitoring cluster overview get 6

# Alert instances
stx monitoring alert-instance list --output table
stx monitoring alert-instance ack <id> --note checked --confirm
stx monitoring alert-instance silence <id> --duration-minutes 30 --confirm
stx monitoring alert-instance close <id> --note resolved --confirm

# Rule catalog
stx monitoring alert-rule catalog

# Notification channels and routes
stx monitoring notification-channel list
stx monitoring notification-route list
```

Notification routes match channels by `source_type` (`platform_health` / `metric` / `job`). Pass the request JSON file as shown in `--help` along with `--confirm` for channel or route writes.

## Diagnostics, inspections, and debugging

```bash
# Registered diagnostic resources and inspection history
stx diagnostics resource list --output table
stx diagnostics inspection list --cluster_id 6 --page_size 20 --output table
stx diagnostics inspection get <id>

# Trigger an inspection or diagnostic resource (writes require --confirm)
stx diagnostics inspection run --cluster-id 6 --confirm
stx diagnostics resource run thread_dump --cluster-id 6 --node-id 6 --confirm

# Auto-inspection policies (example: trigger when a rule fires)
stx diagnostics auto-policy create --cluster-id <id> --name <name> --condition ALERT_FIRING --alert-rule-key <rule_key> --confirm
stx diagnostics auto-policy update <id> --alert-rule-key <rule_key> --confirm

# Process profiling (admin only, off by default; enable in server config)
stx debug pprof <name>
```

Check supported profile types and flags with `stx debug pprof --help`.

## Offline assets and system upgrade

Because the default CLI request timeout is `30s`, raise `STX_TIMEOUT` when uploading large offline bundles or driver JARs:

```bash
# Export and download a SeaTunnel offline asset bundle
stx package offline-bundle list
stx package offline-bundle create 2.3.13 --include-plugins --confirm
stx package offline-bundle download <bundle-id> --file ./stx-seatunnel-offline-2.3.13.tar.gz

# Import an offline asset bundle (upload over HTTP, or import a file already placed in offline-bundles/)
STX_TIMEOUT=10m stx package offline-bundle import ./stx-seatunnel-offline-2.3.13.tar.gz --confirm
stx package offline-bundle import --local stx-seatunnel-offline-2.3.13.tar.gz --confirm

# Upload an individual SeaTunnel runtime/source archive or custom plugin driver
STX_TIMEOUT=10m stx package upload ./apache-seatunnel-2.3.13-bin.tar.gz --version 2.3.13 --confirm
STX_TIMEOUT=10m stx package source upload 2.3.13 ./apache-seatunnel-2.3.13-src.tar.gz --confirm
STX_TIMEOUT=5m stx plugin dependency upload jdbc ./mysql-connector-j-8.0.33.jar --seatunnel-version 2.3.13 --confirm

# STX self-upgrade: inspect status, import or scan /opt/stx/data/self-upgrade/, rehearse and apply
stx self-upgrade status
STX_TIMEOUT=10m stx self-upgrade import ./stx-upgrade-v1.8.0-linux-amd64.tar.gz --confirm
stx self-upgrade stage scan --file stx-upgrade-v1.8.0-linux-amd64.tar.gz --confirm
stx self-upgrade execute --mode dry_run --confirm
stx self-upgrade execute --mode apply --confirm

# Sync outdated stx-agent nodes, or refresh companion JARs (stx-java-proxy / stx-preview-sink) on same version
stx self-upgrade rollout-agents --confirm
stx self-upgrade rollout-agents --sync-jars --confirm
```

When upgrading from an earlier release that still requires a check before offline import, run `stx self-upgrade check --force-latest v1.8.0` before `import`.

## Kubernetes management

### 1. Inspect kubeconfig and probe credentials

```bash
stx host inspect-kubeconfig --kubeconfig @~/.kube/config
stx host test-k8s --request-file k8s-draft.json
```

### 2. Register hosts, configure agent endpoints, and inspect namespaces

```bash
# Register the hosting cluster in-place
stx host k8s local
stx host k8s local register --confirm

# Configure external VM stx-agent endpoints and sync outdated probes
stx host agent-endpoint get
stx host agent-endpoint set --external-url https://stx.example.com --grpc-addr 10.0.0.30:30890 --confirm
stx self-upgrade rollout-agents --confirm

# Register external K8s hosts and scan namespace objects
# --kind: secrets | all_secrets | serviceaccounts | pvcs | configmaps | sa_pull_secrets
stx host create --request-file k8s-host.json --confirm
stx host test-connection <host-id>
stx host k8s-namespaces <host-id>
stx host k8s-namespace-objects <host-id> seatunnel --kind configmaps
stx host k8s-namespace-objects <host-id> seatunnel --kind sa_pull_secrets --sa default
stx host k8s-discover <host-id> --k8s-namespace seatunnel
```

### 3. Container registries (writes are admin-only)

```bash
stx package registry list
stx package registry probe --host harbor.example.com --username robot --password-stdin
stx package registry create --host harbor.example.com --default-repo bigdata/seatunnel --username robot --password-stdin --confirm
stx package registry test <registry-id>
stx package registry tags <registry-id> --repo bigdata/seatunnel
```

### 4. Kubernetes Session clusters

```bash
# --component: master | worker | hybrid
stx cluster k8s-precheck --host-id <host-id> --namespace seatunnel
stx cluster kubernetes-create --request-file k8s-cluster.json --confirm
stx cluster k8s-pods <cluster-id>
stx cluster k8s-pod-logs <cluster-id> <pod-name> --tail-lines 200 --mode tail   # tail (default) | head
stx cluster k8s-pod-logs-download <cluster-id> <pod-name> --file ./pod.log
stx cluster k8s-scale <cluster-id> --component worker --replicas 3 --confirm
stx cluster k8s-rollout-restart <cluster-id> --component worker --confirm
stx cluster k8s-upgrade-image <cluster-id> --image apache/seatunnel:3.1.1 --target-version 3.1.1 --confirm
stx cluster k8s-configmap <cluster-id>
stx cluster k8s-configmap-update <cluster-id> seatunnel.yaml --content-file seatunnel.yaml --restart --confirm
stx cluster k8s-java-proxy-retry <cluster-id> --confirm
```

### 5. Kubernetes Application templates and cleanup

```bash
# --scope: managed (default) | persistent | session | app_templates | app_instances | all
stx cluster list --scope app_templates
stx cluster k8s-app-precheck --host-id <host-id> --k8s-namespace seatunnel --service-account seatunnel-application
stx cluster k8s-app-template-create --request-file app-template.json --confirm
stx cluster k8s-app-template-update <template-id> --worker-count 2 --confirm
stx cluster k8s-config-defaults <template-id>
stx cluster k8s-app-config-reset <template-id> --file-name hazelcast-worker.yaml --confirm
stx cluster k8s-applications <template-id>

# Submit jobs, stream/download logs, and view scheduling events
stx sync task submit <task-id> --application-overrides-file overrides.json --confirm
stx sync job logs <job-id> --offset 0 --limit-bytes 65536
stx sync job logs-download <job-id> --role master --file ./job-master.log
stx sync job k8s-events <job-id>

# Clean up finished ephemeral Application instances
stx cluster k8s-ephemeral-cleanup --confirm
stx cluster k8s-ephemeral-cleanup --parent-cluster-id <template-id> --older-than-hours 24 --confirm
stx cluster k8s-ephemeral-cleanup --all --delete-k8s-jobs --confirm
```

See [Kubernetes hosts](../host-cluster/hosts/kubernetes), [Kubernetes Session](../host-cluster/clusters/k8s-session), and [Kubernetes Application](../host-cluster/clusters/k8s-application) for RBAC and runtime details.

## Audit log queries

```bash
stx audit list --client_type cli --size 50 --output table
stx audit get <audit-id>
stx audit command list --request_id <request_id> --output table
```

## Next steps

- Review login namespaces and risk tiers: [STX CLI](./cli)
- Use STX with AI Agents: [AI Agent & Skill](./ai-agent-skill)
- Understand processes and default ports: [System architecture](./overview)
