import React from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Code2, Network, Server, Terminal } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { docHref } from "@/lib/i18n";

const START_CARDS = {
  zh: [
    {
      title: "快速部署",
      detail: "一条命令在 Linux 上安装 STX，打开 Web UI 并完成首次登录。",
      slug: "get-started/quick-start",
      icon: Terminal,
    },
    {
      title: "10 分钟跑通第一条作业",
      detail: "按真实路径接入主机、准备集群、预览数据并发布运行同步作业。",
      slug: "get-started/first-sync-job",
      icon: Code2,
    },
    {
      title: "主机和集群",
      detail: "接入物理机 / 虚拟机或 Kubernetes，部署或纳管 SeaTunnel 集群。",
      slug: "host-cluster/overview",
      icon: Server,
    },
    {
      title: "STX CLI 和 AI Agent",
      detail: "通过 stx 命令行和 Skill 安全巡检集群、查日志并追踪审计记录。",
      slug: "architecture/ai-agent-skill",
      icon: Network,
    },
  ],
  en: [
    {
      title: "Quick deploy",
      detail: "Install STX on Linux with one command, open the Web UI, and sign in.",
      slug: "get-started/quick-start",
      icon: Terminal,
    },
    {
      title: "First sync job in 10 minutes",
      detail: "Connect a host, prepare a cluster, preview rows, and publish your first job.",
      slug: "get-started/first-sync-job",
      icon: Code2,
    },
    {
      title: "Hosts & clusters",
      detail: "Connect Linux or Kubernetes hosts, then deploy or adopt SeaTunnel clusters.",
      slug: "host-cluster/overview",
      icon: Server,
    },
    {
      title: "STX CLI & AI Agent",
      detail: "Inspect clusters, read logs, and trace audits safely via stx CLI and Skill.",
      slug: "architecture/ai-agent-skill",
      icon: Network,
    },
  ],
};

const TOPIC_GROUPS = {
  zh: [
    {
      title: "安装和入门",
      description: "完成一键安装、跑通第一条同步作业，或查阅离线、Docker、Kubernetes Helm 安装参数和版本升级。",
      links: [
        { label: "快速部署", slug: "get-started/quick-start" },
        { label: "10 分钟跑通第一条作业", slug: "get-started/first-sync-job" },
        { label: "部署方式和安装参数", slug: "get-started/deployment-options" },
        { label: "版本升级", slug: "get-started/upgrade" },
        { label: "系统架构和默认端口", slug: "architecture/overview" },
      ],
    },
    {
      title: "主机和集群管理",
      description: "统一接入物理机 / 虚拟机或 Kubernetes 底座，并选择 Standalone、K8s Session 或 K8s Application 集群模式。",
      links: [
        { label: "概览和选型", slug: "host-cluster/overview" },
        { label: "主机管理", slug: "host-cluster/host-management" },
        { label: "物理机 / 虚拟机", slug: "host-cluster/hosts/physical-vm" },
        { label: "Kubernetes 主机", slug: "host-cluster/hosts/kubernetes" },
        { label: "集群管理", slug: "host-cluster/cluster-management" },
        { label: "Standalone 集群", slug: "host-cluster/clusters/standalone" },
        { label: "Kubernetes Session", slug: "host-cluster/clusters/k8s-session" },
        { label: "Kubernetes Application", slug: "host-cluster/clusters/k8s-application" },
      ],
    },
    {
      title: "作业开发和外部调度",
      description: "在工作台完成 HOCON 配置、连接探测、版本发布，或接入 DolphinScheduler 外部调度。",
      links: [
        { label: "调试工作台", slug: "workbench/overview" },
        { label: "DolphinScheduler 调度", slug: "workbench/dolphin-scheduler" },
      ],
    },
    {
      title: "安装包和插件市场",
      description: "管理 SeaTunnel 安装包、镜像仓库和 100+ Connector 插件，支持内网离线导出和导入。",
      links: [
        { label: "安装包管理", slug: "packages-plugins/package-management" },
        { label: "插件市场", slug: "packages-plugins/plugin-marketplace" },
      ],
    },
    {
      title: "监控、告警和排障诊断",
      description: "查看内置实时指标、配置告警策略，从错误中心进入巡检报告和排障经验库。",
      links: [
        { label: "内置监控", slug: "alerts-diagnostics/builtin-monitoring" },
        { label: "告警中心", slug: "alerts-diagnostics/alert-center" },
        { label: "错误中心", slug: "alerts-diagnostics/error-center" },
        { label: "巡检和诊断报告", slug: "alerts-diagnostics/diagnostic-report" },
        { label: "排障经验库", slug: "alerts-diagnostics/troubleshooting-memory" },
      ],
    },
    {
      title: "CLI 和 AI Agent",
      description: "使用 stx CLI 管理集群和作业，配置令牌权限，为 AI Agent 安装 STX Skill 并查阅命令速查。",
      links: [
        { label: "STX CLI", slug: "architecture/cli" },
        { label: "AI Agent 和 Skill", slug: "architecture/ai-agent-skill" },
        { label: "CLI 命令速查", slug: "architecture/cli-reference" },
        { label: "令牌管理", slug: "architecture/token-management" },
      ],
    },
  ],
  en: [
    {
      title: "Install & onboarding",
      description: "Run the one-click install, ship your first sync job, or review offline, Docker, Helm flags and upgrades.",
      links: [
        { label: "Quick deploy", slug: "get-started/quick-start" },
        { label: "First sync job", slug: "get-started/first-sync-job" },
        { label: "Deployment options", slug: "get-started/deployment-options" },
        { label: "Upgrading STX", slug: "get-started/upgrade" },
        { label: "Architecture & ports", slug: "architecture/overview" },
      ],
    },
    {
      title: "Hosts & clusters",
      description: "Onboard Linux or Kubernetes runtimes and run Standalone, K8s Session, or K8s Application clusters.",
      links: [
        { label: "Overview & modes", slug: "host-cluster/overview" },
        { label: "Host management", slug: "host-cluster/host-management" },
        { label: "Physical / VM hosts", slug: "host-cluster/hosts/physical-vm" },
        { label: "Kubernetes hosts", slug: "host-cluster/hosts/kubernetes" },
        { label: "Cluster management", slug: "host-cluster/cluster-management" },
        { label: "Standalone cluster", slug: "host-cluster/clusters/standalone" },
        { label: "Kubernetes Session", slug: "host-cluster/clusters/k8s-session" },
        { label: "Kubernetes Application", slug: "host-cluster/clusters/k8s-application" },
      ],
    },
    {
      title: "Jobs & scheduling",
      description: "Write and validate HOCON jobs, publish versions, or integrate with DolphinScheduler.",
      links: [
        { label: "Debug workbench", slug: "workbench/overview" },
        { label: "DolphinScheduler", slug: "workbench/dolphin-scheduler" },
      ],
    },
    {
      title: "Packages & plugins",
      description: "Manage SeaTunnel archives, container registries, 100+ connectors, and air-gapped offline bundles.",
      links: [
        { label: "Package management", slug: "packages-plugins/package-management" },
        { label: "Plugin marketplace", slug: "packages-plugins/plugin-marketplace" },
      ],
    },
    {
      title: "Monitoring, alerts & diagnostics",
      description: "Inspect built-in metrics, configure alert policies, review grouped errors, and build your fix library.",
      links: [
        { label: "Built-in monitoring", slug: "alerts-diagnostics/builtin-monitoring" },
        { label: "Alert center", slug: "alerts-diagnostics/alert-center" },
        { label: "Error center", slug: "alerts-diagnostics/error-center" },
        { label: "Inspection & report", slug: "alerts-diagnostics/diagnostic-report" },
        { label: "Experience library", slug: "alerts-diagnostics/troubleshooting-memory" },
      ],
    },
    {
      title: "CLI & AI Agents",
      description: "Operate STX from the terminal, issue scoped tokens, install the STX Skill for AI Agents, and look up commands.",
      links: [
        { label: "STX CLI", slug: "architecture/cli" },
        { label: "AI Agent & Skill", slug: "architecture/ai-agent-skill" },
        { label: "CLI reference", slug: "architecture/cli-reference" },
        { label: "Token management", slug: "architecture/token-management" },
      ],
    },
  ],
};

export function DocsOverviewContent({ locale }: { locale: Locale }) {
  const cards = START_CARDS[locale];
  const topics = TOPIC_GROUPS[locale];

  return (
    <div className="docs-prose">
      <h2 id="what-is-stx">{locale === "zh" ? "什么是 STX" : "What is STX"}</h2>
      {locale === "zh" ? (
        <>
          <p>
            STX 是面向 Apache SeaTunnel（2.x / 3.x）的运维和作业管理平台。单个二进制启动 STX Server 后，即可通过 Web UI 或 <code>stx</code> 命令行管理物理机、虚拟机和 Kubernetes 上的 SeaTunnel 集群。
          </p>
          <ul>
            <li>
              <strong>主机和集群</strong>：物理机运行轻量 <code>stx-agent</code>，Kubernetes 直连集群 API，覆盖 Standalone、K8s Session 和 K8s Application 三种运行模式。
            </li>
            <li>
              <strong>作业调试和调度</strong>：在工作台编写 HOCON、测试连接、预览 100 行数据和 DAG，草稿和已发布版本分离，可对接 DolphinScheduler。
            </li>
            <li>
              <strong>监控、告警和排障</strong>：自带时序指标库、告警中心、错误归类和巡检报告，支持把确认过的排障方案存入经验库。
            </li>
            <li>
              <strong>CLI 和 AI Agent</strong>：Web UI 和 <code>stx</code> CLI 共用同一套后端接口和审计记录；只读查询默认放行，写操作强制 <code>--confirm</code>。
            </li>
          </ul>
        </>
      ) : (
        <>
          <p>
            STX is an operations and job management platform for Apache SeaTunnel (2.x / 3.x). Run STX Server as a single binary to operate SeaTunnel clusters across Linux hosts and Kubernetes from the Web UI or the <code>stx</code> CLI.
          </p>
          <ul>
            <li>
              <strong>Hosts and clusters</strong>: Connect Linux machines with lightweight <code>stx-agent</code> or attach directly to Kubernetes APIs across Standalone, K8s Session, and K8s Application modes.
            </li>
            <li>
              <strong>Workbench and scheduling</strong>: Author HOCON configs, test connections, preview 100 rows and DAGs, keep drafts separate from published releases, and hand off scheduling to DolphinScheduler.
            </li>
            <li>
              <strong>Monitoring, alerts, and diagnostics</strong>: Inspect built-in time-series metrics, alert rules, grouped errors, and diagnostic reports, then save verified fixes in the experience library.
            </li>
            <li>
              <strong>CLI and AI Agents</strong>: Web UI and <code>stx</code> CLI share the same API and audit trail; read commands run freely while writes require <code>--confirm</code>.
            </li>
          </ul>
        </>
      )}

      <h2 id="start-here">{locale === "zh" ? "从这里开始" : "Start here"}</h2>
      <div className="docs-overview-cards">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.slug} href={docHref(locale, card.slug)} className="docs-overview-card">
              <div className="docs-overview-card-top">
                <span className="docs-overview-card-icon" aria-hidden="true">
                  <Icon size={16} />
                </span>
                <ArrowUpRight size={14} className="docs-overview-card-arrow" aria-hidden="true" />
              </div>
              <strong>{card.title}</strong>
              <p>{card.detail}</p>
            </Link>
          );
        })}
      </div>

      <h2 id="browse-by-topic">{locale === "zh" ? "按主题浏览" : "Browse by topic"}</h2>
      <div className="docs-overview-topics">
        {topics.map((group, i) => (
          <details key={group.title} className="docs-overview-topic" open={i < 2}>
            <summary>
              <span className="docs-overview-topic-title">{group.title}</span>
              <span className="docs-overview-topic-meta">
                <span>
                  {group.links.length} {locale === "zh" ? "篇" : "guides"}
                </span>
                <ChevronDown size={14} className="docs-overview-topic-chevron" aria-hidden="true" />
              </span>
            </summary>
            <div className="docs-overview-topic-body">
              <p>{group.description}</p>
              <div className="docs-overview-topic-links">
                {group.links.map((item) => (
                  <Link key={item.slug} href={docHref(locale, item.slug)}>
                    <span>{item.label}</span>
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
