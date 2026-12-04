"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { PROMO_VIDEO_BASE_URL } from "@/lib/i18n";
import type { HomeCopy } from "@/lib/home-copy";

export function EditorialBentoSection({
  locale,
  copy,
}: {
  locale: Locale;
  copy: HomeCopy["bento"];
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);

  const videoSrc = (ext: string) =>
    PROMO_VIDEO_BASE_URL
      ? `${PROMO_VIDEO_BASE_URL}/stx-promo-55s${ext}`
      : `/video/stx-promo-55s${ext}`;

  const handlePlay = () => {
    setPlaying(true);
    const v = videoRef.current;
    if (v) {
      void v.play().catch(() => undefined);
    }
  };

  return (
    <section
      id="stx-bento-video"
      className="stx-agent-section"
      aria-labelledby="stx-bento-title"
    >
      <div className="page-section-inner">
        <div className="page-col-10">
          <div className="stx-section-header-center" style={{ marginBottom: 0 }}>
            <h2 id="stx-bento-title" className="stx-section-title">
              <strong>{copy.titleStrong}</strong> {copy.titleRest}
            </h2>
          </div>

          <div className="stx-bento-frame">
            <div className="stx-bento-ghost stx-bento-ghost--left" aria-hidden="true" />
            <div className="stx-bento-ghost stx-bento-ghost--right" aria-hidden="true" />

            <div className="stx-bento-grid">
              {/* Top-left lead card: flush top & bottom with video card, anchored by clean 2-line CLI preview */}
              <article className="stx-bento-card stx-bento-lead">
                <div>
                  <h3 className="stx-bento-heading">{copy.leadTitle}</h3>
                  <p className="stx-bento-body">
                    {copy.leadBodyBeforeFlag}
                    <code className="stx-inline-flag">{copy.leadFlag}</code>
                    {copy.leadBodyAfterFlag}
                  </p>
                </div>

                <div className="stx-bento-cli" aria-hidden="true">
                  {copy.leadCliExamples.map((row) => (
                    <div key={row.cmd} className="stx-bento-cli-row">
                      <code className="stx-bento-cli-cmd">
                        <span className="stx-bento-cli-prompt">$</span>
                        <span>{row.cmd}</span>
                      </code>
                      <span className="stx-bento-cli-tag">{row.tag}</span>
                    </div>
                  ))}
                </div>

                <div className="stx-bento-card-footer">
                  <div>
                    <div className="stx-bento-meta-name">{copy.leadMetaName}</div>
                    <div className="stx-bento-meta-role">{copy.leadMetaRole}</div>
                  </div>
                  <Link href={copy.leadHref} className="stx-bento-card-link">
                    <span>{copy.leadLink}</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </article>

              {/* Top-right 2-col dark feature card: 55s product walkthrough over real dimmed DAG UI */}
              <div className={`stx-bento-video-card${playing ? " is-playing" : ""}`}>
                <video
                  ref={videoRef}
                  className="stx-bento-video-el"
                  controls={playing}
                  preload="none"
                  playsInline
                  poster="/video/stx-promo-55s-poster.webp"
                >
                  <source src={videoSrc(".webm")} type='video/webm; codecs="av01.0.09M.08, opus"' />
                  <source src={videoSrc(".mp4")} type='video/mp4; codecs="avc1.64002a, mp4a.40.2"' />
                  <track
                    kind="subtitles"
                    srcLang="en"
                    label="English"
                    src="/video/stx-promo-55s.en.vtt"
                    default={locale === "en"}
                  />
                </video>

                {!playing ? (
                  <button
                    type="button"
                    className="stx-bento-video-overlay"
                    onClick={handlePlay}
                    aria-label={copy.videoPlayLabel}
                  >
                    <img
                      src="/img/screenshots/08-dag.png"
                      alt=""
                      className="stx-bento-video-cover-img"
                      aria-hidden="true"
                      loading="lazy"
                    />
                    <span className="stx-bento-video-scrim" aria-hidden="true" />

                    <span className="stx-bento-video-play" aria-hidden="true">
                      <Play size={22} fill="currentColor" style={{ marginLeft: 2 }} />
                    </span>
                    <div className="stx-bento-video-bottom">
                      <p className="stx-bento-video-title">{copy.videoTitle}</p>
                      <span className="stx-bento-video-cta">
                        {copy.videoPlayLabel} →
                      </span>
                    </div>
                  </button>
                ) : null}
              </div>

              {/* Bottom row: 3 compact, poised engineering cards */}
              {copy.cards.map((card) => (
                <article key={card.title} className="stx-bento-card">
                  <div>
                    <h3 className="stx-bento-heading">{card.title}</h3>
                    <p className="stx-bento-body">{card.body}</p>
                  </div>
                  <div className="stx-bento-card-footer">
                    <div>
                      <div className="stx-bento-meta-name">{card.metaName}</div>
                      <div className="stx-bento-meta-role">{card.metaRole}</div>
                    </div>
                    <Link href={card.href} className="stx-bento-card-link" aria-label={card.metaName}>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
