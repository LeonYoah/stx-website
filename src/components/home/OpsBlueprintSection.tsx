"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp, Maximize2, RotateCcw, ShieldCheck, Terminal, X } from "lucide-react";
import type { HomeCopy } from "@/lib/home-copy";

export function OpsBlueprintSection({ copy }: { copy: HomeCopy["ops"] }) {
  const [activeIndex, setActiveIndex] = useState(0); // Default: AI 对话
  const [phase, setPhase] = useState<"idle" | "exiting">("idle");
  const [displayIndex, setDisplayIndex] = useState(0);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string; caption: string } | null>(
    null,
  );

  // Sliding tab indicator measurements
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const switchTimerRef = useRef<number | null>(null);
  const chatListRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, opacity: 0 });

  // Chat progressive investigation playback
  const [visibleMsgs, setVisibleMsgs] = useState(3);
  const [replayKey, setReplayKey] = useState(0);

  const handleSwitchTab = (nextIdx: number) => {
    if (nextIdx === activeIndex) return;
    setActiveIndex(nextIdx);
    setPhase("exiting");
    if (switchTimerRef.current !== null) {
      window.clearTimeout(switchTimerRef.current);
    }
    switchTimerRef.current = window.setTimeout(() => {
      setDisplayIndex(nextIdx);
      setPhase("idle");
      switchTimerRef.current = null;
    }, 160);
  };

  useEffect(() => {
    return () => {
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
    };
  }, []);

  // Listen to top nav "AI Agent" click -> switch cleanly to AI Chat tab
  useEffect(() => {
    const onSelectTab = (e: Event) => {
      const custom = e as CustomEvent<{ tab?: "chat" | "build" | "monitor" }>;
      const targetKey = custom.detail?.tab;
      if (!targetKey) return;
      const idx = copy.tabs.findIndex((t) => t.key === targetKey);
      if (idx >= 0) handleSwitchTab(idx);
    };
    window.addEventListener("stx:select-ops-tab", onSelectTab);
    return () => window.removeEventListener("stx:select-ops-tab", onSelectTab);
  });

  // Close lightbox on Escape
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  useLayoutEffect(() => {
    const measure = () => {
      const list = tabListRef.current;
      const btn = tabRefs.current[activeIndex];
      if (!list || !btn) return;
      const lr = list.getBoundingClientRect();
      const br = btn.getBoundingClientRect();
      setIndicator({ left: br.left - lr.left, width: br.width, opacity: 1 });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [activeIndex]);

  // Step through the multi-round troubleshooting trace cleanly
  useEffect(() => {
    if (copy.tabs[displayIndex]?.key !== "chat") return;

    const total = copy.chatMessages.length;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setVisibleMsgs(total);
      return;
    }

    setVisibleMsgs(3);
    const delays = [1000, 2000, 3100, 4600, 5800, 7000, 8200, 9400, 10600];
    const timers: number[] = [];
    for (let i = 4; i <= total; i++) {
      const delay = delays[i - 4] ?? (i - 3) * 1150;
      timers.push(window.setTimeout(() => setVisibleMsgs(i), delay));
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [displayIndex, copy.tabs, copy.chatMessages.length, replayKey]);

  // Smoothly keep latest troubleshooting step in view
  useEffect(() => {
    if (copy.tabs[displayIndex]?.key !== "chat") return;
    const el = chatListRef.current;
    if (!el) return;
    const frame = window.requestAnimationFrame(() => {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: visibleMsgs <= 3 ? "auto" : "smooth",
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [visibleMsgs, displayIndex, copy.tabs]);

  const activeTab = copy.tabs[activeIndex] || copy.tabs[0];
  const displayTab = copy.tabs[displayIndex] || copy.tabs[0];
  const isScreenshot = Boolean(displayTab.screenshot);
  const chatFinished = displayTab.key === "chat" && visibleMsgs >= copy.chatMessages.length;

  return (
    <section
      id="stx-ops-section"
      className="mc-ops-section"
      aria-labelledby="stx-ops-title"
    >
      {/* Architectural dashed vertical & hairline horizontal rails */}
      <div className="mc-ops-line-h mc-ops-line-h--top" aria-hidden="true" />
      <div className="mc-ops-line-h mc-ops-line-h--bottom" aria-hidden="true" />
      <div className="mc-ops-line-v mc-ops-line-v--left" aria-hidden="true" />
      <div className="mc-ops-line-v mc-ops-line-v--center" aria-hidden="true" />
      <div className="mc-ops-line-v mc-ops-line-v--right" aria-hidden="true" />

      {/* Right-side architectural blueprint background pattern + orbit rings */}
      <div className="mc-ops-pattern" aria-hidden="true">
        <div className="mc-ops-blueprint-lines">
          <span>{copy.blueprintLines[0]}</span>
          <span>{copy.blueprintLines[1]}</span>
          <span>{copy.blueprintLines[2]}</span>
        </div>
        <svg className="mc-ops-pattern-svg" viewBox="0 0 640 820" fill="none">
          <line x1="0" y1="150" x2="640" y2="150" stroke="#434349" strokeOpacity="0.32" />
          <line x1="0" y1="410" x2="640" y2="410" stroke="#434349" strokeOpacity="0.32" />
          <line x1="0" y1="670" x2="640" y2="670" stroke="#434349" strokeOpacity="0.32" />
          <circle
            cx="170"
            cy="780"
            r="260"
            stroke="#434349"
            strokeOpacity="0.45"
            strokeDasharray="3 5"
            className="mc-ops-orbit-inner"
          />
          <circle
            cx="170"
            cy="780"
            r="380"
            stroke="#434349"
            strokeOpacity="0.28"
            strokeDasharray="2 7"
            className="mc-ops-orbit-outer"
          />
        </svg>
      </div>

      <div className="page-section-inner">
        <div className="mc-ops-layout">
          {/* Left column: direct H2 (no eyebrow), concise copy, 1 CTA, 3 clean tabs */}
          <div className="mc-ops-left">
            <div className="mc-ops-header">
              <h2 id="stx-ops-title" className="mc-ops-title">
                <span>{copy.titleLine1}</span>
                <span className="mc-ops-title-accent-wrap">
                  <span className="mc-ops-title-accent-glow" aria-hidden="true">
                    {copy.titleAccent}
                  </span>
                  <span className="mc-ops-title-accent">{copy.titleAccent}</span>
                </span>
              </h2>
              <p className="mc-ops-desc">{copy.description}</p>
              <a
                href="https://demo.stxcli.com"
                target="_blank"
                rel="noopener noreferrer"
                className="stx-btn stx-btn--dark"
              >
                {copy.buttonLabel}
              </a>
            </div>

            <div className="mc-ops-tabs">
              <div ref={tabListRef} className="mc-ops-tablist" role="tablist">
                <div
                  className="mc-ops-tab-indicator"
                  style={{
                    width: `${indicator.width}px`,
                    transform: `translateX(${indicator.left}px)`,
                    opacity: indicator.opacity,
                  }}
                  aria-hidden="true"
                />
                {copy.tabs.map((tab, idx) => (
                  <button
                    key={tab.key}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    className={`mc-ops-tab${idx === activeIndex ? " is-active" : ""}`}
                    onClick={() => handleSwitchTab(idx)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <p className="mc-ops-tab-desc">
                <span className="mc-ops-tab-lead">{activeTab.lead}</span>{" "}
                <span className="mc-ops-tab-body">{activeTab.body}</span>
              </p>
            </div>
          </div>

          {/* Right column: Frosted dark glass card (AI Chat trace OR wide real dark-UI screenshot) */}
          <div className="mc-ops-visual-col">
            <div
              className={`mc-blueprint-card${isScreenshot ? " is-wide" : ""}${
                phase === "exiting" ? " is-exiting" : ""
              }`}
            >
              <div className="mc-blueprint-profile">
                <span className="mc-blueprint-avatar" aria-hidden="true">
                  <Terminal size={13} />
                </span>
                <span className="mc-blueprint-profile-name">{displayTab.agentName}</span>
                <span className="mc-blueprint-profile-dot" aria-hidden="true" />
                <span className="mc-blueprint-profile-role">{displayTab.agentRole}</span>
                {chatFinished ? (
                  <button
                    type="button"
                    className="mc-bp-chat-replay"
                    onClick={() => setReplayKey((k) => k + 1)}
                  >
                    <RotateCcw size={11} aria-hidden="true" />
                    <span>{copy.chatReplayLabel}</span>
                  </button>
                ) : null}
              </div>

              <div className={`mc-blueprint-shell${isScreenshot ? " is-screenshot" : ""}`}>
                <div className="mc-blueprint-inner">
                  {/* Tab 1: Animated STX AI Agent Multi-Step Troubleshooting Card */}
                  {displayTab.key === "chat" ? (
                    <div className="mc-bp-chat">
                      <div ref={chatListRef} className="mc-bp-chat-messages">
                        {copy.chatMessages.slice(0, visibleMsgs).map((msg, i) => {
                          if (msg.role === "cmd") {
                            return (
                              <div
                                key={`${replayKey}-${i}`}
                                className={`mc-bp-chat-cmd${msg.tone === "write" ? " is-write" : ""}`}
                              >
                                <div className="mc-bp-chat-cmd-head">
                                  <span className="mc-bp-chat-dot" aria-hidden="true" />
                                  <code className="mc-bp-chat-cmd-text">
                                    <span className="mc-bp-chat-cmd-prompt">$</span> {msg.text}
                                  </code>
                                  {msg.tag ? (
                                    <span
                                      className={`mc-bp-chat-cmd-tag${
                                        msg.tone === "write" ? " is-write" : ""
                                      }`}
                                    >
                                      {msg.tag}
                                    </span>
                                  ) : null}
                                </div>
                                {msg.output ? (
                                  <div className="mc-bp-chat-cmd-out">{msg.output}</div>
                                ) : null}
                              </div>
                            );
                          }

                          if (msg.role === "confirm") {
                            return (
                              <div key={`${replayKey}-${i}`} className="mc-bp-chat-confirm">
                                <div className="mc-bp-chat-confirm-head">
                                  <ShieldCheck size={13} aria-hidden="true" />
                                  <span>{msg.tag}</span>
                                </div>
                                <p className="mc-bp-chat-confirm-text">{msg.text}</p>
                                {msg.detail ? (
                                  <code className="mc-bp-chat-confirm-cmd">{msg.detail}</code>
                                ) : null}
                              </div>
                            );
                          }

                          return (
                            <div
                              key={`${replayKey}-${i}`}
                              className={`mc-bp-chat-row is-${msg.role}`}
                            >
                              <div className={`mc-bp-chat-bubble is-${msg.role}`}>
                                {msg.text}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="mc-bp-chat-composer-wrap" aria-hidden="true">
                        <div className="mc-bp-chat-composer">
                          <span>{copy.chatComposerPlaceholder}</span>
                          <span className="mc-bp-chat-send">
                            <ArrowUp size={14} strokeWidth={2.2} />
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* Tab 2 & Tab 3: Real STX dark-mode Web UI screenshots in frosted glass viewport */}
                  {displayTab.screenshot ? (
                    <button
                      type="button"
                      className="mc-bp-shot-btn"
                      onClick={() => setLightbox(displayTab.screenshot || null)}
                      aria-label={`${copy.zoomLabel}: ${displayTab.screenshot.caption}`}
                    >
                      <span className="mc-bp-shot-stage">
                        <img
                          src={displayTab.screenshot.src}
                          alt={displayTab.screenshot.alt}
                          className="mc-bp-shot-img"
                          decoding="async"
                        />
                        <span className="mc-bp-shot-fade" aria-hidden="true" />
                        <span className="mc-bp-shot-zoom" aria-hidden="true">
                          <Maximize2 size={13} />
                          <span>{copy.zoomLabel}</span>
                        </span>
                      </span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* High-res screenshot lightbox */}
      {lightbox ? (
        <div
          className="stx-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.caption}
          onClick={() => setLightbox(null)}
        >
          <div className="stx-lightbox-card" onClick={(e) => e.stopPropagation()}>
            <img src={lightbox.src} alt={lightbox.alt} />
            <div className="stx-lightbox-caption">
              <span>{lightbox.caption}</span>
              <button
                type="button"
                className="stx-lightbox-close"
                onClick={() => setLightbox(null)}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
