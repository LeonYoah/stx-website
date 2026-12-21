---
title: Kubernetes Application（按作业隔离）
sidebar_label: Kubernetes Application
description: 定义 Kubernetes Application 模板，按作业动态拉起独立引擎 Pod 并在结束后自动回收。
---

**Kubernetes Application** 不常驻引擎节点，而是先创建 **Application 模板**。提交作业时动态拉起专属 Master Job 和 Worker Pod，作业结束后按 TTL 自动回收。

**前置条件**：已接入 **Kubernetes ≥ 1.22** 主机（[Kubernetes 主机](../hosts/kubernetes)），控制面已开启 **支持 K8s Application 作业**（Helm 开启 `--set rbac.allowApplication=true`），并在目标命名空间准备好独立引擎账号（默认 `seatunnel-application`）。

## 1. 创建 Application 模板

入口：**集群管理** → **创建集群** → **新建 Kubernetes Application 模板**。

![新建 Application 模板：选择引擎账号并执行预检，分别核验 STX 控制面权限和 SeaTunnel 引擎运行权限](/img/screenshots/59-k8s-app-template.png)

提交前预检分为 **STX 控制面权限** 和 **SeaTunnel 引擎运行权限** 两栏；任一栏缺权时可直接展开补权命令，执行后重新预检。Application 模板下 `stx-java-proxy` 为必选托管组件，用于在 0 作业状态下支撑工作台校验、DAG 解析和存储探活。

### 关键默认值和边界

| 项 | 默认值和注意点 |
| :--- | :--- |
| **默认配额** | Master 固定单 Pod（`1` 核 / `2048 MB`）；Worker 默认 `1` 副本（`1` 核 / `2048 MB`，单 Worker `2` Slot），可在工作台按任务覆写 |
| **指标协议（`3.1.0`）** | `3.1.0` 默认开启 `5801` REST V1 采集指标和流程图，无 Basic Auth，需在内网或 NetworkPolicy 内隔离；实时 Checkpoint 监控需更高版本开启 `8080` REST V2 |
| **集群外临时 NodePort** | **集群外入口** 模式默认开启，每次作业创建临时 `<appID>-rest` NodePort 采集运行指标，并在结束后立即回收 |
| **超时和回收** | 单次最长运行时间默认 `0`（不限制，**流任务请保持 `0`**）；作业结束后 Worker 立即清理，Master Pod 默认保留 `3600` 秒后由 K8s TTL 回收，列表记录默认保留 `24` 小时 |
| **作业恢复** | 仅支持按 Checkpoint 恢复（生成新作业 ID）；传入 `restore_mode=savepoint`（CLI 为 `--restore-mode savepoint`）返回 HTTP `400` |

## 2. 管理模板和运行作业

在 **集群管理 → App 模板** 点击 **管理模板** 打开模板抽屉：

![Application 模板管理抽屉：顶部页签切换概要、运行实例、默认配置、插件和代理四个面板](/img/screenshots/60-k8s-app-drawer.png)

- **配置生效范围**：默认沿用镜像内置配置，支持单文件覆盖和恢复默认；修改仅对后续新作业生效，不影响运行中作业。
- **工作台提交**：在 [调试工作台](../../workbench/overview) 切到 **K8s Application** 选择模板，即可测试连接、解析 DAG、按任务覆写资源并提交。因无常驻执行节点，**不支持在线数据预览**。
- **实例隔离和日志诊断**：每次提交会自动记入 **临时 App 集群**（工作台目标下拉自动屏蔽）。作业结束后转为只读，保留指标快照、归档日志和 K8s 事件；失败时自动抓错归组至模板错误中心。
- **删除边界**：删除模板会清理托管 ConfigMap 和 `stx-java-proxy`，不影响历史作业；删除仍在运行的临时实例会同步取消对应 K8s Job，不影响父模板。

## 下一步

- 前往 [调试工作台](../../workbench/overview) 切到 **K8s Application** 提交作业
- 查看对应命令行操作：[CLI 命令速查 · Kubernetes](../../architecture/cli-reference#kubernetes-管理)
