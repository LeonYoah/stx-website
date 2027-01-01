---
title: DolphinScheduler 外部调度
sidebar_label: DolphinScheduler
description: 把已发布任务推成 DolphinScheduler SHELL 节点，由 Worker 用 CLI 令牌提交作业。
---

工作台可以把已发布任务推送到 Apache DolphinScheduler：工作流里会生成一个 SHELL 节点，触发时在 Worker 上执行 `stx sync task submit`。推送只写节点脚本，不会替 Worker 签发或写入登录令牌。

内置 **定时** 适合单机轻量周期触发；复杂依赖编排和统一告警放在 DolphinScheduler 工作流里，STX 负责脚本版本和提交。

## 打开外部调度

Web UI 底栏进入 **工作台**，打开目标任务，右侧切到 **定时 → DolphinScheduler**：

![工作台右侧：DolphinScheduler 外部调度绑定面板](/img/screenshots/33-dolphin-schedule.png)

| 状态 | 界面表现 |
| :--- | :--- |
| 未绑定 | 提示可复制 SHELL 脚本手工建节点，或直接推送到 DolphinScheduler |
| 已绑定 | 显示工作流和节点编号、运行环境，以及当前自动运行的已发布版本 |
| 已绑定后 | 内置定时自动保持关闭，避免重复触发 |

## 复制脚本或推送

:::note 推送前提：任务已发布
任务未发布时，**预演** 和 **确认推送** 不可用。日常修改配置、集群、变量或批/流模式并发布后会自动生效，无需重复推送；仅在调整运行环境、同步节点名称或覆盖远端改动时才需重新写入。
:::

| 按钮 | 作用 |
| :--- | :--- |
| **复制节点脚本** | 复制 SHELL 正文和 Worker 提醒，在 DolphinScheduler 中手工建节点 |
| **推送到 DolphinScheduler** | 打开推送弹窗，由 STX 直接写入 DolphinScheduler 工作流 |
| **更新节点** | 已绑定后出现，仅覆盖该 SHELL 节点脚本和运行环境，不改连线；连接和项目保持锁定 |
| **打开 DolphinScheduler** | 已绑定且配置了 DolphinScheduler 网页地址时，直接跳转工作流页 |
| **解除绑定** | 只移除 STX 侧绑定记录，不改 DolphinScheduler 工作流，也不吊销令牌 |

生成的脚本会自动带上 DolphinScheduler 的工作流实例和节点占位符，并默认使用 `--log-mode on-failure`（仅在失败时拉取尾部日志）：

```bash
exec stx sync task submit 12 --wait --log-mode on-failure --confirm \
  --external-ref "ds:${system.workflow.instance.id}:${system.task.definition.code}" \
  --schedule-time "${system.datetime}"
```

脚本不写死 `--timeout`，运行超时由引擎终态和 DolphinScheduler 节点超时决定；Worker 组默认 `default`。

### 停止保护和长跑重连

- **界面停止自动取消**：在 DolphinScheduler（3.1.x / 3.2.x）停止任务实例并强杀 Worker 进程树时，CLI 的独立守护进程会向 STX Server 发起取消请求，覆盖「提交已发往引擎但尚未收到回包」和「正常运行中」两个阶段，无需 STX 反向配置 DolphinScheduler Token。默认**批作业取消**、**流作业保活**，可在脚本中显式传 `--close-job=false` 或 `--close-job=true` 覆盖。
- **STX 重启或网络抖动不误杀**：等待期间若 STX Server 重启升级或出现短暂网络异常，CLI 默认退避重连最长 **15 分钟**（可通过 `--unreachable-timeout` 调整）；引擎高负载导致状态观测滞后满 3 分钟时，默认仅告警并继续等待（`--observation-timeout` 默认 `0`）。两类保护窗口超限退出时均**不会取消**运行中的 SeaTunnel 作业。
- **重试接管防误杀**：同一外部引用重跑接管已有运行作业后，旧进程的迟到取消请求会被忽略，不影响新接管的运行实例。

## 保存调度器连接

点击 **推送到 DolphinScheduler** 后，首次使用需配置调度器连接才能列出项目：

| 字段 | 说明 |
| :--- | :--- |
| **连接名称** | 便于识别的名称，如 `dolphin-prod` |
| **Open API 地址** | 如 `http://10.0.0.30:12345/dolphinscheduler`（Dolphin API 地址，不是 STX Web UI） |
| **DolphinScheduler API Token** | 必填，用于请求头 `token`；**不是** Worker 使用的 `STX_TOKEN` |
| **DolphinScheduler 版本** | 可留空自动探测；支持 3.x（3.0~3.2 走 `process-definition`，3.3+ 走 `workflow-definition`） |

填好地址和 Token 后，可先点 **测试连接**。测试不会保存连接。核对返回的项目数和租户数，再点 **保存并使用**。保存后 Token 脱敏显示。

选择 **调度器连接** 和 **项目**，再选择新建或复用工作流：

![推送到 DolphinScheduler：连接、项目、租户与工作流定时](/img/screenshots/34-dolphin-push.png)

## 新建或复用工作流

| 模式 | 说明 |
| :--- | :--- |
| **新建工作流** | 预填当前任务名，支持选择 **租户**（默认优先 `default`，否则取首个可用租户）和 **工作流定时**（**不配置定时** / **自定义定时** / **沿用内置定时**；自定义定时使用五格 Cron 和 IANA 时区，可选创建后立即上线） |
| **复用已有工作流** | 选择目标工作流，并指定 **上游节点** 和 **下游节点**（成环时拦截并拒绝写入）；写入前校验工作流版本号，避免覆盖远端并发修改 |

已绑定后更新节点时，连接和项目保持只读锁定。弹窗对比 **远端当前脚本** 和 **即将写入的脚本**，建议先点 **预演**，再点 **确认推送**。

## Worker 登录令牌

Dolphin Worker 需要能访问 STX 安装机 HTTP API（默认 **`17800`**），并具备 `stx` 二进制和令牌：

1. 将 STX 安装机上的 `/opt/stx/bin/stx` 复制到 Worker 机器（无需启动 STX Server，详见 [STX CLI（可选）](../get-started/quick-start#安装-stx-cli)）。
2. 管理员在 [令牌管理](../architecture/token-management) 签发令牌后，在 Worker 上绑定：

```bash
stx login --server http://10.0.0.10:17800 --token stx_...
```

也可直接在 Worker 运行环境里配置 `STX_SERVER` 和 `STX_TOKEN`。

- **容器化 Worker 依赖**：若 DolphinScheduler Worker 运行在容器镜像内，镜像需安装 `pstree`（`psmisc` 包），确保停止任务时进程树终止链路正常执行。
- **升级顺序**：升级 STX 时建议先升级 STX Server，再更新 Worker 上的 `stx` 二进制。

```mermaid
flowchart LR
  Publish["工作台发布任务"] --> Push["推送到 Dolphin SHELL 节点"]
  Token["管理员签发 stx_ 令牌"] --> Worker["Worker 绑定令牌"]
  Push --> Run["Dolphin 触发 submit"]
  Worker --> Run
```

## 命令行操作

先把 DolphinScheduler Open API Token 放入环境变量 `DOLPHIN_TOKEN`。测试通过后再创建连接。已有连接可直接用 `stx sync scheduler connection test --connection-id 1` 测试。

```bash
stx sync scheduler connection test \
  --base-url http://10.0.0.30:12345/dolphinscheduler --token "$DOLPHIN_TOKEN"
```

确认连接正常后保存：

```bash
stx sync scheduler connection create --name orders \
  --base-url http://10.0.0.30:12345/dolphinscheduler --token "$DOLPHIN_TOKEN" --confirm
```

首次绑定时，预演和推送都要传 `--connection-id`，并用 `--new-workflow` 新建工作流，或用 `--workflow` 指定已有工作流的编号。连接没有默认项目时，两条命令都要带 `--project-code`。预演也要传 `--confirm`，但 `--dry-run` 不会写入工作流。

下面两种方式任选一种。示例使用已发布任务 12、连接 1、项目 1001，执行前请换成实际编号。

**新建工作流**：用 `stx sync scheduler connection tenants 1` 查租户。以下示例使用 `default` 租户，推送后立即启用每天上海时间 02:00 的定时。

```bash
stx sync task dolphin push 12 --connection-id 1 --project-code 1001 \
  --new-workflow --workflow-name stx-orders \
  --tenant-code default --schedule-cron '0 2 * * *' \
  --schedule-timezone Asia/Shanghai --schedule-online=true --dry-run --confirm
```

核对预演结果后再推送：

```bash
stx sync task dolphin push 12 --connection-id 1 --project-code 1001 \
  --new-workflow --workflow-name stx-orders \
  --tenant-code default --schedule-cron '0 2 * * *' \
  --schedule-timezone Asia/Shanghai --schedule-online=true --confirm
```

**复用已有工作流**：将 `2002` 换成目标工作流编号，沿用该工作流的定时。

```bash
stx sync task dolphin push 12 --connection-id 1 --project-code 1001 \
  --workflow 2002 --dry-run --confirm
```

核对预演结果后再推送：

```bash
stx sync task dolphin push 12 --connection-id 1 --project-code 1001 \
  --workflow 2002 --confirm
```

DolphinScheduler 触发的作业会携带 `ds:` 引用。在工作台底部的 **任务** 列表中，可以按运行模式区分调度触发和手动运行，再查看每次运行的状态。

![工作台底部任务列表：同一任务的成功和失败记录](/img/screenshots/35-dolphin-jobs.png)

按外部引用停止作业：

```bash
stx sync job cancel-by-ref --external-ref 'ds:123:456' --confirm
```

## 下一步

- 了解工作台草稿、变量和 Checkpoint 恢复：[调试工作台](./overview)
- 为 Worker 签发或吊销令牌：[令牌管理](../architecture/token-management)
