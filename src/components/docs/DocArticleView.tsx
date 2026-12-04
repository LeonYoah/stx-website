import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronRight, List, Pencil } from "lucide-react";
import type { CompiledDoc } from "@/lib/docs";
import { docHref } from "@/lib/i18n";
import { DocsArticleClient } from "./DocsArticleClient";
import { DocsRightRail } from "./DocsRightRail";

export function DocArticleView({ doc }: { doc: CompiledDoc }) {
  const isZh = doc.locale === "zh";

  return (
    <>
      <main className="docs-main" id="main-content">
        <article className="docs-article">
          <header className="docs-article-header">
            {doc.breadcrumb.length > 0 ? (
              <nav
                className="docs-breadcrumb"
                aria-label={isZh ? "面包屑导航" : "Breadcrumb"}
              >
                {doc.breadcrumb.map((crumb, idx) => (
                  <React.Fragment key={`${crumb.label}-${idx}`}>
                    {idx > 0 ? <ChevronRight size={12} color="#94959d" aria-hidden="true" /> : null}
                    {crumb.href ? (
                      <Link href={crumb.href}>{crumb.label}</Link>
                    ) : (
                      <span>{crumb.label}</span>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            ) : null}

            <h1>{doc.title}</h1>
            {doc.description ? (
              <p className="docs-article-desc">{doc.description}</p>
            ) : null}
          </header>

          {/* Compact mobile/tablet collapsible TOC shown when right rail hides (< 1200px) */}
          {doc.toc.length > 1 ? (
            <details className="docs-mobile-toc">
              <summary className="docs-mobile-toc-summary">
                <span className="docs-mobile-toc-label">
                  <List size={14} aria-hidden="true" />
                  <span>{isZh ? "本页目录" : "On this page"}</span>
                </span>
                <ChevronDown size={14} className="docs-mobile-toc-chevron" aria-hidden="true" />
              </summary>
              <ol className="docs-mobile-toc-list">
                {doc.toc.map((item) => (
                  <li key={item.id} data-depth={item.depth}>
                    <a href={`#${item.id}`}>{item.title}</a>
                  </li>
                ))}
              </ol>
            </details>
          ) : null}

          <DocsArticleClient locale={doc.locale} html={doc.html} />

          <footer className="docs-article-footer">
            <a
              href={doc.editUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="docs-edit-link"
            >
              <Pencil size={13} aria-hidden="true" />
              <span>{isZh ? "在 GitHub 上编辑此页" : "Edit this page on GitHub"}</span>
            </a>

            {doc.prev || doc.next ? (
              <nav
                className="docs-pagination"
                aria-label={isZh ? "上下篇导航" : "Pagination"}
              >
                {doc.prev ? (
                  <Link href={doc.prev.href} className="docs-page-nav-card">
                    <span className="docs-page-nav-kicker">
                      <ArrowLeft size={12} aria-hidden="true" />
                      <span>{isZh ? "上一篇" : "Previous"}</span>
                    </span>
                    <span className="docs-page-nav-label">{doc.prev.label}</span>
                  </Link>
                ) : null}
                {doc.next ? (
                  <Link
                    href={doc.next.href}
                    className="docs-page-nav-card docs-page-nav-card--next"
                  >
                    <span className="docs-page-nav-kicker">
                      <span>{isZh ? "下一篇" : "Next"}</span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </span>
                    <span className="docs-page-nav-label">{doc.next.label}</span>
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </footer>
        </article>
      </main>

      <DocsRightRail
        locale={doc.locale}
        title={doc.title}
        pagePath={docHref(doc.locale, doc.id)}
        markdownUrl={doc.markdownUrl}
        rawMarkdown={doc.rawMarkdown}
        toc={doc.toc}
      />
    </>
  );
}
