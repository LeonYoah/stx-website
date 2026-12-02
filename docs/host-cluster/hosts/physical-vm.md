---
title: 物理机 / 虚拟机
sidebar_label: 物理机 / 虚拟机
description: 登记 Linux 物理机或虚拟机、安装 stx-agent（含 STX 运行在 Kubernetes 时接入集群外主机），并了解心跳与关联规则。
---

本文介绍如何把 Linux **物理机 / 虚拟机** 接入 STX，供后续部署或纳管 `Standalone` SeaTunnel 集群。如尚未安装 STX，请先完成 [快速部署](../../get-started/quick-start)。

## 1. 创建主机记录

Web UI：**主机管理** → **创建主机**，主机类型保持 **物理机 / 虚拟机**：

| 字段 | 说明 |
| :--- | :--- |
| **名称** | 必填，全局唯一 |
| **IP** | 必填，合法 IPv4 / IPv6；同 IP 不可重复 |

创建完成后状态为 **未安装**，还需要在目标机器上安装 `stx-agent`。

## 2. 安装 `stx-agent`

打开主机详情中的 **部署 Agent** 引导，复制生成的命令到目标主机执行。假设 STX 安装机为 `10.0.0.10`，命令中的下载地址应为目标机可达的 `http://10.0.0.10:17800`：

```bash
curl -sSL http://10.0.0.10:17800/api/v1/agent/install.sh \
  | bash -s -- --install-dir=$HOME/.stx/agent/ --host-id <id>
```

要点：

- 默认安装目录 `$HOME/.stx/agent/`，可修改；`--host-id` 用于与当前主机记录绑定
- 目标主机需能访问 STX 安装机的 **HTTP API（默认 `17800`）** 和 **gRPC（默认 `17890`）**
- 安装脚本、二进制和证书均由 STX Server 提供，无需手工下载

执行完成后回到引导页等待状态变为 **在线**。`stx-agent` 默认每 **10 秒** 上报一次心跳，超过 **30 秒** 无上报会显示离线；网络恢复后自动重新上线。

:::tip
如果安装命令里出现 `localhost:17800` 而目标机不是 STX 安装机，请先检查 `config.yaml` 中的 `app.external_url`（详见 [系统架构](../../architecture/overview#appexternal_url-怎么填)）。
:::

### STX 运行在 Kubernetes 时接入集群外主机

如果 STX 通过 Helm 部署在 Kubernetes 集群内，同时需要纳管集群外的物理机 / 虚拟机，集群外机器必须能访问外部 HTTP 地址和独立 gRPC 入口（默认 `17890`）：

1. 打开目标主机的 **部署 Agent** 引导页。若检测到当前仍为集群内地址，页面会直接给出暴露 gRPC 的 Helm 命令（支持 `NodePort` 和 `LoadBalancer`）。
2. 执行命令开放入口后点击 **重新检测**。若采用 `NodePort`，展开 **手动配置接入地址**，填写集群外主机可达的 **外部 HTTP 地址**（如 `https://stx.example.com`）和 **外部 gRPC 地址**（如 `10.0.0.30:30890`）并保存（配置持久化，重启不丢失；留空保存可恢复自动检测）。
3. 也可在安装 Helm Chart 时用 `--set grpc.service.type=NodePort --set grpc.externalAddr=10.0.0.30:30890` 预置，或用 CLI `stx host agent-endpoint set` 更新。

## 3. 注册匹配和校正规则

`stx-agent` 向 STX Server 注册时按以下顺序匹配主机记录：

1. 安装命令中携带的 **显式主机 ID**
2. 上报主 IP 与已登记主机 IP
3. 同名且尚未安装 `stx-agent` 的主机
4. 仍无匹配时，**自动创建** 一台物理机 / 虚拟机主机记录

如果登记时填错了 IP（不在 `stx-agent` 上报的本机地址集合内），STX Server 会以上报主 IP 自动校正。STX Server 重启后会忽略重启前的旧心跳。

---

下一步：
- 主机在线后，前往 [物理机 / 虚拟机集群](../clusters/standalone) 纳管已有进程或一键安装 SeaTunnel
- 查看主进程和端口关系：[系统架构](../../architecture/overview)
