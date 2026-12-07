---
title: 升级 STX
sidebar_label: 版本升级
description: 在 Web UI 一键升级 STX 控制面和 stx-agent，或通过 Docker Compose、Helm 和安装脚本升级，附 v1.5.0 变更说明。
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

1. **检查版本**：点击右上角 **检查更新**，确认当前版本和目标最新版本。
2. **预置资产**：
   - **联网环境**：选 **联网自动下载**，点击 **下载到本地仓**。
   - **离线 / 弱网环境**：切换到 **离线导入**，上传 `.tar.gz` / `.tgz` / `.zip` 离线发布包。
   - 等待控制面、`stx-agent`、`stx-java-proxy` 和前端静态包全部变为 **已就绪**。
3. **部署升级**：
   - 建议先点击 **演练（不实际应用）** 校验流程，不修改任何版本和进程。
   - 确认无误后点击 **开始升级**，在弹窗中核对目标版本和涉及节点，再点 **确认升级**。
   - 若新版本启动失败会自动回滚到旧版本；当前离线的被纳管主机在重连后会自动补升级。
4. **校验就绪**：控制面重启期间页面会短暂断开 3~5 秒并自动重连。重连后在 **各节点 Agent 版本** 确认所有节点和控制面版本一致，底部可查看 **升级历史记录**。

## 方式二：Docker Compose 升级

Docker 部署时，**系统升级** 页会自动识别为 **Docker 容器部署** 并给出宿主机升级命令。在 STX 安装机执行：

```bash
docker compose pull
docker compose up -d --remove-orphans
```

容器镜像内置最新 `stx-agent` 和 `stx-java-proxy` 资产，重启后即可对齐各被纳管主机组件。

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
```

- 不要使用 `--reuse-values`：它不会合并新 Chart 新增的默认值，容易导致模板缺少新字段。
- `image.tag` 默认跟随新版 Chart 的 `appVersion`，常规升级不必传 `--set image.tag=<version>`。
- **同步外部物理机 / 虚拟机 `stx-agent`**：新版容器镜像内置了配套的 `stx-agent` 和 `stx-java-proxy`。若该 Kubernetes 内的 STX 同时纳管了集群外物理机 / 虚拟机，升级后在 **系统升级** 页点击 **同步升级落后 Agent**（或执行 `stx self-upgrade rollout-agents --confirm`），即可向在线节点原地推送升级，不中断 SeaTunnel 作业。

## 方式四：安装脚本覆盖升级

如果无法访问 Web UI，或需要从较早版本升级，可直接重新执行一键安装命令（见 [快速部署](./quick-start)）或运行新版本离线包中的 `install.sh`：

- 脚本会自动停止旧服务、保留已有 `config.yaml` 和 `data/` 目录并重启服务。
- 完成后登录 Web UI，确认大盘、告警中心和各主机 `stx-agent` 状态正常。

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
