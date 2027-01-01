---
title: CLI 命令速查
sidebar_label: CLI 命令速查
description: 按场景整理的 STX CLI 常用命令速查，涵盖集群作业、监控告警、巡检诊断和 Kubernetes 管理。
---

常用命令按场景列在下方。查询可直接执行，写入操作须传 `--confirm`。用 `stx capability list` 查看可用操作，用 `stx <子命令> --help` 查看参数。

## 最小上手路径

```bash
# 1. 验证 STX HTTP API 可达
curl -sS http://10.0.0.10:17800/api/v1/health

# 2. 登录
stx login --server http://10.0.0.10:17800 --username admin

# 3. 只读查看
stx whoami
stx host list --output table
stx cluster list --output table

# 4. 写入操作（必须带 --confirm）
stx cluster create --name demo --deployment-mode hybrid --version 2.3.13 --confirm
```

## 集群和作业常用查询

```bash
# 集群健康、节点和状态
stx cluster health list --output table
stx cluster get 6
stx cluster node list 6 --output table
stx cluster status get 6
stx cluster node logs 6 1 --lines 100 --mode tail

# 作业查询、日志、实时诊断和启停恢复
stx sync job list --status FAILED --sort started_at --order desc --output table
stx sync job logs 1842 --lines 40
stx sync job realtime 1842 --window_ms 180000
stx sync job checkpoint 1842
stx sync job list --source-table srch_orders
stx sync job source-metadata 6 --pipeline-id 1 --checkpoint-id 1979 --source-index 0
stx sync job cancel 1842 --savepoint --confirm
stx sync job recover 1842 --restore-mode auto --confirm

# 任务发布前校验（只读）
stx sync task validate <task-id>
stx sync task test-connections <task-id>
stx sync task preview-savemode <task-id>

# 仪表盘集群和节点 JVM / GC 趋势
stx dashboard home clusters --cluster_id 6 --range 1h
stx dashboard home cluster-detail --cluster_id 6 --group jvm --range 6h
stx dashboard home hosts --range 6h
```

### 按源表查作业

`--source-table` 只查源表。`--keyword` 可按源表名、目标表名、任务名或作业名模糊搜索，也可按完整的引擎作业 ID 或平台作业 ID 精确查找。

即使配置中用正则表达式选表，也可以搜索解析出的表名。源节点的计划范围表示选表规则匹配的表，不代表已写入目标端。

**查检查点记录**：`stx sync job source-metadata` 读取已完成检查点中的源对象和字段。示例中的 `6` 是 STX 作业 ID，`--source-index 0` 表示第一个源。指定 `--checkpoint-id` 时必须同时传 `--pipeline-id`。本地和 Kubernetes 执行模式不支持这项运行时读取。

对应的 `GET /api/v1/sync/jobs/:id/source-metadata` 使用下划线参数，例如 `?pipeline_id=1&checkpoint_id=1979&source_index=0`。

### 作业排序和恢复

- **作业列表排序**：`stx sync job list --sort`（及 `GET /api/v1/sync/jobs?sort=`）仅接受 `attention`、`started_at`、`created_at`、`finished_at`、`duration`、`read_total`、`write_total`、`read_rate`、`write_rate`（`rate` 等同 `write_rate`）。
- **停止和恢复边界**：`stx sync job cancel --savepoint` 不支持 `local` 执行模式（返回 HTTP `400` 且作业状态不变）。`stx sync job recover --restore-mode` 支持 `auto`（默认）、`checkpoint`、`savepoint`；SeaTunnel 3.0.0+ 失败或已取消作业默认按最新保留的 Checkpoint 恢复并生成新作业 ID，Kubernetes Application 模式显式传 `savepoint` 会返回 HTTP `400`。

## 提交和等待作业 {#提交和等待作业}

每个集群默认每秒允许提交 30 次，突发上限 60 次。超限时 CLI 自动等待并重试，最多重试 8 次。直接调用 API 收到 HTTP 429 时，按响应头 `Retry-After` 指定的秒数等待后再试。

`stx sync task submit 12 --wait --confirm` 会提交已发布任务 12 并等待终态。等待时若触发中断（`Ctrl+C`、`SIGTERM`）或外部调度器强杀进程树，CLI 的独立守护进程会负责向 STX Server 请求取消作业（无需调度器 API 或 Token）：默认**批作业自动取消**、**流作业保持运行**，覆盖「提交已送达但尚未收到回包」和「运行等待中」两个阶段。同一 `--external-ref` 被新提交接管后，旧实例的延迟取消请求会被自动忽略，不会误停新接管作业。

| 参数 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `--close-job` | 批作业 `true`、流作业 `false` | 控制中断、被调度器停止或显式 `--timeout` 到期时是否取消引擎作业。传 `--close-job=false` 让批作业继续运行；传 `--close-job=true` 让流作业也请求取消（可用 `stx sync job get <作业编号>` 核实终态） |
| `--timeout <时长>` | 不设上限 | 显式设置等待上限（如 `6h`）；到期退出码 `8`，仅在 `--close-job=true` 时请求取消 |
| `--unreachable-timeout <时长>` | `15m` | `--wait` 期间 STX Server 短暂不可达、重启升级或返回 `408`/`429`/`5xx` 瞬态错误时的最长退避重连窗口；超时退出（退出码 `7`）但**不取消**运行中的引擎作业 |
| `--observation-timeout <时长>` | `0` | 引擎状态观测持续滞后（`stale`）时的退出上限；默认 `0` 表示滞后满 3 分钟仅告警并继续等待；显式设为正值超时退出（退出码 `8`）时同样**不取消**引擎作业 |
| `--log-mode` | `stream` | 等待期间的日志模式，支持 `stream`、`on-failure`、`summary`（`--no-follow-logs` 为 `summary` 别名），适用于 `submit`、`preview` 和 `recover` 的 `--wait` |

若在容器内运行调度器 Worker，容器镜像需具备 `pstree`（通常位于 `psmisc` 包）以便正常终止任务进程树。升级 STX 时建议先升级 STX Server，再升级 Worker 上的 `stx` CLI。

## 任务包和共享变量 {#任务包和共享变量}

`--ids` 和 `--all` 二选一。加 `--include-variable-values` 可带上所选任务引用的非保密共享变量在 `dev`、`test`、`prod` 中的值，不会导出密钥。导入时 `--import-variable-values` 只补缺少的值，不覆盖已有值。

默认不绑定目标集群。若要绑定，在预检和导入时都加 `--cluster 2`。同名任务可选 `skip`、`rename` 或 `overwrite`，导入后为草稿。在 [Web UI](../workbench/overview#任务包迁移) 补填共享密钥前必须选择目标集群，生产环境的共享密钥只能由管理员补填。

```bash
stx sync bundle export --ids 4,8 --include-variable-values -o tasks.json
stx sync bundle preflight -f tasks.json --conflict rename --import-variable-values --json
stx sync bundle import -f tasks.json --conflict rename --import-variable-values --confirm --json
```

新建共享变量必须用 `--env` 指定 `dev`、`test` 或 `prod`，`--type` 可选 `string` 或 `secret`。任务只使用目标集群所属环境的值。只有管理员能写入 `prod` 值。

```bash
stx sync variable list --env dev
stx sync variable create --key DEFAULT_BATCH --value 1000 --env dev --type string --confirm
stx sync variable update 1 --value 2000 --env dev --confirm
stx sync variable replace --request-file values.json --confirm
```

## 测试连接和推送到 DolphinScheduler

保存前用 `DOLPHIN_TOKEN` 中的 Open API Token 测试连接。测试不会保存设置。已有连接可直接传连接编号。

```bash
stx sync scheduler connection test \
  --base-url http://10.0.0.30:12345/dolphinscheduler --token "$DOLPHIN_TOKEN"
stx sync scheduler connection test --connection-id 1
stx sync scheduler connection tenants 1
```

首次绑定时，预演和推送都要传 `--connection-id`，并用 `--new-workflow` 新建工作流，或用 `--workflow` 指定已有工作流的编号。连接没有默认项目时，两条命令都要带 `--project-code`。预演也要传 `--confirm`，但 `--dry-run` 不会写入工作流。

以下示例使用已保存的连接 1 和项目 1001，为已发布任务 12 新建工作流。复用工作流 2002 时，将两条命令中的 `--new-workflow --workflow-name stx-orders` 都替换为 `--workflow 2002`。更多示例见 [DolphinScheduler 外部调度](../workbench/dolphin-scheduler#命令行操作)。

```bash
stx sync task dolphin push 12 --connection-id 1 --project-code 1001 \
  --new-workflow --workflow-name stx-orders --dry-run --confirm
```

核对预演结果后再推送：

```bash
stx sync task dolphin push 12 --connection-id 1 --project-code 1001 \
  --new-workflow --workflow-name stx-orders --confirm
```

## 告警和监控

`stx monitoring platform` 和 `GET /api/v1/monitoring/platform` 默认返回近 1 小时的平台监控数据。用 `--range 6h`（API：`?range=6h`）查看近 6 小时，或用 `--start` 和 `--end` 指定时段。API 对应参数为 `start`、`end`。指定 `start` 后忽略 `range`，省略 `end` 则查到当前时间。

```bash
stx monitoring platform
stx monitoring platform --range 6h
stx monitoring platform --start 2026-12-30T08:00:00Z --end 2026-12-30T09:00:00Z
```

```bash
# 监控概览
stx monitoring overview get
stx monitoring cluster overview get 6

# 告警实例（查看、确认、静默、关闭）
stx monitoring alert-instance list --output table
stx monitoring alert-instance ack <id> --note checked --confirm
stx monitoring alert-instance silence <id> --duration-minutes 30 --confirm
stx monitoring alert-instance close <id> --note resolved --confirm

# 检测规则目录
stx monitoring alert-rule catalog

# 通知渠道和路由
stx monitoring notification-channel list
stx monitoring notification-route list
```

通知路由支持按告警类别（`source_type`：`platform_health` / `metric` / `job`）匹配渠道；通道和路由的新增、修改操作按 `--help` 提示传入请求文件并加 `--confirm`。

## 诊断、巡检和调试

```bash
# 查看可采集的诊断资源和历史巡检报告
stx diagnostics resource list --output table
stx diagnostics inspection list --cluster_id 6 --page_size 20 --output table
stx diagnostics inspection get <id>

# 立即发起巡检或采集诊断资源（写操作，需确认）
stx diagnostics inspection run --cluster-id 6 --confirm
stx diagnostics resource run thread_dump --cluster-id 6 --node-id 6 --confirm

# 自动巡检策略（示例：告警触发时按规则键匹配）
stx diagnostics auto-policy create --cluster-id <id> --name <name> --condition ALERT_FIRING --alert-rule-key <rule_key> --confirm
stx diagnostics auto-policy update <id> --alert-rule-key <rule_key> --confirm

# 进程剖析（管理员可用，默认关闭，需在服务端配置中开启）
stx debug pprof <name>
```

`stx debug pprof` 支持的 profile 类型和参数见 `stx debug pprof --help`。

## 离线资产和系统升级

CLI 默认请求超时为 `30s`，经 HTTP 上传较大离线包或驱动 JAR 时建议通过环境变量调大 `STX_TIMEOUT`：

```bash
# 导出和下载 SeaTunnel 离线资产包
stx package offline-bundle list
stx package offline-bundle create 2.3.13 --include-plugins --confirm
stx package offline-bundle download <bundle-id> --file ./stx-seatunnel-offline-2.3.13.tar.gz

# 导入离线资产包（HTTP 上传，或直接导入已放到服务端 offline-bundles 目录的文件）
STX_TIMEOUT=10m stx package offline-bundle import ./stx-seatunnel-offline-2.3.13.tar.gz --confirm
stx package offline-bundle import --local stx-seatunnel-offline-2.3.13.tar.gz --confirm

# 上传单个 SeaTunnel 安装包、源码包或自定义插件驱动
STX_TIMEOUT=10m stx package upload ./apache-seatunnel-2.3.13-bin.tar.gz --version 2.3.13 --confirm
STX_TIMEOUT=10m stx package source upload 2.3.13 ./apache-seatunnel-2.3.13-src.tar.gz --confirm
STX_TIMEOUT=5m stx plugin dependency upload jdbc ./mysql-connector-j-8.0.33.jar --seatunnel-version 2.3.13 --confirm

# STX 系统自升级：查看状态、导入或扫描服务端暂存目录预置、演练并执行
stx self-upgrade status
STX_TIMEOUT=10m stx self-upgrade import ./stx-upgrade-v1.8.0-linux-amd64.tar.gz --confirm
stx self-upgrade stage scan --file stx-upgrade-v1.8.0-linux-amd64.tar.gz --confirm
stx self-upgrade execute --mode dry_run --confirm
stx self-upgrade execute --mode apply --confirm

# 同步落后节点 stx-agent，或同版本下刷新伴生 JAR（stx-java-proxy / stx-preview-sink）
stx self-upgrade rollout-agents --confirm
stx self-upgrade rollout-agents --sync-jars --confirm
```

如果当前运行的早期版本尚要求在导入前完成版本检查，请先执行 `stx self-upgrade check --force-latest v1.8.0` 再运行 `import`。

## Kubernetes 管理

### 1. 解析 kubeconfig 和预检凭据

```bash
stx host inspect-kubeconfig --kubeconfig @~/.kube/config
stx host test-k8s --request-file k8s-draft.json
```

### 2. 登记主机、配置外置探针地址和扫描命名空间

```bash
# 集群内一键登记 local 主机
stx host k8s local
stx host k8s local register --confirm

# 配置集群外物理机 / 虚拟机 stx-agent 接入地址，并同步落后探针
stx host agent-endpoint get
stx host agent-endpoint set --external-url https://stx.example.com --grpc-addr 10.0.0.30:30890 --confirm
stx self-upgrade rollout-agents --confirm

# 登记外部 K8s 主机并扫描命名空间对象
# --kind 支持 secrets | all_secrets | serviceaccounts | pvcs | configmaps | sa_pull_secrets
stx host create --request-file k8s-host.json --confirm
stx host test-connection <host-id>
stx host k8s-namespaces <host-id>
stx host k8s-namespace-objects <host-id> seatunnel --kind configmaps
stx host k8s-namespace-objects <host-id> seatunnel --kind sa_pull_secrets --sa default
stx host k8s-discover <host-id> --k8s-namespace seatunnel
```

### 3. 镜像仓库（写操作仅管理员可用）

```bash
stx package registry list
stx package registry probe --host harbor.example.com --username robot --password-stdin
stx package registry create --host harbor.example.com --default-repo bigdata/seatunnel --username robot --password-stdin --confirm
stx package registry test <registry-id>
stx package registry tags <registry-id> --repo bigdata/seatunnel
```

### 4. Kubernetes Session 集群

```bash
# --component 支持 master | worker | hybrid
stx cluster k8s-precheck --host-id <host-id> --namespace seatunnel
stx cluster kubernetes-create --request-file k8s-cluster.json --confirm
stx cluster k8s-pods <cluster-id>
stx cluster k8s-pod-logs <cluster-id> <pod-name> --tail-lines 200 --mode tail   # tail（默认）| head
stx cluster k8s-pod-logs-download <cluster-id> <pod-name> --file ./pod.log
stx cluster k8s-scale <cluster-id> --component worker --replicas 3 --confirm
stx cluster k8s-rollout-restart <cluster-id> --component worker --confirm
stx cluster k8s-upgrade-image <cluster-id> --image apache/seatunnel:3.1.1 --target-version 3.1.1 --confirm
stx cluster k8s-configmap <cluster-id>
stx cluster k8s-configmap-update <cluster-id> seatunnel.yaml --content-file seatunnel.yaml --restart --confirm
stx cluster k8s-java-proxy-retry <cluster-id> --confirm
```

### 5. Kubernetes Application 模板和临时实例清理

```bash
# --scope 可选：managed（默认）| persistent | session | app_templates | app_instances | all
stx cluster list --scope app_templates
stx cluster k8s-app-precheck --host-id <host-id> --k8s-namespace seatunnel --service-account seatunnel-application
stx cluster k8s-app-template-create --request-file app-template.json --confirm
stx cluster k8s-app-template-update <template-id> --worker-count 2 --confirm
stx cluster k8s-config-defaults <template-id>
stx cluster k8s-app-config-reset <template-id> --file-name hazelcast-worker.yaml --confirm
stx cluster k8s-applications <template-id>

# 提交、查看日志和调度事件
stx sync task submit <task-id> --application-overrides-file overrides.json --confirm
stx sync job logs <job-id> --offset 0 --limit-bytes 65536
stx sync job logs-download <job-id> --role master --file ./job-master.log
stx sync job k8s-events <job-id>

# 清理已结束的临时 Application 实例
stx cluster k8s-ephemeral-cleanup --confirm
stx cluster k8s-ephemeral-cleanup --parent-cluster-id <template-id> --older-than-hours 24 --confirm
stx cluster k8s-ephemeral-cleanup --all --delete-k8s-jobs --confirm
```

Kubernetes 主机权限、Session 和 Application 概念见 [Kubernetes 主机](../host-cluster/hosts/kubernetes)、[Kubernetes Session](../host-cluster/clusters/k8s-session) 和 [Kubernetes Application](../host-cluster/clusters/k8s-application)。

## 审计日志查询

```bash
stx audit list --client_type cli --size 50 --output table
stx audit get <audit-id>
stx audit command list --request_id <request_id> --output table
```

## 下一步

- 了解登录命名空间和风险分级：[STX CLI](./cli)
- 配合 AI Agent 使用：[AI Agent 和 Skill](./ai-agent-skill)
- 了解整体架构和默认端口：[系统架构](./overview)
