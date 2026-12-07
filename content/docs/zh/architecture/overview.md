---
title: 系统架构
sidebar_label: 系统架构
description: STX Server、Web UI、stx-agent 和 stx-java-proxy 的进程模型、默认端口和协作方式。
---

先分清两类机器角色：STX 安装在哪台机器，SeaTunnel 跑在哪台机器。这两种角色可以在同一台机器上，也可以分开。

| 角色 | 是什么 | 上面跑什么 |
| :--- | :--- | :--- |
| **STX 安装机** | 一键安装或部署 STX 的那台（或那套）机器 | STX Server、Web UI、元数据库 |
| **被纳管主机** | Web UI「主机管理」里登记、用来跑 SeaTunnel 的机器 | `stx-agent`，以及 SeaTunnel / `stx-java-proxy` |

Web UI 和元数据在 STX 安装机一侧；对物理机 / 虚拟机上 SeaTunnel 的操作由被纳管主机上的 `stx-agent` 执行并上报。

## 一个三台机器的例子

假设机房里有 3 台机器：

| 机器 | IP | 角色 |
| :--- | :--- | :--- |
| `stx-ops` | `10.0.0.10` | **STX 安装机**：执行一键安装，浏览器打开 `http://10.0.0.10:17880` |
| `data-1` | `10.0.0.21` | **被纳管主机**：在 Web UI 登记后装 `stx-agent`，跑 SeaTunnel Master |
| `data-2` | `10.0.0.22` | **被纳管主机**：同样装 `stx-agent`，跑 SeaTunnel Worker |

平时登录 `10.0.0.10` 的 Web UI；点击「启动集群」时，指令从 `10.0.0.10` 经 gRPC 发到 `10.0.0.21` 和 `10.0.0.22` 上的 `stx-agent`，由它们在本机拉起 SeaTunnel。

网络连通按这个方向准备：

- `data-1` / `data-2` 要能访问 `10.0.0.10:17800` 和 `17890`（安装 `stx-agent`、注册、接收指令）
- `10.0.0.10` 要能访问各被纳管主机上的 `18080`（`stx-java-proxy`，端口可改）

小规模体验时，也可以**三台合成一台**：同一台机器既装 STX，又登记为被纳管主机并安装 `stx-agent` 跑 SeaTunnel。

## 整体结构

```mermaid
flowchart LR
  Browser["浏览器 / CLI"] -->|HTTP| FE["Web UI"]
  FE -->|HTTP /api/v1| API["STX Server"]
  Browser -->|HTTP /api/v1| API
  API --> DB[("元数据库<br/>SQLite / MySQL / PG")]
  subgraph BM["物理机 / 虚拟机"]
    AgentA["stx-agent<br/>被纳管主机"] --> STA["SeaTunnel 进程"]
    AgentA --> Proxy["stx-java-proxy<br/>辅助进程 :18080"]
    Proxy -.->|复用运行时| STA
  end
  subgraph K8S["Kubernetes（免装 stx-agent）"]
    K8sAPI["API Server<br/>Pod / 日志 / 扩缩容"]
    KMaster["SeaTunnel Pod<br/>HTTP :8080"]
    KProxy["stx-java-proxy<br/>Deployment :18080"]
  end
  API <-->|gRPC| AgentA
  API -->|K8s API| K8sAPI
  API -->|直连集群网络 / 外部入口| KMaster
  API -->|直连集群网络 / 外部入口| KProxy
```

浏览器和 CLI 访问 STX Server；对物理机 / 虚拟机的操作由 `stx-agent` 经 gRPC 执行，对 Kubernetes 集群的操作由 STX Server 直接经 Kubernetes API 和引擎入口完成。需要调用 SeaTunnel Java 能力时，由对应的 `stx-java-proxy` 完成。

## 进程和职责

| 进程 | 启动方式 | 职责 |
| :--- | :--- | :--- |
| **STX Server（`stx server`）** | 一键安装后随服务启动 | HTTP API、鉴权、元数据；提供 `stx-agent` 所需的 gRPC 服务；内置监控（采集、存储、查询和告警评估） |
| **Web UI** | 一键安装后随服务启动 | 网页界面（主机、集群、安装包、插件、工作台和监控） |
| **stx-agent** | 在被纳管主机上执行安装命令 | 注册和心跳；预检、安装、启停、配置推送、进程发现 |
| **stx-java-proxy** | 由 stx-agent 在节点上直接启动并托管 | 独立 Java 辅助进程，复用已安装的 SeaTunnel 运行时做配置解析和存储探测 |
| **元数据库** | SQLite（默认）或 MySQL / PostgreSQL | 保存主机、集群、节点、配置版本和审计记录 |

监控内置在 STX Server 中，数据默认保存在安装目录 `data/tsdb`，按容量自动清理（上限为 `min(30 GiB, 磁盘容量的 20%)`），不依赖外部 Prometheus 或 Grafana。详见 [内置监控](../alerts-diagnostics/builtin-monitoring)。

## `stx-java-proxy`

`stx-java-proxy` 运行在已安装 SeaTunnel 的节点上，作为独立进程复用引擎运行时能力，**不嵌进** Master / Worker 进程。默认监听 **`18080`**（安装或启动参数可改），默认堆内存上限约 **512MB**。

主要职责包括：配置级 DAG 解析、Catalog 元数据探测、Checkpoint / IMAP 存储探测、Source / Transform 数据预览。Web UI 可在集群维度查看其状态和日志，并执行启停或重启。

分工可以简单记：**`stx-agent` 管主机和进程编排；`stx-java-proxy` 负责需要 SeaTunnel Java 能力的解析和探测。**

## 默认端口

| 端口 | 用途 |
| :--- | :--- |
| **`17880`** | Web UI |
| **`17800`** | STX Server HTTP API（含 `stx-agent` 安装脚本） |
| **`17890`** | `stx-agent` gRPC |
| **`18080`** | 节点上 `stx-java-proxy`（可改） |

被纳管主机需要访问 STX 安装机的 **`17800`** 和 **`17890`**；STX Server 需要能访问被纳管主机上的 **`18080`**。

### `app.external_url` 怎么填

`config.yaml` 中的 `app.external_url` 会写入 `stx-agent` 安装命令（形如 `curl http://…:17800/api/v1/agent/install.sh | bash`）。命令在**被纳管主机**上执行，因此这里必须填写被纳管主机可达的 STX API 地址（通常是 STX 安装机的内网 IP + **`17800`**）。

接三机示例：

| `app.external_url` | `data-1` 执行安装命令时实际访问 | 结果 |
| :--- | :--- | :--- |
| `http://10.0.0.10:17800` | STX 安装机 | 正确 |
| `http://127.0.0.1:17800` | `data-1` 自己 | 装不上 / 连不上 |

浏览器打开 Web UI 使用 `http://10.0.0.10:17880`；`external_url` 控制的是 **`stx-agent` 如何连接 STX API（`17800`）**，不是 Web UI 地址。

## Kubernetes 免探针架构

除物理机 / 虚拟机上的 `stx-agent` 路径外，STX 支持直接接入 Kubernetes（1.18+）。在 Kubernetes 模式下，**Pod 内不安装 `stx-agent`**，控制和观测由 STX Server 直接通过 Kubernetes API 及引擎 HTTP 接口完成：

| 组件 / 路径 | 职责和默认端口 |
| :--- | :--- |
| **Kubernetes API Server** | 查询 Pod 状态、拉取日志和 K8s 事件、扩缩容、读写 ConfigMap、滚动升级镜像及提交 Application Job |
| **SeaTunnel Master（`8080`）** | 作业提交、状态对账、`/metrics` 指标抓取和 Web UI 代理；内部成员通信默认 Hazelcast `5801` |
| **STX Java Proxy（`18080`）** | 和集群共用同一 SeaTunnel 镜像，通过 `ConfigMap` 挂载代理 JAR，在同命名空间运行独立 1 副本 `Deployment` + `Service` |
| **连接方式** | 支持 **直连集群网络**（网络互通时直连内网 Service）和 **集群外入口**（经 NodePort / LB / Ingress 访问） |
| **权限隔离** | STX 控制面使用单命名空间最小权限账号（默认 `stx-manager`），和 SeaTunnel 引擎运行账号完全独立 |

详细接入步骤和 RBAC 模板见 [Kubernetes 主机](../host-cluster/hosts/kubernetes)。

## `stx-agent` 协作流程

`stx-agent` 接入后会持续完成四件事：

1. **注册**：向 STX Server 报到，可携带预绑定的主机 ID 和本机地址。
2. **心跳**：默认每 **10 秒** 一次；超过 **30 秒** 未上报则判离线，恢复后自动上线。
3. **执行指令**：STX Server 下发预检、安装、启停、配置更新、进程发现等指令，由 `stx-agent` 本机执行并回传结果。
4. **日志和诊断**：按需上报日志，并配合巡检采集诊断信息。

```mermaid
sequenceDiagram
  participant UI as Web UI
  participant API as STX Server
  participant Ag as stx-agent
  participant ST as SeaTunnel

  UI->>API: 操作主机 / 集群
  API->>Ag: 下发指令
  Ag->>ST: 本机执行（启停 / 安装 / 扫进程）
  Ag-->>API: 回传结果和状态
  Ag->>API: 心跳（资源和存活）
```

## 部署形态边界

| 形态 | 说明 |
| :--- | :--- |
| **Linux 一键安装** | 推荐路径；systemd 拉起 STX Server 和 Web UI |
| **Docker / Compose** | 适合快速体验或容器化部署 STX 自身 |
| **Kubernetes（Helm）** | 适合把 STX 控制面直接跑在 K8s 内并自动接入本集群 |

用 Docker 运行 **STX 安装机组件** 和把目标环境作为 **被纳管运行底座** 是两回事。当前被纳管运行底座支持 **物理机 / 虚拟机（`Standalone`）** 和 **Kubernetes（`Kubernetes Session` / `Kubernetes Application`）**；Docker 主机类型暂未适配。

## 下一步

- 按底座规划并接入机器：[主机和集群 · 概览和选型](../host-cluster/overview)
- 了解命令行交互、风险分级和审计：[STX CLI](./cli)
- 为脚本或 AI Agent 签发令牌：[令牌管理](./token-management)
