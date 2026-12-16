---
title: Kubernetes Session (persistent clusters)
sidebar_label: Kubernetes Session
description: Deploy or adopt persistent SeaTunnel clusters on Kubernetes, with key defaults, image upgrades, and deletion boundaries.
---

**Kubernetes Session** runs persistent SeaTunnel `StatefulSet` workloads shared across jobs. Prerequisites: a connected [Kubernetes host](../hosts/kubernetes), plus [Container registries](../../packages-plugins/package-management#container-registries) for private images (`docker.io` is pre-configured).

## Deploy or adopt

- **Managed deploy**: **Cluster management** → **Create Cluster** → **Deploy Session cluster** → **Kubernetes**. STX deploys `StatefulSet`, Services, ConfigMap, and `stx-java-proxy`.
- **Adopt existing**: **Cluster management** → **Register Cluster** → **Kubernetes**. Scans existing workloads in the namespace (auto-inferring metrics ports from ConfigMap/ports: `8080` `/metrics` or Hazelcast REST `5801`/`5802`) and manages only `stx-java-proxy`.

![Create cluster wizard: switch environment to Kubernetes, choose cluster architecture, and select container image and pull credentials](/img/screenshots/55-k8s-session-wizard.png)

### Key defaults and constraints

| Area | Default & constraint |
| :--- | :--- |
| **Ports** | Master HTTP `8080` (always enabled), Hazelcast `5801`, `stx-java-proxy` `18080` |
| **Memory & JVM heap** | Container floor `256 MB`; omitted heap defaults to **75%** (`Xms = Xmx`), custom cap **80%** |
| **Pull credentials** | Defaults to **Auto** (anonymous / reuse SA-bound Secret / auto-sync from registered registry when Secret RBAC is enabled), or use an existing Secret |
| **Checkpoint / IMAP** | `LOCAL_FILE` is lost on Pod recreation; use `S3` / `OSS` / `HDFS` in production |
| **`stx-java-proxy`** | Standalone 1-replica Deployment powering Workbench DAG, connection tests, preview, and plugin scans (no sync traffic); supports Managed / Reuse / External / Disabled |

## Operations and image upgrade

![K8s Nodes tab: inspect current running image, trigger rollout restart, or scale replicas](/img/screenshots/56-k8s-nodes-panel.png)

- **Day-to-day**: Scale replicas (Worker down to `0`), rolling restart or recreate Pods, inspect/download Pod logs, edit ConfigMap with rolling apply, and proxy Master Web UI.
- **Immutable image upgrades**: The **Plugins** tab is read-only; change connectors or SeaTunnel versions via **Upgrade Image**, which rolls Master/Worker and `stx-java-proxy` together:

![Upgrade Image modal: choose target registry, repository, tag, and engine version for rolling upgrade](/img/screenshots/57-k8s-upgrade-image.png)

- **Monitoring, diagnostics & timezone**: Scrapes per-Pod (**Direct Cluster Network**) or Master Service (**External Endpoint**); diagnostic packages collect ConfigMap and Pod logs (skipping Thread/JVM Dump without `stx-agent`); engine logs default to `UTC` (override with `STX_SEATUNNEL_TIMEZONE`, e.g. `Asia/Shanghai`).
- **Companion component sync after STX upgrades**: When STX itself upgrades, it automatically reconciles managed `stx-java-proxy` Deployments and already-mounted preview-sink ConfigMaps by checksum. Existing clusters created before `stx-preview-sink.jar` mounting must be **rolling-restarted** once in a maintenance window to enable Workbench data preview.

## Resource boundaries when deleting

Both single delete and **Delete selected** default to removing **control-plane records and `stx-java-proxy` only**; workloads and Services are deleted only when checked (**external PVCs and the Namespace are never deleted**):

| Source | Default (unchecked) | With workload deletion checked |
| :--- | :--- | :--- |
| **Managed deploy** | Removes record and `stx-java-proxy` only | Uninstalls STX-deployed StatefulSets, Services, managed ConfigMap, and pull Secrets; without delete RBAC, scales to `0` and prints cleanup commands |
| **Adopted** | Unbinds and removes `stx-java-proxy` only | Deletes registered workloads and Master Service (**preserves external ConfigMaps and PVCs**) |

:::tip Before stopping or upgrading
Savepoint or pause critical streaming jobs before running an image upgrade, scaling down, or restarting.
:::

---

Next: switch to **K8s Session** in [Debug workbench](../../workbench/overview), or use [CLI reference · Kubernetes](../../architecture/cli-reference#kubernetes-management).
