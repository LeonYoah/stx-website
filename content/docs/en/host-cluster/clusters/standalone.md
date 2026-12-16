---
title: Physical & VM clusters (Standalone)
sidebar_label: Physical & VM (Standalone)
description: Adopt existing SeaTunnel processes, run one-click installation, perform config-merge upgrades, and operate Standalone clusters.
---

For Linux hosts running `stx-agent` ([Physical & VM hosts](../hosts/physical-vm)). Default ports: Master `5801`, HTTP API `8080`, Worker `5802`.

## Adopt existing processes

Entry: **Cluster management** → **Register Cluster**. Define the cluster and nodes, then run process discovery to bind running instances. On multi-process hosts, verify roles and ports carefully before binding.

## One-click install

Prepare the target package under [Package Management](../../packages-plugins/package-management) (online installs can download on demand) and connectors under [Plugin Marketplace](../../packages-plugins/plugin-marketplace). Entry: **Cluster management** → **Create Cluster** → **Deploy Session cluster** (Physical / VM).

![Install Config and JDK path in the cluster deployment wizard](/img/screenshots/40-cluster-install-config.png)

Precheck verifies `stx-agent`, ports, install directory permissions, and JDK compatibility (e.g. 2.3.13 recommends JDK 8/11; 3.1.0 requires JDK 11+ and recommends 11/17). JDK 24 and later cannot start SeaTunnel, so precheck fails; use JDK 8, 11, 17, or 21 instead. Heap memory in the install config is in MB (for example `2048`), from 512 to 131072, and must be less than the host's total memory:

![Precheck passed: stx-agent online, ports free, install directory can be created, Java 11 supported](/img/screenshots/46-cluster-precheck.png)

## Version upgrade with config merge

Entry: **Ops → Upgrade** in cluster details (**Prepare → Config → Execute**). When nodes have different configs, they are merged per **variant**, or you can click **Unify variants** to keep one copy. After the upgrade, the merged result is written back to the cluster configs:

![Upgrade prepare page: precheck summary, package info, and target node JDK selection](/img/screenshots/50-upgrade-prepare.png)

STX diffs current and target configs and **never auto-picks** conflicting lines—resolve every conflict explicitly before generating and running the upgrade plan:

![Config merge: file list and three-pane editor](/img/screenshots/28-upgrade-config-merge.png)

![Upgrade execution: step tree and log panel](/img/screenshots/30-upgrade-execute.png)

:::tip Before upgrade or stop
Savepoint or pause critical streaming jobs first so recovery positions stay safe.
:::

## Day-to-day operations

Manage cluster/node start-stop, logs, adding/removing nodes, Process Guard, and runtime settings from cluster details. In the node list, Master nodes are labeled **Active** or **Standby**. Running or installing nodes cannot be deleted (nor their cluster); stop them first. Deleting removes the records and stops processes, but by default does not uninstall stx-agent or remove node install directories:

![Cluster detail overview with six management tabs](/img/screenshots/49-cluster-detail.png)

---

Next: author and run sync jobs in [Debug workbench](../../workbench/overview).
