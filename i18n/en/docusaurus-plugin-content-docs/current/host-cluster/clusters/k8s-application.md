---
title: Kubernetes Application (per-job isolation)
sidebar_label: Kubernetes Application
description: Create Kubernetes Application templates that spawn dedicated Master Jobs and Worker Pods per run, with two-column RBAC precheck, protocol limits, and two-layer cleanup.
---

**Kubernetes Application** keeps zero idle engine Pods. You define an **Application template** once; each submitted job launches a dedicated `batch/v1 Job` (single Master Pod) and Worker Pods that reclaim automatically via TTL after completion.

**Prerequisites**:
1. A connected **Kubernetes ≥ 1.22** host ([Kubernetes hosts](../hosts/kubernetes)) with **K8s Application jobs** enabled on the STX manager account (Helm: `--set rbac.allowApplication=true`).
2. A dedicated engine ServiceAccount in the target namespace (default `seatunnel-application`); if not created yet, expand and copy the one-click command directly inside Step 1 below.

## 1. Create an Application template (2-step drawer)

Web UI: **Cluster management** → **Create Cluster** → **New Kubernetes Application template**.

1. **Basics & Access**:
   - Enter template name and code, choose host, namespace, and container image (confirm engine version).
   - Select **Application engine ServiceAccount** (required, default `seatunnel-application`; control-plane accounts such as `stx` / `stx-manager` are filtered out automatically).
   - Click **Run precheck** to inspect two columns with read-only identity badges:
     - **① STX control-plane permissions**: verifies the manager identity can submit, observe, and reclaim Application Jobs. If missing, expands an in-place fix guide (**Helm / kubectl** toggle for `local`; heredoc grant + host details link for external clusters).
     - **② SeaTunnel engine runtime permissions**: verifies the engine ServiceAccount exists with dynamic Worker Pod permissions. If missing, auto-expands the `seatunnel-application` RBAC YAML and one-click heredoc command; apply and click **Re-run precheck**.

![New Application template: ① pick engine ServiceAccount and run precheck ② verify STX control-plane permissions ③ verify SeaTunnel engine runtime permissions](/img/screenshots/59-k8s-app-template.png)

2. **Resources & Proxy**:
   - Set default CPU and memory for Master (single Pod) and Worker Pods, default worker count, **slots per worker**, Hazelcast (`5801`), and Master HTTP port (SeaTunnel `3.1.0` defaults HTTP to disabled `0`; post-`3.1.0` versions support `8080` REST V2).
   - Configure **STX Java Proxy** (**Required** so config validation, DAG preview, connection tests, storage probing, and loading image defaults work with zero running jobs).
   - Expand **Advanced** across three groups as needed: **Storage & Events** (shared `RWX` Checkpoint PVC, event reporting, startup timeout, 5801 REST V1, external temporary NodePort), **Scheduling & Labels** (per-role `nodeSelector`, tolerations, labels/annotations, extra pull Secrets), and **Config & Secret Mounts** (read-only external ConfigMap ref, env vars, `EnvFrom`, extra mounts, job Secret mount mode).

### Key defaults and protocol boundaries

| Setting | Default | Notes |
| :--- | :--- | :--- |
| **Master resources** | Single Pod, `1` core / `2048 MB` (floor `256 MB`) | Hazelcast `5801`; HTTP defaults to `0` on `3.1.0`, `8080` REST V2 supported after `3.1.0` |
| **Default Worker sizing** | `1` worker, `1` core / `2048 MB`, `2` slots per worker | Overridable per job in Workbench |
| **5801 REST V1 (`3.1.0`)** | Enabled by default on `3.1.0` | Mounts Hazelcast REST V1 for runtime metrics and execution graphs (skipped if custom ConfigMap overrides `hazelcast-master.yaml`); no Basic Auth—isolate via network or NetworkPolicy. Live Checkpoint requires post-`3.1.0` REST V2 |
| **External temporary NodePort** | Enabled under **External Endpoint** | Creates a temporary companion NodePort Service (`<appID>-rest`, exposing `5801` on `3.1.0` or preferring `8080` on later versions) per run and deletes it immediately on completion |
| **Max run duration (sec)** | `0` (unlimited) | Force-terminates Pods after this limit to stop runaway batch jobs; **keep `0` for streaming jobs** |
| **Finished Master Pod TTL (sec)** | `3600` | Retains finished Master Job/Pod for log inspection before K8s TTL GC removes them; Worker Pods delete immediately on completion |
| **Run record retention (hours)** | `24` | Retains finished entries in the **Ephemeral App** tab before STX cleans them up (does not delete K8s resources) |

## 2. Template drawer and zero-config overrides

Created templates show status **Ready** and start with **Image default config**. Under **Cluster management → App templates**, click **Manage template** to open four panels:

![Application template drawer: switch between Overview, Instances, Configs, and Plugins & Proxy panels](/img/screenshots/60-k8s-app-drawer.png)

| Panel | Contents |
| :--- | :--- |
| **Overview** | Basics, active config source (**Image default config** / **Platform-managed ConfigMap** / **External ConfigMap ref**), default quotas, and STX Java Proxy status |
| **Instances** | Active and recently retained K8s Job / Application run instances |
| **Configs** | Sparse per-file overrides: **Load defaults from image**, customize individual files, add custom files (`krb5.conf`, `core-site.xml`), diff against image defaults, and **reset single files** (only modified files live in the platform ConfigMap; resetting all reverts to image defaults; external refs are read-only) |
| **Plugins & Proxy** | STX Java Proxy controls/logs and read-only image built-in connector list |

Template config updates **apply automatically to new jobs without affecting running jobs**; ephemeral instances inherit template config and cannot be edited independently.

## 3. Submitting jobs, observability, and two-layer cleanup

- **Workbench submit & per-job overrides**: In [Debug workbench](../../workbench/overview), switch Execution Mode to **K8s Application** and pick an **Application Template** to **test connections**, **preview DAGs**, and **submit** (**online data preview is not supported** without persistent nodes). Expand **Application overrides** to adjust worker count, slots per worker, CPU / memory, or max duration per job, or click **Reset defaults**.
- **Logs, metrics, K8s events & diagnostics**: Running jobs stream Master Pod metrics, execution graphs (plus live Checkpoint and backpressure on REST V2 versions), and engine Web UI proxy; finished jobs retain the **pre-exit polled metric snapshot** and archived logs/events/DAG (falling back to plan DAG if needed). Job details support **K8s events**, **Master / Worker** log filtering, and **Download full logs**. Job failures immediately capture error logs under the parent template in **Diagnostics → Errors** (alongside 15s polling for active and recent 30-min instances). Templates do not generate engine scrape targets; target a specific run instance for diagnostic package Pod logs.
- **View isolation & read-only terminal details**: Each run registers under **Cluster management → Ephemeral App** (hidden from Workbench target selectors); finished instances switch to a **read-only view** preserving overview, retained Pod logs, navigation links, and diagnostics.
- **Two-layer cleanup**: Kubernetes TTL reclaims finished Jobs, Pods, and `job.conf` Secrets; STX removes expired records and offers **Clean up finished instances** under **Ephemeral App**.

## Resource boundaries when deleting

| Resource type | Deletion behavior |
| :--- | :--- |
| **Application template** | Removes template record, STX-managed ConfigMap, and STX Java Proxy; **does not affect** finished or running job records |
| **Ephemeral App (instance)** | Removes that ephemeral record (cancelling its K8s Job if active); **does not affect** the parent template or STX Java Proxy |

---

Next steps:
- Switch Execution Mode to **K8s Application** in [Debug workbench](../../workbench/overview) to submit jobs
- Need persistent clusters and online data preview: see [Kubernetes Session](./k8s-session)
- CLI commands: [STX CLI · Kubernetes](../../architecture/cli#kubernetes)
