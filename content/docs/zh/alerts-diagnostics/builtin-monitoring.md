---
title: 内置监控和首页大盘
sidebar_label: 内置监控
description: 了解 STX 内置监控的数据来源、首页大盘、指标端点和常见排查方法。
---

STX 自带指标采集、存储、查询、趋势图和指标告警。它们都在 STX Server 内完成，不需要额外部署 Prometheus、Alertmanager 或 Grafana。

## 采集内容

| 来源 | 采集指标 | 采集方式 |
| :--- | :--- | :--- |
| **物理机 / 虚拟机引擎** | JVM 堆和非堆、GC、线程、CPU、FD、作业线程池、Hazelcast 分区和作业状态计数 | 每隔 `scrape_interval`（默认 `15s`）从节点的 HTTP 或 Hazelcast 指标端点采集 |
| **Kubernetes Session 引擎** | Session 集群节点引擎指标 | 根据访问方式直接抓取 Pod 指标端点，或通过 Master Service 抓取。Application 模板没有常驻 Pod |
| **STX 同步作业** | 读写条数和字节、提交条数、CDC 延迟、Checkpoint 耗时和失败次数、算子忙碌度、背压、表级读写量 | 作业状态对账时持续写入，结束时写入最终值 |

### 物理机 / 虚拟机的指标地址

在 SeaTunnel `2.3.9` 及以上版本中，如果 Master 或 Hybrid 可用 HTTP 和 Hazelcast 两个接口，首次采集顺序取决于 `seatunnel.engine.http.enable-http`。连接失败时，STX 会尝试可用的备用接口。后续采集优先使用上次成功的接口。

| 节点和配置 | 首次采集 | 默认路径 |
| :--- | :--- | :--- |
| Master、Hybrid，明确启用 HTTP | 先用节点 API 端口；节点未登记时取集群配置的 Master API 端口 | `/metrics` |
| Master、Hybrid，HTTP 开关未知 | 先用 Hazelcast 端口，默认 `5801` | `/hazelcast/rest/instance/metrics` |
| Master、Hybrid，明确关闭 HTTP、无可用 API 端口、版本低于 `2.3.9` 或无法识别 | 只用 Hazelcast 端口，默认 `5801` | `/hazelcast/rest/instance/metrics` |
| Worker，所有版本 | 只用 Hazelcast 端口，默认 `5802` | `/hazelcast/rest/instance/metrics` |

为匹配历史数据，大盘的 `instance` 标签始终使用节点 IP 和 Hazelcast 端口。例如某台 Hybrid 的 `instance` 是 `10.0.0.11:5801`，配置的 API 端口是 `28080`，实际抓取地址可以是 `http://10.0.0.11:28080/metrics`。排查时请使用自检命令里的地址。

即使使用 HTTP 采集，集群成员和引擎就绪检查仍通过 Hazelcast REST 访问 `/hazelcast/rest/cluster` 和 `/hazelcast/rest/maps/overview`。

节点或 Pod 不可达时，对应实例在可用性视图中显示为不可用，并参与 `node_offline`、`master_unavailable` 和 `worker_insufficient` 告警评估。

## 首页大盘和趋势图

Web UI 首页提供 **集群**、**作业**、**主机** 和 **平台** 等页签。集群和作业页面的趋势图以及诊断报告中的指标快照都使用同一份内置监控数据。

在 **集群** 页签找到 **节点可用性**。下图展示全部集群，绿色表示采集成功，红色表示采集失败或节点离线。

![全部集群的节点可用性和引擎指标](/img/screenshots/41-dashboard-cluster.png)

节点较多时，可选中一个集群缩小范围。节点有采集记录时，点 **最近采集** 查看实际地址和上次成功时间。若切换过接口，详情会显示切换原因。点 **采集失败** 可查看各接口的地址和失败原因。

**集群** 页签查看节点可用性、JVM 堆内存、GC 和进程 CPU。**作业** 页签汇总实时吞吐和累计数据量。作业列表可 **删除** 已结束的作业实例，停不下来的作业可 **强制停止**。作业实例清理可以按保留天数、状态和每个任务的保留条数自动清理已结束实例。

![主机大盘：CPU、内存、负载与磁盘](/img/screenshots/43-dashboard-hosts.png)

**主机** 页签查看被纳管物理机 / 虚拟机的 CPU、内存、负载、网络和磁盘。Kubernetes 主机通过 Kubernetes API 管理，不安装 `stx-agent`，卡片展示 API 连接状态，不展示宿主机系统指标。

## 配置

在 `config.yaml` 的 `observability` 段调整参数。完整默认值见 `config.example.yaml`。

```yaml
observability:
  enabled: true
  storage:
    dir: "data/tsdb"
    retention: ""
    # max_size: 32212254720
  scrape_interval: "15s"
  eval_interval: "15s"
  query_timeout: "8s"
  max_samples: 10000000
  sample_limit: 50000
  seatunnel_metrics:
    path: "/hazelcast/rest/instance/metrics"
    probe_timeout_seconds: 2
```

保留上面的 `seatunnel_metrics.path` 默认值时，STX 会为使用 HTTP 的物理机 / 虚拟机节点自动选择 `/metrics`。如果配置了其他路径，STX 会保留自定义路径。自检命令会省略查询参数和片段。

修改后重启 STX Server 生效。Docker Compose 部署时，数据默认位于挂载目录下的 `data/stx/tsdb`，实际位置取决于卷映射。

## 容量和保留策略 {#容量和保留策略}

- **保留时长**：默认不按时间清理。设置 `storage.retention`，例如 `31d`，后自动清理过期数据。
- **存储上限**：未设置 `storage.max_size` 时，取 `30 GiB` 和所在磁盘容量 `20%` 中较小值。超出后优先清理最旧数据块。设为 `0` 可取消上限。
- **采集间隔**：`scrape_interval` 越短，数据时间间隔越细，磁盘占用和查询负载也会增加。

## 常见问题

### `metrics_endpoint_down`

`up == 0` 表示抓取失败。如果进程仍在运行，请在指标采集端所在的主机或容器中执行告警里的自检命令，预期返回 HTTP 200。若连接超时或被拒绝，检查监听端口、防火墙和安全组。

以下命令还会检查 `node_state`。按告警中的实际地址选择命令，替换 IP、端口和路径。HTTP 端口 `28080` 仅为示例。

```bash
curl -fsS --max-time 5 'http://10.0.0.11:28080/metrics' | grep node_state
curl -fsS --max-time 5 'http://10.0.0.12:5802/hazelcast/rest/instance/metrics' | grep node_state
curl -fsS --max-time 5 'http://10.0.0.13:5801/hazelcast/rest/instance/metrics' | grep node_state
```

- 使用 **HTTP `/metrics`** 时，核对 `seatunnel.yaml` 中的 `seatunnel.engine.http.enable-http` 和 `seatunnel.engine.http.port`。确认进程监听的端口与登记的 API 端口一致。若端口重启后变化，检查 `enable-dynamic-port`。
- 使用 **Hazelcast REST** 时，逐个检查节点，包括 Worker。优先查看 `-Dhazelcast.config` 指向的文件。未指定时，Master、Worker 和 Hybrid 分别使用 `hazelcast-master.yaml`、`hazelcast-worker.yaml` 和 `hazelcast.yaml`。确认 `hazelcast.network.rest-api.enabled` 和同一段下的 `endpoint-groups.CLUSTER_WRITE.enabled`、`endpoint-groups.DATA.enabled` 均为 `true`。分别检查 `5801` 和 `5802` 或实际端口。

各角色配置片段见[纳管已有进程](../host-cluster/clusters/standalone#纳管已有进程)。

### `engine_not_ready`

内置监控在抓取成功（`up == 1`）、收到 `jvm_threads_current` 却缺少 `node_state` 时报告此原因。若 `node_state` 存在且值为 `0`，对应的是 `node_state_down`。

按实际抓取地址选择一条命令，同时检查 JVM 和引擎指标。

```bash
curl -fsS --max-time 5 'http://10.0.0.11:28080/metrics' \
  | grep -E '^(node_state|jvm_threads_current)(\{| )'
curl -fsS --max-time 5 'http://10.0.0.12:5802/hazelcast/rest/instance/metrics' \
  | grep -E '^(node_state|jvm_threads_current)(\{| )'
```

确认输出中有 `jvm_threads_current` 但没有 `node_state` 后，检查 `seatunnel.yaml` 中的配置。

```yaml
seatunnel:
  engine:
    telemetry:
      metric:
        enabled: true
```

若已启用指标，检查 SeaTunnel 启动日志，确认引擎是否仍在初始化。修改配置后需手动滚动重启，再检查 `node_state` 是否恢复。

### 其他现象

| 现象 | 检查方向 |
| :--- | :--- |
| 趋势图显示监控数据暂不可用 | 检查数据目录权限、磁盘空间、查询超时，以及 `logs/backend.log` 中的 `[Observability]` 日志 |
| 某个节点图表为空 | 确认节点在线、指标端口可达、REST 开关已打开，并确认 `seatunnel_metrics.path` 正确 |
| 作业趋势没有数据 | 运行中的作业持续写入。已结束作业可以在作业详情查看完整历史 |

STX Server 停止后，内置监控无法继续告警。需要检测 STX Server 存活时，可以从外部定期探测 `http://<STX_IP>:17800/api/v1/health`。

## 下一步

- 配置集群和作业告警规则：[告警中心](./alert-center)
- 排查集群异常和错误聚合：[错误中心](./error-center)
- 通过命令行查询监控和 JVM 趋势：[CLI 命令速查](../architecture/cli-reference#告警和监控)
