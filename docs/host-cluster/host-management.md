---
title: 主机管理
sidebar_label: 主机管理
description: 在主机管理中接入物理机 / 虚拟机或 Kubernetes 运行底座，为后续创建和纳管 SeaTunnel 集群做好准备。
---

Web UI 打开 **主机管理**，用来接入运行 SeaTunnel 的底层基础设施。先接入主机，再前往 [集群管理](./cluster-management) 部署或纳管集群。

![主机管理列表](/img/screenshots/03-hosts.png)

列表支持按状态筛选，并展示各主机的接入状态或资源用量。

## 支持的主机类型

| 主机类型 | 接入方式 | 适用集群模式 | 详细文档 |
| :--- | :--- | :--- | :--- |
| **物理机 / 虚拟机**（默认） | 登记主机 IP 并运行命令安装 `stx-agent` | `Standalone` | [物理机 / 虚拟机](./hosts/physical-vm) |
| **Kubernetes** | 通过集群内身份、Kubeconfig 或 Token 连接 Kubernetes API，**无需安装 `stx-agent`** | `Kubernetes Session`、`Kubernetes Application` | [Kubernetes](./hosts/kubernetes) |

Docker 主机类型当前尚未适配；后续扩展 **YARN** 等底座也将作为主机类型统一在此接入。

## 常见约束

| 场景 | 行为 |
| :--- | :--- |
| 名称冲突（或物理机 IP 冲突） | 创建、更新会被拒绝 |
| 主机仍关联集群或模板 | **不可删除**，需先解绑或删除关联的集群节点、Session 集群或 Application 模板 |
| 凭据或 Agent 断线 | 物理机超过 30 秒无心跳标为离线；Kubernetes 凭据到期自动标为 **凭据已过期** 并变为离线，恢复或轮换后自动上线 |

---

下一步：
- 还不确定选哪种底座：先看 [概览与选型](./overview)
- 接入 Linux 机器：[物理机 / 虚拟机](./hosts/physical-vm)
- 接入 K8s 集群：[Kubernetes](./hosts/kubernetes)
