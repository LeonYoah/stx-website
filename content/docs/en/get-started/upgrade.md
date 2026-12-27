---
title: Upgrade STX
sidebar_label: Upgrade guide
description: Upgrade STX Server and stx-agent from the Web UI, Docker Compose, Helm, or install script, plus version-specific upgrade notes and breaking changes.
---

There are four ways to upgrade STX: **Web UI System Upgrade** (recommended for physical/VM installs), **Docker Compose** for Docker installs, **Helm** for Kubernetes installs, or re-running the install script.

:::tip SeaTunnel workloads stay running
STX self-upgrade only restarts STX control plane, frontend, `stx-agent`, and `stx-java-proxy`. **SeaTunnel clusters and running jobs are never stopped or restarted.** Back up `config.yaml` and `data/` before upgrading.
:::

## Option 1: Web UI online / offline self-upgrade (recommended)

For bare-metal / VM installs. Sign in to the Web UI with an **administrator** account.

### 1. Open System Upgrade

Click the **Profile** icon on the right side of the bottom dock, scroll to the bottom of the dialog, and click **Check for updates** to open the **System Upgrade** page:

![System Upgrade entry: click Profile on the bottom dock, scroll down, and click Check for updates](/img/screenshots/51-self-upgrade-entry.png)

### 2. Follow the four upgrade steps

![System Upgrade four-step guide: check for updates, stage assets, dry run or start upgrade, verify node agent versions](/img/screenshots/52-self-upgrade-steps.png)

1. **Check version**: For online upgrades, click **Check for updates** in the top-right corner to inspect the current version and latest available release. In pure air-gapped environments, skip the online check and go straight to **Offline import** in step 2.
2. **Stage assets**:
   - **Online**: Select **Online download** and click **Download to local cache**.
   - **Offline / slow network**: Switch to **Offline import** and drop or select a `stx-upgrade-*.tar.gz` / `.tgz` / `.zip` self-upgrade bundle (if the filename does not contain a version, fill in the target version field). Alternatively, copy the archive to `/opt/stx/data/self-upgrade/` (or `./data/self-upgrade/` relative to the STX Server working directory) and use **Server directory scan** to stage it without uploading through the browser.
   - Wait until control plane, `stx-agent`, `stx-java-proxy`, `stx-preview-sink.jar`, and frontend bundle all show **Ready**.
3. **Run upgrade**:
   - Optionally click **Dry run (no changes)** first to verify the workflow without touching binaries or processes.
   - Click **Start upgrade**, review the target version and nodes in the confirmation dialog, and confirm.
   - If the new version fails to start, STX rolls back automatically. Offline managed hosts upgrade automatically once they reconnect.
4. **Verify**: The Web UI reconnects automatically after ~3–5 seconds. Check **Agent version per node** to confirm every managed host matches the control plane, and inspect **Upgrade history** at the bottom if needed. If all `stx-agent` versions already match the control plane but you need to refresh `stx-java-proxy` and `stx-preview-sink.jar` on managed hosts, click **Sync companion JARs** (or run `stx self-upgrade rollout-agents --sync-jars --confirm`).

### Download the offline self-upgrade bundle {#download-offline-self-upgrade-bundle}

GitHub Releases ships two different offline archive types whose **internal directory layouts are incompatible**. Pick the right bundle for your workflow:

| Bundle type | Where to use | Filename pattern (with `latest` alias) | Contents |
| :--- | :--- | :--- | :--- |
| **Offline self-upgrade bundle** | Web UI **System Upgrade → Offline import** or `stx self-upgrade import` | `stx-upgrade-v<version>-linux-{amd64,arm64}.tar.gz`<br/>Alias: `stx-upgrade-linux-{amd64,arm64}.tar.gz` | Flat root with `stx`, `bin/` scripts, `lib/agent/`, `lib/stx-java-proxy-*.jar`, `lib/stx-preview-sink.jar`, and `frontend/` |
| **Full offline install bundle** | Fresh air-gapped install or Option 4 `./install.sh` overwrite | `stx-v<version>-linux-{amd64,arm64,amd64-centos7}-offline.tar.gz`<br/>Alias: `stx-offline-linux-{amd64,arm64,amd64-centos7}.tar.gz` | `stx-*-offline/packages/` layout, additionally bundling the offline Node runtime (no JDK) |

:::warning Do not mix up the full offline bundle
Do not upload a full offline install bundle (`stx-offline-*.tar.gz` or `stx-*-offline.tar.gz`) into **System Upgrade → Offline import**—the directory layout differs and assets will not be detected. If you already downloaded a full offline install bundle, unpack it and run `./install.sh` as shown in [Option 4](#option-4-install-script-in-place-upgrade). CentOS 7 (glibc 2.17) incremental self-upgrades use `stx-upgrade-v<version>-linux-amd64.tar.gz` directly (Go binaries are statically linked and existing Node is kept); use the `centos7` full offline bundle only for fresh installs or Node updates.
:::

Download the target self-upgrade bundle and verify its checksum on a networked host (`v1.8.0` `amd64` example; swap `arm64` if needed, or use a proxy prefix from [download mirrors](./deployment-options#download-mirrors)):

```bash
F=stx-upgrade-v1.8.0-linux-amd64.tar.gz
U=https://github.com/LeonYoah/stx/releases/download/v1.8.0/$F
wget "$U"
wget "$U.sha256"
echo "$(cat $F.sha256)  $F" | sha256sum -c -

# Fixed-name URL that always resolves to the latest stable release:
# https://github.com/LeonYoah/stx/releases/latest/download/stx-upgrade-linux-amd64.tar.gz
```

### Slow networks: server directory scan and CLI

When browser uploads to the STX install machine are slow or unreliable, expand the manual guide under **Offline import**, or stage the upgrade directly on the STX install machine:

1. **Server directory scan (recommended)**: Copy `stx-upgrade-v1.8.0-linux-amd64.tar.gz` via `scp` into `/opt/stx/data/self-upgrade/` (or `./data/self-upgrade/v1.8.0/`), refresh the scan panel under **System Upgrade → Offline import** and click **Stage directly**, or run:

   ```bash
   stx self-upgrade stage scan --file stx-upgrade-v1.8.0-linux-amd64.tar.gz --confirm
   stx self-upgrade execute --mode dry_run --confirm
   stx self-upgrade execute --mode apply --confirm
   ```

2. **Local CLI import and upgrade** (increase `STX_TIMEOUT` for large bundles):

   ```bash
   STX_TIMEOUT=10m stx self-upgrade import ./stx-upgrade-v1.8.0-linux-amd64.tar.gz --confirm
   stx self-upgrade execute --mode dry_run --confirm
   stx self-upgrade execute --mode apply --confirm
   ```

:::note Upgrading from older releases
When upgrading from an earlier release that still requires checking for updates before offline import, run `stx self-upgrade check --force-latest v1.8.0` before `import`, or use Option 4 (`sudo ./install.sh`) with the full offline bundle.
:::

## Option 2: Docker Compose upgrade

On Docker deployments, the **System Upgrade** page automatically detects container mode and displays the host upgrade command. Run on the STX install host:

```bash
docker compose pull
docker compose up -d --remove-orphans
```

The new container image bundles matching dual-arch `stx-agent`, `stx-java-proxy`, and `stx-preview-sink.jar` assets inside the control plane, but recreating containers does **not** automatically push upgrades to connected physical/VM hosts. If your Docker-hosted STX manages physical/VM hosts, open **System Upgrade** after restart and click **Sync outdated Agents** (or **Sync companion JARs** when Agent versions already match), or run `stx self-upgrade rollout-agents --confirm` / `--sync-jars`.

### Offline Docker Compose upgrade

1. On a networked host, pull and save the target images (also include `mysql:8.4` or `postgres:16-alpine` when using a bundled DB whose tag changes):

   ```bash
   docker pull ghcr.io/leonyoah/stx-backend:v1.8.0
   docker pull ghcr.io/leonyoah/stx-frontend:v1.8.0
   docker save -o stx-images-v1.8.0.tar \
     ghcr.io/leonyoah/stx-backend:v1.8.0 \
     ghcr.io/leonyoah/stx-frontend:v1.8.0
   ```

2. Transfer the tar archive to the offline STX install host and run `docker load -i stx-images-v1.8.0.tar` (or push to a private registry).
3. Pin the tag in `docker/.env` (for example `STX_IMAGE_TAG=v1.8.0`, and `STX_IMAGE_REGISTRY=harbor.example.com/stx` when using a private registry) instead of relying on `latest`.
4. Run `docker compose up -d --remove-orphans` from `docker/`.

## Option 3: Kubernetes (Helm) upgrade

When STX runs inside Kubernetes via Helm, in-app control-plane self-upgrade is disabled; the **System Upgrade** page automatically detects Kubernetes mode and directs you to upgrade via Helm. Export your custom values first and run `helm upgrade` (auth and built-in database Secrets are preserved automatically):

```bash
# Recommended: export current overrides and upgrade (<version> without leading "v")
helm get values stx -n stx -o yaml > stx-values.yaml
helm upgrade stx oci://ghcr.io/leonyoah/charts/stx --version <version> \
  -n stx -f stx-values.yaml

# Or single-step upgrade (requires Helm ≥ 3.14)
helm upgrade stx oci://ghcr.io/leonyoah/charts/stx --version <version> \
  -n stx --reset-then-reuse-values

# Air-gapped / private registry upgrade using the GitHub Release chart tarball (keep image.registry etc. in stx-values.yaml)
helm upgrade stx ./stx-1.8.0.tgz -n stx -f stx-values.yaml
```

- Download the offline chart archive from GitHub Releases (note the release tag carries `v`, while the chart filename does not): `https://github.com/LeonYoah/stx/releases/download/v1.8.0/stx-1.8.0.tgz` (plus `.sha256`).
- Avoid `--reuse-values`: it skips newly introduced default keys in the updated chart and can cause template rendering errors.
- `image.tag` follows the chart's `appVersion` automatically—do not pass `--set image.tag=<version>` during normal upgrades.
- **Automatic Kubernetes component reconciliation**: After the upgraded control plane starts, STX reconciles managed `stx-java-proxy` Deployments and already-mounted preview-sink ConfigMaps by checksum. Existing Kubernetes Session clusters created before `stx-preview-sink.jar` mounting must be rolling-restarted once in a maintenance window to attach the JAR and enable Workbench data preview.
- **Sync external physical / VM `stx-agent` hosts**: The updated image bundles matching dual-arch `stx-agent`, `stx-java-proxy`, and `stx-preview-sink.jar`. If your Kubernetes-hosted STX also manages external physical/VM hosts, open **System Upgrade** after `helm upgrade` and click **Sync outdated Agents** (or **Sync companion JARs** when Agent versions already match; CLI `stx self-upgrade rollout-agents --confirm` / `--sync-jars`) to update online nodes in place (offline nodes catch up on reconnect) without interrupting SeaTunnel jobs.

## Option 4: Install script in-place upgrade {#option-4-install-script-in-place-upgrade}

If the Web UI is unavailable or you are upgrading from an older release without self-upgrade, re-run the one-line installer (see [Quick Start](./quick-start)), or unpack the new [full offline install bundle](./deployment-options#offline-install) (`stx-v<version>-linux-{amd64,arm64,amd64-centos7}-offline.tar.gz`) and run `sudo ./install.sh`:

- The script stops the existing service, preserves `config.yaml` and `data/`, and restarts STX.
- Running `install.sh` updates only the **STX install machine** and local staging files—it does **not** automatically upgrade `stx-agent`, `stx-java-proxy`, or `stx-preview-sink.jar` on managed physical/VM hosts.
- Sign in to the Web UI afterward (the Host Management page shows a reminder banner if any hosts lag behind the control plane), open **System Upgrade** and click **Sync outdated Agents** (or **Sync companion JARs** when versions already match; CLI `stx self-upgrade rollout-agents --confirm` / `--sync-jars`), and verify dashboards, alerts, and node status.

## Version-specific upgrade notes

### Upgrading to `main` (post-v1.8.0)

`v1.8.0` remains the latest official release. When upgrading from `main` or the next release, note these changes:

| Category | Change | Details |
| :--- | :--- | :--- |
| **Schema (rollback limit)** | Composite unique index on shared variables `(key, env)` | `sync_global_variables` adds `env` (empty string means common default). Migration creates `uidx_sync_variable_key_env` before dropping the legacy single-key index; existing secrets are untouched. **Once duplicate keys exist across environments, older versions cannot roll back directly to the single-key unique index.** |
| **Behavior** | Production publish protection and permissions | Submitting, scheduling, recovering, or pushing an unpublished task to production returns HTTP `409` with `PRODUCTION_PUBLISH_REQUIRED`. Writing common default or `prod` shared variables requires an administrator (HTTP `403` otherwise). |
| **Scheduling and limits** | Long polling, leases, and submit rate limits | Adds `SyncClusterReconcileLease` for per-cluster reconciliation sharding, `GET /api/v1/sync/jobs/:id/wait` long polling, and per-cluster submit rate limits (`sync.submit_rate_limit_per_cluster` default 30, `sync.submit_burst_per_cluster` default 60; returns HTTP `429` with `SYNC_SUBMIT_RATE_LIMITED`). |

### Upgrading to v1.8.0

| Category | Change | Details |
| :--- | :--- | :--- |
| **Breaking change** | Savepoint stop rejected for `local` mode | `local`-mode jobs no longer accept Savepoint stop. The request returns HTTP `400` and the job state stays unchanged. |
| **Breaking change** | `sort=cdc_delay` removed from job list | Passing `sort=cdc_delay` to `GET /api/v1/sync/jobs` or `stx sync job list` now returns HTTP `400` (error contains `unsupported sort`). The Web UI keeps the CDC delay column and hover details, and old bookmarks fall back to `started_at desc`. |
| **Reverse proxy** | Subpaths and Nginx `X-Forwarded-Prefix` | The same standalone bundle supports both root and subpaths such as `/stx` or `/platform/data/stx` without rebuilding or adding subpath configuration. Gateways that preserve a `/stx`-suffixed prefix are detected automatically; when Nginx `proxy_pass` ends with `/` and strips the prefix, set `proxy_set_header X-Forwarded-Prefix /stx;` (or the full nested external prefix) in the frontend `location`; see [Reverse proxy and subpath deployment](./deployment-options#reverse-proxy-subpath). |
| **New feature (non-breaking)** | SeaTunnel 3.0+ Checkpoint restore | Failed or canceled jobs can restore from the latest retained Checkpoint (generating a new job ID). The recover API and `stx sync job recover` add `restore_mode` / `--restore-mode` (`auto` / `checkpoint` / `savepoint`, default `auto`); see [Debug workbench · Checkpoint and one-click recovery](../workbench/overview#checkpoint-and-one-click-recovery). Note: `checkpoint.retain-after-job-cancelled=true` is an existing SeaTunnel setting (not a breaking change); non-savepoint cancellation deletes checkpoints by default, so enable it before stopping if you need to recover canceled jobs. |

### Upgrading to v1.5.0 (from v1.4.0 or earlier)

Starting in `v1.5.0`, monitoring is built into STX Server and no longer requires external Prometheus / Alertmanager / Grafana:

| Change | Details |
| :--- | :--- |
| Monitoring stack | Prometheus, Alertmanager, and Grafana are no longer required; collection, storage, query, and alert evaluation run inside STX Server. Pass `--remove-orphans` with Docker Compose to clean up old monitoring containers. |
| Data directory | Monitoring data is stored under `data/tsdb` (or mounted `data/stx/tsdb` in Docker) and pruned by size only by default. See [capacity and retention](../alerts-diagnostics/builtin-monitoring#capacity-and-retention). |
| Historical data | Legacy external monitoring metrics are not migrated automatically. The old `observability/` directory is left untouched and can be deleted manually once confirmed unnecessary. |
| Config & start flags | Legacy `observability.prometheus` / `alertmanager` / `grafana` / `remote_ingest` config sections are ignored. `--observability` on `bin/start.sh` / `bin/stop.sh` is kept as a no-op; use `observability.enabled` in `config.yaml`. |
| Install script flags | `--with-observability`, `--prometheus-port`, `--alertmanager-port`, and `--grafana-port` were removed and now error if passed. Remove them from automation scripts. |
| External alert ingest | `POST /api/v1/monitoring/alertmanager/webhook` was removed (returns 404). Outbound webhook/email notifications from STX are unaffected. |

<details class="docs-details">
<summary>View removed v1.5.0 monitoring endpoints (for integrations)</summary>

Removed endpoints in `v1.5.0`:

- `GET /api/v1/monitoring/prometheus/discovery`
- `GET /api/v1/monitoring/prometheus/jobs/metrics`
- `POST /api/v1/monitoring/alertmanager/webhook`
- `ANY /api/v1/monitoring/proxy/grafana`
- `ANY /api/v1/monitoring/proxy/grafana/*proxyPath`

Alert `source_type` values changed to `platform_health` / `metric` / `job` (legacy values return `400`); webhook notification payloads use the same updated values.

</details>

### Upgrading to v1.5.1 and later

| Version | Notes |
| :--- | :--- |
| v1.5.1 | Sync task sharing now has three levels: **Private**, **Public read-only**, and **Public editable**; existing shares migrate automatically. Update scripts that set sharing through the API or `stx` CLI. Backend errors come back in one language per request; API callers can choose with `Accept-Language` or `?lang=zh` / `?lang=en`. |
| v1.5.2 | stx-java-proxy is now started directly by stx-agent. After upgrading, check in cluster details that stx-java-proxy is healthy again, especially on SeaTunnel 2.3.11 / 2.3.12 clusters. |
| v1.6.0 | Stop the service and back up the data directory first (SQLite: `sqlite3 data/stx.db ".backup ..."` or copy `data/stx.db*` while stopped). SQLite switches to WAL mode automatically on first start; no manual migration. stx-java-proxy on Kubernetes clusters rolls automatically with the control plane; upgrade stx-agent on physical hosts as well. |

## Next steps

- Review full offline, Docker, and Helm options: [Deployment options & flags](./deployment-options)
- Verify metrics and alerts after upgrading: [Built-in monitoring](../alerts-diagnostics/builtin-monitoring)
