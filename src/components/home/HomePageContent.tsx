import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { docHref } from "@/lib/i18n";
import { HOME_COPY } from "@/lib/home-copy";
import { SiteFooter } from "@/components/SiteFooter";
import { HeroPromptBox } from "./HeroPromptBox";
import { OpsBlueprintSection } from "./OpsBlueprintSection";
import { EditorialBentoSection } from "./EditorialBentoSection";
import { ArchitectureMetrics } from "./ArchitectureMetrics";

export function HomePageContent({ locale }: { locale: Locale }) {
  const copy = HOME_COPY[locale];

  return (
    <main className="stx-home-main" id="main-content">
      {/* 1. Deep Radial Gradient Hero + MindCloud 400px Luminous AI Prompt Box */}
      <section className="stx-hero-wrapper" aria-labelledby="stx-hero-heading">
        <span className="stx-hero-gradient" aria-hidden="true" />
        <div className="stx-hero-arch" aria-hidden="true">
          <svg viewBox="0 0 1440 850" fill="none" preserveAspectRatio="xMidYMid meet">
            <g filter="url(#stxHeroArchBlur)" style={{ mixBlendMode: "plus-lighter" }}>
              <path
                d="M774.33 0C774.33 456.393 1186.78 682.164 1393 738H47C253.223 682.164 665.67 456.393 665.67 0H774.33Z"
                fill="url(#stxHeroArchGrad)"
                fillOpacity="0.14"
              />
            </g>
            <defs>
              <filter
                id="stxHeroArchBlur"
                x="-65"
                y="-112"
                width="1570"
                height="962"
                filterUnits="userSpaceOnUse"
                colorInterpolationFilters="sRGB"
              >
                <feGaussianBlur stdDeviation="56" />
              </filter>
              <linearGradient
                id="stxHeroArchGrad"
                x1="232"
                y1="100"
                x2="232"
                y2="736"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#4D90FD" stopOpacity="0" />
                <stop offset="0.28" stopColor="#4D90FD" />
                <stop offset="0.54" stopColor="#76D0F4" />
                <stop offset="0.78" stopColor="#FF2C2C" />
                <stop offset="1" stopColor="#FFE4D7" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div className="stx-hero-inner">
          <div className="stx-hero-content">
            <div className="stx-hero-copy">
              <Link href={copy.hero.badgeHref} className="stx-hero-badge">
                <span className="stx-hero-badge-label">{copy.hero.badgeLabel}</span>
                <span className="stx-hero-badge-divider" aria-hidden="true" />
                <span className="stx-hero-badge-link">
                  <span>{copy.hero.badgeLink}</span>
                  <ArrowRight size={12} />
                </span>
              </Link>

              <h1 id="stx-hero-heading" className="stx-hero-title">
                <span className="stx-hero-title-line stx-hero-title-primary">
                  {copy.hero.titlePrimary}
                </span>
                <span className="stx-hero-title-line stx-hero-title-secondary">
                  {copy.hero.titleSecondary}
                </span>
              </h1>

              <p className="stx-hero-subtitle">{copy.hero.subtitle}</p>
            </div>

            <HeroPromptBox
              copy={copy.hero}
              docsStartHref={docHref(locale, "get-started/quick-start")}
            />
          </div>

          <section className="stx-ecosystem page-col-10" aria-label="Ecosystem">
            <h2 className="stx-ecosystem-heading">
              {copy.hero.ecosystemLine1}
              <br />
              {copy.hero.ecosystemLine2}
            </h2>
            <div className="stx-ecosystem-marquee">
              <div className="stx-ecosystem-track">
                <ul className="stx-ecosystem-list">
                  {copy.hero.ecosystemItems.map((item) => (
                    <li key={`a-${item}`} className="stx-ecosystem-chip">
                      {item}
                    </li>
                  ))}
                </ul>
                <ul className="stx-ecosystem-list" aria-hidden="true">
                  {copy.hero.ecosystemItems.map((item) => (
                    <li key={`b-${item}`} className="stx-ecosystem-chip">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>
      </section>

      <div className="stx-home-gridlines">
        {/* 2. Dark Charcoal Architectural Section (Exact MindCloud Blueprint + 3 Bespoke Visual Cards) */}
        <OpsBlueprintSection copy={copy.ops} />

        {/* 3. Asymmetric Editorial Bento + 45s Real Walkthrough Feature Card */}
        <EditorialBentoSection locale={locale} copy={copy.bento} />

        {/* 4. Architecture Topology & Capabilities Band */}
        <ArchitectureMetrics locale={locale} copy={copy.metrics} />

        {/* 5. Signature Brand-Blue Closing CTA Card */}
        <section className="stx-cta-section" aria-labelledby="stx-closing-cta-title">
          <div className="page-section-inner">
            <div className="stx-cta-card page-col-10">
              <div className="stx-cta-inner">
                <div className="stx-cta-copy">
                  <h2 id="stx-closing-cta-title" className="stx-cta-title">
                    <span>{copy.closing.titleLine1}</span>
                    <span className="stx-cta-title-accent">{copy.closing.titleLine2}</span>
                  </h2>
                  <div className="stx-cta-actions">
                    <a
                      href={copy.closing.primaryHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="stx-btn"
                    >
                      <span>{copy.closing.primaryLabel}</span>
                      <ArrowRight size={14} />
                    </a>
                    <Link
                      href={copy.closing.secondaryHref}
                      className="stx-btn stx-btn--blue-ghost"
                    >
                      {copy.closing.secondaryLabel}
                    </Link>
                  </div>
                </div>

                <div className="stx-cta-visual" aria-hidden="true">
                  <div className="stx-cta-grid-h stx-cta-grid-h--top" />
                  <div className="stx-cta-grid-h stx-cta-grid-h--mid" />
                  <div className="stx-cta-grid-v stx-cta-grid-v--main" />
                  <div className="stx-cta-grid-v stx-cta-grid-v--1" />
                  <div className="stx-cta-grid-v stx-cta-grid-v--2" />
                  <div className="stx-cta-grid-v stx-cta-grid-v--3" />
                  <div className="stx-cta-grid-dot" />
                  <img
                    src="/img/stx-mark.png"
                    alt=""
                    className="stx-cta-watermark"
                    loading="lazy"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Editorial Footer */}
        <SiteFooter locale={locale} />
      </div>
    </main>
  );
}
