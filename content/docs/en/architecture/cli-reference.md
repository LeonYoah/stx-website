---
title: CLI reference
sidebar_label: CLI reference
description: Task-oriented STX CLI command reference covering clusters, sync jobs, monitoring, alerts, diagnostics, and Kubernetes operations.
---

This page organizes common `stx` subcommands by workflow. Read-only queries and prechecks are R0 (no `--confirm` needed); write commands require `--confirm`. Because commands evolve across releases, treat `stx capability list` and `stx <subcommand> --help` as the authoritative source for your environment.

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

- **Job list sorting**: `stx sync job list --sort` (and `GET /api/v1/sync/jobs?sort=`) accepts `attention`, `started_at`, `created_at`, `finished_at`, `duration`, `read_total`, `write_total`, `read_rate`, and `write_rate` (`rate` aliases `write_rate`). `sort=cdc_delay` has been removed and returns HTTP `400` (`unsupported sort`).
- **Stop and recovery boundaries**: `stx sync job cancel --savepoint` rejects `local`-mode jobs with HTTP `400` and leaves job state unchanged. `stx sync job recover --restore-mode` accepts `auto` (default), `checkpoint`, or `savepoint`; on SeaTunnel 3.0.0+, failed or canceled jobs default to restoring from the latest retained Checkpoint with a new job ID, and Kubernetes Application mode rejects `savepoint` with HTTP `400`.
- **Production protection and wait API (`main` branch, post-v1.8.0)**:
  - Submitting, scheduling, recovering, or pushing an unpublished task to a production cluster returns HTTP `409` with `PRODUCTION_PUBLISH_REQUIRED`.
  - `GET /api/v1/sync/jobs/:id/wait` supports long polling (`timeout` default 25s, max 30s, plus `since_status` and `since_updated_at`). `GET /api/v1/sync/jobs/:id?watch=0` reads status without marking the job watched and supports `ETag` / `304 Not Modified`.
  - `submit --wait` and `recover --wait` add `--log-mode=stream|on-failure|summary` (default `stream`; `--no-follow-logs` aliases `summary`).
  - Per-cluster submit rate limiting returns HTTP `429`, `Retry-After`, and `SYNC_SUBMIT_RATE_LIMITED`. Server defaults are `sync.submit_rate_limit_per_cluster` (30) and `sync.submit_burst_per_cluster` (60).

## Task bundles and shared variables {#task-bundles-and-shared-variables}

The commands and flags below are added on the `main` branch (post-v1.8.0):

```bash
# Export a JSON v1 task bundle (pick --ids or --all; shared variable values are omitted)
stx sync bundle export --ids 4,8 -o tasks.json
stx sync bundle export --all -o all-tasks.json

# Preflight and import (--conflict: skip, rename, or overwrite; writes drafts only)
stx sync bundle preflight -f tasks.json --cluster 2 --conflict rename --json
stx sync bundle import -f tasks.json --cluster 2 --conflict rename --confirm --json

# Manage shared variables per environment (--env: dev, test, prod, or empty for common default)
stx sync variable list --env prod
stx sync variable create --key DEFAULT_BATCH --value 1000 --env prod --type string --confirm
stx sync variable update 1 --value 2000 --env dev --confirm
stx sync variable replace --request-file values.json --confirm

# DolphinScheduler tenant listing and push (bound updates lock connection and project)
stx sync scheduler connection tenants 1
stx sync task dolphin push 12 --new-workflow --workflow-name stx-orders \
  --tenant-code default --schedule-cron '0 2 * * *' \
  --schedule-timezone Asia/Shanghai --schedule-online=true --confirm
```

- **Bundle endpoints and limits**: Backed by `POST /api/v1/sync/bundles/export`, `preflight`, and `import`. Limits are 8 MiB, 1,000 tasks or folders, 1,000 variable declarations, and 64 folder levels.
- **Shared variable permissions**: Writing common default or `prod` values requires an administrator; unauthorized writes return HTTP `403` and `SYNC_GLOBAL_VARIABLE_PERMISSION_DENIED`. Valid `--type` values on `create` are `string` and `secret`.

## Alerts and monitoring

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
