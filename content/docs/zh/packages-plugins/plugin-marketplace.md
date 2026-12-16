---
title: 插件市场
sidebar_label: 插件市场
description: 浏览 SeaTunnel 连接器，下载到本机并一键附带所需依赖，再安装到集群。
---

Web UI 进入 **安装包和插件** → **插件市场**（`/plugins`），用于浏览 SeaTunnel 连接器、下载 JAR 和附属依赖到 **STX Server**，再一键推送安装到指定物理机集群。

![插件市场：可用插件与筛选](/img/screenshots/07-plugins.png)

工作台里的连接器参数模板和补全读取的是**集群上已安装的插件**；缺少连接器时先在本页下载并安装到集群。离线环境请在有网侧先下载插件，再到 [安装包管理](./package-management#离线导出资产包) 一并导出离线资产包。

## 可用插件和本地插件

| 页签 | 做什么 |
| :--- | :--- |
| **可用插件** | 从官方目录浏览连接器，支持按名称搜索，按 SeaTunnel 版本、分类和镜像筛选，支持 **一键下载全部** |
| **本地插件** | 查看已下载到本机的连接器和已安装集群，支持勾选 **批量安装**、单条管理或删除（可选同时从集群卸载） |

| 卡片信息 | 说明 |
| :--- | :--- |
| **安装准备** | 标明 **无需额外依赖**、**需选择场景** 或 **自动依赖已就绪** |
| **下载 / 安装** | 尚未下载到本地时先下载；已缓存到本地后可直接安装到集群 |

Transform 能力一般已内置在 SeaTunnel 安装包的 `seatunnel-transforms-v2.jar` 中，**不必在插件市场单独下载**。

## 附属依赖（一键带上驱动）

不少连接器除自身 JAR 外还需要 JDBC 驱动等附属库。打开插件详情并切到 **附属依赖**：

| 情况 | 做法 |
| :--- | :--- |
| 显示 **需选择场景**（如 Jdbc） | 在 **选择数据源场景** 勾选 MySQL、Oracle 等，系统自动附带驱动，再点 **下载** |
| 显示 **自动依赖已就绪**（如 Hive） | 确认 **当前生效的系统标准依赖** 后直接 **下载** |
| 官方模板未覆盖的特殊版本 | 切到 **自定义驱动** 自行补充；需要时可先禁用系统标准依赖 |

![Jdbc：选择数据源场景后自动附带依赖](/img/screenshots/25-plugin-deps-profile.png)

![Hive：自动依赖已就绪时可直接下载](/img/screenshots/26-plugin-deps-ready.png)

勾选场景后，列表会展示对应驱动的 Group ID、Artifact ID、版本和目标目录（如 `plugins/connector-hive`）。下载时会把连接器和附属依赖一并下载到本机，安装到集群时一并分发。

## 先下载，再安装到集群

1. 在 **可用插件** 选择和目标集群一致的 SeaTunnel **版本**。
2. 若提示 **需选择场景**，先在 **附属依赖** 中选好数据源场景。
3. 点击 **下载**（默认缓存于相对 STX Server 工作目录的 `./lib/plugins`），可在 **本地插件** 查看进度。当前镜像下载失败（如 403）时会自动切换其他镜像。
4. 在 **本地插件** 点击 **管理插件** / **安装到集群**，选择版本匹配的集群。
5. 若包含 `lib` 类依赖，界面会提示安装后 **立即重启** 集群使其生效。

安装完成后，连接器 JAR 会写入节点 SeaTunnel 目录下的 `connectors/`，部分依赖写入 `lib/` 或 `plugins/` 子目录；节点上的 `stx-java-proxy` 会自动加载这些 JAR 供工作台探测表结构。

## 离线手工放盘和 CLI 上传 {#离线手工放盘和-cli-上传}

无网环境若未通过[离线资产包](./package-management#离线导出资产包)一并搬运插件，也可以把手工下载的 JAR 放到 STX 安装机对应目录。**本地插件** 页签和 **自定义驱动** 弹窗内均提供折叠指引，展示当前生效的 `plugins_dir` 路径（默认 `/opt/stx/lib/plugins`，Docker 宿主机 `./data/stx-lib/plugins`）和命名规则：

| JAR 类型 | 服务端目录和命名规则 | 放盘后如何生效 |
| :--- | :--- | :--- |
| 连接器 JAR | `<plugins_dir>/<版本>/connectors/<artifactId>-<版本>.jar` | 实时扫盘识别；`scp` 放入后在 **本地插件** 点击 **刷新** 即可显示和安装到集群 |
| 标准附属依赖（如 JDBC / Hive 驱动） | `<plugins_dir>/<版本>/plugins/<plugin-mapping>/<artifactId>-<依赖版本>.jar`（2.3.12 及以上）<br/>或 `<plugins_dir>/<版本>/lib/<artifactId>-<依赖版本>.jar` | 安装对应连接器时按规则一并校验和分发（`plugin-mapping` 对应连接器目录名，例如 `connector-hive`） |
| 自定义驱动 JAR | 依赖平台元数据登记，**仅复制文件无法自动识别** | 在 STX 安装机通过 CLI 上传（大包建议设 `STX_TIMEOUT=5m`）：`STX_TIMEOUT=5m stx plugin dependency upload jdbc ./mysql-connector-j-8.0.33.jar --seatunnel-version 2.3.13 --confirm` |

手工下载连接器或 JDBC 驱动 JAR 可从以下 Maven 仓库获取：

- **Maven Central**：`https://repo1.maven.org/maven2`
- **阿里云 Maven**：`https://maven.aliyun.com/repository/public`
- **华为云 Maven**：`https://repo.huaweicloud.com/repository/maven`

## Kubernetes 集群的插件边界

Kubernetes 集群遵循不可变镜像原则，**不支持**从插件市场向运行中的容器动态安装或卸载插件。

![K8s 插件页签：只读展示镜像内置连接器，需通过升级镜像变更](/img/screenshots/58-k8s-plugins-readonly.png)

- 在 Kubernetes Session 集群详情的 **插件** 页签，或 Application 模板的 **管理模板 → 插件和代理** 面板，系统经 `stx-java-proxy` 扫描并**只读展示**当前镜像内包含的连接器。
- 新增或更换连接器时，先构建包含所需插件的新镜像 Tag，再在集群详情执行 **升级镜像** 滚动更新（见 [Kubernetes Session · 运维和镜像升级](../host-cluster/clusters/k8s-session#运维和镜像升级)）。

## 下一步

- 管理 SeaTunnel 发行包、离线资产包和镜像仓库：[安装包管理](./package-management)
- 回到集群部署和升级：[集群管理](../host-cluster/cluster-management)
- 在工作台使用刚安装的连接器编写任务：[调试工作台](../workbench/overview)
