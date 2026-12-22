---
title: Built-in monitoring and dashboards
sidebar_label: Built-in monitoring & dashboards
description: Learn about STX built-in monitoring data sources, metrics endpoints, dashboards, and common troubleshooting steps.
---

STX includes metric collection, storage, queries, trend charts, and metric-based alerting. They run inside STX Server and require no extra Prometheus, Alertmanager, or Grafana deployment.

## What is collected

| Source | Metrics collected | Collection method |
| :--- | :--- | :--- |
| **SeaTunnel engine on physical / VM hosts** | JVM heap and non-heap, GC, threads, CPU, FD, job pools, Hazelcast partitions, and job state counts | Scraped every `scrape_interval` (default `15s`) from `seatunnel_metrics.path` (default `/hazelcast/rest/instance/metrics`) |
| **Kubernetes Session engine** | Session cluster engine metrics | Scraped from Pod endpoints or through the Master Service, depending on the access mode. Application templates have no persistent Pods |
| **STX sync jobs** | Rows and bytes read and written, committed rows, CDC delay, checkpoint timing and failures, operator busyness, backpressure, and per-table I/O | Written during reconciliation and finalized when a job ends |

For Physical / VM nodes, STX builds metric targets from each node IP and Hazelcast port. Master and Hybrid default to `5801`. Worker defaults to `5802`. STX Server must be able to reach every node's metrics endpoint.

When a node or Pod is unreachable, it appears unavailable in availability views and feeds `node_offline`, `master_unavailable`, and `worker_insufficient` alert evaluation.

## Dashboards and trends

The Web UI home page provides **Cluster**, **Jobs**, and **Hosts** dashboards. Trend charts on cluster and job pages and metric snapshots in diagnostic reports use the same built-in monitoring data.

![Cluster dashboard: node availability and engine metrics](/img/screenshots/41-dashboard-cluster.png)

The **Cluster** tab shows node availability, JVM heap, GC, and process CPU. The **Jobs** tab aggregates live throughput and cumulative data volume. The job list can **Delete** finished job instances or **Force stop** a job that will not stop. Job instance cleanup can remove finished instances by retention days, status, and per-task count.

![Host dashboard: CPU, memory, load, and disk](/img/screenshots/43-dashboard-hosts.png)

The **Hosts** tab shows CPU, memory, load, network, and disk metrics for managed Physical / VM hosts. Kubernetes hosts use the Kubernetes API and do not install `stx-agent`, so their cards show API connection status instead of host OS metrics.

## Configuration

Configure the `observability` section in `config.yaml`. See `config.example.yaml` for the complete defaults.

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

Restart STX Server after changing this section. For Docker Compose, data is stored under the mounted `data/stx/tsdb` directory, depending on the volume mapping.

## Capacity and retention

- **Retention**: By default, data is not pruned by age. Set `storage.retention`, for example `31d`, to remove data older than that duration.
- **Size limit**: If `storage.max_size` is unset, the limit is the smaller of `30 GiB` and `20%` of the disk capacity where the data directory resides. The oldest data blocks are removed first after the limit is exceeded. Set `storage.max_size` to `0` to remove the size limit.
- **Scrape interval**: A shorter `scrape_interval` gives finer time intervals and uses more disk space and query load.

## Common issues

### `metrics_endpoint_down`

This reason means the scrape target returned `up == 0`. If the process is still running, check every node.

![metrics_endpoint_down guidance with a Worker command and Hazelcast configuration](/img/screenshots/monitoring-endpoint-down-en.png)

1. Check the Hazelcast file actually used by the process. When the command line has `-Dhazelcast.config=...`, use that file. Without it, Master uses `hazelcast-master.yaml`, Worker uses `hazelcast-worker.yaml`, and Hybrid uses `hazelcast.yaml`.
2. Verify that `hazelcast.network.rest-api.enabled`, `endpoint-groups.CLUSTER_WRITE.enabled`, and `endpoint-groups.DATA.enabled` are all `true`.
3. Confirm that `seatunnel_metrics.path` matches the endpoint. The default is `/hazelcast/rest/instance/metrics`.
4. From the STX install host, test connectivity to the actual Hazelcast port on every node. Master and Hybrid default to `5801`. Worker defaults to `5802`. Checking only the Master port is insufficient.

```bash
curl -fsS --max-time 5 'http://10.0.0.11:5801/hazelcast/rest/instance/metrics' | grep node_state
curl -fsS --max-time 5 'http://10.0.0.12:5802/hazelcast/rest/instance/metrics' | grep node_state
nc -vz 10.0.0.11 5801
nc -vz 10.0.0.12 5802
```

Replace `10.0.0.11`, `10.0.0.12`, and the ports with the actual addresses. A failed `curl` points to REST settings, firewall rules, or security groups. If the connection succeeds but the metric is absent, check `seatunnel.engine.telemetry.metric.enabled`.

### `engine_not_ready`

This reason means the metrics endpoint is reachable and returns JVM metrics, but the query cannot find `node_state`. It can occur while the engine is still initializing or when engine metrics are disabled in `seatunnel.yaml`.

![engine_not_ready guidance with the metrics command and seatunnel.yaml setting](/img/screenshots/monitoring-engine-not-ready-en.png)

```bash
curl -fsS --max-time 5 'http://10.0.0.11:5801/hazelcast/rest/instance/metrics' \
  | grep -E '^(node_state|jvm_threads_current)(\{| )'
```

If `jvm_threads_current` is present and `node_state` is absent, check this setting in `seatunnel.yaml`.

```yaml
seatunnel:
  engine:
    telemetry:
      metric:
        enabled: true
```

When the setting is correct, inspect the SeaTunnel engine startup log and confirm that engine initialization has finished. `engine_not_ready` means the endpoint is reachable. `metrics_endpoint_down` means the endpoint cannot be scraped.

### Other symptoms

| Symptom | What to check |
| :--- | :--- |
| Charts show monitoring data unavailable | Data directory permissions, disk space, query timeout, and `[Observability]` entries in `logs/backend.log` |
| A node chart is empty | Node online state, metrics port reachability, REST switches, and the configured `seatunnel_metrics.path` |
| No job trend data | Running jobs continuously write data. Finished jobs retain their history in job details |

Built-in monitoring cannot continue alerting after STX Server stops. To check STX Server liveness, periodically probe `http://<STX_IP>:17800/api/v1/health` from outside STX.

## Next steps

- Configure cluster and job alert rules in the [Alert center](./alert-center)
- Triage aggregated runtime errors in the [Error center](./error-center)
- Query metrics and JVM trends with the [CLI reference](../architecture/cli-reference#alerts-and-monitoring)
