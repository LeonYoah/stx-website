---
title: Physical & VM clusters (Standalone)
sidebar_label: Physical & VM (Standalone)
description: Adopt existing SeaTunnel processes, check their runtime configuration, install Standalone clusters, and operate them day to day.
---

This guide covers [physical and VM hosts](../hosts/physical-vm) running `stx-agent`.

## Adopt existing processes

Open **Cluster Management** → **Register Cluster** → **Physical/VM**. Select the hosts and click **Auto-Discover Nodes**. Verify each process's role, installation directory, version, and ports before registering. Processes on the same host can share an installation directory.

In this example, the Master shows **Checks passed**. Click **Metrics collection may be disabled** on the Worker or **View details** at the bottom. Under **Configuration checks**, expand **Suggested YAML changes** to see which file and setting to update.

![Worker metrics configuration advice during physical or VM cluster registration](/img/screenshots/61-standalone-adopt-precheck.png)

Discovery and registration leave the configuration unchanged and do not restart the cluster. You can register even if you see a warning or **Not checked**. An empty, invalid, or unknown version still allows discovery and registration. STX skips HTTP REST V2 checks in that case. Verify the version before applying changes.

### Which file is checked

When the process command line contains `-Dhazelcast.config=...`, STX checks the file named by that argument first. Without the argument, it uses the role-based file below.

| Role | Default file | Hazelcast REST and cluster port |
| :--- | :--- | :--- |
| Master | `config/hazelcast-master.yaml` | `5801` |
| Worker | `config/hazelcast-worker.yaml` | `5802` |
| Hybrid | `config/hazelcast.yaml` | `5801` |

If `-Dhazelcast.config` uses a relative path, verify the active file on the node. STX cannot identify it from a relative path. Check `config/seatunnel.yaml` for every role as well.

| Active file | Switches that must be `true` | Applies to |
| :--- | :--- | :--- |
| Role-specific Hazelcast file | `hazelcast.network.rest-api.enabled` and both `endpoint-groups.CLUSTER_WRITE.enabled` and `endpoint-groups.DATA.enabled` under the same REST section | All versions |
| `seatunnel.yaml` | `seatunnel.engine.telemetry.metric.enabled` | All versions |
| `seatunnel.yaml` | `seatunnel.engine.http.enable-http` | `2.3.9` and later |

### Hazelcast configuration

Merge the matching block into the file used by the process and keep its other settings.

Minimal Master configuration

```yaml
hazelcast:
  network:
    rest-api:
      enabled: true
      endpoint-groups:
        CLUSTER_WRITE:
          enabled: true
        DATA:
          enabled: true
```

Minimal Worker configuration

```yaml
hazelcast:
  network:
    rest-api:
      enabled: true
      endpoint-groups:
        CLUSTER_WRITE:
          enabled: true
        DATA:
          enabled: true
```

Minimal Hybrid configuration

```yaml
hazelcast:
  network:
    rest-api:
      enabled: true
      endpoint-groups:
        CLUSTER_WRITE:
          enabled: true
        DATA:
          enabled: true
```

These three switches are required. `rest-api.enabled` lets STX access Hazelcast REST, `CLUSTER_WRITE` is used for cluster management requests, and `DATA` is used for engine data and metrics.

### SeaTunnel metrics and HTTP REST V2

Enable engine metrics on every version.

```yaml
seatunnel:
  engine:
    telemetry:
      metric:
        enabled: true
```

For SeaTunnel `2.3.9` and later, also enable HTTP REST V2. The installer defaults to `8080`. Existing clusters can keep another available fixed port. Set `enable-dynamic-port` to `false` to keep the port stable across restarts.

```yaml
seatunnel:
  engine:
    telemetry:
      metric:
        enabled: true
    http:
      enable-http: true
      port: 8080
      enable-dynamic-port: false
```

### Ports to allow

Use the actual listening ports in firewalls and security groups. Limit access to hosts that need to connect.

| Source and destination | Default port | Purpose |
| :--- | :--- | :--- |
| Between cluster nodes | Master and Hybrid `5801`, Worker `5802` | Hazelcast cluster traffic |
| STX install host to Master and Hybrid with HTTP enabled | API port, installer default `8080` | HTTP REST V2 and `/metrics` |
| STX install host to Workers and any Master or Hybrid using Hazelcast for metrics | Worker `5802`, Master and Hybrid `5801` | `/hazelcast/rest/instance/metrics` |

Keep Hazelcast REST enabled even when STX scrapes metrics over HTTP. `stx-agent` still uses it to check cluster membership and engine readiness.

### Self-check

Under **Clusters → Node availability**, click **Latest** or **Scrape failed** to check the actual address and any failure reason. Run the matching command on the STX install host using the address shown in [built-in monitoring](../../alerts-diagnostics/builtin-monitoring). The example uses a custom API port of `28080`.

- **Master and Hybrid**: On SeaTunnel `2.3.9` or later with both endpoints available, STX tries the API port first only if HTTP is explicitly enabled. If the setting is unknown, STX tries Hazelcast first. If the connection fails, STX can try the other endpoint. Later scrapes prefer the last successful endpoint.
- **Workers** use only Hazelcast. So do Master and Hybrid nodes when HTTP is explicitly disabled, no usable API port is available, or the version is older or unknown.

```bash
curl -fsS --max-time 5 'http://10.0.0.11:28080/metrics' | grep node_state
curl -fsS --max-time 5 'http://10.0.0.12:5802/hazelcast/rest/instance/metrics' | grep node_state
curl -fsS --max-time 5 'http://10.0.0.13:5801/hazelcast/rest/instance/metrics' | grep node_state
```

A `node_state` sample confirms the endpoint reports engine state. If the scrape fails or the metric is missing, follow the [built-in monitoring troubleshooting steps](../../alerts-diagnostics/builtin-monitoring#common-issues).

### Repair, backup, and restart

For **Missing or invalid** and **Disabled** results, an administrator can use the STX CLI to enable missing or disabled required switches, one file on one node at a time. Correct invalid value types manually. The HTTP port and dynamic port settings under **Review** are advisory. Repair preserves existing ports and other custom values.

| Requirement | What to verify |
| :--- | :--- |
| Running process | Repair only supports running SeaTunnel processes on Unix physical hosts and VMs. The role, installation directory, and Hazelcast port must match the registered node |
| Version | STX must recognize the registered cluster version. `stx-agent` must detect a matching SeaTunnel version in the node’s installation directory at the time of repair |
| File | The active YAML file must be directly under the installation's `config/` directory, such as `/opt/seatunnel/config/hazelcast-worker.yaml`. Use absolute paths without symlinks or multiple hard links. `stx-agent` needs read and write access and permission to create backups in `config_backups/` |

This example targets the active Hazelcast file on node `10` of cluster `6`. Substitute the actual IDs and choose a fresh idempotency key for this operation. The first command requests a confirmation ID without writing to disk.

```bash
stx config cluster repair 6 --node-id 10 --file hazelcast \
  --confirm --idempotency-key adopt-repair-6-10-hazelcast
```

Review the target node and REST access rules. Set `CONFIRMATION_ID` to the returned ID and confirm with the same idempotency key.

```bash
stx config cluster repair 6 --node-id 10 --file hazelcast \
  --confirm --confirmation-id "$CONFIRMATION_ID" \
  --idempotency-key adopt-repair-6-10-hazelcast
```

For `config/seatunnel.yaml`, use `--file seatunnel` in both commands, choose a new idempotency key, and request a new confirmation ID.

STX backs up the original in `config_backups/` under the installation directory before writing changes. If all required switches are already enabled, it skips the write. The process keeps running and the node stays registered. **Perform a manual rolling restart** after a change. Wait for metrics to recover on each node before restarting the next one.

### When STX rejects a repair

A failed repair leaves the original file intact. HTTP `409` can indicate an unrecognized version or an unsafe write. If the message says “Cannot safely apply changes,” also check the process, file access, and backup permissions.

| Cause | What to do |
| :--- | :--- |
| Unrecognized cluster version | STX Server reads the registered version again at confirmation. If it cannot parse it, the server returns `409` without sending a command or creating a backup. Verify the registered version before retrying |
| Unknown or mismatched node version | `stx-agent` rejects the change. Check the installation directory and the actual SeaTunnel version. For example, investigate a node running `2.3.13` in a cluster registered as `3.0.0` |
| Configuration `revision` changed | A change to the file contents, path, process PID, or version between planning and writing invalidates the repair plan. Rediscover the process, verify the active file and permissions, and request confirmation with a new idempotency key |

## One-click install

Prepare the target package under [Package Management](../../packages-plugins/package-management). Online installs can download it when needed. Connectors are available in the [Plugin Marketplace](../../packages-plugins/plugin-marketplace). Entry: **Cluster management** → **Create Cluster** → **Deploy Session cluster**, then select **Physical / VM**.

![Install Config and JDK path in the cluster deployment wizard](/img/screenshots/40-cluster-install-config.png)

Precheck verifies `stx-agent`, ports, install directory permissions, and the target version's JDK requirement. SeaTunnel `2.x` and `3.0.x` use Java 8 or 11. SeaTunnel `3.1.0` requires Java 11 or 17. JDK 24 and later cannot start SeaTunnel, so precheck fails. Heap memory in the install config is in MB, for example `2048`, from `512` to `131072`, and must be less than the host's total memory.

![Precheck passed: stx-agent online, ports free, install directory can be created, Java 11 supported](/img/screenshots/46-cluster-precheck.png)

## Version upgrade with config merge

Entry: **Ops → Upgrade** in cluster details, then use **Prepare → Config → Execute**. STX prechecks the package and target-node JDK, then compares the current and target configurations. Resolve every conflict by choosing the old or new value. When node configurations differ, STX groups them by variant. You can also select **Unify variants** to create one configuration.

![Config merge: file list and three-pane editor](/img/screenshots/28-upgrade-config-merge.png)

![Upgrade execution: step tree and log panel](/img/screenshots/30-upgrade-execute.png)

:::tip Before upgrade or stop
Savepoint or pause critical streaming jobs first so recovery positions stay safe.
:::

## Day-to-day operations

Manage cluster and node start-stop, logs, adding or removing nodes, Process Guard, and runtime settings from cluster details. Master nodes are labeled **Active** or **Standby**. Running or installing nodes cannot be deleted. Stop them first. Deleting removes the platform records and stops processes, but by default does not uninstall `stx-agent` or remove node install directories.

![Cluster detail overview with six management tabs](/img/screenshots/49-cluster-detail.png)

## Next steps

- Author and run sync jobs in [Debug workbench](../../workbench/overview)
- Install connectors and drivers from the [Plugin Marketplace](../../packages-plugins/plugin-marketplace)
