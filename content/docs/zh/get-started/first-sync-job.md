---
title: 10 分钟跑通第一条同步作业
sidebar_label: 10 分钟跑通第一条作业
description: 从空环境到跑通第一条 SeaTunnel 同步作业的端到端操作路径：接入主机、准备集群、预览数据并发布运行。
---

安装并登录 STX 后，按下面 5 步即可跑通第一条 SeaTunnel 同步作业。整个流程只需一台测试机（也可复用 STX 安装机本身）。

## 1. 接入一台底座主机

STX 先管理底层运行环境，再在其上运行 SeaTunnel 集群：

- **物理机 / 虚拟机**：在左侧进入 **主机管理**，点击 **新建主机** 登记机器 IP；保存后点击 **安装 Agent**，把页面生成的安装命令复制到目标机执行。几秒后状态变为 **在线**，即完成 `stx-agent` 接入。详见 [物理机 / 虚拟机](../host-cluster/hosts/physical-vm)。
- **Kubernetes**：若通过 Helm 安装 STX，默认已自动登记本集群为 `local` 主机；外部 Kubernetes 集群可在 **主机管理** 上传 kubeconfig 或 Token 接入。详见 [Kubernetes 主机](../host-cluster/hosts/kubernetes)。

## 2. 准备 SeaTunnel 集群

进入 **安装包管理** 和 **集群管理**，把计算集群就绪：

1. **物理机 / 虚拟机路径**：先在 **安装包管理** 在线下载或上传一个 SeaTunnel 安装包（例如 `2.3.x` 或 `3.x`），再到 **集群管理 → 创建集群**，选择刚接入的在线主机，按向导完成预检和部署；若机器上已有现成的 SeaTunnel 目录，也可以直接选「发现现有集群」纳管。详见 [Standalone 集群](../host-cluster/clusters/standalone)。
2. **Kubernetes 路径**：在 **集群管理** 直接创建 **Kubernetes Session** 集群（输入镜像和副本数，或接入已有命名空间中的集群）。详见 [Kubernetes Session](../host-cluster/clusters/k8s-session)。

等集群状态显示为 **运行中** 后，再进入下一步。

## 3. 在工作台新建同步作业

在左侧进入 **同步工作台**，新建一条作业并关联刚才准备好的集群：

1. 在左侧目录树新建一个作业，顶部选择目标集群。
2. 如果只是快速验证链路，点击编辑器上方的插件模板（或直接写入下方 `FakeSource → Console` 示例），零外部数据库依赖即可跑通。

```hocon
env {
  job.mode = "BATCH"
}

source {
  FakeSource {
    row.num = 20
    schema = {
      fields {
        id = "bigint"
        name = "string"
        amount = "double"
      }
    }
  }
}

sink {
  Console {}
}
```

如果要同步真实数据库（如 MySQL 到 Doris / ClickHouse），在 **插件市场** 确认对应 Connector 和 JDBC 驱动已安装到目标集群，再替换为真实数据源配置。

## 4. 校验、测连并预览数据

在工作台保存草稿后，按顺序做上线前检查（草稿和线上发布版本彼此隔离）：

1. **校验配置**：检查 HOCON 语法、字段引用和必填参数。
2. **测试连接**：使用真实数据源时，直接由目标集群节点探测库表连通性，不必手工登录主机测端口。
3. **预览数据和 DAG**：点击 **预览** 抽取少量样本数据（最多 100 行）并查看数据源到目标表的 DAG 链路，确认字段映射无误。

![作业调试工作台：HOCON 编辑器与底部 100 行数据预览](/img/screenshots/48-workbench-preview.png)

## 5. 发布版本并提交运行

1. 点击 **发布**，将当前草稿冻结为一个不可变的正式版本。
2. 点击 **提交运行**，把已发布版本下发到目标 SeaTunnel 集群。
3. 切换到 **作业监控** 查看实时状态、写入速率、累计行数和完整作业日志；如果启用了内置监控，还可以直接查看吞吐趋势图。

![作业监控与实时吞吐趋势](/img/screenshots/01-dashboard.png)

## 下一步

- 深入了解变量管理、版本回滚和草稿发布机制：[调试工作台](../workbench/overview)
- 将已发布的作业接入生产定时调度：[DolphinScheduler 调度](../workbench/dolphin-scheduler)
- 按需安装 100+ 连接器和驱动：[插件市场](../packages-plugins/plugin-marketplace)
- 配置集群和作业异常告警：[告警中心](../alerts-diagnostics/alert-center)
