---
title: 部署方式和安装参数
sidebar_label: 部署方式和参数
description: 离线安装、Docker Compose、单容器、Kubernetes Helm、反向代理子路径部署、无 systemd 环境，以及 STX 安装参数、下载线路和常见排查。
---

本页汇总除默认 Linux 一键在线安装外的全部部署形态和高级安装参数。常规单机快速试用请先看 [快速部署](./quick-start)。

## 离线安装 {#离线安装}

在联网机器按目标机架构和 glibc 版本下载对应离线包及 `.sha256` 文件（内含 STX Server、Web UI、同架构 `stx-agent`、`stx-java-proxy-v2.jar` / `v3.jar`、`stx-preview-sink.jar` 和 Node 运行时；**不含 JDK**）：

| 最新版固定别名 | 指定版本文件名格式 | 适用系统 | 判断方式 |
| :--- | :--- | :--- | :--- |
| `stx-offline-linux-amd64.tar.gz` | `stx-v<版本>-linux-amd64-offline.tar.gz` | x86_64，glibc ≥ 2.28（Ubuntu 20.04+ / Debian 10+ / RHEL 8+） | `uname -m` 为 `x86_64`，`ldd --version` ≥ 2.28 |
| `stx-offline-linux-arm64.tar.gz` | `stx-v<版本>-linux-arm64-offline.tar.gz` | aarch64，glibc ≥ 2.28 | `uname -m` 为 `aarch64` |
| `stx-offline-linux-amd64-centos7.tar.gz` | `stx-v<版本>-linux-amd64-centos7-offline.tar.gz` | x86_64，glibc < 2.28（CentOS 7 / RHEL 7） | `ldd --version` 为 2.17 等 |

```bash
# 联网机下载最新版本（示例为 CentOS 7；可替换为上表任意包名或改用其他下载线路）
F=stx-offline-linux-amd64-centos7.tar.gz
U=https://github.com/LeonYoah/stx/releases/latest/download/$F
wget "https://v4.gh-proxy.org/$U"
wget "https://v4.gh-proxy.org/$U.sha256"

# 若需固定指定版本（以 v1.8.0 amd64 为例）：
# F=stx-v1.8.0-linux-amd64-offline.tar.gz
# U=https://github.com/LeonYoah/stx/releases/download/v1.8.0/$F
```

也可自动测速下载（支持 `--version v1.8.0` 指定版本，或 `--print-urls` 只打印 6 条线路的 `wget` 命令方便复制到浏览器或跳板机下载）：

```bash
curl -fsSL https://v4.gh-proxy.org/https://github.com/LeonYoah/stx/releases/latest/download/download-bundle.sh \
  | bash -s -- --variant centos7
```

拷贝到无网机器后校验并安装：

```bash
sha256sum -c stx-offline-linux-amd64-centos7.tar.gz.sha256
tar -xzf stx-offline-linux-amd64-centos7.tar.gz
cd stx-*-offline/
sudo ./install.sh
```

`./install.sh` 支持下方所有通用安装参数（默认从当前离线包安装，无需额外加 `--offline`）。

- **升级已有环境**：Web UI 在线 / 离线增量自升级请下载 `stx-upgrade-*` 升级包（见 [版本升级](./upgrade#获取离线自升级包)），不要直接上传全量 `stx-offline-*` 安装包；需使用全量包升级时直接运行新包里的 `sudo ./install.sh` 覆盖安装，然后同步各被纳管主机组件。
- **混合架构主机**：单架构离线包仅内含同架构 `stx-agent`；若离线环境同时纳管 `amd64` 和 `arm64` 主机，见 [物理机 / 虚拟机 · 混合架构离线环境](../host-cluster/hosts/physical-vm#混合架构离线环境)。
- **离线部署 SeaTunnel**：另备 [SeaTunnel 离线资产包](../packages-plugins/package-management#离线导出资产包)，并在被纳管主机预先安装匹配版本的 JDK（`2.3.x` 推荐 JDK 8 / 11，`3.1.x` 至少 JDK 11）。

## Docker Compose {#docker-compose}

```bash
mkdir -p stx-docker && cd stx-docker
# 中国网络；直连 GitHub 去掉 https://v4.gh-proxy.org/ 前缀，指定版本可将 latest/download 替换为 download/v1.8.0
curl -fsSL https://v4.gh-proxy.org/https://github.com/LeonYoah/stx/releases/latest/download/stx-docker-compose.tar.gz | tar -xz
cd docker && mkdir -p data
# 如需华为云 SWR 镜像源，先执行：cp .env.cn.example .env
# 若被纳管主机不在本机，请将 config.yaml 中的 app.external_url / app.console_url 改为可达 IP
```

| 数据库 | 启动命令 |
| :--- | :--- |
| MySQL（默认） | `docker compose up -d` |
| SQLite | `docker compose -f docker-compose.sqlite.yml up -d` |
| PostgreSQL | `docker compose -f docker-compose.postgres.yml up -d` |

宿主机暴露 `17880` / `17800` / `17890`，内置监控数据位于挂载目录 `data/stx/tsdb`。从旧版升级时执行 `docker compose up -d --remove-orphans` 清理旧监控容器。

### 离线环境 Docker Compose 部署

1. 在有网机器下载 `stx-docker-compose.tar.gz`（推荐按 Tag 固定：`https://github.com/LeonYoah/stx/releases/download/v1.8.0/stx-docker-compose.tar.gz`）和对应版本容器镜像：
   - 必需镜像：`ghcr.io/leonyoah/stx-backend:v1.8.0`、`ghcr.io/leonyoah/stx-frontend:v1.8.0`（或单容器 `stx-all-in-one:v1.8.0`）；中国网络可改从 `swr.cn-east-3.myhuaweicloud.com/stx/` 拉取。
   - 使用内置数据库时还需同步搬运 `mysql:8.4` 或 `postgres:16-alpine`。
2. 通过 `docker save` / `docker load` 导入离线机，或推入内网私有镜像仓库后，在 `docker/.env` 中配置 `STX_IMAGE_REGISTRY`、`STX_IMAGE_TAG=v1.8.0`（以及 `MYSQL_IMAGE` / `POSTGRES_IMAGE`）。
3. 宿主机向容器透传离线 SeaTunnel 包和插件时，使用默认子目录挂载 `./data/stx-lib/packages`、`./data/stx-lib/plugins` 和 `./data/stx-lib/offline-bundles`；**不要**直接把空目录整目录挂载到容器 `/opt/stx/lib`，以免遮蔽镜像内置的 `stx-agent` 和辅助 JAR。

## 单容器试用

```bash
# GHCR
docker run -d -p 17800:17800 -p 17880:17880 -p 17890:17890 ghcr.io/leonyoah/stx-all-in-one:latest

# 华为云 SWR
docker run -d -p 17800:17800 -p 17880:17880 -p 17890:17890 swr.cn-east-3.myhuaweicloud.com/stx/stx-all-in-one:latest
```

内置监控数据默认写在容器内 `/opt/stx/data/tsdb`，需要持久化请挂载该目录。

## Kubernetes（Helm） {#kubernetes-helm}

使用已发布的 Helm Chart（需 **Helm ≥ 3.8**，Kubernetes 版本要求见 [Kubernetes 主机](../host-cluster/hosts/kubernetes)）。安装涉及**两个命名空间角色**：`-n stx` 运行 STX 控制面，`rbac.targetNamespaces` 指定 STX 要管理的 SeaTunnel 目标命名空间（不填时默认复用 `-n stx`；若指定独立命名空间，需先 `kubectl create ns <ns>`，或开启 `--set rbac.createTargetNamespaces=true`）：

```bash
# GHCR OCI（推荐；<version> 填不带 v 的发布版本号，如 1.6.0-beta.2）
helm install stx oci://ghcr.io/leonyoah/charts/stx --version <version> \
  -n stx --create-namespace \
  --set "rbac.targetNamespaces={seatunnel-prod}"

# 中国网络（统一使用华为云 SWR 多架构镜像；全新环境可加 --set rbac.createTargetNamespaces=true 自动建目标命名空间）
helm install stx oci://ghcr.io/leonyoah/charts/stx --version <version> \
  -n stx --create-namespace \
  --set image.mirror=cn \
  --set rbac.createTargetNamespaces=true \
  --set "rbac.targetNamespaces={seatunnel-prod}"
```

### 离线和私有镜像仓库安装

1. 在有网环境下载 Chart 离线归档和校验文件（注意 Release Tag 带 `v`，Chart 文件名不带 `v`）：

   ```bash
   wget https://v4.gh-proxy.org/https://github.com/LeonYoah/stx/releases/download/v1.8.0/stx-1.8.0.tgz
   wget https://v4.gh-proxy.org/https://github.com/LeonYoah/stx/releases/download/v1.8.0/stx-1.8.0.tgz.sha256
   sha256sum -c stx-1.8.0.tgz.sha256
   ```

2. 将 `stx-backend`、`stx-frontend`（或 `stx-all-in-one`）和所需数据库镜像（`mysql:8.4` 或 `postgres:16-alpine`）推送至内网私有仓库，安装时覆写镜像仓库和拉取凭据：

   ```bash
   helm install stx ./stx-1.8.0.tgz \
     -n stx --create-namespace \
     --set image.registry=harbor.example.com/stx \
     --set imagePullSecrets[0].name=regcred \
     --set mysql.image.repository=harbor.example.com/stx/mysql \
     --set "rbac.targetNamespaces={seatunnel-prod}"
   ```

   - 使用内置 PostgreSQL 时额外设置 `--set postgresql.enabled=true --set postgresql.image.repository=harbor.example.com/stx/postgres`。
   - `imagePullSecrets` 会同时生效于 STX 和内置数据库 Pod；等库 initContainer 复用 STX 自身镜像，Kubernetes `stx-java-proxy` 复用目标 SeaTunnel 镜像，均无需额外搬运辅助镜像。
   - 也可直接从源码仓 `deploy/helm/stx` 目录安装；默认提示输出中文，传入 `--set locale=en` 可切换为英文。

默认形态和常用参数：

| 配置项 | 默认值 | 常用调整 |
| :--- | :--- | :--- |
| **部署形态** | 前后端分离，单副本 `Recreate`，`ClusterIP`（端口 `17880`） | `--set allInOne.enabled=true` 切为单容器；支持 `service.annotations`、`extraEnv`、`podAnnotations`、`securityContext` 和 NodePort / Ingress（详见 Chart `values.yaml`） |
| **数据库** | 内置 **MySQL 8.4**（独立 `20Gi` PVC，单副本无高可用，适合试用和小规模） | 内置 PostgreSQL：`--set postgresql.enabled=true`；SQLite：`--set database.type=sqlite`；生产外置库：指定 `database.type`（`mysql` / `postgres`）、`database.host`、`database.existingSecret`（自动关闭内置 MySQL） |
| **持久化 PVC** | `50Gi`（挂载 `data/`、`lib/packages`、`lib/plugins`、`logs/`） | 需保存多个 SeaTunnel 安装包时建议 `persistence.size=100Gi`；`helm uninstall` 会删除 Chart 创建的 PVC，长期留存请用 `persistence.existingClaim` |
| **命名空间权限** | 仅授权 release 命名空间；`rbac.createTargetNamespaces=false`、`rbac.allowDelete=true`、`allowSecrets=false`、`allowApplication=false` | 追加目标命名空间：`rbac.targetNamespaces={ns1,ns2}`；自动补建缺失命名空间：`rbac.createTargetNamespaces=true`（跳过已存在命名空间并带 `helm.sh/resource-policy: keep`）；开启 Application：`rbac.allowApplication=true`；禁用删除权：`rbac.allowDelete=false` |
| **集群外物理机 / 虚拟机** | gRPC `17890` 默认仅 `ClusterIP` | 需接入集群外 `stx-agent` 主机时，设 `grpc.service.type=NodePort`（或 `LoadBalancer`）和 `grpc.externalAddr=<节点IP:端口>`，或安装后在 Web UI「部署 Agent」引导中配置 |

安装完成后通过端口转发访问并读取初始 `admin` 密码（升级时 `session_secret` 和密码自动保留）：

```bash
kubectl -n stx port-forward svc/stx-frontend 17880:17880   # allInOne 时为 svc/stx
kubectl -n stx get secret stx-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

默认开启 `localCluster.autoRegister=true`：STX 启动后会自动以集群内身份将所在 Kubernetes 集群登记为主机 `local`，无需手动导入 kubeconfig 或 Token。详见 [Kubernetes 主机](../host-cluster/hosts/kubernetes)。

## 无 systemd 或非 root 环境

容器、CI 等无 systemd 环境加 `--no-systemd`；非 root 用户同时指定可写的 `--install-dir`：

```bash
curl -fsSL https://v4.gh-proxy.org/https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh \
  | bash -s -- -y --no-systemd --install-dir "$HOME/stx"
```

## 反向代理和子路径部署 {#反向代理和子路径部署}

同一份 standalone 前端发行包同时支持根路径（`/`）和子路径（如 `/stx`、`/platform/data/stx`），无需重新打包，也无需新增子路径配置。页面导航、静态资源、API、SSE 事件流、文件下载、登录跳转和编辑器 Monaco Worker 均按网关前缀自动工作。

HTML 页面、版本清单（`/version.json`）和版本接口（`/api/v1/version`）默认返回 `Cache-Control: no-store, no-cache, must-revalidate` 不再缓存；版本不一致或页面资源加载失败时，界面会提示刷新。

### 两种 Nginx 写法对比

以浏览器访问 `/stx/dashboard` 为例，`proxy_pass` 末尾是否带 `/` 决定了前端收到的路径：

| 写法 | Nginx 关键配置 | 前端实际收到路径 | 行为和注意事项 |
| :--- | :--- | :--- | :--- |
| **写法 A（推荐，末尾不加 `/`）** | `proxy_pass http://127.0.0.1:17880;` | `/stx/dashboard` | Nginx 原样转发，前端自动识别以 `/stx` 结尾的前缀（多级路径如 `/platform/data/stx/` 同理），无需设置 `X-Forwarded-Prefix` |
| **写法 B（剥离前缀或外部路径不以 `/stx` 结尾，末尾加 `/`）** | `proxy_pass http://127.0.0.1:17880/;`<br/>`proxy_set_header X-Forwarded-Prefix /stx;` | `/dashboard` | Nginx 切掉前缀，前端通过 `X-Forwarded-Prefix` 读出完整外部前缀（多级目录填完整路径，如 `/platform/data/stx`） |
| **常见踩坑** | 末尾加了 `/` 却漏配 `X-Forwarded-Prefix` | `/dashboard`（无前缀头） | 前端按根路径 `/` 输出链接，静态资源和页面跳转会丢失前缀，出现 404 或跳出子路径 |

### Nginx 推荐配置（写法 A：末尾不加 `/`）

直接转发以 `/stx` 结尾的路径（单级 `/stx/` 或多级 `/platform/data/stx/` 均适用）：

```nginx
server {
    listen 80;
    server_name gateway.example.com;

    location = /stx {
        return 308 /stx/;
    }

    location /stx/ {
        # 末尾不加 /：原样转发前缀，前端自动识别（多级路径 /platform/data/stx/ 同理）
        proxy_pass http://127.0.0.1:17880;

        proxy_http_version 1.1;
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # 关闭缓冲和代理缓存，保证 SSE 事件流及时推送且不缓存页面
        proxy_set_header Connection "";
        proxy_buffering off;
        proxy_cache off;

        # 按实际升级包和离线包大小调整，避免被 Nginx 默认 1m 拦截返回 413
        client_max_body_size 1g;
    }
}
```

### 若需剥离前缀（写法 B：仅改动这两行）

当网关必须通过 `proxy_pass` 末尾加 `/` 剥离前缀，或外部路径不以 `/stx` 结尾时，只需把上面 `location /stx/` 的转发部分改为：

```nginx
location /stx/ {
    proxy_pass http://127.0.0.1:17880/;
    proxy_set_header X-Forwarded-Prefix /stx; # 多级目录填完整外部前缀，如 /platform/data/stx
}
```

:::note 补充说明
- **单端口反代即可**：前端服务（`17880`）会自动把 `/api/*` 和 SSE 请求代理到 STX Server（`17800`）并传递 `X-Forwarded-Prefix`。如存在长时间 SSE 连接，可按需在 `location` 中调大 `proxy_read_timeout`。如果额外拆出独立的 `location /stx/api/` 直接转发到 `17800`，请同样设置 `proxy_set_header X-Forwarded-Prefix /stx;` 和 `proxy_buffering off;`。
- **告警通知链接**：将 `config.yaml` 中的 `app.console_url` 改为带子路径的外部地址（如 `https://gateway.example.com/stx`），告警消息里的作业链接才会带上前缀。
:::

## 安装参数 {#安装参数}

参数追加在 `sudo bash -s --` 或 `sudo ./install.sh` 之后，例如 `... | sudo bash -s -- -y --install-dir /data/stx`：

| 参数 | 作用 |
| :--- | :--- |
| `-y` | 非交互安装，使用默认值或已传参数 |
| `--install-dir /opt/stx` | 安装目录，默认 `/opt/stx`；指定后交互安装不再询问安装目录 |
| `--admin-password xxx` | `admin` 初始密码 |
| `--frontend-port` / `--http-port` / `--grpc-port` | Web UI / HTTP API / gRPC 端口，默认 `17880` / `17800` / `17890` |
| `--external-ip 10.0.0.10` | 对外访问 IP 或域名 |
| `--db-type sqlite\|mysql\|postgres` | 数据库类型，默认 `sqlite`（`postgres` 可简写 `pg`） |
| `--db-host` / `--db-port` / `--db-user` / `--db-password` / `--db-name` | 外置 MySQL / PostgreSQL 连接参数；密码也可用环境变量 `STX_DB_PASSWORD` |
| `--mirror v4` | 指定下载线路（仅在线安装 / `download-bundle.sh`） |
| `--variant amd64\|arm64\|centos7` / `--version <tag>` | 指定包架构或发布标签（仅在线安装 / `download-bundle.sh`） |
| `--without-node` | 使用本机 Node ≥ 18.18，不装自带 Node |
| `--service-user stx` | 指定服务运行用户（默认 `root`） |
| `--no-autostart` / `--no-systemd` / `--no-start` | 不开机自启 / 不建 systemd 单元 / 装完不启动 |

外置 PostgreSQL 示例：

```bash
curl -fsSL https://v4.gh-proxy.org/https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh \
  | sudo bash -s -- --db-type postgres --db-host 10.0.0.5 --db-user stx --db-name stx
```

## 下载线路 {#下载线路}

一键脚本默认自动测速选最快线路，也可用 `--mirror` 固定（填编号、名称或自定义代理前缀）：

| 编号 | 名称 | 地址 |
| :--- | :--- | :--- |
| 1 | `gh-proxy` | `https://gh-proxy.org` |
| 2 | `v4` | `https://v4.gh-proxy.org`（推荐，仅 IPv4） |
| 3 | `v6` | `https://v6.gh-proxy.org`（支持 IPv6） |
| 4 | `cdn` | `https://cdn.gh-proxy.org` |
| 5 | `axisnow` | `https://axisnow.gh-proxy.org` |
| 6 | `github` | GitHub 直连 |

## 启停服务

```bash
/opt/stx/bin/start.sh
/opt/stx/bin/stop.sh
/opt/stx/bin/status.sh
# systemd：systemctl restart stx
```

内置监控随 STX Server 启停。资源紧张时，可在[内置监控配置](../alerts-diagnostics/builtin-monitoring#配置)中调整存储容量上限（`storage.max_size`）或单个目标的采集上限（`sample_limit`）。

## 作业提交频率

多个调度任务同时向同一集群提交作业时，共用该集群的额度。STX Server 的 `config.yaml` 默认值如下：

```yaml
sync:
  submit_rate_limit_per_cluster: 30
  submit_burst_per_cluster: 60
```

每个集群默认每秒允许提交 30 次，突发上限为 60 次。额度用完时，CLI 自动等待并重试。直接调用 API 收到 HTTP 429 时，等待响应头 `Retry-After` 指定的秒数再提交。

如果在 `stx sync task submit --wait` 等待期间按 Ctrl+C，CLI 默认请求取消批作业，流作业继续运行。用 `--close-job=false` 保留作业，或用 `--close-job=true` 请求取消，详见 [CLI 命令速查](../architecture/cli-reference#提交和等待作业)。

## 环境要求和排查

- **系统和架构**：Linux（glibc ≥ 2.17），`amd64` / `arm64`（CentOS 7 仅 `amd64`）；需 `bash`、`curl`、`tar`、`gzip`、`sha256sum`，无需预先安装 Node.js 或 Python。
- **磁盘**：安装分区约 700 MB 起步；内置监控数据写在 `data/tsdb`，默认按容量清理，上限 `min(30 GiB, 磁盘容量的 20%)`。

| 现象 | 排查方式 |
| :--- | :--- |
| 端口被占用 | 用 `ss -lntp \| grep -E '17800\|17880\|17890'` 查占用进程，或通过 `--http-port` 等参数改端口 |
| 安装失败 | 查看安装脚本提示的日志 `/tmp/stx-install-*.log` 或 `/opt/stx/logs/install.log` |
| 主机一直离线 | 在被纳管主机测试 STX 安装机的 `17800` 和 `17890` 连通性，检查防火墙 / 安全组 |
| 打开 `17800` 看不到登录页 | Web UI 默认端口是 **`17880`**，`17800` 为 HTTP API |
| 下载慢或失败 | 换用 `--mirror v4` 或其他 [下载线路](#下载线路) |

本地源码开发见 [源码仓开发说明](https://github.com/LeonYoah/stx/blob/main/README_CN.md)。

## 下一步

- 回到两步快速上手：[快速部署](./quick-start)
- 升级已有 STX 环境：[版本升级](./upgrade)
- 规划主机和集群拓扑：[概览和选型](../host-cluster/overview)
