---
title: 物理机 / 虚拟机
sidebar_label: 物理机 / 虚拟机
description: 登记 Linux 主机并安装 stx-agent（含 STX 运行在 Kubernetes 时接入集群外主机）。
---

在 **主机管理** → **创建主机** 中选择 **物理机 / 虚拟机**，填写唯一名称和 IP。创建后打开主机的 **部署 Agent** 引导，复制命令到目标机执行：

```bash
curl -sSL http://10.0.0.10:17800/api/v1/agent/install.sh \
  | bash -s -- --install-dir=$HOME/.stx/agent/ --host-id <id>
```

命令无需 root：Linux 用用户级 systemd 常驻，macOS 用 launchd。普通用户需先由管理员执行 `sudo loginctl enable-linger <用户名>`，否则退出登录后 stx-agent 可能停止；用户级 systemd 会话不可用时，脚本会降级安装并给出告警。

安装完成后主机状态变为 **在线**，点击列表行可在右侧抽屉查看 CPU、内存、磁盘用量和 `stx-agent` 版本：

![主机管理列表与在线物理机详情](/img/screenshots/03-hosts.png)

## 连通性和心跳要求

- 目标机需能访问 STX 安装机的 **HTTP API（默认 `17800`）** 和 **gRPC（默认 `17890`）**；默认安装目录 `$HOME/.stx/agent/`。
- `stx-agent` 每 **10 秒** 上报心跳，超过 **30 秒** 无上报标为离线，恢复后自动上线。
- 安装命令中如果出现 `localhost:17800` 而目标机不是本机，请检查 `config.yaml` 中的 `app.external_url`（见 [系统架构](../../architecture/overview#appexternal_url-怎么填)）。

### STX 运行在 Kubernetes 时接入集群外主机

当 STX 通过 Helm 部署在 K8s 内且要管理集群外物理机 / 虚拟机时，需先将 gRPC（`17890`）暴露给外部（`NodePort` 或 `LoadBalancer`）并配置外部可达的 HTTP 地址：

- 可直接在目标主机的 **部署 Agent** 引导中按提示执行 Helm 暴露命令并保存外部地址；
- 或在 Helm 安装时预置 `--set grpc.service.type=NodePort --set grpc.externalAddr=10.0.0.30:30890`（后续也可用 `stx host agent-endpoint set` 修改）。

## 注册匹配规则

`stx-agent` 注册按 **显式 `--host-id` → 主 IP → 同名未装机主机 → 自动新建** 顺序匹配；登记 IP 填错时会自动按上报主 IP 校正。

## 下一步

- 主机在线后：前往 [物理机 / 虚拟机集群](../clusters/standalone) 纳管或一键安装 SeaTunnel
