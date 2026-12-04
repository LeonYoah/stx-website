"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Boxes,
  ChevronDown,
  Code2,
  Globe,
  Menu,
  PanelLeft,
  Server,
  Terminal,
  X,
} from "lucide-react";
import {
  docHref,
  getLocaleFromPath,
  homeHref,
  switchLocalePath,
  type Locale,
} from "@/lib/i18n";
import { DOCS_TOP_TABS } from "@/lib/nav-config";

type HeaderMenuKey = "platform" | "docs";

interface SiteHeaderProps {
  onOpenMobileDocsSidebar?: () => void;
}

export function SiteHeader({ onOpenMobileDocsSidebar }: SiteHeaderProps) {
  const pathname = usePathname() || "/";
  const locale: Locale = getLocaleFromPath(pathname);
  const isDocs = pathname.startsWith("/docs") || pathname.startsWith("/en/docs");
  const isHome = pathname === "/" || pathname === "/en";

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<HeaderMenuKey | null>(null);

  const navRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const openedByHoverRef = useRef<{ menu: HeaderMenuKey; at: number } | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeDropdownNow = useCallback(() => {
    clearCloseTimer();
    openedByHoverRef.current = null;
    setOpenMenu(null);
  }, [clearCloseTimer]);

  const openDropdown = useCallback(
    (menu: HeaderMenuKey, viaHover = false) => {
      clearCloseTimer();
      if (
        viaHover &&
        document.activeElement instanceof HTMLElement &&
        navRef.current?.contains(document.activeElement)
      ) {
        document.activeElement.blur();
      }
      if (viaHover) {
        openedByHoverRef.current = { menu, at: Date.now() };
      } else {
        openedByHoverRef.current = null;
      }
      setOpenMenu(menu);
    },
    [clearCloseTimer],
  );

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      openedByHoverRef.current = null;
      setOpenMenu(null);
    }, 120);
  }, [clearCloseTimer]);

  const handleTriggerClick = useCallback(
    (menu: HeaderMenuKey) => {
      if (openMenu !== menu) {
        openDropdown(menu, false);
        return;
      }
      // Keep the menu open if the user hovered onto the trigger and clicked immediately.
      if (
        openedByHoverRef.current?.menu === menu &&
        Date.now() - openedByHoverRef.current.at < 350
      ) {
        clearCloseTimer();
        openedByHoverRef.current = null;
        return;
      }
      closeDropdownNow();
    },
    [clearCloseTimer, closeDropdownNow, openDropdown, openMenu],
  );

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    closeDropdownNow();
  }, [pathname, closeDropdownNow]);

  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        navRef.current &&
        event.target instanceof Node &&
        !navRef.current.contains(event.target)
      ) {
        closeDropdownNow();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDropdownNow();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu, closeDropdownNow]);

  const overDark = isHome && !scrolled;
  const scrolledLight = isHome && scrolled;

  const targetLocale: Locale = locale === "zh" ? "en" : "zh";
  const switchedHref = switchLocalePath(pathname, targetLocale);

  // Extract current doc slug to highlight active docs top tab
  const currentDocSlug = isDocs
    ? pathname.replace(/^\/(?:en\/)?docs\/?/, "") || "index"
    : "";

  const isTabActive = (prefixes: readonly string[]) =>
    prefixes.some((p) =>
      p === "index"
        ? currentDocSlug === "index"
        : currentDocSlug === p || currentDocSlug.startsWith(`${p}/`),
    );

  const wrapperClass = [
    "stx-header-wrapper",
    isDocs ? "is-docs-mode" : "",
    overDark ? "is-over-dark" : "",
    scrolledLight ? "is-scrolled-light" : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (isDocs) {
    return (
      <header className={wrapperClass}>
        <div className="stx-header-main">
          <div className="stx-docs-header-left">
            <button
              type="button"
              className="stx-docs-mobile-sidebar-btn"
              onClick={() => {
                if (onOpenMobileDocsSidebar) {
                  onOpenMobileDocsSidebar();
                } else {
                  window.dispatchEvent(new CustomEvent("stx:toggle-docs-sidebar"));
                }
              }}
              aria-label={locale === "zh" ? "打开文档目录" : "Toggle docs navigation"}
            >
              <PanelLeft size={17} />
            </button>
            <Link href={homeHref(locale)} className="stx-header-logo-link" aria-label="STX">
              <img
                src="/img/stx-logo.png"
                alt="STX"
                className="stx-header-logo-img"
              />
            </Link>
            <Link href={docHref(locale, "index")} className="stx-docs-badge">
              Docs
            </Link>
          </div>

          <nav className="stx-header-nav" aria-label={locale === "zh" ? "文档分区" : "Docs sections"}>
            {DOCS_TOP_TABS.map((tab) => (
              <Link
                key={tab.key}
                href={docHref(locale, tab.slug)}
                className={`stx-nav-item${isTabActive(tab.matchPrefixes) ? " is-active" : ""}`}
              >
                {tab.label[locale]}
              </Link>
            ))}
          </nav>

          <div className="stx-header-right">
            <Link href={switchedHref} className="stx-header-lang" title={locale === "zh" ? "Switch to English" : "切换到中文"}>
              <Globe size={13} />
              <span>{locale === "zh" ? "EN" : "中文"}</span>
            </Link>
            <a
              href="https://github.com/LeonYoah/stx"
              target="_blank"
              rel="noopener noreferrer"
              className="stx-header-right-item"
            >
              GitHub
            </a>
            <a
              href="https://demo.stxcli.com"
              target="_blank"
              rel="noopener noreferrer"
              className="stx-header-right-item"
            >
              <span>{locale === "zh" ? "在线体验" : "Live demo"}</span>
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </header>
    );
  }

  return (
    <>
      <header className={wrapperClass}>
        <div className="stx-header-main">
          <Link href={homeHref(locale)} className="stx-header-logo-link" aria-label="STX">
            <img
              src="/img/stx-logo.png"
              alt="STX"
              className="stx-header-logo-img stx-header-logo-img--dark"
            />
            <img
              src="/img/stx-logo-dark.png"
              alt="STX"
              className="stx-header-logo-img stx-header-logo-img--light"
            />
          </Link>

          <nav
            ref={navRef}
            className={`stx-header-nav${openMenu ? " has-open-menu" : ""}`}
            aria-label={locale === "zh" ? "主导航" : "Main navigation"}
            onBlur={(event) => {
              if (
                event.relatedTarget instanceof Node &&
                !navRef.current?.contains(event.relatedTarget)
              ) {
                closeDropdownNow();
              }
            }}
          >
            {/* Platform Dropdown */}
            <div
              className={`stx-nav-shell${openMenu === "platform" ? " is-open" : ""}`}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  openDropdown("platform", true);
                }
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") {
                  scheduleClose();
                }
              }}
            >
              <button
                type="button"
                className="stx-nav-item"
                aria-expanded={openMenu === "platform"}
                aria-haspopup="true"
                onClick={() => handleTriggerClick("platform")}
                onFocus={() => {
                  if (openMenu && openMenu !== "platform") {
                    closeDropdownNow();
                  }
                }}
              >
                <span>{locale === "zh" ? "产品能力" : "Platform"}</span>
                <ChevronDown size={13} />
              </button>
              <div className="stx-nav-dropdown">
                <div className="stx-nav-dropdown-panel">
                  <div className="stx-nav-dropdown-primary">
                    <p className="stx-nav-dropdown-heading">
                      {locale === "zh" ? "核心运维模块" : "Core modules"}
                    </p>
                    <div className="stx-nav-dropdown-list">
                      <Link
                        href={docHref(locale, "host-cluster/overview")}
                        className="stx-nav-dropdown-link"
                        onClick={closeDropdownNow}
                      >
                        <span className="stx-nav-dropdown-icon">
                          <Server size={18} />
                        </span>
                        <span>
                          <span className="stx-nav-dropdown-title">
                            {locale === "zh" ? "主机与集群管理" : "Hosts & clusters"}
                          </span>
                          <span className="stx-nav-dropdown-desc">
                            {locale === "zh"
                              ? "物理机、Kubernetes Session 和 Application 统一纳管"
                              : "Standalone, Kubernetes Session, and Application modes"}
                          </span>
                        </span>
                      </Link>
                      <Link
                        href={docHref(locale, "workbench/overview")}
                        className="stx-nav-dropdown-link"
                        onClick={closeDropdownNow}
                      >
                        <span className="stx-nav-dropdown-icon">
                          <Code2 size={18} />
                        </span>
                        <span>
                          <span className="stx-nav-dropdown-title">
                            {locale === "zh" ? "作业调试工作台" : "Debug workbench"}
                          </span>
                          <span className="stx-nav-dropdown-desc">
                            {locale === "zh"
                              ? "HOCON 编辑、连接探测、DAG 预览和版本发布"
                              : "HOCON editing, connection test, DAG preview & releases"}
                          </span>
                        </span>
                      </Link>
                      <Link
                        href={docHref(locale, "alerts-diagnostics/builtin-monitoring")}
                        className="stx-nav-dropdown-link"
                        onClick={closeDropdownNow}
                      >
                        <span className="stx-nav-dropdown-icon">
                          <Activity size={18} />
                        </span>
                        <span>
                          <span className="stx-nav-dropdown-title">
                            {locale === "zh" ? "监控告警诊断" : "Monitoring & diagnostics"}
                          </span>
                          <span className="stx-nav-dropdown-desc">
                            {locale === "zh"
                              ? "内置指标、AlertHub 告警、错误归因和巡检报告"
                              : "Built-in metrics, AlertHub, error center & reports"}
                          </span>
                        </span>
                      </Link>
                    </div>
                  </div>
                  <div className="stx-nav-dropdown-secondary">
                    <p className="stx-nav-dropdown-heading">
                      {locale === "zh" ? "自动化与插件" : "Automation & ecosystem"}
                    </p>
                    <div className="stx-nav-dropdown-list">
                      <Link
                        href={docHref(locale, "architecture/cli")}
                        className="stx-nav-dropdown-link"
                        onClick={closeDropdownNow}
                      >
                        <span className="stx-nav-dropdown-icon">
                          <Terminal size={18} />
                        </span>
                        <span>
                          <span className="stx-nav-dropdown-title">
                            {locale === "zh" ? "AI Agent (CLI + Skill)" : "AI Agent (CLI + Skill)"}
                          </span>
                          <span className="stx-nav-dropdown-desc">
                            {locale === "zh" ? "分层权限的智能运维入口" : "Tiered-risk CLI for Agents"}
                          </span>
                        </span>
                      </Link>
                      <Link
                        href={docHref(locale, "packages-plugins/plugin-marketplace")}
                        className="stx-nav-dropdown-link"
                        onClick={closeDropdownNow}
                      >
                        <span className="stx-nav-dropdown-icon">
                          <Boxes size={18} />
                        </span>
                        <span>
                          <span className="stx-nav-dropdown-title">
                            {locale === "zh" ? "安装包与插件市场" : "Packages & marketplace"}
                          </span>
                          <span className="stx-nav-dropdown-desc">
                            {locale === "zh" ? "100+ 连接器与离线资产包" : "100+ connectors & offline packs"}
                          </span>
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Docs Dropdown */}
            <div
              className={`stx-nav-shell${openMenu === "docs" ? " is-open" : ""}`}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  openDropdown("docs", true);
                }
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") {
                  scheduleClose();
                }
              }}
            >
              <button
                type="button"
                className="stx-nav-item"
                aria-expanded={openMenu === "docs"}
                aria-haspopup="true"
                onClick={() => handleTriggerClick("docs")}
                onFocus={() => {
                  if (openMenu && openMenu !== "docs") {
                    closeDropdownNow();
                  }
                }}
              >
                <span>{locale === "zh" ? "文档中心" : "Docs"}</span>
                <ChevronDown size={13} />
              </button>
              <div className="stx-nav-dropdown">
                <div className="stx-nav-dropdown-panel">
                  <div className="stx-nav-dropdown-primary">
                    <p className="stx-nav-dropdown-heading">
                      {locale === "zh" ? "快速开始" : "Start here"}
                    </p>
                    <div className="stx-nav-dropdown-list">
                      <Link
                        href={docHref(locale, "get-started/quick-start")}
                        className="stx-nav-dropdown-link"
                        onClick={closeDropdownNow}
                      >
                        <span className="stx-nav-dropdown-icon">
                          <BookOpen size={18} />
                        </span>
                        <span>
                          <span className="stx-nav-dropdown-title">
                            {locale === "zh" ? "快速部署" : "Quick deploy"}
                          </span>
                          <span className="stx-nav-dropdown-desc">
                            {locale === "zh"
                              ? "Linux 一键安装、Docker 或 Helm 部署 STX"
                              : "Install STX on Linux, Docker, or Kubernetes Helm"}
                          </span>
                        </span>
                      </Link>
                      <Link
                        href={docHref(locale, "architecture/overview")}
                        className="stx-nav-dropdown-link"
                        onClick={closeDropdownNow}
                      >
                        <span className="stx-nav-dropdown-icon">
                          <Server size={18} />
                        </span>
                        <span>
                          <span className="stx-nav-dropdown-title">
                            {locale === "zh" ? "系统架构与端口" : "Architecture & ports"}
                          </span>
                          <span className="stx-nav-dropdown-desc">
                            {locale === "zh"
                              ? "STX Server、stx-agent 和辅助进程连接关系"
                              : "STX Server, stx-agent, and proxy topology"}
                          </span>
                        </span>
                      </Link>
                    </div>
                  </div>
                  <div className="stx-nav-dropdown-secondary">
                    <p className="stx-nav-dropdown-heading">
                      {locale === "zh" ? "参考入口" : "Reference"}
                    </p>
                    <div className="stx-nav-dropdown-list">
                      <Link
                        href={docHref(locale, "index")}
                        className="stx-nav-dropdown-link"
                        onClick={closeDropdownNow}
                      >
                        <span>
                          <span className="stx-nav-dropdown-title">
                            {locale === "zh" ? "文档总览" : "All documentation"}
                          </span>
                          <span className="stx-nav-dropdown-desc">
                            {locale === "zh" ? "按主题浏览全部 24 篇指南" : "Browse all 24 guides by topic"}
                          </span>
                        </span>
                      </Link>
                      <Link
                        href={docHref(locale, "architecture/cli")}
                        className="stx-nav-dropdown-link"
                        onClick={closeDropdownNow}
                      >
                        <span>
                          <span className="stx-nav-dropdown-title">
                            {locale === "zh" ? "STX CLI 设计" : "STX CLI design"}
                          </span>
                          <span className="stx-nav-dropdown-desc">
                            {locale === "zh" ? "命令风险分级和 Skill 安装" : "Risk levels & AI Agent Skill"}
                          </span>
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <a
              href={`${homeHref(locale)}#stx-ops-section`}
              className="stx-nav-item"
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  closeDropdownNow();
                }
              }}
              onFocus={closeDropdownNow}
              onClick={() => {
                closeDropdownNow();
                window.dispatchEvent(
                  new CustomEvent("stx:select-ops-tab", { detail: { tab: "chat" } }),
                );
              }}
            >
              AI Agent
            </a>

            <Link
              href={docHref(locale, "architecture/overview")}
              className="stx-nav-item"
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  closeDropdownNow();
                }
              }}
              onFocus={closeDropdownNow}
              onClick={closeDropdownNow}
            >
              {locale === "zh" ? "系统架构" : "Architecture"}
            </Link>
          </nav>

          <div className="stx-header-right">
            <Link href={switchedHref} className="stx-header-lang" title={locale === "zh" ? "Switch to English" : "切换到中文"}>
              <Globe size={13} />
              <span>{locale === "zh" ? "EN" : "中文"}</span>
            </Link>
            <a
              href="https://github.com/LeonYoah/stx"
              target="_blank"
              rel="noopener noreferrer"
              className="stx-header-right-item"
            >
              GitHub
            </a>
            <a
              href="https://demo.stxcli.com"
              target="_blank"
              rel="noopener noreferrer"
              className="stx-header-right-item"
            >
              <span>{locale === "zh" ? "在线体验" : "Live demo"}</span>
              <ArrowUpRight size={14} />
            </a>
          </div>

          <button
            type="button"
            className="stx-mobile-trigger"
            onClick={() => setMobileMenuOpen(true)}
            aria-label={locale === "zh" ? "打开菜单" : "Open navigation menu"}
          >
            <Menu size={20} />
          </button>
        </div>
      </header>

      {mobileMenuOpen ? (
        <div className="stx-mobile-drawer" role="dialog" aria-modal="true">
          <div className="stx-mobile-drawer-top">
            <img src="/img/stx-logo-dark.png" alt="STX" className="stx-header-logo-img" />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                border: 0,
                background: "transparent",
                color: "#fff",
                cursor: "pointer",
                padding: 4,
              }}
              aria-label={locale === "zh" ? "关闭菜单" : "Close menu"}
            >
              <X size={22} />
            </button>
          </div>
          <nav className="stx-mobile-drawer-nav">
            <Link href={docHref(locale, "index")} className="stx-mobile-drawer-link">
              {locale === "zh" ? "文档中心" : "Documentation"}
            </Link>
            <Link href={docHref(locale, "get-started/quick-start")} className="stx-mobile-drawer-link">
              {locale === "zh" ? "快速部署" : "Quick deploy"}
            </Link>
            <Link href={docHref(locale, "host-cluster/overview")} className="stx-mobile-drawer-link">
              {locale === "zh" ? "主机与集群" : "Hosts & clusters"}
            </Link>
            <Link href={docHref(locale, "architecture/cli")} className="stx-mobile-drawer-link">
              {locale === "zh" ? "AI Agent (CLI + Skill)" : "AI Agent (CLI + Skill)"}
            </Link>
          </nav>
          <div className="stx-mobile-drawer-divider" />
          <div className="stx-mobile-drawer-sub">
            <a href="https://demo.stxcli.com" target="_blank" rel="noopener noreferrer">
              {locale === "zh" ? "打开在线体验 ↗" : "Open live demo ↗"}
            </a>
            <a href="https://github.com/LeonYoah/stx" target="_blank" rel="noopener noreferrer">
              GitHub ↗
            </a>
            <Link href={switchedHref}>
              {locale === "zh" ? "Switch to English" : "切换到简体中文"}
            </Link>
          </div>
        </div>
      ) : null}
    </>
  );
}
