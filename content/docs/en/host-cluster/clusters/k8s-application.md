---
title: Kubernetes Application (per-job isolation)
sidebar_label: Kubernetes Application
description: Create Kubernetes Application templates that launch isolated engine Pods per job and clean up automatically via TTL.
---

**Kubernetes Application** keeps zero idle engine Pods. Define an **Application template** once; each submitted job spawns a dedicated Master Job and Worker Pods that clean up automatically via TTL.

**Prerequisites**: A connected **Kubernetes ≥ 1.22** host ([Kubernetes hosts](../hosts/kubernetes)), **K8s Application jobs** enabled on the manager account (Helm: `--set rbac.allowApplication=true`), and an engine ServiceAccount in the target namespace (default `seatunnel-application`).

## 1. Create an Application template

Entry: **Cluster management** → **Create Cluster** → **New Kubernetes Application template**.

![New Application template: pick the engine ServiceAccount and run precheck to verify STX control-plane and SeaTunnel engine permissions](/img/screenshots/59-k8s-app-template.png)

Precheck verifies **STX control-plane permissions** and **SeaTunnel engine runtime permissions** side by side; when permissions are missing, expand the in-place fix commands, apply them, and re-run precheck. Managed `stx-java-proxy` is required so Workbench validation, DAG parsing, and storage probes work with zero running jobs.

### Key defaults and boundaries

| Area | Default & note |
| :--- | :--- |
| **Default sizing** | Single Master Pod (`1` core / `2048 MB`); `1` Worker (`1` core / `2048 MB`, `2` slots), overridable per job in Workbench |
| **Metrics protocol (`3.1.0`)** | `3.1.0` enables `5801` REST V1 by default for metrics/DAG (no Basic Auth—isolate via network or NetworkPolicy); live Checkpoint requires post-`3.1.0` `8080` REST V2 |
| **External temporary NodePort** | Enabled under **External Endpoint**; creates a temporary `<appID>-rest` NodePort per run and removes it immediately on finish |
| **Timeout & cleanup** | Max run duration defaults to `0` (unlimited—**keep `0` for streaming jobs**); Worker Pods delete immediately on finish, Master Pod retains `3600s` before K8s TTL GC, and run records retain `24h` |
| **Job recovery** | Supports Checkpoint restore only (generates a new job ID); passing `restore_mode=savepoint` (or `--restore-mode savepoint` in CLI) returns HTTP `400` |

## 2. Manage templates and run jobs

Open **Cluster management → App templates** and click **Manage template**:

![Application template drawer: switch between Overview, Instances, Configs, and Plugins & Proxy panels](/img/screenshots/60-k8s-app-drawer.png)

- **Config scope**: Defaults to image-bundled configs with per-file override and reset; edits apply to newly submitted jobs without affecting running jobs.
- **Workbench submit**: Switch to **K8s Application** in [Debug workbench](../../workbench/overview) to test connections, preview DAGs, override per-job resources, and submit. **Online data preview is not supported** without persistent nodes.
- **Isolation & diagnostics**: Each run is tracked under **Ephemeral App** (hidden from Workbench selectors), turns read-only on finish with archived metrics/logs/K8s events, and captures failure errors under the parent template.
- **Deletion boundaries**: Deleting a template removes its managed ConfigMap and `stx-java-proxy` (keeps job history); deleting a running ephemeral instance cancels its K8s Job without affecting the parent template.

---

Next: submit jobs via **K8s Application** in [Debug workbench](../../workbench/overview), or use [CLI reference · Kubernetes](../../architecture/cli-reference#kubernetes-management).
