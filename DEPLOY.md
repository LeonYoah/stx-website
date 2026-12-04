# 在自己的服务器上部署 STX 网站（纯静态 + Nginx）

本工程通过 Next.js `output: 'export'` 生成纯静态文件到 `out/`，直接交由 Nginx 托管，线上无需常驻 Node.js 进程。中文首页是 `/`，中文文档是 `/docs`；英文首页是 `/en`，英文文档是 `/en/docs`。

## 本地开发（同时支持中英文）

```bash
pnpm install
pnpm dev
```

打开：
- 中文首页：`http://localhost:3000/`
- 中文文档：`http://localhost:3000/docs`
- 英文首页：`http://localhost:3000/en`
- 英文文档：`http://localhost:3000/en/docs`

## 构建静态产物

```bash
pnpm install --frozen-lockfile
SITE_URL=https://stxcli.com pnpm build
```

构建前会自动同步每篇文档的静态 `.md` 原文和中英文搜索索引到 `public/`，随后输出完整静态站点到 `out/`。如需将 45 秒视频托管到外部 CDN，构建时传入 `PROMO_VIDEO_BASE_URL`：

```bash
PROMO_VIDEO_BASE_URL=https://cdn.example.com/stx/video SITE_URL=https://stxcli.com pnpm build
```

## Nginx 配置示例

将 `out/` 目录复制到 `/var/www/stx-site/`：

```nginx
server {
    listen 80;
    server_name stxcli.com;
    root /var/www/stx-site;
    index index.html;

    # 兼容旧子路径和常见误拼入口
    location ^~ /stx-website/ {
        rewrite ^/stx-website/(.*)$ /$1 permanent;
    }
    location = /docs/install { return 301 /docs/get-started/quick-start; }
    location = /docs/getting-started { return 301 /docs/get-started/quick-start; }
    location = /en/docs/install { return 301 /en/docs/get-started/quick-start; }
    location = /en/docs/getting-started { return 301 /en/docs/get-started/quick-start; }
    location = /zh/docs/install { return 301 /docs/get-started/quick-start; }
    location = /zh/docs/getting-started { return 301 /docs/get-started/quick-start; }
    location ^~ /zh/docs/get-started/quick-start { return 301 /docs/get-started/quick-start; }

    # 静态 Markdown 原文
    location ~* \.md$ {
        default_type text/markdown;
        charset utf-8;
        try_files $uri =404;
    }

    # 视频和字幕 MIME 及缓存
    location ^~ /video/ {
        types { video/webm webm; video/mp4 mp4; image/webp webp; text/vtt vtt; }
        expires 30d;
        add_header Cache-Control "public";
    }

    # 静态资源长缓存
    location ^~ /_next/static/ {
        expires 365d;
        add_header Cache-Control "public, immutable";
    }

    # 无扩展名路由映射到 .html（Next.js trailingSlash: false）
    location / {
        try_files $uri $uri.html $uri/ =404;
    }

    error_page 404 /404.html;
    location = /404.html {
        internal;
    }
}
```

GitHub Actions 仅做类型检查和构建校验，不再发布到 GitHub Pages。
