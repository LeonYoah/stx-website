import React from "react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import type { HomeCopy } from "@/lib/home-copy";
import { ArchitectureTopology } from "./ArchitectureTopology";

export function ArchitectureMetrics({
  locale,
  copy,
}: {
  locale: Locale;
  copy: HomeCopy["metrics"];
}) {
  return (
    <section className="stx-metrics-section" aria-labelledby="stx-metrics-title">
      <div className="stx-metrics-stage">
        <div className="page-section-inner">
          <div className="stx-metrics-stage-grid">
            <div className="stx-metrics-copy">
              <h2 id="stx-metrics-title" className="stx-metrics-title">
                <strong>{copy.titleStrong}</strong>
                <br />
                {copy.titleRest}
              </h2>
              <p className="stx-metrics-desc">{copy.description}</p>
              <Link href={copy.ctaHref} className="stx-btn">
                {copy.ctaLabel}
              </Link>
            </div>

            <ArchitectureTopology locale={locale} />
          </div>
        </div>
      </div>

      <div className="stx-metrics-divider" aria-hidden="true" />

      <div className="page-section-inner">
        <dl className="stx-metrics-stats page-col-10">
          {copy.stats.map((stat) => (
            <div key={stat.label} className="stx-metrics-stat">
              <dt>{stat.label}</dt>
              <dd>
                {stat.href ? (
                  stat.href.startsWith("http") ? (
                    <a href={stat.href} target="_blank" rel="noopener noreferrer">
                      {stat.value}
                    </a>
                  ) : (
                    <Link href={stat.href}>{stat.value}</Link>
                  )
                ) : (
                  stat.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
