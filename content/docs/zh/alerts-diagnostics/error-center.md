---
title: 错误中心
sidebar_label: 错误中心
description: 按错误指纹聚合 SeaTunnel ERROR 日志并按频次筛选；命中排障经验库时直接显示「已有方案」。
---

Web UI 进入 **告警和诊断** → **诊断中心** → **错误**（`/diagnostics`）。同页可切到 [巡检和诊断报告](./diagnostic-report) 和 [排障经验库](./troubleshooting-memory)。

![错误组和已有方案标记](/img/screenshots/20-error-groups.png)

## 查看错误组

| 列 | 说明 |
| :--- | :--- |
| **错误组** | 按异常指纹聚合后的摘要 |
| **已有方案** | 排障经验库中存在匹配方案时自动显示 |
| **异常类 / 来源节点** | 如 `java.sql.SQLException` 及对应主机和节点 |
| **出现次数 / 最近出现** | 累计出现次数和最近发生时间 |

:::tip
看到 **已有方案** 标记时，先点开详情核对日志样本是否一致，再按匹配方案处理。
:::

列表支持按频次筛选：**高频严重**（≥10）、**中频预警**（3～9）、**低频偶发**（<3），也支持按集群、摘要、异常类或来源文件搜索。点击 **详情** 查看完整堆栈样本和上下文。

## 哪些错误会被采集

| 集群类型 | 采集方式 |
| :--- | :--- |
| **物理机 / 虚拟机** | `stx-agent` 增量扫描节点 SeaTunnel 日志中的 `ERROR` / `FATAL`，上报后按指纹归组（需 `stx-agent` 在线） |
| **Kubernetes Session / Application** | STX Server 每 15 秒经 Kubernetes API 轮询运行中 Session Pod 和活跃/近期（30 分钟内）App Pod 日志，提取 `ERROR` / `FATAL` 和 JVM 异常归组；App 失败时即时补采并归入父模板 |

未写入引擎日志的异常不会出现在错误中心。

## 下一步

- 命中「已有方案」或记录新解法：[排障经验库](./troubleshooting-memory)
- 需要拉取配置、指标和线程栈做综合排查：[巡检和诊断报告](./diagnostic-report)
- 用命令行批量排查：[CLI 命令速查](../architecture/cli-reference)
