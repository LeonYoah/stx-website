import React from "react";
import type { Metadata } from "next";
import { DocsOverviewContent } from "@/components/docs/DocsOverviewContent";
import { DocsRightRail } from "@/components/docs/DocsRightRail";

export const metadata: Metadata = {
  title: "STX Documentation",
  description:
    "Install STX, manage physical or Kubernetes hosts and SeaTunnel clusters, debug jobs, and inspect alerts.",
};

export default function EnDocsOverviewPage() {
  return (
    <>
      <main className="docs-main" id="main-content">
        <article className="docs-article">
          <header className="docs-article-header">
            <nav className="docs-breadcrumb" aria-label="Breadcrumb">
              <span>Docs</span>
            </nav>
            <h1>STX Documentation</h1>
            <p className="docs-article-desc">
              Install STX, connect Linux or Kubernetes runtimes, manage SeaTunnel clusters, and debug jobs.
            </p>
          </header>
          <DocsOverviewContent locale="en" />
        </article>
      </main>
      <DocsRightRail
        locale="en"
        title="STX Documentation"
        pagePath="/en/docs"
        toc={[
          { id: "what-is-stx", title: "What is STX", depth: 2 },
          { id: "start-here", title: "Start here", depth: 2 },
          { id: "browse-by-topic", title: "Browse by topic", depth: 2 },
        ]}
      />
    </>
  );
}
