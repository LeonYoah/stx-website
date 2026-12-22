---
title: 物理机 / 虚拟机集群（Standalone）
sidebar_label: 物理机 / 虚拟机（Standalone）
description: 在 Linux 主机上纳管已有 SeaTunnel、检查运行配置、安装集群和进行日常运维。
---

面向已安装 `stx-agent` 的 [物理机 / 虚拟机](../hosts/physical-vm)。默认端口如下。

| 端口 | 用途 | 默认角色 |
| :--- | :--- | :--- |
| `5801` | Hazelcast 集群通信和 REST 指标接口 | Master、Hybrid |
| `5802` | Worker 的 Hazelcast 集群通信和 REST 指标接口 | Worker |
| `8080` | SeaTunnel HTTP REST V2 | 支持该能力的版本 |

## 纳管已有进程

入口是 **集群管理** → **注册集群**。选择被纳管主机后运行进程发现，核对每个进程的角色、安装目录、版本和端口，再完成注册。同一台主机运行多个进程时，不能只按安装目录判断角色。

![物理机注册对话框中的已有进程和配置体检结果](/img/screenshots/existing-cluster-standalone-zh.png)

注册时，STX 会显示每个进程的配置体检结果。体检只读取配置文件，不会因为注册而修改文件。出现 **配置需检查** 或 **未检查** 时仍可注册，先按下面的配置表补齐，再滚动重启进程。

![主机自动发现中的配置体检结果](/img/screenshots/existing-cluster-host-discovery-zh.png)

### 体检读取哪个文件

进程启动参数中存在 `-Dhazelcast.config=...` 时，优先检查该参数指向的文件。没有这个参数时，按角色读取下表文件。

| 角色 | 默认检查文件 | Hazelcast REST 和集群端口 |
| :--- | :--- | :--- |
| Master | `config/hazelcast-master.yaml` | `5801` |
| Worker | `config/hazelcast-worker.yaml` | `5802` |
| Hybrid | `config/hazelcast.yaml` | `5801` |

如果 `-Dhazelcast.config` 使用了相对路径，请把它改成进程实际使用的绝对路径，或者在节点上按实际文件检查。进程参数优先级高于文件名约定。

### Hazelcast 配置

下面的内容分别适用于 Master、Worker 和 Hybrid。把对应片段合入进程实际使用的文件，保留文件中的其他配置。

Master 的最小配置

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

Worker 的最小配置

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

Hybrid 的最小配置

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

这三个开关是必需项。`rest-api.enabled` 让 STX 能访问 Hazelcast REST，`CLUSTER_WRITE` 用于集群管理请求，`DATA` 用于读取引擎数据和指标。

### SeaTunnel 指标和 HTTP REST V2

所有版本都需要打开引擎指标。

```yaml
seatunnel:
  engine:
    telemetry:
      metric:
        enabled: true
```

SeaTunnel `2.3.9` 及以上版本支持 HTTP REST V2。STX 安装器对这些版本写入下列固定端口配置。`8080` 可以换成其他可用端口，但要同时更新放通规则和自检命令。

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

低于 `2.3.9` 的版本不写入 HTTP REST V2 配置。体检仍要求 `seatunnel.engine.telemetry.metric.enabled` 为 `true`。HTTP REST V2 端口和 Hazelcast REST 指标端口是两套端口，不能互相替代。

### 端口放通

| 通信方向 | 端口 | 用途 | 说明 |
| :--- | :--- | :--- | :--- |
| 节点到节点 | `5801` | Master 或 Hybrid 的 Hazelcast 通信和 REST | 每个 Master、Hybrid 节点按实际端口放通 |
| 节点到节点 | `5802` | Worker 的 Hazelcast 通信和 REST | 每个 Worker 节点按实际端口放通 |
| STX 安装机到每个节点 | Hazelcast 实际端口 | STX Server 采集 `/hazelcast/rest/instance/metrics` | 必须能访问所有 Master、Worker、Hybrid 节点 |
| 调用方到节点 | `8080` 或自定义固定端口 | HTTP REST V2 | 仅适用于支持该能力且已启用的版本 |

防火墙和安全组要按真实配置放通。Worker 默认使用 `5802`，不能只放通 `5801`。

### 自检

在能访问目标节点的机器上执行。下面的地址和端口只是示例，必须替换成节点实际 IP 和 Hazelcast 端口。

```bash
curl -fsS --max-time 5 'http://10.0.0.11:5801/hazelcast/rest/instance/metrics' | grep node_state
curl -fsS --max-time 5 'http://10.0.0.12:5802/hazelcast/rest/instance/metrics' | grep node_state
```

返回 `node_state` 指标，说明该节点的 Hazelcast REST 指标接口已能返回引擎状态。没有输出时，依次检查实际配置文件、三个 REST 开关、`telemetry.metric.enabled` 和 STX 安装机到该端口的连通性。

### 补齐配置、备份和重启

体检结果中的 `missing` 或 `disabled` 表示必需配置缺失或被关闭。该操作需要管理员权限。对已纳管的物理机 / 虚拟机节点，可以使用 STX CLI 补齐一个节点的必需开关。

首次请求需要使用一个固定的幂等键。它只申请一次性确认，不会写盘。根据命令输出的提示，使用同一个幂等键和确认编号再次执行。

```bash
stx config cluster repair 6 --node-id 10 --file hazelcast \
  --confirm --idempotency-key adopt-repair-6-10-hazelcast
stx config cluster repair 6 --node-id 10 --file hazelcast \
  --confirm --confirmation-id <confirmation-id> \
  --idempotency-key adopt-repair-6-10-hazelcast
```

`seatunnel.yaml` 使用同样的两步流程，把 `--file hazelcast` 换成 `--file seatunnel`，把幂等键换成另一串固定值。把 `6` 换成集群 ID，把 `10` 换成被纳管节点 ID。`--file hazelcast` 检查并补齐当前进程实际使用的 Hazelcast 文件，`--file seatunnel` 补齐 `config/seatunnel.yaml`。重试确认时必须沿用第一次输出的 `--idempotency-key`。

确认通过后，STX 会先把原文件保存到安装目录下的 `config_backups/`，再安全写回文件。只会写入缺失或关闭的必需开关，HTTP REST V2 的端口和动态端口属于体检提示项，需要按实际端口手动调整。补齐不会停止正在运行的进程，也不会移除注册记录。配置写盘后必须逐个节点滚动重启，重启一个节点并确认它恢复指标，再处理下一个节点。

如果文件不可读、路径不属于该安装目录、进程已经退出，或文件在写入前发生变化，STX 会拒绝补齐。此时修正权限或路径后重新发现节点，再手动修改并备份配置。

## 一键安装

先在 [安装包管理](../../packages-plugins/package-management) 准备安装包，在线安装也可按需拉取。连接器见 [插件市场](../../packages-plugins/plugin-marketplace)。入口是 **集群管理** → **创建集群** → **部署 Session 集群**，再选择 **物理机 / 虚拟机**。

![创建集群向导中的安装配置与 JDK 路径](/img/screenshots/40-cluster-install-config.png)

环境预检会自动校验 `stx-agent`、端口、安装目录权限和目标版本 JDK 要求。SeaTunnel `2.x` 和 `3.0.x` 使用 Java 8 或 11，SeaTunnel `3.1.0` 需要 Java 11 或 17。JDK 24 及以上无法启动 SeaTunnel，预检会直接判定失败。安装配置里的堆内存单位为 MB，例如 `2048`，可填 `512` 到 `131072`，且须小于主机总内存。

![环境预检通过：stx-agent 在线、端口可用、安装目录可创建、Java 11 受支持](/img/screenshots/46-cluster-precheck.png)

## 版本升级和配置合并

入口是集群详情 **运维 → 升级**，按 **准备升级 → 配置合并 → 执行升级** 三步推进。系统会先预检安装包和目标节点 JDK，再对比旧版本和新版本配置。冲突行需要人工选择旧值或新值。各节点配置不同时按变体分组合并，也可以点 **统一变体** 合成一份。

![配置差异处理：文件列表与三栏合并](/img/screenshots/28-upgrade-config-merge.png)

![升级执行：步骤树与日志面板](/img/screenshots/30-upgrade-execute.png)

:::tip 升级或停机前
对关键实时同步作业先做 Savepoint 或暂停，便于恢复位点。
:::

## 日常运维

在集群详情可完成整集群或单节点启停、日志拉取、加删节点、进程守护和运行时管理。节点列表中的 Master 节点会标注 **活跃** 或 **备用**。节点运行中或安装中时不能删除节点或集群，需先停止。删除只移除平台记录并停止进程，默认不卸载 `stx-agent`，也不删除节点安装目录。

![集群详情总览与六个管理页签](/img/screenshots/49-cluster-detail.png)

## 下一步

- 前往 [调试工作台](../../workbench/overview) 编写和运行同步作业
- 按需安装连接器和驱动：[插件市场](../../packages-plugins/plugin-marketplace)
