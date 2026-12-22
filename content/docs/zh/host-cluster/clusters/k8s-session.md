---
title: Kubernetes Session（常驻集群）
sidebar_label: Kubernetes Session
description: 在 Kubernetes 上托管部署或纳管已有 SeaTunnel 常驻集群，检查外部 ConfigMap、监控端点和资源边界。
---

**Kubernetes Session** 在目标命名空间运行常驻 SeaTunnel `StatefulSet`，多作业共享资源。前置准备是已接入 [Kubernetes 主机](../hosts/kubernetes)，私仓已配置 [镜像仓库](../../packages-plugins/package-management#镜像仓库)。`docker.io` 已预置。

## 创建或纳管

- **托管部署**：**集群管理** → **创建集群** → **部署 Session 集群** → 切到 **Kubernetes**。STX 部署 `StatefulSet`、Service、ConfigMap 和 `stx-java-proxy`。
- **纳管已有**：**集群管理** → **注册集群** → **Kubernetes**。按命名空间扫描已有工作负载，读取挂载关系和外部 ConfigMap，回填配置与指标端口。纳管时只额外管理 `stx-java-proxy`。

![创建集群向导：切换部署环境为 Kubernetes，选择集群架构、容器镜像和拉取凭据](/img/screenshots/55-k8s-session-wizard.png)

![Kubernetes 纳管结果中的外部 ConfigMap 配置体检](/img/screenshots/existing-cluster-k8s-adoption-zh.png)

### 已有集群的配置体检

纳管发现会按工作负载的实际挂载关系检查两个文件。容器参数中的 `-Dhazelcast.config=...` 优先于角色文件名。

| 角色 | 默认检查文件 | 体检内容 |
| :--- | :--- | :--- |
| Master | `hazelcast-master.yaml` | Hazelcast REST、`CLUSTER_WRITE`、`DATA` |
| Worker | `hazelcast-worker.yaml` | Hazelcast REST、`CLUSTER_WRITE`、`DATA` |
| Hybrid | `hazelcast.yaml` | Hazelcast REST、`CLUSTER_WRITE`、`DATA` |
| 所有角色 | `seatunnel.yaml` | `seatunnel.engine.telemetry.metric.enabled`，以及适用版本的 HTTP REST V2 设置 |

体检只读外部 ConfigMap 中实际挂载的键。结果显示 **配置正常**、**配置需检查** 或 **未检查**。如果 ConfigMap 不存在、键名不匹配、YAML 无法解析或 STX 无权读取，结果会降为 **未检查**，并提示核对 ConfigMap 名称、键名、YAML 格式和读取权限。工作负载发现仍可继续，STX 不会因为这项检查修改或覆盖用户的 ConfigMap。

### 外部 ConfigMap 最小配置

下面的内容需要放在工作负载实际挂载的 ConfigMap 数据键中。键名通常是 `hazelcast-master.yaml`、`hazelcast-worker.yaml`、`hazelcast.yaml` 和 `seatunnel.yaml`，以工作负载的 `volumes`、`volumeMounts` 以及 `subPath` 为准。

Hazelcast 文件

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

`seatunnel.yaml`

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

SeaTunnel `2.3.9` 及以上版本支持 HTTP REST V2。低于 `2.3.9` 的版本仍需要打开 `telemetry.metric.enabled`，但不要求 HTTP REST V2 配置。`8080` 是固定端口示例，若工作负载使用其他端口，要按实际端口配置 Service、网络规则和自检命令。

### 不可读时的自检

先确认 STX 使用的 Kubernetes 凭据能读取 ConfigMap，再读取对应数据键。下面命令中的名称和命名空间要替换成实际值。

```bash
kubectl auth can-i get configmap/<configmap-name> -n <namespace>
kubectl get configmap <configmap-name> -n <namespace> \
  -o go-template='{{index .data "hazelcast-master.yaml"}}'
kubectl get configmap <configmap-name> -n <namespace> \
  -o go-template='{{index .data "seatunnel.yaml"}}'
```

如果实际角色是 Worker 或 Hybrid，把第一个命令中的键名换成 `hazelcast-worker.yaml` 或 `hazelcast.yaml`。确认 Pod 名称和指标端口后，再从 Pod 内检查指标。

```bash
kubectl get pods -n <namespace> -o wide
kubectl exec -n <namespace> <pod-name> -- \
  curl -fsS --max-time 5 'http://127.0.0.1:8080/metrics' | grep node_state
```

STX 可能通过 Pod 端点逐个采集，也可能在集群外通过 Master Service 采集，取决于 Kubernetes 主机的访问方式和权限。命令中的 `8080`、路径和 Pod 名称都要替换成工作负载实际暴露的指标端点。外部 ConfigMap 由集群管理员在 Kubernetes 侧维护，STX 的纳管流程只负责读取和显示体检结果。

## 关键默认值和注意点

| 项 | 默认值和约束 |
| :--- | :--- |
| **端口** | Master HTTP `8080`，Hazelcast `5801`，`stx-java-proxy` `18080` |
| **内存和 JVM 堆** | 容器内存下限 `256 MB`。堆留空时默认取容器内存的 `75%`，`Xms = Xmx`。自定义上限为 `80%` |
| **镜像拉取凭据** | 默认自动选择公开免密、ServiceAccount 已绑定的 Secret，或在权限允许时自动同步已登记仓库的 Secret。也可指定已有 Secret |
| **Checkpoint / IMAP** | `LOCAL_FILE` 会随 Pod 重建丢失。需要保留位点时使用 `S3`、`OSS` 或 `HDFS` |
| **`stx-java-proxy`** | 独立 1 副本 Deployment，负责工作台 DAG、测连、预览和插件扫描，不承载同步流量。支持托管、复用、外部和禁用 |

## 运维和镜像升级

![K8s 节点页签：查看当前运行镜像，执行滚动重启或调整副本数](/img/screenshots/56-k8s-nodes-panel.png)

- **日常操作**：在集群详情完成扩缩容，Worker 可缩至 `0`，也可以滚动重启、重建单个 Pod、查看或下载 Pod 日志、编辑由 STX 管理的 ConfigMap 并滚动生效，以及代理访问 Master Web UI。
- **已有集群的外部 ConfigMap**：纳管体检只读取外部 ConfigMap。STX 不修改用户的 ConfigMap，也不把体检建议直接写回 Kubernetes。请在 Kubernetes 侧修改后重新发现或重新检查。
- **不可变镜像升级**：插件页只读展示镜像内置连接器。新增插件或升级引擎版本直接通过 **升级镜像** 同步滚动 Master、Worker 和 `stx-java-proxy`。

![升级镜像弹窗：选择目标镜像仓库、镜像名、Tag 与引擎版本滚动更新](/img/screenshots/57-k8s-upgrade-image.png)

- **监控、诊断和时区**：引擎指标按 Pod 或 Master Service 自动采集，具体取决于访问方式。诊断包采集由 STX 管理的配置和 Pod 日志，不涉及 `stx-agent` 线程栈和 JVM Dump。引擎日志默认按 `UTC` 解析，可用 STX Server 环境变量 `STX_SEATUNNEL_TIMEZONE` 覆盖，例如 `Asia/Shanghai`。
- **升级 STX 后的伴生组件同步**：STX 升级后，会按校验和同步托管的 `stx-java-proxy` 和已挂载的预览依赖 ConfigMap。早期创建且尚未挂载 `stx-preview-sink.jar` 的存量集群，需要在维护窗口内手动执行一次 **滚动重启**，以启用工作台数据预览。

## 删除资源边界

单个删除或 **批量删除** 时，默认仅移除登记并清理 `stx-java-proxy`。只有勾选对应选项后才会删除命名空间内的工作负载和 Service，且不会删除外部 PVC 和 Namespace。

| 来源 | 默认（不勾选） | 勾选删除工作负载时 |
| :--- | :--- | :--- |
| **托管部署** | 仅移除登记和 `stx-java-proxy` | 卸载 STX 部署的 StatefulSet、Service、受管 ConfigMap 和私仓 Secret。缺删除权限时缩容至 `0` 并输出清理命令 |
| **纳管已有** | 仅解绑并清理 `stx-java-proxy` | 删除已登记的工作负载和 Master Service，保留外部 ConfigMap 和 PVC |

:::tip 停机或升级前
对关键实时同步作业先做 Savepoint 或暂停，再执行镜像升级、缩容或滚动重启。
:::

## 下一步

- 在 [调试工作台](../../workbench/overview) 切到 **K8s Session** 调试和运行作业
- 查看对应命令行操作：[CLI 命令速查 · Kubernetes](../../architecture/cli-reference#kubernetes-管理)
