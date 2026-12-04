"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUp, Check, Copy } from "lucide-react";
import type { HomeCopy } from "@/lib/home-copy";
import { openStxAskAi } from "@/components/KapaAskAi";

export function HeroPromptBox({
  copy,
  docsStartHref,
}: {
  copy: HomeCopy["hero"];
  docsStartHref: string;
}) {
  const [question, setQuestion] = useState("");
  const [copied, setCopied] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (q) {
      openStxAskAi(q);
      setQuestion("");
    } else {
      openStxAskAi();
    }
  };

  const handleCopyInstall = () => {
    void navigator.clipboard.writeText(copy.installCmd);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="stx-hero-prompt-wrap">
      <div className="stx-cta-shell">
        <svg
          className="stx-cta-orbit-svg"
          viewBox="0 0 440 76"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            className="stx-cta-orbit-outline"
            d="M 220 0.5 H 424 A 15.5 15.5 0 0 1 439.5 16 V 60 A 15.5 15.5 0 0 1 424 75.5 H 16 A 15.5 15.5 0 0 1 0.5 60 V 16 A 15.5 15.5 0 0 1 16 0.5 H 220"
          />
          <path
            className="stx-cta-orbit-flare stx-cta-orbit-flare--top"
            pathLength="100"
            d="M 220 0.5 H 424 A 15.5 15.5 0 0 1 439.5 16 V 60 A 15.5 15.5 0 0 1 424 75.5 H 16 A 15.5 15.5 0 0 1 0.5 60 V 16 A 15.5 15.5 0 0 1 16 0.5 H 220"
          />
          <path
            className="stx-cta-orbit-flare stx-cta-orbit-flare--bottom"
            pathLength="100"
            d="M 220 0.5 H 424 A 15.5 15.5 0 0 1 439.5 16 V 60 A 15.5 15.5 0 0 1 424 75.5 H 16 A 15.5 15.5 0 0 1 0.5 60 V 16 A 15.5 15.5 0 0 1 16 0.5 H 220"
          />
        </svg>

        <form className="stx-cta-prompt-card" onSubmit={handleSubmit}>
          <textarea
            className="stx-cta-prompt-input"
            rows={1}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder={copy.promptPlaceholder}
            aria-label={copy.promptPlaceholder}
          />
          <div className="stx-cta-prompt-bar">
            <button
              type="button"
              className={`stx-cta-install-pill${copied ? " is-copied" : ""}`}
              onClick={handleCopyInstall}
              title={copy.installCmd}
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? copy.copied : copy.installShort}</span>
            </button>

            <button
              type="submit"
              className="stx-cta-submit-btn"
              aria-label={copy.promptSubmitAria}
            >
              <ArrowUp size={14} strokeWidth={2.2} />
            </button>
          </div>
        </form>
      </div>

      <div className="stx-hero-sublinks">
        <a
          href="https://demo.stxcli.com"
          target="_blank"
          rel="noopener noreferrer"
          className="stx-hero-sublink"
        >
          {copy.demoLabel} ↗
        </a>
        <span className="stx-hero-sublink-dot" aria-hidden="true" />
        <Link href={docsStartHref} className="stx-hero-sublink">
          {copy.docsLabel}
        </Link>
      </div>
    </div>
  );
}
