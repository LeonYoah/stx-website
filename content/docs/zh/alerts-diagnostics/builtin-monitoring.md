---
title: 内置监控和首页大盘
sidebar_label: 内置监控
description: 了解 STX 内置监控的数据来源、首页大盘、指标端点和常见排查方法。
---

STX 自带指标采集、存储、查询、趋势图和指标告警。它们都在 STX Server 内完成，不需要额外部署 Prometheus、Alertmanager 或 Grafana。

## 采集内容

| 来源 | 采集指标 | 采集方式 |
| :--- | :--- | :--- |
| **物理机 / 虚拟机引擎** | JVM 堆和非堆、GC、线程、CPU、FD、作业线程池、Hazelcast 分区和作业状态计数 | 按 `scrape_interval`（默认 `15s`）抓取 `seatunnel_metrics.path`（默认 `/hazelcast/rest/instance/metrics`） |
| **Kubernetes Session 引擎** | Session 集群节点引擎指标 | 根据访问方式直接抓取 Pod 指标端点，或通过 Master Service 抓取。Application 模板没有常驻 Pod |
| **STX 同步作业** | 读写条数和字节、提交条数、CDC 延迟、Checkpoint 耗时和失败次数、算子忙碌度、背压、表级读写量 | 作业状态对账时持续写入，结束时写入最终值 |

物理机 / 虚拟机节点的指标目标使用节点 IP 和 Hazelcast 端口生成。Master 和 Hybrid 默认使用 `5801`，Worker 默认使用 `5802`。STX Server 必须能访问每个节点的指标端点。

节点或 Pod 不可达时，对应实例在可用性视图中显示为不可用，并参与 `node_offline`、`master_unavailable` 和 `worker_insufficient` 告警评估。

## 首页大盘和趋势图

Web UI 首页提供 **集群**、**作业**、**主机** 三个大盘。集群和作业页面的趋势图以及诊断报告中的指标快照都使用同一份内置监控数据。

![集群大盘：节点可用性与引擎指标](/img/screenshots/41-dashboard-cluster.png)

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

修改后重启 STX Server 生效。Docker Compose 部署时，数据默认位于挂载目录下的 `data/stx/tsdb`，实际位置取决于卷映射。

## 容量和保留策略 {#容量和保留策略}

- **保留时长**：默认不按时间清理。设置 `storage.retention`，例如 `31d`，后自动清理过期数据。
- **存储上限**：未设置 `storage.max_size` 时，取 `30 GiB` 和所在磁盘容量 `20%` 中较小值。超出后优先清理最旧数据块。设为 `0` 可取消上限。
- **采集间隔**：`scrape_interval` 越短，数据时间间隔越细，磁盘占用和查询负载也会增加。

## 常见问题

### `metrics_endpoint_down`

这个原因表示指标抓取目标返回 `up == 0`。如果进程仍在运行，先在每个节点分别检查以下内容。

![metrics_endpoint_down 排查区域中的 Worker 命令和 Hazelcast 配置](/img/screenshots/monitoring-endpoint-down-zh.png)

1. 检查进程实际使用的 Hazelcast 文件。进程参数存在 `-Dhazelcast.config=...` 时，以它为准。没有这个参数时，Master 使用 `hazelcast-master.yaml`，Worker 使用 `hazelcast-worker.yaml`，Hybrid 使用 `hazelcast.yaml`。
2. 确认文件中的 `hazelcast.network.rest-api.enabled`、`endpoint-groups.CLUSTER_WRITE.enabled` 和 `endpoint-groups.DATA.enabled` 都是 `true`。
3. 确认 `seatunnel_metrics.path` 仍是实际指标路径，默认是 `/hazelcast/rest/instance/metrics`。
4. 从 STX 安装机检查到每个节点实际 Hazelcast 端口的连通性。Master 和 Hybrid 默认是 `5801`，Worker 默认是 `5802`，不要只检查 Master 端口。

```bash
curl -fsS --max-time 5 'http://10.0.0.11:5801/hazelcast/rest/instance/metrics' | grep node_state
curl -fsS --max-time 5 'http://10.0.0.12:5802/hazelcast/rest/instance/metrics' | grep node_state
nc -vz 10.0.0.11 5801
nc -vz 10.0.0.12 5802
```

把 `10.0.0.11`、`10.0.0.12` 和端口换成实际地址。若 `curl` 连接失败，先处理 REST 开关、防火墙和安全组。若连接成功但没有指标，再检查 `seatunnel.engine.telemetry.metric.enabled`。

### `engine_not_ready`

这个原因表示指标端点已经连通，且能返回 JVM 指标，但查询不到 `node_state`。它通常出现在引擎仍在初始化，或者 `seatunnel.yaml` 没有打开引擎指标时。

![engine_not_ready 排查区域中的指标命令和 seatunnel.yaml 配置](/img/screenshots/monitoring-engine-not-ready-zh.png)

```bash
curl -fsS --max-time 5 'http://10.0.0.11:5801/hazelcast/rest/instance/metrics' \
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

配置正确时，查看 SeaTunnel 引擎启动日志，确认引擎已经完成初始化。`engine_not_ready` 与 `metrics_endpoint_down` 的区别是，前者已经能访问端点，后者连端点都无法抓取。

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
