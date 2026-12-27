---
title: 升级 STX
sidebar_label: 版本升级
description: 在 Web UI 一键升级 STX 控制面和 stx-agent，或通过 Docker Compose、Helm 和安装脚本升级，附各版本升级须知和破坏性变更。
---

升级 STX 支持四种方式：物理机 / 虚拟机部署推荐在 **Web UI「系统升级」** 完成；Docker 部署直接更新镜像；Kubernetes 部署通过 Helm 升级；也可通过安装脚本覆盖升级。

:::tip 升级不影响业务作业
STX 自升级仅重启 STX Server、Web UI、`stx-agent` 和 `stx-java-proxy`，**不会停止或重启 SeaTunnel 集群及运行中的作业**。升级前建议备份安装目录下的 `config.yaml` 和 `data/` 目录。
:::

## 方式一：Web UI 在线 / 离线自升级（推荐）

适用于物理机 / 虚拟机部署，需要**管理员账号**登录 Web UI。

### 1. 进入「系统升级」页

点击底部导航栏右侧的 **个人信息** 图标，在弹窗底部点击 **检查更新** 进入 **系统升级** 页：

![系统升级入口：点击底部栏个人信息，下滑弹窗点击检查更新](/img/screenshots/51-self-upgrade-entry.png)

### 2. 按四步完成升级

![系统升级四步引导：检查更新、预置资产、演练或开始升级、校验各节点 stx-agent 版本](/img/screenshots/52-self-upgrade-steps.png)

1. **检查版本**：联网升级时点击右上角 **检查更新**，确认当前版本和目标最新版本。纯离线或无外网环境无需联网检查，可直接切到第 2 步的 **离线导入**。
2. **预置资产**：
   - **联网环境**：选 **联网自动下载**，点击 **下载到本地仓**。
   - **离线 / 弱网环境**：切换到 **离线导入**，上传 `stx-upgrade-*.tar.gz` / `.tgz` / `.zip` 离线自升级包（文件名不含版本号时在界面补充目标版本号）；也可先将包拷贝到 `/opt/stx/data/self-upgrade/`（相对工作目录 `./data/self-upgrade/`），通过 **服务器目录扫描** 直接预置，跳过浏览器上传。
   - 等待控制面、`stx-agent`、`stx-java-proxy`、`stx-preview-sink.jar` 和前端静态包全部变为 **已就绪**。
3. **部署升级**：
   - 建议先点击 **演练（不实际应用）** 校验流程，不修改任何版本和进程。
   - 确认无误后点击 **开始升级**，在弹窗中核对目标版本和涉及节点，再点 **确认升级**。
   - 若新版本启动失败会自动回滚到旧版本；当前离线的被纳管主机在重连后会自动补升级。
4. **校验就绪**：控制面重启期间页面会短暂断开 3~5 秒并自动重连。重连后在 **各节点 Agent 版本** 确认所有节点和控制面版本一致，底部可查看 **升级历史记录**；若各节点 `stx-agent` 版本已一致但需同步更新控制面附带的 `stx-java-proxy` 和 `stx-preview-sink.jar`，点击 **同步伴生组件**（或执行 `stx self-upgrade rollout-agents --sync-jars --confirm`）。

### 获取离线自升级包 {#获取离线自升级包}

STX 在 GitHub Releases 同时提供两类离线压缩包，**包内目录结构互不兼容**，请按场景选用：

| 包类型 | 适用入口 | 文件名格式（含 latest 固定别名） | 内含内容 |
| :--- | :--- | :--- | :--- |
| **离线自升级包** | Web UI「系统升级 → 离线导入」或 `stx self-upgrade import` | `stx-upgrade-v<版本>-linux-{amd64,arm64}.tar.gz`<br/>别名：`stx-upgrade-linux-{amd64,arm64}.tar.gz` | 根目录平铺 `stx`、`bin/` 脚本、`lib/agent/`、`lib/stx-java-proxy-*.jar`、`lib/stx-preview-sink.jar`、`frontend/` |
| **全量离线安装包** | 首次离线安装或方式四 `./install.sh` 覆盖升级 | `stx-v<版本>-linux-{amd64,arm64,amd64-centos7}-offline.tar.gz`<br/>别名：`stx-offline-linux-{amd64,arm64,amd64-centos7}.tar.gz` | `stx-*-offline/packages/` 结构，额外包含离线 Node 运行时（不含 JDK） |

:::warning 不要混传全量离线包
不要把全量离线安装包（`stx-offline-*.tar.gz` 或 `stx-*-offline.tar.gz`）上传到 **系统升级 → 离线导入**，两类压缩包层级不同，会导致资产无法识别；若只有全量离线安装包，请按下方 [方式四](#方式四安装脚本覆盖升级) 解压执行 `./install.sh`。CentOS 7（glibc 2.17）通过 Web UI 做增量自升级时，直接使用 `stx-upgrade-v<版本>-linux-amd64.tar.gz`（二进制静态链接且沿用已装 Node）。
:::

在有网机器下载目标版本自升级包并校验哈希（以 `v1.8.0` `amd64` 为例；`arm64` 替换为 `arm64`，直连 GitHub 去掉 `https://v4.gh-proxy.org/` 前缀，其他加速地址见 [下载线路](./deployment-options#下载线路)）：

```bash
F=stx-upgrade-v1.8.0-linux-amd64.tar.gz
U=https://github.com/LeonYoah/stx/releases/download/v1.8.0/$F
wget "https://v4.gh-proxy.org/$U"
wget "https://v4.gh-proxy.org/$U.sha256"
echo "$(cat $F.sha256)  $F" | sha256sum -c -

# 若始终获取最新正式版，也可使用无版本号别名：
# https://github.com/LeonYoah/stx/releases/latest/download/stx-upgrade-linux-amd64.tar.gz
```

### 弱网免上传：服务器目录扫描和 CLI

如果浏览器到 STX 安装机网络较慢或上传易中断，可在 **离线导入** 页展开折叠的目录指引，或用下面两种方式直接在安装机完成预置：

1. **服务器目录扫描（推荐）**：将 `stx-upgrade-v1.8.0-linux-amd64.tar.gz` 用 `scp` 放入 STX 安装机 `/opt/stx/data/self-upgrade/`（或 `./data/self-upgrade/v1.8.0/`），在 **系统升级 → 离线导入** 的服务器目录扫描区域点击刷新并直接预置；或在本机执行 CLI：

   ```bash
   stx self-upgrade stage scan --file stx-upgrade-v1.8.0-linux-amd64.tar.gz --confirm
   stx self-upgrade execute --mode dry_run --confirm
   stx self-upgrade execute --mode apply --confirm
   ```

2. **本机 CLI 导入和升级**（设置 `STX_TIMEOUT` 避免大包上传超时）：

   ```bash
   STX_TIMEOUT=10m stx self-upgrade import ./stx-upgrade-v1.8.0-linux-amd64.tar.gz --confirm
   stx self-upgrade execute --mode dry_run --confirm
   stx self-upgrade execute --mode apply --confirm
   ```

:::note 从早期版本升级
若当前运行的早期版本尚要求先完成版本检查才能导入离线包，请在 `import` 前先执行 `stx self-upgrade check --force-latest v1.8.0`，或直接改用方式四执行新版全量包中的 `./install.sh`。
:::

## 方式二：Docker Compose 升级

Docker 部署时，**系统升级** 页会自动识别为 **Docker 容器部署** 并给出宿主机升级命令。在 STX 安装机执行：

```bash
docker compose pull
docker compose up -d --remove-orphans
```

新版容器镜像已内置配套的双架构 `stx-agent`、`stx-java-proxy` 和 `stx-preview-sink.jar`，重建容器后会自动刷新容器内资产，但**不会自动推送到已接入的物理机 / 虚拟机**。若同时纳管了物理机 / 虚拟机，重启后请在 **系统升级** 页点击 **同步升级落后 Agent**（版本一致时点击 **同步伴生组件**），或执行 `stx self-upgrade rollout-agents --confirm` / `stx self-upgrade rollout-agents --sync-jars --confirm`。

### 离线环境 Docker Compose 升级

1. 在有网机器拉取目标版本镜像并导出 tar 包（使用内置 MySQL / PostgreSQL 且库镜像有变更时一并导出）：

   ```bash
   docker pull ghcr.io/leonyoah/stx-backend:v1.8.0
   docker pull ghcr.io/leonyoah/stx-frontend:v1.8.0
   docker save -o stx-images-v1.8.0.tar \
     ghcr.io/leonyoah/stx-backend:v1.8.0 \
     ghcr.io/leonyoah/stx-frontend:v1.8.0
   ```

2. 拷贝到离线 STX 安装机执行 `docker load -i stx-images-v1.8.0.tar`（或推送到内网私有镜像仓库）。
3. 在 `docker/.env` 中显式锁定版本标签（例如 `STX_IMAGE_TAG=v1.8.0`；使用私仓时同步设置 `STX_IMAGE_REGISTRY=harbor.example.com/stx`），避免离线环境使用浮动 `latest`。
4. 在 `docker/` 目录执行 `docker compose up -d --remove-orphans`。

## 方式三：Kubernetes（Helm）升级

在 Kubernetes 中通过 Helm 部署时，应用内控制面自升级不可用，**系统升级** 页会自动提示通过 Helm 升级。建议先导出当前自定义配置，再执行 `helm upgrade`（认证和内置数据库 Secret 会自动保留）：

```bash
# 推荐：导出当前自定义值并升级（<version> 不带 v 前缀）
helm get values stx -n stx -o yaml > stx-values.yaml
helm upgrade stx oci://ghcr.io/leonyoah/charts/stx --version <version> \
  -n stx -f stx-values.yaml

# 或单步升级（需要 Helm ≥ 3.14）
helm upgrade stx oci://ghcr.io/leonyoah/charts/stx --version <version> \
  -n stx --reset-then-reuse-values

# 离线 / 私有仓库升级（先从 GitHub Release 下载 stx-<version>.tgz，stx-values.yaml 内保留 image.registry 等私仓设置）
helm upgrade stx ./stx-1.8.0.tgz -n stx -f stx-values.yaml
```

- 离线环境可从 GitHub Releases 下载 Chart 归档（注意 Release Tag 带 `v`，Chart 文件名不带 `v`）：`https://github.com/LeonYoah/stx/releases/download/v1.8.0/stx-1.8.0.tgz`（及 `.sha256`）。
- 不要使用 `--reuse-values`：它不会合并新 Chart 新增的默认值，容易导致模板缺少新字段。
- `image.tag` 默认跟随新版 Chart 的 `appVersion`，常规升级不必传 `--set image.tag=<version>`。
- **Kubernetes 节点组件自动对账**：控制面启动后会自动按校验和更新托管的 `stx-java-proxy` 和已挂载的预览依赖 ConfigMap。若存量 Kubernetes Session 集群创建较早、Pod 尚未挂载 `stx-preview-sink.jar`，需在业务维护窗口手动滚动重启一次该集群以启用工作台数据预览。
- **同步外部物理机 / 虚拟机 `stx-agent`**：新版容器镜像内置了配套的双架构 `stx-agent`、`stx-java-proxy` 和 `stx-preview-sink.jar`。若 Kubernetes 内的 STX 同时纳管了集群外物理机 / 虚拟机，升级后在 **系统升级** 页点击 **同步升级落后 Agent**（版本一致时点击 **同步伴生组件**，或执行 `stx self-upgrade rollout-agents --confirm` / `--sync-jars`），即可向在线节点原地推送升级，不中断 SeaTunnel 作业。

## 方式四：安装脚本覆盖升级 {#方式四安装脚本覆盖升级}

如果无法访问 Web UI，或需要从较早版本升级，可直接重新执行一键安装命令（见 [快速部署](./quick-start)），或下载新版[全量离线安装包](./deployment-options#离线安装)（`stx-v<版本>-linux-{amd64,arm64,amd64-centos7}-offline.tar.gz`）解压运行 `sudo ./install.sh`：

- 脚本会自动停止旧服务、保留已有 `config.yaml` 和 `data/` 目录并重启服务。
- 脚本仅替换 **STX 安装机** 上的 STX Server、Web UI 和待分发文件，**不会自动升级各被纳管主机上的 `stx-agent`、`stx-java-proxy` 和 `stx-preview-sink.jar`**。
- 完成后登录 Web UI（若存在落后节点，主机管理页顶部会弹出提示），打开 **系统升级** 点击 **同步升级落后 Agent**（Agent 版本已一致但需刷新伴生 JAR 时点 **同步伴生组件**，或执行 `stx self-upgrade rollout-agents --confirm` / `--sync-jars`），确认大盘、告警中心和各主机状态正常。

## 升级到 `main`（v1.8.0 之后）注意事项

当前最新正式 Release 仍为 `v1.8.0`。后续从 `main` 分支或下一正式版本升级时，需留意以下变化：

| 分类 | 变更项 | 说明 |
| :--- | :--- | :--- |
| **数据结构（回退限制）** | 共享变量 `(key, env)` 联合唯一索引 | `sync_global_variables` 新增 `env` 字段（默认空串表示通用默认），迁移先建立联合唯一索引 `uidx_sync_variable_key_env` 再移除旧单键索引。升级无需重写旧密钥；**一旦存在跨环境同名键，旧版服务无法直接回退恢复原单键唯一索引**。 |
| **行为变化** | 生产发布保护和共享变量权限 | 生产集群提交、定时调度、重跑或推送未发布任务返回 HTTP `409` 和 `PRODUCTION_PUBLISH_REQUIRED`。通用默认值和 `prod` 生产变量的写操作仅限管理员执行（未授权返回 HTTP `403`）。 |
| **调度和限流** | 长轮询、租约分片和集群限流 | 新增 `SyncClusterReconcileLease` 租约表支持多副本按集群分片对账；新增 `GET /api/v1/sync/jobs/:id/wait` 长轮询和集群提交限流（`sync.submit_rate_limit_per_cluster` 默认 30 / `sync.submit_burst_per_cluster` 默认 60，超限返回 HTTP `429` 和 `SYNC_SUBMIT_RATE_LIMITED`）。 |

## 升级到 v1.8.0 注意事项

| 分类 | 变更项 | 说明 |
| :--- | :--- | :--- |
| **破坏性变更** | `local` 模式禁用 Savepoint 停止 | `local` 执行模式的作业不再接受 Savepoint 停止；请求返回 HTTP `400`，作业状态保持不变。 |
| **破坏性变更** | 作业列表移除 `sort=cdc_delay` | `GET /api/v1/sync/jobs` 和 `stx sync job list` 传入 `sort=cdc_delay` 返回 HTTP `400`（错误信息包含 `unsupported sort`）；Web UI 保留 CDC 延迟列和悬浮详情，旧界面书签自动回退为 `started_at desc`。 |
| **反向代理** | 子路径和 Nginx `X-Forwarded-Prefix` | 同一份 standalone 发行包直接支持根路径和 `/stx`、`/platform/data/stx` 等子路径，无需重新打包或新增子路径配置。网关保留以 `/stx` 结尾的前缀时自动识别；若 Nginx `proxy_pass` 末尾带 `/` 剥离前缀，必须在前端 `location` 设置 `proxy_set_header X-Forwarded-Prefix /stx;`（多级目录填完整外部前缀），详见 [反向代理和子路径部署](./deployment-options#反向代理和子路径部署)。 |
| **新能力（非破坏性）** | SeaTunnel 3.0+ Checkpoint 恢复 | 失败或已取消作业支持按最新保留的 Checkpoint 恢复（生成新作业 ID）；恢复接口和 `stx sync job recover` 新增 `restore_mode` / `--restore-mode`（`auto` / `checkpoint` / `savepoint`，默认 `auto`），详见 [调试工作台 · Checkpoint 和一键恢复](../workbench/overview#checkpoint-和一键恢复)。`checkpoint.retain-after-job-cancelled=true` 是 SeaTunnel 原有配置（非破坏性变更），非 Savepoint 取消默认清理 Checkpoint，需停止前开启才存在可恢复目录。 |

## 升级到 v1.5.0 注意事项

从 `v1.4.0` 及更早版本升级到 `v1.5.0+` 时，监控能力已内置进 STX Server，不再依赖外部 Prometheus / Alertmanager / Grafana：

| 变化项 | 说明 |
| :--- | :--- |
| 监控组件 | 采集、存储、查询和告警评估均在 STX Server 内完成。Docker Compose 升级请带 `--remove-orphans` 清理旧监控容器。 |
| 数据目录 | 监控数据默认保存在 `data/tsdb`（Docker 为挂载目录下的 `data/stx/tsdb`），详见 [容量和保留策略](../alerts-diagnostics/builtin-monitoring#容量和保留策略)。 |
| 历史数据 | 旧版外部监控的历史指标不会自动迁移，升级后重新积累；旧 `observability/` 目录会保留，确认无用后可手动删除。 |
| 配置和启动参数 | `config.yaml` 中旧的 `observability.prometheus` / `alertmanager` / `grafana` / `remote_ingest` 段会被忽略；开关内置监控请改用 `observability.enabled`。 |
| 安装脚本参数 | `--with-observability`、`--prometheus-port`、`--alertmanager-port`、`--grafana-port` 已移除，请从自动化脚本中删除。 |
| 外部告警接入 | 原 `POST /api/v1/monitoring/alertmanager/webhook` 已移除；STX 对外发送的 Webhook / 邮件通知不受影响。 |

<details class="docs-details">
<summary>查看 v1.5.0 已移除的监控接口清单（仅二次开发关注）</summary>

以下监控接口在 `v1.5.0` 已删除：

- `GET /api/v1/monitoring/prometheus/discovery`
- `GET /api/v1/monitoring/prometheus/jobs/metrics`
- `POST /api/v1/monitoring/alertmanager/webhook`
- `ANY /api/v1/monitoring/proxy/grafana`
- `ANY /api/v1/monitoring/proxy/grafana/*proxyPath`

告警 `source_type` 取值调整为 `platform_health` / `metric` / `job`（旧值返回 `400`），Webhook 通知负载中的 `source_type` 同步变更。

</details>

## 升级到 v1.5.1 及以上注意事项

| 版本 | 说明 |
| :--- | :--- |
| v1.5.1 | 同步任务共享改为 **私有 / 公开只读 / 公开可协作** 三档，已有共享自动迁移；通过 API 或 `stx` CLI 设置共享的脚本需按新档位调整。后端报错按请求语言返回单一语言，API 调用方可用 `Accept-Language` 或 `?lang=zh` / `?lang=en` 指定。 |
| v1.5.2 | stx-java-proxy 改由 stx-agent 直接启动；升级后在集群详情确认 stx-java-proxy 恢复健康，SeaTunnel 2.3.11 / 2.3.12 集群尤其需要检查。 |
| v1.6.0 | 升级前先停服备份数据目录（SQLite 用 `sqlite3 data/stx.db ".backup ..."` 或停服复制 `data/stx.db*`）。SQLite 首次启动会自动切换为 WAL 模式，无需手动迁移。Kubernetes 集群的 stx-java-proxy 会随控制面自动滚动更新；物理机节点建议同步升级 stx-agent。 |

## 下一步

- 查阅离线、Docker、Helm 完整参数：[部署方式和安装参数](./deployment-options)
- 升级后检查告警和指标状态：[内置监控](../alerts-diagnostics/builtin-monitoring)
