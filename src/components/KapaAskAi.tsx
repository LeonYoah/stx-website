"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { getLocaleFromPath } from "@/lib/i18n";

export function openStxAskAi(initialQuestion?: string): void {
  const win = window as Window & { Kapa?: any };
  if (!win.Kapa) return;
  if (typeof win.Kapa.open === "function") {
    if (initialQuestion) {
      win.Kapa.open({ query: initialQuestion, submit: true });
    } else {
      win.Kapa.open();
    }
    return;
  }
  if (typeof win.Kapa === "function") {
    if (initialQuestion) {
      win.Kapa("open", { query: initialQuestion, submit: true });
    } else {
      win.Kapa("open");
    }
  }
}

export function KapaAskAi() {
  const pathname = usePathname() || "/";
  const locale = getLocaleFromPath(pathname);

  return (
    <button
      type="button"
      className="stx-chat-launcher"
      onClick={() => openStxAskAi()}
      aria-label={locale === "zh" ? "打开 STX AI 助手" : "Open STX AI assistant"}
      title={locale === "zh" ? "向 STX AI 提问" : "Ask STX AI"}
    >
      <svg
        className="stx-chat-launcher__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
        <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />
      </svg>
    </button>
  );
}
