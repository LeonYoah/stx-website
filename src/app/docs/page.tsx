import React from "react";
import type { Metadata } from "next";
import { DocsOverviewContent } from "@/components/docs/DocsOverviewContent";
import { DocsRightRail } from "@/components/docs/DocsRightRail";

export const metadata: Metadata = {
  title: "文档中心",
  description: "安装 STX，管理主机和 SeaTunnel 集群，编写作业并查看告警和诊断。",
};

export default function ZhDocsOverviewPage() {
  return (
    <>
      <main className="docs-main" id="main-content">
        <article className="docs-article">
          <header className="docs-article-header">
            <nav className="docs-breadcrumb" aria-label="面包屑导航">
              <span>文档中心</span>
            </nav>
            <h1>STX 文档中心</h1>
            <p className="docs-article-desc">
              安装 STX，管理物理机和 Kubernetes 底座、SeaTunnel 集群、作业工作台和告警诊断。
            </p>
          </header>
          <DocsOverviewContent locale="zh" />
        </article>
      </main>
      <DocsRightRail
        locale="zh"
        title="STX 文档中心"
        pagePath="/docs"
        toc={[
          { id: "what-is-stx", title: "什么是 STX", depth: 2 },
          { id: "start-here", title: "从这里开始", depth: 2 },
          { id: "browse-by-topic", title: "按主题浏览", depth: 2 },
        ]}
      />
    </>
  );
}
