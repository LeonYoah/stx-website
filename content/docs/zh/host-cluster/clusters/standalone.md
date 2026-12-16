---
title: 物理机 / 虚拟机集群（Standalone）
sidebar_label: 物理机 / 虚拟机（Standalone）
description: 在 Linux 主机上纳管已有 SeaTunnel、一键安装集群、配置合并升级和日常运维。
---

面向已安装 `stx-agent` 的 [物理机 / 虚拟机](../hosts/physical-vm)。默认端口：Master 通信 `5801`、HTTP API `8080`、Worker 通信 `5802`。

## 纳管已有进程

入口：**集群管理** → **注册集群**。创建集群并添加节点后，在主机或节点上触发进程发现绑定即可。同机多进程时注意核对角色和端口，避免把 Worker 绑到 Master 记录。

## 一键安装

先在 [安装包管理](../../packages-plugins/package-management) 准备安装包（在线安装也可按需拉取），连接器见 [插件市场](../../packages-plugins/plugin-marketplace)。入口：**集群管理** → **创建集群** → **部署 Session 集群**（物理机 / 虚拟机）。

![创建集群向导中的安装配置与 JDK 路径](/img/screenshots/40-cluster-install-config.png)

环境预检会自动校验 `stx-agent`、端口、安装目录权限和目标版本 JDK 要求（例如 2.3.13 推荐 JDK 8/11，3.1.0 至少需 JDK 11、推荐 11/17）。JDK 24 及以上无法启动 SeaTunnel，预检会直接判定失败，请改用 JDK 8 / 11 / 17 / 21。安装配置里的堆内存单位为 MB（例如 `2048`），可填 512–131072，且须小于主机总内存：

![环境预检通过：stx-agent 在线、端口可用、安装目录可创建、Java 11 受支持](/img/screenshots/46-cluster-precheck.png)

## 版本升级和配置合并

入口：集群详情 **运维 → 升级**，按 **准备升级 → 配置合并 → 执行升级** 三步推进。系统会先预检安装包和目标节点 JDK，再自动对比旧版本和新版本配置；**冲突行由人工明确选择**采用旧值或新值；各节点配置不同时按 **变体** 分组合并，也可点 **统一变体** 合成一份。升级完成后合并结果会回写集群配置，全部确认后才生成并执行升级计划：

![配置差异处理：文件列表与三栏合并](/img/screenshots/28-upgrade-config-merge.png)

![升级执行：步骤树与日志面板](/img/screenshots/30-upgrade-execute.png)

:::tip 升级或停机前
对关键实时同步作业先做 Savepoint 或暂停，便于恢复位点。
:::

## 日常运维

在集群详情可完成整集群或单节点启停、日志拉取、加删节点、进程守护和运行时管理。节点列表中的 Master 节点会标注 **活跃** / **备用**。节点运行中或安装中时不能删除节点或集群，需先停止；删除只移除平台记录并停止进程，默认不卸载 stx-agent，也不删除节点安装目录：

![集群详情总览与六个管理页签](/img/screenshots/49-cluster-detail.png)

## 下一步

- 前往 [调试工作台](../../workbench/overview) 编写和运行同步作业
- 按需安装连接器和驱动：[插件市场](../../packages-plugins/plugin-marketplace)
