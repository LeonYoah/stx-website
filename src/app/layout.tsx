import React from "react";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@/styles/tokens.css";
import "@/styles/header-footer.css";
import "@/styles/home.css";
import "@/styles/docs.css";
import { SITE_URL } from "@/lib/i18n";
import { SiteHeader } from "@/components/SiteHeader";
import { KapaAskAi } from "@/components/KapaAskAi";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "STX - 面向 Apache SeaTunnel 的一站式运维平台",
    template: "%s | STX",
  },
  description:
    "让 SeaTunnel 运维清晰可见。面向 Apache SeaTunnel 的一站式集群管理、作业调试、监控告警与原生 AI Agent（CLI + Skill）入口。",
  icons: {
    icon: "/img/stx-favicon.ico",
    apple: "/img/apple-touch-icon.png",
  },
  openGraph: {
    title: "STX - 面向 Apache SeaTunnel 的一站式运维平台",
    description:
      "面向 Apache SeaTunnel 的一站式集群管理、作业调试、监控告警与原生 AI Agent（CLI + Skill）入口。",
    images: ["/img/stx-og.png"],
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <link
          rel="preconnect"
          href="https://cdn.npmmirror.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://cdn.npmmirror.com/packages/@fontsource-variable/inter/5.3.0/files/wght.css"
        />
        <link
          rel="stylesheet"
          href="https://cdn.npmmirror.com/packages/@fontsource-variable/noto-sans-sc/5.3.0/files/wght.css"
        />
        <link
          rel="stylesheet"
          href="https://cdn.npmmirror.com/packages/@fontsource-variable/jetbrains-mono/5.3.0/files/wght.css"
        />
      </head>
      <body>
        <SiteHeader />
        {children}
        <KapaAskAi />
        <Script
          src="https://widget.kapa.ai/kapa-widget.bundle.js"
          strategy="lazyOnload"
          data-website-id="d9390efd-fdc5-4449-8aa1-bb2fd5fe13f3"
          data-project-name="STX"
          data-project-color="#006fff"
          data-project-logo="/img/stx-mark.png"
          data-modal-title="STX Ask AI"
          data-launcher-button-hidden="true"
        />
      </body>
    </html>
  );
}
