import {
  getInstallCommand,
  getInstallShortCommand,
  type Locale,
} from "./i18n";

export interface OpsChatMessage {
  role: "assistant" | "user" | "cmd" | "confirm";
  text: string;
  output?: string;
  tag?: string;
  tone?: "read" | "write";
  detail?: string;
}

export interface OpsTab {
  key: "chat" | "build" | "monitor";
  label: string;
  lead: string;
  body: string;
  agentName: string;
  agentRole: string;
  screenshot?: {
    src: string;
    alt: string;
    caption: string;
  };
}

export interface HomeCopy {
  metaTitle: string;
  metaDescription: string;
  hero: {
    badgeLabel: string;
    badgeLink: string;
    badgeHref: string;
    titlePrimary: string;
    titleSecondary: string;
    subtitle: string;
    promptPlaceholder: string;
    promptSubmitAria: string;
    installShort: string;
    installCmd: string;
    copied: string;
    demoLabel: string;
    docsLabel: string;
    ecosystemLine1: string;
    ecosystemLine2: string;
    ecosystemItems: string[];
  };
  ops: {
    titleLine1: string;
    titleAccent: string;
    description: string;
    buttonLabel: string;
    zoomLabel: string;
    blueprintLines: [string, string, string];
    tabs: OpsTab[];
    chatMessages: OpsChatMessage[];
    chatReplayLabel: string;
    chatComposerPlaceholder: string;
  };
  bento: {
    titleStrong: string;
    titleRest: string;
    leadTitle: string;
    leadBodyBeforeFlag: string;
    leadFlag: string;
    leadBodyAfterFlag: string;
    leadCliExamples: { cmd: string; tag: string }[];
    leadMetaName: string;
    leadMetaRole: string;
    leadLink: string;
    leadHref: string;
    videoTitle: string;
    videoPlayLabel: string;
    cards: {
      title: string;
      body: string;
      metaName: string;
      metaRole: string;
      href: string;
    }[];
  };
  metrics: {
    titleStrong: string;
    titleRest: string;
    description: string;
    ctaLabel: string;
    ctaHref: string;
    stats: { label: string; value: string; href?: string }[];
  };
  closing: {
    titleLine1: string;
    titleLine2: string;
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
  };
}

export const HOME_COPY: Record<Locale, HomeCopy> = {
  zh: {
    metaTitle: "STX - 面向 Apache SeaTunnel 的一站式运维平台",
    metaDescription:
      "让 SeaTunnel 运维清晰可见。集群管理、作业调试、监控诊断和原生 AI Agent（CLI + Skill）。",
    hero: {
      badgeLabel: "适配 Apache SeaTunnel 2.x 3.x · 100+ Connector",
      badgeLink: "快速部署",
      badgeHref: "/docs/get-started/quick-start",
      titlePrimary: "让 SeaTunnel 运维，",
      titleSecondary: "清晰可见。",
      subtitle:
        "一站式管理主机、集群、同步作业和告警诊断，原生接入 AI Agent。",
      promptPlaceholder: "向 STX 提问，例如：如何接入 Kubernetes 集群？",
      promptSubmitAria: "提问",
      installShort: getInstallShortCommand("zh"),
      installCmd: getInstallCommand("zh"),
      copied: "已复制安装命令",
      demoLabel: "在线体验",
      docsLabel: "阅读文档",
      ecosystemLine1: "面向 Apache SeaTunnel 生态",
      ecosystemLine2: "兼容主流数据源和调度底座",
      ecosystemItems: [
        "SeaTunnel 2.x / 3.x",
        "Kubernetes Session",
        "Kubernetes Application",
        "Standalone",
        "MySQL CDC",
        "PostgreSQL",
        "Kafka",
        "Hive",
        "Doris",
        "StarRocks",
        "ClickHouse",
        "DolphinScheduler",
      ],
    },
    ops: {
      titleLine1: "SeaTunnel 运维复杂，",
      titleAccent: "交给 STX 搞定。",
      description:
        "从主机纳管、工作台调试到实时监控和故障诊断，支持 Web UI 操作，也可直接通过 CLI 和 AI Agent 协同完成。",
      buttonLabel: "打开在线体验",
      zoomLabel: "点击查看大图",
      blueprintLines: [
        "STX OPS BLUEPRINT",
        "MYSQL-CDC TO HIVE · CLUSTER #6",
        "AGENT · WORKBENCH · MONITOR",
      ],
      tabs: [
        {
          key: "chat",
          label: "AI 对话",
          lead: "日常巡检和排障交给 AI Agent。",
          body: "通过内置 Skill 自动查集群、筛失败作业、读日志；写操作强制二次确认，避免误改环境。",
          agentName: "STX AI Agent",
          agentRole: "STX CLI · Skill",
        },
        {
          key: "build",
          label: "调试工作台",
          lead: "写配置、测连接、预览数据一步到位。",
          body: "支持 HOCON 补全、连通性探测、百行数据预览和独立版本发布，草稿不污染线上任务。",
          agentName: "STX Workbench",
          agentRole: "HOCON · 数据预览",
          screenshot: {
            src: "/img/screenshots/48-workbench-preview.png",
            alt: "STX 作业调试工作台：HOCON 编辑器和底部 100 行实时数据预览表",
            caption: "作业调试工作台 · HOCON 语法编辑和百行数据预览",
          },
        },
        {
          key: "monitor",
          label: "监控大屏",
          lead: "实时吞吐和集群健康持续可见。",
          body: "内置时序监控、AlertHub 告警和错误归因，异常堆栈直接关联排障经验库。",
          agentName: "STX Monitor",
          agentRole: "实时吞吐 · AlertHub",
          screenshot: {
            src: "/img/screenshots/01-dashboard.png",
            alt: "STX 监控大屏：展示全局写入速率、累计数据量、集群健康状态和实时吞吐趋势图",
            caption: "实时监控大屏 · 全局写入速率、吞吐曲线和活跃告警",
          },
        },
      ],
      chatMessages: [
        { role: "user", text: "订单 CDC 作业 #1842 突然中断了，帮忙查一下原因，先别重启。" },
        { role: "assistant", text: "收到，先只查不改。拉取作业日志，再核对错误聚合和近 1 小时 JVM 指标。" },
        {
          role: "cmd",
          text: "stx sync job logs 1842 --lines 40",
          output: "↳ 23:41:18 worker-2 心跳超时，TaskExecutionService 退出",
          tag: "只读",
          tone: "read",
        },
        {
          role: "cmd",
          text: "stx diagnostics error group list --cluster_id 6",
          output: "↳ 聚合 14 次 OutOfMemoryError / GC overhead",
          tag: "只读",
          tone: "read",
        },
        {
          role: "cmd",
          text: "stx dashboard home cluster-detail --cluster_id 6 --group jvm --range 1h",
          output: "↳ worker-2 Heap 84.6%（峰值 91.2%）· 15 分钟 Full GC 11 次",
          tag: "只读",
          tone: "read",
        },
        {
          role: "assistant",
          text: "定位完成：worker-2 堆内存持续超过 80% 水位线，频繁 Full GC 拖垮心跳导致 #1842 中断。宿主机剩余 10.4G，建议扩至 4G 后重启。",
        },
        {
          role: "user",
          text: "确认修复：先把 6 号集群在跑的流任务做 Savepoint 停掉，Worker 堆扩到 4G 并重启集群。",
        },
        {
          role: "cmd",
          text: "stx sync job list --cluster_id 6 --status RUNNING",
          output: "↳ 在跑 1 条流任务：#1809 payment-cdc（先触发 Savepoint 保护位点）",
          tag: "只读",
          tone: "read",
        },
        {
          role: "cmd",
          text: "stx sync job cancel 1809 --savepoint --confirm",
          output: "↳ #1809 已保存 Savepoint 并安全停止，集群无在跑任务",
          tag: "--confirm",
          tone: "write",
        },
        {
          role: "cmd",
          text: "stx config update 18 --content-file jvm_worker.opt --confirm",
          output: "↳ jvm_worker_options 已从 2G 更新为 -Xms4g -Xmx4g 并写入节点",
          tag: "--confirm",
          tone: "write",
        },
        {
          role: "cmd",
          text: "stx cluster restart 6 --confirm",
          output: "↳ 6 号集群 3 节点重启完成，worker-2 堆内存 4G 已生效",
          tag: "--confirm",
          tone: "write",
        },
        {
          role: "confirm",
          tag: "待确认恢复",
          text: "集群已恢复健康，#1809 Savepoint 和 #1842 最新 Checkpoint 已就绪。确认后拉起两条作业。",
          detail: "stx sync job recover 1842 --confirm",
        },
      ],
      chatReplayLabel: "重播排查",
      chatComposerPlaceholder: "输入运维任务，例如：预检 8 号集群升级...",
    },
    bento: {
      titleStrong: "覆盖 SeaTunnel",
      titleRest: "日常运维细节。",
      leadTitle: "Web UI 和 CLI 对等",
      leadBodyBeforeFlag: "核心运维能力都提供对等命令行和风险分级，只读默认放行，写操作强制 ",
      leadFlag: "--confirm",
      leadBodyAfterFlag: "，方便人和 AI Agent 共用。",
      leadCliExamples: [
        { cmd: "stx cluster list", tag: "只读" },
        { cmd: "stx cluster restart 6 --confirm", tag: "写确认" },
      ],
      leadMetaName: "STX CLI + Skill",
      leadMetaRole: "分级权限边界",
      leadLink: "CLI 设计",
      leadHref: "/docs/architecture/cli",
      videoTitle: "55 秒了解 STX 完整操作流程。",
      videoPlayLabel: "播放演示",
      cards: [
        {
          title: "物理机和 Kubernetes 统一管理",
          body: "Linux 主机运行轻量 stx-agent，Kubernetes 免装探针直连 API，覆盖 Standalone、Session 和 Application 三种模式。",
          metaName: "主机和集群",
          metaRole: "3 种运行模式",
          href: "/docs/host-cluster/overview",
        },
        {
          title: "调试草稿和生产发布分离",
          body: "HOCON 草稿保存、连接探测、DAG 预览和历史版本独立分层，生产定时调度可直接对接 DolphinScheduler。",
          metaName: "调试工作台",
          metaRole: "版本和外部调度",
          href: "/docs/workbench/overview",
        },
        {
          title: "内网离线也能顺畅交付",
          body: "在线导出 SeaTunnel 安装包和 100+ Connector 依赖资产包，离线环境一键导入并分发到各集群节点。",
          metaName: "安装包和插件",
          metaRole: "离线资产包",
          href: "/docs/packages-plugins/package-management",
        },
      ],
    },
    metrics: {
      titleStrong: "部署轻量，",
      titleRest: "边界清晰。",
      description:
        "STX Server 单个二进制即可启动，不依赖外部监控栈。物理机通过轻量 stx-agent 接入，Kubernetes 直连集群 API。",
      ctaLabel: "阅读系统架构",
      ctaHref: "/docs/architecture/overview",
      stats: [
        { label: "SeaTunnel 适配", value: "2.x / 3.x", href: "/docs/packages-plugins/package-management" },
        { label: "插件生态", value: "100+", href: "/docs/packages-plugins/plugin-marketplace" },
        { label: "集群运行模式", value: "3 种", href: "/docs/host-cluster/overview" },
        { label: "开源协议", value: "Apache-2.0", href: "https://github.com/LeonYoah/stx" },
      ],
    },
    closing: {
      titleLine1: "把 SeaTunnel 运维交给 STX。",
      titleLine2: "一条命令，几分钟跑通。",
      primaryLabel: "在线体验",
      primaryHref: "https://demo.stxcli.com",
      secondaryLabel: "快速部署",
      secondaryHref: "/docs/get-started/quick-start",
    },
  },
  en: {
    metaTitle: "STX - All-in-one Apache SeaTunnel Ops Platform",
    metaDescription:
      "Make SeaTunnel ops clearly visible. Cluster lifecycle, workbench debugging, monitoring, and native AI Agent (CLI + Skill).",
    hero: {
      badgeLabel: "Supports Apache SeaTunnel 2.x & 3.x · 100+ Connectors",
      badgeLink: "Quick deploy",
      badgeHref: "/en/docs/get-started/quick-start",
      titlePrimary: "Make SeaTunnel ops",
      titleSecondary: "clearly visible.",
      subtitle:
        "Manage hosts, clusters, sync jobs, and diagnostics end to end, with native AI Agent support (CLI + Skill).",
      promptPlaceholder: "Ask STX anything, e.g. How do I onboard Kubernetes?",
      promptSubmitAria: "Ask",
      installShort: getInstallShortCommand("en"),
      installCmd: getInstallCommand("en"),
      copied: "Install command copied",
      demoLabel: "Live demo",
      docsLabel: "Read docs",
      ecosystemLine1: "Built for the SeaTunnel",
      ecosystemLine2: "runtime & connector stack",
      ecosystemItems: [
        "SeaTunnel 2.x / 3.x",
        "Kubernetes Session",
        "Kubernetes Application",
        "Standalone",
        "MySQL CDC",
        "PostgreSQL",
        "Kafka",
        "Hive",
        "Doris",
        "StarRocks",
        "ClickHouse",
        "DolphinScheduler",
      ],
    },
    ops: {
      titleLine1: "SeaTunnel ops is hard,",
      titleAccent: "let STX handle it.",
      description:
        "Cover host onboarding, workbench debugging, live monitoring, and diagnostics via both Web UI and AI-ready CLI workflows.",
      buttonLabel: "Open live demo",
      zoomLabel: "Inspect full screenshot",
      blueprintLines: [
        "STX OPS BLUEPRINT",
        "MYSQL-CDC TO HIVE · CLUSTER #6",
        "AGENT · WORKBENCH · MONITOR",
      ],
      tabs: [
        {
          key: "chat",
          label: "AI Agent",
          lead: "Delegate routine ops safely to AI Agents.",
          body: "Built-in Skill specs inspect clusters and logs freely while gating every write behind explicit confirmation.",
          agentName: "STX AI Agent",
          agentRole: "STX CLI · Skill",
        },
        {
          key: "build",
          label: "Workbench",
          lead: "Edit HOCON, probe connections, and preview rows.",
          body: "Keep drafts isolated from immutable releases with instant syntax completion, connection tests, and 100-row previews.",
          agentName: "STX Workbench",
          agentRole: "HOCON · Live Preview",
          screenshot: {
            src: "/img/screenshots/48-workbench-preview.png",
            alt: "STX Workbench with HOCON editor and 100-row live data preview table",
            caption: "Debug Workbench · HOCON editor and 100-row live preview",
          },
        },
        {
          key: "monitor",
          label: "Monitoring",
          lead: "Keep throughput and cluster health visible.",
          body: "Built-in time-series metrics, AlertHub notifications, and grouped error diagnostics link failures directly to fixes.",
          agentName: "STX Monitor",
          agentRole: "Metrics · AlertHub",
          screenshot: {
            src: "/img/screenshots/01-dashboard.png",
            alt: "STX Monitoring dashboard showing live write throughput, total rows, cluster health, and alerts",
            caption: "Live Monitoring · Global write rate, throughput curve, and alerts",
          },
        },
      ],
      chatMessages: [
        { role: "user", text: "Order CDC job #1842 stopped abruptly. Check why, do not restart yet." },
        { role: "assistant", text: "Read-only first. Checking job logs, error groups, and 1h JVM metrics." },
        {
          role: "cmd",
          text: "stx sync job logs 1842 --lines 40",
          output: "↳ 23:41:18 worker-2 heartbeat timeout, TaskExecutionService exited",
          tag: "Read",
          tone: "read",
        },
        {
          role: "cmd",
          text: "stx diagnostics error group list --cluster_id 6",
          output: "↳ 14 OutOfMemoryError / GC overhead hits",
          tag: "Read",
          tone: "read",
        },
        {
          role: "cmd",
          text: "stx dashboard home cluster-detail --cluster_id 6 --group jvm --range 1h",
          output: "↳ worker-2 Heap 84.6% (peak 91.2%) · 11 Full GCs in 15m",
          tag: "Read",
          tone: "read",
        },
        {
          role: "assistant",
          text: "Cause confirmed: worker-2 heap stayed above 80% with 11 Full GCs in 15m, dropping heartbeat and aborting #1842. Host has 10.4G free—recommend sizing up to 4G.",
        },
        {
          role: "user",
          text: "Approved: savepoint-stop active streaming jobs on cluster 6, raise Worker heap to 4G, and restart.",
        },
        {
          role: "cmd",
          text: "stx sync job list --cluster_id 6 --status RUNNING",
          output: "↳ 1 active streaming job: #1809 payment-cdc (savepoint first)",
          tag: "Read",
          tone: "read",
        },
        {
          role: "cmd",
          text: "stx sync job cancel 1809 --savepoint --confirm",
          output: "↳ #1809 savepoint stored and stopped cleanly; 0 running jobs",
          tag: "--confirm",
          tone: "write",
        },
        {
          role: "cmd",
          text: "stx config update 18 --content-file jvm_worker.opt --confirm",
          output: "↳ jvm_worker_options updated from 2G to -Xms4g -Xmx4g on nodes",
          tag: "--confirm",
          tone: "write",
        },
        {
          role: "cmd",
          text: "stx cluster restart 6 --confirm",
          output: "↳ Cluster 6 restarted (3/3 online); worker-2 4G heap active",
          tag: "--confirm",
          tone: "write",
        },
        {
          role: "confirm",
          tag: "Ready to recover",
          text: "Cluster is healthy with #1809 savepoint and #1842 checkpoint ready. Confirm to resume both jobs.",
          detail: "stx sync job recover 1842 --confirm",
        },
      ],
      chatReplayLabel: "Replay trace",
      chatComposerPlaceholder: "Describe an ops task, e.g. precheck cluster 8 upgrade...",
    },
    bento: {
      titleStrong: "Built for daily",
      titleRest: "SeaTunnel operations.",
      leadTitle: "Web UI and CLI parity",
      leadBodyBeforeFlag: "Every core workflow ships with a typed CLI command and risk tier. Read actions run freely while writes require ",
      leadFlag: "--confirm",
      leadBodyAfterFlag: ".",
      leadCliExamples: [
        { cmd: "stx cluster list", tag: "Read" },
        { cmd: "stx cluster restart 6 --confirm", tag: "Confirm" },
      ],
      leadMetaName: "STX CLI + Skill",
      leadMetaRole: "Tiered risk boundary",
      leadLink: "CLI design",
      leadHref: "/en/docs/architecture/cli",
      videoTitle: "See STX end to end in 55 seconds.",
      videoPlayLabel: "Play demo",
      cards: [
        {
          title: "Linux hosts and Kubernetes together",
          body: "Run lightweight stx-agent on Linux machines or connect directly to Kubernetes APIs across Standalone, Session, and Application modes.",
          metaName: "Hosts & clusters",
          metaRole: "3 cluster modes",
          href: "/en/docs/host-cluster/overview",
        },
        {
          title: "Drafts separated from releases",
          body: "Keep editing drafts isolated from immutable production task versions, with clean handoff to DolphinScheduler.",
          metaName: "Workbench",
          metaRole: "Versioning & scheduling",
          href: "/en/docs/workbench/overview",
        },
        {
          title: "Air-gapped friendly delivery",
          body: "Export SeaTunnel archives and 100+ connector dependency bundles online, then import and roll out offline.",
          metaName: "Packages & plugins",
          metaRole: "Offline bundles",
          href: "/en/docs/packages-plugins/package-management",
        },
      ],
    },
    metrics: {
      titleStrong: "Lightweight footprint,",
      titleRest: "clear boundaries.",
      description:
        "Run STX Server as a single binary with no external monitoring stack required. Connect Linux hosts via lightweight stx-agent or attach directly to Kubernetes APIs.",
      ctaLabel: "Read architecture",
      ctaHref: "/en/docs/architecture/overview",
      stats: [
        { label: "SeaTunnel support", value: "2.x / 3.x", href: "/en/docs/packages-plugins/package-management" },
        { label: "Connector plugins", value: "100+", href: "/en/docs/packages-plugins/plugin-marketplace" },
        { label: "Cluster modes", value: "3 modes", href: "/en/docs/host-cluster/overview" },
        { label: "Open-source license", value: "Apache-2.0", href: "https://github.com/LeonYoah/stx" },
      ],
    },
    closing: {
      titleLine1: "Put SeaTunnel ops on STX.",
      titleLine2: "One command. Ready in minutes.",
      primaryLabel: "Try live demo",
      primaryHref: "https://demo.stxcli.com",
      secondaryLabel: "Quick deploy",
      secondaryHref: "/en/docs/get-started/quick-start",
    },
  },
};
