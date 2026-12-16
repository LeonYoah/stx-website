---
title: 安装包管理
sidebar_label: 安装包管理
description: 下载、离线导入导出 SeaTunnel 安装包，并管理 Kubernetes 容器镜像仓库。
---

Web UI 进入 **安装包和插件** → **安装包管理**（`/packages`）。

- **物理机 / 虚拟机用户**：在 **在线版本** / **本地安装包** 下载或离线导入 SeaTunnel `.tar.gz` 发行包（连接器 JAR 见 [插件市场](./plugin-marketplace)）。
- **Kubernetes 用户**：直接跳到 [镜像仓库](#镜像仓库) 登记私有容器仓库地址和拉取凭据。

![安装包管理：在线版本与下载入口](/img/screenshots/24-packages.png)

物理机安装包先保存在 **STX Server** 所在机器，再在一键安装或升级集群时由 `stx-agent` 分发到各被纳管主机。

## 为什么需要离线导入 / 导出 {#为什么需要离线导入--导出}

在线下载发行包和连接器依赖外网镜像；STX 安装机处于离线内网时，通过页头 **离线导入 / 导出** 在有网机和无网机之间搬运资产：

| 页签 | 作用 |
| :--- | :--- |
| **导入** | 按文件名自动识别离线资产包或单个官方 `*-bin.tar.gz`；需补传源码包或自定义版本号时展开 **完整上传表单** |
| **导出** | 把当前本地仓已有的安装包和插件打成 `stx-seatunnel-offline-*.tar.gz` |

:::note
无网环境安装控制面本身仍需准备 **STX 离线安装包**（见 [部署方式 · 离线安装](../get-started/deployment-options#离线安装)），它和本页的 SeaTunnel 资产包不能互相替代。
:::

## 在线版本、本地安装包和镜像仓库

| 页签 | 做什么 |
| :--- | :--- |
| **在线版本** | 查看镜像可用发行版，点击 **下载到服务器** 拉取；页头标出 **推荐版本**，下载弹窗可选镜像源并勾选 **同时下载源码包** |
| **本地安装包** | 管理已下载或导入的 `.tar.gz` 包，支持删除或补齐源码包 |
| **镜像仓库** | 登记 Kubernetes 部署和升级所需的容器镜像仓库地址、默认镜像路径和拉取凭据 |

## 离线导入

打开 **离线导入 / 导出** → **导入**，选择 `.tar.gz` 文件：

| 文件名 | 识别为 | 导入结果 |
| :--- | :--- | :--- |
| `stx-seatunnel-offline-{版本}.tar.gz` | 离线资产包 | 写入本地安装包，并同步导入包内插件 |
| `apache-seatunnel-{版本}-bin.tar.gz` | 单个官方安装包 | 只写入本地安装包，**不含**连接器插件 |

## 离线导出（资产包） {#离线导出资产包}

打开 **离线导入 / 导出** → **导出**。打包只包含本地仓已有文件，不会自动从外网拉取。

### 有网侧准备

1. 启动一台可访问外网镜像的 STX（可复用现有环境）。
2. 在本页把目标版本 **下载到服务器**（或上传官方 bin）。
3. （可选）到 [插件市场](./plugin-marketplace) 将同版本连接器和依赖下载到本地。
4. 点击 **导出** → 选择版本 → 按需勾选 **包含本地插件** → **打包并下载**。
5. 另按 [离线安装](../get-started/deployment-options#离线安装) 准备 **STX 离线安装包**，一并拷贝到内网机器。

CLI 导出命令：

```bash
stx package offline-bundle create <version> --include-plugins --confirm
stx package offline-bundle download <bundle-id> --file ./stx-seatunnel-offline.tar.gz
```

### 无网侧导入

1. 解压 STX 离线安装包并执行 `sudo ./install.sh` 启动 STX。
2. 在 **离线导入 / 导出 → 导入** 上传有网侧导出的 SeaTunnel 资产包；如果文件已拷贝到服务端 `offline-bundles/` 目录，也可直接在界面点 **本地导入**。
3. 待安装包和插件出现在本地列表后，即可一键部署集群或安装插件；确保被纳管物理机 / 虚拟机已预装匹配版本的 JDK（`2.3.x` 推荐 JDK 8 / 11，`3.1.x` 至少 JDK 11）。

CLI 导入命令（大包上传建议调大 `STX_TIMEOUT`）：

```bash
# 通过 HTTP 上传导入
STX_TIMEOUT=10m stx package offline-bundle import ./stx-seatunnel-offline-2.3.13.tar.gz --confirm

# 直接导入已放入服务端 offline-bundles 目录的资产包
stx package offline-bundle import --local stx-seatunnel-offline-2.3.13.tar.gz --confirm
```

### 资产包结构

导出的 `stx-seatunnel-offline-2.3.13.tar.gz` 由 STX 按清单自动导入，一般无需手动解压：

```text
stx-seatunnel-offline-2.3.13/
├── MANIFEST.json                          # format: stx-seatunnel-offline-bundle/v1
├── packages/
│   ├── apache-seatunnel-2.3.13-bin.tar.gz # 必有
│   └── apache-seatunnel-2.3.13-src.tar.gz # 可选
└── plugins/
    └── 2.3.13/                            # 可选（勾选包含本地插件时）
        ├── connectors/                    # 连接器 JAR
        ├── metadata/                      # 插件元数据
        └── plugins/                       # 附属依赖（如 JDBC 驱动）
```

`MANIFEST.json` 字段 `format` 为 `stx-seatunnel-offline-bundle/v1`，导入后由 STX 自动落盘，一般无需手动解压。

## 弱网手工放盘和手动下载源 {#弱网手工放盘和手动下载源}

如果浏览器上传大体积安装包超时，或不方便额外准备联网 STX 导出资产包，可以直接下载官方包并用 `scp` 放到 STX 安装机目录，或在弹窗里展开折叠的手工放入指引查看当前生效路径和 CLI 命令。

| 资产类型 | 服务端默认目录（Docker 宿主机挂载路径） | 严格命名格式 | 放盘后操作或 CLI 命令 |
| :--- | :--- | :--- | :--- |
| SeaTunnel 安装包和源码包 | `/opt/stx/lib/packages`<br/>（对应 `config.yaml` 中 `storage.packages_dir`，Docker：`./data/stx-lib/packages`） | `apache-seatunnel-<版本>-bin.tar.gz`<br/>`apache-seatunnel-<版本>-src.tar.gz` | 放入后在 **本地安装包** 刷新即可识别，同时自动惰性提取包内内置连接器；也可执行 `STX_TIMEOUT=10m stx package upload ./apache-seatunnel-2.3.13-bin.tar.gz --version 2.3.13 --confirm` |
| SeaTunnel 离线资产包 | `/opt/stx/lib/offline-bundles`<br/>（和 `packages_dir` 同级，Docker：`./data/stx-lib/offline-bundles`） | `stx-seatunnel-offline-<版本>.tar.gz` | 在 **离线导入 / 导出 → 导入** 选中服务器本地文件导入，或执行 `stx package offline-bundle import --local stx-seatunnel-offline-2.3.13.tar.gz --confirm` |

手动下载官方 SeaTunnel 安装包可选以下镜像（以 `2.3.13` 为例）：

- **Apache 归档站**：`https://archive.apache.org/dist/seatunnel/2.3.13/apache-seatunnel-2.3.13-bin.tar.gz`
- **阿里云镜像**：`https://mirrors.aliyun.com/apache/seatunnel/2.3.13/apache-seatunnel-2.3.13-bin.tar.gz`
- **华为云镜像**：`https://mirrors.huaweicloud.com/apache/seatunnel/2.3.13/apache-seatunnel-2.3.13-bin.tar.gz`

仅放盘单个 `*-bin.tar.gz` 只含运行包内置连接器，其余连接器和 JDBC 驱动请见 [插件市场 · 离线手工放盘](./plugin-marketplace#离线手工放盘和-cli-上传)。

## 镜像仓库 {#镜像仓库}

切到 **镜像仓库** 页签，管理 Kubernetes 集群使用的容器镜像仓库。**新增、编辑和删除仅管理员可用**，普通用户只读。

![镜像仓库页签：切换到镜像仓库列表，点击注册仓库添加私有仓库](/img/screenshots/54-container-registries.png)

- 系统预置 `docker.io`（默认镜像路径 `apache/seatunnel`），地址不可删除，可补充 Docker Hub 账号密码以防匿名限流。
- 点击 **注册仓库** 添加 Harbor 或自建 Registry，点击列表行可编辑并 **测试连接**。

| 字段 | 说明 |
| :--- | :--- |
| **仓库地址** | 仅填 `host[:port]`（如 `harbor.example.com` 或 `192.168.49.4:5000`），不带协议或路径 |
| **默认镜像名（可选）** | 仅填路径（如 `bigdata/seatunnel`），部署或升级选中该仓库时自动预填并拉取 Tag |
| **用户名 / 密码（可选）** | 留空表示匿名仓库；密码加密存储不回显，编辑留空保持原密码 |

部署或升级 Kubernetes 集群时，**镜像拉取凭据** 默认采用 **自动** 策略：若 ServiceAccount 已绑定 Secret 则直接复用，否则按仓库凭据在具备权限时自动代建同步；也可手动切换为 **集群全局免密** 或 **指定已有 Secret**（见 [Kubernetes Session](../host-cluster/clusters/k8s-session)）。

## 和集群安装、升级的关系

| 场景 | 要求 |
| :--- | :--- |
| **一键安装 · 在线** | 本地缺少目标版本时，安装向导会按需下载 |
| **一键安装 · 离线** | **本地安装包** 中必须已有目标版本 |
| **集群升级** | 升级前需在本地备齐目标版本安装包 |

节点默认安装路径形如 `/opt/seatunnel-{版本}`。

## 下一步

- 为物理机集群下载连接器和 JDBC 驱动：[插件市场](./plugin-marketplace)
- 开始部署或升级集群：[Standalone 集群](../host-cluster/clusters/standalone) / [Kubernetes Session](../host-cluster/clusters/k8s-session)
