---
title: DolphinScheduler 外部调度
sidebar_label: DolphinScheduler
description: 把已发布任务推成 DolphinScheduler SHELL 节点，由 Worker 用 CLI 令牌提交作业。
---

工作台可以把已发布任务推送到 Apache DolphinScheduler：工作流里会生成一个 SHELL 节点，触发时在 Worker 上执行 `stx sync task submit`。推送只写节点脚本，不会替 Worker 签发或写入登录令牌。

内置 **定时** 适合单机轻量周期触发；复杂依赖编排和统一告警放在 DolphinScheduler 工作流里，STX 负责脚本版本和提交。

## 打开外部调度

Web UI 底栏进入 **工作台**，打开目标任务，右侧切到 **定时**：

![工作台右侧：内置定时与外部调度](/img/screenshots/33-dolphin-schedule.png)

| 状态 | 界面表现 |
| :--- | :--- |
| 未绑定 | 提示可复制 SHELL 脚本手工建节点，或直接推送到 DolphinScheduler |
| 已绑定 | 显示工作流和节点编号，以及「已发布 vN · 已推送 vM」 |
| 已绑定后 | 内置定时自动保持关闭，避免重复触发 |

## 复制脚本或推送

:::note 推送前提：任务已发布
任务未发布时，**预演** 和 **确认推送** 不可用；生产集群上若存在未发布的草稿改动，推送也会被拦截（HTTP `409` / `PRODUCTION_PUBLISH_REQUIRED`）。在 `main` 分支（v1.8.0 之后），日常修改配置、集群、变量或批/流模式并发布后会自动生效，无需重复推送；仅在调整运行环境、同步节点名称或覆盖远端改动时才需重新写入（已放开同版本更新，写入前会校验工作流版本号）。
:::

| 按钮 | 作用 |
| :--- | :--- |
| **复制节点脚本** | 复制 SHELL 正文和 Worker 提醒，在 DolphinScheduler 中手工建节点 |
| **推送到 Dolphin** | 打开推送弹窗，由 STX 直接写入 DolphinScheduler 工作流 |
| **更新节点** | 已绑定后出现，仅覆盖该 SHELL 节点脚本和运行环境，不改连线；连接和项目锁定为已绑定目标 |
| **打开 Dolphin** | 已绑定且配置了 DolphinScheduler 网页地址时，跳转至 `{origin}/projects/{projectCode}/workflow/definitions/{workflowCode}`（适配 3.x） |
| **解除绑定** | 只移除 STX 侧绑定记录，不改 DolphinScheduler 工作流，也不吊销令牌 |

生成的脚本会自动带上 DolphinScheduler 的工作流实例和节点占位符。在 `main` 分支（v1.8.0 之后），脚本默认带上 `--log-mode on-failure`，正常运行时不持续刷出全量日志，失败时拉取尾部日志便于排查：

```bash
exec stx sync task submit 12 --wait --log-mode on-failure --confirm \
  --external-ref "ds:${system.workflow.instance.id}:${system.task.definition.code}" \
  --schedule-time "${system.datetime}"
```

脚本不写死 `--timeout`，运行超时由引擎终态和 DolphinScheduler 节点超时决定；Worker 组默认 `default`。在 `v1.8.0` 及更早版本中，生成的脚本不包含 `--log-mode on-failure`，实时流任务使用 `--wait --close-job=false --confirm`。

## 保存调度器连接

点击 **推送到 Dolphin** 后，首次使用需配置调度器连接才能列出项目：

| 字段 | 说明 |
| :--- | :--- |
| **连接名称** | 便于识别的名称，如 `dolphin-prod` |
| **Open API 地址** | 如 `http://10.0.0.30:12345/dolphinscheduler`（Dolphin API 地址，不是 STX Web UI） |
| **Dolphin Open API Token** | 必填，用于请求头 `token`；**不是** Worker 使用的 `STX_TOKEN` |
| **Dolphin 版本** | 可留空自动探测；支持 3.x（3.0~3.2 走 `process-definition`，3.3+ 走 `workflow-definition`） |

保存后 Token 脱敏展示。选好 **调度器连接** 和 **项目**，再选择新建或复用工作流：

![推送到 DolphinScheduler：连接、项目与新建工作流](/img/screenshots/34-dolphin-push.png)

## 新建或复用工作流

| 模式 | 说明 |
| :--- | :--- |
| **新建工作流** | 预填当前任务名作为工作流名称。在 `main` 分支（v1.8.0 之后）支持从目标 DolphinScheduler 拉取并选择 **租户**（未指定时优先 `default`，否则取首个可用租户，目标无租户时返回 HTTP `400`），重名工作流返回 HTTP `409`；**工作流定时** 支持 **不配置定时**、**自定义定时**（五格 Cron 和 IANA 时区，可选创建后立即上线）和 **沿用内置定时** |
| **复用已有工作流** | 选择目标工作流，并指定 **上游节点** 和 **下游节点**（成环时拦截并拒绝写入）。写入前校验工作流版本号，期间远端有变更会拦截冲突，不会静默覆盖 |

已绑定后更新节点时，连接和项目保持只读锁定；若通过 API 或 CLI 传入不一致的连接或项目，服务端返回 HTTP `400`。弹窗对比 **Dolphin 当前脚本** 和 **即将写入的脚本**，建议先点 **预演**（确认不写入且无错误），再点 **确认推送**。连接、项目、租户或工作流拉取失败时支持就地 **重试**，删除连接使用原地确认。

## Worker 登录令牌

Dolphin Worker 需要能访问 STX 安装机 HTTP API（默认 **`17800`**），并具备 `stx` 二进制和令牌：

1. 将 STX 安装机上的 `/opt/stx/bin/stx` 复制到 Worker 机器（无需启动 STX Server，详见 [STX CLI（可选）](../get-started/quick-start#安装-stx-cli)）。
2. 管理员在 [令牌管理](../architecture/token-management) 签发令牌后，在 Worker 上绑定：

```bash
stx login --server http://10.0.0.10:17800 --token stx_...
```

也可直接在 Worker 运行环境里配置 `STX_SERVER` 和 `STX_TOKEN`。

```mermaid
flowchart LR
  Publish["工作台发布任务"] --> Push["推送到 Dolphin SHELL 节点"]
  Token["管理员签发 stx_ 令牌"] --> Worker["Worker 绑定令牌"]
  Push --> Run["Dolphin 触发 submit"]
  Worker --> Run
```

## 命令行操作

```bash
# 查看调度器连接上的租户（main 分支）
stx sync scheduler connection tenants 1

# 预演和推送（需 --confirm）
stx sync task dolphin push 12 --dry-run --confirm
stx sync task dolphin push 12 --new-workflow --workflow-name stx-orders \
  --tenant-code default --schedule-cron '0 2 * * *' \
  --schedule-timezone Asia/Shanghai --schedule-online=true --confirm

# 创建 Dolphin 连接
stx sync scheduler connection create --name dolphin-prod \
  --base-url http://10.0.0.30:12345/dolphinscheduler \
  --token <dolphin-open-api-token> --confirm
```

`--tenant-code`、`--schedule-cron`、`--schedule-timezone`、`--schedule-online`、`--expected-version` 以及 `tenants` 查询命令为 `main` 分支（v1.8.0 之后）新增能力，底层租户列表接口为 `GET /api/v1/sync/scheduler-connections/:id/tenants`。

由 Dolphin 触发的作业会携带 `ds:` 引用，底部任务列表的 **模式** 列显示为 **Dolphin 调度**：

![任务列表：模式列为 Dolphin 调度](/img/screenshots/35-dolphin-jobs.png)

按外部引用停止作业：

```bash
stx sync job cancel-by-ref --external-ref 'ds:123:456' --confirm
```

## 下一步

- 了解工作台草稿、变量和 Checkpoint 恢复：[调试工作台](./overview)
- 为 Worker 签发或吊销令牌：[令牌管理](../architecture/token-management)
