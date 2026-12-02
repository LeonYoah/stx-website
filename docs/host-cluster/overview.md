---
title: 概览与选型
sidebar_label: 概览与选型
description: 理解 STX「接入底座 → 准备集群 → 运行作业」三步模型，按基础设施选择物理机或 Kubernetes 部署模式。
---

使用 STX 管理 Apache SeaTunnel 只需三步：

```mermaid
flowchart LR
  Host["1. 接入底座（主机管理）<br/>物理机 / 虚拟机 或 Kubernetes"] --> Cluster["2. 准备集群（集群管理）<br/>Standalone / K8s Session / K8s Application"]
  Cluster --> Job["3. 运行作业（工作台）<br/>编写 / 调试 / 提交 / 观测"]
```

## 按环境选路径

| 你的环境与诉求 | 运行底座 | 集群模式 | 操作路线 |
| :--- | :--- | :--- | :--- |
| Linux 物理机 / 虚拟机，常驻运行 | 物理机 / 虚拟机（装 `stx-agent`） | **Standalone** | [接入物理机](./hosts/physical-vm) → [物理机集群](./clusters/standalone) |
| Kubernetes，多作业共享常驻资源 | Kubernetes（直连 API，免装 Agent） | **Kubernetes Session** | [接入 Kubernetes](./hosts/kubernetes) → [K8s Session](./clusters/k8s-session) |
| Kubernetes，单作业隔离、完即销毁 | Kubernetes（直连 API，免装 Agent） | **Kubernetes Application** | [接入 Kubernetes](./hosts/kubernetes) → [K8s Application](./clusters/k8s-application) |

## Kubernetes 两种模式区别

| 维度 | Kubernetes Session（常驻） | Kubernetes Application（按作业） |
| :--- | :--- | :--- |
| **资源方式** | 常驻 `StatefulSet`，提交快 | 平时 0 引擎 Pod；按作业动态拉起、完即按 TTL 回收 |
| **在线数据预览** | 支持 | 不支持（支持测试连接、DAG 解析和直接提交） |
| **适用场景** | 团队共享、开发联调、高频任务 | 多租户强隔离、定时大作业、弹性按量计算 |

同一个 STX 可同时接入物理机和多个 Kubernetes 集群。后续扩展 **YARN** 等运行底座时，也会沿用同样的「主机管理接入底座 → 集群管理运行集群」分层。

---

下一步：还没安装 STX 先看 [快速部署](../get-started/quick-start)；已有 STX 按上表直接进入对应底座。
