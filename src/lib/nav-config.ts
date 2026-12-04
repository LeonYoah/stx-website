import type { Locale } from "./i18n";

export interface SidebarDocNode {
  type: "doc";
  id: string;
  label: { zh: string; en: string };
}

export interface SidebarCategoryNode {
  type: "category";
  id: string;
  label: { zh: string; en: string };
  linkId: string;
  items: SidebarDocNode[];
}

export type DocsCategoryKey = "start" | "infra" | "jobs" | "observe";

export interface SidebarSection {
  key: string;
  category: DocsCategoryKey;
  label: { zh: string; en: string };
  items: (SidebarDocNode | SidebarCategoryNode)[];
}

export interface DocsCategoryMeta {
  key: DocsCategoryKey;
  label: { zh: string; en: string };
  defaultSlug: string;
  matchPrefixes: readonly string[];
}

export const DOCS_CATEGORIES: DocsCategoryMeta[] = [
  {
    key: "start",
    label: { zh: "入门和架构", en: "Start & architecture" },
    defaultSlug: "index",
    matchPrefixes: ["index", "get-started", "architecture"],
  },
  {
    key: "infra",
    label: { zh: "主机和集群", en: "Hosts & clusters" },
    defaultSlug: "host-cluster/overview",
    matchPrefixes: ["host-cluster"],
  },
  {
    key: "jobs",
    label: { zh: "作业和插件", en: "Jobs & plugins" },
    defaultSlug: "workbench/overview",
    matchPrefixes: ["workbench", "packages-plugins"],
  },
  {
    key: "observe",
    label: { zh: "告警和诊断", en: "Alerts & diagnostics" },
    defaultSlug: "alerts-diagnostics/builtin-monitoring",
    matchPrefixes: ["alerts-diagnostics"],
  },
];

export function getDocsCategoryForSlug(slug: string): DocsCategoryKey {
  const clean = slug.replace(/^\/+|\/+$/g, "") || "index";
  for (const cat of DOCS_CATEGORIES) {
    if (
      cat.matchPrefixes.some((p) =>
        p === "index" ? clean === "index" : clean === p || clean.startsWith(`${p}/`),
      )
    ) {
      return cat.key;
    }
  }
  return "start";
}

export const DOCS_SECTIONS: SidebarSection[] = [
  {
    key: "get-started",
    category: "start",
    label: { zh: "快速入门", en: "Getting started" },
    items: [
      {
        type: "doc",
        id: "index",
        label: { zh: "文档总览", en: "Docs overview" },
      },
      {
        type: "doc",
        id: "get-started/quick-start",
        label: { zh: "快速部署", en: "Quick deploy" },
      },
      {
        type: "doc",
        id: "get-started/first-sync-job",
        label: { zh: "10 分钟跑通第一条作业", en: "First sync job" },
      },
      {
        type: "doc",
        id: "get-started/deployment-options",
        label: { zh: "部署方式和参数", en: "Deployment options" },
      },
      {
        type: "doc",
        id: "get-started/upgrade",
        label: { zh: "版本升级", en: "Upgrading STX" },
      },
    ],
  },
  {
    key: "architecture",
    category: "start",
    label: { zh: "架构设计", en: "Architecture" },
    items: [
      {
        type: "doc",
        id: "architecture/overview",
        label: { zh: "系统架构", en: "System architecture" },
      },
      {
        type: "doc",
        id: "architecture/cli",
        label: { zh: "STX CLI", en: "STX CLI" },
      },
      {
        type: "doc",
        id: "architecture/ai-agent-skill",
        label: { zh: "AI Agent 和 Skill", en: "AI Agent & Skill" },
      },
      {
        type: "doc",
        id: "architecture/cli-reference",
        label: { zh: "CLI 命令速查", en: "CLI reference" },
      },
      {
        type: "doc",
        id: "architecture/token-management",
        label: { zh: "令牌管理", en: "Token management" },
      },
    ],
  },
  {
    key: "host-cluster",
    category: "infra",
    label: { zh: "主机和集群", en: "Hosts & clusters" },
    items: [
      {
        type: "doc",
        id: "host-cluster/overview",
        label: { zh: "概览和选型", en: "Overview & modes" },
      },
      {
        type: "category",
        id: "host-management",
        label: { zh: "主机管理", en: "Host management" },
        linkId: "host-cluster/host-management",
        items: [
          {
            type: "doc",
            id: "host-cluster/hosts/physical-vm",
            label: { zh: "物理机 / 虚拟机", en: "Physical / VM" },
          },
          {
            type: "doc",
            id: "host-cluster/hosts/kubernetes",
            label: { zh: "Kubernetes", en: "Kubernetes" },
          },
        ],
      },
      {
        type: "category",
        id: "cluster-management",
        label: { zh: "集群管理", en: "Cluster management" },
        linkId: "host-cluster/cluster-management",
        items: [
          {
            type: "doc",
            id: "host-cluster/clusters/standalone",
            label: { zh: "Standalone 集群", en: "Standalone cluster" },
          },
          {
            type: "doc",
            id: "host-cluster/clusters/k8s-session",
            label: { zh: "Kubernetes Session", en: "Kubernetes Session" },
          },
          {
            type: "doc",
            id: "host-cluster/clusters/k8s-application",
            label: { zh: "Kubernetes Application", en: "Kubernetes Application" },
          },
        ],
      },
    ],
  },
  {
    key: "workbench",
    category: "jobs",
    label: { zh: "作业", en: "Jobs" },
    items: [
      {
        type: "doc",
        id: "workbench/overview",
        label: { zh: "调试工作台", en: "Debug workbench" },
      },
      {
        type: "doc",
        id: "workbench/dolphin-scheduler",
        label: { zh: "DolphinScheduler 调度", en: "DolphinScheduler" },
      },
    ],
  },
  {
    key: "packages-plugins",
    category: "jobs",
    label: { zh: "安装包和插件", en: "Packages & plugins" },
    items: [
      {
        type: "doc",
        id: "packages-plugins/package-management",
        label: { zh: "安装包管理", en: "Package management" },
      },
      {
        type: "doc",
        id: "packages-plugins/plugin-marketplace",
        label: { zh: "插件市场", en: "Plugin marketplace" },
      },
    ],
  },
  {
    key: "alerts-diagnostics",
    category: "observe",
    label: { zh: "监控、告警和诊断", en: "Monitoring & diagnostics" },
    items: [
      {
        type: "doc",
        id: "alerts-diagnostics/builtin-monitoring",
        label: { zh: "内置监控", en: "Built-in monitoring" },
      },
      {
        type: "doc",
        id: "alerts-diagnostics/alert-center",
        label: { zh: "告警中心", en: "Alert center" },
      },
      {
        type: "doc",
        id: "alerts-diagnostics/error-center",
        label: { zh: "错误中心", en: "Error center" },
      },
      {
        type: "doc",
        id: "alerts-diagnostics/diagnostic-report",
        label: { zh: "巡检和诊断报告", en: "Inspection & report" },
      },
      {
        type: "doc",
        id: "alerts-diagnostics/troubleshooting-memory",
        label: { zh: "排障经验库", en: "Experience library" },
      },
    ],
  },
];

export interface FlatDocItem {
  id: string;
  label: string;
  section: string;
}

export function flattenDocs(locale: Locale): FlatDocItem[] {
  const list: FlatDocItem[] = [];
  for (const section of DOCS_SECTIONS) {
    for (const item of section.items) {
      if (item.type === "doc") {
        list.push({
          id: item.id,
          label: item.label[locale],
          section: section.label[locale],
        });
      } else {
        list.push({
          id: item.linkId,
          label: item.label[locale],
          section: section.label[locale],
        });
        for (const child of item.items) {
          list.push({
            id: child.id,
            label: child.label[locale],
            section: `${section.label[locale]} / ${item.label[locale]}`,
          });
        }
      }
    }
  }
  return list;
}

export const DOCS_TOP_TABS = [
  {
    key: "guides",
    label: { zh: "文档指南", en: "Guides" },
    slug: "index",
    matchPrefixes: [
      "index",
      "architecture/overview",
      "architecture/token-management",
      "host-cluster",
      "workbench",
      "packages-plugins",
      "alerts-diagnostics",
    ],
  },
  {
    key: "deploy",
    label: { zh: "快速部署", en: "Deploy" },
    slug: "get-started/quick-start",
    matchPrefixes: ["get-started"],
  },
  {
    key: "cli",
    label: { zh: "STX CLI", en: "STX CLI" },
    slug: "architecture/cli",
    matchPrefixes: [
      "architecture/cli",
      "architecture/cli-reference",
      "architecture/ai-agent-skill",
    ],
  },
] as const;

export const FOOTER_COLUMNS = {
  zh: [
    {
      title: "文档",
      links: [
        { label: "文档总览", href: "/docs" },
        { label: "快速部署", href: "/docs/get-started/quick-start" },
        { label: "系统架构", href: "/docs/architecture/overview" },
        { label: "主机和集群", href: "/docs/host-cluster/overview" },
        { label: "调试工作台", href: "/docs/workbench/overview" },
        { label: "STX CLI", href: "/docs/architecture/cli" },
      ],
    },
    {
      title: "项目",
      links: [
        { label: "GitHub 仓库", href: "https://github.com/LeonYoah/stx", external: true },
        { label: "问题反馈", href: "https://github.com/LeonYoah/stx/issues", external: true },
        { label: "版本发布", href: "https://github.com/LeonYoah/stx/releases", external: true },
        { label: "Apache-2.0 协议", href: "https://github.com/LeonYoah/stx/blob/main/LICENSE", external: true },
      ],
    },
    {
      title: "资源",
      links: [
        { label: "在线体验", href: "https://demo.stxcli.com", external: true },
        { label: "Apache SeaTunnel", href: "https://seatunnel.apache.org", external: true },
        { label: "告警和诊断", href: "/docs/alerts-diagnostics/builtin-monitoring" },
        { label: "插件市场", href: "/docs/packages-plugins/plugin-marketplace" },
      ],
    },
  ],
  en: [
    {
      title: "Documentation",
      links: [
        { label: "Docs overview", href: "/en/docs" },
        { label: "Quick deploy", href: "/en/docs/get-started/quick-start" },
        { label: "System architecture", href: "/en/docs/architecture/overview" },
        { label: "Hosts & clusters", href: "/en/docs/host-cluster/overview" },
        { label: "Debug workbench", href: "/en/docs/workbench/overview" },
        { label: "STX CLI", href: "/en/docs/architecture/cli" },
      ],
    },
    {
      title: "Project",
      links: [
        { label: "GitHub", href: "https://github.com/LeonYoah/stx", external: true },
        { label: "Issues", href: "https://github.com/LeonYoah/stx/issues", external: true },
        { label: "Releases", href: "https://github.com/LeonYoah/stx/releases", external: true },
        { label: "Apache-2.0 License", href: "https://github.com/LeonYoah/stx/blob/main/LICENSE", external: true },
      ],
    },
    {
      title: "Resources",
      links: [
        { label: "Live demo", href: "https://demo.stxcli.com", external: true },
        { label: "Apache SeaTunnel", href: "https://seatunnel.apache.org", external: true },
        { label: "Monitoring & alerts", href: "/en/docs/alerts-diagnostics/builtin-monitoring" },
        { label: "Plugin marketplace", href: "/en/docs/packages-plugins/plugin-marketplace" },
      ],
    },
  ],
};
