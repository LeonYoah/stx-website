---
title: 主机管理
sidebar_label: 主机管理
description: 注册主机、安装 stx-agent，并理解在线判定与绑定规则。
---

在 Web UI 的 **主机管理** 中接入用于运行 SeaTunnel 的基础设施：

| 主机类型 | 接入方式 | 适用部署模式 |
| :--- | :--- | :--- |
| **物理机 / 虚拟机**（默认） | 登记主机并在机器上安装 `stx-agent` | `Standalone` |
| **Kubernetes** | 提供 Kubeconfig 或 Token 凭据，经 Kubernetes API 连接，**无需安装 `stx-agent`** | `Kubernetes Session`、`Kubernetes Application` |

Docker 主机类型当前尚未适配。本文介绍 **物理机 / 虚拟机** 的登记与 `stx-agent` 接入；Kubernetes 主机接入、最小权限模板与凭据轮换见 [Kubernetes](./kubernetes#接入-kubernetes-主机)。

## 添加主机

Web UI：**主机管理** → **创建主机**。列表可按在线 / 未安装 / 离线筛选，并查看 CPU、内存：

![主机管理列表](/img/screenshots/03-hosts.png)

| 字段 | 说明 |
| :--- | :--- |
| **名称** | 必填，全局唯一 |
| **类型** | 选物理机 / 虚拟机（默认），或选 Kubernetes（见 [Kubernetes](./kubernetes#接入-kubernetes-主机)） |
| **IP** | 必填，合法 IPv4 / IPv6；同 IP 不可重复 |

创建后先显示未安装。还要在这台机器上运行安装引导里的命令，等待它连接 STX Server。

## 安装 stx-agent

打开主机详情中的安装引导，复制生成的命令到被纳管主机执行。假设 STX 安装机是 `10.0.0.10`，命令中的下载地址应是这台机器能访问的 `http://10.0.0.10:17800`。命令形式如下：

```bash
curl -sSL http://10.0.0.10:17800/api/v1/agent/install.sh \
  | bash -s -- --install-dir=$HOME/.stx/agent/ --host-id <id>
```

要点：

- 默认安装目录 `$HOME/.stx/agent/`，可改；`--host-id` 与主机记录绑定
- 该主机需能访问 STX 安装机上的 **API（默认 17800）** 与 **gRPC（默认 17890）**
- 安装脚本、二进制、证书等由 STX Server 统一提供

装完后回到引导页等待状态变为在线。`stx-agent` 默认每 **10 秒**发一次心跳，超过 **30 秒**没有上报会显示离线。

:::tip
如果安装命令里出现 `localhost:17800`，而被纳管主机不是 STX 安装机，请先检查 `app.external_url`。安装命令必须能从被纳管主机访问。
:::

### STX 运行在 Kubernetes 时接入集群外主机

当 STX 通过 Helm 部署在 Kubernetes 集群内且需要纳管集群外的物理机 / 虚拟机时，集群外主机必须能访问 STX 的外部 HTTP 地址（下载安装脚本）与独立 gRPC 入口（默认 `17890`）：

1. 打开目标主机的 **部署 Agent** 引导页，若检测到当前地址仍为集群内地址，页面会直接给出暴露 gRPC 的 Helm 命令（支持 `NodePort` 与 `LoadBalancer`）。
2. 执行命令开放入口后，点击 **重新检测**；若使用 `NodePort`，展开 **手动配置接入地址** 填写集群外主机可达的 `外部 HTTP 地址`（如 `https://stx.example.com`）与 `外部 gRPC 地址`（如 `10.0.0.30:30890`）并保存（配置持久化，重启不丢失；留空保存可恢复自动检测）。
3. 也可在安装 Helm Chart 时通过 `--set grpc.service.type=NodePort --set grpc.externalAddr=10.0.0.30:30890` 预置，或使用 CLI `stx host agent-endpoint set` 更新。

## 主机状态与关联规则

注册时 STX Server 按顺序匹配：

1. 安装命令里的 **显式主机 ID**
2. 上报主 IP 与已登记主机 IP
3. 同名且尚未安装 Agent 的主机
4. 仍无匹配 → **自动创建**一台物理机 / 虚拟机主机

登记时填错 IP：若该 IP 不在 Agent 本机地址集合中，STX Server 会用上报主 IP 校正。

未带主机 ID、仅靠 IP / 主机名发现时，也按这套顺序处理。STX Server 重启后会忽略重启前的旧心跳。

## 常见限制

| 场景 | 行为 |
| :--- | :--- |
| 名称 / IP 冲突 | 创建、更新会被拒绝 |
| 主机仍挂在集群节点上 | **不可删除**，需先从集群移除节点 |
| Agent 断线再上线 | 心跳恢复后重新标为已安装，资源指标继续刷新 |

## 与集群的关系

- 主机在线后，可在该主机上 **发现 SeaTunnel 进程** 或走 **一键安装**
- 集群节点关联到主机；启停、日志、预检都经该主机上的 Agent 执行

下一步见 [集群管理](./cluster-management)。
