---
title: Kubernetes hosts
sidebar_label: Kubernetes
description: Onboard Kubernetes clusters to STX with connection modes, in-cluster local registration, external cluster wizard, isolated RBAC accounts, and a ready-to-apply rbac.yaml.
---

STX manages containerized SeaTunnel through the Kubernetes API **without installing `stx-agent` inside Pods**. Connect your Kubernetes host here, then deploy [Kubernetes Session](../clusters/k8s-session) or [Kubernetes Application](../clusters/k8s-application).

**Minimum Kubernetes versions**:

- Deploying STX and managing **Session** clusters: **≥ 1.18** (**≥ 1.19** when Helm Ingress is enabled)
- Running **Kubernetes Application** mode: **≥ 1.22** (GA in 1.24+; versions 1.23 and below have not undergone full regression testing)

## Connection modes and network paths

Define how STX Server reaches engine Master (`8080`) and `stx-java-proxy` (`18080`) endpoints inside the cluster:

| Connection mode | Where STX runs | Traffic path | Endpoint requirements |
| :--- | :--- | :--- | :--- |
| **Direct Cluster Network** (default) | Inside the same Kubernetes cluster, or directly routable to Pod network | STX Server → in-cluster Service DNS / Pod IP | No NodePort or Ingress required |
| **External Endpoint** | External host outside the cluster | STX Server → API Server + external endpoint | Managed Session and `stx-java-proxy` auto-publish `NodePort` (`30000-32767`, overridable with Ingress / LB); adopted clusters auto-detect `NodePort` Master Services and only require a URL for non-`NodePort` Services |

**Examples** (STX install machine `10.0.0.10`, K8s node `10.0.0.30`):

| Scenario | Connection mode | Configuration |
| :--- | :--- | :--- |
| STX runs outside K8s on `10.0.0.10` | **External Endpoint** | Leave blank to use auto-allocated NodePorts or enter Ingress / LB overrides; for event reporting, set callback URL to `http://10.0.0.10:17800` |
| STX runs inside K8s via Helm | **Direct Cluster Network** | Connects to Master (`8080`) and `stx-java-proxy` (`18080`) over cluster DNS |

:::warning
Engine event reporting and Workbench **data preview** require engine Pods to call back to STX Server (blank inherits `app.external_url`). Never use `http://127.0.0.1:17800` or `localhost`—loopback inside a container resolves to the Pod itself.
:::

## Option 1: STX running inside Kubernetes (auto-registered `local`)

When STX is deployed via [Helm](../../get-started/quick-start#kubernetes-helm) (`localCluster.autoRegister=true` by default), STX automatically registers the hosting cluster as host **`local`** using **In-Cluster Identity** (the Helm release ServiceAccount such as `stx / stx`—never `stx-manager`), with no kubeconfig or token required.

- **Two namespace roles**: `-n stx` hosts STX itself; `rbac.targetNamespaces` specifies target namespaces for SeaTunnel workloads (defaults to `-n stx` when unset).
- **Granting or updating namespaces**: Open host **`local`** details → **Control-plane namespace authorization**, enter the target namespace, check optional permissions, and choose between:
  - **Helm (Recommended)**: copy the `helm upgrade` command so permissions persist across future upgrades.
  - **kubectl temporary grant**: copy the one-line `kubectl apply` heredoc to take effect immediately (update your Helm values before your next `helm upgrade`).
- **Reconnect after deletion**: Deleting host `local` prevents automatic recreation on restart; reconnect anytime via **Host management → Connect the cluster STX runs in → Connect** (or `stx host k8s local register --confirm`).

## Option 2: Connect an external or additional Kubernetes cluster

Web UI: **Host management** → **Create host** → select **Kubernetes**. The wizard runs in three steps with read-only verification before saving:

1. **Access & Scope**: Enter host name and target namespace (default `seatunnel`). Connection mode is inferred from the auth method and can be overridden under **Advanced Options**.
2. **RBAC & Credentials**:
   - Choose **Generate RBAC template** to copy single-namespace YAML / one-click `kubectl apply` heredoc and credential generation commands, or **Import existing credentials**.
   - Auth modes: **Kubeconfig** (default; supports file upload or paste with automatic cleanup of terminal-wrapped lines), **Token** (API URL + Bearer Token + optional CA cert), and **In-Cluster Identity** (only when STX runs in a Pod).
3. **Verify & Save**: Runs a 4-stage read-only probe (**Format** → **Network & TLS** → **Auth** → **Control-Plane RBAC**, 15s timeout, creates no K8s objects). Click **Save Host** after passing.

![Connect Kubernetes host wizard: ① select RBAC permissions ② copy one-click apply command or YAML ③ generate standalone kubeconfig](/img/screenshots/53-k8s-host-wizard.png)

## Isolated accounts and complete `rbac.yaml`

STX enforces a 1+1 identity split and never assigns its manager account to SeaTunnel engine Pods:

| Account | Default name & scope | Permissions |
| :--- | :--- | :--- |
| **STX manager account** | Helm release SA (e.g. `stx`) for `local`; default `stx-manager` for external clusters | Used by STX Server to manage the target namespace (Session clusters use `service-dns` discovery by default and do not require a separate engine account) |
| **Application engine account** | Required for **Kubernetes Application** mode only; default `seatunnel-application` (never falls back to `default`) | Lets the Master Pod dynamically spawn and reclaim Worker Pods: `pods` (`get/list/watch/create/delete/deletecollection`) and `batch/jobs` (`get`) |

**Manager permission blocks** (defaults are unified across Helm `values.yaml`, external host wizard, and `local` namespace grants):

| Block | Default | Capabilities |
| :--- | :---: | :--- |
| **Required core rules** | Required | `pods` (`get/list`), `pods/log` (`get`), `services` / `configmaps` (`get/list/create/update/patch`), `statefulsets` / `deployments` (`get/list/create/update/patch`), `replicasets` (`get/list`), `serviceaccounts` (`get/list`) |
| **Delete rules** | **Enabled** | Allows UI deletion of SeaTunnel workloads, Services, managed ConfigMaps, and single-Pod recreate in authorized namespaces; uncheck to keep zero delete rights (scale/suspend + cleanup command) |
| **K8s Application jobs** | Off (opt-in) | `batch/jobs` (`get/list/create/patch/delete`), `pods` (`delete/deletecollection`), temporary `-rest` `services` (`delete`), `events` (`list`), and `secrets` (`get/create/delete`) for `job.conf` |
| **Secret rules** | Off (opt-in) | Lets STX auto-create private registry pull Secrets; skip if operators pre-create `imagePullSecrets` |

### Complete `stx-rbac.yaml` (one-click external cluster setup)

Below is the complete single-namespace manifest for namespace `seatunnel` (including both `stx-manager` and `seatunnel-application`). Adjust `namespace` and remove any optional blocks you do not need before applying:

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

  # --- Enabled by default: Delete rules (delete workloads, Services, ConfigMaps, single-Pod recreate; remove for zero-delete mode) ---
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

Apply and generate credentials (default token lifetime **10 years / `87600h`**):

```bash
# 1. Create namespace if missing and apply RBAC
kubectl create namespace seatunnel --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f stx-rbac.yaml

# 2a. Generate standalone kubeconfig file (recommended: upload directly in the wizard to avoid copy line wraps)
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

# 2b. Or issue a Bearer Token directly (for Token auth mode)
kubectl -n seatunnel create token stx-manager --duration=87600h
```

## Permission tiers and credential rotation

| Permission scope | Meaning |
| :--- | :--- |
| **Full** | Core rules satisfied plus cross-namespace listing |
| **Minimal** | Single-namespace core rules satisfied without requiring a `ClusterRole` |
| **Insufficient** | One or more core rules denied; expand details, apply missing rules, and click **Retest** |

Credentials are stored encrypted and never returned in plaintext. From host details, check expiry, edit in place (blank keeps existing secrets), or run **Rotate Credentials**; expired credentials mark the host **Credential Expired** (offline) until rotated.

![Kubernetes host detail: inspect connection settings, credential expiry, test connection, or rotate credentials](/img/screenshots/53b-k8s-host-detail.png)

---

Next steps:
1. If using private images, configure [Package Management · Container registries](../../packages-plugins/package-management#container-registries) (`docker.io` is pre-configured)
2. Create a cluster: [Kubernetes Session (persistent)](../clusters/k8s-session) or [Kubernetes Application (per-job)](../clusters/k8s-application)
