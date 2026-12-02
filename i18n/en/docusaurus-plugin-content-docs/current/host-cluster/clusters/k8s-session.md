---
title: Kubernetes Session (persistent clusters)
sidebar_label: Kubernetes Session
description: Deploy or adopt persistent SeaTunnel Session clusters on Kubernetes, manage STX Java Proxy, scaling, image upgrades, and deletion boundaries.
---

**Kubernetes Session** runs persistent SeaTunnel `StatefulSet` workloads in a target namespace so multiple jobs share engine capacity. Prerequisites: an online [Kubernetes host](../hosts/kubernetes), plus [Container registries](../../packages-plugins/package-management#container-registries) configured for any private images (`docker.io` is pre-configured).

## Choose an entry point

| Source | Web UI entry | Behavior |
| :--- | :--- | :--- |
| **Managed deploy** | **Cluster management** → **Create Cluster** → **Deploy Session cluster** → **Kubernetes** | STX provisions `StatefulSet`, Services, ConfigMap, and `stx-java-proxy` |
| **Adopt existing** | **Cluster management** → **Register Cluster** → **Kubernetes** | Scans existing SeaTunnel workloads in the namespace and manages only `stx-java-proxy` |

## Managed deploy (6-step wizard)

![Create cluster wizard: ① switch environment to Kubernetes ② choose cluster architecture ③ select container image and pull credentials](/img/screenshots/55-k8s-session-wizard.png)

1. **Basic Info**: Enter cluster name and code (determines K8s resource names), pick **Cluster Architecture** (**Separated** or **Hybrid**), and select registry → repository → live tag with explicit engine version.
2. **Resources & Host**: Select an online Kubernetes host and namespace; configure replicas, CPU, and container memory (MB). Expand **Advanced Options** for `imagePullSecrets`, engine `ServiceAccount`, or Checkpoint PVC.
3. **Configuration**: Confirm Master HTTP port, Hazelcast port, connection mode, Checkpoint / IMAP storage, **STX Java Proxy**, and optional event reporting.
4. **Precheck**: Validates API connectivity, RBAC, name conflicts, referenced objects, registry credentials, engine version, memory/heap sizing, and callback URL. Error-level checks block deployment; editing key fields requires re-running precheck.
5. **Deploy**: Starts as **Deploying**; mid-deploy failures automatically clean up STX-owned resources in reverse order.
6. **Complete**: Transitions to **Running** once all engine Pods are Ready and Master `/overview` responds.

**Key defaults and constraints**:

| Setting | Default / constraint |
| :--- | :--- |
| **Replicas (Separated)** | Master `1`, Worker `2` |
| **Master HTTP / Hazelcast port** | `8080` (engine HTTP always enabled) / `5801` (must differ) |
| **Metrics port & path** | Follows Master HTTP port (`8080`) and `/metrics` by default; supports optional custom metrics port, Worker metrics port, and path |
| **External NodePort** | Auto-assigned if blank; manual range `30000-32767` |
| **Container memory & JVM heap** | Hard floor `256 MB`; omitted heap defaults to **75%** of container memory (`Xms = Xmx`) with Metaspace capped from off-heap budget; custom per-role ceiling **80%**; soft warning below `512 MB` |
| **Image pull credentials** | **Auto** (public anonymous / reuse SA-bound Secret / auto-sync pull Secret from registered registry when Secret RBAC is enabled), **Cluster Global**, or **Existing Secret** |
| **Checkpoint / IMAP storage** | `LOCAL_FILE`, `S3`, `OSS`, `HDFS` (`LOCAL_FILE` is lost on Pod recreation—use shared/object storage in production; IMAP can copy Checkpoint settings in one click) |

## Adopt an existing cluster

When unmanaged clusters exist inside host `local`, **Cluster management** displays a top banner with **Review and adopt**. Manual steps:

1. **Cluster management** → **Register Cluster** → switch environment to **Kubernetes**.
2. Pick host and namespace, click **Scan Cluster** (already-managed clusters show **Adopted**), and click a card to pre-fill workloads, Services, ConfigMap, and inferred per-role metrics ports/path (`8080` + `/metrics` when HTTP is enabled, or Master `5801` / Worker `5802` + `/hazelcast/rest/instance/metrics` when Hazelcast REST API is enabled).
3. Confirm connection mode (`NodePort` Master Services auto-detect under **External Endpoint**; enter an External Master URL only for non-`NodePort` Services), optional metrics overrides, and **STX Java Proxy** settings, then save.

## STX Java Proxy

`stx-java-proxy` runs as a 1-replica `Deployment` + `Service` (default `18080`) in the same namespace using the cluster's SeaTunnel image and a `ConfigMap`-mounted JAR. It handles Workbench DAG parsing, connection tests, connector docs, Checkpoint parsing, storage probes, and built-in plugin scanning (carrying no sync data traffic).

- **External port linkage**: Auto-publishes `NodePort` under **External Endpoint**; setting the proxy port inside `30000-32767` (without a separate NodePort override) links container port and NodePort identically.
- **Volumes & memory**: Clones engine config, plugin, and shared volumes while skipping `RWO` PVCs; defaults to `-Xms64m -Xmx512m`.
- Manage under **Runtime → Java Proxy** with four modes: **Managed** (default, rolls with image upgrades), **Reuse cluster**, **External**, and **Disabled**.

## Day-to-day operations and image upgrade

![K8s Nodes tab: ① rollout restart and replica scaling controls ② current running image with one-click copy](/img/screenshots/56-k8s-nodes-panel.png)

| Action | Web UI entry | Behavior |
| :--- | :--- | :--- |
| **Pods & logs** | **Nodes** | Displays **Current image** with copy button; filter by status and role; browse **head / tail** logs with virtual scrolling, line presets, keyword filter, and **Download full logs** |
| **Scale replicas** | **Nodes** → **Adjust Replicas** | Updates only changed workloads; Worker can scale to `0` in Separated mode |
| **Rollout restart / recreate Pod** | **Nodes** → **Rollout Restart** / row action | Rolling restart by role; recreating a single Pod deletes it for controller recreation (requires delete RBAC) |
| **Edit ConfigMap** | **Configs** | Edit inline with **Save and roll-restart to apply** |
| **Upgrade image** | Top bar or **Ops → Upgrades** | Hides physical Process Guard and opens **Upgrade Image** directly; rolls Master/Worker and STX Java Proxy together while syncing pull Secrets; non-semver tags do not overwrite explicit engine versions |
| **Inspect built-in plugins** | **Plugins** | Read-only view of connectors baked into the image; change connectors by upgrading the image |
| **Monitoring, alerts & Web UI** | **Overview** / **Runtime → Web UI** | **Direct Cluster Network** scrapes each Pod on its role-specific metrics port; **External Endpoint** scrapes the Master Service URL; while engine Pods boot, overview shows **Cluster is starting** instead of an unhealthy alert; availability alerts cover Pod offline/recovered, `master_unavailable`, and `worker_insufficient` (never `agent_offline`); proxies active Master Web UI |
| **Errors, diagnostics & timezone** | **Ops → Diagnostics** / **Runtime** | Polls Pod `ERROR`/`FATAL` logs every 15s via K8s API; diagnostic packages collect ConfigMap and Pod logs (skipping Thread/JVM Dump); external `S3` lists Checkpoint/IMAP files; engine timestamps default to `UTC` (override via `STX_SEATUNNEL_TIMEZONE`, e.g. `Asia/Shanghai`) |

![Upgrade Image modal: choose target registry, repository, tag, and engine version for rolling upgrade](/img/screenshots/57-k8s-upgrade-image.png)

## Resource boundaries when deleting

Both single delete and **Delete selected** default to removing only control-plane records and STX Java Proxy; SeaTunnel workloads and Services are removed only when explicitly checked (**external PVCs and the Namespace are never deleted**):

| Source | Default (unchecked) | With workload deletion checked |
| :--- | :--- | :--- |
| **Managed deploy** | Removes control-plane record and STX Java Proxy only | Uninstalls STX-deployed StatefulSets, Services, managed ConfigMap, and pull Secrets (preserves external PVCs); without delete RBAC, scales to `0` and prints a label-scoped `kubectl delete` command |
| **Adopted** | Unbinds from STX and removes STX Java Proxy only | Deletes registered workloads and Master Service (lists exact targets in the namespace; **preserves external ConfigMaps and PVCs**); without delete RBAC, attempts scaling to `0` and prompts enabling delete permissions |

:::tip Before stopping or upgrading
Savepoint or pause critical streaming jobs before running an image upgrade, scaling down, or triggering a rollout restart.
:::

---

Next steps:
- Switch Execution Mode to **K8s Session** in [Debug workbench](../../workbench/overview) to run jobs
- Need per-job isolation and automatic cleanup: see [Kubernetes Application](./k8s-application)
- CLI commands: [STX CLI · Kubernetes](../../architecture/cli#kubernetes)
