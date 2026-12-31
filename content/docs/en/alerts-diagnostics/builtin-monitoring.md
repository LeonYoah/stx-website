---
title: Built-in monitoring and dashboards
sidebar_label: Built-in monitoring & dashboards
description: Learn about STX built-in monitoring data sources, metrics endpoints, dashboards, and common troubleshooting steps.
---

STX includes metric collection, storage, queries, trend charts, and metric-based alerting. They run inside STX Server and require no extra Prometheus, Alertmanager, or Grafana deployment.

## What is collected

| Source | Metrics collected | Collection method |
| :--- | :--- | :--- |
| **SeaTunnel engine on physical / VM hosts** | JVM heap and non-heap, GC, threads, CPU, FD, job pools, Hazelcast partitions, and job state counts | Scraped every `scrape_interval` (default `15s`) from the node’s HTTP or Hazelcast endpoint |
| **Kubernetes Session engine** | Session cluster engine metrics | Scraped from Pod endpoints or through the Master Service, depending on the access mode. Application templates have no persistent Pods |
| **STX sync jobs** | Rows and bytes read and written, committed rows, CDC delay, checkpoint timing and failures, operator busyness, backpressure, and per-table I/O | Written during reconciliation and finalized when a job ends |

### Metrics endpoints for physical hosts and VMs

On SeaTunnel `2.3.9` or later, a Master or Hybrid node may have both HTTP and Hazelcast metrics endpoints. The first choice depends on `seatunnel.engine.http.enable-http`. If the connection fails, STX tries the other endpoint when available. Subsequent scrapes try the last successful endpoint first.

| Node and configuration | First scrape | Default path |
| :--- | :--- | :--- |
| Master or Hybrid, HTTP explicitly enabled | Node API port first, or the cluster's configured Master API port if the node has none registered | `/metrics` |
| Master or Hybrid, HTTP setting unknown | Hazelcast first, default port `5801` | `/hazelcast/rest/instance/metrics` |
| Master or Hybrid, HTTP explicitly disabled, no usable API port, or version older than `2.3.9` or unknown | Hazelcast only, default port `5801` | `/hazelcast/rest/instance/metrics` |
| Worker on any version | Hazelcast only, default port `5802` | `/hazelcast/rest/instance/metrics` |

To match historical data, the dashboard `instance` label always uses the node IP and Hazelcast port. For example, a Hybrid node labeled `10.0.0.11:5801` with a custom API port of `28080` can have `http://10.0.0.11:28080/metrics` as its scrape URL. Use the address in the check command for troubleshooting.

Even with HTTP metrics, cluster membership and engine readiness checks still use Hazelcast REST at `/hazelcast/rest/cluster` and `/hazelcast/rest/maps/overview`.

When a node or Pod is unreachable, it appears unavailable in availability views and feeds `node_offline`, `master_unavailable`, and `worker_insufficient` alert evaluation.

## Dashboards and trends

The Web UI home page provides tabs for **Clusters**, **Jobs**, **Hosts**, and **Platform**. Trend charts on cluster and job pages and metric snapshots in diagnostic reports use the same built-in monitoring data.

On the **Clusters** tab, find **Node availability**. The screenshot shows all clusters. Green indicates a successful scrape. Red means the scrape failed or the node was offline.

![Node availability and engine metrics across all clusters](/img/screenshots/41-dashboard-cluster.png)

To narrow the list of nodes, you can select a cluster. Once the node has a scrape record, click **Latest** to see the actual address, the last successful scrape time, and why STX switched endpoints, if applicable. Click **Scrape failed** to see the address and failure reason for each attempted endpoint.

The **Clusters** tab shows node availability, JVM heap, GC, and process CPU. The **Jobs** tab aggregates live throughput and cumulative data volume. The job list can **Delete** finished job instances or **Force stop** a job that will not stop. Job instance cleanup can remove finished instances by retention days, status, and per-task count.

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

With the default `seatunnel_metrics.path` above, STX automatically selects `/metrics` for physical hosts and VMs using HTTP. A custom path is preserved. Check commands omit query strings and fragments.

Restart STX Server after changing this section. For Docker Compose, data is stored under the mounted `data/stx/tsdb` directory, depending on the volume mapping.

## Capacity and retention

- **Retention**: By default, data is not pruned by age. Set `storage.retention`, for example `31d`, to remove data older than that duration.
- **Size limit**: If `storage.max_size` is unset, the limit is the smaller of `30 GiB` and `20%` of the disk capacity where the data directory resides. The oldest data blocks are removed first after the limit is exceeded. Set `storage.max_size` to `0` to remove the size limit.
- **Scrape interval**: A shorter `scrape_interval` gives finer time intervals and uses more disk space and query load.

## Common issues

### `metrics_endpoint_down`

`up == 0` means the scrape failed. If the process is running, run the check command from the alert on the host or in the container running the metrics collector. Expect HTTP 200. If the connection times out or is refused, check the listening port, firewall, and security group rules.

The commands below also check for `node_state`. Choose the command matching the alert and substitute the actual IP, port, and path. The HTTP port `28080` is an example.

```bash
curl -fsS --max-time 5 'http://10.0.0.11:28080/metrics' | grep node_state
curl -fsS --max-time 5 'http://10.0.0.12:5802/hazelcast/rest/instance/metrics' | grep node_state
curl -fsS --max-time 5 'http://10.0.0.13:5801/hazelcast/rest/instance/metrics' | grep node_state
```

- For **HTTP `/metrics`**, check `seatunnel.engine.http.enable-http` and `seatunnel.engine.http.port` in `seatunnel.yaml`. Confirm the listening port matches the registered API port. If it changes after a restart, check `enable-dynamic-port`.
- For **Hazelcast REST**, check each node, including Workers. Use the file selected by `-Dhazelcast.config`. If unset, Master uses `hazelcast-master.yaml`, Worker uses `hazelcast-worker.yaml`, and Hybrid uses `hazelcast.yaml`. Under `hazelcast.network.rest-api`, verify that `enabled`, `endpoint-groups.CLUSTER_WRITE.enabled`, and `endpoint-groups.DATA.enabled` are all `true`. Check both `5801` and `5802` or their configured replacements.

See [Adopt existing processes](../host-cluster/clusters/standalone#adopt-existing-processes) for configuration examples by role.

### `engine_not_ready`

Built-in monitoring reports this when the scrape succeeds (`up == 1`) and returns `jvm_threads_current` without `node_state`. A `node_state` value of `0` indicates `node_state_down`.

Choose the command matching the actual scrape URL to check JVM and engine metrics together.

```bash
curl -fsS --max-time 5 'http://10.0.0.11:28080/metrics' \
  | grep -E '^(node_state|jvm_threads_current)(\{| )'
curl -fsS --max-time 5 'http://10.0.0.12:5802/hazelcast/rest/instance/metrics' \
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

If metrics are enabled, check the SeaTunnel startup log to see whether the engine is still initializing. After a configuration change, perform a manual rolling restart and verify that `node_state` returns.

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
