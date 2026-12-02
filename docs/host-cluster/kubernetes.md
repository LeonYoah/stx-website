---
title: Kubernetes
sidebar_label: Kubernetes
description: 接入 Kubernetes 主机、配置最小权限与镜像仓库，使用 Kubernetes Session 与 Kubernetes Application 模式运行和运维 SeaTunnel。
---

STX 通过 Kubernetes API 管理容器化 SeaTunnel，**无需在 Pod 内安装 `stx-agent`**。版本要求：部署 STX 与管理 **Session** 集群需 **Kubernetes 1.18+**（开启 Helm Ingress 需 **1.19+**），使用 **Kubernetes Application** 模式需 **Kubernetes 1.22+**（1.24+ 全量 GA；1.23 及以下未经完整回归测试）。

STX 在 Kubernetes 上支持两种部署模式：

| 部署模式 | 适用场景 | 集群与 Pod 形态 |
| :--- | :--- | :--- |
| **Kubernetes Session** | 常驻集群，多作业共享资源；支持**托管部署**与**纳管已有** | Master / Worker `StatefulSet`（或混合 `StatefulSet`）+ Service + ConfigMap |
| **Kubernetes Application** | 按作业拉起专属引擎 Pod，资源强隔离、完即销毁；也支持长跑流作业 | 先建 **Application 模板**，每次提交作业动态拉起 `batch/v1 Job`（单 Master Pod）+ 独立 Worker Pods |

```mermaid
flowchart LR
  Host["1. 接入 Kubernetes 主机<br/>凭据与最小权限预检"] --> Reg["2. 配置镜像仓库<br/>预置 docker.io 或私仓"]
  Reg --> Mode["3. 选择部署模式<br/>Session 集群 或 Application 模板"]
  Mode --> Ops["4. 调试与运维<br/>工作台 / 扩缩容 / 升级镜像 / 实例治理"]
```

## 连接方式与网络路径

接入 Kubernetes 主机和创建集群或模板时，需要明确 STX Server 与集群内引擎服务之间的访问路径：

| 连接方式 | 适用位置 | 访问路径 | 入口与端口要求 |
| :--- | :--- | :--- | :--- |
| **直连集群网络**（默认） | STX Server 与集群 Pod 网络互通（如运行在同一 Kubernetes 集群内） | STX Server → 集群内 Service DNS / Pod IP | 无需对外暴露 NodePort 或 Ingress |
| **集群外入口** | STX Server 运行在集群外独立主机 | STX Server → API Server（状态与日志）+ 外部入口（Master HTTP 与 `stx-java-proxy`） | **托管部署 Session** 与 **托管 `stx-java-proxy`** 均自动发布 `NodePort`（`30000-32767`，留空自动分配并自动拼装 K8s 主机 IP + NodePort，也可填外部访问地址覆盖以走 Ingress / LB）；**纳管已有**若 Master Service 为 `NodePort` 会自动探测直连，仅非 `NodePort` 时需填 Master 外部访问地址 |

### 举例

假设 STX 安装机为 `10.0.0.10`，Kubernetes 节点为 `10.0.0.30`：

| 场景 | 连接方式 | 关键地址填法 |
| :--- | :--- | :--- |
| STX 在集群外 `10.0.0.10`，连接外部 K8s | **集群外入口** | 托管部署和伴生 Proxy 可留空使用自动发布的 NodePort，或填 Ingress / LB 覆写地址；开启事件上报时，回调地址填 `http://10.0.0.10:17800` |
| STX 通过 Helm / Deployment 运行在目标 K8s 集群内 | **直连集群网络** | 直接经集群内 Service 访问 Master（`8080`）与 `stx-java-proxy`（`18080`） |

:::warning
开启引擎事件上报或使用工作台**数据预览**时，引擎 Pod 需要回连 STX Server（回调地址留空会继承 `app.external_url`）。不要将 `app.external_url` 或回调地址设为 `http://127.0.0.1:17800` / `localhost`——在容器内，回环地址指向 Pod 自身，无法回传事件或预览数据。
:::

## 接入 Kubernetes 主机

### STX 运行在集群内（自动接入 `local`）

通过 [Helm](../get-started/quick-start#kuberneteshelm) 将 STX 部署在 Kubernetes 集群内时（默认开启 `localCluster.autoRegister=true`），STX 启动后会自动使用 **集群内身份** 将所在集群登记为主机 **`local`**，无需配置 kubeconfig 或 Token。

- 如手动删除过 `local` 主机，重启后不会自动重建；随时可在 **主机管理** 点击 **接入 STX 所在集群 → 一键接入**（或执行 `stx host k8s local register --confirm`）重新登记。
- 需要把 SeaTunnel 部署到其他命名空间时，打开主机 **`local`** 详情 → **授权新命名空间**，输入目标命名空间并复制跨命名空间 `Role` / `RoleBinding` YAML（或 `kubectl` 命令）应用即可。

### 接入外部或其他 Kubernetes 集群

Web UI：**主机管理** → **创建主机**，主机类型选 **Kubernetes**。向导分三步，先只读体检通过再保存：

1. **连接与范围**：填写主机名称与目标命名空间（默认 `seatunnel`）；连接方式会根据认证类型自动推断（**直连集群网络** / **集群外入口**），需要覆盖时可在 **高级选项** 中手动切换。
2. **授权与凭据**：
   - 可选 **生成控制面授权模板**（按需勾选权限块后复制单命名空间 YAML 与令牌 / Kubeconfig 生成命令），或选 **导入已有凭据**。
   - 支持以下认证方式：
     - **Kubeconfig**（默认）：粘贴或导入后自动解析上下文、API 地址与便携性提示。
     - **Token**：填写 Kubernetes API 地址与 Bearer Token，可选填 PEM 格式 CA 证书或跳过 TLS 校验。
     - **集群内身份**：仅当 STX 运行在 Kubernetes Pod 内时可用，直接复用 Pod 挂载的 ServiceAccount 身份。
3. **预检与保存**：自动执行 4 阶段只读体检（**格式** → **网络与 TLS** → **认证** → **控制面 RBAC**，超时 15 秒，不写入任何 Kubernetes 对象）。通过后点 **保存主机**。

### 控制面账号与引擎运行账号隔离

STX 采用「1+1」身份隔离模型，严禁把 STX 控制面账号赋给引擎 Pod：

| 账号 | 默认名称 | 适用范围与权限 |
| :--- | :--- | :--- |
| **STX 控制面账号** | `stx-manager` | 供 STX Server 连接并管理目标命名空间（Session 集群默认采用 `service-dns` 发现节点，不要求单独建引擎账号；如需绑定集群已有账号，可在部署向导高级选项中指定） |
| **Application 引擎运行账号** | `seatunnel-application` | **Application 模式必填**（不回退 `default`）。供 Master Pod 动态创建与回收 Worker Pod，授予当前命名空间 `pods`（`get/list/watch/create/delete/deletecollection`）与 `batch/jobs`（`get`） |

**STX 控制面账号**单命名空间模板按模块勾选：

| 权限块 | 默认勾选 | 覆盖能力 |
| :--- | :--- | :--- |
| **核心必选** | 必选 | `pods`（`get/list`）、`pods/log`（`get`）、`services` / `configmaps`（`get/list/create/update/patch`）、`statefulsets` / `deployments`（`get/list/create/update/patch`）、`replicasets`（`get/list`）、`serviceaccounts`（`get/list`）。不含 `delete` 与 `secrets` |
| **支持 K8s Application 作业** | 是（推荐） | 授予 `batch/jobs`（`get/list/create/patch/delete`）、`pods`（`delete/deletecollection`）与临时作业 `-rest` `services`（`delete`）生命周期回收、`events`（`list`）及 `job.conf` 所需的 `secrets`（`get/create/delete`）；删除模板 Proxy 或托管 ConfigMap 请同时勾选「删除权限」 |
| **删除权限（可选）** | 外部模板默认不勾选（Helm 部署默认开启 `rbac.allowDelete=true`） | 允许在 Web UI 删除授权命名空间内的 SeaTunnel 工作负载、Service、受管 ConfigMap 与重建单 Pod；关闭时保持常驻资源零删除权限（缩容 / 挂起停机，并输出精准清理命令） |
| **Secret 管理权限（可选）** | 否 | 允许 STX 自动代建私有镜像仓库的拉取 Secret；若由运维预建 `imagePullSecrets` 则无需勾选 |

#### 完整 `rbac.yaml`（一键创建）

以下为单命名空间完整模板（以命名空间 `seatunnel` 为例，包含控制面账号 `stx-manager` 与 Application 引擎账号 `seatunnel-application`）。按需修改 `namespace` 或删去不需要的可选权限块即可直接应用：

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
  # --- 核心必选：部署、更新与读取日志 ---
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

  # --- 可选：支持 K8s Application 作业（不使用 Application 模式可删除此段） ---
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

  # --- 可选：删除权限（允许在 Web UI 删除工作负载、Service、ConfigMap 与重建单 Pod；不需要可删除此段） ---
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

  # --- 可选：Secret 管理权限（允许 STX 自动代建私仓拉取 Secret；预建 imagePullSecrets 时可删除此段） ---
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
# 2. Application 引擎运行账号（seatunnel-application）：与控制面隔离，仅使用 K8s Application 模式时需要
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

保存为 `stx-rbac.yaml` 后执行应用，并按认证方式签发凭据（Token 默认有效期 **10 年 / `87600h`**）：

```bash
# 1. 创建命名空间（如已存在可跳过）并应用 RBAC
kubectl create namespace seatunnel --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f stx-rbac.yaml

# 2a. Token 认证：生成 Bearer Token（填到 STX 主机创建向导的 Token 框）
kubectl -n seatunnel create token stx-manager --duration=87600h

# 2b. Kubeconfig 认证：导出独立的最小权限 kubeconfig（推荐）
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

体检结果按权限范围分为三档：

| 权限范围 | 说明 |
| :--- | :--- |
| **全面授权** | 核心权限齐备，且支持跨命名空间列举、自动创建集群专属 RBAC |
| **最小授权** | 单命名空间核心权限齐备，可正常部署与运维，不要求集群级 `ClusterRole` |
| **权限不足** | 缺少核心必选权限；展开核验明细补齐后点 **重新检测** |

模板生成的 Token 签发命令默认有效期为 **10 年（`87600h`）**。凭据经加密存储且接口永不回显明文；后续可在主机详情查看凭据到期时间、原地编辑（凭据留空保持原值）或执行 **凭据轮换**。若凭据已到期，主机状态会自动标记为 **凭据已过期** 并变为离线，轮换后恢复。

## 准备容器镜像仓库

在托管部署、创建 Application 模板或升级镜像前，确认目标镜像所在仓库已就绪。入口：Web UI **安装包与插件** → **安装包管理** → **镜像仓库**。

- 系统预置官方仓库 `docker.io`（默认镜像路径 `apache/seatunnel`，不可删除、地址不可改；可补充 Docker Hub 账号密码以防匿名拉取限流）。
- 使用私有仓库（如 `harbor.example.com` 或 `192.168.49.4:5000`）时，由管理员注册仓库地址、默认镜像名与凭据并测试连通性。

详细字段与操作见 [安装包管理 · 镜像仓库](../packages-plugins/package-management#镜像仓库)。

## Kubernetes Session（常驻集群）

Web UI 打开 **集群管理**，按来源选择入口：

| 来源 | 入口 | 适用场景 |
| :--- | :--- | :--- |
| **托管部署** | **创建集群** → **部署 Session 集群** → 部署环境选 **Kubernetes** | 由 STX 在目标命名空间部署标准 `StatefulSet`、Service、ConfigMap 与伴生 `stx-java-proxy` |
| **纳管已有** | **注册集群** → 部署环境选 **Kubernetes** | 集群内已有 SeaTunnel 工作负载；支持按命名空间 **扫描集群** 自动回填，只额外托管伴生 `stx-java-proxy` |

### 托管部署（6 步向导）

1. **基础信息**：填写集群名称与集群代码（用于生成确定的 K8s 资源名）；选择 **集群架构**（**分离架构**：Master 与 Worker 独立部署；**混合架构**：单进程混合 `StatefulSet`）；选择容器镜像（依次选仓库 → 镜像名 → 实时 Tag，并确认 SeaTunnel 引擎版本）。
2. **资源与主机**：选择在线的 Kubernetes 主机、选择或新建命名空间；设置副本数、CPU（核）与容器内存（MB）。高级选项可折叠配置已有 `imagePullSecrets`、引擎 `ServiceAccount`、Checkpoint PVC 等。
3. **运行配置**：确认 Master HTTP 端口、Hazelcast 端口、连接方式、Checkpoint / IMAP 存储与 **STX Java Proxy** 配置；按需开启引擎事件上报。
4. **环境预检**：自动核验 API 连通性、RBAC、同名资源冲突、引用对象存在性、镜像仓库与拉取凭据、版本语义、内存与堆配比及事件回调地址。存在错误级阻断项时无法继续部署；修改关键字段后需重新预检。
5. **执行部署**：提交后集群初始为 **部署中**；中途失败自动按 STX 归属标签逆序回收自建资源。
6. **完成**：待全部引擎 Pod 就绪且 Master `/overview` 可达后，状态自动收敛为 **运行中**。

关键默认值与约束：

| 配置项 | 默认值 / 约束 |
| :--- | :--- |
| **副本数（分离架构）** | Master `1`、Worker `2` |
| **Master HTTP 端口** | `8080`；引擎 HTTP 服务始终启用，不可关闭 |
| **Hazelcast 端口** | `5801`；不可与 Master HTTP 端口相同 |
| **指标端口与路径** | 默认跟随 Master HTTP 端口（`8080`）与 `/metrics`；可选自定义指标端口、Worker 指标端口与指标路径 |
| **外部入口 NodePort** | 留空自动分配，手动指定范围 `30000-32767` |
| **容器内存与 JVM 堆** | 容器内存最小可启动下限 `256 MB`；留空时默认按容器内存 **75%** 自动推导 JVM 堆（`Xms = Xmx`），并按剩余堆外预算自动限制 Metaspace；支持按角色自定义堆（上限为容器内存的 **80%**），堆或堆外低于 `512 MB` 时给出柔和提醒（大任务不建议低于 `512 MB`） |
| **镜像拉取凭据** | 支持三种策略：**自动**（公开镜像免密；若目标 ServiceAccount 已绑拉取 Secret 则自动复用；命中带凭据已登记仓库且主机有 Secret 权限时自动代建同步）、**集群全局免密**（复用集群默认凭据，不注入 Secret）、**指定已有 Secret**（手选或输入命名空间内已有 Secret） |
| **Checkpoint / IMAP 存储** | 支持 `LOCAL_FILE`、`S3`、`OSS`、`HDFS`（`LOCAL_FILE` 位于 Pod 内，重建后丢失，生产环境请使用 `S3` / `OSS` / `HDFS`；IMAP 支持从 Checkpoint 一键复制配置） |

### 纳管已有集群

若 STX 所在集群（`local`）中存在尚未纳管的 SeaTunnel 集群，**集群管理** 页顶部会直接提示发现数量，点击 **查看并纳管** 即可直达扫描界面。手动纳管步骤如下：

1. **集群管理** → **注册集群**，部署环境切到 **Kubernetes**。
2. 选择已接入的 Kubernetes 主机与命名空间，点 **扫描集群** 自动发现已有 SeaTunnel 工作负载（已纳管集群会标注 **已纳管**，防止重复登记），点击卡片自动回填工作负载名称、Service、ConfigMap，并自动根据 ConfigMap 与容器端口推断按角色的指标端口与路径（如开启 HTTP 时为 `8080` + `/metrics`，开启 Hazelcast REST 时按角色推断 Master `5801` / Worker `5802` + `/hazelcast/rest/instance/metrics`）。
3. 核对连接方式（选 **集群外入口** 时，若 Master Service 已是 `NodePort` 会自动探测直连，仅非 `NodePort` 类型需填写 Master 外部访问地址）、可选指标端口/路径与 **STX Java Proxy** 设置后保存。

保存前 STX 会校验目标工作负载、Service 与 ConfigMap 是否真实存在；保存后自动拉起伴生 `stx-java-proxy`。

## Kubernetes Application（按作业隔离）

Kubernetes Application 模式不在集群内常驻引擎节点，而是先定义一个 **Application 模板**；在工作台向该模板提交同步作业时，STX 为本次作业动态拉起独立的 Master Job 与 Worker Pods，结束后按保留时长自动回收。

### 创建 Application 模板（2 步抽屉）

Web UI：**集群管理** → **创建集群** → **新建 Kubernetes Application 模板**。

1. **基础与权限**：
   - 填写模板名称、模板标识，选择目标 Kubernetes 主机、命名空间与容器镜像（确认引擎版本）。
   - 指定 **Application 引擎 ServiceAccount**（必填，默认 `seatunnel-application`；下拉框自动过滤控制面账号）。若目标命名空间尚未创建该账号，展开 **查看并复制 Application 引擎 RBAC YAML** 并在集群侧执行 `kubectl apply` 后刷新。
   - 点击 **提交前预检** 核验连通性、主机控制面 Application 提交权限与引擎账号存在性。若主机控制面缺少提交权限，可先保存模板，再按提示前往主机管理补齐控制面 RBAC。
2. **资源与代理**：
   - 设置 Master（固定单 Pod）与 Worker 的默认 CPU（核）、内存（MB）、默认 Worker 数、**单 Worker Slot 数**，以及 Hazelcast（默认 `5801`）与 Master HTTP 端口（SeaTunnel `3.1.0` Application 模式默认禁用 `8080` REST V2，端口默认为 `0`；`3.1.0` 后续版本支持默认开启 `8080` REST V2）。
   - 配置 **STX Java Proxy**（Application 模板下为**必选托管**，用来在 0 作业状态下支撑工作台配置校验、DAG 预览、插件反射、存储探活与拉取镜像默认配置）。
   - 按需展开 **高级选项**（分三组）：
     - **存储与事件**：Checkpoint 共享 `RWX` PVC 与挂载目录、事件上报开关、启动超时、**5801 REST V1** 与 **外部模式临时 NodePort** 开关。
     - **调度与标签**：Master / Worker 独立 `nodeSelector`、容忍（Tolerations）、Pod Labels / Annotations 与附加拉取 Secret。
     - **配置与 Secret 挂载**：引擎核心配置（可选引用外部只读 ConfigMap）、字面量 / Secret / ConfigMap 环境变量、`EnvFrom`、附加文件挂载与作业 Secret 挂载模式。

关键默认值与协议边界：

| 配置项 | 默认值 | 说明 |
| :--- | :--- | :--- |
| **Master 资源** | 固定单 Pod，`1` 核 / `2048 MB`（后端下限 `256 MB`） | Hazelcast `5801`；`3.1.0` HTTP 默认关闭（`0`），`3.1.0` 后续版本支持 `8080` REST V2 |
| **Worker 默认规格** | `1` 个 Worker，`1` 核 / `2048 MB`，单 Worker `2` Slot | 提交作业时可按任务覆写 |
| **5801 REST V1（`3.1.0`）** | `3.1.0` 模板默认开启 | 在 Master Pod 挂载 Hazelcast REST V1 配置供运行期采集指标与流程图（若自定义 ConfigMap 已覆写 `hazelcast-master.yaml` 则自动跳过）；`5801` 无 Basic Auth，请通过内网或 NetworkPolicy 隔离。`5801` REST V1 不提供实时 Checkpoint 接口，实时 Checkpoint 监控需 `3.1.0` 后续版本开启 REST V2 |
| **外部指标临时 NodePort** | **集群外入口**模式默认开启 | 每次作业创建临时伴随 NodePort Service（`<appID>-rest`，`3.1.0` 暴露 `5801` REST V1，`3.1.0` 后续版本优先 `8080` REST V2），作业结束后由 STX 立即删除释放端口；关闭后集群外模式无法直连运行期指标与 REST Savepoint |
| **单次作业最长运行时间** | `0`（不限制） | 超过该秒数后 K8s 强制终止 Pod，防异常批任务长占资源；**流式任务请保持 `0`** |
| **完成后 Master Pod 保留时长** | `3600` 秒（界面默认） | 作业结束后在 K8s 保留 Master Job/Pod 及关联配置便于查日志，到期由 K8s TTL 自动回收；Worker Pod 随作业结束立即清理 |
| **运行记录保留时长** | `24` 小时 | 已结束记录在「临时 App 集群」列表中的保留时长，到期由 STX 定时清理（不删 K8s 资源） |

### 模板管理抽屉与零配置起步

在 **集群管理** 点击 Application 模板卡片上的 **管理模板**，直接滑出模板工作台抽屉，提供四个面板：

| 面板 | 内容 |
| :--- | :--- |
| **概要** | 基础信息、当前运行时配置来源（**镜像内置默认配置** / **平台托管 ConfigMap** / **外部 ConfigMap 引用**）、默认资源与运行配额及伴生代理摘要 |
| **运行实例** | 当前活跃及近期保留的 K8s Job / Application 运行实例 |
| **默认配置** | 按需单文件覆盖配置：支持 **从镜像拉取默认配置**、**自定义覆盖**、**新增自定义文件**（如 `krb5.conf` / `core-site.xml`）、**对比镜像默认** 以及 **单文件恢复镜像默认**（仅保存修改过的文件到 **平台托管 ConfigMap**，未列出文件继续沿用镜像默认；若全部恢复默认则自动切回镜像默认模式；外部引用的 ConfigMap 为只读） |
| **插件与代理** | 伴生 `stx-java-proxy` 状态与启停/重启/日志管控，以及镜像内置插件清单（只读） |

- 模板创建后状态显示为 **就绪**（按需运行，无常驻节点），默认使用 **镜像内置默认配置**。
- 修改模板配置后，**自动应用于后续新提交的 Application 作业，不影响正在运行的作业**；临时运行实例继承所属模板配置，不支持单独修改。

### 提交作业、视图隔离与双层回收

- **工作台提交与任务级覆盖**：在 [调试工作台](../workbench/overview) 右侧将执行模式切到 **K8s Application** 并选择对应 **Application 模板**，即可**测试连接**、**解析 DAG** 并**提交运行**；因模板无常驻执行节点，**不支持在线数据预览**（如需预览数据样本，请切换到物理机或 **K8s Session** 集群，或直接提交运行）。展开 **Application 运行覆盖** 可见模板默认值，修改即按任务覆写 Worker 数量、单 Worker Slot 数、Worker CPU / 内存（MiB）、Master 内存（MiB）与最大时长（秒），清空或点 **恢复默认** 即还原继承。
- **日志、指标、K8s 事件与运行中 Web UI**：作业运行期间，STX 自动对接该次作业的 Master Pod 采集作业指标、流程图（及支持 REST V2 版本的实时 Checkpoint 与背压指标），并支持通过代理访问运行中实例的引擎 Web UI；作业结束后 Master 立即退出，指标栏展示**退出前最后一次轮询快照**，流程图与日志/事件保留历史归档快照（未产出运行时图时自动回退为计划流程图）。作业详情页支持切到 **K8s 事件**、按 **Master / Worker** 筛选 Pod 日志、切换行数档位、加载更早日志与 **下载完整日志**；作业失败时自动抓取 Pod 错误日志归组至所属模板的 **诊断中心 → 错误**。模板侧可在 **管理模板 → 运行实例** 查看当前活跃及近期保留的 K8s Job。
- **集群列表三页签隔离**：**集群管理** 顶部提供 **常驻集群**、**App 模板** 与 **临时 App 集群** 三个页签。每次提交 Application 作业会自动登记一条临时实例到 **临时 App 集群**（可跳转所属模板或来源同步作业；作业结束后详情页转为**只读视图**，保留概览、保留期内 Pod 与日志、关联作业/模板跳转及诊断排查入口，禁用运行时与配置修改），同时**工作台目标列表自动屏蔽临时实例**，避免误选。
- **双层清理**：K8s 侧按 Pod 保留时长 TTL 自动回收 Job、Pod 与 `job.conf` Secret；STX 侧按运行记录保留时长自动清理已结束临时实例，也可在 **临时 App 集群** 页签点击 **清理已完成实例** 手动回收（不影响父模板和历史作业记录）。

## 伴生 `stx-java-proxy`

在 Kubernetes Session 集群与 Application 模板中，`stx-java-proxy` 作为同命名空间的独立辅助进程运行，承担工作台 DAG 解析、测试连接、插件参数说明、Checkpoint 解析、存储探测、镜像内置连接器扫描与默认配置拉取（不承载数据同步流量）。

- **运行方式**：复用集群或模板相同的 SeaTunnel 镜像，通过 `ConfigMap` 挂载代理 JAR，运行独立 1 副本 `Deployment` 与 `Service`（默认端口 **18080**）。在 **集群外入口** 模式下自动发布 `NodePort`（`30000-32767`）：若直接将代理容器端口设在 `30000-32767` 区间且未单独覆写 NodePort，容器端口与 NodePort 自动联动保持内外同端口一致；使用默认 `18080` 时由 Kubernetes 自动分配 NodePort，也支持填写外部访问地址覆盖。
- **卷克隆策略**：Session 模式下自动克隆引擎工作负载下配置、插件与共享存储卷；自动跳过单 Pod 独占的 `RWO` PVC，避免跨节点挂卷冲突。
- **默认内存**：默认 JVM 参数 `-Xms64m -Xmx512m`，容器内存 `limits` / `requests` 随堆上限自动推导。

Session 集群在详情页 **运行时 → Java Proxy**、Application 模板在 **管理模板 → 插件与代理** 中查看状态、日志并执行启停或重启。Session 集群支持四种模式（Application 模板默认必选托管）：

| 模式 | 说明 |
| :--- | :--- |
| **托管部署**（默认） | 由 STX 自动创建、探活并随镜像升级同步滚动 |
| **复用集群** | 复用同主机同命名空间下另一个集群已运行的 `stx-java-proxy` |
| **外部自备** | 直连用户自建的外部 Proxy 地址 |
| **禁用** | 关闭辅助进程；工作台参数说明、DAG、测试连接与 Checkpoint 详情等能力不可用 |

## 日常运维、镜像升级与删除边界

进入 Kubernetes 集群详情页，常用操作如下：

| 操作 | Web UI 入口 | 说明 |
| :--- | :--- | :--- |
| **查看 Pod 与日志** | **节点** | 顶部展示**当前镜像**（支持一键复制）；按状态（就绪运行中 / 异常或未就绪）与角色筛选 Pod，支持虚拟滚动查看**开头 / 末尾日志**、切换行数档位、关键字过滤与**下载完整日志** |
| **扩缩容（Session）** | **节点** → **调整副本数** | 仅变更与当前副本数不同的工作负载；分离架构下 Worker 可缩容至 `0` |
| **滚动重启 / 重建 Pod（Session）** | **节点** → **滚动重启** / 行内重建 | 按角色滚动重启全部 Pod；单 Pod 不可变，行内重建会删除该 Pod 由控制器重新拉起（需删除权限） |
| **修改 ConfigMap** | Session：**配置**；Application：**管理模板 → 默认配置** | Session 支持编辑 ConfigMap 并 **保存并滚动生效**；Application 模板支持一键拉取镜像默认配置并自动应用于后续新作业 |
| **升级镜像（Session）** | 顶栏或 **运维 → 升级** | Kubernetes 集群隐藏基于 `stx-agent` 的「进程守护」，**运维 → 升级** 直接发起 **升级镜像**；同步滚动 Master/Worker（或混合）工作负载与伴生 `stx-java-proxy`，并同步私仓拉取 Secret；非语义化 Tag（如 `prod-202604`）不会覆盖显式指定的引擎版本 |
| **查看内置连接器** | Session：**插件**；Application：**管理模板 → 插件与代理** | 遵循不可变镜像原则，只读展示镜像内置连接器；增减连接器请构建新镜像后升级或更新模板镜像 |
| **监控、告警与 Web UI** | **总览** / **运行时 → Web UI** / **首页大盘** | Session 自动采集引擎指标（**直连集群网络**按 Pod 角色对应指标端口逐个采集，**集群外入口**经 Master Service 采集；Application 模板不生成指标目标）；引擎 Pod 启动期间总览显示 **集群正在启动** 而非健康异常，就绪后自动转健康；可用性告警覆盖 Pod 离线/恢复、`master_unavailable` 与 `worker_insufficient`，不触发 `agent_offline`；配置 Master HTTP 端口后可通过代理访问活跃 Master Web UI；首页 **主机** 大盘展示 Kubernetes 主机连接状态（不采集宿主机系统指标） |
| **错误、巡检与诊断包** | **运维 → 诊断** / **诊断中心** | STX Server 每 15 秒经 Kubernetes API 采集 Session 与活跃/近期（30 分钟内）App 运行实例的 Pod `ERROR` / `FATAL` 日志（App 作业失败时同步即时抓取并归组到所属模板）；巡检支持 Session、Application 模板（检查主机连通性与伴生 Proxy 健康）与 App 运行实例（检查 Pod 就绪、异常等待、高频重启≥3/≥10、命名空间 `Warning` 事件及失败状态）；诊断包支持采集 ConfigMap 快照与 Pod 日志样本（Application 模板无常驻 Pod，日志样本需针对具体 App 运行实例发起；因无 `stx-agent`，线程栈与 JVM Dump 自动跳过） |
| **运行时存储与引擎时区** | **运行时 → Checkpoint / IMAP** | 外部 `S3` 存储支持自动列举 Checkpoint / IMAP 文件；Kubernetes 集群无主机心跳，引擎日志与作业时间默认按 `UTC` 解析，如容器使用其他时区，可在 STX Server 侧设置环境变量 `STX_SEATUNNEL_TIMEZONE`（如 `Asia/Shanghai`） |

### 删除资源边界

删除集群或列表多选 **批量删除** 时，默认仅移除控制面登记与伴生 `stx-java-proxy`，按需勾选后才会删除命名空间内的 SeaTunnel 工作负载与 Service（均**绝不删除外部 PVC 与 Namespace**）：

| 对象类型 | 默认行为（不勾选删除工作负载） | 勾选同时删除工作负载时 |
| :--- | :--- | :--- |
| **Session · 托管部署** | 仅移除控制面登记并清理伴生 `stx-java-proxy`，不删除引擎工作负载 | 卸载 STX 部署的 StatefulSet、Service、受管 ConfigMap 与私仓 Secret（保留外部 PVC）；若缺少删除权限，缩容至 `0` 并输出按归属标签精确清理的 `kubectl delete` 命令 |
| **Session · 纳管已有** | 仅从 STX 解绑并清理伴生 `stx-java-proxy`，不删除或修改原有资源 | 删除该集群已登记的工作负载与 Master Service（弹窗列出命名空间内待删资源清单，**绝不删除外部 ConfigMap 与 PVC**）；缺少删除权限时尝试缩容至 `0` 并提示开启删除权限 |
| **Application 模板** | 删除模板登记、STX 托管 ConfigMap 与伴生 `stx-java-proxy`，**不影响**已结束或运行中的作业记录 | 同左 |
| **临时 App 集群（临时实例）** | 删除该条临时实例登记记录（若作业仍在运行将同步取消对应 K8s Job），**不影响**父模板与伴生 `stx-java-proxy` | 同左 |

:::tip 停机或升级前
对关键实时同步作业先做 Savepoint 或暂停，再执行镜像升级、缩容或滚动重启，便于恢复位点。
:::

---

下一步：
- 在 [调试工作台](../workbench/overview) 将执行模式切换为 **K8s Session** 或 **K8s Application**，选中对应集群或模板编写并运行作业
- 命令行管理 K8s 主机、镜像仓库、Session 集群与 Application 模板见 [STX CLI · Kubernetes](../architecture/cli#kubernetes)
- 物理机 / 虚拟机集群管理见 [主机管理](./host-management) 与 [集群管理](./cluster-management)
