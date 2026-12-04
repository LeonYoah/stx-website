import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeStringify from "rehype-stringify";
import { visit } from "unist-util-visit";
import { createHighlighter, type Highlighter } from "shiki";
import type { Locale } from "./i18n";
import { docHref } from "./i18n";
import {
  DOCS_CATEGORIES,
  DOCS_SECTIONS,
  flattenDocs,
  getDocsCategoryForSlug,
} from "./nav-config";

const CONTENT_ROOT = path.join(process.cwd(), "content", "docs");

export interface TocItem {
  id: string;
  title: string;
  depth: 2 | 3;
}

export interface CompiledDoc {
  id: string;
  locale: Locale;
  title: string;
  sidebarLabel: string;
  description: string;
  breadcrumb: { label: string; href?: string }[];
  html: string;
  rawMarkdown: string;
  toc: TocItem[];
  prev?: { label: string; href: string };
  next?: { label: string; href: string };
  editUrl: string;
  markdownUrl: string;
}

const ADMONITION_LABELS: Record<Locale, Record<string, string>> = {
  zh: {
    tip: "提示",
    note: "说明",
    info: "信息",
    warning: "注意",
    caution: "警告",
    danger: "危险",
  },
  en: {
    tip: "Tip",
    note: "Note",
    info: "Info",
    warning: "Warning",
    caution: "Caution",
    danger: "Danger",
  },
};

const CALLOUT_ICONS: Record<string, string> = {
  tip: `<svg class="docs-callout-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.25"/><path d="M8 7.5v3.25"/><circle cx="8" cy="5.2" r="0.6" fill="currentColor" stroke="none"/></svg>`,
  note: `<svg class="docs-callout-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.25"/><path d="M8 7.5v3.25"/><circle cx="8" cy="5.2" r="0.6" fill="currentColor" stroke="none"/></svg>`,
  info: `<svg class="docs-callout-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.25"/><path d="M8 7.5v3.25"/><circle cx="8" cy="5.2" r="0.6" fill="currentColor" stroke="none"/></svg>`,
  warning: `<svg class="docs-callout-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.15 2.55 1.72 12a1 1 0 0 0 .86 1.5h10.84a1 1 0 0 0 .86-1.5L8.85 2.55a1 1 0 0 0-1.7 0Z"/><path d="M8 6.2v3.2"/><circle cx="8" cy="11.4" r="0.6" fill="currentColor" stroke="none"/></svg>`,
  caution: `<svg class="docs-callout-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.15 2.55 1.72 12a1 1 0 0 0 .86 1.5h10.84a1 1 0 0 0 .86-1.5L8.85 2.55a1 1 0 0 0-1.7 0Z"/><path d="M8 6.2v3.2"/><circle cx="8" cy="11.4" r="0.6" fill="currentColor" stroke="none"/></svg>`,
  danger: `<svg class="docs-callout-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.25"/><path d="M8 5v3.5"/><circle cx="8" cy="11" r="0.6" fill="currentColor" stroke="none"/></svg>`,
};

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ["github-light"],
      langs: [
        "bash",
        "shell",
        "sh",
        "yaml",
        "yml",
        "json",
        "sql",
        "go",
        "typescript",
        "javascript",
        "ini",
        "toml",
        "properties",
        "dockerfile",
        "nginx",
        "markdown",
        "text",
      ],
    });
  }
  return highlighterPromise;
}

/** GitHub / Docusaurus compatible heading slugifier (preserves CJK characters). */
export function slugifyHeading(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s+/g, "-");
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Convert Docusaurus `:::tip Custom Title` into remark-directive `:::tip[Custom Title]`. */
function normalizeDocusaurusAdmonitions(md: string): string {
  return md.replace(
    /^(:::(?:tip|note|info|warning|caution|danger))[ \t]+([^\n\[][^\n]*)$/gm,
    "$1[$2]",
  );
}

function extractNodeText(node: any): string {
  if (!node) return "";
  if (typeof node.value === "string") return node.value;
  if (Array.isArray(node.children)) {
    return node.children.map(extractNodeText).join("");
  }
  return "";
}

/** Parse and strip Docusaurus/MDX `{#custom-id}` suffix from heading AST nodes. */
function extractCustomHeadingId(node: any): string | null {
  if (!Array.isArray(node.children) || node.children.length === 0) return null;
  const last = node.children[node.children.length - 1];
  if (last?.type !== "text" || typeof last.value !== "string") return null;
  const match = /\s*\{#([^\s}]+)\}\s*$/.exec(last.value);
  if (!match) return null;
  last.value = last.value.slice(0, match.index).replace(/\s+$/, "");
  if (!last.value) {
    node.children.pop();
  }
  return match[1];
}

function resolveDocLink(href: string, currentDocId: string, locale: Locale): string {
  if (
    !href ||
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.startsWith("mailto:") ||
    href.startsWith("#")
  ) {
    return href;
  }

  if (href.startsWith("/img/") || href.startsWith("/video/")) {
    return href;
  }

  const [pathPart, hashPart] = href.split("#");
  const hash = hashPart ? `#${hashPart}` : "";

  if (pathPart.startsWith("/docs/") || pathPart === "/docs") {
    if (locale === "en") return `/en${pathPart}${hash}`;
    return `${pathPart}${hash}`;
  }
  if (pathPart.startsWith("/en/docs")) {
    return `${pathPart}${hash}`;
  }

  // Relative markdown link like ./overview or ../architecture/cli
  const currentDir = path.posix.dirname(currentDocId === "index" ? "" : currentDocId);
  const baseDir = currentDir === "." ? "/" : `/${currentDir}/`;
  const resolved = path.posix.resolve(baseDir, pathPart).replace(/^\/+/, "").replace(/\.mdx?$/, "");
  return `${docHref(locale, resolved)}${hash}`;
}

/**
 * MindCloud-style compact breadcrumb: Category > Section (> Sub-category),
 * without a repetitive "Docs >" prefix on every subpage.
 */
function buildBreadcrumb(docId: string, locale: Locale): { label: string; href?: string }[] {
  const catKey = getDocsCategoryForSlug(docId);
  const catMeta = DOCS_CATEGORIES.find((c) => c.key === catKey);
  const crumbs: { label: string; href?: string }[] = [];

  if (catMeta) {
    crumbs.push({
      label: catMeta.label[locale],
      href: docId === catMeta.defaultSlug ? undefined : docHref(locale, catMeta.defaultSlug),
    });
  }

  for (const section of DOCS_SECTIONS) {
    for (const item of section.items) {
      if (item.type === "doc" && item.id === docId) {
        if (!catMeta || section.label[locale] !== catMeta.label[locale]) {
          crumbs.push({ label: section.label[locale] });
        }
        return crumbs;
      }
      if (item.type === "category") {
        if (item.linkId === docId) {
          crumbs.push({ label: item.label[locale] });
          return crumbs;
        }
        const matched = item.items.find((c) => c.id === docId);
        if (matched) {
          crumbs.push({ label: item.label[locale], href: docHref(locale, item.linkId) });
          return crumbs;
        }
      }
    }
  }

  return crumbs;
}

export function getAllDocSlugs(locale: Locale): string[][] {
  const dir = path.join(CONTENT_ROOT, locale);
  const slugs: string[][] = [];

  function scan(current: string) {
    if (!fs.existsSync(current)) return;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        scan(full);
      } else if (entry.name.endsWith(".md") || entry.name.endsWith(".mdx")) {
        const rel = path.relative(dir, full).replace(/\\/g, "/").replace(/\.mdx?$/, "");
        if (rel === "index") continue;
        slugs.push(rel.split("/"));
      }
    }
  }

  scan(dir);
  return slugs;
}

export async function getCompiledDoc(locale: Locale, slugParts: string[]): Promise<CompiledDoc | null> {
  const docId = slugParts.join("/");
  const basePath = path.join(CONTENT_ROOT, locale, ...slugParts);
  const filePath = fs.existsSync(`${basePath}.md`)
    ? `${basePath}.md`
    : fs.existsSync(`${basePath}.mdx`)
      ? `${basePath}.mdx`
      : null;

  if (!filePath) return null;

  const fileRaw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(fileRaw);
  const title = String(data.title || docId);
  const sidebarLabel = String(data.sidebar_label || title);
  const description = String(data.description || "");

  const normalizedMd = normalizeDocusaurusAdmonitions(content);
  const highlighter = await getHighlighter();
  const loadedLangs = new Set(highlighter.getLoadedLanguages());

  const toc: TocItem[] = [];
  const usedIds = new Map<string, number>();

  const nextId = (rawText: string) => {
    const base = slugifyHeading(rawText) || "section";
    const count = usedIds.get(base) || 0;
    usedIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };

  const zoomText = locale === "zh" ? "查看大图" : "Zoom";
  const diagramZoomText = locale === "zh" ? "放大图表" : "Expand diagram";
  const diagramLoadingText = locale === "zh" ? "正在渲染架构图..." : "Rendering diagram...";

  const remarkTransform = () => (tree: any) => {
    visit(tree, (node: any) => {
      // Admonitions: :::tip / :::note / :::warning (clean left-accent editorial callout)
      if (node.type === "containerDirective") {
        const kind = (node.name || "note").toLowerCase();
        const labelMap = ADMONITION_LABELS[locale];
        let customTitle = "";
        if (Array.isArray(node.children) && node.children[0]?.data?.directiveLabel) {
          customTitle = extractNodeText(node.children.shift());
        }
        const badge = customTitle || labelMap[kind] || kind;
        const iconSvg = CALLOUT_ICONS[kind] || CALLOUT_ICONS.note;
        node.data = node.data || {};
        node.data.hName = "div";
        node.data.hProperties = {
          className: `docs-callout docs-callout--${kind}`,
        };
        node.children = [
          {
            type: "html",
            value: `<div class="docs-callout-title">${iconSvg}<span>${escapeHtml(badge)}</span></div>`,
          },
          {
            type: "blockquote",
            data: {
              hName: "div",
              hProperties: { className: "docs-callout-body" },
            },
            children: node.children,
          },
        ];
      }

      // Headings -> support {#custom-id}, assign deterministic ID + populate TOC + hover anchor
      if (node.type === "heading" && (node.depth === 2 || node.depth === 3 || node.depth === 4)) {
        const customId = extractCustomHeadingId(node);
        const plain = extractNodeText(node).trim();
        const id = customId || nextId(plain);
        if (customId) {
          usedIds.set(customId, (usedIds.get(customId) || 0) + 1);
        }
        node.data = node.data || {};
        node.data.hProperties = {
          ...(node.data.hProperties || {}),
          id,
          className: "docs-mdx-heading",
        };
        if (node.depth === 2 || node.depth === 3) {
          toc.push({ id, title: plain, depth: node.depth });
        }
        node.children = [
          {
            type: "html",
            value: `<span class="docs-mdx-heading-content">`,
          },
          ...node.children,
          {
            type: "html",
            value: `</span><button type="button" class="docs-mdx-heading-anchor" data-copy-anchor="${escapeHtml(id)}" aria-label="${locale === "zh" ? "复制标题链接" : "Copy heading link"}"></button>`,
          },
        ];
      }

      // Rewrite relative / localized links
      if (node.type === "link" && typeof node.url === "string") {
        node.url = resolveDocLink(node.url, docId, locale);
        if (node.url.startsWith("http://") || node.url.startsWith("https://")) {
          node.data = node.data || {};
          node.data.hProperties = {
            target: "_blank",
            rel: "noopener noreferrer",
          };
        }
      }

      // Code blocks: Mermaid (skeleton + click-to-zoom) vs Shiki highlighted blocks
      if (node.type === "code") {
        const lang = (node.lang || "text").toLowerCase();
        const rawCode = String(node.value || "");
        const meta = String(node.meta || "");
        const titleMatch = /title="([^"]+)"/.exec(meta);
        const codeTitle = titleMatch ? titleMatch[1] : "";

        if (lang === "mermaid") {
          node.type = "html";
          node.value = `<div class="docs-mermaid-card" data-mermaid-card><div class="docs-mermaid-host" data-mermaid="${escapeHtml(rawCode)}"><span class="docs-mermaid-loading">${escapeHtml(diagramLoadingText)}</span></div><button type="button" class="docs-mermaid-zoom" data-zoom-mermaid aria-label="${escapeHtml(diagramZoomText)}">${escapeHtml(diagramZoomText)}</button></div>`;
          return;
        }

        const shikiLang =
          lang === "hocon" || lang === "conf"
            ? "ini"
            : loadedLangs.has(lang)
              ? lang
              : "text";

        const highlighted = highlighter.codeToHtml(rawCode, {
          lang: shikiLang,
          theme: "github-light",
        });

        const headerHtml = `<div class="docs-code-header"><span class="docs-code-lang">${escapeHtml(
          codeTitle || (lang === "text" ? "plain" : lang),
        )}</span><button type="button" class="docs-code-copy" data-copy-code aria-label="${
          locale === "zh" ? "复制代码" : "Copy code"
        }">${locale === "zh" ? "复制" : "Copy"}</button></div>`;

        node.type = "html";
        node.value = `<div class="docs-code-block">${headerHtml}<div class="docs-code-body">${highlighted}</div></div>`;
      }
    });

    // Wrap standalone images in crisp figures with captions + hover zoom affordance
    visit(tree, "paragraph", (node: any, index: number | undefined, parent: any) => {
      if (
        parent &&
        typeof index === "number" &&
        node.children?.length === 1 &&
        node.children[0].type === "image"
      ) {
        const img = node.children[0];
        const src = String(img.url || "");
        const alt = String(img.alt || "");
        parent.children[index] = {
          type: "html",
          value: `<figure class="docs-figure"><button type="button" class="docs-figure-trigger" data-lightbox-src="${escapeHtml(src)}" data-lightbox-alt="${escapeHtml(alt)}"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" /><span class="docs-figure-zoom" aria-hidden="true">${escapeHtml(zoomText)}</span></button>${
            alt ? `<figcaption>${escapeHtml(alt)}</figcaption>` : ""
          }</figure>`,
        };
      }
    });

    // Wrap markdown tables in horizontal scroll frame matching MindCloud editorial table style
    visit(tree, "table", (node: any, index: number | undefined, parent: any) => {
      if (parent && typeof index === "number" && !node._wrapped) {
        node._wrapped = true;
        parent.children[index] = {
          type: "blockquote",
          data: {
            hName: "div",
            hProperties: { className: "docs-table-wrap" },
          },
          children: [node],
        };
      }
    });
  };

  const processed = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkDirective)
    .use(remarkTransform)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(normalizedMd);

  const flat = flattenDocs(locale);
  const idx = flat.findIndex((item) => item.id === docId);
  const prevItem = idx > 0 ? flat[idx - 1] : undefined;
  const nextItem = idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : undefined;

  const cleanMarkdown = content.trim().startsWith("# ")
    ? content.trim()
    : `# ${title}\n\n${content.trim()}`;

  const relSource = `content/docs/${locale}/${docId}.md`;

  return {
    id: docId,
    locale,
    title,
    sidebarLabel,
    description,
    breadcrumb: buildBreadcrumb(docId, locale),
    html: String(processed),
    rawMarkdown: cleanMarkdown,
    toc,
    prev: prevItem ? { label: prevItem.label, href: docHref(locale, prevItem.id) } : undefined,
    next: nextItem ? { label: nextItem.label, href: docHref(locale, nextItem.id) } : undefined,
    editUrl: `https://github.com/LeonYoah/stx-website/tree/main/${relSource}`,
    markdownUrl: `${docHref(locale, docId)}.md`,
  };
}
