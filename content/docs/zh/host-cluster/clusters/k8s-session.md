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

### 已有集群的配置体检

选择 Kubernetes 主机和命名空间，点击 **扫描集群**，再选中发现的集群。点击 **指标采集可能未开启** 等提示或底部的 **查看详情**，核对工作负载、ConfigMap 名称和键名。展开 **建议修改的 YAML** 查看配置片段。

![注册 Kubernetes 集群时只读检查外部 ConfigMap 中的 seatunnel.yaml](/img/screenshots/62-k8s-adopt-precheck.png)

纳管发现会按工作负载的实际挂载关系检查两个文件。容器参数中的 `-Dhazelcast.config=...` 优先于角色文件名。

| 角色 | 默认检查文件 | 体检内容 |
| :--- | :--- | :--- |
| Master | `hazelcast-master.yaml` | Hazelcast REST、`CLUSTER_WRITE`、`DATA` |
| Worker | `hazelcast-worker.yaml` | Hazelcast REST、`CLUSTER_WRITE`、`DATA` |
| Hybrid | `hazelcast.yaml` | Hazelcast REST、`CLUSTER_WRITE`、`DATA` |
| 所有角色 | `seatunnel.yaml` | `seatunnel.engine.telemetry.metric.enabled`，以及适用版本的 HTTP REST V2 设置 |

STX 仅读取挂载的外部 ConfigMap。体检结果不影响发现和注册。`stx config cluster repair` 不适用于 Kubernetes，STX 不会改写外部 ConfigMap。

| 结果 | 下一步 |
| :--- | :--- |
| **配置正常** | 两个文件均通过检查，核对发现的端口和指标路径 |
| **指标采集可能未开启** 等功能提示 | 核对缺失、已关闭或需要确认的设置。在 Kubernetes 中修改挂载的 YAML，滚动重启工作负载后重新扫描 |
| **无法读取配置** | 检查 ConfigMap 名称、键名、YAML 格式和读取权限 |
| **未检查** | 未收到完整结果且没有已知问题时，手动核对工作负载的挂载关系 |

体检从镜像标签识别 SeaTunnel 版本。版本无法识别时会跳过 HTTP REST V2 检查，请先核实实际版本。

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

使用与 STX 相同的 Kubernetes 身份检查挂载、读取权限和键名。以下示例使用 `seatunnel` 命名空间、`session-worker` 工作负载和 `session-config`，请替换为实际名称。查询 ConfigMap 的命令只列出 `data` 中的键名。

```bash
kubectl get statefulset session-worker -n seatunnel \
  -o jsonpath='{.spec.template.spec.containers[*].volumeMounts}'
kubectl auth can-i get configmap/session-config -n seatunnel && \
  kubectl get configmap session-config -n seatunnel \
  -o go-template='{{range $k, $v := .data}}{{println $k}}{{end}}'
```

### 确认指标端点

Kubernetes Session 按工作负载配置、容器和 Service 端口确定采集地址。若发现时读到 `seatunnel.yaml` 已启用 HTTP，Master 和 Worker 都可使用配置的 HTTP 端口和 `/metrics`。使用 Hazelcast REST 时，按各角色实际端口检查 `/hazelcast/rest/instance/metrics`。无法读取配置时，核对自动推断的端口和路径。

以下两条 `curl` 分别演示 HTTP 和 Hazelcast。选用与发现结果匹配的一条，替换 Pod 名、端口和路径，在装有 `curl` 的容器中执行。

```bash
kubectl get pods -n seatunnel -o wide
kubectl exec -n seatunnel session-master-0 -- \
  curl -fsS --max-time 5 'http://127.0.0.1:8080/metrics' | grep node_state
kubectl exec -n seatunnel session-worker-0 -- \
  curl -fsS --max-time 5 'http://127.0.0.1:5802/hazelcast/rest/instance/metrics' | grep node_state
```

Pod 内返回 `node_state` 后，再检查 STX 到采集地址的访问权限。STX 可逐个采集 Pod，从集群外访问且缺少 Pod 代理权限时会尝试通过 Master Service 采集。需要修改配置时，由管理员在 Kubernetes 中更新外部 ConfigMap，手动滚动重启相关工作负载，再逐个确认指标。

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
