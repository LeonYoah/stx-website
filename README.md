# stx-website-next

面向 Apache SeaTunnel 一站式运维平台 **STX** 的新一代官网与文档站（Next.js App Router + 纯静态导出 `output: 'export'`）。

## 目录结构

| 路径 | 作用 |
| :--- | :--- |
| `content/docs/zh/`、`content/docs/en/` | 中英文 Markdown 文档源码（各 24 篇，与原仓文档内容一致） |
| `scripts/sync-static-docs.mjs` | 构建前自动生成静态 `.md` 原文与中英文 `Cmd+K` 搜索索引 |
| `src/styles/` | 全局设计令牌、48px 自适应顶栏、首页排版、三栏文档站样式 |
| `src/components/home/` | 首页模块（深色 Hero、暗炭色 Web UI 工作台、55 秒视频、AI Agent Bento、架构指标、品牌蓝 CTA） |
| `src/components/docs/` | 文档外壳（左侧固定树 + ⌘K 搜索弹窗、正文交互与 Mermaid 渲染、右侧目录与 AI 快捷栏） |
| `src/lib/` | 国际化路由、侧栏配置、Markdown 编译管线（Shiki + Admonitions + 相对链接重写） |
| `public/` | STX 品牌标志、Web UI 截图、55 秒宣传视频及静态文档导出产物 |

## 常用命令

```bash
pnpm install
pnpm dev      # 本地同时预览中英文（/、/docs、/en、/en/docs）
pnpm build    # 静态构建并导出到 out/
pnpm preview  # 本地预览静态构建产物
```

Nginx 部署说明见 [DEPLOY.md](./DEPLOY.md)。
