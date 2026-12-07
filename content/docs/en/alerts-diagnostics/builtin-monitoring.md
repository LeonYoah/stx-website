---
title: Built-in monitoring and dashboards
sidebar_label: Built-in monitoring & dashboards
description: Learn about STX built-in monitoring data sources, dashboards and trends, and capacity and retention.
---

STX includes monitoring: metric collection, storage, queries, trend charts, and metric-based alerting all run inside STX Server. No extra monitoring components are required.

## What is collected

| Source | Metrics collected | Collection method |
| :--- | :--- | :--- |
| **SeaTunnel engine (physical / VM)** | JVM heap/non-heap, GC, threads, CPU, FD, job pools, Hazelcast partitions, job state counts | Scraped every `scrape_interval` (default 15s) from `seatunnel_metrics.path` (default `/hazelcast/rest/instance/metrics`) |
| **SeaTunnel engine (Kubernetes Session)** | Session cluster engine metrics | **Direct Cluster Network** scrapes each Pod's metrics port; **External Endpoint** scrapes the Master Service. Application templates have no persistent Pods |
| **STX jobs** | Rows/bytes read and written, committed rows, CDC delay, checkpoint timing, operator busyness, backpressure, per-table I/O | Written during reconciliation and finalized when a job ends |

When a node or Pod is unreachable, it appears unavailable in availability views and feeds `node_offline`, `master_unavailable`, and `worker_insufficient` alerts.

## Dashboards and trends

The Web UI home page provides cluster, job, and host dashboards for overall status and key metrics. Trend charts on cluster and job pages, the trend tab in job details, and metric snapshots in diagnostic reports all use the same built-in monitoring data.

![Cluster dashboard: node availability and engine metrics](/img/screenshots/41-dashboard-cluster.png)

The **Cluster** tab shows node availability, JVM heap, process CPU, and other engine metrics per cluster; the **Jobs** tab aggregates job metrics such as read/write throughput and data volume. In its job list you can **Delete** finished job instances, **Force stop** a job that will not stop (one more stop request, then after at most 10 seconds it is marked canceled), and use **Job instance cleanup** settings to remove finished instances by retention days, status, and per-task count.

![Host dashboard: CPU, memory, load, and disk](/img/screenshots/43-dashboard-hosts.png)

The **Hosts** tab shows CPU, memory, system load, network, and disk metrics per managed physical/VM host. Kubernetes hosts are managed via the Kubernetes API without `stx-agent` and display Kubernetes connection status instead of host OS metrics.

## Configuration

Configure the `observability` section in `config.yaml` (defaults in `config.example.yaml`):

```yaml
observability:
  enabled: true
  storage:
    dir: "data/tsdb"
    retention: ""            # No time limit by default; accepts durations such as 31d
    # max_size: 32212254720  # Optional explicit limit in bytes
  scrape_interval: "15s"
  eval_interval: "15s"
  query_timeout: "8s"
  max_samples: 10000000
```

Restart STX Server after changes. For Docker Compose, data is stored under the mounted `data/stx/tsdb` directory (depending on your volume mapping).

## Capacity and retention

- **Retention**: By default, data is not pruned by age. Set `storage.retention` (for example, `31d`) to remove data older than that duration.
- **Size limit**: If `storage.max_size` is unset, the limit is the smaller of 30 GiB and 20% of the disk capacity where the data directory resides. The oldest data blocks are removed first once the limit is exceeded. Set `storage.max_size` to `0` to remove the size limit.
- **Scrape interval**: Shorter `scrape_interval` gives finer data but uses more space and query load.

## Common issues

| Symptom | What to check |
| :--- | :--- |
| Charts show monitoring data unavailable | Data directory permissions/disk space or query timeout; check `[Observability]` logs in `logs/backend.log` |
| A node chart is empty | Node online, Hazelcast port reachable, and `seatunnel_metrics.path` correct |
| No job trend data | Job must be running to produce continuous data; finished jobs can be viewed over their full duration in job details |

Built-in monitoring cannot alert when STX Server stops. To detect a server outage, periodically check its health endpoint from outside STX, for example `http://10.0.0.10:17800/api/v1/health`.

## Next steps

- Configure cluster and job alert rules: [Alert center](./alert-center)
- Triage aggregated runtime errors: [Error center](./error-center)
- Query metrics and JVM trends from the terminal: [CLI reference · Alerts and monitoring](../architecture/cli-reference#alerts-and-monitoring)
