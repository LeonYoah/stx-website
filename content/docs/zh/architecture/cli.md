---
title: STX CLI
sidebar_label: STX CLI
description: 使用 stx 命令连接 STX Server，配置登录命名空间、理解风险分级与输出格式，并追踪 CLI 审计日志。
---

STX 客户端和服务端共用同一个 `stx` 二进制文件：运行 `stx server` 启动服务；运行 `stx login`、`stx cluster list` 操作远端 STX。你可以把这个文件复制到任意同架构的 Linux 机器上，直接作为 CLI 使用，不必登录 STX 安装机。需要在被纳管主机上执行的操作，仍由 STX Server 经 `stx-agent` 下发。

:::note
`stx server` 用于启动 STX Server。只复制 `stx` 到另一台机器并运行 `stx login`、`stx host …` 等命令，不会启动服务。
:::

## 先试几条命令

假设 STX Server 运行在 `10.0.0.10`（同机使用也可填 `127.0.0.1`）：

```bash
stx login --server http://10.0.0.10:17800
stx whoami
stx cluster list --output table
stx sync job list --status FAILED --output table
```

`login` 会提示输入用户名和密码。只读查询命令不会修改远端环境；查到失败作业编号后，用 `stx sync job logs <作业编号> --lines 40` 查看日志，或用 `stx <子命令> --help` 查看完整参数。

还没有 `stx` 二进制？见 [快速部署中的「STX CLI（可选）」](../get-started/quick-start#安装-stx-cli)。想让 AI Agent 调用 `stx`，见 [AI Agent 和 Skill](./ai-agent-skill)。

## 工作原理

```mermaid
flowchart LR
  You["你的终端"] -->|HTTP /api/v1| Server["STX Server<br/>默认 :17800"]
  You --> Local["本机配置<br/>~/.config/stx/config.yaml"]
  Local -.->|记下 server / token| You
```

1. 用 `stx login` 登录 STX 安装机的 HTTP API（默认端口 **`17800`**）。
2. 登录成功后，本机把该环境的地址和令牌写入本地命名空间。
3. 之后的业务命令都携带令牌请求同一套 HTTP API；需要操作被纳管主机上的 SeaTunnel 时，仍由 STX Server 经 `stx-agent` 下发，命令行不会绕过服务端权限和审计层。

## 登录和命名空间

本地配置默认存放在 `$XDG_CONFIG_HOME/stx/config.yaml` 或 `~/.config/stx/config.yaml`。同一个配置文件里可以保存多个 **命名空间（namespace）**，每个命名空间对应一套「Server 地址 + 登录态」，方便在测试和生产之间切换。

```bash
# 交互登录（默认签发 7 天令牌）
stx login --server http://10.0.0.10:17800

# 指定有效期：7d / 30d / 90d / never，或 60d
stx login --server http://10.0.0.10:17800 --expires-in 30d

# 绑定管理员签发的令牌（不与用户名密码混用）
stx login --server http://10.0.0.10:17800 --token stx_...

# 查看当前身份和可用能力
stx whoami
stx capability list

# 列出或切换本地命名空间
stx namespace list
stx namespace use <name>

stx logout
```

| 场景 | 做法 |
| :--- | :--- |
| 只管一台 STX | `stx login --server http://10.0.0.10:17800`，之后直接执行命令 |
| 同时管测试和生产 | 分别登录不同 `--server`，用 `stx namespace use <name>` 切换 |
| 临时指定环境 | 命令加 `--namespace`，或设置环境变量 `STX_SERVER` / `STX_NAMESPACE` |

常用环境变量：`STX_SERVER`、`STX_NAMESPACE`、`STX_TOKEN`、`STX_TIMEOUT`（默认请求超时 **30s**）、`STX_OUTPUT`、`STX_USERNAME`。管理员签发和吊销令牌见 [令牌管理](./token-management)。

## 命令风险分级

每个操作都在服务端登记了风险等级：

| 等级 | 典型操作 | CLI 行为 |
| :--- | :--- | :--- |
| **R0** | 查询、列表、日志拉取、预检 | 直接执行，**不需要** `--confirm` |
| **R1+** | 创建、更新、启停、安装、推送 | 必须显式传入 `--confirm`，否则拒绝执行 |
| **高影响写操作** | 重启、部分强制变更 | 除 `--confirm` 外，服务端还会要求二次确认 |

写操作支持两个辅助参数：

- `--idempotency-key`：重试同一写请求时保持幂等（不传时 CLI 自动生成）
- `--confirmation-id`：服务端返回「需要二次确认」时，带上返回的 ID 重新执行

```bash
# 只读：不需要 --confirm
stx host list

# 写入：必须带 --confirm
stx host create --name node-1 --ip-address 10.0.0.21 --environment dev --confirm
stx cluster create --name demo --deployment-mode hybrid --version 2.3.13 --environment dev --confirm
stx cluster restart 6 --confirm
```

在 `main` 分支（v1.8.0 之后），主机和集群的创建、更新命令支持 `--environment`（`dev`、`test`、`prod`，留空可清空）。`sync job list`、`monitoring alert-instance list`、`monitoring notification-delivery list`、`diagnostics` 各列表以及 `audit list` / `audit command list` 表格新增 `ENV` 列。

## 输出格式

| 全局参数 | 说明 |
| :--- | :--- |
| `--output` / `-f` | `json`（默认，适合脚本和 AI Agent）、`table`（适合人工阅读）、`yaml`、`raw` |
| `--pick` | 只保留结果中指定的顶层字段（逗号分隔） |

```bash
stx host list --output table
stx whoami --pick username,roles
```

## 等待、日志和限流（main 分支）

在 `main` 分支（v1.8.0 之后），`stx sync task submit --wait` 和 `stx sync job recover --wait` 进行了高并发优化：

- **长轮询唤醒**：优先调用 `GET /api/v1/sync/jobs/:id/wait` 长轮询，连接旧版服务端（返回 `404` / `405` / `501`）时自动回退为带抖动的阶梯轮询。
- **日志模式**：支持 `--log-mode=stream|on-failure|summary`（`--no-follow-logs` 等同 `--log-mode summary`）。DolphinScheduler 生成脚本默认使用 `on-failure`。
- **限流和瞬断容错**：提交触发按集群令牌桶限流（HTTP `429`、`Retry-After` 和 `SYNC_SUBMIT_RATE_LIMITED`）时，CLI 自动退避重试（最多 8 次）；等待期间遇控制面瞬断或 `429` / `502` / `503` / `504` 会指数退避重连，不会误杀引擎中仍在运行的作业。

## 和 Web UI 的对比

| 维度 | Web UI | STX CLI |
| :--- | :--- | :--- |
| 入口 | 浏览器 → STX 安装机 **`17880`** | 终端 / AI Agent → STX 安装机 API **`17800`** |
| 适合场景 | 可视化管理、安装引导、拓扑和图表 | 脚本批处理、外部调度、AI Agent 协作 |
| 鉴权方式 | 浏览器会话 | 本地命名空间保存的 `stx_` 令牌 |
| 写保护 | 页面确认弹窗 | `--confirm` 和服务端二次确认 |

## 审计日志 {#审计日志}

每一次 `stx` 远端调用都会记入服务端审计，方便事后核对「谁在什么时候发起了什么操作」。Web UI 的「审计日志」列表会标出 **CLI** / **Web** / **系统** 来源，令牌列区分具体 CLI 令牌名称和前缀。

![审计日志：来源列可见 CLI 与 Web](/img/screenshots/10-audit-log.png)

CLI 访问 STX Server 时会自动携带两个追踪标识：

| 标识 | 作用 |
| :--- | :--- |
| `X-STX-Client: cli` | 标明调用来自命令行而非 Web UI |
| `X-Request-ID` | 本次请求编号；同一次操作下发到 `stx-agent` 的命令共用该编号，可直接串联追查 |

敏感参数在入库前会脱敏，审计记录中不保存密码原文。详情页中的 **执行和命令调用追查** 可查看 `stx-agent` 实际执行的底层命令（如 `get_logs`、`thread_dump`）：

![执行与命令调用追查：实际执行命令](/img/screenshots/17-command-trace.png)

排查「脚本或 AI Agent 刚执行过什么」时，按下面三步追查：

```bash
# 1. 列出最近的命令行操作（可加 --result_status failed 筛失败记录）
stx audit list --client_type cli --size 50 --output table

# 2. 查看单条审计详情
stx audit get <审计条目 id>

# 3. 按同一次请求的 request_id 查看 stx-agent 侧实际执行的命令
stx audit command list --request_id <request_id> --output table
```

## 下一步

- 安装 Skill 并让 AI Agent 安全巡检和排障：[AI Agent 和 Skill](./ai-agent-skill)
- 查阅监控、诊断、Kubernetes 全量命令：[CLI 命令速查](./cli-reference)
- 为脚本或 AI Agent 签发独立令牌：[令牌管理](./token-management)
