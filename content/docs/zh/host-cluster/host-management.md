---
title: 主机管理
sidebar_label: 主机管理
description: 在主机管理中接入物理机 / 虚拟机或 Kubernetes 运行底座。
---

打开 Web UI **主机管理**，接入用于运行 SeaTunnel 的底层基础设施：

![主机管理列表](/img/screenshots/03-hosts.png)

## 支持的主机类型

| 主机类型 | 接入方式 | 对应集群模式 | 详细步骤 |
| :--- | :--- | :--- | :--- |
| **物理机 / 虚拟机**（默认） | 登记 IP 并安装 `stx-agent` | `Standalone` | [物理机 / 虚拟机](./hosts/physical-vm) |
| **Kubernetes** | 通过集群内身份、Kubeconfig 或 Token 连接 API，免装 `stx-agent` | `Kubernetes Session`、`Kubernetes Application` | [Kubernetes](./hosts/kubernetes) |

Docker 主机类型暂未适配。主机仍关联集群或模板时不可删除，需先解除关联。删除主机只移除平台登记，不会卸载其上的 stx-agent 和节点安装文件。

## 下一步

- 不确定怎么选：查看 [概览和选型](./overview)
- 主机在线后：前往 [集群管理](./cluster-management)
