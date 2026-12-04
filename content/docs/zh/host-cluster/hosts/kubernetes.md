---
title: Kubernetes 主机
sidebar_label: Kubernetes
description: 接入 Kubernetes 集群作为 STX 运行底座，涵盖网络路径、local 自动接入、外部集群权限和一键 rbac.yaml。
---

STX 通过 Kubernetes API 管理容器化 SeaTunnel，**无需在 Pod 内安装 `stx-agent`**。

- **版本要求**：管理 **Session** 集群需 **Kubernetes ≥ 1.18**（开启 Helm Ingress 需 **≥ 1.19**）；使用 **Application** 模式需 **≥ 1.22**（1.24+ 全量 GA）。

## 连接方式和网络要求

| 连接方式 | 适用场景 | 关键说明 |
| :--- | :--- | :--- |
| **直连集群网络**（默认） | STX 和集群 Pod 网络互通（如 Helm 部署在同集群内） | 直连集群内 Service DNS 或 Pod IP，无需 NodePort 或 Ingress |
| **集群外入口** | STX 运行在集群外独立主机 | 托管 Session 和 `stx-java-proxy` 自动发布 `NodePort`（`30000-32767`，可覆写 Ingress / LB）；纳管集群自动探测 `NodePort` Master Service，非 `NodePort` 时需填外部地址 |

:::warning
事件上报和工作台 **数据预览** 需要引擎 Pod 回连 STX Server（留空继承 `app.external_url`），不要设为 `127.0.0.1` 或 `localhost`。
:::

## 接入方式

### 1. STX 运行在集群内（自动接入 `local`）

通过 [Helm](../../get-started/deployment-options#kubernetes-helm) 部署 STX 时，默认自动以集群内身份（Helm Release 账号，如 `stx / stx`）将所在集群登记为主机 **`local`**，无需导入 kubeconfig 或 Token。

- **双命名空间**：`-n stx` 跑 STX 控制面，`rbac.targetNamespaces` 指定 SeaTunnel 目标命名空间（留空复用 `-n stx`）。
- **追加命名空间权限**：在主机 `local` 详情的 **控制面命名空间授权** 中选择 **Helm 方式（推荐）** 或 **kubectl 临时补权** 执行即可；手动删除 `local` 后可在主机管理页一键重新接入。

### 2. 接入外部或其他集群

入口：**主机管理** → **创建主机** → 选择 **Kubernetes**，支持 Kubeconfig（推荐上传文件，自动清洗复制折行）和 Token 认证，保存前自动执行只读体检。

![接入 Kubernetes 集群向导：按需勾选控制面权限项，一键复制应用命令或 YAML，并生成专属 Kubeconfig 文件](/img/screenshots/53-k8s-host-wizard.png)

凭据加密存储且不回显明文；可在主机详情查看凭据到期时间、测试连接或 **轮换凭据**（过期后主机自动离线，轮换后恢复）：

![Kubernetes 主机详情：查看连接方式、凭据到期时间并执行测试连接或轮换凭据](/img/screenshots/53b-k8s-host-detail.png)

## 账号隔离和一键 `rbac.yaml`

STX 严格隔离控制面和引擎运行身份，不把控制面账号赋给引擎 Pod：

| 账号 | 用途和默认名 | 默认权限策略 |
| :--- | :--- | :--- |
| **STX 控制面账号** | 集群内 `local` 用 Helm Release 账号；外部模板默认 `stx-manager` | 仅单命名空间核心运维权；**删除权限默认开启**，**Secret 管理** 和 **Application 作业** 默认关闭、按需开启 |
| **Application 引擎账号** | 仅 **Kubernetes Application** 模式必填，默认 `seatunnel-application` | 仅授予目标命名空间 `pods` 动态管理和 `batch/jobs` 只读（Session 模式默认走 DNS 发现，不要求建引擎账号） |

外部集群单命名空间完整模板如下（以命名空间 `seatunnel` 为例，不用的可选段可直接删去）：

<details class="docs-details">
<summary>展开完整 stx-rbac.yaml 清单（点击复制）</summary>

```yaml title="stx-rbac.yaml"
# 1. STX 控制面账号（stx-manager）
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
  # --- 核心必选 ---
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

  # --- 默认开启：删除权限（希望零删除时删去此段） ---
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

  # --- 可选：支持 K8s Application 作业（不用 Application 可删去此段） ---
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

  # --- 可选：Secret 管理权限（自动代建私仓拉取 Secret；预建 imagePullSecrets 时可删去） ---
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
# 2. Application 引擎账号（仅 K8s Application 模式需要；只用 Session 可删去此段）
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

一键应用并生成 10 年有效期凭据（`87600h`）：

```bash
kubectl create namespace seatunnel --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f stx-rbac.yaml

# 生成独立 kubeconfig 文件（推荐在向导直接上传，避免终端复制折行）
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

# 或仅签发 Bearer Token
kubectl -n seatunnel create token stx-manager --duration=87600h
```

## 下一步

- 使用私有镜像时，先前往 [镜像仓库](../../packages-plugins/package-management#镜像仓库) 登记（已预置 `docker.io`）
- 创建集群：[Kubernetes Session](../clusters/k8s-session) 或 [Kubernetes Application](../clusters/k8s-application)
