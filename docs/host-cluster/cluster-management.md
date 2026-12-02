---
title: 集群管理
sidebar_label: 集群管理
description: 了解 STX 集群管理的三页签视图、部署模式和集群架构概念，并进入对应底座的部署和运维指南。
---

先在 [主机管理](./host-management) 接入运行底座，再到 Web UI **集群管理** 部署或纳管 SeaTunnel 集群。

![集群管理列表：① 常驻集群 / 临时 App 集群 / App 模板三页签 ② 注册集群与创建集群入口](/img/screenshots/55a-clusters-tabs.png)

列表支持按状态和部署模式筛选、表格/卡片视图切换及多选 **批量删除**（自动跳过运行中或部署中的不可删项）；顶部按 **常驻集群**、**App 模板** 和 **临时 App 集群** 三个页签分组展示。

## 选择你的集群模式

点 **创建集群** 可选择 **部署 Session 集群** 或 **新建 Kubernetes Application 模板**；已有 SeaTunnel 实例时点 **注册集群** 纳管：

| 部署模式 | 运行底座 | 适用场景 | 详细文档 |
| :--- | :--- | :--- | :--- |
| **Standalone** | 物理机 / 虚拟机 | 在 Linux 主机上纳管已有进程、一键安装和升级 SeaTunnel | [物理机 / 虚拟机集群](./clusters/standalone) |
| **Kubernetes Session** | Kubernetes | 在 K8s 运行常驻 SeaTunnel 集群，多作业共享资源 | [Kubernetes Session](./clusters/k8s-session) |
| **Kubernetes Application** | Kubernetes | 先建模板，每次作业拉起专属引擎 Pod、跑完自动回收 | [Kubernetes Application](./clusters/k8s-application) |

后续扩展 **YARN** 等运行底座时，对应集群模式也会统一归入本节。

## 核心概念速查

| 概念 | 取值 | 说明 |
| :--- | :--- | :--- |
| **集群架构** | **混合架构** / **分离架构** | 混合架构：Master 和 Worker 在同一进程/工作负载；分离架构：Master 和 Worker 独立部署 |
| **集群状态** | 已创建 → 部署中 → 运行中 / 已停止 / 异常 | K8s 引擎 Pod 启动期间总览显示 **集群正在启动**，就绪后自动转健康；Application 模板创建后显示 **就绪** |
| **和主机管理的边界** | 主机管接入，集群管引擎 | 集群是否可操作，同时取决于集群状态和所属主机是否在线 |

---

下一步：
- 不确定选哪种模式：先看 [概览与选型](./overview)
- 物理机 / 虚拟机集群：[物理机 / 虚拟机（Standalone）](./clusters/standalone)
- 容器常驻集群：[Kubernetes Session](./clusters/k8s-session)
- 按作业隔离运行：[Kubernetes Application](./clusters/k8s-application)
