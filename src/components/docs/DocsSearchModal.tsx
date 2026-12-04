"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { ArrowRight, Search } from "lucide-react";
import type { Locale } from "@/lib/i18n";

interface SearchEntry {
  id: string;
  title: string;
  sidebarLabel: string;
  section: string;
  href: string;
  description: string;
  headings: string[];
  excerpt: string;
}

function highlightMatch(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="docs-search-match">{text.slice(idx, idx + q.length)}</span>
      {text.slice(idx + q.length)}
    </>
  );
}

export function DocsSearchModal({
  locale,
  open,
  onOpenChange,
}: {
  locale: Locale;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [entries, setEntries] = useState<SearchEntry[]>([]);
  const [query, setQuery] = useState("");
  const [loadedLocale, setLoadedLocale] = useState<Locale | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open || loadedLocale === locale) return;
    let cancelled = false;
    fetch(`/search-index-${locale}.json`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data: SearchEntry[]) => {
        if (!cancelled) {
          setEntries(data);
          setLoadedLocale(locale);
        }
      })
      .catch(() => {
        if (!cancelled) setEntries([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, locale, loadedLocale]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 12);
    return entries
      .map((item) => {
        const titleHit = item.title.toLowerCase().includes(q) ? 4 : 0;
        const headingHit = item.headings.some((h) => h.toLowerCase().includes(q)) ? 3 : 0;
        const descHit = item.description.toLowerCase().includes(q) ? 2 : 0;
        const bodyHit = item.excerpt.toLowerCase().includes(q) ? 1 : 0;
        const score = titleHit + headingHit + descHit + bodyHit;
        return { item, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.item)
      .slice(0, 18);
  }, [entries, query]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="docs-search-overlay" />
        <Dialog.Content
          className="docs-search-dialog"
          aria-label={locale === "zh" ? "搜索 STX 文档" : "Search STX documentation"}
        >
          <Dialog.Title className="sr-only">
            {locale === "zh" ? "搜索文档" : "Search documentation"}
          </Dialog.Title>
          <Command shouldFilter={false}>
            <div className="docs-search-input-row">
              <Search size={16} color="#777880" />
              <Command.Input
                className="docs-search-input"
                value={query}
                onValueChange={setQuery}
                placeholder={
                  locale === "zh"
                    ? "搜索文档标题、CLI 命令或配置项..."
                    : "Search docs, CLI commands, or settings..."
                }
                autoFocus
              />
            </div>

            <Command.List className="docs-search-list">
              {filtered.length === 0 ? (
                <div className="docs-search-empty">
                  {locale === "zh" ? "没有找到匹配的文档" : "No matching documentation found."}
                </div>
              ) : (
                filtered.map((item) => (
                  <Command.Item
                    key={item.id}
                    value={`${item.title} ${item.section} ${item.id}`}
                    className="docs-search-item"
                    onSelect={() => {
                      onOpenChange(false);
                      setQuery("");
                      router.push(item.href);
                    }}
                  >
                    <div className="docs-search-item-copy">
                      <div className="docs-search-item-head">
                        <span className="docs-search-item-section">{item.section}</span>
                        <span style={{ color: "#bababf" }}>/</span>
                        <span>{highlightMatch(item.title, query)}</span>
                      </div>
                      <span className="docs-search-item-desc">
                        {highlightMatch(item.description, query)}
                      </span>
                    </div>
                    <ArrowRight size={14} color="#94959d" style={{ flexShrink: 0 }} />
                  </Command.Item>
                ))
              )}
            </Command.List>

            <div className="docs-search-footer">
              <span>
                <kbd>↑</kbd>
                <kbd>↓</kbd>
                {locale === "zh" ? "选择" : "Navigate"}
              </span>
              <span>
                <kbd>↵</kbd>
                {locale === "zh" ? "打开" : "Open"}
              </span>
              <span>
                <kbd>ESC</kbd>
                {locale === "zh" ? "关闭" : "Close"}
              </span>
            </div>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
