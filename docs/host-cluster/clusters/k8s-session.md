---
title: Kubernetes Session（常驻集群）
sidebar_label: Kubernetes Session
description: 在 Kubernetes 上托管部署或纳管已有 SeaTunnel 常驻集群，了解默认配置、镜像升级和删除边界。
---

**Kubernetes Session** 在目标命名空间运行常驻 SeaTunnel `StatefulSet`，多作业共享资源。前置准备：已接入 [Kubernetes 主机](../hosts/kubernetes)，私仓已配置 [镜像仓库](../../packages-plugins/package-management#镜像仓库)（预置 `docker.io`）。

## 创建或纳管

- **托管部署**：**集群管理** → **创建集群** → **部署 Session 集群** → 切到 **Kubernetes**，由 STX 部署 `StatefulSet`、Service、ConfigMap 和 `stx-java-proxy`。
- **纳管已有**：**集群管理** → **注册集群** → **Kubernetes**，按命名空间扫描已有工作负载自动回填（含按 ConfigMap / 端口推断指标端口：`8080` `/metrics` 或 Hazelcast REST `5801`/`5802`），仅额外托管 `stx-java-proxy`。

![创建集群向导：① 部署环境切换为 Kubernetes ② 选择集群架构 ③ 选择容器镜像与拉取凭据](/img/screenshots/55-k8s-session-wizard.png)

### 关键默认值与注意点

| 项 | 默认值与约束 |
| :--- | :--- |
| **端口** | Master HTTP `8080`（始终开启）、Hazelcast `5801`、`stx-java-proxy` `18080` |
| **内存与 JVM 堆** | 容器内存下限 `256 MB`；堆留空时默认取容器内存 **75%**（`Xms = Xmx`），自定义上限 **80%** |
| **镜像拉取凭据** | 默认 **自动**（公开免密 / 复用 SA 已绑 Secret / 有 Secret 权限时自动代建同步），也可指定已有 Secret |
| **Checkpoint / IMAP** | `LOCAL_FILE` 随 Pod 重建丢失；生产请用 `S3` / `OSS` / `HDFS` |
| **`stx-java-proxy`** | 独立 1 副本 Deployment 负责工作台 DAG、测试连接、预览和插件扫描（不承载同步流量）；支持托管 / 复用 / 外部 / 禁用 |

## 运维与镜像升级

![K8s 节点页签：① 滚动重启与调整副本数入口 ② 当前运行镜像与一键复制](/img/screenshots/56-k8s-nodes-panel.png)

- **日常操作**：在集群详情完成扩缩容（Worker 可缩至 `0`）、滚动重启/重建单 Pod、查看或下载 Pod 日志、编辑 ConfigMap 滚动生效，以及代理访问 Master Web UI。
- **不可变镜像升级**：插件页只读展示镜像内置连接器；变更插件或引擎版本直接通过 **升级镜像** 同步滚动 Master/Worker 和 `stx-java-proxy`：

![升级镜像弹窗：选择目标镜像仓库、镜像名、Tag 与引擎版本滚动更新](/img/screenshots/57-k8s-upgrade-image.png)

- **监控、诊断与时区**：引擎指标按 Pod（直连集群网络）或 Master Service（集群外入口）自动采集；诊断包采集 ConfigMap 与 Pod 日志（无 `stx-agent`，自动跳过线程栈与 JVM Dump）；引擎日志时间默认按 `UTC` 解析，可用 STX Server 环境变量 `STX_SEATUNNEL_TIMEZONE`（如 `Asia/Shanghai`）覆盖。

## 删除资源边界

单个删除或 **批量删除** 时，**默认仅移除控制面登记并清理 `stx-java-proxy`**，勾选对应选项后才删除命名空间内的工作负载与 Service（均**绝不删除外部 PVC 和 Namespace**）：

| 来源 | 默认（不勾选） | 勾选删除工作负载时 |
| :--- | :--- | :--- |
| **托管部署** | 仅移除登记和 `stx-java-proxy` | 卸载 STX 部署的 StatefulSet、Service、受管 ConfigMap 与私仓 Secret；缺删除权限时缩容至 `0` 并输出清理命令 |
| **纳管已有** | 仅解绑并清理 `stx-java-proxy` | 删除已登记的工作负载与 Master Service（**保留外部 ConfigMap 与 PVC**） |

:::tip 停机或升级前
对关键实时同步作业先做 Savepoint 或暂停，再执行镜像升级、缩容或滚动重启。
:::

---

下一步：在 [调试工作台](../../workbench/overview) 切到 **K8s Session** 调试和运行作业；命令行见 [STX CLI · Kubernetes](../../architecture/cli#kubernetes)。
