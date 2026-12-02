---
title: Physical & VM clusters (Standalone)
sidebar_label: Physical & VM (Standalone)
description: Adopt existing SeaTunnel processes, run one-click installation, perform config-merge upgrades, and operate Standalone clusters on Linux hosts.
---

This guide applies to Linux hosts already running `stx-agent` (see [Physical & VM hosts](../hosts/physical-vm)).

## Choose an onboarding path

| Path | Web UI entry | When to use |
| :--- | :--- | :--- |
| **Adopt existing processes** | **Cluster management** → **Register Cluster** | SeaTunnel is already installed or running on the host |
| **One-click install** | **Cluster management** → **Create Cluster** → **Deploy Session cluster** (Physical / VM) | Let STX distribute the package, write configs, and start the cluster |

Default node ports: Master communication `5801`, HTTP API `8080`, Worker communication `5802` (overridable per node).

## Adopt existing processes

1. **Cluster management** → **Register Cluster**: enter the cluster name, choose **Cluster architecture** (Hybrid / Separated), and select the SeaTunnel version.
2. Add nodes: specify online host, role (Master / Worker / Master/Worker), install directory, and ports.
3. Trigger discovery on the host or node so `stx-agent` scans local SeaTunnel processes, then confirm binding to display PID and install directory.

:::tip
When multiple processes share one machine, verify roles and ports carefully so a Worker is not bound to a Master record.
:::

## One-click install

Prepare the target package in [Package Management](../../packages-plugins/package-management) (online installs can also download on demand), and connectors in [Plugin Marketplace](../../packages-plugins/plugin-marketplace).

1. **Basic Info**: enter name, architecture, version, and install path (default `/opt/seatunnel-{version}`).
2. **Select Hosts**: assign roles (Separated mode needs at least one Master and one Worker).
3. **Install Config**: confirm ports, resources, and per-node **JDK path** (select a detected JDK, enter an absolute path such as `/usr/lib/jvm/java-11`, or leave blank to auto-detect).

![Install Config and JDK path in the cluster deployment wizard](/img/screenshots/40-cluster-install-config.png)

4. **Precheck**: verifies `stx-agent`, ports, install directory writability, and JDK compatibility (e.g. 2.3.13 recommends JDK 8/11; 3.1.0 requires JDK 11+ and recommends 11/17).

![Precheck passed: stx-agent online, ports free, install directory can be created, Java 11 supported](/img/screenshots/46-cluster-precheck.png)

5. Select optional **Plugins**, click **Start Deploy**, and verify status turns **Running**.

## Version upgrade with config merge

Open **Ops → Upgrade** in cluster details (history under **Upgrade Records**). The flow has three stages: **Prepare** → **Config** → **Execute**.

### 1. Prepare

1. Select **Target Version** and **Target Install Directory**.
2. Ensure target package and required plugins are ready locally (the UI links directly to missing assets).
3. Click **Run Precheck**, confirm each node's **Target JDK**, then click **Continue to Config Merge** (re-run precheck after changing version, path, or JDK).

![Upgrade prepare page: precheck summary, package info, and target node JDK selection](/img/screenshots/50-upgrade-prepare.png)

### 2. Configuration difference handling

STX compares current and target configs and **never auto-picks** conflicting lines:

![Config merge: file list and three-pane editor](/img/screenshots/28-upgrade-config-merge.png)

Pick **Use Old Value** / **Use New Value** per conflict (or adopt an entire file / edit the merged result directly), then click **Create Upgrade Plan** once every difference is resolved.

![Choose old or new value per conflicting line](/img/screenshots/29-upgrade-diff-line.png)

### 3. Execute

Review the plan and click **Start Execution**. Track progress in the **Step Tree** or node list with persistent filterable logs.

![Upgrade execution: step tree and log panel](/img/screenshots/30-upgrade-execute.png)

:::tip Before upgrade or stop
Savepoint or pause critical streaming jobs first so you can recover positions safely.
:::

## Day-to-day operations

Cluster details expose six top-level tabs: **Overview**, **Nodes**, **Configs**, **Plugins**, **Runtime**, and **Ops**:

![Cluster detail overview with six management tabs](/img/screenshots/49-cluster-detail.png)

| Action | Description |
| :--- | :--- |
| **Start / Stop / Restart** | Whole cluster or single node via `stx-agent` |
| **Logs** | Browse, filter, and download full engine logs from nodes |
| **Add / Remove nodes** | Single or same-host batch add with precheck; check running jobs before removing nodes |
| **Process Guard & Upgrade** | Managed under the **Ops** tab |

---

Next steps:
- Open [Debug workbench](../../workbench/overview) to build and run sync jobs
- Set up engine alerts in [Alert center](../../alerts-diagnostics/alert-center)
