"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Server, Terminal } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { docHref } from "@/lib/i18n";

type NodeId = "zeta" | "spark" | "flink" | "stx" | "vm" | "docker" | "k8s" | "agent";

interface TopoNodeInfo {
  id: NodeId;
  name: string;
  sub: string;
  detail: string;
  href?: string;
  planned?: boolean;
}

const SparkIcon = () => (
  <svg viewBox="0 0 24 24" fill="#d97745" width="22" height="22" aria-hidden="true">
    <path d="M10.812 0c-.425.013-.845.215-1.196.605a3.593 3.593 0 00-.493.722c-.355.667-.425 1.415-.556 2.143a551.9 551.9 0 00-.726 4.087c-.027.16-.096.227-.244.273C5.83 8.386 4.06 8.94 2.3 9.514c-.387.125-.773.289-1.114.506-1.042.665-1.196 1.753-.415 2.71.346.422.79.715 1.284.936 1.1.49 2.202.976 3.3 1.47.019.01.036.013.053.019h-.004l1.306.535c0 .023.002.045 0 .073-.2 2.03-.39 4.063-.58 6.095-.04.419-.012.831.134 1.23.317.87 1.065 1.148 1.881.701.372-.204.666-.497.937-.818 1.372-1.623 2.746-3.244 4.113-4.872.111-.133.205-.15.363-.098.349.117.697.231 1.045.347h.001c.02.012.045.02.073.03l.142.042c1.248.416 2.68.775 3.929 1.19.4.132.622.164 1.045.098.311-.048.592-.062.828-.236.602-.33.995-.957.988-1.682-.005-.427-.154-.813-.35-1.186-.82-1.556-1.637-3.113-2.461-4.666-.078-.148-.076-.243.037-.375 1.381-1.615 2.756-3.236 4.133-4.855.272-.32.513-.658.653-1.058.308-.878-.09-1.57-1-1.741a2.783 2.783 0 00-1.235.069c-1.974.521-3.947 1.041-5.918 1.57-.175.047-.26.015-.355-.144a353.08 353.08 0 00-2.421-4.018 4.61 4.61 0 00-.652-.849c-.371-.37-.802-.549-1.227-.536z" />
  </svg>
);

const DockerIcon = () => (
  <svg viewBox="0 0 24 24" fill="#2496ed" width="22" height="22" aria-hidden="true">
    <path d="M13.983 11.078h2.119a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.119a.185.185 0 00-.185.185v1.888c0 .102.083.185.185.185m-2.954-5.43h2.118a.186.186 0 00.186-.186V3.574a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m0 2.716h2.118a.187.187 0 00.186-.186V6.29a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.887c0 .102.082.185.185.186m-2.93 0h2.12a.186.186 0 00.184-.186V6.29a.185.185 0 00-.185-.185H8.1a.185.185 0 00-.185.185v1.887c0 .102.083.185.185.186m-2.964 0h2.119a.186.186 0 00.185-.186V6.29a.185.185 0 00-.185-.185H5.136a.186.186 0 00-.186.185v1.887c0 .102.084.185.186.186m5.893 2.715h2.118a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m-2.93 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.083.185.185.185m-2.964 0h2.119a.185.185 0 00.185-.185V9.006a.185.185 0 00-.184-.186h-2.12a.186.186 0 00-.186.186v1.887c0 .102.084.185.186.185m-2.92 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.082.185.185.185M23.763 9.89c-.065-.051-.672-.51-1.954-.51-.338.001-.676.03-1.01.087-.248-1.7-1.653-2.53-1.716-2.566l-.344-.199-.226.327c-.284.438-.49.922-.612 1.43-.23.97-.09 1.882.403 2.661-.595.332-1.55.413-1.744.42H.751a.751.751 0 00-.75.748 11.376 11.376 0 00.692 4.062c.545 1.428 1.355 2.48 2.41 3.124 1.18.723 3.1 1.137 5.275 1.137.983.003 1.963-.086 2.93-.266a12.248 12.248 0 003.823-1.389c.98-.567 1.86-1.288 2.61-2.136 1.252-1.418 1.998-2.997 2.553-4.4h.221c1.372 0 2.215-.549 2.68-1.009.309-.293.55-.65.707-1.046l.098-.288Z" />
  </svg>
);

const K8sIcon = () => (
  <svg viewBox="0 0 24 24" fill="#326ce5" width="22" height="22" aria-hidden="true">
    <path d="M10.204 14.35l.007.01-.999 2.413a5.171 5.171 0 0 1-2.075-2.597l2.578-.437.004.005a.44.44 0 0 1 .484.606zm-.833-2.129a.44.44 0 0 0 .173-.756l.002-.011L7.585 9.7a5.143 5.143 0 0 0-.73 3.255l2.514-.725.002-.009zm1.145-1.98a.44.44 0 0 0 .699-.337l.01-.005.15-2.62a5.144 5.144 0 0 0-3.01 1.442l2.147 1.523.004-.002zm.76 2.75l.723.349.722-.347.18-.78-.5-.623h-.804l-.5.623.179.779zm1.5-3.095a.44.44 0 0 0 .7.336l.008.003 2.134-1.513a5.188 5.188 0 0 0-2.992-1.442l.148 2.615.002.001zm10.876 5.97l-5.773 7.181a1.6 1.6 0 0 1-1.248.594l-9.261.003a1.6 1.6 0 0 1-1.247-.596l-5.776-7.18a1.583 1.583 0 0 1-.307-1.34L2.1 5.573c.108-.47.425-.864.863-1.073L11.305.513a1.606 1.606 0 0 1 1.385 0l8.345 3.985c.438.209.755.604.863 1.073l2.062 8.955c.108.47-.005.963-.308 1.34zm-3.289-2.057c-.042-.01-.103-.026-.145-.034-.174-.033-.315-.025-.479-.038-.35-.037-.638-.067-.895-.148-.105-.04-.18-.165-.216-.216l-.201-.059a6.45 6.45 0 0 0-.105-2.332 6.465 6.465 0 0 0-.936-2.163c.052-.047.15-.133.177-.159.008-.09.001-.183.094-.282.197-.185.444-.338.743-.522.142-.084.273-.137.415-.242.032-.024.076-.062.11-.089.24-.191.295-.52.123-.736-.172-.216-.506-.236-.745-.045-.034.027-.08.062-.111.088-.134.116-.217.23-.33.35-.246.25-.45.458-.673.609-.097.056-.239.037-.303.033l-.19.135a6.545 6.545 0 0 0-4.146-2.003l-.012-.223c-.065-.062-.143-.115-.163-.25-.022-.268.015-.557.057-.905.023-.163.061-.298.068-.475.001-.04-.001-.099-.001-.142 0-.306-.224-.555-.5-.555-.275 0-.499.249-.499.555l.001.014c0 .041-.002.092 0 .128.006.177.044.312.067.475.042.348.078.637.056.906a.545.545 0 0 1-.162.258l-.012.211a6.424 6.424 0 0 0-4.166 2.003 8.373 8.373 0 0 1-.18-.128c-.09.012-.18.04-.297-.029-.223-.15-.427-.358-.673-.608-.113-.12-.195-.234-.329-.349-.03-.026-.077-.062-.111-.088a.594.594 0 0 0-.348-.132.481.481 0 0 0-.398.176c-.172.216-.117.546.123.737l.007.005.104.083c.142.105.272.159.414.242.299.185.546.338.743.522.076.082.09.226.1.288l.16.143a6.462 6.462 0 0 0-1.02 4.506l-.208.06c-.055.072-.133.184-.215.217-.257.081-.546.11-.895.147-.164.014-.305.006-.48.039-.037.007-.09.02-.133.03l-.004.002-.007.002c-.295.071-.484.342-.423.608.061.267.349.429.645.365l.007-.001.01-.003.129-.029c.17-.046.294-.113.448-.172.33-.118.604-.217.87-.256.112-.009.23.069.288.101l.217-.037a6.5 6.5 0 0 0 2.88 3.596l-.09.218c.033.084.069.199.044.282-.097.252-.263.517-.452.813-.091.136-.185.242-.268.399-.02.037-.045.095-.064.134-.128.275-.034.591.213.71.248.12.556-.007.69-.282v-.002c.02-.039.046-.09.062-.127.07-.162.094-.301.144-.458.132-.332.205-.68.387-.897.05-.06.13-.082.215-.105l.113-.205a6.453 6.453 0 0 0 4.609.012l.106.192c.086.028.18.042.256.155.136.232.229.507.342.84.05.156.074.295.145.457.016.037.043.09.062.129.133.276.442.402.69.282.247-.118.341-.435.213-.71-.02-.039-.045-.096-.065-.134-.083-.156-.177-.261-.268-.398-.19-.296-.346-.541-.443-.793-.04-.13.007-.21.038-.294-.018-.022-.059-.144-.083-.202a6.499 6.499 0 0 0 2.88-3.622c.064.01.176.03.213.038.075-.05.144-.114.28-.104.266.039.54.138.87.256.154.06.277.128.448.173.036.01.088.019.13.028l.009.003.007.001c.297.064.584-.098.645-.365.06-.266-.128-.537-.423-.608zM16.4 9.701l-1.95 1.746v.005a.44.44 0 0 0 .173.757l.003.01 2.526.728a5.199 5.199 0 0 0-.108-1.674A5.208 5.208 0 0 0 16.4 9.7zm-4.013 5.325a.437.437 0 0 0-.404-.232.44.44 0 0 0-.372.233h-.002l-1.268 2.292a5.164 5.164 0 0 0 3.326.003l-1.27-2.296h-.01zm1.888-1.293a.44.44 0 0 0-.27.036.44.44 0 0 0-.214.572l-.003.004 1.01 2.438a5.15 5.15 0 0 0 2.081-2.615l-2.6-.44-.004.005z" />
  </svg>
);

function getNodes(locale: Locale): Record<NodeId, TopoNodeInfo> {
  if (locale === "en") {
    return {
      zeta: {
        id: "zeta",
        name: "Zeta",
        sub: "Stream & batch",
        detail: "Full lifecycle management for SeaTunnel Zeta 2.x and 3.x clusters.",
        href: docHref(locale, "host-cluster/overview"),
      },
      spark: {
        id: "spark",
        name: "Spark",
        sub: "Not yet",
        detail: "Spark engine orchestration is not supported in the current release.",
        planned: true,
      },
      flink: {
        id: "flink",
        name: "Flink",
        sub: "Not yet",
        detail: "Flink engine orchestration is not supported in the current release.",
        planned: true,
      },
      stx: {
        id: "stx",
        name: "STX",
        sub: "STX Server",
        detail: "Single-binary STX Server connects engines, hosts, and AI Agent workflows.",
        href: docHref(locale, "architecture/overview"),
      },
      vm: {
        id: "vm",
        name: "Physical / VM",
        sub: "stx-agent probe",
        detail: "Deploy lightweight stx-agent on Linux hosts for Standalone clusters and upgrades.",
        href: docHref(locale, "host-cluster/hosts/physical-vm"),
      },
      docker: {
        id: "docker",
        name: "Docker",
        sub: "Not yet",
        detail: "Direct Docker host onboarding for clusters is not supported yet.",
        planned: true,
      },
      k8s: {
        id: "k8s",
        name: "Kubernetes",
        sub: "Direct K8s API",
        detail: "Agentless Kubernetes API onboarding for Session and Application cluster modes.",
        href: docHref(locale, "host-cluster/hosts/kubernetes"),
      },
      agent: {
        id: "agent",
        name: "AI Agent",
        sub: "CLI + Skill",
        detail: "Read-only commands run freely while write operations require explicit --confirm.",
        href: docHref(locale, "architecture/cli"),
      },
    };
  }

  return {
    zeta: {
      id: "zeta",
      name: "Zeta",
      sub: "自研流批一体",
      detail: "完整适配 SeaTunnel Zeta 2.x 和 3.x 集群部署、升级、调试和监控。",
      href: docHref(locale, "host-cluster/overview"),
    },
    spark: {
      id: "spark",
      name: "Spark",
      sub: "未适配",
      detail: "当前版本尚未适配 Spark 计算引擎。",
      planned: true,
    },
    flink: {
      id: "flink",
      name: "Flink",
      sub: "未适配",
      detail: "当前版本尚未适配 Flink 计算引擎。",
      planned: true,
    },
    stx: {
      id: "stx",
      name: "STX",
      sub: "STX Server",
      detail: "STX Server 单二进制运行，向下衔接引擎和底座，向上提供 Web UI、CLI 和 Skill。",
      href: docHref(locale, "architecture/overview"),
    },
    vm: {
      id: "vm",
      name: "物理机 / 虚拟机",
      sub: "stx-agent 接入",
      detail: "被纳管主机运行轻量 stx-agent 探针，支持 Standalone 集群部署和平滑升级。",
      href: docHref(locale, "host-cluster/hosts/physical-vm"),
    },
    docker: {
      id: "docker",
      name: "Docker",
      sub: "未适配",
      detail: "当前版本暂不支持直接以 Docker 容器形态纳管 SeaTunnel 集群。",
      planned: true,
    },
    k8s: {
      id: "k8s",
      name: "Kubernetes",
      sub: "API 直连 · 免探针",
      detail: "直连 kubeconfig 纳管，无需安装 stx-agent，覆盖 Session 和 Application 两种模式。",
      href: docHref(locale, "host-cluster/hosts/kubernetes"),
    },
    agent: {
      id: "agent",
      name: "AI Agent",
      sub: "CLI + Skill",
      detail: "内置 CLI 命令分级和 Skill 规范，只读巡检直接执行，写操作强制二次确认。",
      href: docHref(locale, "architecture/cli"),
    },
  };
}

const LINKS: {
  id: NodeId;
  d: string;
  active: boolean;
  variant: "engine" | "infra" | "agent";
}[] = [
  {
    id: "zeta",
    d: "M 164 68 H 242 Q 266 68 266 92 V 140 Q 266 164 290 164 H 324",
    active: true,
    variant: "engine",
  },
  {
    id: "spark",
    d: "M 164 164 H 324",
    active: false,
    variant: "engine",
  },
  {
    id: "flink",
    d: "M 164 260 H 242 Q 266 260 266 236 V 188 Q 266 164 290 164 H 324",
    active: false,
    variant: "engine",
  },
  {
    id: "vm",
    d: "M 396 164 H 430 Q 454 164 454 140 V 92 Q 454 68 478 68 H 556",
    active: true,
    variant: "infra",
  },
  {
    id: "docker",
    d: "M 396 164 H 556",
    active: false,
    variant: "infra",
  },
  {
    id: "k8s",
    d: "M 396 164 H 430 Q 454 164 454 188 V 236 Q 454 260 478 260 H 556",
    active: true,
    variant: "infra",
  },
  {
    id: "agent",
    d: "M 360 302 V 224",
    active: true,
    variant: "agent",
  },
];

export function ArchitectureTopology({ locale }: { locale: Locale }) {
  const [hovered, setHovered] = useState<NodeId>("stx");
  const nodes = getNodes(locale);
  const current = nodes[hovered];

  const colLeft = locale === "zh" ? "计算引擎" : "Engines";
  const colRight = locale === "zh" ? "运行环境" : "Runtimes";
  const readMore = locale === "zh" ? "查看文档" : "Read doc";

  const renderNodeIcon = (id: NodeId) => {
    switch (id) {
      case "zeta":
        return <img src="/img/seatunnel-logo.png" alt="" width={24} height={24} className="stx-topo-img" />;
      case "spark":
        return <SparkIcon />;
      case "flink":
        return <img src="/img/flink-squirrel.png" alt="" width={24} height={24} className="stx-topo-img" />;
      case "vm":
        return <Server size={20} strokeWidth={1.8} color="#27272a" />;
      case "docker":
        return <DockerIcon />;
      case "k8s":
        return <K8sIcon />;
      case "agent":
        return <Terminal size={17} strokeWidth={1.9} />;
      default:
        return <img src="/img/stx-mark.png" alt="" width={34} height={34} className="stx-topo-img" />;
    }
  };

  const renderSideNode = (id: NodeId, posClass: string) => {
    const info = nodes[id];
    const isFocused = hovered === id;
    const content = (
      <>
        <span className="stx-topo-node-icon">{renderNodeIcon(id)}</span>
        <span className="stx-topo-node-text">
          <span className="stx-topo-node-name">{info.name}</span>
          <span className="stx-topo-node-sub">{info.sub}</span>
        </span>
      </>
    );

    const cls = `stx-topo-node ${posClass}${info.planned ? " is-planned" : ""}${
      isFocused ? " is-focused" : ""
    }`;

    if (info.href && !info.planned) {
      return (
        <Link
          key={id}
          href={info.href}
          className={cls}
          onMouseEnter={() => setHovered(id)}
          onFocus={() => setHovered(id)}
        >
          {content}
        </Link>
      );
    }

    return (
      <div
        key={id}
        className={cls}
        onMouseEnter={() => setHovered(id)}
        role="group"
        aria-label={`${info.name}: ${info.sub}`}
      >
        {content}
      </div>
    );
  };

  return (
    <div
      className="stx-topo-card"
      onMouseLeave={() => setHovered("stx")}
      aria-label={locale === "zh" ? "STX 系统架构拓扑" : "STX system architecture topology"}
    >
      {/* Desktop interactive canvas */}
      <div className="stx-topo-canvas">
        <span className="stx-topo-col-label stx-topo-col-label--left">{colLeft}</span>
        <span className="stx-topo-col-label stx-topo-col-label--right">{colRight}</span>

        <svg
          className="stx-topo-svg"
          viewBox="0 0 720 384"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="stxTopoAgentGrad" x1="360" y1="304" x2="360" y2="222" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#006fff" />
            </linearGradient>
          </defs>
          {LINKS.map((link) => {
            const isHi = hovered === link.id || hovered === "stx";
            const strokeColor = !link.active
              ? "#d4d4d8"
              : link.variant === "agent"
                ? "url(#stxTopoAgentGrad)"
                : "#006fff";
            return (
              <g key={link.id}>
                <path
                  d={link.d}
                  className={`stx-topo-rail${link.active ? " is-active" : ""}${
                    link.active && isHi ? " is-hi" : ""
                  }`}
                  stroke={link.active ? (link.variant === "agent" ? "#a78bfa" : "#93c5fd") : "#e4e4e7"}
                />
                {link.active ? (
                  <path
                    d={link.d}
                    className={`stx-topo-pulse stx-topo-pulse--${link.variant}${
                      hovered === link.id ? " is-boosted" : ""
                    }`}
                    stroke={strokeColor}
                  />
                ) : null}
              </g>
            );
          })}
        </svg>

        {/* Left column: Engines */}
        {renderSideNode("zeta", "stx-topo-pos--l1")}
        {renderSideNode("spark", "stx-topo-pos--l2")}
        {renderSideNode("flink", "stx-topo-pos--l3")}

        {/* Center hub: STX Platform */}
        <Link
          href={nodes.stx.href || "/docs/architecture/overview"}
          className={`stx-topo-hub${hovered === "stx" ? " is-focused" : ""}`}
          onMouseEnter={() => setHovered("stx")}
          onFocus={() => setHovered("stx")}
        >
          <span className="stx-topo-hub-ring">
            <img src="/img/stx-mark.png" alt="STX" width={34} height={34} />
          </span>
          <span className="stx-topo-hub-label">{nodes.stx.name}</span>
        </Link>

        {/* Right column: Runtimes */}
        {renderSideNode("vm", "stx-topo-pos--r1")}
        {renderSideNode("docker", "stx-topo-pos--r2")}
        {renderSideNode("k8s", "stx-topo-pos--r3")}

        {/* Bottom entry: AI Agent */}
        <Link
          href={nodes.agent.href || "/docs/architecture/cli"}
          className={`stx-topo-agent${hovered === "agent" ? " is-focused" : ""}`}
          onMouseEnter={() => setHovered("agent")}
          onFocus={() => setHovered("agent")}
        >
          <span className="stx-topo-agent-icon">{renderNodeIcon("agent")}</span>
          <span className="stx-topo-agent-copy">
            <span className="stx-topo-agent-name">{nodes.agent.name}</span>
            <span className="stx-topo-agent-sub">{nodes.agent.sub}</span>
          </span>
        </Link>
      </div>

      {/* Mobile clean stacked topology (< 640px) */}
      <div className="stx-topo-mobile">
        <div className="stx-topo-mobile-group">
          <p className="stx-topo-mobile-heading">{colLeft}</p>
          <div className="stx-topo-mobile-row">
            {(["zeta", "spark", "flink"] as NodeId[]).map((id) => (
              <div
                key={id}
                className={`stx-topo-mobile-chip${nodes[id].planned ? " is-planned" : ""}`}
              >
                {renderNodeIcon(id)}
                <span>{nodes[id].name}</span>
                <small>{nodes[id].sub}</small>
              </div>
            ))}
          </div>
        </div>

        <div className="stx-topo-mobile-core">
          <Link href={nodes.stx.href || "/docs/architecture/overview"} className="stx-topo-mobile-hub">
            <img src="/img/stx-mark.png" alt="STX" width={24} height={24} />
            <strong>{nodes.stx.name}</strong>
          </Link>
          <Link href={nodes.agent.href || "/docs/architecture/cli"} className="stx-topo-mobile-agent">
            <Terminal size={15} />
            <span>{nodes.agent.name} · {nodes.agent.sub}</span>
          </Link>
        </div>

        <div className="stx-topo-mobile-group">
          <p className="stx-topo-mobile-heading">{colRight}</p>
          <div className="stx-topo-mobile-row">
            {(["vm", "k8s", "docker"] as NodeId[]).map((id) => (
              <div
                key={id}
                className={`stx-topo-mobile-chip${nodes[id].planned ? " is-planned" : ""}`}
              >
                {renderNodeIcon(id)}
                <span>{nodes[id].name}</span>
                <small>{nodes[id].sub}</small>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quiet bottom contextual detail bar */}
      <div className="stx-topo-footer">
        <p className="stx-topo-detail">
          <strong>{current.name}</strong>
          <span>{current.detail}</span>
        </p>
        {current.href ? (
          <Link href={current.href} className="stx-topo-detail-link">
            <span>{readMore}</span>
            <ArrowRight size={13} />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
