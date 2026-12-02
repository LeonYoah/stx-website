---
title: 概览与选型
sidebar_label: 概览与选型
description: 理解 STX「接入运行底座 → 创建或纳管集群 → 工作台运行作业」三步模型，并按基础设施和作业特征选择部署模式。
---

使用 STX 运维 Apache SeaTunnel 只需三步：先在 **主机管理** 接入运行底座，再到 **集群管理** 创建或纳管 SeaTunnel 集群，最后在 **工作台** 编写和运行作业。

```mermaid
flowchart LR
  Host["1. 接入运行底座（主机管理）<br/>物理机 / 虚拟机 或 Kubernetes"] --> Cluster["2. 准备集群（集群管理）<br/>Standalone / K8s Session / K8s Application"]
  Cluster --> Job["3. 调试和运行（工作台）<br/>编写脚本 / 预览 / 提交 / 监控和诊断"]
```

## 先选你的路径

按手头的基础设施和作业运行方式，直接从对应路线进入：

| 你的环境与诉求 | 运行底座 | 集群模式 | 推荐阅读顺序 |
| :--- | :--- | :--- | :--- |
| 有 Linux 物理机或虚拟机，常驻运行 SeaTunnel | **物理机 / 虚拟机**（安装 `stx-agent`） | **Standalone** | 1. [接入物理机 / 虚拟机](./hosts/physical-vm) → 2. [物理机 / 虚拟机集群](./clusters/standalone) |
| 有 Kubernetes，多作业共享常驻引擎资源 | **Kubernetes**（直连 API，免装 `stx-agent`） | **Kubernetes Session** | 1. [接入 Kubernetes 主机](./hosts/kubernetes) → 2. [Kubernetes Session](./clusters/k8s-session) |
| 有 Kubernetes，单作业独占资源、跑完即销毁 | **Kubernetes**（直连 API，免装 `stx-agent`） | **Kubernetes Application** | 1. [接入 Kubernetes 主机](./hosts/kubernetes) → 2. [Kubernetes Application](./clusters/k8s-application) |

## 主机和集群的分工

| 概念 | 管什么 | Web UI 入口 |
| :--- | :--- | :--- |
| **主机（运行底座）** | 底层算力接入、认证凭据、连通性和权限边界（物理机上是 `stx-agent` 心跳；Kubernetes 上是 API 连通和 RBAC） | [主机管理](./host-management) |
| **集群（SeaTunnel 运行时）** | SeaTunnel 引擎生命周期、配置、插件/镜像、扩缩容、升级和观测诊断 | [集群管理](./cluster-management) |

同一个 STX 实例可以同时纳管物理机 / 虚拟机和多个 Kubernetes 集群，彼此独立互不影响。

## Kubernetes 两种模式怎么选

| 维度 | Kubernetes Session（常驻集群） | Kubernetes Application（按作业隔离） |
| :--- | :--- | :--- |
| **资源占用** | 常驻 Master / Worker `StatefulSet`，空闲时也占资源 | 平时 0 引擎 Pod；提交作业时动态拉起专属 Master Job 和 Worker Pod，结束按 TTL 回收 |
| **启动延迟** | 毫秒至秒级提交，适合高频批作业、流作业和交互调试 | 每次作业需等待 Pod 调度和容器启动 |
| **工作台数据预览** | 支持在线数据预览 | 不支持在线数据预览（支持测试连接、DAG 解析和直接提交） |
| **适用场景** | 团队共享集群、开发联调、对启动速度敏感的任务 | 多租户强隔离、定时大作业、按量弹性伸缩 |

## 支持底座和扩展边界

- **当前可用**：**物理机 / 虚拟机**（`Standalone`）和 **Kubernetes**（`Kubernetes Session`、`Kubernetes Application`）。
- **暂未适配**：Docker 主机类型当前尚未适配；后续新增 **YARN** 等计算底座时，将沿用相同的「主机管理接入底座 → 集群管理运行集群」模型扩展。

---

下一步：
- 使用 Linux 机器：从 [接入物理机 / 虚拟机](./hosts/physical-vm) 开始
- 使用 Kubernetes：从 [接入 Kubernetes 主机](./hosts/kubernetes) 开始
- 还没安装 STX 本身：先看 [快速部署](../get-started/quick-start)
