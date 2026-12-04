---
title: Kubernetes hosts
sidebar_label: Kubernetes
description: Connect Kubernetes clusters to STX with network modes, in-cluster local onboarding, isolated RBAC accounts, and a ready-to-apply rbac.yaml.
---

STX manages containerized SeaTunnel through the Kubernetes API **without installing `stx-agent` inside Pods**.

- **Version requirements**: **Kubernetes ≥ 1.18** for **Session** clusters (**≥ 1.19** with Helm Ingress); **≥ 1.22** for **Application** mode (GA in 1.24+).

## Connection modes and network requirements

| Connection mode | When to use | Key behavior |
| :--- | :--- | :--- |
| **Direct Cluster Network** (default) | STX shares the cluster Pod network (e.g. Helm inside the same cluster) | Reaches cluster Service DNS / Pod IP directly—no NodePort or Ingress needed |
| **External Endpoint** | STX runs outside the cluster | Managed Session and `stx-java-proxy` auto-publish `NodePort` (`30000-32767`, overridable via Ingress / LB); adopted clusters auto-detect `NodePort` Master Services and only require an external URL for non-`NodePort` Services |

:::warning
Engine event reporting and Workbench **data preview** require engine Pods to call back to STX Server (blank inherits `app.external_url`). Never use `127.0.0.1` or `localhost`.
:::

## Onboarding options

### 1. STX inside Kubernetes (auto-registered `local`)

Deploying STX via [Helm](../../get-started/deployment-options#kubernetes-helm) automatically registers the hosting cluster as host **`local`** using in-cluster identity (the Helm release ServiceAccount, e.g. `stx / stx`)—no kubeconfig or token needed.

- **Two namespaces**: `-n stx` runs STX; `rbac.targetNamespaces` lists target SeaTunnel namespaces (defaults to `-n stx` when omitted).
- **Additional namespaces**: Open host `local` → **Control-plane namespace authorization** and apply via **Helm (Recommended)** or **kubectl temporary grant**. Deleting `local` stops auto-recreation; reconnect anytime from Host management.

### 2. External or additional clusters

Entry: **Host management** → **Create host** → **Kubernetes**. Supports Kubeconfig (file upload recommended; auto-cleans terminal line wraps) and Token auth, with a read-only precheck before saving.

![Connect Kubernetes host wizard: select RBAC permissions, copy the one-click apply command or YAML, and generate a standalone kubeconfig](/img/screenshots/53-k8s-host-wizard.png)

Credentials are stored encrypted and never echoed; inspect expiry, test connectivity, or **Rotate Credentials** from host details (expired credentials mark the host offline until rotated):

![Kubernetes host detail: inspect connection settings, credential expiry, test connection, or rotate credentials](/img/screenshots/53b-k8s-host-detail.png)

## Isolated accounts and one-click `rbac.yaml`

STX separates its manager identity from engine Pods:

| Account | Scope & default name | Default permissions |
| :--- | :--- | :--- |
| **STX manager account** | Helm release SA for `local`; `stx-manager` for external clusters | Single-namespace core ops; **Delete rules enabled by default**, **Secret** and **Application jobs** opt-in (unified across Helm and Web UI templates) |
| **Application engine account** | Required for **Kubernetes Application** mode only (`seatunnel-application`) | Scoped to target-namespace `pods` management and `batch/jobs` read (Session uses DNS discovery and needs no engine account) |

Complete single-namespace manifest for external clusters (namespace `seatunnel`; remove any optional blocks you do not need):

<details class="docs-details">
<summary>Expand full stx-rbac.yaml manifest</summary>

```yaml title="stx-rbac.yaml"
# 1. STX manager account (stx-manager)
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
  # --- Required core rules ---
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

  # --- Enabled by default: Delete rules (remove for zero-delete mode) ---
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

  # --- Optional: K8s Application jobs (remove if unused) ---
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

  # --- Optional: Secret rules (auto-create pull Secrets; remove if pre-creating imagePullSecrets) ---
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
# 2. Application engine account (required for K8s Application mode only; remove for Session-only)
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

</details>

Apply and generate 10-year credentials (`87600h`):

```bash
kubectl create namespace seatunnel --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f stx-rbac.yaml

# Generate standalone kubeconfig file (recommended: upload directly in the wizard)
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

# Or issue a Bearer Token directly
kubectl -n seatunnel create token stx-manager --duration=87600h
```

---

Next:
1. For private images, register under [Container registries](../../packages-plugins/package-management#container-registries) (`docker.io` is built in)
2. Create a cluster: [Kubernetes Session](../clusters/k8s-session) or [Kubernetes Application](../clusters/k8s-application)
