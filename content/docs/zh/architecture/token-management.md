---
title: 令牌管理
sidebar_label: 令牌管理
description: 管理员签发 CLI 令牌，供脚本、AI Agent 和 DolphinScheduler Worker 使用；原文只显示一次。
---

管理员可在 **用户管理** 中为指定账号签发 CLI 令牌。脚本、AI Agent 和 DolphinScheduler Worker 使用令牌访问 STX，不需要在自动化环境里保存密码。令牌以 `stx_` 开头，原文只在签发时显示一次，列表里仅保留前缀。

## 打开令牌管理

Web UI 底栏进入 **用户管理** → 切到 **令牌管理** 页签（`/admin/users?tab=tokens`）。

![令牌管理：列表、筛选与前缀掩码](/img/screenshots/31-token-management.png)

| 列 | 含义 |
| :--- | :--- |
| **名称** | 签发时填写的标识，如 `dolphin-worker`、`ai-oncall` |
| **所属用户** | 令牌代表的用户身份和权限范围 |
| **前缀** | 形如 `stx_xxxx******`，不显示原文 |
| **有效期** | 到期时间；永久则显示 **永久** |
| **最近使用** | 上次使用该令牌访问 STX 的时间 |
| **状态** | **有效** / **已过期** / **已吊销**，支持按顶部状态计数和名称搜索筛选 |

## 签发令牌

点击 **签发令牌**，填写名称、所属用户和有效期后点击 **创建**（管理员签发默认有效期为 **永久**，也可选 **7 天 / 30 天 / 90 天 / 自定义 1~3650 天**）。

![签发令牌：名称、所属用户与有效期](/img/screenshots/32-token-issue.png)

签发成功后立即点击 **复制令牌**；弹窗关闭后无法再次查看原文。也可以通过命令行签发：

```bash
stx admin token create --user-id 1 --name dolphin-worker --expires-in never --confirm
stx admin token list --current 1 --size 20 --output table
```

`--expires-in` 支持 `7d`、`30d`、`90d`、`never`，或 `60d` 等自定义天数。

## 给 CLI、AI Agent 或 Worker 使用

假设 STX 安装机位于 `10.0.0.10`，在目标机器上绑定令牌：

```bash
# 直接绑定
stx login --server http://10.0.0.10:17800 --token stx_...
stx whoami

# 从标准输入读入，避免原文留在命令历史
printenv STX_TOKEN | stx login --server http://10.0.0.10:17800 --token-stdin
```

Worker 环境直接设置环境变量 `STX_SERVER` 和 `STX_TOKEN` 即可；令牌登录不能和用户名密码混用。交互式用户名密码登录方式见 [STX CLI · 登录和命名空间](./cli#登录和命名空间)。

把任务推到 DolphinScheduler 时，推送只写入 SHELL 节点，不会替 Worker 签发或写入 `STX_TOKEN`，Worker 仍需按上述方式绑定（详见 [DolphinScheduler 外部调度](../workbench/dolphin-scheduler)）。

## 吊销令牌

在列表中对 **有效** 令牌点击 **吊销令牌**，使用该令牌的登录态和脚本会立即失效。命令行吊销方式：

```bash
stx admin token revoke 1 --confirm
```

在某台机器上执行 `stx logout` 会吊销该机器当前使用的那份令牌。

## 在审计日志中追踪

Web UI **审计日志** 的 **令牌** 列会展示具体令牌名称和前缀（浏览器操作显示 **会话**），方便区分人工、脚本和 AI Agent 的调用记录。详见 [STX CLI · 审计日志](./cli#审计日志)。

## 下一步

- 配置本机多环境命名空间：[STX CLI](./cli)
- 为 AI Agent 安装操作规范：[AI Agent 和 Skill](./ai-agent-skill)
- 配置 DolphinScheduler Worker 鉴权：[DolphinScheduler 外部调度](../workbench/dolphin-scheduler)
