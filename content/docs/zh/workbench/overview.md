---
title: 调试工作台
sidebar_label: 调试工作台
description: 使用精选模板和参数补全编写 SeaTunnel 作业，测试连接、预览数据、查看 Checkpoint 并发布运行。
---

Web UI 底栏打开 **工作台**，选择集群后即可新建或打开任务。当前草稿可直接用于测试连接、预览数据和手动运行；开启内置定时或推送到 DolphinScheduler 前需要先发布版本。

![工作台中的订单同步草稿与已完成的 SeaTunnel 作业](/img/screenshots/02-workbench.png)

## 从调试到运行（5 步主流程）

1. **选择目标集群**：在右侧选 **执行模式**（物理机集群 / K8s Session / K8s Application / 本地模式），再选择在线集群或 Application 模板。使用 K8s Application 时，可展开 **Application 运行覆盖** 按任务调整 Worker 数量、Slot、内存和 CPU。
2. **编写配置**：新建任务默认带 `FakeSource → Console` 骨架；也可从右侧 **精选模板** 或 **原始默认参数模板** 一键插入连接器片段。
3. **补全参数和变量**：利用悬停说明和枚举补全校对参数，把密码和密钥放进保密变量（`{{变量名}}`）。
4. **验证和预览**：依次执行 **测试连接**、查看 **DAG** 和建表语句、**预览** 最多 100 行样本数据。
5. **运行或发布**：点 **运行** 执行当前草稿；需要定时调度或生产追踪时点击 **发布** 冻结版本。

## 使用模板和参数补全

选择集群后，打开右侧 **模板** 面板：

| 页签 | 用法 |
| :--- | :--- |
| **精选模板** | 默认打开。按 `env`、`source`、`transform`、`sink` 或组合筛选，预览 HOCON 后点 **插入**。 |
| **原始默认参数模板** | 列出所选集群连接器插件的全部原始参数模板，查完整配置项时切到这里。 |

![精选模板一键插入编辑区](/img/screenshots/27-workbench-template-insert.png)

插入 `env` 片段时会替换已有 `env` 段；插入**组合模板**会替换整个编辑区（非空时会二次确认）。在 **模板管理** 中可复制修改系统模板，或选中编辑器片段右键 **另存为精选**。

编辑配置时支持两项即时提示（依赖所选集群上的 `stx-java-proxy`，默认端口 `18080`）：

| 能力 | 表现 |
| :--- | :--- |
| **悬停说明** | 光标停在参数名上显示说明、默认值、是否必填和合法枚举 |
| **枚举补全** | 在 `=` 后弹出合法取值（如 `DROP_DATA` / `APPEND_DATA` / `ERROR_WHEN_DATA_EXISTS`） |

![参数悬停：说明与枚举值](/img/screenshots/13-workbench-param-docs.png)

![枚举值智能补全](/img/screenshots/11-workbench-enum.png)

## 调试脚本

| 能力 | 解决什么 | 怎么用 |
| :--- | :--- | :--- |
| **DAG** | 理清脚本上下游和建表逻辑 | 解析 Source / Transform / Sink 拓扑，Sink 节点展示将要执行的建表 DDL |
| **测试连接** | 不跑完整作业验证库表连通性 | 点工具栏 **测试**，查看各数据源连接检查结果 |
| **预览** | 看清真实样本数据再写 Transform / Sink | 从 Source 抽样读取（可经 Transform），不写入目标 Sink |

:::tip
DAG、测试连接和预览直接读取编辑器里的当前草稿，不必先发布；新任务需先保存一次。
:::

### DAG

![订单同步 DAG：从 orders 读入并写到 orders_copy](/img/screenshots/08-dag.png)

在 `main` 分支（v1.8.0 之后），作业详情新增 **流转视图** 和引擎事件轨。SeaTunnel 2.3.12 及以上的集群模式作业开启事件通道后，可按算子查看数据流转、聚焦相关引擎事件。

### 测试连接

![测试连接结果：PostgreSQL 来源和目标均通过](/img/screenshots/47-workbench-test.png)

### 预览数据

点击 **预览**，确认 **返回行数**（默认 **100**）和超时（默认 **10 分钟**），点 **开始预览** 后在底部 **预览** 页签查看样本数据。

:::note
Kubernetes Application 模板无常驻执行节点，暂不支持在线数据预览；如需预览样本行，请切换到物理机或 Kubernetes Session 集群。
:::

![预览页签显示从 PostgreSQL 读取的订单数据](/img/screenshots/48-workbench-preview.png)

## 保存、发布和生产发布保护

| 动作 | 作用 |
| :--- | :--- |
| **保存** | 只更新草稿，不生成版本。编辑已有任务稍停后会自动保存草稿。 |
| **发布** | 确认后冻结为不可变正式版本，供版本回滚、内置定时、DolphinScheduler 推送和 CLI 提交使用。 |

工作台点 **运行** 使用当前草稿；CLI 提交和定时调度只运行已发布版本。工具栏 **恢复运行** 使用当前草稿从最近一条可恢复的历史作业恢复（任务须至少发布过一次）；从历史实例行点 **恢复** 优先沿用该实例原配置。

在 `main` 分支（v1.8.0 之后），面向生产集群（规范化环境名为 `prod`、`production`、`prd`、`生产` 或 `生产环境`）执行提交、定时调度、重跑或推送时，STX 会校验当前任务内容是否已发布。若任务未发布或存在未发布的草稿修改，请求会被阻断并返回 HTTP `409` 和错误码 `PRODUCTION_PUBLISH_REQUIRED`。工作台和作业列表在生产环境运行、重跑、停止或 Savepoint 停止前，会提示核对生产集群、编号和任务版本。

## 变量管理

在配置中用双花括号引用变量，例如 `{{mysql_password}}`、`{{system.biz.date}}`：

| 类型 | 用途 |
| :--- | :--- |
| **内置时间变量** | 平台提供的日期和时间表达式（如业务日），悬停可预览解析值 |
| **自定义变量** | 任务级普通文本，用于抽离库名、路径等参数 |
| **保密变量** | 保存后脱敏打星，不回显明文 |
| **共享变量** | 跨任务复用的平台级变量（旧称全局变量），在 `main` 分支按 `(key, env)` 唯一管理 |

右侧 **任务变量** 汇总脚本中识别到的占位符；自定义变量名不要和内置时间变量冲突。

在 `main` 分支（v1.8.0 之后），共享变量支持为 `dev`、`test`、`prod` 三个环境分别维护值，并保留空串 `""` 作为通用默认值。运行时、预览和任务包导入预检会优先读取目标集群所属环境的同名变量，未配置时再回退到通用默认值。列表展示创建人（优先显示昵称，历史无主或无法解析记录显示 **未记录**）。通用默认值和 `prod` 生产变量的创建、修改、删除和替换仅限管理员操作，未授权写入返回 HTTP `403` 和 `SYNC_GLOBAL_VARIABLE_PERMISSION_DENIED`。

## 任务包迁移（main 分支）

在 `main` 分支（v1.8.0 之后），工作台任务树支持按单项、目录右键 **导出当前目录**、多选或全部可见任务导出 JSON v1 任务包，用于跨环境迁移：

- **导出内容**：仅包含已保存的可迁移模板、相对目录路径和变量声明；不包含共享变量值、告警规则、历史版本、定时开关状态和平台采集地址。
- **数量和大小上限**：单包最大 8 MiB、1,000 个任务或目录、1,000 个变量声明、64 层目录深度。
- **导入流程**：点击 **导入任务**，上传 JSON 文件，选择 **目标集群**、**目标目录** 和 **同名任务** 策略（**跳过** `skip` / **自动改名** `rename` / **覆盖** `overwrite`）。预检会列出待建目录、待建任务、同名冲突、缺失变量或局部保密变量以及模式转换提醒；确认后事务写入草稿且不自动启用调度。若目标为生产集群且会覆盖已有任务，界面会弹出确认提示。
- **接口和 CLI**：对应 `POST /api/v1/sync/bundles/export`、`POST /api/v1/sync/bundles/preflight`、`POST /api/v1/sync/bundles/import` 以及 `stx sync bundle export|preflight|import`（详见 [CLI 命令速查](../architecture/cli-reference#任务包迁移和共享变量)）。

## 定时（轻量周期触发）

工作台内置简易 cron **定时**，修改后需点 **保存** 生效。开启前任务须至少有一个**已发布版本**，触发时只跑最新已发布版本。复杂依赖、多任务编排和统一通知请接入 [DolphinScheduler 外部调度](./dolphin-scheduler)。

## Checkpoint 和一键恢复 {#checkpoint-和一键恢复}

实时作业开启 Checkpoint 后，异常失败、手动取消或 Savepoint 停止后，可在工具栏点 **恢复运行**，或在底部任务列表行、全局作业列表点 **恢复**，也可通过命令行执行：

```bash
# 按恢复模式恢复（auto 为默认，可选 checkpoint / savepoint）
stx sync job recover <job-id> --restore-mode auto --confirm

# 通过 Savepoint 安全停止运行中的作业
stx sync job cancel <job-id> --savepoint --confirm
```

### 恢复模式和版本边界

恢复接口（`POST /api/v1/sync/jobs/:id/recover`）和 `stx sync job recover` 支持 `restore_mode` / `--restore-mode` 参数，取值为 `auto`（默认）、`checkpoint`、`savepoint`（Web UI 恢复弹窗对应 **自动** / **Checkpoint** / **Savepoint**）：

| 引擎版本 / 执行模式 | 恢复和 Savepoint 停止行为 |
| :--- | :--- |
| **SeaTunnel 3.0.0 及以上** | `auto` 模式下：**Savepoint 已完成** 走 `savepoint` 恢复（复用原作业 ID）；**失败** 或 **已取消** 作业走 `checkpoint` 恢复（按最新保留的 Checkpoint 恢复并生成新作业 ID）。若来源作业由 Savepoint 恢复启动且尚未生成新周期 Checkpoint 就再次停止，自动模式会探测最近已完成的检查点并继续按 `savepoint` 恢复。支持手动指定 `checkpoint` 或 `savepoint`。 |
| **SeaTunnel 低于 3.0.0（如 2.3.13）或版本未知** | 沿用原有恢复方式（复用原作业 ID）；Web UI 仅使用自动恢复，不提供手动切换模式。 |
| **Kubernetes Application 模式** | 仅支持按 Checkpoint 恢复（生成新作业 ID）；显式传入 `restore_mode=savepoint` 返回 HTTP `400`。 |
| **`local` 执行模式** | 不支持 Savepoint 停止（请求返回 HTTP `400`，作业状态保持不变），也不支持从 Checkpoint / Savepoint 恢复。 |

:::note 取消作业后按 Checkpoint 恢复的前提
`checkpoint.retain-after-job-cancelled=true` 是 SeaTunnel 原有配置（非 STX 破坏性变更）。以普通方式（非 Savepoint）取消作业时，SeaTunnel 默认会清理最新 Checkpoint；如需在普通取消后从 Checkpoint 恢复，须在**停止作业前**于作业 `env` 配置中开启该选项，磁盘上才会保留可恢复目录。失败或 Savepoint 停止后，检查点目录默认保留；若目标目录不存在，恢复请求返回 HTTP `409` 并提示原因。
:::

### 作业列表批量操作

- **批量 Savepoint 停止**：全局作业列表勾选多个作业后，可在批量操作栏点击 **Savepoint 停止**。系统会自动跳过无权限、`local` 执行模式、非运行中以及未开启 Checkpoint（`checkpoint.interval > 0`）的批作业，并在确认弹窗预览可处理和跳过数量。
- **批量恢复**：批量点击 **恢复** 时，可在确认弹窗选择恢复模式并按 **Savepoint 已完成** / **失败** / **已取消** 筛选要处理的作业状态，实时预览各项跳过原因。

### 查看 Checkpoint 文件详情

STX 通过 `stx-java-proxy` 反序列化解析检查点文件，在底部切到 **Checkpoint** 页打开 **CK 文件详情**，可直接查看：

- MySQL CDC 等数据源的 **Binlog 位点**
- 读取进度相对事件时间的 **延迟**
- Sink 侧两阶段提交（2PC）状态
- 触发、完成和失败次数及单次耗时趋势

![CK 文件详情：Binlog 位点与延迟](/img/screenshots/14-checkpoint-detail.png)

流作业需等待 `checkpoint.interval` 后生成首个检查点；**BATCH** 模式默认不触发检查点（需配置 `checkpoint.interval > 0`）。

## 下一步

- 把已发布任务推送到生产编排：[DolphinScheduler 外部调度](./dolphin-scheduler)
- 物理机集群补充缺失连接器：[插件市场](../packages-plugins/plugin-marketplace)
- 用命令行校验和提交任务：[CLI 命令速查](../architecture/cli-reference)
