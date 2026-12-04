"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, FileText, Sparkles } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/i18n";
import type { TocItem } from "@/lib/docs";
import { openStxAskAi } from "@/components/KapaAskAi";

export function DocsRightRail({
  locale,
  title,
  pagePath,
  markdownUrl,
  rawMarkdown,
  toc,
}: {
  locale: Locale;
  title: string;
  pagePath: string;
  markdownUrl?: string;
  rawMarkdown?: string;
  toc: TocItem[];
}) {
  const [activeId, setActiveId] = useState(toc[0]?.id || "");
  const [copied, setCopied] = useState(false);

  // Reset active TOC heading on page navigation & keep scroll-spy accurate to bottom of page
  useEffect(() => {
    setActiveId(toc[0]?.id || "");
    if (!toc.length) return;

    const headings = toc
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!headings.length) return;

    const updateActive = () => {
      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight - scrollBottom < 48) {
        setActiveId(headings[headings.length - 1].id);
        return;
      }

      let current = headings[0].id;
      for (const el of headings) {
        if (el.getBoundingClientRect().top <= 96) {
          current = el.id;
        } else {
          break;
        }
      }
      setActiveId(current);
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    return () => window.removeEventListener("scroll", updateActive);
  }, [toc, pagePath]);

  const handleCopyMarkdown = () => {
    if (!rawMarkdown) return;
    void navigator.clipboard.writeText(rawMarkdown);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const targetUrl = `${SITE_URL}${markdownUrl || pagePath}`;
  const aiPrompt = encodeURIComponent(
    locale === "zh"
      ? `请先读取这篇 STX 官方文档的 Markdown 原文，再基于文档内容回答我的问题：\n\n文档标题：${title}\nMarkdown 地址：${targetUrl}\n\n请简要概括核心操作步骤、默认端口或关键参数、以及容易忽略的边界约束。`
      : `Read this STX documentation page in raw Markdown and answer my questions based on it:\n\nTitle: ${title}\nMarkdown URL: ${targetUrl}\n\nPlease summarize the key steps, default ports or settings, and important constraints.`,
  );

  return (
    <aside className="docs-right-rail" aria-label={locale === "zh" ? "本页目录和操作" : "Page details"}>
      <div className="docs-right-rail-inner">
        {toc.length > 0 ? (
          <nav className="docs-toc" aria-label={locale === "zh" ? "本页目录" : "On this page"}>
            <h2>{locale === "zh" ? "本页目录" : "On this page"}</h2>
            <ol>
              {toc.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    data-depth={item.depth}
                    data-active={activeId === item.id ? "true" : undefined}
                  >
                    {item.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        <div className="docs-ai-card" aria-label={locale === "zh" ? "快捷操作" : "Page actions"}>
          <ul className="docs-ai-list">
            {rawMarkdown ? (
              <li>
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className={`docs-ai-option${copied ? " is-copied" : ""}`}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>
                    {copied
                      ? locale === "zh"
                        ? "已复制 Markdown"
                        : "Copied Markdown"
                      : locale === "zh"
                        ? "复制为 Markdown"
                        : "Copy as Markdown"}
                  </span>
                </button>
              </li>
            ) : null}

            {markdownUrl ? (
              <li>
                <a
                  href={markdownUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="docs-ai-option"
                >
                  <FileText size={14} />
                  <span>{locale === "zh" ? "查看 Markdown 原文" : "View as Markdown"}</span>
                </a>
              </li>
            ) : null}

            <li>
              <button type="button" onClick={() => openStxAskAi()} className="docs-ai-option">
                <Sparkles size={14} />
                <span>{locale === "zh" ? "向 STX AI 提问" : "Ask STX AI"}</span>
              </button>
            </li>

            <li>
              <a
                href={`https://chatgpt.com/?q=${aiPrompt}&hints=search`}
                target="_blank"
                rel="noopener noreferrer"
                className="docs-ai-option"
              >
                <ExternalLink size={14} />
                <span>Ask ChatGPT</span>
              </a>
            </li>

            <li>
              <a
                href={`https://claude.ai/new?q=${aiPrompt}`}
                target="_blank"
                rel="noopener noreferrer"
                className="docs-ai-option"
              >
                <ExternalLink size={14} />
                <span>Ask Claude</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </aside>
  );
}
