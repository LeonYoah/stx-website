# stx-website

面向 Apache SeaTunnel 一站式运维平台 **STX** 的官网和双语文档站（Next.js App Router + 纯静态导出 `output: 'export'`）。

## 目录结构

| 路径 | 作用 |
| :--- | :--- |
| `content/docs/zh/`、`content/docs/en/` | 中英文 Markdown 文档源码（各 28 篇） |
| `scripts/sync-static-docs.mjs` | 构建前自动生成静态 `.md` 原文和中英文 `⌘K` 搜索索引 |
| `src/styles/` | 设计令牌、48px 自适应顶栏、首页样式、三栏文档站样式 |
| `src/components/home/` | 首页模块（Hero、暗炭色 AI/Web UI 运维区、75 秒视频、Bento、轻纸面交互拓扑和品牌蓝收尾） |
| `src/components/docs/` | 文档外壳（左侧分类切换卡 + 目录树 + `⌘K` 搜索、正文渲染和 Mermaid 缩放、右侧 TOC 和 AI 快捷入口） |
| `src/lib/` | 国际化路由、侧栏配置、Markdown 编译管线（Shiki + Admonitions + 自定义锚点 + 相对链接重写） |
| `public/` | STX 品牌标志、Web UI 截图和 75 秒宣传视频 |

## 常用命令

```bash
pnpm install
pnpm dev       # 本地同时预览中英文（/、/docs、/en、/en/docs）
pnpm typecheck # TypeScript 类型检查
pnpm build     # 静态构建并导出到 out/
pnpm preview   # 本地预览静态构建产物
```

Nginx 静态部署说明见 [DEPLOY.md](./DEPLOY.md)；文档写作规范见 [AGENTS.md](./AGENTS.md)。
