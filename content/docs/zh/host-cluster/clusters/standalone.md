---
title: 物理机 / 虚拟机集群（Standalone）
sidebar_label: 物理机 / 虚拟机（Standalone）
description: 在物理机或虚拟机上纳管已有 SeaTunnel、检查运行配置、安装集群和进行日常运维。
---

面向已安装 `stx-agent` 的 [物理机 / 虚拟机](../hosts/physical-vm)。

## 纳管已有进程

进入 **集群管理** → **注册集群** → **物理机/虚拟机**，选择被纳管主机，点击 **自动发现节点**。注册前逐个核对进程的角色、安装目录、版本和端口。同一台主机上的多个进程可能共用安装目录。

图中 Master 显示 **配置正常**。点击 Worker 的 **指标采集可能未开启**，或点击底部的 **查看详情**，在 **配置检查** 中展开 **建议修改的 YAML**，核对需要修改的文件和开关。

![注册物理机集群时查看 Worker 的指标采集配置建议](/img/screenshots/61-standalone-adopt-precheck.png)

发现和注册不会改写配置或重启集群。即使有功能提示或显示 **未检查**，也可继续注册。版本为空、无效或无法识别时，仍可发现和注册，体检会跳过 HTTP REST V2 检查。请先核对版本，再补齐配置。

### 体检读取哪个文件

进程启动参数中存在 `-Dhazelcast.config=...` 时，优先检查该参数指向的文件。没有这个参数时，按角色读取下表文件。

| 角色 | 默认检查文件 | Hazelcast REST 和集群端口 |
| :--- | :--- | :--- |
| Master | `config/hazelcast-master.yaml` | `5801` |
| Worker | `config/hazelcast-worker.yaml` | `5802` |
| Hybrid | `config/hazelcast.yaml` | `5801` |

如果 `-Dhazelcast.config` 指向相对路径，请在节点上核实进程实际使用的文件。STX 无法通过相对路径确认该文件。各角色还需检查 `config/seatunnel.yaml`。

| 生效文件 | 必须设为 `true` 的开关 | 适用版本 |
| :--- | :--- | :--- |
| 各角色的 Hazelcast 文件 | `hazelcast.network.rest-api.enabled` 以及同一段下的 `endpoint-groups.CLUSTER_WRITE.enabled` 和 `endpoint-groups.DATA.enabled` | 所有版本 |
| `seatunnel.yaml` | `seatunnel.engine.telemetry.metric.enabled` | 所有版本 |
| `seatunnel.yaml` | `seatunnel.engine.http.enable-http` | `2.3.9` 及以上 |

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

SeaTunnel `2.3.9` 及以上版本还需启用 HTTP REST V2。安装器默认使用 `8080`。已有集群可保留其他可用的固定端口，把 `enable-dynamic-port` 设为 `false`，避免重启后端口变化。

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

### 端口放通

按实际监听端口配置防火墙和安全组。只允许需要访问这些端口的主机连接。

| 访问方与目标 | 默认端口 | 用途 |
| :--- | :--- | :--- |
| 集群节点之间 | Master、Hybrid `5801`，Worker `5802` | Hazelcast 集群通信 |
| STX 安装机到启用 HTTP 的 Master、Hybrid | API 端口，安装默认值 `8080` | HTTP REST V2 和 `/metrics` |
| STX 安装机到 Worker 或使用 Hazelcast 采集的 Master、Hybrid | Worker `5802`，Master、Hybrid `5801` | `/hazelcast/rest/instance/metrics` |

即使通过 HTTP 采集指标，也要保留 Hazelcast REST。`stx-agent` 仍通过它检查集群成员和引擎就绪状态。

### 自检

在 **集群 → 节点可用性** 点开 **最近采集** 或 **采集失败**，核对实际地址和失败原因。按[内置监控](../../alerts-diagnostics/builtin-monitoring)显示的地址，在 STX 安装机上执行对应命令。示例中的 `28080` 是自定义 API 端口。

- **Master、Hybrid**：SeaTunnel `2.3.9` 及以上且两个接口都可用时，首次采集只有明确启用 HTTP 才先用 API 端口；开关未知则先用 Hazelcast。连接失败时可尝试另一接口，之后优先使用上次成功的接口。
- **Worker** 只用 Hazelcast。Master 和 Hybrid 明确关闭 HTTP、没有可用 API 端口、版本较旧或无法识别时，也只用 Hazelcast。

```bash
curl -fsS --max-time 5 'http://10.0.0.11:28080/metrics' | grep node_state
curl -fsS --max-time 5 'http://10.0.0.12:5802/hazelcast/rest/instance/metrics' | grep node_state
curl -fsS --max-time 5 'http://10.0.0.13:5801/hazelcast/rest/instance/metrics' | grep node_state
```

返回 `node_state` 说明端点能提供引擎状态。若抓取失败或缺少这项指标，按[内置监控的排查步骤](../../alerts-diagnostics/builtin-monitoring#常见问题)检查对应端点。

### 补齐配置、备份和重启

体检显示 **缺少或无效**、**已关闭** 时，管理员可用 STX CLI 逐个节点、逐个文件补齐缺失或关闭的必需开关。值的类型有误时需手动修正。**建议核对** 中的 HTTP 端口和动态端口设置由你维护，补齐会保留已有端口和其他自定义值。

| 补齐条件 | 核对内容 |
| :--- | :--- |
| 运行环境 | 仅支持 Unix 物理机 / 虚拟机上正在运行的 SeaTunnel 进程。角色、安装目录和 Hazelcast 端口须与登记信息一致 |
| 版本 | STX 须能识别登记的集群版本。`stx-agent` 在节点安装目录中重新检测到的 SeaTunnel 版本必须可识别，并与登记版本一致 |
| 文件 | 生效的 YAML 文件须直接放在安装目录的 `config/` 下，例如 `/opt/seatunnel/config/hazelcast-worker.yaml`。使用绝对路径，避开符号链接和多重硬链接。`stx-agent` 须能读写文件并在 `config_backups/` 中备份 |

以集群 `6`、节点 `10` 的生效 Hazelcast 文件为例。换成实际 ID，为本次操作选择新的幂等键。第一次执行只申请确认编号，不写盘。

```bash
stx config cluster repair 6 --node-id 10 --file hazelcast \
  --confirm --idempotency-key adopt-repair-6-10-hazelcast
```

核对节点和 REST 访问范围，把返回的确认编号赋给 `CONFIRMATION_ID`，沿用同一个幂等键确认执行。

```bash
stx config cluster repair 6 --node-id 10 --file hazelcast \
  --confirm --confirmation-id "$CONFIRMATION_ID" \
  --idempotency-key adopt-repair-6-10-hazelcast
```

补齐 `config/seatunnel.yaml` 时，两条命令都改用 `--file seatunnel`，另选一个幂等键并重新申请确认编号。

有变更时，STX 先把原文件备份到安装目录下的 `config_backups/`，再写入配置。配置已满足要求时不写盘。补齐不会停止进程或取消注册。**写入后需手动滚动重启**，确认当前节点恢复指标后再重启下一台。

### 补齐被拒绝时

补齐失败时，STX 不改动原文件。HTTP `409` 可能表示版本无法识别，也可能表示无法安全写入。提示“无法安全补齐”时，除版本外还要检查进程、文件和备份权限。

| 原因 | 处理方法 |
| :--- | :--- |
| 无法识别集群版本 | 确认执行时，STX Server 会重新读取登记版本。识别失败会返回 `409`，不向节点下发命令，也不创建备份。核实集群登记版本后重试 |
| 节点版本无法识别或不一致 | `stx-agent` 会拒绝补齐。核对节点安装目录和实际 SeaTunnel 版本，例如登记为 `3.0.0`、节点为 `2.3.13` 时，先查明差异 |
| 配置修订值（`revision`）变化 | 生成补齐方案后，如果文件内容、路径、进程 PID 或版本在写入前发生变化，原方案会失效。重新发现进程，核实生效文件和权限，再用新的幂等键发起确认 |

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
