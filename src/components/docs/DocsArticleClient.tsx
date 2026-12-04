"use client";

import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { Locale } from "@/lib/i18n";

let mermaidReadyPromise: Promise<typeof import("mermaid").default> | null = null;

function loadMermaid() {
  if (!mermaidReadyPromise) {
    mermaidReadyPromise = Promise.all([
      import("mermaid"),
      import("@mermaid-js/layout-elk"),
    ]).then(([mermaidMod, elkMod]) => {
      const mermaid = mermaidMod.default;
      try {
        const loaders = (elkMod as { default?: unknown }).default;
        if (Array.isArray(loaders)) {
          mermaid.registerLayoutLoaders(loaders as never);
        }
      } catch {
        // Optional ELK layout
      }
      mermaid.initialize({
        startOnLoad: false,
        theme: "base",
        themeVariables: {
          background: "#ffffff",
          primaryColor: "#f7f7f8",
          primaryTextColor: "#27272a",
          primaryBorderColor: "#d4d4d8",
          lineColor: "#71717a",
          edgeLabelBackground: "#ffffff",
          secondaryColor: "#f2f6ff",
          tertiaryColor: "#f2f2f3",
          fontFamily:
            '"Inter Variable", "Inter", "Noto Sans SC Variable", "Noto Sans SC", -apple-system, sans-serif',
          fontSize: "13px",
        },
        flowchart: {
          curve: "basis",
          padding: 18,
          nodeSpacing: 32,
          rankSpacing: 44,
          htmlLabels: true,
        },
      });
      return mermaid;
    });
  }
  return mermaidReadyPromise;
}

type LightboxState =
  | { kind: "image"; src: string; alt: string }
  | { kind: "svg"; svgHtml: string; alt: string };

export function DocsArticleClient({
  locale,
  html,
}: {
  locale: Locale;
  html: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    // 1. Copy code buttons, heading anchors, image lightbox, and Mermaid zoom via delegation
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const copyBtn = target.closest<HTMLButtonElement>("[data-copy-code]");
      if (copyBtn) {
        const block = copyBtn.closest(".docs-code-block");
        const codeEl = block?.querySelector("pre code") || block?.querySelector("pre");
        const text = codeEl?.textContent || "";
        if (text) {
          void navigator.clipboard.writeText(text);
          copyBtn.classList.add("is-copied");
          const prev = copyBtn.textContent;
          copyBtn.textContent = locale === "zh" ? "已复制" : "Copied";
          window.setTimeout(() => {
            copyBtn.classList.remove("is-copied");
            copyBtn.textContent = prev;
          }, 1600);
        }
        return;
      }

      const anchorBtn = target.closest<HTMLButtonElement>("[data-copy-anchor]");
      if (anchorBtn) {
        const id = anchorBtn.dataset.copyAnchor;
        if (id) {
          const url = `${window.location.origin}${window.location.pathname}#${id}`;
          void navigator.clipboard.writeText(url);
          window.history.replaceState(null, "", `#${id}`);
          anchorBtn.classList.add("is-copied");
          window.setTimeout(() => anchorBtn.classList.remove("is-copied"), 1500);
        }
        return;
      }

      const figBtn = target.closest<HTMLButtonElement>("[data-lightbox-src]");
      if (figBtn && figBtn.dataset.lightboxSrc) {
        setLightbox({
          kind: "image",
          src: figBtn.dataset.lightboxSrc,
          alt: figBtn.dataset.lightboxAlt || "",
        });
        return;
      }

      const mermaidZoomBtn = target.closest<HTMLButtonElement>("[data-zoom-mermaid]");
      if (mermaidZoomBtn) {
        const card = mermaidZoomBtn.closest("[data-mermaid-card]");
        const svgEl = card?.querySelector(".docs-mermaid-host svg");
        if (svgEl) {
          setLightbox({
            kind: "svg",
            svgHtml: svgEl.outerHTML,
            alt: locale === "zh" ? "架构流程图" : "Architecture diagram",
          });
        }
      }
    };

    root.addEventListener("click", onClick);

    // 2. Render Mermaid diagrams once cleanly (no raw flowchart text flash)
    const mermaidNodes = Array.from(root.querySelectorAll<HTMLElement>("[data-mermaid]"));
    let cancelled = false;

    if (mermaidNodes.length > 0) {
      loadMermaid()
        .then(async (mermaid) => {
          if (cancelled) return;
          for (let i = 0; i < mermaidNodes.length; i++) {
            if (cancelled) return;
            const host = mermaidNodes[i];
            const chart = host.dataset.mermaid || "";
            if (!chart.trim()) continue;
            try {
              const id = `stx-mmd-${Date.now()}-${i}`;
              const { svg } = await mermaid.render(id, chart);
              if (!cancelled) {
                host.innerHTML = svg;
                host.closest("[data-mermaid-card]")?.classList.add("is-rendered");
              }
            } catch {
              if (!cancelled) {
                host.innerHTML = `<pre class="docs-mermaid-fallback">${chart
                  .replace(/&/g, "&amp;")
                  .replace(/</g, "&lt;")
                  .replace(/>/g, "&gt;")}</pre>`;
              }
            }
          }
        })
        .catch(() => {
          if (cancelled) return;
          for (const host of mermaidNodes) {
            const chart = host.dataset.mermaid || "";
            host.innerHTML = `<pre class="docs-mermaid-fallback">${chart
              .replace(/&/g, "&amp;")
              .replace(/</g, "&lt;")
              .replace(/>/g, "&gt;")}</pre>`;
          }
        });
    }

    return () => {
      cancelled = true;
      root.removeEventListener("click", onClick);
    };
  }, [html, locale]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  return (
    <>
      <div
        ref={containerRef}
        className="docs-prose"
        dangerouslySetInnerHTML={{ __html: html }}
      />

      {lightbox ? (
        <div
          className="stx-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
          <div
            className={`stx-lightbox-card${lightbox.kind === "svg" ? " stx-lightbox-card--svg" : ""}`}
            onClick={(e) => e.stopPropagation()}
          >
            {lightbox.kind === "image" ? (
              <img src={lightbox.src} alt={lightbox.alt} />
            ) : (
              <div
                className="stx-lightbox-svg-stage"
                dangerouslySetInnerHTML={{ __html: lightbox.svgHtml }}
              />
            )}
            <div className="stx-lightbox-caption">
              <span>{lightbox.alt}</span>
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
    </>
  );
}
