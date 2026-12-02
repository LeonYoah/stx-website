---
title: 集群管理
sidebar_label: 集群管理
description: 在集群管理中部署、纳管和运维不同底座上的 SeaTunnel 集群。
---

先在 [主机管理](./host-management) 接入运行底座，再打开 Web UI **集群管理** 创建或纳管集群：

![集群管理列表：① 常驻集群 / 临时 App 集群 / App 模板三页签 ② 注册集群与创建集群入口](/img/screenshots/55a-clusters-tabs.png)

## 部署模式

| 部署模式 | 运行底座 | 能力定位 | 详细文档 |
| :--- | :--- | :--- | :--- |
| **Standalone** | 物理机 / 虚拟机 | 纳管已有进程、一键安装、配置合并升级 | [物理机 / 虚拟机（Standalone）](./clusters/standalone) |
| **Kubernetes Session** | Kubernetes | 常驻容器集群，多作业共享资源 | [Kubernetes Session](./clusters/k8s-session) |
| **Kubernetes Application** | Kubernetes | 定义模板，按作业动态拉起引擎 Pod、完即回收 | [Kubernetes Application](./clusters/k8s-application) |

所有常驻集群均支持 **混合架构**（Master 与 Worker 同进程/工作负载）和 **分离架构**（Master 与 Worker 独立部署）。后续扩展 **YARN** 等底座的集群模式也将归入本节。

---

下一步：不确定怎么选看 [概览与选型](./overview)；已选好直接进入上表对应子页。
