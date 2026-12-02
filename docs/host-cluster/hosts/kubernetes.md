---
title: Kubernetes 主机
sidebar_label: Kubernetes
description: 接入 Kubernetes 集群作为 STX 运行底座，涵盖连接方式、local 自动接入、外部集群向导、控制面和引擎账号隔离及完整 rbac.yaml。
---

STX 通过 Kubernetes API 管理容器化 SeaTunnel，**无需在 Pod 内安装 `stx-agent`**。本文完成 Kubernetes 主机接入和权限准备；接入后即可创建 [Kubernetes Session](../clusters/k8s-session) 或 [Kubernetes Application](../clusters/k8s-application)。

**Kubernetes 最低版本要求**：

- 部署 STX 和管理 **Session** 集群：**≥ 1.18**（启用 Helm Ingress 需 **≥ 1.19**）
- 使用 **Kubernetes Application** 模式：**≥ 1.22**（1.24+ 全量 GA；1.23 及以下未经完整回归测试）

## 连接方式和网络路径

接入主机时，需要明确 STX Server 访问集群内引擎 Master（默认 `8080`）和 `stx-java-proxy`（默认 `18080`）的路径：

| 连接方式 | 适用位置 | 访问路径 | 入口和端口要求 |
| :--- | :--- | :--- | :--- |
| **直连集群网络**（默认） | STX 运行在同一 Kubernetes 集群内，或与 Pod 网络互通 | STX Server → 集群内 Service DNS / Pod IP | 无需暴露 NodePort 或 Ingress |
| **集群外入口** | STX 运行在集群外独立主机 | STX Server → API Server + 外部入口 | 托管 Session 和 `stx-java-proxy` 自动发布 `NodePort`（`30000-32767`，可覆写 Ingress / LB）；纳管已有集群自动探测 `NodePort` Master Service，非 `NodePort` 时需填外部地址 |

**举例**（假设 STX 安装机为 `10.0.0.10`，K8s 节点为 `10.0.0.30`）：

| 场景 | 连接方式 | 关键配置 |
| :--- | :--- | :--- |
| STX 在集群外 `10.0.0.10` | **集群外入口** | 留空使用自动分配的 NodePort，或填 Ingress / LB 覆写地址；开启事件上报时回调地址填 `http://10.0.0.10:17800` |
| STX 通过 Helm 跑在目标 K8s 内 | **直连集群网络** | 直接经集群内 DNS 访问 Master（`8080`）和 `stx-java-proxy`（`18080`） |

:::warning
引擎事件上报和工作台 **数据预览** 需要引擎 Pod 回连 STX Server（回调地址留空会继承 `app.external_url`）。不要设为 `http://127.0.0.1:17800` 或 `localhost`——容器内回环地址指向 Pod 自身，无法回连。
:::

## 方式一：STX 运行在集群内（自动接入 `local`）

通过 [Helm](../../get-started/quick-start#kuberneteshelm) 将 STX 部署在 Kubernetes 集群内时（默认 `localCluster.autoRegister=true`），STX 自动以 **集群内身份**（Helm Release ServiceAccount，如 `stx / stx`，不涉及 `stx-manager`）将所在集群登记为主机 **`local`**，无需导入 kubeconfig 或 Token。

- **双命名空间划分**：`-n stx` 运行 STX 自身控制面组件；`rbac.targetNamespaces` 指定 STX 要管理的 SeaTunnel 业务命名空间（留空则复用 `-n stx`）。
- **追加或更新命名空间权限**：打开主机 **`local`** 详情 → **控制面命名空间授权**，输入目标命名空间并按需勾选权限项，支持两种方式切换：
  - **Helm 方式（推荐）**：复制 `helm upgrade` 命令更新 `rbac.targetNamespaces` 等参数，后续 Helm 升级不会覆盖权限。
  - **kubectl 临时补权**：复制一键 `kubectl apply` heredoc 命令立即生效（后续执行 `helm upgrade` 时请同步更新 values）。
- **删后重连**：手动删除 `local` 主机后重启不会自动重建；随时可在 **主机管理** 点击 **接入 STX 所在集群 → 一键接入**（或执行 `stx host k8s local register --confirm`）恢复。

## 方式二：接入外部或其他 Kubernetes 集群

Web UI：**主机管理** → **创建主机** → 主机类型选 **Kubernetes**，按三步完成（先只读体检再保存）：

1. **连接与范围**：填主机名称和目标命名空间（默认 `seatunnel`）；连接方式会根据认证模式自动推断，需要覆盖时在 **高级选项** 手动切换。
2. **授权与凭据**：
   - 选 **生成控制面授权模板** 复制单命名空间 YAML / 一键 `kubectl apply` 命令和凭据签发命令，或选 **导入已有凭据**。
   - 认证方式支持 **Kubeconfig**（默认，支持上传文件或粘贴，前后端自动清洗终端复制造成的折行）、**Token**（API 地址 + Bearer Token + 可选 CA 证书）和 **集群内身份**（仅 STX 跑在 Pod 内可用）。
3. **预检与保存**：执行 4 阶段只读体检（**格式** → **网络与 TLS** → **认证** → **控制面 RBAC**，超时 15 秒，不创建任何 K8s 对象），通过后点 **保存主机**。

![接入 Kubernetes 集群向导：① 按需勾选控制面权限项 ② 一键复制应用命令或 YAML ③ 生成专属 Kubeconfig 文件](/img/screenshots/53-k8s-host-wizard.png)

## 账号隔离和完整 `rbac.yaml`

STX 采用「1+1」身份隔离，绝不把控制面账号赋给 SeaTunnel 引擎 Pod：

| 账号 | 适用场景和默认名 | 权限范围 |
| :--- | :--- | :--- |
| **STX 控制面账号** | 集群内 `local` 用 Helm Release 账号（如 `stx`）；外部集群模板默认 `stx-manager` | 供 STX Server 管理目标命名空间（Session 集群默认走 `service-dns` 发现节点，不要求单独建引擎账号） |
| **Application 引擎账号** | 仅 **Kubernetes Application** 模式必填，默认 `seatunnel-application`（不回退 `default`） | 供 Master Pod 动态创建和回收 Worker Pod：`pods`（`get/list/watch/create/delete/deletecollection`）和 `batch/jobs`（`get`） |

**控制面权限模块**（Helm `values.yaml`、外部集群向导和 `local` 命名空间授权三处默认选项完全一致）：

| 权限块 | 默认勾选 | 覆盖能力 |
| :--- | :---: | :--- |
| **核心必选** | 必选 | `pods`（`get/list`）、`pods/log`（`get`）、`services` / `configmaps`（`get/list/create/update/patch`）、`statefulsets` / `deployments`（`get/list/create/update/patch`）、`replicasets`（`get/list`）、`serviceaccounts`（`get/list`） |
| **删除权限** | **默认开启** | 允许在 Web UI 删除授权命名空间内的 SeaTunnel 工作负载、Service、受管 ConfigMap 和重建单 Pod；取消勾选时保持零删除权限（缩容/挂起停机并输出清理命令） |
| **支持 K8s Application 作业** | 否（按需勾选） | `batch/jobs`（`get/list/create/patch/delete`）、`pods`（`delete/deletecollection`）、临时作业 `-rest` `services`（`delete`）、`events`（`list`）及 `job.conf` 所需的 `secrets`（`get/create/delete`） |
| **Secret 管理权限** | 否（按需勾选） | 允许 STX 自动代建私仓拉取 Secret；若由运维预建 `imagePullSecrets` 无需勾选 |

### 完整 `stx-rbac.yaml`（外部集群一键创建）

以下为外部集群单命名空间完整模板（以命名空间 `seatunnel` 为例，含控制面 `stx-manager` 和 Application 引擎 `seatunnel-application`）。按需修改 `namespace` 或删去不需要的可选块即可直接应用：

```yaml title="stx-rbac.yaml"
# 1. STX 控制面账号（stx-manager）：供 STX Server 管理当前命名空间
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
  # --- 核心必选：部署、更新和读取日志 ---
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

  # --- 默认开启：删除权限（删除工作负载、Service、ConfigMap 和重建单 Pod；希望零删除时删去此段） ---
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

  # --- 可选：支持 K8s Application 作业（不使用 Application 模式可删去此段） ---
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

  # --- 可选：Secret 管理权限（自动代建私仓拉取 Secret；预建 imagePullSecrets 时可删去此段） ---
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
# 2. Application 引擎账号（seatunnel-application）：与控制面隔离，仅使用 K8s Application 模式时需要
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

一键创建命名空间、应用 RBAC 并生成凭据（默认有效期 **10 年 / `87600h`**）：

```bash
# 1. 创建命名空间（已存在时跳过）并应用 RBAC
kubectl create namespace seatunnel --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f stx-rbac.yaml

# 2a. 生成独立 kubeconfig 文件（推荐，在向导直接点「上传文件」，避免复制折行）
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

# 2b. 或仅签发 Bearer Token（配合 Token 认证使用）
kubectl -n seatunnel create token stx-manager --duration=87600h
```

## 权限分级和凭据轮换

| 权限范围 | 说明 |
| :--- | :--- |
| **全面授权** | 核心权限齐备，且支持跨命名空间列举 |
| **最小授权** | 单命名空间核心权限齐备，不要求集群级 `ClusterRole` |
| **权限不足** | 缺少核心必选权限；展开核验明细补齐后点 **重新检测** |

凭据加密存储且接口永不回显明文。后续可在主机详情查看到期时间、原地编辑（凭据留空保持原值）或执行 **凭据轮换**；凭据到期后主机自动标为 **凭据已过期** 并离线，轮换后恢复。

![Kubernetes 主机详情：查看连接方式、凭据到期时间并执行测试连接或轮换凭据](/img/screenshots/53b-k8s-host-detail.png)

---

下一步：
1. 如需使用私有镜像，先配置 [安装包管理 · 镜像仓库](../../packages-plugins/package-management#镜像仓库)（系统已预置 `docker.io`）
2. 按需创建集群：[Kubernetes Session（常驻集群）](../clusters/k8s-session) 或 [Kubernetes Application（按作业隔离）](../clusters/k8s-application)
