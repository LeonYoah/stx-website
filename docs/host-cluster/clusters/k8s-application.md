---
title: Kubernetes Application（按作业隔离）
sidebar_label: Kubernetes Application
description: 定义 Kubernetes Application 模板，在提交作业时动态拉起专属 Master Job 和 Worker Pod，了解两栏权限预检、协议边界和双层回收。
---

**Kubernetes Application** 不在集群内常驻引擎节点，而是先定义一个 **Application 模板**；提交作业时 STX 为该次作业动态拉起独立的 `batch/v1 Job`（单 Master Pod）和 Worker Pods，结束后按 TTL 自动回收。

**前置条件**：
1. 已接入 **Kubernetes ≥ 1.22** 主机（[Kubernetes 主机](../hosts/kubernetes)），且控制面已开启 **支持 K8s Application 作业** 权限（Helm 开启 `--set rbac.allowApplication=true`）。
2. 目标命名空间已创建独立的引擎运行账号（默认 `seatunnel-application`）；如尚未准备，在下方第 1 步向导内可直接展开复制一键创建命令。

## 1. 创建 Application 模板（2 步抽屉）

Web UI：**集群管理** → **创建集群** → **新建 Kubernetes Application 模板**。

1. **基础与权限**：
   - 填写模板名称、模板标识，选目标 Kubernetes 主机、命名空间和容器镜像（确认引擎版本）。
   - 选择 **Application 引擎 ServiceAccount**（必填，默认 `seatunnel-application`；下拉框自动过滤 `stx` / `stx-manager` 等控制面账号防止混用）。
   - 点击 **提交前预检**，界面分两栏核验并给出只读身份徽标：
     - **① STX 控制面权限**：检查当前控制面身份是否具备提交、观测和回收 Application Job 的权限。缺失时就地展开修复指引（`local` 主机支持 **Helm 方式 / kubectl 临时补权** 切换；外部集群给出当前控制面 SA 补权 heredoc 命令和主机凭据入口）。
     - **② SeaTunnel 引擎运行权限**：检查引擎账号是否存在并具备动态管理 Worker Pod 的权限。缺失时自动展开 `seatunnel-application` RBAC YAML 和一键执行命令，应用后点 **重新预检** 即可。

![新建 Application 模板：① 选择引擎账号并执行预检 ② 核验 STX 控制面权限 ③ 核验 SeaTunnel 引擎运行权限](/img/screenshots/59-k8s-app-template.png)

2. **资源与代理**：
   - 配置 Master（固定单 Pod）和 Worker 的默认 CPU、内存、默认 Worker 数、**单 Worker Slot 数**，以及 Hazelcast（默认 `5801`）和 Master HTTP 端口（SeaTunnel `3.1.0` 默认禁用 `8080` REST V2，端口为 `0`；`3.1.0` 后续版本支持默认开启 `8080` REST V2）。
   - 配置 **STX Java Proxy**（Application 模板**必选托管**，用于在 0 作业状态下提供工作台配置校验、DAG 解析、连接测试、存储探活和拉取镜像默认配置）。
   - 按需展开 **高级选项**（分三组）：**存储与事件**（Checkpoint 共享 `RWX` PVC、事件上报、启动超时、5801 REST V1、外部模式临时 NodePort）、**调度与标签**（Master / Worker 独立 `nodeSelector`、容忍、标签/注解、附加拉取 Secret）、**配置与 Secret 挂载**（外部只读 ConfigMap 引用、环境变量、`EnvFrom`、附加挂载和作业 Secret 模式）。

### 关键默认值和协议边界

| 配置项 | 默认值 | 说明 |
| :--- | :--- | :--- |
| **Master 资源** | 固定单 Pod，`1` 核 / `2048 MB`（后端下限 `256 MB`） | Hazelcast `5801`；`3.1.0` HTTP 默认 `0`，`3.1.0` 后续版本支持 `8080` REST V2 |
| **Worker 默认规格** | `1` 个 Worker，`1` 核 / `2048 MB`，单 Worker `2` Slot | 提交作业时可在工作台按任务覆写 |
| **5801 REST V1（`3.1.0`）** | `3.1.0` 默认开启 | 挂载 Hazelcast REST V1 供运行期采集指标和流程图（自定义 ConfigMap 已覆写 `hazelcast-master.yaml` 时自动跳过）；`5801` 无 Basic Auth，请靠内网或 NetworkPolicy 隔离。实时 Checkpoint 监控需 `3.1.0` 后续版本 REST V2 |
| **外部指标临时 NodePort** | **集群外入口** 默认开启 | 每次作业创建临时伴随 NodePort Service（`<appID>-rest`，`3.1.0` 暴露 `5801`，后续版本优先 `8080`），作业结束立即删除释放；关闭后集群外无法直连运行期指标和 REST Savepoint |
| **单次作业最长运行时间** | `0`（不限制） | 超时由 K8s 强制终止 Pod，防异常批任务长占资源；**流式任务请保持 `0`** |
| **完成后 Master Pod 保留时长** | `3600` 秒 | 结束后保留 Master Job/Pod 便于查日志，到期由 K8s TTL 自动回收；Worker Pod 随作业结束立即清理 |
| **运行记录保留时长** | `24` 小时 | 已结束记录在「临时 App 集群」页签中的保留时长，到期由 STX 定时清理（不删 K8s 资源） |

## 2. 模板管理抽屉和零配置覆盖

模板创建后状态显示 **就绪**（无常驻节点），默认沿用 **镜像内置默认配置**。在 **集群管理 → App 模板** 点击卡片上的 **管理模板** 滑出四面板抽屉：

![Application 模板管理抽屉：红框处切换概要、运行实例、默认配置、插件与代理四个面板](/img/screenshots/60-k8s-app-drawer.png)

| 面板 | 内容 |
| :--- | :--- |
| **概要** | 基础信息、运行时配置来源（**镜像内置默认配置** / **平台托管 ConfigMap** / **外部 ConfigMap 引用**）、默认配额和 STX Java Proxy 状态 |
| **运行实例** | 当前活跃和近期保留的 K8s Job / Application 运行实例 |
| **默认配置** | 单文件稀疏覆盖：支持 **从镜像拉取默认配置**、**自定义覆盖**、**新增自定义文件**（如 `krb5.conf` / `core-site.xml`）、**对比镜像默认** 和 **单文件恢复镜像默认**（仅修改过的文件写入平台托管 ConfigMap，全部恢复则切回镜像默认；外部引用为只读） |
| **插件与代理** | STX Java Proxy 启停/重启/日志，以及镜像内置连接器清单（只读） |

修改模板配置**自动应用于后续新提交的作业，不影响运行中的作业**；临时运行实例继承模板配置，不支持单独修改。

## 3. 工作台提交、观测和双层回收

- **工作台提交和任务级覆写**：在 [调试工作台](../../workbench/overview) 右侧将执行模式切到 **K8s Application** 并选 **Application 模板**，即可 **测试连接**、**解析 DAG** 和 **提交运行**（无常驻节点，**不支持在线数据预览**）。展开 **Application 运行覆盖** 可按任务覆写 Worker 数、单 Worker Slot 数、CPU / 内存和最大时长，点 **恢复默认** 还原继承。
- **日志、指标、K8s 事件和诊断**：运行中自动采集 Master Pod 指标、流程图（REST V2 版本含实时 Checkpoint 和背压）并代理运行中 Web UI；结束后指标展示 **退出前最后一次快照**，流程图和日志/事件保留归档快照（无运行时图时回退计划图）。作业详情支持 **K8s 事件**、按 **Master / Worker** 筛选日志和 **下载完整日志**；作业失败时即时抓取错误日志归组到所属模板的 **诊断中心 → 错误**（日常每 15 秒轮询活跃及 30 分钟内实例）。模板本身不生成引擎监控指标目标；诊断包拉取 Pod 日志需针对具体运行实例发起。
- **三页签隔离和终态只读**：每次提交自动登记到 **集群管理 → 临时 App 集群**（工作台目标下拉自动屏蔽临时实例）；作业结束后详情页转为 **只读视图**，保留概览、保留期 Pod 日志、关联跳转和诊断入口。
- **双层回收**：K8s 按 Master Pod TTL 自动回收 Job、Pod 和 `job.conf` Secret；STX 按保留时长清理临时记录，也可在 **临时 App 集群** 点 **清理已完成实例** 手动回收。

## 删除资源边界

| 对象类型 | 删除行为 |
| :--- | :--- |
| **Application 模板** | 删除模板登记、STX 托管 ConfigMap 和 STX Java Proxy，**不影响**已结束或运行中的作业记录 |
| **临时 App 集群（临时实例）** | 删除该条临时实例登记（若作业仍在运行将同步取消对应 K8s Job），**不影响**父模板和 STX Java Proxy |

---

下一步：
- 在 [调试工作台](../../workbench/overview) 切到 **K8s Application** 提交作业
- 需要常驻集群、支持在线数据预览：看 [Kubernetes Session](./k8s-session)
- 命令行模板管理、提交和清理见 [STX CLI · Kubernetes](../../architecture/cli#kubernetes)
