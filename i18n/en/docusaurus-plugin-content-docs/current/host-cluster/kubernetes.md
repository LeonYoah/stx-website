---
title: Kubernetes
sidebar_label: Kubernetes
description: Connect a Kubernetes host with least-privilege RBAC and container registries, and run SeaTunnel in Kubernetes Session or Kubernetes Application mode.
---

STX manages containerized SeaTunnel through the Kubernetes API **without installing `stx-agent` inside Pods**. Version requirements: **Kubernetes 1.18+** for deploying STX and managing **Session** clusters (**1.19+** when Helm Ingress is enabled), and **Kubernetes 1.22+** for **Kubernetes Application** mode (GA in 1.24+; versions 1.23 and below have not undergone full regression testing).

STX supports two Kubernetes deployment modes:

| Deployment mode | When to use | Cluster & Pod lifecycle |
| :--- | :--- | :--- |
| **Kubernetes Session** | Persistent cluster shared across jobs; supports **managed deploy** and **adopt existing** | Master / Worker `StatefulSet` (or Hybrid `StatefulSet`) + Services + ConfigMap |
| **Kubernetes Application** | Dedicated per-job engine Pods spawned on submit and reclaimed on finish; also supports long-running streaming jobs | Define an **Application template** once; each job submission launches a `batch/v1 Job` (single Master Pod) + dedicated Worker Pods |

```mermaid
flowchart LR
  Host["1. Connect Kubernetes host<br/>Credentials & RBAC check"] --> Reg["2. Configure registries<br/>Built-in docker.io or private"]
  Reg --> Mode["3. Pick deployment mode<br/>Session cluster or Application template"]
  Mode --> Ops["4. Debug & operate<br/>Workbench / Scale / Upgrade / App runs"]
```

## Connection modes and network paths

When adding a Kubernetes host and creating a cluster or template, choose how STX Server reaches engine endpoints inside the cluster:

| Connection Mode | Where STX runs | Traffic path | Endpoint & port requirements |
| :--- | :--- | :--- | :--- |
| **Direct Cluster Network** (default) | STX Server shares the cluster Pod network (e.g. deployed inside the same Kubernetes cluster) | STX Server → in-cluster Service DNS / Pod IP | No external NodePort or Ingress required |
| **External Endpoint** | STX Server runs on an external machine | STX Server → API Server (status & logs) + external endpoint (Master HTTP & `stx-java-proxy`) | **Managed Session** and **managed `stx-java-proxy`** both publish `NodePort` automatically (`30000-32767`, auto-assigned if blank and wired to K8s host IP + NodePort, or override with an Ingress/LB URL); **Adopted clusters** auto-detect `NodePort` Master Services and only require an explicit External Master URL for non-`NodePort` Services |

### Examples

Assume the STX install machine is `10.0.0.10` and a Kubernetes node is `10.0.0.30`:

| Scenario | Connection Mode | Addresses to use |
| :--- | :--- | :--- |
| STX runs outside the cluster on `10.0.0.10` | **External Endpoint** | Managed deploy and companion Proxy can leave URLs blank to use auto-allocated NodePorts, or specify an Ingress / LB override; if event reporting is enabled, set callback URL to `http://10.0.0.10:17800` |
| STX runs inside the target Kubernetes cluster (via Helm / Deployment) | **Direct Cluster Network** | Reaches Master (`8080`) and `stx-java-proxy` (`18080`) directly over cluster DNS |

:::warning
Both engine event reporting and Workbench **data preview** require engine Pods to call back to STX Server (leaving the callback URL blank inherits `app.external_url`). Never set `app.external_url` or the callback URL to `http://127.0.0.1:17800` or `localhost`—inside engine Pods, loopback resolves to the container itself and neither events nor preview rows can reach STX Server.
:::

## Connect a Kubernetes host

### Running STX inside Kubernetes (auto-registered `local` host)

When STX is deployed inside Kubernetes via [Helm](../get-started/quick-start#kubernetes-helm) (with `localCluster.autoRegister=true`, enabled by default), STX automatically registers the hosting cluster as host **`local`** using **In-Cluster Identity**—no kubeconfig or token required.

- If you delete host `local`, it is not recreated automatically on restart; reconnect anytime from **Host management** → **Connect the cluster STX runs in → Connect** (or `stx host k8s local register --confirm`).
- To deploy SeaTunnel into additional namespaces, open host **`local`** details → **Grant a New Namespace** to copy the cross-namespace `Role` / `RoleBinding` YAML or `kubectl` command.

### Connecting external or additional Kubernetes clusters

Web UI: **Host management** → **Create host**, then select **Kubernetes** as the host type. The wizard runs in three steps and verifies connectivity before saving:

1. **Access & Scope**: Enter the host name and target namespace (default `seatunnel`). Connection mode (**Direct Cluster Network** / **External Endpoint**) is inferred automatically from the auth method and can be overridden under **Advanced Options**.
2. **RBAC & Credentials**:
   - Choose **Generate RBAC template** (select optional permission blocks, copy the single-namespace YAML and token / kubeconfig command) or **Import existing credentials**.
   - Supported authentication modes:
     - **Kubeconfig** (default): parses contexts, API server URL, and portability warnings automatically.
     - **Token**: enter the Kubernetes API URL and Bearer Token, with an optional PEM CA certificate or TLS verification skip.
     - **In-Cluster Identity**: available when STX runs inside a Kubernetes Pod, using the Pod's mounted ServiceAccount directly.
3. **Verify & Save**: Runs a 4-stage read-only probe (**Format** → **Network & TLS** → **Auth** → **Control-Plane RBAC**, 15s timeout, creates no Kubernetes objects). Click **Save Host** after checks pass.

### Isolated control-plane and engine ServiceAccounts

STX uses a 1+1 identity model and never assigns the control-plane account to SeaTunnel Pods:

| Account | Default name | Role & scope |
| :--- | :--- | :--- |
| **STX control-plane account** | `stx-manager` | Used by STX Server to manage the target namespace (Session clusters use `service-dns` discovery by default and do not require a separate engine RBAC account; you can still select an existing ServiceAccount under Advanced Options if needed) |
| **Application engine account** | `seatunnel-application` | **Required for Application mode** (never falls back to `default`). Allows the Master Pod to spawn and reclaim Worker Pods with namespace-scoped `pods` (`get/list/watch/create/delete/deletecollection`) and `batch/jobs` (`get`) |

The single-namespace template for the **STX control-plane account** uses modular permission blocks:

| Block | Default | Capabilities |
| :--- | :--- | :--- |
| **Required core rules** | Required | `pods` (`get/list`), `pods/log` (`get`), `services` / `configmaps` (`get/list/create/update/patch`), `statefulsets` / `deployments` (`get/list/create/update/patch`), `replicasets` (`get/list`), `serviceaccounts` (`get/list`). Zero `delete` and zero `secrets` |
| **K8s Application jobs** | Checked (recommended) | Grants `batch/jobs` (`get/list/create/patch/delete`), `pods` (`delete/deletecollection`), and temporary job `-rest` `services` (`delete`) lifecycle cleanup, `events` (`list`), and `secrets` (`get/create/delete`) for `job.conf` read/create/rollback; enable **Delete rules** as well if you need UI deletion of template Proxy or managed ConfigMaps |
| **Delete rules (optional)** | Unchecked in external template (enabled by default in Helm via `rbac.allowDelete=true`) | Enables UI deletion of SeaTunnel workloads, Services, managed ConfigMaps, and single-Pod recreate in authorized namespaces; when disabled, keeps zero delete rights on persistent workloads (scale/suspend + label-scoped cleanup command) |
| **Secret rules (optional)** | Unchecked | Lets STX automatically create private registry pull Secrets; skip if operators pre-create `imagePullSecrets` |

#### Complete `rbac.yaml` (one-click setup)

Below is the complete single-namespace manifest using namespace `seatunnel` (including both `stx-manager` for STX Server and `seatunnel-application` for Kubernetes Application jobs). Replace `seatunnel` with your target namespace and remove any optional blocks you do not need before applying:

```yaml title="stx-rbac.yaml"
# 1. STX manager account (stx-manager): used by STX Server in the target namespace
apiVersion: v1
kind: ServiceAccount
metadata:
  name: stx-manager
  namespace: seatunnel
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: stx-manager-role
  namespace: seatunnel
rules:
  # --- Required core rules: deploy, update, and read logs ---
  - apiGroups: [""]
    resources: ["pods"]
    verbs: ["get", "list"]
  - apiGroups: [""]
    resources: ["pods/log"]
    verbs: ["get"]
  - apiGroups: [""]
    resources: ["services", "configmaps"]
    verbs: ["get", "list", "create", "update", "patch"]
  - apiGroups: [""]
    resources: ["serviceaccounts"]
    verbs: ["get", "list"]
  - apiGroups: ["apps"]
    resources: ["statefulsets", "deployments"]
    verbs: ["get", "list", "create", "update", "patch"]
  - apiGroups: ["apps"]
    resources: ["replicasets"]
    verbs: ["get", "list"]

  # --- Optional: K8s Application jobs (remove if not using Application mode) ---
  - apiGroups: ["batch"]
    resources: ["jobs"]
    verbs: ["get", "list", "create", "patch", "delete"]
  - apiGroups: [""]
    resources: ["pods"]
    verbs: ["delete", "deletecollection"]
  - apiGroups: [""]
    resources: ["services"]
    verbs: ["delete"]
  - apiGroups: [""]
    resources: ["events"]
    verbs: ["list"]
  - apiGroups: [""]
    resources: ["secrets"]
    verbs: ["get", "create", "delete"]

  # --- Optional: Delete rules (UI delete for workloads, Services, ConfigMaps, single-Pod recreate; remove if unneeded) ---
  - apiGroups: ["apps"]
    resources: ["statefulsets", "deployments"]
    verbs: ["delete"]
  - apiGroups: ["batch"]
    resources: ["jobs"]
    verbs: ["delete"]
  - apiGroups: [""]
    resources: ["services", "configmaps"]
    verbs: ["delete"]
  - apiGroups: [""]
    resources: ["pods"]
    verbs: ["delete", "deletecollection"]

  # --- Optional: Secret rules (auto-create private registry pull Secrets; remove if using pre-created imagePullSecrets) ---
  - apiGroups: [""]
    resources: ["secrets"]
    verbs: ["get", "list", "create", "update", "delete"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: stx-manager-binding
  namespace: seatunnel
subjects:
  - kind: ServiceAccount
    name: stx-manager
    namespace: seatunnel
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: stx-manager-role
---
# 2. Application engine account (seatunnel-application): isolated from stx-manager; required only for K8s Application mode
apiVersion: v1
kind: ServiceAccount
metadata:
  name: seatunnel-application
  namespace: seatunnel
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: seatunnel-application-role
  namespace: seatunnel
rules:
  - apiGroups: [""]
    resources: ["pods"]
    verbs: ["get", "list", "watch", "create", "delete", "deletecollection"]
  - apiGroups: ["batch"]
    resources: ["jobs"]
    verbs: ["get"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: seatunnel-application-binding
  namespace: seatunnel
subjects:
  - kind: ServiceAccount
    name: seatunnel-application
    namespace: seatunnel
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: seatunnel-application-role
```

Save as `stx-rbac.yaml`, apply it, and generate credentials for STX (default token lifetime is **10 years / `87600h`**):

```bash
# 1. Create the namespace if needed and apply RBAC
kubectl create namespace seatunnel --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f stx-rbac.yaml

# 2a. Token auth: generate a Bearer Token for the Host Creation wizard
kubectl -n seatunnel create token stx-manager --duration=87600h

# 2b. Kubeconfig auth: export a standalone least-privilege kubeconfig (recommended)
SERVER=$(kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')
CA=$(kubectl config view --raw --minify --flatten -o jsonpath='{.clusters[0].cluster.certificate-authority-data}')
TOKEN=$(kubectl -n seatunnel create token stx-manager --duration=87600h)
cat <<EOF > stx-kubeconfig.yaml
apiVersion: v1
kind: Config
clusters:
- name: stx-cluster
  cluster:
    server: ${SERVER}
    certificate-authority-data: ${CA}
contexts:
- name: stx-context
  context:
    cluster: stx-cluster
    namespace: seatunnel
    user: stx-manager
current-context: stx-context
users:
- name: stx-manager
  user:
    token: ${TOKEN}
EOF
```

The probe classifies credentials into three tiers:

| Permission Scope | Meaning |
| :--- | :--- |
| **Full** | Core rules satisfied plus cluster-wide namespace listing and automatic per-cluster RBAC creation |
| **Minimal** | Single-namespace core rules satisfied; works without a `ClusterRole` |
| **Insufficient** | One or more core rules are denied; expand details, apply missing rules, and click **Retest** |

Generated token commands default to a **10-year (`87600h`)** duration. Credentials are stored encrypted and never returned in plaintext. From host details, you can check credential expiry, edit in place (leaving credentials blank preserves stored values), or run **Rotate Credentials**; expired credentials automatically mark the host **Credential Expired** (offline) until rotated.

## Configure container registries

Before managed deployment, creating Application templates, or running image upgrades, make sure the target image registry is ready under Web UI **Packages & Plugins** → **Package Management** → **Container Registries**.

- `docker.io` is pre-configured as the official public registry (default repository `apache/seatunnel`); its host cannot be changed or deleted, and you can add Docker Hub credentials to avoid anonymous pull rate limits.
- Administrators can register private registries (such as `harbor.example.com` or `192.168.49.4:5000`), set an optional default repository path, store encrypted credentials, and test connectivity.

See [Package Management · Container registries](../packages-plugins/package-management#container-registries) for full field details.

## Kubernetes Session (persistent clusters)

Open **Cluster management** in the Web UI and choose an entry point:

| Source | Entry point | When to use |
| :--- | :--- | :--- |
| **Managed deploy** | **Create Cluster** → **Deploy Session cluster** → target environment **Kubernetes** | Let STX deploy standard `StatefulSet`, Services, ConfigMap, and companion `stx-java-proxy` |
| **Adopt existing** | **Register Cluster** → target environment **Kubernetes** | SeaTunnel workloads already run in the namespace; click **Scan Cluster** to auto-fill workloads, Services, and ConfigMap, and deploy only the companion `stx-java-proxy` |

### Managed deploy (6-step wizard)

1. **Basic Info**: Set cluster name and cluster code (used for deterministic Kubernetes resource names), choose **Cluster Architecture** (**Separated** Master/Worker or **Hybrid** single-process `StatefulSet`), and select the image (registry → repository → live tags, plus explicit SeaTunnel version confirmation).
2. **Resources & Host**: Select an online Kubernetes host, pick or enter a namespace, and set replicas, CPU (cores), and container memory (MB). Expand **Advanced Options** for pre-created `imagePullSecrets`, engine `ServiceAccount`, or a Checkpoint PVC.
3. **Configuration**: Confirm Master HTTP port, Hazelcast port, connection mode, Checkpoint / IMAP storage, **STX Java Proxy** settings, and optional engine event reporting.
4. **Precheck**: Validates API connectivity, RBAC, naming conflicts, referenced PVC/Secret/SA objects, registry credentials, version semantics, memory/heap sizing, and event callback URL. Any error-level failure blocks deployment; changing key fields invalidates previous results and requires re-running precheck.
5. **Deploy**: New clusters start in **Deploying**; mid-deploy failures automatically clean up STX-owned resources in reverse order.
6. **Complete**: Once all Pods are Ready and Master `/overview` responds, status transitions to **Running**.

Key defaults and constraints:

| Setting | Default / constraint |
| :--- | :--- |
| **Replicas (Separated)** | Master `1`, Worker `2` |
| **Master HTTP port** | `8080`; engine HTTP service is always enabled and cannot be turned off |
| **Hazelcast port** | `5801`; must differ from Master HTTP port |
| **Metrics port & path** | Follows Master HTTP port (`8080`) and `/metrics` by default; supports optional custom metrics port, Worker metrics port, and path |
| **External NodePort** | Auto-assigned if blank; manual range `30000-32767` |
| **Container memory & JVM heap** | Minimum startup container memory `256 MB`; when omitted, JVM heap defaults to **75%** of container memory (`Xms = Xmx`) with Metaspace capped from remaining off-heap budget; custom per-role heap ceilings must not exceed **80%** of container memory, and heap or off-heap under `512 MB` shows a soft warning (not recommended for large jobs) |
| **Image pull credentials** | Three strategies: **Auto** (public images pull anonymously; reuses `imagePullSecrets` already bound to the target ServiceAccount; auto-syncs pull Secrets for registered credentialed registries when host Secret RBAC is enabled), **Cluster Global** (uses cluster default pull credentials without injecting Secrets), or **Existing Secret** (specify an existing Secret in the namespace) |
| **Checkpoint / IMAP storage** | `LOCAL_FILE`, `S3`, `OSS`, `HDFS` (`LOCAL_FILE` lives inside Pods and is lost on Pod recreation—use `S3` / `OSS` / `HDFS` in production; IMAP can copy Checkpoint settings in one click) |

### Adopt an existing cluster

When unmanaged SeaTunnel clusters are detected inside host `local`, **Cluster management** displays a banner at the top with a **Review and adopt** shortcut. Manual steps:

1. Open **Cluster management** → **Register Cluster** and switch target environment to **Kubernetes**.
2. Pick the Kubernetes host and namespace, click **Scan Cluster** (already-managed clusters are tagged **Adopted** to prevent duplicates), and click a discovered card to pre-fill workloads, Services, ConfigMap, and inferred per-role metrics ports/path (inspecting ConfigMap and container ports, e.g. `8080` + `/metrics` when HTTP is enabled, or Master `5801` / Worker `5802` + `/hazelcast/rest/instance/metrics` when Hazelcast REST API is enabled).
3. Confirm the connection mode (under **External Endpoint**, `NodePort` Master Services are auto-detected; enter an External Master URL when the Master Service is not a `NodePort`), optional metrics port/path overrides, and **STX Java Proxy** settings, then save.

STX verifies that the referenced workloads, Services, and ConfigMap exist before saving, then starts the companion `stx-java-proxy`.

## Kubernetes Application (per-job isolation)

Kubernetes Application mode avoids persistent idle engine Pods. You define an **Application template** once; when a sync job is submitted against that template from Workbench, STX launches a dedicated Master Job and Worker Pods for that run and reclaims them after completion.

### Create an Application template (2-step drawer)

Web UI: **Cluster management** → **Create Cluster** → **New Kubernetes Application template**.

1. **Basics & Access**:
   - Enter the template name and code, choose the Kubernetes host, namespace, and container image (with explicit SeaTunnel version).
   - Select the **Application engine ServiceAccount** (required, default `seatunnel-application`; control-plane accounts are automatically filtered out). If it does not exist yet, expand **View & copy Application engine RBAC YAML**, run `kubectl apply`, and refresh.
   - Click **Run precheck** to validate API access, host control-plane Application submit RBAC, and ServiceAccount existence. If control-plane submit permissions are missing, you can still save the template and follow the link to update RBAC in Host Management before submitting jobs.
2. **Resources & Proxy**:
   - Configure default CPU (cores) and memory (MB) for the single Master Pod and Worker Pods, default worker count, **slots per worker**, Hazelcast port (`5801`), and Master HTTP port (SeaTunnel `3.1.0` Application mode disables `8080` REST V2 by default and defaults to `0`; versions after `3.1.0` support enabling `8080` REST V2 by default).
   - Configure **STX Java Proxy** (**Required** for Application templates so config validation, DAG preview, connector metadata, storage probing, and loading image defaults work with zero running jobs).
   - Expand **Advanced** as needed across three groups:
     - **Storage & Events**: shared `RWX` Checkpoint PVC and mount path, event channel toggle, startup timeout, **5801 REST V1**, and **external temporary NodePort** toggle.
     - **Scheduling & Labels**: separate Master / Worker `nodeSelector`, tolerations, Pod labels/annotations, and additional pull secrets.
     - **Config & Secret Mounts**: optional read-only external engine ConfigMap reference, literal / Secret / ConfigMap env vars, `EnvFrom`, extra ConfigMap file mounts, and job Secret mount mode.

Key defaults and protocol boundaries:

| Setting | Default | Notes |
| :--- | :--- | :--- |
| **Master resources** | Single Master Pod, `1` core / `2048 MB` (backend floor `256 MB`) | Hazelcast `5801`; HTTP defaults to disabled (`0`) on `3.1.0`, `8080` REST V2 supported on versions after `3.1.0` |
| **Default Worker sizing** | `1` worker, `1` core / `2048 MB`, `2` slots per worker | Can be overridden per job in Workbench |
| **5801 REST V1 (`3.1.0`)** | Enabled by default on `3.1.0` | Mounts Hazelcast REST V1 config on the Master Pod for runtime metrics and execution graphs (skipped automatically if `hazelcast-master.yaml` is overridden in a custom ConfigMap). Port `5801` has no Basic Auth—isolate via private network or NetworkPolicy. Port `5801` REST V1 does not expose live Checkpoint progress; real-time Checkpoint monitoring requires a post-`3.1.0` version with REST V2 enabled |
| **External metrics temporary NodePort** | Enabled by default under **External Endpoint** | Creates a temporary companion NodePort Service (`<appID>-rest`, exposing `5801` REST V1 on `3.1.0` or preferring `8080` REST V2 on later versions) per run and deletes it immediately upon completion to free the port; disabling it prevents external runtime metrics and REST Savepoint stop |
| **Max run duration (sec)** | `0` (unlimited) | Terminates Pods after this duration to prevent runaway batch jobs; **keep `0` for streaming jobs** |
| **Finished Master Pod TTL (sec)** | `3600` (UI default) | Keeps finished Master Job/Pod and owned resources for log inspection before Kubernetes TTL GC removes them; Worker Pods are deleted immediately when the job finishes |
| **Run record retention (hours)** | `24` | Keeps finished entries in the **Ephemeral App** tab before STX cleans them up (does not delete K8s resources) |

### Template workbench drawer and zero-config start

Click **Manage template** on an Application template card in **Cluster management** to open the template workbench drawer with four panels:

| Panel | Contents |
| :--- | :--- |
| **Overview** | Basics, active runtime config source (**Image default config** / **Platform-managed ConfigMap** / **External ConfigMap ref**), default resources & limits, and companion Proxy summary |
| **Instances** | Active and recently retained K8s Job / Application run instances |
| **Configs** | Sparse per-file configuration: **Load defaults from image**, customize individual files, add custom files (such as `krb5.conf` or `core-site.xml`), diff against image defaults, and **reset single files back to image defaults** (only modified files are saved into the **Platform-managed ConfigMap**; unlisted files inherit image defaults, and resetting all overrides reverts to image default mode; external ConfigMap refs are read-only) |
| **Plugins & Proxy** | Companion `stx-java-proxy` status, logs, start/stop/restart controls, and read-only image built-in connectors |

- Created templates show status **Ready** (on-demand with no persistent nodes) and start with **Image default config**.
- Template config edits **apply automatically to newly submitted Application jobs without restarting running jobs**; ephemeral Application instances inherit their parent template config and cannot edit mounted configs independently.

### Submitting jobs, view isolation, and two-layer cleanup

- **Workbench submit & per-job overrides**: In [Debug workbench](../workbench/overview), switch Execution Mode to **K8s Application** and pick an **Application Template** to **test connections**, **preview DAGs**, and **submit jobs**. Because Application templates have no persistent execution nodes, **online data preview is not supported** (switch to a physical/VM or **K8s Session** cluster to preview sample rows, or submit directly). Expand **Application overrides** to inspect inherited defaults and override worker count, slots per worker, Worker CPU / memory (MiB), Master memory (MiB), or max deadline (seconds) per task; clearing a value or clicking **Reset defaults** restores inheritance.
- **Logs, metrics, K8s events & live Web UI**: While an Application job runs, STX resolves its Master Pod endpoint to collect job metrics and execution graphs (plus live Checkpoint and backpressure metrics on REST V2 versions) and proxies the running instance's engine Web UI. Because the Master exits upon completion, finished jobs show the **pre-exit polled snapshot** for metrics and archived snapshots for logs, events, and DAG (falling back to the plan DAG if no runtime DAG was captured). Job details support **K8s events**, **Master / Worker** Pod log filtering, selectable tail windows, loading earlier logs, and **Download full logs**; job failures immediately capture Pod error logs under the parent template in **Diagnostics → Errors**. On the template side, view active and recently retained Jobs under **Manage template → Instances**.
- **Three-tab cluster view isolation**: **Cluster management** provides three top-level tabs: **Persistent**, **App templates**, and **Ephemeral App**. Each Application job automatically registers an ephemeral instance under **Ephemeral App** (linked to its parent template and source sync job; once finished, its detail page switches to a **read-only view** keeping overview, retained Pod logs, linked job/template navigation, and diagnostics while disabling runtime and config edits), while **Workbench target selectors strictly hide ephemeral instances**.
- **Two-layer cleanup**: Kubernetes TTL reclaims finished Jobs, Pods, and `job.conf` Secrets automatically; STX periodically removes expired ephemeral records and provides **Clean up finished instances** under **Ephemeral App** for manual cleanup without affecting parent templates or job history.

## Companion `stx-java-proxy`

In both Kubernetes Session clusters and Application templates, `stx-java-proxy` runs as a separate helper process in the same namespace for workbench DAG parsing, connection tests, connector parameter docs, Checkpoint inspection, storage probes, built-in connector scanning, and loading image defaults (it carries no sync data traffic).

- **How it runs**: Uses the same SeaTunnel image, mounts the proxy JAR via a `ConfigMap`, and runs a 1-replica `Deployment` + `Service` (default port **18080**). Under **External Endpoint**, it publishes a `NodePort` (`30000-32767`) automatically: setting the proxy port within `30000-32767` (with no separate NodePort override) links the container port and NodePort to the exact same port; leaving it at `18080` lets Kubernetes auto-allocate a NodePort, and an external URL override is also supported.
- **Volume cloning**: In Session mode, inherits config, plugin, and shared storage volumes from the engine workload while skipping single-Pod `RWO` PVCs to prevent cross-node mount deadlocks.
- **Default memory**: Defaults to `-Xms64m -Xmx512m` with container memory `limits` / `requests` derived automatically from the heap ceiling.

Manage status, logs, start/stop, and restart under **Runtime → Java Proxy** for Session clusters, or **Manage template → Plugins & Proxy** for Application templates. Session clusters support four modes (Application templates require managed hosting):

| Mode | Description |
| :--- | :--- |
| **Managed** (default) | Provisioned, health-checked, and rolled with image upgrades automatically by STX |
| **Reuse cluster** | Reuses another cluster's companion `stx-java-proxy` on the same host and namespace |
| **External** | Connects to a user-provided external proxy URL |
| **Disabled** | Turns off the helper process; workbench smart-assist capabilities stay unavailable |

## Day-to-day operations, image upgrade, and deletion boundaries

Common operations in the Kubernetes cluster detail view:

| Action | Web UI entry | Behavior |
| :--- | :--- | :--- |
| **Pods & logs** | **Nodes** | Displays the **Current image** at the top with one-click copy; filter Pods by status (Ready / Abnormal) and role, browse **head / tail** logs with virtual scrolling, line-window presets, keyword filtering, and **Download full logs** |
| **Scale replicas (Session)** | **Nodes** → **Adjust Replicas** | Updates only workloads whose desired count changed; Worker replicas can scale down to `0` |
| **Rollout restart / recreate Pod (Session)** | **Nodes** → **Rollout Restart** / row action | Restarts all Pods of a role in rolling order; recreating a single Pod deletes it for controller recreation (requires delete permission) |
| **Edit ConfigMap** | Session: **Configs**; Application: **Manage template → Configs** | Session supports editing ConfigMap files with **Save and roll-restart to apply**; Application templates support **Load defaults from image** and apply edits to future jobs |
| **Upgrade image (Session)** | Top bar or **Ops → Upgrades** | Hides agent-based Process Guard on Kubernetes and routes **Ops → Upgrades** directly to **Upgrade Image**; rolls Master/Worker (or Hybrid) workloads and companion `stx-java-proxy` to the new tag while syncing private registry pull Secrets; non-semver tags (such as `prod-202604`) do not overwrite an explicit engine version |
| **Inspect built-in plugins** | Session: **Plugins**; Application: **Manage template → Plugins & Proxy** | Read-only view of connectors baked into the image; add or remove connectors by upgrading the cluster or template image |
| **Monitoring, alerts & Web UI** | **Overview** / **Runtime → Web UI** / **Home Dashboard** | Session scrapes engine metrics automatically (**Direct Cluster Network** scrapes each Pod using its role-specific metrics port; **External Endpoint** scrapes the Master Service external URL; Application templates are excluded); while engine Pods are starting up, the overview displays **Cluster is starting** rather than an unhealthy alert and turns healthy automatically once ready; availability alerts evaluate per-Pod `node_offline` / `node_recovered`, `master_unavailable`, and `worker_insufficient` without firing `agent_offline`; proxies active Master Web UI when Master HTTP port is configured; the **Hosts** dashboard shows Kubernetes host connection status (without host OS metrics) |
| **Errors, inspections & diagnostic packages** | **Ops → Diagnostics** / **Diagnostics** | STX Server polls Pod logs every 15 seconds via Kubernetes API for Session clusters and active/recent (30 min) App instances (plus immediate capture on App job failure, grouped under the parent template); inspections cover Session clusters, Application templates (host reachability and companion Proxy health), and App instances (Pod readiness, abnormal waiting states, high restarts ≥3/≥10, namespace `Warning` events, and failed status); diagnostic packages collect ConfigMap snapshots and Pod log samples (target a specific App instance rather than a template for Pod logs; Thread Dump and JVM Dump are skipped automatically without `stx-agent`) |
| **Runtime storage & engine timezone** | **Runtime → Checkpoint / IMAP** | Automatically lists remote Checkpoint / IMAP files for external `S3` storage; because Kubernetes clusters have no host heartbeat, engine timestamps default to `UTC` (override with the `STX_SEATUNNEL_TIMEZONE` IANA timezone env var on STX Server, e.g. `Asia/Shanghai`) |

### Resource boundaries when deleting

Both single-cluster delete and multi-select **Delete selected** default to removing only STX control-plane records and companion `stx-java-proxy`; SeaTunnel workloads and Services in Kubernetes are deleted only when you opt in via the checkbox (**external PVCs and the Namespace are never deleted**):

| Resource type | Default (unchecked) | With workload deletion checked |
| :--- | :--- | :--- |
| **Session · Managed deploy** | Removes control-plane record and companion `stx-java-proxy` only; leaves engine workloads running | Uninstalls STX-deployed StatefulSets, Services, managed ConfigMap, and pull Secrets (external PVCs preserved); without delete RBAC, scales workloads to `0` and prints a label-scoped `kubectl delete` command |
| **Session · Adopted** | Unbinds from STX and removes companion `stx-java-proxy` only; leaves user workloads and Services untouched | Deletes the registered workloads and Master Service (lists exact target resources in the namespace; **external ConfigMaps and PVCs are never deleted**); without delete RBAC, attempts scaling workloads to `0` and prompts enabling delete permissions |
| **Application template** | Removes the template record, STX-managed ConfigMap, and companion `stx-java-proxy`; **does not delete** finished or running job history | Same |
| **Ephemeral App (instance)** | Removes that ephemeral instance record (cancelling its K8s Job if still active); **does not affect** the parent template or companion `stx-java-proxy` | Same |

:::tip Before stopping or upgrading
Savepoint or pause critical streaming jobs before running an image upgrade, scaling down, or triggering a rollout restart.
:::

---

Next steps:
- Switch Execution Mode to **K8s Session** or **K8s Application** in [Debug workbench](../workbench/overview) to select a cluster or template and run jobs
- Manage Kubernetes hosts, registries, Session clusters, and Application templates from the terminal in [STX CLI · Kubernetes](../architecture/cli#kubernetes)
- For physical / VM clusters, see [Host management](./host-management) and [Cluster management](./cluster-management)
