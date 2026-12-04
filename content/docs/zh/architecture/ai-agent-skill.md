---
title: AI Agent 和 Skill
sidebar_label: AI Agent 和 Skill
description: 为 Claude Code、Codex 等 AI Agent 安装 STX Skill，掌握常用排障和巡检提示词以及安全权限边界。
---

STX 通过本机 `stx` CLI 和内置 **Skill** 对接 AI Agent。AI Agent 不会模拟点击浏览器页面，也不需要直接 SSH 登录生产主机，而是通过同一个 `stx` 命令调用 STX Server API，遵守和人工完全一致的只读放行、写操作 `--confirm` 和审计记录规则。

## Skill 是什么

**Skill 是一份写在本机目录里的命令行使用规范（`SKILL.md`），不是额外运行的后台服务。** 它会告诉 AI Agent：

- 先通过 `stx namespace list`、`stx whoami` 和 `stx capability list` 确认当前环境和真实可用权限，不凭空猜测命令。
- 优先使用 `--output json` 和 `--pick` 提取结构化结果，不把进度输出误当业务数据。
- 默认只执行只读排查；涉及重启、变更配置、线程或内存 Dump 前，必须先向人说明影响并在得到确认后才传 `--confirm`。

## 安装和更新 Skill

在运行 AI Agent 的本机用户下执行安装（不访问远端 Server；真正查环境前仍需先 `stx login`）：

```bash
# 1. 安装 Skill 文件
stx skill install

# 2. 检查安装状态
stx skill status --output table
```

| `--target` 参数 | 写入路径 |
| :--- | :--- |
| `claude` | `~/.claude/skills/stx/SKILL.md` |
| `agents` | `~/.agents/skills/stx/SKILL.md` |
| `all`（默认） | 同时写入上述两处 |

`stx skill install` 默认不覆盖已有文件。升级 `stx` 二进制后，执行 `stx skill update` 同步最新规范。语言默认跟随本机 locale，也可通过 `--language zh-CN` 或 `--language en` 指定。

## 开始前的两项准备

1. **签发专用令牌并登录**：建议在 [令牌管理](./token-management) 为 AI Agent 签发独立令牌（例如命名 `ai-oncall`），便于在审计日志里单独筛选，并在本机执行 `stx login --server http://<STX_IP>:17800 --token stx_...`。
2. **确认当前命名空间**：如果同时管理测试和生产，先运行 `stx namespace list`，避免 AI Agent 误连错误环境。

## 常用运维提示词示例

安装 Skill 并登录后，你可以直接用自然语言给 AI Agent 派发日常运维任务。下面列出 8 个常见场景和背后实际调用的 `stx` 能力：

### 故障排查

1. **排查中断的 CDC 或同步作业**
   > 订单 CDC 作业 #1842 突然中断了，帮我查一下最近日志和所在 6 号集群的节点 JVM / GC 指标，只读不要重启。
   - 典型调用：`stx sync job logs 1842 --lines 40`、`stx dashboard home clusters --cluster_id 6`、`stx dashboard home cluster-detail --cluster_id 6 --group jvm --range 1h`
2. **盘点最近失败的作业并按报错归类**
   > 列出当前所有 FAILED 状态的同步作业，拉取每条失败作业的末尾 40 行日志并归纳主要原因，不要改动环境。
   - 典型调用：`stx sync job list --status FAILED`、`stx sync job logs <job-id> --lines 40`
3. **查 Kubernetes Application 作业启动卡住的原因**
   > 作业 #2015 一直在等待 Pod 调度，帮我拉取它的 Kubernetes 事件和 Master 日志。
   - 典型调用：`stx sync job k8s-events 2015`、`stx sync job logs 2015 --offset 0 --limit-bytes 65536`

### 集群巡检和告警

4. **做一次跨集群健康快检**
   > 检查所有集群的健康状态、在线节点数和当前活跃告警，按严重程度汇总给我。
   - 典型调用：`stx cluster health list`、`stx monitoring alert-instance list`
5. **核对主机资源和监控概览**
   > 查一下过去 6 小时 6 号集群的监控概览和各节点负载趋势，标出异常指标。
   - 典型调用：`stx monitoring cluster overview get 6`、`stx dashboard home hosts --range 6h`
6. **触发巡检并查看历史诊断报告**
   > 先列出 6 号集群最近 5 次巡检报告并总结高危发现；如果要重新跑一次巡检，先告诉我影响范围，我确认后再执行。
   - 典型调用：`stx diagnostics inspection list --cluster_id 6 --page_size 5`、`stx diagnostics inspection get <id>`

### 上线前检查和审计追查

7. **发布或升级前的只读预检**
   > 检查作业 #320 的配置语法、数据源连通性和 SaveMode 建表计划，只看结果不要提交运行。
   - 典型调用：`stx sync task validate 320`、`stx sync task test-connections 320`、`stx sync task preview-savemode 320`
8. **回溯最近命令行和探针操作记录**
   > 查一下过去 2 小时通过 CLI 发起的操作记录，把失败的条目连同对应的 `stx-agent` 命令执行日志一起列出来。
   - 典型调用：`stx audit list --client_type cli --size 50`、`stx audit command list --request_id <request_id>`

## 能力边界和安全约束

| 分类 | 行为说明 |
| :--- | :--- |
| **可自动执行（R0 只读）** | 查询集群、主机、节点状态、作业日志、监控指标、告警列表、配置语法校验、连通性预检、审计日志。 |
| **必须先获人确认（R1+ 写操作）** | 启停或重启集群/节点、修改配置、提交/取消/恢复作业、运行巡检或 `thread_dump` 等诊断采集。未授权时不会传 `--confirm`。 |
| **重度操作额外提示** | 内存 Dump 等高负载采集仅管理员可执行，会暂停 JVM 并增加 CPU、磁盘和网络开销，Skill 会强制先展示风险提示。 |
| **CLI 本身不提供** | 删除类高危操作（如删除集群、删除主机）不通过 CLI 暴露，需人工前往 Web UI 受控页面处理。 |
| **密钥保护** | 不输出密码、令牌或服务端已脱敏字段的原值，不把令牌写进脚本或对话记录。 |

所有 AI Agent 发起的调用都会自动带 `X-STX-Client: cli` 和 `X-Request-ID`，事后可在 Web UI「审计日志」或命令行追查完整记录（见 [STX CLI · 审计日志](./cli#审计日志)）。

## 下一步

- 了解 CLI 登录、命名空间和审计追查：[STX CLI](./cli)
- 查找完整子命令：[CLI 命令速查](./cli-reference)
- 为 AI Agent 签发或吊销独立令牌：[令牌管理](./token-management)
