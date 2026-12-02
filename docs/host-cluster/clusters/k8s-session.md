---
title: Kubernetes Session（常驻集群）
sidebar_label: Kubernetes Session
description: 在 Kubernetes 上托管部署或纳管已有 SeaTunnel Session 常驻集群，管理 STX Java Proxy、扩缩容、镜像升级和删除资源边界。
---

**Kubernetes Session** 在目标命名空间运行常驻 SeaTunnel `StatefulSet`，多个同步作业共享集群资源。前置准备：已接入在线的 [Kubernetes 主机](../hosts/kubernetes)，私有镜像已配置 [镜像仓库](../../packages-plugins/package-management#镜像仓库)（系统预置 `docker.io`）。

## 选择接入方式

| 来源 | Web UI 入口 | 说明 |
| :--- | :--- | :--- |
| **托管部署** | **集群管理** → **创建集群** → **部署 Session 集群** → 部署环境选 **Kubernetes** | 由 STX 部署 `StatefulSet`、Service、ConfigMap 和 `stx-java-proxy` |
| **纳管已有** | **集群管理** → **注册集群** → 部署环境选 **Kubernetes** | 扫描并纳管命名空间内已有 SeaTunnel 工作负载，仅额外托管 `stx-java-proxy` |

## 托管部署（6 步向导）

![创建集群向导：① 部署环境切换为 Kubernetes ② 选择集群架构 ③ 选择容器镜像与拉取凭据](/img/screenshots/55-k8s-session-wizard.png)

1. **基础信息**：填写集群名称和集群代码（决定 K8s 资源名）；选择 **集群架构**（**分离架构** / **混合架构**）；依次选镜像仓库、镜像名和实时 Tag，并确认引擎版本。
2. **资源与主机**：选在线 Kubernetes 主机和命名空间；设副本数、CPU 和容器内存（MB）。**高级选项** 可选已有 `imagePullSecrets`、引擎 `ServiceAccount`、Checkpoint PVC 等。
3. **运行配置**：确认 Master HTTP 端口、Hazelcast 端口、连接方式、Checkpoint / IMAP 存储和 **STX Java Proxy** 配置；按需开启事件上报。
4. **环境预检**：自动核验 API 连通性、RBAC、同名冲突、引用对象、镜像仓库、版本、内存与堆配比及回调地址；错误项会阻断提交，改关键字段需重新预检。
5. **执行部署**：初始为 **部署中**；中途失败自动按归属标签逆序清理自建资源。
6. **完成**：全部引擎 Pod 就绪且 Master `/overview` 可达后自动转为 **运行中**。

**关键默认值和约束**：

| 配置项 | 默认值 / 约束 |
| :--- | :--- |
| **副本数（分离架构）** | Master `1`、Worker `2` |
| **Master HTTP / Hazelcast 端口** | `8080`（引擎 HTTP 始终开启） / `5801`（两端口不可相同） |
| **指标端口和路径** | 默认跟随 Master HTTP 端口（`8080`）和 `/metrics`；可选自定义指标端口、Worker 指标端口和路径 |
| **外部入口 NodePort** | 留空自动分配，手动范围 `30000-32767` |
| **容器内存和 JVM 堆** | 容器内存硬下限 `256 MB`；留空按容器内存 **75%** 自动推导 JVM 堆（`Xms = Xmx`）并限制 Metaspace；按角色自定义上限 **80%**；堆或堆外低于 `512 MB` 给出提醒 |
| **镜像拉取凭据** | 三策略：**自动**（公开免密 / 复用 SA 已绑 Secret / 命中已登记私仓且有 Secret 权限时自动代建同步）、**集群全局免密**、**指定已有 Secret** |
| **Checkpoint / IMAP 存储** | 支持 `LOCAL_FILE`、`S3`、`OSS`、`HDFS`（`LOCAL_FILE` 随 Pod 重建丢失，生产请用共享/对象存储；IMAP 可从 Checkpoint 一键复制） |

## 纳管已有集群

若 STX 所在集群（`local`）中存在尚未纳管的 SeaTunnel 集群，**集群管理** 页顶部会直接提示发现数量，点 **查看并纳管** 即可直达扫描。手动纳管步骤：

1. **集群管理** → **注册集群** → 部署环境切到 **Kubernetes**。
2. 选主机和命名空间，点 **扫描集群**（已纳管集群会标 **已纳管** 防重），点选卡片自动回填工作负载、Service、ConfigMap，并自动根据 ConfigMap 和容器端口推断按角色的指标端口和路径（开启 HTTP 时为 `8080` + `/metrics`；开启 Hazelcast REST 时按角色推断 Master `5801` / Worker `5802` + `/hazelcast/rest/instance/metrics`）。
3. 核对连接方式（**集群外入口** 下自动探测 `NodePort` Master Service，仅非 `NodePort` 时必填外部地址）、可选指标端口和 **STX Java Proxy** 设置后保存。

## STX Java Proxy

`stx-java-proxy` 在同命名空间以独立 1 副本 `Deployment` + `Service`（默认 `18080`）运行，复用相同 SeaTunnel 镜像并通过 `ConfigMap` 挂载代理 JAR，负责工作台 DAG 解析、测试连接、连接器参数说明、Checkpoint 解析、存储探测和内置插件扫描（不承载数据同步流量）。

- **外部模式端口**：**集群外入口** 自动发布 `NodePort`；若直接将代理端口设在 `30000-32767` 且未单独覆写 NodePort，内外同端口联动一致。
- **卷和内存**：自动克隆引擎配置/插件/共享卷并跳过 `RWO` PVC 防挂卷冲突；默认 JVM `-Xms64m -Xmx512m`。
- 在集群详情 **运行时 → Java Proxy** 查看状态、日志并启停/重启。支持四种模式：**托管部署**（默认，随镜像升级同步滚动）、**复用集群**、**外部自备**、**禁用**。

## 日常运维和镜像升级

![K8s 节点页签：① 滚动重启与调整副本数入口 ② 当前运行镜像与一键复制](/img/screenshots/56-k8s-nodes-panel.png)

| 操作 | Web UI 入口 | 说明 |
| :--- | :--- | :--- |
| **Pod 和日志** | **节点** | 顶部展示 **当前镜像**（一键复制）；按状态和角色筛选 Pod，支持虚拟滚动看 **开头 / 末尾日志**、切行数档位、关键字过滤和 **下载完整日志** |
| **扩缩容** | **节点** → **调整副本数** | 仅变更副本数有变化的工作负载；分离架构下 Worker 可缩至 `0` |
| **滚动重启 / 重建 Pod** | **节点** → **滚动重启** / 行内重建 | 按角色滚动重启；行内重建会删除单 Pod 由控制器拉起（需删除权限） |
| **修改 ConfigMap** | **配置** | 在线编辑并 **保存并滚动生效** |
| **升级镜像** | 顶栏或 **运维 → 升级** | 隐藏物理机「进程守护」，直接发起 **升级镜像**；同步滚动 Master/Worker 和 STX Java Proxy，并同步私仓 Secret；非语义化 Tag（如 `prod-202604`）不覆盖显式引擎版本 |
| **查看内置连接器** | **插件** | 遵循不可变镜像原则只读展示；增减连接器需构建新镜像后升级 |
| **监控、告警和 Web UI** | **总览** / **运行时 → Web UI** | **直连集群网络** 按 Pod 角色指标端口逐个采集，**集群外入口** 经 Master Service 采集；Pod 启动期间总览显示 **集群正在启动** 而非健康异常；告警覆盖 Pod 离线/恢复、`master_unavailable`、`worker_insufficient`（不触发 `agent_offline`）；支持代理访问活跃 Master Web UI |
| **错误、巡检、诊断和时区** | **运维 → 诊断** / **运行时** | 每 15 秒经 API 采集 Pod `ERROR`/`FATAL` 日志；诊断包采集 ConfigMap 和 Pod 日志样本（自动跳过线程栈和 JVM Dump）；外部 `S3` 支持列举 Checkpoint/IMAP；引擎日志和作业时间默认按 `UTC` 解析，可用 STX Server 环境变量 `STX_SEATUNNEL_TIMEZONE`（如 `Asia/Shanghai`）覆盖 |

![升级镜像弹窗：选择目标镜像仓库、镜像名、Tag 与引擎版本滚动更新](/img/screenshots/57-k8s-upgrade-image.png)

## 删除资源边界

单个删除或列表多选 **批量删除** 时，**默认仅移除控制面登记并清理 STX Java Proxy**，勾选对应选项后才会删除命名空间内的 SeaTunnel 工作负载和 Service（均**绝不删除外部 PVC 和 Namespace**）：

| 来源 | 默认行为（不勾选） | 勾选同时删除工作负载时 |
| :--- | :--- | :--- |
| **托管部署** | 仅移除控制面登记和 STX Java Proxy，不删引擎工作负载 | 卸载 STX 部署的 StatefulSet、Service、受管 ConfigMap 和私仓 Secret（保留外部 PVC）；若缺删除权限，缩容至 `0` 并输出按归属标签精准清理的 `kubectl delete` 命令 |
| **纳管已有** | 仅从 STX 解绑并清理 STX Java Proxy，不删改原有资源 | 删除该集群已登记的工作负载和 Master Service（弹窗列出待删清单，**绝不删除外部 ConfigMap 和 PVC**）；缺删除权限时尝试缩容至 `0` 并提示开启删除权限 |

:::tip 停机或升级前
对关键实时同步作业先做 Savepoint 或暂停，再执行镜像升级、缩容或滚动重启。
:::

---

下一步：
- 在 [调试工作台](../../workbench/overview) 将执行模式切到 **K8s Session**，选中该集群调试和运行作业
- 需要按作业强隔离、完即销毁：看 [Kubernetes Application](./k8s-application)
- 命令行操作见 [STX CLI · Kubernetes](../../architecture/cli#kubernetes)
