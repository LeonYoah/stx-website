---
title: 快速部署 STX
sidebar_label: 快速部署
description: 一条命令在 Linux 上安装并登录 STX，了解默认端口、可选 CLI 和其他部署方式入口。
---

在 Linux **STX 安装机** 上执行两步即可完成部署。默认安装目录为 `/opt/stx`，包含 Web UI、STX Server、内置监控和 gRPC 服务，无需预先安装 Node.js 或 Python。

## 1. 一键安装

```bash
# 中国网络（推荐）
curl -fsSL https://v4.gh-proxy.org/https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh | sudo bash

# 直接访问 GitHub
curl -fsSL https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh | sudo bash
```

不加 `-y` 时会交互询问安装目录（默认 `/opt/stx`）、端口、对外 IP、数据库和管理员密码，直接回车即采用默认值。安装目录需填绝对路径，例如 `/data/stx`；已通过 `--install-dir` 指定时不再询问。下文命令中的 `/opt/stx` 请换成实际安装目录。安装完成后检查运行状态：

```bash
/opt/stx/bin/status.sh
# systemd 安装也可用：systemctl status stx
```

## 2. 登录 Web UI

打开 `http://<STX 安装机 IP>:17880`（例如 `http://10.0.0.10:17880`），用 `admin` 和安装时设置的密码登录（默认 `admin123`）。

![STX 登录页](/img/screenshots/00-login.png)

| 服务 | 默认端口 | 需要放行给谁 |
| :--- | :--- | :--- |
| Web UI | `17880` | 浏览器访问 |
| STX Server HTTP API | `17800` | Web UI、CLI、被纳管主机安装脚本 |
| stx-agent gRPC | `17890` | 被纳管主机上的 `stx-agent` |

:::tip
Web UI 默认端口是 `17880`，`17800` 为 HTTP API 端口，直接打开 `17800` 不会显示登录页。
:::

## STX CLI（可选） {#安装-stx-cli}

日常通过 Web UI 即可完成所有操作，不需要单独安装 CLI。仅在以下场景再部署 STX CLI：

- **让 AI Agent 操作 STX**（配合 `stx skill install` 查询日志、集群状态和诊断报告）
- **脚本自动化或外部调度**（通过 `stx` 推送作业、查询执行状态）

CLI 和服务端共用同一个 `stx` 二进制文件：直接从 STX 安装机复制 `/opt/stx/bin/stx` 到同架构 Linux 机器即可使用，无需启动 `stx server`。详细用法见 [STX CLI](../architecture/cli) 和 [AI Agent 和 Skill](../architecture/ai-agent-skill)。

## 其他部署方式

如果你需要在无外网环境、Docker 或 Kubernetes 中安装，或需要调整外置数据库和安装参数，请直接查阅 [部署方式和安装参数](./deployment-options)：

- [离线安装](./deployment-options#离线安装)（含 CentOS 7 / amd64 / arm64 离线包）
- [Docker Compose 和单容器](./deployment-options#docker-compose)
- [Kubernetes（Helm）](./deployment-options#kubernetes-helm)
- [安装参数、下载线路和排查](./deployment-options#安装参数)

## 下一步

- 按步骤跑通第一条同步任务：[10 分钟跑通第一条同步作业](./first-sync-job)
- 规划底层主机和集群形态：[主机和集群 · 概览和选型](../host-cluster/overview)
- 了解进程拓扑和默认端口：[系统架构](../architecture/overview)
