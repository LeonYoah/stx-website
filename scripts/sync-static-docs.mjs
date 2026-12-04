import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content", "docs");
const PUBLIC_DIR = path.join(ROOT, "public");

const SECTION_LABELS = {
  zh: {
    "get-started": "快速入门",
    architecture: "架构设计",
    "host-cluster": "主机和集群",
    workbench: "作业",
    "packages-plugins": "安装包和插件",
    "alerts-diagnostics": "告警和诊断",
  },
  en: {
    "get-started": "Getting started",
    architecture: "Architecture",
    "host-cluster": "Hosts & clusters",
    workbench: "Jobs",
    "packages-plugins": "Packages & plugins",
    "alerts-diagnostics": "Alerts & diagnostics",
  },
};

function walk(dir, base = dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full, base));
    } else if (entry.name.endsWith(".md") || entry.name.endsWith(".mdx")) {
      results.push({
        full,
        rel: path.relative(base, full).replace(/\\/g, "/"),
      });
    }
  }
  return results;
}

function stripMarkdown(md) {
  return md
    .replace(/^import\s+.*$/gm, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^:::\w*.*$/gm, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_~|>-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractHeadings(md) {
  const headings = [];
  let inFence = false;
  for (const line of md.split(/\r?\n/)) {
    if (line.trim().startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (match) {
      headings.push(
        match[2]
          .replace(/\s*\{#[^\s}]+\}\s*$/, "")
          .replace(/`([^`]+)`/g, "$1")
          .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
          .trim(),
      );
    }
  }
  return headings;
}

function syncLocale(locale) {
  const srcRoot = path.join(CONTENT_DIR, locale);
  const outDocsRoot = locale === "zh" ? path.join(PUBLIC_DIR, "docs") : path.join(PUBLIC_DIR, "en", "docs");
  fs.rmSync(outDocsRoot, { recursive: true, force: true });

  const files = walk(srcRoot);
  const index = [];

  for (const file of files) {
    const raw = fs.readFileSync(file.full, "utf8");
    const { data, content } = matter(raw);
    const slug = file.rel.replace(/\.mdx?$/, "");
    const isIndex = slug === "index";
    const route =
      locale === "zh"
        ? isIndex
          ? "/docs"
          : `/docs/${slug}`
        : isIndex
          ? "/en/docs"
          : `/en/docs/${slug}`;

    // Write static .md alternate for "View as Markdown" / "Copy as Markdown"
    if (!isIndex) {
      const mdOutPath = path.join(outDocsRoot, `${slug}.md`);
      fs.mkdirSync(path.dirname(mdOutPath), { recursive: true });
      const titleLine = data.title ? `# ${data.title}\n\n` : "";
      const cleaned = content.trim().startsWith("# ") ? content.trim() : `${titleLine}${content.trim()}`;
      fs.writeFileSync(mdOutPath, `${cleaned}\n`, "utf8");
    }

    const topSection = slug.split("/")[0];
    const sectionLabel = isIndex
      ? locale === "zh"
        ? "文档中心"
        : "Documentation"
      : SECTION_LABELS[locale][topSection] || topSection;

    const plainText = stripMarkdown(content);
    const description =
      typeof data.description === "string" && data.description.trim()
        ? data.description.trim()
        : plainText.slice(0, 140);

    index.push({
      id: slug,
      title: String(data.title || slug),
      sidebarLabel: String(data.sidebar_label || data.title || slug),
      section: sectionLabel,
      href: route,
      description,
      headings: extractHeadings(content),
      excerpt: plainText.slice(0, 1200),
    });
  }

  fs.writeFileSync(
    path.join(PUBLIC_DIR, `search-index-${locale}.json`),
    JSON.stringify(index),
    "utf8",
  );
  console.log(`[sync-static-docs] ${locale}: ${index.length} pages indexed and exported.`);
}

syncLocale("zh");
syncLocale("en");
