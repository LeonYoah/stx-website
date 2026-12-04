"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BookOpen, ChevronDown, Cpu, Search, Server } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { docHref } from "@/lib/i18n";
import {
  DOCS_CATEGORIES,
  DOCS_SECTIONS,
  getDocsCategoryForSlug,
  type DocsCategoryKey,
} from "@/lib/nav-config";
import { DocsSearchModal } from "./DocsSearchModal";

const CATEGORY_ICONS: Record<DocsCategoryKey, React.ComponentType<{ size?: number }>> = {
  start: BookOpen,
  infra: Server,
  jobs: Cpu,
  observe: Activity,
};

export function DocsShell({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/docs";
  const normalizedPath = pathname.replace(/\/+$/, "") || "/docs";
  const currentSlug = normalizedPath.replace(/^\/(?:en\/)?docs\/?/, "") || "index";
  const activeCategory = getDocsCategoryForSlug(currentSlug);

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onToggle = () => setMobileOpen((prev) => !prev);
    window.addEventListener("stx:toggle-docs-sidebar", onToggle);
    return () => window.removeEventListener("stx:toggle-docs-sidebar", onToggle);
  }, []);

  const isCurrent = (id: string) => {
    const target = docHref(locale, id).replace(/\/+$/, "");
    return normalizedPath === target;
  };

  const toggleGroup = (key: string) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeCategoryIndex = Math.max(
    DOCS_CATEGORIES.findIndex((cat) => cat.key === activeCategory),
    0,
  );
  const visibleSections = DOCS_SECTIONS.filter((s) => s.category === activeCategory);

  return (
    <div className="docs-shell">
      <div
        className={`docs-sidebar-backdrop${mobileOpen ? " is-open" : ""}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      <aside
        className={`docs-sidebar${mobileOpen ? " is-open" : ""}`}
        aria-label={locale === "zh" ? "文档导航" : "Documentation navigation"}
      >
        <div className="docs-sidebar-inner">
          <button
            type="button"
            className="docs-search-trigger"
            onClick={() => setSearchOpen(true)}
          >
            <span className="docs-search-trigger-left">
              <Search size={14} color="#94959d" />
              <span>{locale === "zh" ? "搜索文档..." : "Search docs..."}</span>
            </span>
            <kbd>⌘K</kbd>
          </button>

          {/* MindCloud-exact scoped Category stack card with sliding white cursor and route navigation */}
          <div className="docs-guide-card">
            <div className="docs-guide-card-header">
              <span>{locale === "zh" ? "分类" : "Category"}</span>
            </div>
            <div
              className="docs-guide-card-options"
              style={
                {
                  "--docs-guide-cursor-offset": `${activeCategoryIndex * 34}px`,
                  "--docs-guide-option-count": DOCS_CATEGORIES.length,
                } as React.CSSProperties
              }
            >
              <span className="docs-guide-card-cursor" aria-hidden="true" />
              {DOCS_CATEGORIES.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.key];
                const isActive = cat.key === activeCategory;
                return (
                  <Link
                    key={cat.key}
                    href={docHref(locale, cat.defaultSlug)}
                    aria-current={isActive ? "true" : undefined}
                    className={`docs-guide-card-option${isActive ? " is-active" : ""}`}
                  >
                    <span className="docs-guide-card-icon" aria-hidden="true">
                      <Icon size={15} />
                    </span>
                    <span>{cat.label[locale]}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* MindCloud-exact depth-indented collapsible navigation tree (depth 0 = 12px, depth 1 = 26px) */}
          <nav className="docs-sidebar-nav">
            {visibleSections.map((section) => {
              const hasNestedCategories = section.items.some((it) => it.type === "category");

              // When a category already owns nested folders (e.g. 主机和集群 -> 概览 + 主机管理 + 集群管理),
              // render items directly at depth 0 so we don't add a redundant wrapper level.
              if (hasNestedCategories) {
                return (
                  <div key={section.key} className="docs-sidebar-group">
                    {section.items.map((item) => {
                      if (item.type === "doc") {
                        return (
                          <Link
                            key={item.id}
                            href={docHref(locale, item.id)}
                            className={`docs-sidebar-link docs-sidebar-link--d0${
                              isCurrent(item.id) ? " is-active" : ""
                            }`}
                          >
                            {item.label[locale]}
                          </Link>
                        );
                      }

                      const isOpen = !collapsed[item.id];
                      return (
                        <div key={item.id} className="docs-sidebar-group">
                          <div className="docs-sidebar-group-row">
                            <Link
                              href={docHref(locale, item.linkId)}
                              className={`docs-sidebar-group-link${
                                isCurrent(item.linkId) ? " is-active" : ""
                              }`}
                            >
                              {item.label[locale]}
                            </Link>
                            <button
                              type="button"
                              className={`docs-sidebar-chevron${isOpen ? " is-open" : ""}`}
                              onClick={() => toggleGroup(item.id)}
                              aria-expanded={isOpen}
                              aria-label={item.label[locale]}
                            >
                              <ChevronDown size={14} />
                            </button>
                          </div>
                          {isOpen ? (
                            <div className="docs-sidebar-items">
                              {item.items.map((child) => (
                                <Link
                                  key={child.id}
                                  href={docHref(locale, child.id)}
                                  className={`docs-sidebar-link docs-sidebar-link--d1${
                                    isCurrent(child.id) ? " is-active" : ""
                                  }`}
                                >
                                  {child.label[locale]}
                                </Link>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                );
              }

              // Standard MindCloud collapsible section: depth-0 heading + right chevron, depth-1 indented pages
              const isOpen = !collapsed[section.key];
              return (
                <div key={section.key} className="docs-sidebar-group">
                  <button
                    type="button"
                    className="docs-sidebar-group-trigger"
                    onClick={() => toggleGroup(section.key)}
                    aria-expanded={isOpen}
                  >
                    <span>{section.label[locale]}</span>
                    <ChevronDown
                      size={14}
                      className={`docs-sidebar-trigger-icon${isOpen ? " is-open" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen ? (
                    <div className="docs-sidebar-items">
                      {section.items.map((item) =>
                        item.type === "doc" ? (
                          <Link
                            key={item.id}
                            href={docHref(locale, item.id)}
                            className={`docs-sidebar-link docs-sidebar-link--d1${
                              isCurrent(item.id) ? " is-active" : ""
                            }`}
                          >
                            {item.label[locale]}
                          </Link>
                        ) : null,
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </nav>
        </div>
      </aside>

      <div className="docs-layout">{children}</div>

      <DocsSearchModal locale={locale} open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
