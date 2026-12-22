---
title: Physical & VM clusters (Standalone)
sidebar_label: Physical & VM (Standalone)
description: Adopt existing SeaTunnel processes, check their runtime configuration, install Standalone clusters, and operate them day to day.
---

For Linux hosts running `stx-agent` ([Physical & VM hosts](../hosts/physical-vm)). The default ports are below.

| Port | Purpose | Default role |
| :--- | :--- | :--- |
| `5801` | Hazelcast cluster traffic and REST metrics | Master and Hybrid |
| `5802` | Worker Hazelcast traffic and REST metrics | Worker |
| `8080` | SeaTunnel HTTP REST V2 | Versions that support this capability |

## Adopt existing processes

Entry: **Cluster management** → **Register Cluster**. Select the managed hosts, run process discovery, verify each process role, install directory, version, and ports, then register the cluster. When a host runs more than one process, do not identify the role from the install directory alone.

![Physical and VM registration dialog with discovered processes and configuration checks](/img/screenshots/existing-cluster-standalone-en.png)

STX shows a configuration check for each discovered process. The check only reads the files and does not modify them during registration. You can continue with **Review configuration** or **Not checked**, then apply the settings below and perform a rolling restart.

![Configuration check in host auto-discovery](/img/screenshots/existing-cluster-host-discovery-en.png)

### Which file is checked

When the process command line contains `-Dhazelcast.config=...`, STX checks the file named by that argument first. Without the argument, it uses the role-based file below.

| Role | Default file | Hazelcast REST and cluster port |
| :--- | :--- | :--- |
| Master | `config/hazelcast-master.yaml` | `5801` |
| Worker | `config/hazelcast-worker.yaml` | `5802` |
| Hybrid | `config/hazelcast.yaml` | `5801` |

If `-Dhazelcast.config` uses a relative path, use the absolute file path that the process actually loads when checking the node. The process argument takes precedence over the filename convention.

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

SeaTunnel `2.3.9` and later support HTTP REST V2. For these versions, the STX installer writes the fixed-port settings below. You can replace `8080` with another available port, then update the firewall rules and self-check command to match.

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

Versions before `2.3.9` do not receive HTTP REST V2 settings from the installer. Their check still requires `seatunnel.engine.telemetry.metric.enabled: true`. HTTP REST V2 and the Hazelcast REST metrics endpoint use different ports.

### Ports to allow

| Direction | Port | Purpose | Notes |
| :--- | :--- | :--- | :--- |
| Node to node | `5801` | Master or Hybrid Hazelcast traffic and REST | Allow the actual port on every Master and Hybrid node |
| Node to node | `5802` | Worker Hazelcast traffic and REST | Allow the actual port on every Worker node |
| STX install host to every node | Actual Hazelcast port | STX Server scrapes `/hazelcast/rest/instance/metrics` | All Master, Worker, and Hybrid nodes must be reachable |
| Client to node | `8080` or another fixed port | HTTP REST V2 | Applies only to supported versions with the service enabled |

Open the ports used by the actual configuration in firewalls and security groups. A Worker uses `5802` by default, so allowing only `5801` is insufficient.

### Self-check

Run these commands from a host that can reach the target nodes. Replace the example IP addresses and ports with the actual Hazelcast address and port for each node.

```bash
curl -fsS --max-time 5 'http://10.0.0.11:5801/hazelcast/rest/instance/metrics' | grep node_state
curl -fsS --max-time 5 'http://10.0.0.12:5802/hazelcast/rest/instance/metrics' | grep node_state
```

A `node_state` metric means that the node's Hazelcast REST metrics endpoint is returning engine state. If there is no output, check the active configuration file, all three REST switches, `telemetry.metric.enabled`, and connectivity from the STX install host to the port.

### Repair, backup, and restart

A `missing` or `disabled` result means that a required setting is missing or disabled. This operation requires administrator access. For an adopted Physical / VM node, use the STX CLI to fill the required switches for one node.

The first request needs a stable idempotency key. It requests a one-time confirmation and does not write the file. Use the confirmation ID returned by the command and reuse the same idempotency key for the second request.

```bash
stx config cluster repair 6 --node-id 10 --file hazelcast \
  --confirm --idempotency-key adopt-repair-6-10-hazelcast
stx config cluster repair 6 --node-id 10 --file hazelcast \
  --confirm --confirmation-id <confirmation-id> \
  --idempotency-key adopt-repair-6-10-hazelcast
```

Use the same two-step flow for `seatunnel.yaml`. Replace `--file hazelcast` with `--file seatunnel` and use another stable idempotency key. Replace `6` with the cluster ID and `10` with the managed node ID. `--file hazelcast` checks and repairs the Hazelcast file actually used by the process. `--file seatunnel` repairs `config/seatunnel.yaml`. Reuse the first request's `--idempotency-key` when confirming.

After confirmation, STX saves the original file under `config_backups/` in the install directory, then replaces the file safely. It writes only missing or disabled required switches. HTTP REST V2 port and dynamic-port settings are advisory checks, so adjust them manually when needed. The repair does not stop the running process or remove its registration. A changed file requires a manual rolling restart. Restart one node, verify its metrics, and then continue with the next node.

If the file cannot be read, the path is outside the install directory, the process has exited, or the file changes before the write, STX refuses the repair. Fix the path or permissions, rediscover the node, and then edit the file with a backup.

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
