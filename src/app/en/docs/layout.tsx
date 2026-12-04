import React from "react";
import { DocsShell } from "@/components/docs/DocsShell";
import { SiteFooter } from "@/components/SiteFooter";

export default function EnDocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <DocsShell locale="en">{children}</DocsShell>
      <SiteFooter locale="en" />
    </>
  );
}
