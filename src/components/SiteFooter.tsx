import React from "react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { homeHref } from "@/lib/i18n";
import { FOOTER_COLUMNS } from "@/lib/nav-config";

export function SiteFooter({ locale }: { locale: Locale }) {
  const columns = FOOTER_COLUMNS[locale];

  return (
    <footer className="stx-footer">
      <div className="page-section-inner">
        <div className="stx-footer-main page-col-10">
          <div className="stx-footer-top">
            <div className="stx-footer-brand">
              <Link href={homeHref(locale)} aria-label="STX">
                <img
                  src="/img/stx-logo.png"
                  alt="STX"
                  className="stx-footer-logo"
                  loading="lazy"
                />
              </Link>
              <p className="stx-footer-tagline">
                {locale === "zh"
                  ? "面向 Apache SeaTunnel 的一站式运维平台，原生 AI Agent 入口（CLI + Skill）。"
                  : "All-in-one ops platform for Apache SeaTunnel, with native AI Agent entry (CLI + Skill)."}
              </p>
            </div>

            <div className="stx-footer-columns">
              {columns.map((col) => (
                <nav key={col.title} className="stx-footer-column" aria-label={col.title}>
                  <h2 className="stx-footer-column-title">{col.title}</h2>
                  <ul className="stx-footer-list">
                    {col.links.map((item) => (
                      <li key={item.label}>
                        {"external" in item && item.external ? (
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="stx-footer-link"
                          >
                            {item.label}
                          </a>
                        ) : (
                          <Link href={item.href} className="stx-footer-link">
                            {item.label}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
          </div>

          <div className="stx-footer-bottom">
            <div className="stx-footer-divider" aria-hidden="true" />
            <div className="stx-footer-meta">
              <p className="stx-footer-copyright">
                {locale === "zh"
                  ? `© ${new Date().getFullYear()} STX Project · 基于 Apache-2.0 协议开源`
                  : `© ${new Date().getFullYear()} STX Project · Open source under Apache-2.0`}
              </p>
              <div className="stx-footer-socials">
                <a
                  href="https://github.com/LeonYoah/stx"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="stx-footer-social"
                >
                  GitHub
                </a>
                <a
                  href="https://demo.stxcli.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="stx-footer-social"
                >
                  {locale === "zh" ? "在线体验" : "Live demo"}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
