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

### DAG 和流转视图

![订单同步 DAG：从 orders 读入并写到 orders_copy](/img/screenshots/08-dag.png)

作业详情提供 **流转视图** 和引擎事件轨。SeaTunnel 2.3.12 及以上的集群模式作业开启事件通道后，可按算子查看多表数据流转、DDL 变更事件和算子详情：

![多表实时数据流转视图与粒子流](/img/screenshots/63-flow-live-cdc.gif)

![流转视图联动引擎事件轨与算子详情抽屉](/img/screenshots/64-flow-ddl-drawer.gif)

### 测试连接

![测试连接结果：PostgreSQL 来源和目标均通过](/img/screenshots/47-workbench-test.png)

### 预览数据

点击 **预览**，确认 **返回行数**（默认 **100**）和超时（默认 **10 分钟**），点 **开始预览** 后在底部 **预览** 页签查看样本数据。

:::note
Kubernetes Application 模板无常驻执行节点，暂不支持在线数据预览；如需预览样本行，请切换到物理机或 Kubernetes Session 集群。
:::

![预览页签显示从 PostgreSQL 读取的订单数据](/img/screenshots/48-workbench-preview.png)

## 保存和发布

| 动作 | 作用 |
| :--- | :--- |
| **保存** | 只更新草稿，不生成版本。编辑已有任务稍停后会自动保存草稿。 |
| **发布** | 确认后冻结为不可变正式版本，供版本回滚、内置定时、DolphinScheduler 推送和 CLI 提交使用。 |

工作台点 **运行** 使用当前草稿；CLI 提交和定时调度只运行已发布版本。工具栏 **恢复运行** 使用当前草稿从最近一条可恢复的历史作业恢复（任务须至少发布过一次）；从历史实例行点 **恢复** 优先沿用该实例原配置。生产集群上的提交、定时调度、重跑和推送只执行已发布内容，存在未发布修改时须先发布再运行。

## 变量管理

在配置中用双花括号引用变量，例如 `{{mysql_password}}`、`{{system.biz.date}}`：

| 类型 | 用途 |
| :--- | :--- |
| **内置时间变量** | 平台提供的日期和时间表达式（如业务日），悬停可预览解析值 |
| **自定义变量** | 任务级普通文本，用于抽离库名、路径等参数 |
| **保密变量** | 保存后脱敏打星，不回显明文 |
| **共享变量** | 跨任务复用的平台级变量，支持按环境分别维护 |

右侧变量面板列出脚本里的占位符。自定义变量名不要和内置时间变量重名。

新建共享变量时必须选择 `dev`、`test` 或 `prod`。运行和预览都按目标集群的环境取值。例如，`orders-test` 集群属于 `test`，就要为 `{{mysql_password}}` 配置 `test` 值，不能用 `dev` 值代替。只有管理员能维护 `prod` 值。

## 任务包迁移

工作台任务树支持导出 JSON 任务包，便于跨环境迁移任务和目录结构：

- **导出**：选择单项、多项、目录或全部可见任务。默认包含已保存的配置、目录结构和变量声明，不含告警规则、历史版本和定时开关。可选带上任务所引用的非保密共享变量在 `dev`、`test`、`prod` 中的值。密钥不会导出；脚本中的敏感字段会脱敏并提示。
- **上限**：单包最大 32 MiB、1,000 个任务或目录、1,000 个变量声明、64 层目录深度。
- **导入**：点 **导入任务**，上传 JSON 文件，选择 **目标目录** 和同名任务的处理方式（**跳过** / **改名** / **覆盖**）。默认不绑定目标集群。导入后任务为草稿，调度不会自动开启。
- **补齐变量**：可从包中补齐缺少的非保密共享变量值，不会覆盖已有值。要在预检时补填共享密钥，先选择 **目标集群**。只有管理员能补填生产环境的共享密钥。

![导入任务弹窗：预检摘要、生产覆盖提醒、脱敏警示与缺失密钥就地补填](/img/screenshots/65-task-bundle-import.png)

命令行操作见 [CLI 命令速查](../architecture/cli-reference#任务包和共享变量)。

## 定时（轻量周期触发）

工作台内置简易 cron **定时**，修改后需点 **保存** 生效。开启前任务须至少有一个**已发布版本**，触发时只跑最新已发布版本。复杂依赖、多任务编排和统一通知请接入 [DolphinScheduler 外部调度](./dolphin-scheduler)。

## 查找作业和历次运行

在 **作业列表** 输入源表名（如 `srch_orders`）或完整表名（如 `stx_search_e2e.srch_orders`）。即使任务用正则表达式选表，也能按解析出的真实表名查找作业。

打开作业详情，在 **流程图** 中点源节点。计划范围表示按选表规则解析出的表；检查点记录的是该次运行在指定管道上的分配或位点。分配给读取器不代表已写入目标表。

若检查点没有保存字段，界面会标明展示的是当前计划的表结构。

同一集群内的外部作业复用引擎作业 ID 时，列表默认显示最新一轮。打开详情，点顶部显示作业编号和开始时间的下拉框，按时间切换历次运行。在 **事件** 页签可以查看所选轮次的记录。

图中当前选中的是已取消的 `#48`。选 `#47` 可查看上一次完成 Savepoint 的事件。

![外部作业历次运行：当前为 #48，可切换到 #47](/img/screenshots/66-external-job-runs.png)

若状态为 **轮次待确认**，STX 正在核实引擎记录的创建时间。确认前不能停止或删除该作业。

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

打开工作台底部的 **Checkpoint**，在历史记录中找到已完成的检查点，点 **查看详情**。在 **CK 文件详情** 中展开 **源对象与结构**，搜索表名并展开一行，可查看检查点中保存的字段和主键。

![检查点 1979：管道 1 的源表字段、主键和 Binlog 位点](/img/screenshots/14-checkpoint-detail.png)

图中管道 1 的检查点 1979 记录了 8 个源对象。搜索 `srch_orders` 后可看到 7 列和主键 `id`。下方显示 MySQL CDC 的 Binlog 位点和延迟。文件详情还可查看写入端的两阶段提交状态；触发次数、失败次数和耗时趋势在 **Checkpoint** 页签查看。

流作业需等待 `checkpoint.interval` 后生成首个检查点；**BATCH** 模式默认不触发检查点（需配置 `checkpoint.interval > 0`）。

## 下一步

- 把已发布任务推送到生产编排：[DolphinScheduler 外部调度](./dolphin-scheduler)
- 物理机集群补充缺失连接器：[插件市场](../packages-plugins/plugin-marketplace)
- 用命令行校验和提交任务：[CLI 命令速查](../architecture/cli-reference)
