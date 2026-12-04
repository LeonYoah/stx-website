import React from "react";
import { DocsShell } from "@/components/docs/DocsShell";
import { SiteFooter } from "@/components/SiteFooter";

export default function ZhDocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <DocsShell locale="zh">{children}</DocsShell>
      <SiteFooter locale="zh" />
    </>
  );
}
