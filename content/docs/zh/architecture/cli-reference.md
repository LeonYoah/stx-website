---
title: CLI 命令速查
sidebar_label: CLI 命令速查
description: 按场景整理的 STX CLI 常用命令速查，涵盖集群作业、监控告警、巡检诊断和 Kubernetes 管理。
---

本页汇总 `stx` 的常用业务命令。只读查询和预检为 R0，直接执行；写操作均需显式传入 `--confirm`。命令随版本演进，当前环境支持的完整子命令和参数以 `stx capability list` 和 `stx <子命令> --help` 为准。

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

- **作业列表排序**：`stx sync job list --sort`（及 `GET /api/v1/sync/jobs?sort=`）仅接受 `attention`、`started_at`、`created_at`、`finished_at`、`duration`、`read_total`、`write_total`、`read_rate`、`write_rate`（`rate` 等同 `write_rate`）。`sort=cdc_delay` 已移除，传入时返回 HTTP `400`（`unsupported sort`）。
- **停止和恢复边界**：`stx sync job cancel --savepoint` 不支持 `local` 执行模式（返回 HTTP `400` 且作业状态不变）。`stx sync job recover --restore-mode` 支持 `auto`（默认）、`checkpoint`、`savepoint`；SeaTunnel 3.0.0+ 失败或已取消作业默认按最新保留的 Checkpoint 恢复并生成新作业 ID，Kubernetes Application 模式显式传 `savepoint` 会返回 HTTP `400`。
- **生产发布保护和等待接口（`main` 分支，v1.8.0 之后）**：
  - 生产集群提交、定时调度、重跑或推送未发布任务返回 HTTP `409` 和 `PRODUCTION_PUBLISH_REQUIRED`。
  - `GET /api/v1/sync/jobs/:id/wait` 支持长轮询（参数 `timeout` 默认 25 秒、上限 30 秒，以及 `since_status`、`since_updated_at`）；`GET /api/v1/sync/jobs/:id?watch=0` 可在不把作业标为页面 watched 的前提下查询状态，并支持 `ETag` / `304 Not Modified`。
  - `submit --wait` 和 `recover --wait` 新增 `--log-mode=stream|on-failure|summary`（默认 `stream`，`--no-follow-logs` 为 `summary` 别名）。
  - 提交限流返回 HTTP `429`、`Retry-After` 和 `SYNC_SUBMIT_RATE_LIMITED`，服务端配置项为 `sync.submit_rate_limit_per_cluster`（默认 30）和 `sync.submit_burst_per_cluster`（默认 60）。

## 任务包迁移和共享变量 {#任务包迁移和共享变量}

以下子命令和参数为 `main` 分支（v1.8.0 之后）新增能力：

```bash
# 导出 JSON v1 任务包（--ids 和 --all 二选一；不含共享变量值）
stx sync bundle export --ids 4,8 -o tasks.json
stx sync bundle export --all -o all-tasks.json

# 预检和导入（--conflict 支持 skip、rename、overwrite；导入默认写入草稿）
stx sync bundle preflight -f tasks.json --cluster 2 --conflict rename --json
stx sync bundle import -f tasks.json --cluster 2 --conflict rename --confirm --json

# 按环境管理共享变量（--env 支持 dev、test、prod，空串代表通用默认值）
stx sync variable list --env prod
stx sync variable create --key DEFAULT_BATCH --value 1000 --env prod --type string --confirm
stx sync variable update 1 --value 2000 --env dev --confirm
stx sync variable replace --request-file values.json --confirm

# DolphinScheduler 租户查询和推送（已绑定更新锁定原连接和项目）
stx sync scheduler connection tenants 1
stx sync task dolphin push 12 --new-workflow --workflow-name stx-orders \
  --tenant-code default --schedule-cron '0 2 * * *' \
  --schedule-timezone Asia/Shanghai --schedule-online=true --confirm
```

- **任务包接口和上限**：对应 `POST /api/v1/sync/bundles/export`、`preflight`、`import`；单包上限 8 MiB、1,000 个任务或目录、1,000 个变量声明、64 层目录深度。
- **共享变量权限**：通用默认值和 `prod` 生产变量的写操作仅限管理员执行，未授权返回 HTTP `403` 和 `SYNC_GLOBAL_VARIABLE_PERMISSION_DENIED`。`sync variable create --type` 取值为 `string` 或 `secret`。

## 告警和监控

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
