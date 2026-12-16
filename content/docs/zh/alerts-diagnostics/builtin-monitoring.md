---
title: 内置监控和首页大盘
sidebar_label: 内置监控
description: 了解 STX 内置监控的数据来源、首页大盘和趋势图，以及容量和保留策略。
---

STX 自带监控能力：指标采集、存储、查询、趋势图和指标告警都在 STX Server 内完成，不需要额外部署 Prometheus、Alertmanager 或 Grafana。

## 采集内容

| 来源 | 采集指标 | 采集方式 |
| :--- | :--- | :--- |
| **物理机 / 虚拟机引擎** | JVM 堆和非堆、GC、线程、CPU、FD、作业线程池、Hazelcast 分区和作业状态计数 | 按 `scrape_interval`（默认 15s）抓取 `seatunnel_metrics.path`（默认 `/hazelcast/rest/instance/metrics`） |
| **Kubernetes Session 引擎** | Session 集群节点引擎指标 | **直连集群网络**按 Pod 指标端口逐个抓取；**集群外入口**经 Master Service 抓取。Application 模板无常驻 Pod，不生成常驻抓取目标 |
| **STX 同步作业** | 读写条数和字节、提交条数、CDC 延迟、Checkpoint 耗时和失败次数、算子忙碌度、背压、表级读写量 | 作业状态对账时持续写入，结束时写入最终值 |

节点或 Pod 不可达时，对应实例在可用性视图中显示为不可用，并参与 `node_offline`、`master_unavailable` 和 `worker_insufficient` 告警评估。

## 首页大盘和趋势图

Web UI 首页提供 **集群**、**作业**、**主机** 三个大盘；集群和作业页面的趋势图以及诊断报告中的指标快照都复用同一份内置监控数据。

![集群大盘：节点可用性与引擎指标](/img/screenshots/41-dashboard-cluster.png)

**集群** 页签查看节点可用性、JVM 堆内存、GC 和进程 CPU；**作业** 页签汇总实时吞吐和累计数据量；作业列表可 **删除** 已结束的作业实例，停不下来的作业可 **强制停止**（再发一次停止请求，最多等 10 秒后直接记为已取消）；**作业实例清理** 设置可按保留天数、状态和每任务保留条数自动清理已结束实例。

![主机大盘：CPU、内存、负载与磁盘](/img/screenshots/43-dashboard-hosts.png)

**主机** 页签查看被纳管物理机 / 虚拟机的 CPU、内存、负载、网络和磁盘；Kubernetes 主机免装 `stx-agent`，卡片展示 API 连接状态而非宿主机系统指标。

## 配置

在 `config.yaml` 的 `observability` 段调整参数（完整默认值见 `config.example.yaml`）：

```yaml
observability:
  enabled: true              # 总开关，默认开启
  storage:
    dir: "data/tsdb"         # 数据目录，相对安装目录
    retention: ""            # 默认不按时间清理；可填 31d 等时长
    # max_size: 32212254720  # 可选，显式设置存储上限（字节）
  scrape_interval: "15s"     # 引擎指标采集间隔
  eval_interval: "15s"       # 指标告警评估间隔
  query_timeout: "8s"        # 单次查询超时
  max_samples: 10000000      # 单次查询最多加载的样本数
```

修改后重启 STX Server 生效。Docker Compose 部署时，数据默认位于挂载目录下的 `data/stx/tsdb`。

## 容量和保留策略 {#容量和保留策略}

- **保留时长**：默认不按时间清理；设置 `storage.retention`（如 `31d`）后自动清理过期数据。
- **存储上限**：未设置 `storage.max_size` 时，取 **30 GiB** 和所在磁盘容量的 **20%** 中较小值，超出后优先清理最旧数据块；设为 `0` 取消上限。
- **采集间隔**：`scrape_interval` 越短粒度越细，但磁盘占用和查询负载也更高。

## 常见问题

| 现象 | 检查方向 |
| :--- | :--- |
| 趋势图显示监控数据暂不可用 | 检查数据目录权限、磁盘空间或查询超时，查看 `logs/backend.log` 中的 `[Observability]` 日志 |
| 某个节点图表为空 | 确认节点在线、指标端口可达，以及 `seatunnel_metrics.path` 正确 |
| 作业趋势没有数据 | 运行中的作业持续写入；已结束作业可在作业详情查看全程历史 |

STX Server 停止后内置监控无法告警；如需检测 STX 自身存活，可从外部定期探测 `http://<STX_IP>:17800/api/v1/health`。

## 下一步

- 配置集群和作业告警规则：[告警中心](./alert-center)
- 排查集群异常和错误聚合：[错误中心](./error-center)
- 通过命令行查询监控和 JVM 趋势：[CLI 命令速查](../architecture/cli-reference#告警和监控)
